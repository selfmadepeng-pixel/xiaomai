'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CircleAlert,
  Loader2,
  Mic,
  RotateCcw,
  Square,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BroadcastScript, Exercise, FeedbackReport } from '@/lib/types';
import {
  MicPermissionError,
  PracticeRecorder,
  type RecordedAudio,
} from '@/lib/audio/recorder';
import { extractAcousticFeatures } from '@/lib/audio/features';
import { ConsentCard } from './consent-card';
import { FeedbackReportCard } from './feedback-report-card';

type Stage =
  | 'checking' // 查询授权状态
  | 'consent' // 展示授权卡
  | 'ready' // 待录音
  | 'recording' // 录音中
  | 'extracting' // 本地特征计算
  | 'uploading' // 上传录音
  | 'analyzing' // 异步分析（轮询）
  | 'done' // 完成，展示反馈
  | 'error';

/** 录音目标：技能练习（90s）或播音范本（240s） */
export type RecordTarget =
  | { kind: 'exercise'; exercise: Exercise }
  | { kind: 'script'; script: BroadcastScript };

const MAX_RECORD_SEC: Record<RecordTarget['kind'], number> = {
  exercise: 90,
  script: 240,
};
const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 120000;

const stageText: Record<Stage, string> = {
  checking: '正在确认授权状态',
  consent: '',
  ready: '',
  recording: '录音中',
  extracting: '正在计算声音特征',
  uploading: '正在保存录音',
  analyzing: '正在对照播音规范生成标注',
  done: '',
  error: '',
};

/**
 * 录音分析面板（2.0 / 3.1 泛化：技能练习 + 播音范本）
 * 录音 → 本地真实声学特征 → 上传私有存储 → 异步分析 → 播音规范反馈标注。
 * 每一步都可放弃，直接进入自评/返回，不打断练习闭环。
 */
export function RecordPanel({
  target,
  sessionId,
  onFinish,
}: {
  target: RecordTarget;
  sessionId: string | null;
  onFinish: () => void;
}) {
  const maxRecordSec = MAX_RECORD_SEC[target.kind];
  const [stage, setStage] = useState<Stage>('checking');
  const [agreeing, setAgreeing] = useState(false);
  const [error, setError] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [taskStage, setTaskStage] = useState('');
  const [report, setReport] = useState<FeedbackReport | null>(null);

  const recorderRef = useRef<PracticeRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recordedRef = useRef<RecordedAudio | null>(null);

  // 卸载清理：释放麦克风、停止计时与轮询
  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      if (timerRef.current) clearInterval(timerRef.current);
      if (pollRef.current) clearTimeout(pollRef.current);
    };
  }, []);

  // 查询授权状态
  useEffect(() => {
    fetch('/api/consents?kind=practice_recording')
      .then((r) => r.json())
      .then((d) => setStage(d.consent ? 'ready' : 'consent'))
      .catch(() => setStage('consent'));
  }, []);

  const agree = useCallback(async () => {
    setAgreeing(true);
    try {
      const r = await fetch('/api/consents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'practice_recording' }),
      });
      if (!r.ok) throw new Error();
      setStage('ready');
    } catch {
      setError('授权提交失败，请重试');
      setStage('error');
    } finally {
      setAgreeing(false);
    }
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startRecording = useCallback(async () => {
    setError('');
    const recorder = new PracticeRecorder();
    recorderRef.current = recorder;
    try {
      await recorder.start((lv) => setLevel(lv));
    } catch (e) {
      recorderRef.current = null;
      if (e instanceof MicPermissionError) {
        setError('没有获得麦克风权限。可以在浏览器地址栏允许麦克风后重试；也可以直接跳过录音。');
      } else {
        setError('无法开始录音，请检查设备后重试');
      }
      setStage('error');
      return;
    }
    setSeconds(0);
    setStage('recording');
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= maxRecordSec) {
          // 到上限自动停止
          void stopRecording();
          return s;
        }
        return s + 1;
      });
    }, 1000);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maxRecordSec]);

  const pollTask = useCallback(
    (taskId: string, startedAt: number) => {
      pollRef.current = setTimeout(async () => {
        try {
          const r = await fetch(`/api/analysis/${taskId}`);
          const d = await r.json();
          if (d.task?.status === 'done' && d.report) {
            setReport(d.report);
            setStage('done');
            void fetch(`/api/analysis/${taskId}`, { method: 'POST' }); // 标记已读
            return;
          }
          if (d.task?.status === 'failed') {
            setError(d.task.error || '分析失败，请稍后重试');
            setStage('error');
            return;
          }
          setTaskStage(d.task?.stage ?? '');
          if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
            setError('分析时间较长，完成后可在「我的成长」中查看结果');
            setStage('error');
            return;
          }
          pollTask(taskId, startedAt);
        } catch {
          setError('网络波动，分析状态查询失败');
          setStage('error');
        }
      }, POLL_INTERVAL_MS);
    },
    [],
  );

  const stopRecording = useCallback(async () => {
    stopTimer();
    setLevel(0);
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (!recorder) return;

    let recorded: RecordedAudio;
    setStage('extracting');
    try {
      recorded = await recorder.stop();
      if (recorded.durationSec < 2) {
        setError('这段录音太短了，至少录 2 秒以上再分析');
        setStage('error');
        return;
      }
      recordedRef.current = recorded;
    } catch {
      setError('录音处理失败，请重试');
      setStage('error');
      return;
    }

    // 本地真实声学特征提取
    let features;
    try {
      features = extractAcousticFeatures(recorded.pcm, recorded.sampleRate);
    } catch {
      setError('声音特征计算失败，请重试');
      setStage('error');
      return;
    }

    // 上传录音（私有对象存储）
    setStage('uploading');
    let recordingId: string;
    try {
      const form = new FormData();
      form.append('audio', recorded.wavBlob, 'practice.wav');
      if (target.kind === 'exercise') {
        form.append('exerciseId', target.exercise.id);
      } else {
        form.append('scriptId', target.script.id);
      }
      if (sessionId) form.append('sessionId', sessionId);
      form.append('durationSec', String(Math.round(recorded.durationSec * 10) / 10));
      const r = await fetch('/api/recordings', { method: 'POST', body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? '上传失败');
      recordingId = d.recording.id;
    } catch (e) {
      setError(e instanceof Error ? e.message : '录音保存失败，请重试');
      setStage('error');
      return;
    }

    // 创建异步分析任务并轮询
    setStage('analyzing');
    try {
      const r = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recordingId,
          exerciseId: target.kind === 'exercise' ? target.exercise.id : undefined,
          scriptId: target.kind === 'script' ? target.script.id : undefined,
          sessionId: sessionId ?? undefined,
          features,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? '创建分析任务失败');
      pollTask(d.taskId, Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : '分析服务暂时不可用');
      setStage('error');
    }
  }, [target, sessionId, pollTask, stopTimer]);

  const retry = useCallback(() => {
    setError('');
    setReport(null);
    setStage('ready');
  }, []);

  // 录音引导文本：范本用完整稿件；练习优先标准练习文本（分析比对的依据），其次步骤示范文本
  const practiceScript =
    target.kind === 'script'
      ? target.script.content
      : (target.exercise.practiceText ??
        target.exercise.steps.find((s) => s.demoText)?.demoText);
  const scriptLabel =
    target.kind === 'script'
      ? '范本原文（照着读，反馈会对照它标注）'
      : target.exercise.practiceText
        ? '标准练习文本（照着读，反馈会对照它标注）'
        : '可以照着读';

  // ———— 渲染 ————
  if (stage === 'checking') {
    return (
      <div className="flex items-center justify-center rounded-xl border border-sand-200 bg-card p-10 shadow-soft">
        <Loader2 className="h-5 w-5 animate-spin text-jade-600" aria-label="加载中" />
      </div>
    );
  }

  if (stage === 'consent') {
    return (
      <ConsentCard agreeing={agreeing} onAgree={() => void agree()} onDecline={onFinish} />
    );
  }

  if (stage === 'done' && report) {
    return (
      <div className="space-y-4">
        <FeedbackReportCard report={report} />
        <button
          type="button"
          onClick={onFinish}
          className="flex min-h-11 w-full items-center justify-center rounded-md bg-jade-600 px-5 font-semibold text-white transition-all duration-200 hover:brightness-110"
        >
          {target.kind === 'script' ? '完成' : '继续完成自评'}
        </button>
      </div>
    );
  }

  const busy = stage === 'extracting' || stage === 'uploading' || stage === 'analyzing';

  return (
    <section
      aria-labelledby="record-title"
      className="animate-rise rounded-xl border border-sand-200 bg-card p-6 shadow-soft"
    >
      <h2 id="record-title" className="text-lg font-semibold text-ink-950">
        {target.kind === 'script' ? '朗读范本并录音' : '把你刚才练的录一遍'}
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-700">
        对照播音教学规范，从节奏、停顿、响度、音高、吐字几个维度给出反馈标注。
        录音仅用于本次练习反馈，可在「我的成长」中随时删除。
      </p>

      {practiceScript && (
        <div className="mt-4 rounded-md bg-paper-100 px-4 py-3">
          <p className="text-xs font-medium text-ink-700">{scriptLabel}</p>
          <p
            className={cn(
              'mt-1 leading-relaxed text-ink-950',
              target.kind === 'script'
                ? 'font-display text-[15px] sm:text-base'
                : 'text-sm',
            )}
          >
            {practiceScript}
          </p>
        </div>
      )}

      {/* 录音状态区 */}
      <div className="mt-6 flex flex-col items-center gap-4">
        {stage === 'ready' && (
          <button
            type="button"
            onClick={() => void startRecording()}
            className="flex min-h-11 items-center gap-2 rounded-full bg-coral-500 px-6 font-semibold text-white transition-all duration-200 hover:brightness-110"
          >
            <Mic className="h-4.5 w-4.5" aria-hidden />
            开始录音
          </button>
        )}

        {stage === 'recording' && (
          <>
            <div
              className="flex h-16 w-full max-w-xs items-end justify-center gap-1"
              aria-hidden
            >
              {Array.from({ length: 12 }).map((_, i) => (
                <span
                  key={i}
                  className="w-1.5 rounded-full bg-coral-500 transition-all duration-100"
                  style={{
                    height: `${Math.max(8, Math.min(100, level * 140 * (0.5 + ((i * 37) % 10) / 12)))}%`,
                  }}
                />
              ))}
            </div>
            <p className="text-sm font-medium text-ink-950" role="status">
              录音中 {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
              <span className="ml-2 text-xs text-ink-700">最长 {maxRecordSec} 秒</span>
            </p>
            <button
              type="button"
              onClick={() => void stopRecording()}
              className="flex min-h-11 items-center gap-2 rounded-full bg-ink-950 px-6 font-semibold text-paper-50 transition-colors duration-200 hover:bg-ink-700"
            >
              <Square className="h-4 w-4" aria-hidden />
              结束并分析
            </button>
          </>
        )}

        {busy && (
          <div className="flex flex-col items-center gap-2 py-4" role="status">
            <Loader2 className="h-6 w-6 animate-spin text-jade-600" aria-hidden />
            <p className="text-sm font-medium text-ink-950">{stageText[stage]}</p>
            {stage === 'analyzing' && taskStage && (
              <p className="text-xs text-ink-700">{taskStage}…</p>
            )}
            <p className="text-xs text-ink-700">也可以先离开，完成后在「我的成长」查看</p>
          </div>
        )}

        {stage === 'error' && (
          <div className="w-full rounded-md bg-coral-100 px-4 py-3" role="alert">
            <p className="flex items-start gap-2 text-sm leading-relaxed text-ink-950">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger-600" aria-hidden />
              {error}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={retry}
                className="flex min-h-10 items-center gap-1.5 rounded-md bg-coral-500 px-4 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                重新录音
              </button>
              <button
                type="button"
                onClick={onFinish}
                className="flex min-h-10 items-center rounded-md border border-sand-200 bg-paper-50 px-4 text-sm font-medium text-jade-600 hover:bg-paper-100"
              >
                {target.kind === 'script' ? '跳过录音' : '跳过录音，直接自评'}
              </button>
            </div>
          </div>
        )}
      </div>

      {(stage === 'ready' || stage === 'recording') && (
        <button
          type="button"
          onClick={onFinish}
          className={cn(
            'mt-5 w-full min-h-10 rounded-md text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-paper-100',
          )}
        >
          {target.kind === 'script' ? '跳过录音' : '跳过录音，直接自评'}
        </button>
      )}
    </section>
  );
}

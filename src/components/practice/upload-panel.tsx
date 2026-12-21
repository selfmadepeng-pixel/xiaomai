'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  CircleAlert,
  FileAudio,
  Loader2,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { FeedbackReport } from '@/lib/types';
import { extractAcousticFeatures } from '@/lib/audio/features';
import {
  AudioDecodeError,
  AudioTooLongError,
  AudioTooShortError,
  processAudioFile,
  type ProcessedAudio,
} from '@/lib/audio/upload-audio';
import { ConsentCard } from './consent-card';
import { FeedbackReportCard } from './feedback-report-card';

type Stage =
  | 'checking' // 查询授权状态
  | 'consent' // 展示授权卡
  | 'ready' // 待选择/已选择文件
  | 'processing' // 本地解码 + 特征计算
  | 'uploading' // 上传音频
  | 'analyzing' // 异步分析（轮询）
  | 'done' // 完成，展示反馈
  | 'error';

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 180000;
const MAX_FILE_BYTES = 8 * 1024 * 1024;

const stageText: Partial<Record<Stage, string>> = {
  checking: '正在确认授权状态',
  processing: '正在解码音频并计算声音特征',
  uploading: '正在保存音频',
  analyzing: '正在对照播音规范生成标注',
};

/**
 * 自由上传音频分析面板（2.0）
 * 学生上传自己的朗读/说话音频 → 浏览器端解码 + 真实声学特征 → 私有存储 → 异步分析 → 播音规范反馈标注。
 * 可附朗读原文用于吐字比对；不附则按自由表达评估（不出吐字维度）。
 */
export function UploadPanel() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>('checking');
  const [agreeing, setAgreeing] = useState(false);
  const [error, setError] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [referenceText, setReferenceText] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [taskStage, setTaskStage] = useState('');
  const [report, setReport] = useState<FeedbackReport | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pollRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const processedRef = useRef<ProcessedAudio | null>(null);

  useEffect(() => {
    return () => {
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

  const pickFile = useCallback((f: File | null | undefined) => {
    if (!f) return;
    setError('');
    if (f.size > MAX_FILE_BYTES) {
      setError('文件超过 8MB 了，可以先把音频剪短一些再上传');
      return;
    }
    setFile(f);
  }, []);

  const pollTask = useCallback((taskId: string, startedAt: number) => {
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
  }, []);

  const submit = useCallback(async () => {
    if (!file) return;
    setError('');

    // 1. 本地解码 + 真实声学特征
    setStage('processing');
    let processed: ProcessedAudio;
    try {
      processed = await processAudioFile(file);
      processedRef.current = processed;
    } catch (e) {
      if (e instanceof AudioTooShortError || e instanceof AudioTooLongError) {
        setError(e.message);
      } else if (e instanceof AudioDecodeError) {
        setError('无法解析这个音频文件。支持常见格式（mp3 / wav / m4a / ogg 等），可以换个文件试试');
      } else {
        setError('音频处理失败，请重试');
      }
      setStage('error');
      return;
    }

    let features;
    try {
      features = extractAcousticFeatures(processed.pcm, processed.sampleRate);
    } catch {
      setError('声音特征计算失败，请重试');
      setStage('error');
      return;
    }

    // 2. 上传（私有对象存储，统一转 16kHz WAV）
    setStage('uploading');
    let recordingId: string;
    try {
      const form = new FormData();
      form.append('audio', processed.wavBlob, 'upload.wav');
      form.append('source', 'upload');
      form.append('durationSec', String(processed.durationSec));
      if (referenceText.trim()) form.append('referenceText', referenceText.trim());
      const r = await fetch('/api/recordings', { method: 'POST', body: form });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? '上传失败');
      recordingId = d.recording.id;
    } catch (e) {
      setError(e instanceof Error ? e.message : '音频保存失败，请重试');
      setStage('error');
      return;
    }

    // 3. 创建异步分析任务并轮询
    setStage('analyzing');
    try {
      const r = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recordingId, features }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? '创建分析任务失败');
      pollTask(d.taskId, Date.now());
    } catch (e) {
      setError(e instanceof Error ? e.message : '分析服务暂时不可用');
      setStage('error');
    }
  }, [file, referenceText, pollTask]);

  const reset = useCallback(() => {
    setError('');
    setReport(null);
    setFile(null);
    setReferenceText('');
    setTaskStage('');
    processedRef.current = null;
    if (fileInputRef.current) fileInputRef.current.value = '';
    setStage('ready');
  }, []);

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
      <ConsentCard
        agreeing={agreeing}
        onAgree={() => void agree()}
        onDecline={() => router.push('/practice')}
        declineLabel="暂不授权，返回练习库"
        declineHint="不授权也可以跟练课程练习：示范、计时与自评都不受影响。"
      />
    );
  }

  if (stage === 'done' && report) {
    return (
      <div className="space-y-4">
        <FeedbackReportCard report={report} />
        <button
          type="button"
          onClick={reset}
          className="flex min-h-11 w-full items-center justify-center rounded-md bg-jade-600 px-5 font-semibold text-white transition-all duration-200 hover:brightness-110"
        >
          再分析一段音频
        </button>
      </div>
    );
  }

  const busy = stage === 'processing' || stage === 'uploading' || stage === 'analyzing';

  return (
    <section
      aria-labelledby="upload-title"
      className="animate-rise rounded-xl border border-sand-200 bg-card p-6 shadow-soft"
    >
      <h2 id="upload-title" className="text-lg font-semibold text-ink-950">
        上传一段你的声音
      </h2>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-700">
        朗读作品、命题说话、普测模拟都可以。对照播音教学规范，从节奏、停顿、响度、音高、吐字几个维度给出反馈标注。
        音频仅用于本次分析，可在「我的成长」中随时删除。
      </p>

      {/* 文件选择区 */}
      <div className="mt-5">
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.m4a,.aac,.flac,.amr,.wma,.oga"
          className="sr-only"
          aria-label="选择音频文件"
          onChange={(e) => pickFile(e.target.files?.[0])}
        />
        {file ? (
          <div className="flex min-h-11 items-center gap-3 rounded-lg border border-jade-600 bg-jade-100 px-4 py-3">
            <FileAudio className="h-5 w-5 shrink-0 text-jade-600" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink-950">{file.name}</p>
              <p className="text-xs text-ink-700">
                {(file.size / 1024 / 1024).toFixed(1)} MB · 最长支持 4 分钟
              </p>
            </div>
            {!busy && (
              <button
                type="button"
                onClick={reset}
                aria-label="移除已选文件"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-ink-700 transition-colors duration-200 hover:bg-paper-100"
              >
                <X className="h-4 w-4" aria-hidden />
              </button>
            )}
          </div>
        ) : (
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pickFile(e.dataTransfer.files?.[0]);
            }}
            className={cn(
              'flex min-h-32 w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 transition-colors duration-200',
              dragOver
                ? 'border-jade-600 bg-jade-100'
                : 'border-sand-200 bg-paper-50 hover:border-jade-600 hover:bg-paper-100',
            )}
          >
            <Upload className="h-6 w-6 text-jade-600" aria-hidden />
            <span className="text-sm font-medium text-ink-950">
              点击选择或拖入音频文件
            </span>
            <span className="text-xs text-ink-700">
              mp3 / wav / m4a / ogg 等常见格式 · 不超过 8MB、4 分钟
            </span>
          </button>
        )}
      </div>

      {/* 朗读原文（可选） */}
      <div className="mt-4">
        <label
          htmlFor="reference-text"
          className="text-sm font-medium text-ink-950"
        >
          这段音频读的是什么？（可选）
        </label>
        <textarea
          id="reference-text"
          value={referenceText}
          onChange={(e) => setReferenceText(e.target.value.slice(0, 1000))}
          disabled={busy}
          rows={3}
          placeholder="把朗读的原文贴在这里，反馈会逐字对照原文标注吐字；不填则按自由表达评估。"
          className="mt-2 w-full rounded-lg border border-sand-200 bg-paper-50 px-3 py-2.5 text-sm leading-relaxed text-ink-950 placeholder:text-ink-700/70 focus:border-jade-600 focus:outline-none disabled:opacity-60"
        />
      </div>

      {/* 状态区 */}
      <div className="mt-5 flex flex-col items-center gap-3">
        {busy && (
          <div className="flex flex-col items-center gap-2 py-2" role="status">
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
            <button
              type="button"
              onClick={() => {
                setError('');
                setStage('ready');
              }}
              className="mt-3 flex min-h-10 items-center gap-1.5 rounded-md bg-coral-500 px-4 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              重新选择
            </button>
          </div>
        )}

        {error && stage === 'ready' && (
          <p className="flex items-start gap-2 text-sm text-danger-600" role="alert">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}

        {!busy && stage !== 'error' && (
          <button
            type="button"
            disabled={!file}
            onClick={() => void submit()}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-coral-500 px-6 font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Upload className="h-4.5 w-4.5" aria-hidden />
            开始分析
          </button>
        )}
      </div>

      <p className="mt-4 text-center text-xs text-ink-700">
        想跟着课程练？去
        <Link href="/practice" className="font-medium text-jade-600 hover:underline">
          练习库
        </Link>
        选一个练习，有示范和计时带着你练。
      </p>
    </section>
  );
}

'use client';

import { use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CircleAlert,
  Headphones,
  Loader2,
  Mic,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Exercise } from '@/lib/types';
import { VoiceField } from '@/components/agent/voice-field';
import {
  createAnalysedAudio,
  useAudioAnalyser,
} from '@/hooks/use-audio-analyser';
import { RecordPanel } from '@/components/practice/record-panel';
import { AuthGuard } from '@/components/auth/auth-guard';
import { BreathField } from '@/components/shell/breath-field';

type Phase = 'intro' | 'practice' | 'record' | 'review' | 'done';

const ratingOptions = [
  { value: 3, label: '做到了' },
  { value: 2, label: '基本做到' },
  { value: 1, label: '还没做到' },
];

function PracticeSessionContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [phase, setPhase] = useState<Phase>('intro');
  const [sessionId, setSessionId] = useState<string | null>(null);

  // 练习进行态
  const [stepIndex, setStepIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [paused, setPaused] = useState(false);
  const [practicedSeconds, setPracticedSeconds] = useState(0);

  // 示范音频
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const { analyser: demoAnalyser, attachElement, detach } = useAudioAnalyser();

  // 自评
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [note, setNote] = useState('');
  const [nextFocus, setNextFocus] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // 加载练习详情
  useEffect(() => {
    fetch(`/api/exercises/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('not found');
        return r.json();
      })
      .then((d) => {
        setExercise(d.exercise);
        setSecondsLeft(d.exercise.steps[0]?.seconds ?? 60);
      })
      .catch(() => setLoadError(true));
  }, [id]);

  // 卸载时停止音频并回收资源
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
      }
    };
  }, []);

  // 计时器
  useEffect(() => {
    if (phase !== 'practice' || paused) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          return 0;
        }
        return s - 1;
      });
      setPracticedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, paused]);

  // 当前步骤计时归零 → 自动进入下一步
  useEffect(() => {
    if (phase === 'practice' && secondsLeft === 0 && exercise) {
      if (stepIndex < exercise.steps.length - 1) {
        const next = stepIndex + 1;
        setStepIndex(next);
        setSecondsLeft(exercise.steps[next].seconds);
      } else {
        // 跟练完成 → 进入 2.0 录音分析（可跳过）
        setPhase('record');
      }
    }
  }, [secondsLeft, phase, stepIndex, exercise]);

  const playDemo = useCallback(
    async (text: string) => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
        setDemoPlaying(false);
      }
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
      detach();
      setDemoLoading(true);
      try {
        const r = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        const d = await r.json();
        if (!d.audioUri) throw new Error('no audio');
        // 转同源 blob 后接分析器，示范朗读时声场随真实振幅扩散
        const { audio, objectUrl } = await createAnalysedAudio(
          d.audioUri,
          attachElement,
        );
        audioRef.current = audio;
        audioUrlRef.current = objectUrl;
        audio.onended = () => {
          setDemoPlaying(false);
          detach();
        };
        audio.onerror = () => {
          setDemoPlaying(false);
          detach();
        };
        await audio.play();
        setDemoPlaying(true);
      } catch {
        setDemoPlaying(false);
      } finally {
        setDemoLoading(false);
      }
    },
    [attachElement, detach],
  );

  const stopDemo = useCallback(() => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    setDemoPlaying(false);
    detach();
  }, [detach]);

  const startPractice = useCallback(async () => {
    try {
      const r = await fetch('/api/practice-sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exerciseId: id }),
      });
      const d = await r.json();
      setSessionId(d.session?.id ?? null);
    } catch {
      // 会话创建失败不阻塞练习流程
    }
    setPhase('practice');
  }, [id]);

  const finishPractice = useCallback(async () => {
    if (!exercise) return;
    setSubmitting(true);
    const selfReview = {
      answers: exercise.selfReviewQuestions.map((q, i) => ({
        question: q,
        rating: ratings[i] ?? 0,
      })),
      note: note.trim() || undefined,
    };
    try {
      if (sessionId) {
        await fetch(`/api/practice-sessions/${sessionId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'completed',
            practicedSeconds,
            selfReview,
            nextFocus: nextFocus || exercise.nextFocusOptions[0],
          }),
        });
      }
    } catch {
      // 提交失败也展示完成页，避免打断学生
    } finally {
      setSubmitting(false);
      setPhase('done');
    }
  }, [exercise, ratings, note, nextFocus, practicedSeconds, sessionId]);

  const exitPractice = useCallback(async () => {
    stopDemo();
    if (sessionId && (phase === 'practice' || phase === 'record')) {
      try {
        await fetch(`/api/practice-sessions/${sessionId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'abandoned',
            practicedSeconds,
          }),
        });
      } catch {
        // 忽略
      }
    }
    router.push('/practice');
  }, [sessionId, phase, practicedSeconds, router, stopDemo]);

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-paper-50 px-4">
        <p className="text-lg font-semibold text-ink-950">没有找到这个练习</p>
        <Link
          href="/practice"
          className="mt-4 flex min-h-11 items-center gap-1.5 rounded-md bg-jade-600 px-5 font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          返回练习室
        </Link>
      </div>
    );
  }

  if (!exercise) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-paper-50">
        <Loader2 className="h-6 w-6 animate-spin text-jade-600" aria-label="加载中" />
      </div>
    );
  }

  const step = exercise.steps[stepIndex];
  const totalSteps = exercise.steps.length;
  const progress =
    phase === 'intro'
      ? 0
      : phase === 'practice'
        ? ((stepIndex + (1 - secondsLeft / (step?.seconds || 1))) / totalSteps) *
          100
        : 100;

  return (
    <div className="shell-student flex min-h-dvh flex-col">
      {/* 学生端背景：气息纤维流场（固定层，位于全部内容之下） */}
      <BreathField />
      {/* 沉浸式顶栏：仅返回、标题、进度、退出 */}
      <header className="shell-nav shell-nav-edge-b relative z-10">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => void exitPractice()}
            aria-label="返回练习室"
            className="flex h-10 w-10 items-center justify-center rounded-full text-ink-700 hover:bg-paper-100"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-950">
              {exercise.title}
            </p>
            <div
              className="mt-1 h-1.5 overflow-hidden rounded-full bg-sand-200"
              role="progressbar"
              aria-valuenow={Math.round(progress)}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="练习进度"
            >
              <div
                className="h-full rounded-full bg-jade-600 transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => void exitPractice()}
            className="flex min-h-10 items-center gap-1 rounded-full px-3 text-sm text-ink-700 hover:bg-paper-100"
          >
            <X className="h-4 w-4" aria-hidden />
            退出
          </button>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-10">
        {/* ———— 阶段一：目标与准备 ———— */}
        {phase === 'intro' && (
          <div className="animate-rise space-y-5">
            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft">
              <p className="text-sm font-medium text-jade-600">本次只练</p>
              <h1 className="mt-2 font-display text-2xl font-bold text-ink-950 sm:text-3xl">
                {exercise.title}
              </h1>
              <p className="mt-3 leading-relaxed text-ink-700">
                {exercise.objective}。约 {exercise.durationMin} 分钟，
                {totalSteps} 个步骤，每一步都有示范和计时。
              </p>
            </section>

            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft-sm">
              <h2 className="text-lg font-semibold text-ink-950">
                准备与注意事项
              </h2>
              <ul className="mt-3 space-y-2.5">
                {exercise.preparations.map((p) => (
                  <li key={p} className="flex gap-2.5 text-ink-700">
                    <Check
                      className="mt-1 h-4 w-4 shrink-0 text-jade-600"
                      aria-hidden
                    />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* 2.0 录音反馈说明（跟练结束后可选） */}
            <div className="flex items-start gap-3 rounded-xl border border-sand-200 bg-paper-100 p-4">
              <Mic className="mt-0.5 h-5 w-5 shrink-0 text-ink-700" aria-hidden />
              <div>
                <p className="text-sm font-medium text-ink-950">
                  录音反馈标注（2.0）
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">
                  跟练结束后可以录一遍，对照播音教学规范获得节奏、停顿、响度、音高等维度的反馈标注。首次录音前会明确展示授权说明，录音仅用于本次练习反馈，可随时在「我的成长」中删除。
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void startPractice()}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-coral-500 text-base font-semibold text-white transition-all duration-200 hover:brightness-110"
            >
              <Play className="h-5 w-5" aria-hidden />
              开始跟练（{exercise.durationMin} 分钟）
            </button>
          </div>
        )}

        {/* ———— 阶段二：跟练 ———— */}
        {phase === 'practice' && step && (
          <div className="animate-rise space-y-5">
            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft">
              <p className="text-sm font-medium text-jade-600">
                第 {stepIndex + 1} 步 / 共 {totalSteps} 步
              </p>
              <p className="mt-3 text-lg leading-relaxed text-ink-950">
                {step.instruction}
              </p>

              {/* 示范：音频播放与逐句文本同步 */}
              {step.demoText && (
                <div className="mt-5 rounded-lg bg-jade-100 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="flex items-center gap-2.5 text-sm font-medium text-ink-950">
                      <span className="h-11 w-11 shrink-0" aria-hidden>
                        <VoiceField
                          mode={demoPlaying ? 'speaking' : 'idle'}
                          analyser={demoPlaying ? demoAnalyser : null}
                        />
                      </span>
                      {demoPlaying
                        ? '正在播放示范，声场随朗读起伏'
                        : '听示范（文字稿同步在下方）'}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        demoPlaying ? stopDemo() : void playDemo(step.demoText!)
                      }
                      disabled={demoLoading}
                      className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-jade-600 px-4 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                    >
                      {demoLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : demoPlaying ? (
                        <Pause className="h-4 w-4" aria-hidden />
                      ) : (
                        <Headphones className="h-4 w-4" aria-hidden />
                      )}
                      {demoLoading ? '生成中' : demoPlaying ? '暂停' : '播放示范'}
                    </button>
                  </div>
                  <p className="mt-2.5 border-l-2 border-jade-600 pl-3 text-sm leading-relaxed text-ink-700">
                    {step.demoText}
                  </p>
                </div>
              )}
            </section>

            {/* 计时与控制：呼吸环引导稳定气息（吸 4s / 呼 6s） */}
            <section className="rounded-xl border border-sand-200 bg-card p-6 text-center shadow-soft-sm">
              <div className="relative mx-auto h-56 w-56">
                <VoiceField
                  mode="breath"
                  paused={paused}
                  className="absolute inset-0"
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <p
                    className="font-display text-5xl font-bold tabular-nums text-ink-950"
                    aria-live="polite"
                    aria-label={`本步骤剩余 ${Math.floor(secondsLeft / 60)} 分 ${secondsLeft % 60} 秒`}
                  >
                    {Math.floor(secondsLeft / 60)}:
                    {String(secondsLeft % 60).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-sm text-ink-700">本步骤剩余时间</p>
                </div>
              </div>
              <p className="mt-3 text-xs tracking-wide text-ink-700">
                跟随呼吸环：环起吸气 4 秒 · 环落呼气 6 秒
              </p>
              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="flex min-h-11 items-center gap-1.5 rounded-md border border-sand-200 bg-paper-50 px-5 font-medium text-ink-950 transition-colors duration-200 hover:bg-paper-100"
                >
                  {paused ? (
                    <Play className="h-4 w-4" aria-hidden />
                  ) : (
                    <Pause className="h-4 w-4" aria-hidden />
                  )}
                  {paused ? '继续' : '暂停'}
                </button>
                <button
                  type="button"
                  onClick={() => setSecondsLeft(step.seconds)}
                  className="flex min-h-11 items-center gap-1.5 rounded-md border border-sand-200 bg-paper-50 px-5 font-medium text-ink-950 transition-colors duration-200 hover:bg-paper-100"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden />
                  重来本步
                </button>
                <button
                  type="button"
                  onClick={() => setSecondsLeft(0)}
                  className="flex min-h-11 items-center gap-1.5 rounded-md bg-jade-600 px-5 font-semibold text-white transition-all duration-200 hover:brightness-110"
                >
                  {stepIndex < totalSteps - 1 ? '下一步' : '完成跟练'}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ———— 阶段三：录音分析（2.0，可选） ———— */}
        {phase === 'record' && (
          <RecordPanel
            target={{ kind: 'exercise', exercise }}
            sessionId={sessionId}
            onFinish={() => setPhase('review')}
          />
        )}

        {/* ———— 阶段四：自评 ———— */}
        {phase === 'review' && (
          <div className="animate-rise space-y-5">
            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft">
              <h1 className="font-display text-2xl font-bold text-ink-950">
                花 30 秒做个自评
              </h1>
              <p className="mt-2 text-ink-700">
                自评没有对错，是为了让下一次练习只聚焦一个点。
              </p>
              <div className="mt-5 space-y-5">
                {exercise.selfReviewQuestions.map((q, i) => (
                  <fieldset key={q}>
                    <legend className="font-medium text-ink-950">{q}</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {ratingOptions.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() =>
                            setRatings((prev) => ({ ...prev, [i]: opt.value }))
                          }
                          aria-pressed={ratings[i] === opt.value}
                          className={cn(
                            'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                            ratings[i] === opt.value
                              ? 'border-transparent bg-jade-600 text-white'
                              : 'border-sand-200 bg-paper-50 text-ink-700 hover:bg-paper-100',
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ))}
              </div>

              <label
                htmlFor="practice-note"
                className="mt-6 block font-medium text-ink-950"
              >
                想记下的感受（可选）
              </label>
              <textarea
                id="practice-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="例如：呼气后半段还是有点急"
                className="mt-2 w-full rounded-md border border-sand-200 bg-paper-50 px-3.5 py-2.5 text-ink-950 placeholder:text-ink-700/60 focus:border-jade-600 focus:outline-none"
              />
            </section>

            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft-sm">
              <h2 className="font-semibold text-ink-950">下次只聚焦一点</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {exercise.nextFocusOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setNextFocus(opt)}
                    aria-pressed={nextFocus === opt}
                    className={cn(
                      'min-h-11 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                      nextFocus === opt
                        ? 'border-transparent bg-coral-500 text-white'
                        : 'border-sand-200 bg-paper-50 text-ink-700 hover:bg-paper-100',
                    )}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </section>

            <button
              type="button"
              onClick={() => void finishPractice()}
              disabled={submitting}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-coral-500 text-base font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              )}
              完成练习
            </button>
          </div>
        )}

        {/* ———— 阶段四：完成反馈（你已完成—观察到—下次聚焦） ———— */}
        {phase === 'done' && (
          <div className="animate-rise space-y-5">
            <section className="rounded-xl border border-sand-200 bg-coral-100 p-6 text-center shadow-soft sm:p-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-success-600">
                <Check className="h-7 w-7 text-white" aria-hidden />
              </div>
              <h1 className="mt-4 font-display text-2xl font-bold text-ink-950">
                你刚完成一次练习
              </h1>
              <p className="mt-2 text-ink-700">
                「{exercise.title}」 · 练了约{' '}
                {Math.max(1, Math.round(practicedSeconds / 60))} 分钟
              </p>
            </section>

            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft-sm">
              <h2 className="font-semibold text-ink-950">观察到</h2>
              <p className="mt-2 leading-relaxed text-ink-700">
                {Object.values(ratings).some((r) => r === 1)
                  ? '有几个要点还没完全到位，这很正常——它们正是下一次练习的价值所在。'
                  : Object.values(ratings).some((r) => r === 2)
                    ? '大部分要点已经抓住，个别地方还不够稳定，再练一两次就会更自然。'
                    : '所有要点都自评到位，可以试着在真实语境里保持这个状态。'}
              </p>
            </section>

            <section className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft-sm">
              <h2 className="font-semibold text-ink-950">下次聚焦</h2>
              <p className="mt-2 leading-relaxed text-ink-700">
                {nextFocus || exercise.nextFocusOptions[0]}。一次只练这一点就够了。
              </p>
            </section>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setPhase('intro');
                  setStepIndex(0);
                  setSecondsLeft(exercise.steps[0]?.seconds ?? 60);
                  setPracticedSeconds(0);
                  setRatings({});
                  setNote('');
                  setNextFocus('');
                  setSessionId(null);
                }}
                className="flex min-h-12 items-center justify-center gap-2 rounded-md border border-sand-200 bg-card font-semibold text-ink-950 transition-colors duration-200 hover:bg-paper-100"
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                再练一次
              </button>
              <Link
                href="/me"
                className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-jade-600 font-semibold text-white transition-all duration-200 hover:brightness-110"
              >
                去「我的成长」看看
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>

            <p className="flex items-start gap-2 text-sm text-ink-700">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              练习感受仅供参考。如果嗓音持续不适，请停止勉强发声并咨询校医或专业医生。
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

/** 沉浸式练习页（不使用应用外壳），同样需要登录守卫 */
export default function PracticeSessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AuthGuard requireRole="student">
      <PracticeSessionContent params={params} />
    </AuthGuard>
  );
}

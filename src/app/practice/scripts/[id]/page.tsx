'use client';

import { use, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Headphones,
  Lightbulb,
  Loader2,
  Mic,
  Square,
} from 'lucide-react';
import type { BroadcastScript } from '@/lib/types';
import { cn } from '@/lib/utils';
import { VoiceField } from '@/components/agent/voice-field';
import {
  createAnalysedAudio,
  useAudioAnalyser,
} from '@/hooks/use-audio-analyser';
import { RecordPanel } from '@/components/practice/record-panel';
import { AuthGuard } from '@/components/auth/auth-guard';
import { BreathField } from '@/components/shell/breath-field';

type Phase = 'read' | 'record';

const CATEGORY_LABELS: Record<BroadcastScript['category'], string> = {
  news: '新闻播报',
  literary: '文艺稿件',
  hosting: '节目主持',
  commercial: '广告配音',
};

/** 体裁标签分色（4.1，与练习室范本卡一致） */
const CATEGORY_CHIP: Record<BroadcastScript['category'], string> = {
  news: 'bg-sky-100 text-sky-600',
  literary: 'bg-plum-100 text-plum-500',
  hosting: 'bg-jade-100 text-ink-950',
  commercial: 'bg-coral-100 text-coral-500',
};

function ScriptPracticeContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [script, setScript] = useState<BroadcastScript | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [phase, setPhase] = useState<Phase>('read');

  // 示范朗读（TTS）
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const { analyser: demoAnalyser, attachElement, detach } = useAudioAnalyser();

  useEffect(() => {
    fetch(`/api/scripts/${id}`)
      .then(async (r) => {
        if (!r.ok) throw new Error('not found');
        return r.json();
      })
      .then((d) => setScript(d.script))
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

  const playDemo = useCallback(
    async (text: string) => {
      if (demoPlaying) {
        stopDemo();
        return;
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
    [attachElement, detach, demoPlaying, stopDemo],
  );

  if (loadError) {
    return (
      <div className="flex min-h-dvh flex-col">
        <BreathField />
        <main className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 text-center">
          <CircleAlert className="h-8 w-8 text-danger-600" aria-hidden />
          <p className="mt-3 font-medium text-ink-950">没有找到这篇范本</p>
          <Link
            href="/practice"
            className="mt-4 flex min-h-11 items-center rounded-md bg-jade-600 px-5 font-semibold text-white transition-all duration-200 hover:brightness-110"
          >
            返回练习室
          </Link>
        </main>
      </div>
    );
  }

  if (!script) {
    return (
      <div className="flex min-h-dvh flex-col">
        <BreathField />
        <main className="relative z-10 flex flex-1 items-center justify-center">
          <Loader2
            className="h-6 w-6 animate-spin text-jade-600"
            aria-label="加载中"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="shell-student flex min-h-dvh flex-col">
      <BreathField />
      {/* 沉浸式顶栏：返回 + 标题 */}
      <header className="shell-nav shell-nav-edge-b relative z-10">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center gap-3 px-4">
          <button
            type="button"
            onClick={() => router.push('/practice')}
            aria-label="返回练习室"
            className="flex h-10 w-10 items-center justify-center rounded-md text-ink-700 transition-colors duration-200 hover:bg-paper-100"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink-950">
              {script.title}
            </p>
            <p className="text-xs text-ink-700">
              播音范本 · {CATEGORY_LABELS[script.category]}
            </p>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:py-8">
        {phase === 'read' ? (
          <div className="animate-rise space-y-5">
            {/* 范本信息 */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className={cn(
                  'rounded-full px-2.5 py-1 font-medium',
                  CATEGORY_CHIP[script.category],
                )}
              >
                {CATEGORY_LABELS[script.category]}
              </span>
              <span className="rounded-full bg-paper-100 px-2.5 py-1 font-medium text-ink-700">
                {script.level}
              </span>
              <span className="text-ink-700">
                全文约 {script.content.replace(/\s/g, '').length} 字 · 预计{' '}
                {Math.max(1, Math.round(script.estSeconds / 60))} 分钟
              </span>
            </div>

            {/* 完整稿件：衬线大字，供视读 */}
            <article className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft sm:p-8">
              <p className="font-display text-lg leading-loose text-ink-950 sm:text-xl sm:leading-loose">
                {script.content}
              </p>
            </article>

            {/* 播读提示 */}
            <section
              aria-labelledby="script-tips"
              className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm"
            >
              <h2
                id="script-tips"
                className="flex items-center gap-2 text-sm font-semibold text-ink-950"
              >
                <Lightbulb className="h-4 w-4 text-jade-600" aria-hidden />
                播读提示
              </h2>
              <ul className="mt-3 space-y-2">
                {script.tips.map((tip) => (
                  <li
                    key={tip}
                    className="flex gap-2 text-sm leading-relaxed text-ink-700"
                  >
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-jade-600" aria-hidden />
                    {tip}
                  </li>
                ))}
              </ul>
            </section>

            {/* 听示范 + 开始录音 */}
            <div className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm">
              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="button"
                  onClick={() => void playDemo(script.content)}
                  disabled={demoLoading}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md border border-sand-200 bg-paper-50 px-5 text-sm font-semibold text-jade-600 transition-colors duration-200 hover:bg-paper-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {demoLoading ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden />
                  ) : demoPlaying ? (
                    <Square className="h-4.5 w-4.5" aria-hidden />
                  ) : (
                    <Headphones className="h-4.5 w-4.5" aria-hidden />
                  )}
                  {demoLoading
                    ? '生成示范音频…'
                    : demoPlaying
                      ? '停止示范'
                      : '听助教示范朗读'}
                </button>
                <button
                  type="button"
                  onClick={() => setPhase('record')}
                  className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-coral-500 px-5 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110"
                >
                  <Mic className="h-4.5 w-4.5" aria-hidden />
                  我读好了，去录音
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </button>
              </div>
              {/* 示范朗读声场：真实 TTS 振幅驱动 */}
              {(demoPlaying || demoLoading) && (
                <div
                  className="mt-4 flex items-center gap-3 rounded-lg bg-paper-100 px-3 py-2"
                  role="status"
                >
                  <span className="h-12 w-12 shrink-0" aria-hidden>
                    <VoiceField
                      mode={demoPlaying ? 'speaking' : 'thinking'}
                      analyser={demoPlaying ? demoAnalyser : null}
                    />
                  </span>
                  <p className="text-sm text-ink-950">
                    {demoPlaying ? '助教正在示范朗读' : '正在准备示范音频'}
                    <span className="mt-0.5 block text-xs text-ink-700">
                      声场随真实朗读声起伏
                    </span>
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <RecordPanel
            target={{ kind: 'script', script }}
            sessionId={null}
            onFinish={() => router.push('/practice')}
          />
        )}
      </main>
    </div>
  );
}

/** 范本朗读练习页（不使用应用外壳），需要登录守卫 */
export default function ScriptPracticePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AuthGuard requireRole="student">
      <ScriptPracticeContent params={params} />
    </AuthGuard>
  );
}

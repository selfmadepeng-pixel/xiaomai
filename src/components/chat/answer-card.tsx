'use client';

import ReactMarkdown from 'react-markdown';
import Link from 'next/link';
import {
  AlertTriangle,
  BookMarked,
  ChevronRight,
  ExternalLink,
  Globe,
  Loader2,
  ShieldAlert,
  Square,
  Volume2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import type {
  Citation,
  ChatMessage,
  SafetyInfo,
  SuggestedAction,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { intentBadgeClass, intentLabel } from '@/components/chat/scene-config';
import { LogoMark } from '@/components/shell/logo';
import { VoiceField } from '@/components/agent/voice-field';

export interface ChatUiMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: ChatMessage['intent'];
  citations?: Citation[];
  actions?: SuggestedAction[];
  safety?: SafetyInfo;
  streaming?: boolean;
  waiting?: boolean;
  failed?: boolean;
}

/** 流式等待骨架屏（文字骨架，不用跳动声波） */
function AnswerSkeleton() {
  return (
    <div className="animate-pulse space-y-3" aria-label="助教正在组织回答">
      <div className="h-4 w-2/3 rounded bg-paper-100" />
      <div className="h-4 w-full rounded bg-paper-100" />
      <div className="h-4 w-5/6 rounded bg-paper-100" />
      <div className="h-4 w-1/2 rounded bg-paper-100" />
    </div>
  );
}

function SafetyBanner({ safety }: { safety: SafetyInfo }) {
  if (safety.level === 'normal' || !safety.notice) return null;
  const isHandoff = safety.level === 'handoff';
  return (
    <div
      role="alert"
      className={cn(
        'mb-3 flex gap-2.5 rounded-lg border p-3.5 text-sm',
        isHandoff
          ? 'border-danger-600/30 bg-plum-100 text-ink-950'
          : 'border-warning-600/30 bg-coral-100 text-ink-950',
      )}
    >
      <ShieldAlert
        className={cn(
          'mt-0.5 h-4 w-4 shrink-0',
          isHandoff ? 'text-danger-600' : 'text-warning-600',
        )}
        aria-hidden
      />
      <p className="leading-relaxed">{safety.notice}</p>
    </div>
  );
}

function CitationsBlock({ citations }: { citations: Citation[] }) {
  if (citations.length === 0) return null;
  const knowledge = citations.filter((c) => c.kind !== 'web');
  const web = citations.filter((c) => c.kind === 'web' && c.url);
  return (
    <div className="mt-4 border-t border-sand-200 pt-3">
      {knowledge.length > 0 && (
        <>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-700">
            <BookMarked className="h-4 w-4" aria-hidden />
            课程资料来源
          </p>
          <ul className="mt-2 space-y-2">
            {knowledge.map((c) => (
              <li key={c.sourceId}>
                <Link
                  href={`/library?chunk=${encodeURIComponent(c.sourceId)}`}
                  className="group block rounded-md bg-paper-100 px-3 py-2 text-sm transition-colors duration-200 hover:bg-jade-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
                  title="在课程资料中查看"
                >
                  <p className="flex items-center justify-between gap-2 font-medium text-ink-950">
                    <span>
                      {c.title} · {c.anchor}
                    </span>
                    <ChevronRight
                      className="h-3.5 w-3.5 shrink-0 text-ink-700 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </p>
                  {c.snippet && (
                    <p className="mt-0.5 line-clamp-2 text-ink-700">
                      {c.snippet}
                    </p>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
      {web.length > 0 && (
        <div className={knowledge.length > 0 ? 'mt-3' : undefined}>
          <p className="flex items-center gap-1.5 text-sm font-medium text-ink-700">
            <Globe className="h-4 w-4" aria-hidden />
            网络参考资料
          </p>
          <ul className="mt-2 space-y-2">
            {web.map((c) => (
              <li key={c.sourceId}>
                <a
                  href={c.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group block rounded-md bg-paper-100 px-3 py-2 text-sm transition-colors duration-200 hover:bg-jade-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
                >
                  <p className="flex items-center justify-between gap-2 font-medium text-ink-950">
                    <span className="line-clamp-1">{c.title}</span>
                    <ExternalLink
                      className="h-3.5 w-3.5 shrink-0 text-ink-700"
                      aria-hidden
                    />
                  </p>
                  <p className="mt-0.5 text-xs text-ink-700">{c.anchor}</p>
                  {c.snippet && (
                    <p className="mt-0.5 line-clamp-2 text-ink-700">
                      {c.snippet}
                    </p>
                  )}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ActionsBlock({
  actions,
  onFollowup,
}: {
  actions: SuggestedAction[];
  onFollowup?: (prompt: string) => void;
}) {
  const router = useRouter();
  if (actions.length === 0) return null;

  const handle = (action: SuggestedAction) => {
    if (action.type === 'ask_followup' && action.payload?.prompt) {
      onFollowup?.(action.payload.prompt);
      return;
    }
    if (action.target) {
      router.push(action.target);
      return;
    }
    if (action.type === 'handoff') {
      router.push('/library?tab=guides&handoff=1');
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-2">
      {actions.map((a, i) => (
        <button
          key={`${a.label}-${i}`}
          type="button"
          onClick={() => handle(a)}
          className={cn(
            'flex min-h-11 items-center justify-between gap-2 rounded-md px-4 text-left text-sm font-medium transition-colors duration-200',
            a.type === 'start_practice'
              ? 'bg-coral-500 text-white hover:brightness-110'
              : 'border border-sand-200 bg-paper-50 text-ink-950 hover:bg-paper-100',
          )}
        >
          <span className="flex items-center gap-2">
            {a.type === 'open_guide' && (
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {a.type === 'handoff' && (
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {a.label}
          </span>
          <ChevronRight className="h-4 w-4 shrink-0" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** 助教回答卡（纸白卡 + 左上场景标签） */
export function AssistantCard({
  message,
  onFollowup,
  onListen,
  listenSpeaking,
  listenLoading,
  listenAnalyser,
}: {
  message: ChatUiMessage;
  onFollowup?: (prompt: string) => void;
  /** 朗读此回答（TTS），由父级管理播放与声场状态 */
  onListen?: (message: ChatUiMessage) => void;
  listenSpeaking?: boolean;
  listenLoading?: boolean;
  listenAnalyser?: AnalyserNode | null;
}) {
  return (
    <article className="animate-rise rounded-xl border border-sand-200 bg-card shadow-soft-sm">
      <div className="flex items-center gap-2 border-b border-sand-200 px-4 py-2.5 sm:px-5">
        <LogoMark className="h-5 w-5" />
        <span className="text-sm font-medium text-ink-950">小麦</span>
        {message.intent && (
          <span
            className={cn(
              'rounded-full px-2.5 py-0.5 text-xs font-medium',
              intentBadgeClass[message.intent],
            )}
          >
            {intentLabel[message.intent]}
          </span>
        )}
        {message.streaming && (
          <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-700">
            <span className="h-5 w-5" aria-hidden>
              <VoiceField mode="thinking" />
            </span>
            正在输入…
          </span>
        )}
        {!message.streaming && listenSpeaking && (
          <span className="ml-auto flex items-center gap-1.5 text-xs text-ink-700">
            <span className="h-5 w-5" aria-hidden>
              <VoiceField mode="speaking" analyser={listenAnalyser} />
            </span>
            正在朗读
          </span>
        )}
      </div>
      <div className="px-4 py-4 sm:px-5">
        {message.safety && <SafetyBanner safety={message.safety} />}
        {message.waiting ? (
          <AnswerSkeleton />
        ) : (
          <div
            className={cn(
              'prose-chat text-[15px] leading-relaxed text-ink-950 sm:text-base',
              message.failed && 'text-danger-600',
            )}
          >
            <ReactMarkdown
              components={{
                h1: ({ children }) => (
                  <h3 className="mt-4 mb-2 text-base font-semibold first:mt-0">
                    {children}
                  </h3>
                ),
                h2: ({ children }) => (
                  <h3 className="mt-4 mb-2 text-base font-semibold first:mt-0">
                    {children}
                  </h3>
                ),
                h3: ({ children }) => (
                  <h3 className="mt-4 mb-2 text-base font-semibold first:mt-0">
                    {children}
                  </h3>
                ),
                p: ({ children }) => <p className="my-2.5">{children}</p>,
                ul: ({ children }) => (
                  <ul className="my-2.5 list-disc space-y-1.5 pl-5">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="my-2.5 list-decimal space-y-1.5 pl-5">
                    {children}
                  </ol>
                ),
                li: ({ children }) => (
                  <li className="leading-relaxed">{children}</li>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold text-ink-950">
                    {children}
                  </strong>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="my-3 border-l-2 border-jade-600 pl-3 text-ink-700">
                    {children}
                  </blockquote>
                ),
                code: ({ children }) => (
                  <code className="rounded bg-paper-100 px-1.5 py-0.5 text-sm text-ink-950">
                    {children}
                  </code>
                ),
              }}
            >
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {/* 朗读入口：回答完成后出现，讲述态由真实音频驱动声场 */}
        {!message.waiting &&
          !message.streaming &&
          !message.failed &&
          message.content.length > 0 &&
          onListen && (
            <div className="mt-3 border-t border-sand-200 pt-2.5">
              <button
                type="button"
                onClick={() => onListen(message)}
                disabled={listenLoading}
                aria-label={listenSpeaking ? '停止朗读这条回答' : '朗读这条回答'}
                aria-pressed={listenSpeaking}
                className="flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-paper-100 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {listenLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                ) : listenSpeaking ? (
                  <Square className="h-4 w-4 text-coral-500" aria-hidden />
                ) : (
                  <Volume2 className="h-4 w-4 text-jade-600" aria-hidden />
                )}
                {listenLoading
                  ? '生成语音…'
                  : listenSpeaking
                    ? '停止朗读'
                    : '听回答'}
              </button>
            </div>
          )}

        {/* 引用与动作内嵌于卡内（全端一致，3.1 起取消右栏） */}
        {!message.waiting && !message.streaming && (
          <>
            {message.citations && message.citations.length > 0 && (
              <CitationsBlock citations={message.citations} />
            )}
            {message.actions && message.actions.length > 0 && (
              <ActionsBlock actions={message.actions} onFollowup={onFollowup} />
            )}
          </>
        )}
      </div>
    </article>
  );
}



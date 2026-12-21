'use client';

import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { useSearchParams } from 'next/navigation';
import {
  BookOpen,
  Loader2,
  MessageSquarePlus,
  Mic,
  RotateCcw,
  SendHorizonal,
  Square,
  Wrench,
  Wind,
  MessagesSquare,
} from 'lucide-react';
import { AppShell } from '@/components/shell/app-shell';
import {
  AssistantCard,
  type ChatUiMessage,
} from '@/components/chat/answer-card';
import { sceneOptions } from '@/components/chat/scene-config';
import { VoiceField } from '@/components/agent/voice-field';
import { LogoMark } from '@/components/shell/logo';
import {
  createAnalysedAudio,
  useAudioAnalyser,
} from '@/hooks/use-audio-analyser';
import { cn } from '@/lib/utils';
import type {
  Conversation,
  SceneHint,
  StreamEvent,
} from '@/lib/types';

const sceneIcon: Record<SceneHint, typeof BookOpen> = {
  concept: BookOpen,
  software: Wrench,
  practice: Wind,
  companion: MessagesSquare,
};

/** 场景图标分色（4.1，与场景徽章 intentBadgeClass 同色系） */
const sceneIconClass: Record<SceneHint, string> = {
  concept: 'text-jade-600',
  software: 'text-sky-600',
  practice: 'text-coral-500',
  companion: 'text-plum-500',
};

/** 场景胶囊选中态（4.1 跟随场景色，与徽章一致） */
const sceneActiveClass: Record<SceneHint, string> = {
  concept: 'border-transparent bg-jade-100 text-ink-950',
  software: 'border-transparent bg-sky-100 text-sky-600',
  practice: 'border-transparent bg-coral-100 text-ink-950',
  companion: 'border-transparent bg-plum-100 text-plum-500',
};

const examplePrompts: { scene: SceneHint; text: string }[] = [
  { scene: 'concept', text: '什么是共鸣？我练习时怎么感受它？' },
  { scene: 'software', text: '普测软件录不到声音怎么办？' },
  { scene: 'practice', text: '带我做一个 5 分钟的气息练习' },
  { scene: 'companion', text: '快要上台展示了，我有点紧张' },
];

/** 把 Markdown 回答整理成适合朗读的口语文本（TTS 上限 500 字，截在句读处） */
function toSpeechText(markdown: string, max = 460): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, '。')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`|-]+/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (plain.length <= max) return plain;
  const cut = plain.slice(0, max);
  const lastStop = Math.max(
    cut.lastIndexOf('。'),
    cut.lastIndexOf('；'),
    cut.lastIndexOf('，'),
  );
  return lastStop > max * 0.5 ? cut.slice(0, lastStop + 1) : cut;
}

function ChatWorkspace() {
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const [scene, setScene] = useState<SceneHint | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceTip, setVoiceTip] = useState<string | null>(null);

  // 助教朗读（讲述态）
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [ttsLoading, setTtsLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const lastQuestionRef = useRef<string>('');
  const speakAudioRef = useRef<HTMLAudioElement | null>(null);
  const speakUrlRef = useRef<string | null>(null);

  // 真实音频电平来源：聆听（麦克风）/ 讲述（TTS）共用
  const { analyser, attachStream, attachElement, detach } = useAudioAnalyser();

  // 初始：读取 URL 场景参数 + 会话列表
  useEffect(() => {
    const sceneParam = searchParams.get('scene') as SceneHint | null;
    if (sceneParam && sceneOptions.some((s) => s.id === sceneParam)) {
      setScene(sceneParam);
    }
    fetch('/api/conversations')
      .then((r) => r.json())
      .then((d) => setConversations(d.conversations ?? []))
      .catch(() => {});
  }, [searchParams]);

  // 消息变化时滚到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);

  // 卸载时停止录音、媒体流与朗读
  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.stop();
      }
      speakAudioRef.current?.pause();
      if (speakUrlRef.current) {
        URL.revokeObjectURL(speakUrlRef.current);
      }
    };
  }, []);

  /** 停止朗读并回收音频资源 */
  const stopSpeak = useCallback(() => {
    speakAudioRef.current?.pause();
    speakAudioRef.current = null;
    if (speakUrlRef.current) {
      URL.revokeObjectURL(speakUrlRef.current);
      speakUrlRef.current = null;
    }
    setSpeakingId(null);
    setTtsLoading(false);
    detach();
  }, [detach]);

  /** 朗读回答：TTS → 同源 blob → 真实振幅驱动声场讲述态 */
  const speakMessage = useCallback(
    async (message: ChatUiMessage) => {
      if (speakingId === message.id) {
        stopSpeak();
        return;
      }
      stopSpeak();
      setSpeakingId(message.id);
      setTtsLoading(true);
      try {
        const text = toSpeechText(message.content);
        if (!text) throw new Error('empty');
        const r = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        const d = await r.json();
        if (!d.audioUri) throw new Error('no audio');
        const { audio, objectUrl } = await createAnalysedAudio(
          d.audioUri,
          attachElement,
        );
        speakAudioRef.current = audio;
        speakUrlRef.current = objectUrl;
        audio.onended = () => stopSpeak();
        audio.onerror = () => stopSpeak();
        await audio.play();
      } catch {
        setSpeakingId(null);
        setVoiceTip('朗读暂时不可用，可以直接阅读文字');
      } finally {
        setTtsLoading(false);
      }
    },
    [speakingId, stopSpeak, attachElement],
  );

  const loadConversation = useCallback(async (id: string) => {
    setConversationId(id);
    try {
      const r = await fetch(`/api/conversations/${id}/messages`);
      const d = await r.json();
      setMessages(
        (d.messages ?? []).map(
          (m: {
            id: string;
            role: 'user' | 'assistant';
            content: string;
            intent?: ChatUiMessage['intent'];
            citations?: ChatUiMessage['citations'];
            actions?: ChatUiMessage['actions'];
            safety?: ChatUiMessage['safety'];
          }) => ({ ...m }),
        ),
      );
    } catch {
      setMessages([]);
    }
  }, []);

  const startNewConversation = useCallback(() => {
    setConversationId(null);
    setMessages([]);
    setInput('');
    textareaRef.current?.focus();
  }, []);

  const send = useCallback(
    async (text?: string) => {
      const content = (text ?? input).trim();
      if (!content || sending) return;
      if (speakingId) stopSpeak(); // 不在录音时误拆麦克风分析器
      setInput('');
      setSending(true);
      lastQuestionRef.current = content;

      const userMsg: ChatUiMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        content,
      };
      const pendingId = `a-${Date.now()}`;
      const pending: ChatUiMessage = {
        id: pendingId,
        role: 'assistant',
        content: '',
        waiting: true,
        streaming: true,
      };
      setMessages((prev) => [...prev, userMsg, pending]);

      try {
        const response = await fetch('/api/chat/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            conversationId: conversationId ?? undefined,
            message: content,
            sceneHint: scene,
          }),
        });

        if (!response.ok || !response.body) {
          throw new Error('bad response');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const applyEvent = (event: StreamEvent) => {
          setMessages((prev) =>
            prev.map((m) => {
              if (m.id !== pendingId) return m;
              switch (event.type) {
                case 'meta':
                  return {
                    ...m,
                    intent: event.intent,
                    waiting: false,
                  };
                case 'delta':
                  return {
                    ...m,
                    waiting: false,
                    content: m.content + event.content,
                  };
                case 'citations':
                  return { ...m, citations: event.citations };
                case 'actions':
                  return { ...m, actions: event.actions };
                case 'safety':
                  return { ...m, safety: event.safety };
                case 'done':
                  return { ...m, streaming: false, waiting: false };
                case 'error':
                  return {
                    ...m,
                    streaming: false,
                    waiting: false,
                    failed: true,
                    content: event.message,
                  };
                default:
                  return m;
              }
            }),
          );
          if (event.type === 'meta' && !conversationId) {
            setConversationId(event.conversationId);
          }
        };

        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const parts = buffer.split('\n\n');
          buffer = parts.pop() ?? '';
          for (const part of parts) {
            const line = part.trim();
            if (line.startsWith('data: ')) {
              applyEvent(JSON.parse(line.slice(6)) as StreamEvent);
            }
          }
        }
        if (buffer.trim().startsWith('data: ')) {
          applyEvent(JSON.parse(buffer.trim().slice(6)) as StreamEvent);
        }
        // 兜底：确保流状态关闭
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId
              ? { ...m, streaming: false, waiting: false }
              : m,
          ),
        );
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === pendingId
              ? {
                  ...m,
                  streaming: false,
                  waiting: false,
                  failed: true,
                  content:
                    '网络似乎不太稳定。你的问题已保留，点击下方「重试」即可。',
                }
              : m,
          ),
        );
      } finally {
        setSending(false);
        // 刷新会话列表
        fetch('/api/conversations')
          .then((r) => r.json())
          .then((d) => setConversations(d.conversations ?? []))
          .catch(() => {});
      }
    },
    [input, sending, conversationId, scene, speakingId, stopSpeak],
  );

  const retry = useCallback(() => {
    if (lastQuestionRef.current) {
      setMessages((prev) => prev.slice(0, -2));
      void send(lastQuestionRef.current);
    }
  }, [send]);

  /** 语音转文字（可选能力：先转写后进入同一工作流）；录音电平实时驱动声场聆听态 */
  const toggleVoice = useCallback(async () => {
    if (listening) {
      recorderRef.current?.stop();
      setListening(false);
      detach();
      return;
    }
    setVoiceTip(null);
    stopSpeak();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      attachStream(stream); // 真实麦克风电平 → 声场涟漪
      // 优先选择 ASR 兼容的编码（m4a/mp4），退化到浏览器默认
      const preferred = [
        'audio/mp4',
        'audio/aac',
        'audio/webm;codecs=opus',
        'audio/webm',
      ].find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(
        stream,
        preferred ? { mimeType: preferred } : undefined,
      );
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        detach();
        setVoiceTip('正在转写…');
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType });
          const form = new FormData();
          form.append('audio', blob, 'voice.m4a');
          const r = await fetch('/api/asr', { method: 'POST', body: form });
          const d = await r.json();
          if (d.text) {
            setInput((prev) => (prev ? `${prev} ${d.text}` : d.text));
            setVoiceTip(null);
            textareaRef.current?.focus();
          } else {
            setVoiceTip('没有听清，请再试一次或改用文字输入');
          }
        } catch {
          setVoiceTip('转写失败，请改用文字输入');
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
      setVoiceTip('正在聆听，再次点击结束');
    } catch {
      detach();
      setVoiceTip('未获得麦克风权限，可以直接文字输入，不影响使用');
    }
  }, [listening, attachStream, detach, stopSpeak]);

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1100px] gap-6 px-4 py-4 sm:px-6 sm:py-6">
        {/* 左侧：会话列表（桌面） */}
        <aside className="sticky top-24 hidden h-[calc(100dvh-8rem)] w-60 shrink-0 flex-col lg:flex">
          <button
            type="button"
            onClick={startNewConversation}
            className="flex min-h-11 items-center justify-center gap-2 rounded-md bg-ink-950 px-4 text-sm font-semibold text-paper-50 transition-colors duration-200 hover:bg-ink-700"
          >
            <MessageSquarePlus className="h-4 w-4" aria-hidden />
            新的提问
          </button>
          <div className="mt-4 flex-1 overflow-y-auto">
            <p className="px-1 text-xs font-medium tracking-wide text-ink-700">
              最近的对话
            </p>
            <ul className="mt-2 space-y-1">
              {conversations.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => void loadConversation(c.id)}
                    className={cn(
                      'flex min-h-11 w-full items-center rounded-md px-3 text-left text-sm transition-colors duration-200',
                      c.id === conversationId
                        ? 'bg-jade-100 font-medium text-ink-950'
                        : 'text-ink-700 hover:bg-paper-100',
                    )}
                  >
                    <span className="line-clamp-1">{c.title}</span>
                  </button>
                </li>
              ))}
              {conversations.length === 0 && (
                <li className="px-3 py-2 text-sm text-ink-700">
                  暂无历史对话
                </li>
              )}
            </ul>
          </div>
        </aside>

        {/* 中间：对话区 */}
        <section className="min-w-0 flex-1">
          <div className="reading-col">
            {/* 移动端场景切换 */}
            <div
              className="mb-4 flex gap-2 overflow-x-auto pb-1 lg:hidden"
              role="group"
              aria-label="场景切换"
            >
              {sceneOptions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setScene(scene === s.id ? null : s.id)}
                  className={cn(
                    'flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                    scene === s.id
                      ? sceneActiveClass[s.id]
                      : 'border-sand-200 bg-card text-ink-700',
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>

            {/* 消息列表 */}
            {messages.length === 0 ? (
              <div className="animate-fade-in">
                <div className="rounded-xl border border-sand-200 bg-card p-6 shadow-soft sm:p-8">
                  <div className="flex items-center gap-3.5">
                    <LogoMark className="h-11 w-11 shrink-0" />
                    <h1 className="font-display text-2xl font-bold text-ink-950 sm:text-3xl">
                      问问助教
                    </h1>
                  </div>
                  <p className="mt-3 leading-relaxed text-ink-700">
                    我是「小麦」——音频节目播音与主持 AI 智能教学与陪练智能体，你的《语音与发声》课程助教和练习伙伴。
                    概念原理、软件操作、发声练习，或者只是想聊聊学习状态，都可以直接问我。
                  </p>
                  <div className="mt-5 grid gap-2 sm:grid-cols-2">
                    {examplePrompts.map((p) => {
                      const Icon = sceneIcon[p.scene];
                      return (
                        <button
                          key={p.text}
                          type="button"
                          onClick={() => {
                            setScene(p.scene);
                            void send(p.text);
                          }}
                          className="flex min-h-11 items-center gap-2.5 rounded-lg border border-sand-200 bg-paper-50 px-4 py-3 text-left text-sm text-ink-950 transition-colors duration-200 hover:bg-paper-100"
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              sceneIconClass[p.scene],
                            )}
                            aria-hidden
                          />
                          {p.text}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4" aria-live="polite">
                {messages.map((m) =>
                  m.role === 'user' ? (
                    <div key={m.id} className="anim-rise flex justify-end">
                      <div className="max-w-[80%] rounded-2xl rounded-br-md bg-jade-600 px-4 py-2.5 text-[15px] leading-relaxed text-white sm:text-base">
                        {m.content}
                      </div>
                    </div>
                  ) : (
                    <div key={m.id} className="anim-rise">
                      <AssistantCard
                        message={m}
                        onFollowup={(prompt) => void send(prompt)}
                        onListen={(msg) => void speakMessage(msg)}
                        listenSpeaking={speakingId === m.id}
                        listenLoading={ttsLoading && speakingId === m.id}
                        listenAnalyser={speakingId === m.id ? analyser : null}
                      />
                      {m.failed && (
                        <button
                          type="button"
                          onClick={retry}
                          className="mt-2 flex min-h-11 items-center gap-1.5 rounded-md px-3 text-sm font-medium text-jade-600 hover:bg-jade-100"
                        >
                          <RotateCcw className="h-4 w-4" aria-hidden />
                          重试
                        </button>
                      )}
                    </div>
                  ),
                )}
              </div>
            )}
            <div ref={bottomRef} className="h-4" />
          </div>

          {/* 输入区 */}
          <div className="reading-col sticky bottom-20 mt-4 md:bottom-6">
            <div className="rounded-xl border border-sand-200 bg-card p-3 shadow-soft">
              {/* 聆听条：录音进行时，真实麦克风电平驱动声场 */}
              {listening && (
                <div
                  className="mb-2 flex items-center gap-3 rounded-lg bg-coral-100 px-3 py-2"
                  role="status"
                >
                  <span className="h-12 w-12 shrink-0" aria-hidden>
                    <VoiceField mode="listening" analyser={analyser} />
                  </span>
                  <p className="min-w-0 flex-1 text-sm leading-snug text-ink-950">
                    正在聆听你的声音
                    <span className="mt-0.5 block text-xs text-ink-700">
                      声场随你的声音起伏，说完点击右侧方块结束
                    </span>
                  </p>
                </div>
              )}
              {/* 桌面场景切换 */}
              <div
                className="mb-2 hidden gap-1.5 lg:flex"
                role="group"
                aria-label="场景切换"
              >
                {sceneOptions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setScene(scene === s.id ? null : s.id)}
                    title={s.hint}
                    className={cn(
                      'min-h-9 rounded-full px-3.5 text-sm font-medium transition-colors duration-200',
                      scene === s.id
                        ? sceneActiveClass[s.id]
                        : 'text-ink-700 hover:bg-paper-100',
                    )}
                  >
                    {s.label}
                  </button>
                ))}
                {scene && (
                  <span className="ml-auto self-center text-xs text-ink-700">
                    已手动指定场景，助教将按「
                    {sceneOptions.find((s) => s.id === scene)?.label}
                    」处理
                  </span>
                )}
              </div>
              <div className="flex items-end gap-2">
                <label htmlFor="chat-input" className="sr-only">
                  输入你的问题
                </label>
                <textarea
                  id="chat-input"
                  ref={textareaRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void send();
                    }
                  }}
                  placeholder="输入你的问题，Enter 发送，Shift+Enter 换行"
                  rows={1}
                  className="max-h-36 min-h-11 flex-1 resize-none rounded-md border border-sand-200 bg-paper-50 px-3.5 py-2.5 text-[15px] text-ink-950 placeholder:text-ink-700/60 focus:border-jade-600 focus:outline-none sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => void toggleVoice()}
                  aria-label={listening ? '结束语音输入' : '语音输入'}
                  aria-pressed={listening}
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-md border transition-colors duration-200',
                    listening
                      ? 'border-coral-500 bg-coral-100 text-coral-500'
                      : 'border-sand-200 text-ink-700 hover:bg-paper-100',
                  )}
                >
                  {listening ? (
                    <Square className="h-4 w-4" aria-hidden />
                  ) : (
                    <Mic className="h-4.5 w-4.5" aria-hidden />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => void send()}
                  disabled={!input.trim() || sending}
                  aria-label="发送"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-jade-600 text-white transition-all duration-200 hover:brightness-110 disabled:cursor-not-allowed disabled:bg-sand-200 disabled:text-ink-700"
                >
                  {sending ? (
                    <Loader2 className="h-4.5 w-4.5 animate-spin" aria-hidden />
                  ) : (
                    <SendHorizonal className="h-4.5 w-4.5" aria-hidden />
                  )}
                </button>
              </div>
              {voiceTip && (
                <p className="mt-2 px-1 text-xs text-ink-700" role="status">
                  {voiceTip}
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function ChatPage() {
  return (
    <Suspense>
      <ChatWorkspace />
    </Suspense>
  );
}

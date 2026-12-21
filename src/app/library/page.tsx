'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  CircleCheck,
  CircleHelp,
  Loader2,
  Send,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/shell/app-shell';
import { cn } from '@/lib/utils';
import type { KnowledgeChunk, SoftwareGuide } from '@/lib/types';

type Tab = 'cards' | 'guides' | 'faq';

const tabs: {
  id: Tab;
  label: string;
  icon: typeof BookOpen;
  iconClass: string;
}[] = [
  { id: 'cards', label: '知识卡片', icon: BookOpen, iconClass: 'text-jade-600' },
  { id: 'guides', label: '软件操作手册', icon: Wrench, iconClass: 'text-sky-600' },
  { id: 'faq', label: '常见问题', icon: CircleHelp, iconClass: 'text-sun-600' },
];

interface KnowledgeData {
  chunks: KnowledgeChunk[];
}

/** 软件指南详情：快速排查 → 分步勾选 → 仍未解决 */
function GuideDetail({
  guide,
  onBack,
  openHandoff,
}: {
  guide: SoftwareGuide;
  onBack: () => void;
  openHandoff: boolean;
}) {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [quickChecked, setQuickChecked] = useState<Record<number, boolean>>({});
  const [result, setResult] = useState<'resolved' | 'unresolved' | null>(null);
  const [showHandoff, setShowHandoff] = useState(openHandoff);
  const [handoffText, setHandoffText] = useState('');
  const [handoffSent, setHandoffSent] = useState(false);
  const [sending, setSending] = useState(false);

  const toggleStep = useCallback(
    (stepId: string) => {
      setChecked((prev) => {
        const next = { ...prev, [stepId]: !prev[stepId] };
        fetch(`/api/software-guides/${guide.id}/progress`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ stepId, done: next[stepId] }),
        }).catch(() => {});
        return next;
      });
    },
    [guide.id],
  );

  const submitHandoff = useCallback(async () => {
    setSending(true);
    try {
      await fetch('/api/handoffs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'software',
          summary:
            handoffText.trim() || `「${guide.title}」自助排查后仍未解决`,
          context: {
            软件: guide.software,
            指南: guide.title,
            已完成步骤:
              guide.steps
                .filter((s) => checked[s.id])
                .map((s) => s.title)
                .join('、') || '未勾选',
            需提供: guide.handoffFields.join('、'),
          },
        }),
      });
      setHandoffSent(true);
    } catch {
      setHandoffSent(false);
    } finally {
      setSending(false);
    }
  }, [guide, checked, handoffText]);

  const doneCount = guide.steps.filter((s) => checked[s.id]).length;

  return (
    <div className="animate-rise">
      <button
        type="button"
        onClick={onBack}
        className="flex min-h-11 items-center gap-1.5 rounded-md px-2 text-sm font-medium text-jade-600 hover:bg-jade-100"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        返回手册列表
      </button>

      <header className="mt-3">
        <p className="text-sm text-ink-700">{guide.software}</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ink-950 sm:text-3xl">
          {guide.title}
        </h1>
        <p className="mt-2 text-ink-700">{guide.summary}</p>
      </header>

      {/* 30 秒快速排查 */}
      <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
          先花 30 秒快速排查
        </h2>
        <ul className="mt-3 space-y-2">
          {guide.quickChecks.map((q, i) => (
            <li key={q}>
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg bg-paper-100 px-3.5 py-3">
                <input
                  type="checkbox"
                  checked={!!quickChecked[i]}
                  onChange={() =>
                    setQuickChecked((prev) => ({ ...prev, [i]: !prev[i] }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 accent-jade-600"
                />
                <span
                  className={cn(
                    'text-[15px] leading-relaxed text-ink-950',
                    quickChecked[i] && 'text-ink-700 line-through',
                  )}
                >
                  {q}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* 分步指导 */}
      <section className="mt-5 rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-ink-950">分步操作</h2>
          <span className="text-sm text-ink-700">
            已完成 {doneCount}/{guide.steps.length}
          </span>
        </div>
        <ol className="mt-4 space-y-3">
          {guide.steps.map((s) => {
            const done = !!checked[s.id];
            return (
              <li
                key={s.id}
                className={cn(
                  'rounded-lg border p-4 transition-colors duration-200',
                  done
                    ? 'border-success-600/30 bg-jade-100'
                    : 'border-sand-200 bg-paper-50',
                )}
              >
                <label className="flex cursor-pointer items-start gap-3">
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleStep(s.id)}
                    className="mt-1 h-4 w-4 shrink-0 accent-jade-600"
                  />
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'font-semibold text-ink-950',
                        done && 'text-ink-700',
                      )}
                    >
                      {s.order}. {s.title}
                    </p>
                    <dl className="mt-2 space-y-2 text-sm leading-relaxed">
                      <div>
                        <dt className="font-medium text-ink-700">操作</dt>
                        <dd className="mt-0.5 text-ink-950">{s.action}</dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1 font-medium text-success-600">
                          <CircleCheck className="h-3.5 w-3.5" aria-hidden />
                          成功标志
                        </dt>
                        <dd className="mt-0.5 text-ink-950">
                          {s.successSignal}
                        </dd>
                      </div>
                      <div>
                        <dt className="flex items-center gap-1 font-medium text-warning-600">
                          <CircleHelp className="h-3.5 w-3.5" aria-hidden />
                          失败怎么办
                        </dt>
                        <dd className="mt-0.5 text-ink-950">{s.fallback}</dd>
                      </div>
                    </dl>
                  </div>
                </label>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 结果提交 / 转人工 */}
      <section className="mt-5 rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
        <h2 className="text-lg font-semibold text-ink-950">问题解决了吗？</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setResult('resolved');
              fetch(`/api/software-guides/${guide.id}/progress`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ stepId: 'final', done: true, resolved: 'resolved' }),
              }).catch(() => {});
            }}
            className={cn(
              'flex min-h-11 items-center gap-1.5 rounded-md px-5 font-medium transition-colors duration-200',
              result === 'resolved'
                ? 'bg-success-600 text-white'
                : 'border border-sand-200 bg-paper-50 text-ink-950 hover:bg-paper-100',
            )}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden />
            已解决
          </button>
          <button
            type="button"
            onClick={() => {
              setResult('unresolved');
              setShowHandoff(true);
            }}
            className={cn(
              'min-h-11 rounded-md px-5 font-medium transition-colors duration-200',
              result === 'unresolved'
                ? 'bg-ink-950 text-paper-50'
                : 'border border-sand-200 bg-paper-50 text-ink-950 hover:bg-paper-100',
            )}
          >
            仍未解决
          </button>
        </div>

        {result === 'resolved' && (
          <p className="mt-3 rounded-lg bg-jade-100 px-4 py-3 text-sm text-ink-950">
            太好了。这个排查路径已记录，之后遇到同类问题会更快。
          </p>
        )}

        {showHandoff && (
          <div className="mt-4 rounded-lg border border-sand-200 bg-paper-100 p-4">
            {handoffSent ? (
              <p className="flex items-center gap-2 text-sm font-medium text-success-600">
                <CheckCircle2 className="h-4 w-4" aria-hidden />
                已提交给老师，处理结果会在「我的成长」附近通知你。
              </p>
            ) : (
              <>
                <p className="text-sm leading-relaxed text-ink-700">
                  提交时会自动附上：{guide.handoffFields.join('、')}
                  以及你已勾选的排查步骤，老师不用再从头问起。
                </p>
                <label
                  htmlFor="handoff-desc"
                  className="mt-3 block text-sm font-medium text-ink-950"
                >
                  补充说明（错误提示、截图描述等）
                </label>
                <textarea
                  id="handoff-desc"
                  value={handoffText}
                  onChange={(e) => setHandoffText(e.target.value)}
                  rows={2}
                  maxLength={300}
                  className="mt-1.5 w-full rounded-md border border-sand-200 bg-card px-3 py-2 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void submitHandoff()}
                  disabled={sending}
                  className="mt-3 flex min-h-11 items-center gap-1.5 rounded-md bg-jade-600 px-5 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  ) : (
                    <Send className="h-4 w-4" aria-hidden />
                  )}
                  提交给老师
                </button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function LibraryContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(
    searchParams.get('tab') === 'guides' ? 'guides' : 'cards',
  );
  const [knowledge, setKnowledge] = useState<KnowledgeData | null>(null);
  const [guides, setGuides] = useState<
    { id: string; title: string; software: string; summary: string; stepCount: number }[]
  >([]);
  const [activeGuide, setActiveGuide] = useState<SoftwareGuide | null>(null);
  const [guideLoading, setGuideLoading] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    fetch('/api/knowledge?include=chunks')
      .then((r) => r.json())
      .then((d) => setKnowledge(d))
      .catch(() => {});
    fetch('/api/software-guides')
      .then((r) => r.json())
      .then((d) => setGuides(d.guides ?? []))
      .catch(() => {});
  }, []);

  // URL 携带 guide 参数时直接打开对应手册
  useEffect(() => {
    const guideId = searchParams.get('guide');
    if (guideId) {
      setTab('guides');
      setGuideLoading(true);
      fetch(`/api/software-guides/${guideId}`)
        .then((r) => r.json())
        .then((d) => setActiveGuide(d.guide ?? null))
        .catch(() => {})
        .finally(() => setGuideLoading(false));
    }
  }, [searchParams]);

  // URL 携带 chunk 参数（来自问问助教的引用跳转）：切到对应分类、展开并滚动定位
  useEffect(() => {
    const chunkId = searchParams.get('chunk');
    if (!chunkId || !knowledge) return;
    const chunk = (knowledge.chunks ?? []).find((c) => c.id === chunkId);
    if (!chunk) return;
    if (chunk.category === 'software') {
      // 软件类片段展示为操作手册，切到手册 Tab（无卡片锚点）
      setTab('guides');
      return;
    }
    setTab(chunk.category === 'faq' ? 'faq' : 'cards');
    setExpanded((prev) => ({ ...prev, [chunkId]: true }));
    // 等待 tab 切换渲染完成后再滚动
    const timer = setTimeout(() => {
      document
        .getElementById(`chunk-${chunkId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
    return () => clearTimeout(timer);
  }, [searchParams, knowledge]);

  const openGuide = useCallback((id: string) => {
    setGuideLoading(true);
    fetch(`/api/software-guides/${id}`)
      .then((r) => r.json())
      .then((d) => setActiveGuide(d.guide ?? null))
      .catch(() => {})
      .finally(() => setGuideLoading(false));
  }, []);

  const cards = (knowledge?.chunks ?? []).filter((c) => c.category === 'theory');
  const faqs = (knowledge?.chunks ?? []).filter((c) => c.category === 'faq');

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10">
        {!activeGuide && (
          <>
            <header>
              <h1 className="font-display text-3xl font-bold text-ink-950">
                课程资料
              </h1>
              <p className="mt-2 text-ink-700">
                知识卡、普测软件操作手册与常见问题。助教的每个专业回答都来自这里。
              </p>
            </header>

            {/* 标签页 */}
            <div
              className="mt-6 flex gap-2 overflow-x-auto pb-1"
              role="tablist"
              aria-label="资料分类"
            >
              {tabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  onClick={() => setTab(t.id)}
                  className={cn(
                    'flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                    tab === t.id
                      ? 'border-transparent bg-jade-100 text-ink-950'
                      : 'border-sand-200 bg-card text-ink-700 hover:bg-paper-100',
                  )}
                >
                  <t.icon className={cn('h-4 w-4', t.iconClass)} aria-hidden />
                  {t.label}
                </button>
              ))}
            </div>
          </>
        )}

        {guideLoading && (
          <div className="mt-10 flex justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-jade-600" aria-label="加载中" />
          </div>
        )}

        {activeGuide ? (
          <GuideDetail
            guide={activeGuide}
            onBack={() => setActiveGuide(null)}
            openHandoff={searchParams.get('handoff') === '1'}
          />
        ) : (
          !guideLoading && (
            <div className="mt-6">
              {/* 知识卡 */}
              {tab === 'cards' && (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {cards.map((c) => {
                    const isOpen = !!expanded[c.id];
                    return (
                      <article
                        key={c.id}
                        id={`chunk-${c.id}`}
                        className="scroll-mt-24 rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm"
                      >
                        <span className="inline-block rounded-full bg-jade-100 px-3 py-0.5 text-xs font-medium text-ink-950">
                          {c.anchor}
                        </span>
                        <h2 className="mt-3 text-lg font-semibold text-ink-950">
                          {c.title}
                        </h2>
                        <p
                          className={cn(
                            'mt-2 text-sm leading-relaxed text-ink-700',
                            !isOpen && 'line-clamp-3',
                          )}
                        >
                          {c.content}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setExpanded((prev) => ({
                              ...prev,
                              [c.id]: !prev[c.id],
                            }))
                          }
                          className="mt-3 flex min-h-11 items-center gap-1 rounded-md px-2 text-sm font-medium text-jade-600 hover:bg-jade-100"
                          aria-expanded={isOpen}
                        >
                          {isOpen ? '收起' : '展开全文'}
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 transition-transform duration-200',
                              isOpen && 'rotate-180',
                            )}
                            aria-hidden
                          />
                        </button>
                        <p className="mt-1 text-xs text-ink-700">
                          {c.docTitle} · {c.version}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}

              {/* 软件手册 */}
              {tab === 'guides' && (
                <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {guides.map((g) => (
                    <li key={g.id}>
                      <button
                        type="button"
                        onClick={() => openGuide(g.id)}
                        className="flex h-full w-full flex-col rounded-xl border border-sand-200 bg-card p-5 text-left shadow-soft-sm transition-shadow duration-200 hover:shadow-soft"
                      >
                        <span className="inline-block w-fit rounded-full bg-paper-100 px-3 py-0.5 text-xs font-medium text-ink-700">
                          {g.software}
                        </span>
                        <h2 className="mt-3 text-lg font-semibold text-ink-950">
                          {g.title}
                        </h2>
                        <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-700">
                          {g.summary}
                        </p>
                        <span className="mt-4 flex items-center gap-1 text-sm font-medium text-jade-600">
                          查看 {g.stepCount} 步操作
                          <ChevronDown
                            className="h-4 w-4 -rotate-90"
                            aria-hidden
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {/* 常见问题 */}
              {tab === 'faq' && (
                <ul className="space-y-3">
                  {faqs.map((c) => {
                    const isOpen = !!expanded[c.id];
                    return (
                      <li
                        key={c.id}
                        id={`chunk-${c.id}`}
                        className="scroll-mt-24 rounded-xl border border-sand-200 bg-card shadow-soft-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpanded((prev) => ({
                              ...prev,
                              [c.id]: !prev[c.id],
                            }))
                          }
                          aria-expanded={isOpen}
                          className="flex min-h-14 w-full items-center justify-between gap-3 px-5 py-4 text-left"
                        >
                          <span className="font-semibold text-ink-950">
                            {c.title}
                          </span>
                          <ChevronDown
                            className={cn(
                              'h-4 w-4 shrink-0 text-ink-700 transition-transform duration-200',
                              isOpen && 'rotate-180',
                            )}
                            aria-hidden
                          />
                        </button>
                        {isOpen && (
                          <p className="border-t border-sand-200 px-5 py-4 leading-relaxed text-ink-700">
                            {c.content}
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )
        )}
      </div>
    </AppShell>
  );
}

export default function LibraryPage() {
  return (
    <Suspense>
      <LibraryContent />
    </Suspense>
  );
}

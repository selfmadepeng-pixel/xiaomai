'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Dumbbell,
  FileText,
  Loader2,
  Newspaper,
  Plus,
  Sparkles,
} from 'lucide-react';
import { TeacherShell } from '@/components/shell/teacher-shell';
import { authFetch } from '@/lib/auth/api-client';
import { cn } from '@/lib/utils';

interface ChunkItem {
  id: string;
  docTitle: string;
  anchor: string;
  title: string;
  content: string;
  category: string;
  version: string;
  status: 'published' | 'draft' | 'archived';
}

interface DocItem {
  id: string;
  title: string;
  type: string;
  version: string;
  status: string;
  chunkCount: number;
  updatedAt: string;
}

interface ExerciseItem {
  id: string;
  title: string;
  category: string;
  durationMin: number;
  level: string;
  status: 'published' | 'draft' | 'archived';
}

interface ScriptItem {
  id: string;
  title: string;
  category: string;
  level: string;
  estSeconds: number;
  tips: string[];
  content: string;
  status: 'published' | 'draft' | 'archived';
}

interface KnowledgeData {
  documents: DocItem[];
  chunks: ChunkItem[];
  exercises: ExerciseItem[];
  scripts: ScriptItem[];
}

const statusMeta: Record<string, { label: string; className: string }> = {
  published: { label: '已上线', className: 'bg-jade-100 text-ink-950' },
  draft: { label: '草稿', className: 'bg-paper-100 text-ink-700' },
  archived: { label: '已归档', className: 'bg-sand-200 text-ink-700' },
};

const categoryLabel: Record<string, string> = {
  theory: '课程理论',
  software: '软件指南',
  faq: '常见问题',
};

const exerciseCategoryLabel: Record<string, string> = {
  breath: '呼吸与气息',
  resonance: '共鸣与音色',
  articulation: '咬字与吐字',
  rhythm: '节奏与表达',
};

const scriptCategoryLabel: Record<string, string> = {
  news: '新闻播报',
  literary: '文艺稿件',
  hosting: '节目主持',
  commercial: '广告配音',
};

const scriptCategoryChip: Record<string, string> = {
  news: 'bg-sky-100 text-sky-600',
  literary: 'bg-plum-100 text-plum-500',
  hosting: 'bg-jade-100 text-jade-600',
  commercial: 'bg-coral-100 text-coral-500',
};

type MaterialTab = 'chunks' | 'exercises' | 'scripts';

/** 解析 AI 修订流式输出：第 1 行标题 → 空行 → 正文 → ---TIPS--- → 每行一条播读提示 */
function parseRevisedScript(text: string): {
  title: string;
  content: string;
  tips: string[];
} {
  const [headPart, tipsPart = ''] = text.split('---TIPS---');
  const nl = headPart.indexOf('\n');
  const title = (nl === -1 ? headPart : headPart.slice(0, nl)).trim();
  const content = (nl === -1 ? '' : headPart.slice(nl + 1))
    .replace(/^\n+/, '')
    .trimEnd();
  const tips = tipsPart
    .split('\n')
    .map((t) => t.trim().replace(/^[-*•·\d]+[.、)]?\s*/, ''))
    .filter(Boolean);
  return { title, content, tips };
}

export default function TeacherKnowledgePage() {
  const [data, setData] = useState<KnowledgeData | null>(null);
  const [pending, setPending] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [tab, setTab] = useState<MaterialTab>('chunks');

  // 新建练习表单
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [objective, setObjective] = useState('');
  const [category, setCategory] = useState('breath');
  const [durationMin, setDurationMin] = useState(5);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // 新建范本表单
  const [showScriptForm, setShowScriptForm] = useState(false);
  const [sTitle, setSTitle] = useState('');
  const [sCategory, setSCategory] = useState('news');
  const [sLevel, setSLevel] = useState<'入门' | '进阶'>('入门');
  const [sContent, setSContent] = useState('');
  const [sTips, setSTips] = useState('');
  const [sSaving, setSSaving] = useState(false);
  const [sError, setSError] = useState('');

  // AI 稿件处理（范本库新建表单内）
  const [aiRaw, setAiRaw] = useState('');
  const [aiOutput, setAiOutput] = useState('');
  const [aiStreaming, setAiStreaming] = useState(false);
  const [aiError, setAiError] = useState('');
  const [aiApplied, setAiApplied] = useState(false);
  const aiAbortRef = useRef<AbortController | null>(null);

  // 卸载时中断未完成的 AI 流
  useEffect(() => () => aiAbortRef.current?.abort(), []);

  const load = useCallback(() => {
    authFetch('/api/teacher/knowledge')
      .then((r) => (r ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, []);

  useEffect(load, [load]);

  const act = useCallback(
    async (id: string, action: 'publish' | 'archive') => {
      setPending(id);
      try {
        await authFetch('/api/teacher/knowledge', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'chunk', id, action }),
        });
        load();
      } finally {
        setPending(null);
      }
    },
    [load],
  );

  const publishExercise = useCallback(
    async (id: string) => {
      setPending(id);
      try {
        await authFetch('/api/teacher/knowledge', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'exercise', id, action: 'publish' }),
        });
        load();
      } finally {
        setPending(null);
      }
    },
    [load],
  );

  const createExercise = useCallback(
    async (publishNow: boolean) => {
      setError('');
      if (!title.trim() || !objective.trim()) {
        setError('请填写练习标题与目标后再保存。');
        return;
      }
      setSaving(true);
      try {
        const res = await authFetch('/api/exercises', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title,
            objective,
            category,
            durationMin,
            publish: publishNow,
          }),
        });
        if (!res) return;
        if (!res.ok) {
          const d = await res.json();
          setError(d.error ?? '保存失败，请重试。');
          return;
        }
        setTitle('');
        setObjective('');
        setShowForm(false);
        load();
      } finally {
        setSaving(false);
      }
    },
    [title, objective, category, durationMin, load],
  );

  const actScript = useCallback(
    async (id: string, action: 'publish' | 'archive') => {
      setPending(id);
      try {
        await authFetch('/api/teacher/knowledge', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind: 'script', id, action }),
        });
        load();
      } finally {
        setPending(null);
      }
    },
    [load],
  );

  const createScript = useCallback(
    async (publishNow: boolean) => {
      setSError('');
      if (!sTitle.trim() || !sContent.trim()) {
        setSError('请填写范本标题与正文后再保存。');
        return;
      }
      setSSaving(true);
      try {
        const res = await authFetch('/api/scripts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: sTitle,
            category: sCategory,
            level: sLevel,
            content: sContent,
            tips: sTips
              .split('\n')
              .map((t) => t.trim())
              .filter(Boolean),
            publish: publishNow,
          }),
        });
        if (!res) return;
        if (!res.ok) {
          const d = await res.json();
          setSError(d.error ?? '保存失败，请重试。');
          return;
        }
        setSTitle('');
        setSContent('');
        setSTips('');
        setAiRaw('');
        setAiOutput('');
        setAiError('');
        setAiApplied(false);
        setShowScriptForm(false);
        load();
      } finally {
        setSSaving(false);
      }
    },
    [sTitle, sCategory, sLevel, sContent, sTips, load],
  );

  // AI 稿件处理：SSE 流式修订（契约：第 1 行标题 → 空行 → 正文 → ---TIPS--- → 每行一条提示）
  const runAiRevise = useCallback(async () => {
    setAiError('');
    setAiApplied(false);
    const raw = aiRaw.trim();
    if (raw.length < 20) {
      setAiError('请先粘贴至少 20 字的原始稿件（微信推文、活动通知等）。');
      return;
    }
    if (raw.length > 3000) {
      setAiError('原始稿件过长（最多 3000 字），请删减后分段处理。');
      return;
    }
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    setAiStreaming(true);
    setAiOutput('');
    try {
      const res = await authFetch('/api/scripts/ai-revise', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ raw }),
        signal: ctrl.signal,
      });
      if (!res) return;
      if (!res.ok || !res.body) {
        const d = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setAiError(d?.error ?? 'AI 修订失败，请稍后重试。');
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let acc = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';
        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          try {
            const data = JSON.parse(line.slice(5)) as
              | { type: 'delta'; content: string }
              | { type: 'done' }
              | { type: 'error'; message: string };
            if (data.type === 'delta') {
              acc += data.content;
              setAiOutput(acc);
            } else if (data.type === 'error') {
              setAiError(data.message);
            }
          } catch {
            /* 忽略不完整的事件行 */
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setAiError('网络异常，AI 修订未完成，请重试。');
      }
    } finally {
      if (aiAbortRef.current === ctrl) setAiStreaming(false);
    }
  }, [aiRaw]);

  /** 把 AI 产出回填到范本表单（教师可继续编辑） */
  const applyAiResult = useCallback(() => {
    const { title, content, tips } = parseRevisedScript(aiOutput);
    if (!content) return;
    if (title) setSTitle(title.slice(0, 40));
    setSContent(content);
    if (tips.length > 0) setSTips(tips.slice(0, 5).join('\n'));
    setAiApplied(true);
  }, [aiOutput]);

  const chunks = (data?.chunks ?? []).filter(
    (c) => filter === 'all' || c.category === filter,
  );
  const exerciseItems = data?.exercises ?? [];
  const scriptItems = data?.scripts ?? [];
  const aiRevised = parseRevisedScript(aiOutput);

  return (
    <TeacherShell>
      <div className="mb-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-ink-700">Course Materials</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink-950">资料管理</h1>
        <p className="mt-2 text-sm text-ink-700">
          管理课程资料：知识片段的发布归档实时作用于助教检索；练习库面向学生端发布。
        </p>
      </div>

      {/* 资料类别切换 */}
      <div className="mb-6 inline-flex gap-1 rounded-2xl border border-white/10 bg-card p-1">
        {(
          [
            { key: 'chunks' as const, label: '知识片段' },
            { key: 'exercises' as const, label: '练习库' },
            { key: 'scripts' as const, label: '范本库' },
          ]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'min-h-11 rounded-xl px-5 text-sm font-medium transition-colors',
              tab === t.key
                ? 'bg-jade-600 text-white'
                : 'text-ink-700 hover:text-ink-950',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'chunks' && (
      <>
      {/* 文档概览 */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.documents ?? []).map((d) => (
          <article
            key={d.id}
            className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <FileText className="h-5 w-5 shrink-0 text-jade-600" aria-hidden />
              <span
                className={cn(
                  'rounded-full px-2.5 py-0.5 text-xs font-medium',
                  statusMeta[d.status]?.className,
                )}
              >
                {statusMeta[d.status]?.label ?? d.status}
              </span>
            </div>
            <h2 className="mt-3 font-semibold text-ink-950">{d.title}</h2>
            <p className="mt-1 text-sm text-ink-700">
              {categoryLabel[d.type] ?? d.type} · {d.chunkCount} 个片段 ·{' '}
              {d.version}
            </p>
          </article>
        ))}
      </section>

      {/* 知识片段管理 */}
      <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
            <BookOpen className="h-5 w-5 text-jade-600" aria-hidden />
            知识片段（{chunks.length}）
          </h2>
          <div className="relative">
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              aria-label="按分类筛选"
              className="min-h-11 appearance-none rounded-md border border-sand-200 bg-paper-50 py-0 pl-3 pr-9 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
            >
              <option value="all">全部分类</option>
              <option value="theory">课程理论</option>
              <option value="software">软件指南</option>
              <option value="faq">常见问题</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700"
              aria-hidden
            />
          </div>
        </div>

        <ul className="mt-4 divide-y divide-sand-200">
          {chunks.map((c) => (
            <li key={c.id} className="py-3">
              <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
                <button
                  type="button"
                  onClick={() => setExpandedId((v) => (v === c.id ? null : c.id))}
                  aria-expanded={expandedId === c.id}
                  className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
                >
                  <p className="font-medium text-ink-950">
                    {c.title}
                    <span className="ml-2 rounded-full bg-paper-100 px-2 py-0.5 text-xs font-normal text-ink-700">
                      {c.anchor}
                    </span>
                    <ChevronDown
                      className={cn(
                        'ml-1 inline h-4 w-4 text-ink-700 transition-transform duration-200',
                        expandedId === c.id && 'rotate-180',
                      )}
                      aria-hidden
                    />
                  </p>
                  <p className="mt-0.5 text-sm text-ink-700">
                    {c.docTitle} · {categoryLabel[c.category] ?? c.category} ·{' '}
                    {c.version}
                  </p>
                </button>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    statusMeta[c.status]?.className,
                  )}
                >
                  {statusMeta[c.status]?.label ?? c.status}
                </span>
                {c.status === 'draft' && (
                  <button
                    type="button"
                    disabled={pending === c.id}
                    onClick={() => void act(c.id, 'publish')}
                    className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-3.5 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                  >
                    {pending === c.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                    )}
                    审核上线
                  </button>
                )}
                {c.status === 'published' && (
                  <button
                    type="button"
                    disabled={pending === c.id}
                    onClick={() => void act(c.id, 'archive')}
                    className="min-h-11 rounded-md border border-sand-200 px-3.5 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-paper-100 disabled:opacity-60"
                  >
                    归档
                  </button>
                )}
              </div>
              {expandedId === c.id && (
                <div className="mt-3 whitespace-pre-wrap rounded-lg border border-sand-200 bg-paper-100 px-4 py-3 text-sm leading-relaxed text-ink-950">
                  {c.content}
                </div>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
          内容流转遵循「草稿 → 教师审核 → 上线 → 版本归档」。只有「已上线」的片段会进入助教检索范围，保证回答可追溯。
        </p>
      </section>
      </>
      )}

      {/* 练习库管理 */}
      {tab === 'exercises' && (
        <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <Dumbbell className="h-5 w-5 text-jade-600" aria-hidden />
              全部练习（{exerciseItems.length}）
            </h2>
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-3.5 text-sm font-medium text-white transition-all duration-200 hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden />
              新建练习
            </button>
          </div>

          {showForm && (
            <div className="mt-4 space-y-3 rounded-lg border border-sand-200 bg-paper-100 p-4">
              <div>
                <label htmlFor="t-title" className="text-sm font-medium text-ink-950">
                  练习标题
                </label>
                <input
                  id="t-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="如：气泡音唤醒练习"
                  className="mt-1 min-h-11 w-full rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 placeholder:text-ink-700/70 focus:border-jade-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="t-obj" className="text-sm font-medium text-ink-950">
                  练习目标
                </label>
                <textarea
                  id="t-obj"
                  value={objective}
                  onChange={(e) => setObjective(e.target.value)}
                  rows={2}
                  placeholder="学生完成这个练习能获得什么"
                  className="mt-1 w-full rounded-md border border-sand-200 bg-paper-50 px-3 py-2 text-sm text-ink-950 placeholder:text-ink-700/70 focus:border-jade-600 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="t-cat" className="text-sm font-medium text-ink-950">
                    分类
                  </label>
                  <select
                    id="t-cat"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1 min-h-11 rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                  >
                    <option value="breath">呼吸与气息</option>
                    <option value="resonance">共鸣与音色</option>
                    <option value="articulation">咬字与吐字</option>
                    <option value="rhythm">节奏与表达</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="t-dur" className="text-sm font-medium text-ink-950">
                    预计时长（分钟）
                  </label>
                  <input
                    id="t-dur"
                    type="number"
                    min={3}
                    max={20}
                    value={durationMin}
                    onChange={(e) => setDurationMin(Number(e.target.value))}
                    className="mt-1 min-h-11 w-28 rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                  />
                </div>
              </div>
              {error && (
                <p className="text-sm text-danger-600" role="alert">
                  {error}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void createExercise(true)}
                  className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-4 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  保存并上线
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void createExercise(false)}
                  className="min-h-11 rounded-md border border-sand-200 px-4 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-card disabled:opacity-60"
                >
                  存为草稿
                </button>
              </div>
            </div>
          )}

          <ul className="mt-4 divide-y divide-sand-200">
            {exerciseItems.map((ex) => (
              <li
                key={ex.id}
                className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink-950">{ex.title}</p>
                  <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-700">
                    <span>{exerciseCategoryLabel[ex.category] ?? ex.category}</span>
                    <span className="flex items-center gap-1">
                      <Clock3 className="h-3.5 w-3.5" aria-hidden />
                      {ex.durationMin} 分钟
                    </span>
                  </p>
                </div>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    statusMeta[ex.status]?.className,
                  )}
                >
                  {statusMeta[ex.status]?.label ?? ex.status}
                </span>
                {ex.status !== 'published' && (
                  <button
                    type="button"
                    disabled={pending === ex.id}
                    onClick={() => void publishExercise(ex.id)}
                    className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-3.5 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                  >
                    {pending === ex.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <CheckCircle2 className="h-4 w-4" aria-hidden />
                    )}
                    审核上线
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
            「已上线」的练习会出现在学生端练习库；草稿可继续编辑后再审核上线。
          </p>
        </section>
      )}

      {/* 范本库管理 */}
      {tab === 'scripts' && (
        <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <Newspaper className="h-5 w-5 text-jade-600" aria-hidden />
              播音范本（{scriptItems.length}）
            </h2>
            <button
              type="button"
              onClick={() => setShowScriptForm((v) => !v)}
              className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-3.5 text-sm font-medium text-white transition-all duration-200 hover:brightness-110"
            >
              <Plus className="h-4 w-4" aria-hidden />
              新建范本
            </button>
          </div>

          {showScriptForm && (
            <div className="mt-4 space-y-3 rounded-lg border border-sand-200 bg-paper-100 p-4">
              {/* AI 稿件处理：粘贴非标准稿件，流式改写为规范播音稿 */}
              <div className="rounded-lg border border-sky-500/30 bg-sky-100/40 p-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-600" aria-hidden />
                  <p className="text-sm font-medium text-ink-950">AI 稿件处理</p>
                  <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs text-sky-600">
                    可选
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-700">
                  粘贴微信推文、活动通知等非标准稿件，AI 会去除新媒体噪音（表情、关注引导、营销话术等），改写成适配播音训练的规范稿件，并给出标题与播读提示建议。
                </p>
                <textarea
                  value={aiRaw}
                  onChange={(e) => setAiRaw(e.target.value)}
                  rows={4}
                  disabled={aiStreaming}
                  maxLength={3200}
                  placeholder="粘贴原始稿件（20–3000 字），如微信推文全文……"
                  aria-label="原始稿件"
                  className="mt-2 w-full rounded-md border border-sand-200 bg-paper-50 px-3 py-2 text-sm leading-relaxed text-ink-950 placeholder:text-ink-700/50 focus:border-sky-500 focus:outline-none disabled:opacity-60"
                />
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void runAiRevise()}
                    disabled={aiStreaming || aiRaw.trim().length < 20}
                    className="flex min-h-11 items-center gap-1.5 rounded-md bg-sky-600 px-4 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                  >
                    {aiStreaming ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Sparkles className="h-4 w-4" aria-hidden />
                    )}
                    {aiStreaming
                      ? 'AI 修订中…'
                      : aiOutput
                        ? '重新修订'
                        : 'AI 一键修订'}
                  </button>
                  <span className="text-xs text-ink-700">
                    {aiRaw.trim()
                      ? `已粘贴 ${aiRaw.trim().length} 字`
                      : '修订完成后可一键应用到下方表单'}
                  </span>
                </div>
                {aiError && (
                  <p className="mt-2 text-sm text-danger-600" role="alert">
                    {aiError}
                  </p>
                )}

                {(aiStreaming || aiOutput) && (
                  <div className="mt-3 space-y-2.5 rounded-md border border-sand-200 bg-card p-3">
                    <div>
                      <p className="text-xs font-medium text-sky-600">
                        标题建议
                      </p>
                      <p className="mt-0.5 text-sm font-medium text-ink-950">
                        {aiRevised.title || (aiStreaming ? '…' : '—')}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-sky-600">
                        规范化正文
                      </p>
                      <p className="mt-0.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-950">
                        {aiRevised.content || (aiStreaming ? '' : '—')}
                        {aiStreaming && (
                          <span
                            className="ml-0.5 inline-block h-4 w-1.5 animate-pulse bg-sky-500 align-text-bottom"
                            aria-hidden
                          />
                        )}
                      </p>
                    </div>
                    {aiRevised.tips.length > 0 && (
                      <div>
                        <p className="text-xs font-medium text-sky-600">
                          播读提示建议
                        </p>
                        <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-sm text-ink-950">
                          {aiRevised.tips.map((t, i) => (
                            <li key={`${i}-${t.slice(0, 6)}`}>{t}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {!aiStreaming && aiRevised.content && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={applyAiResult}
                          className="flex min-h-11 items-center gap-1.5 rounded-md bg-jade-600 px-4 text-sm font-medium text-white transition-all duration-200 hover:brightness-110"
                        >
                          {aiApplied && (
                            <CheckCircle2 className="h-4 w-4" aria-hidden />
                          )}
                          {aiApplied ? '已应用到表单' : '应用到下方表单'}
                        </button>
                        {aiApplied && (
                          <span className="text-xs text-jade-600">
                            标题、正文与播读提示已填入，可继续编辑后保存
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="s-title" className="text-sm font-medium text-ink-950">
                  范本标题
                </label>
                <input
                  id="s-title"
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  placeholder="如：校园早间新闻一则"
                  className="mt-1 min-h-11 w-full rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap gap-3">
                <div>
                  <label htmlFor="s-category" className="text-sm font-medium text-ink-950">
                    体裁
                  </label>
                  <select
                    id="s-category"
                    value={sCategory}
                    onChange={(e) => setSCategory(e.target.value)}
                    className="mt-1 min-h-11 rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                  >
                    <option value="news">新闻播报</option>
                    <option value="literary">文艺稿件</option>
                    <option value="hosting">节目主持</option>
                    <option value="commercial">广告配音</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="s-level" className="text-sm font-medium text-ink-950">
                    难度
                  </label>
                  <select
                    id="s-level"
                    value={sLevel}
                    onChange={(e) => setSLevel(e.target.value as '入门' | '进阶')}
                    className="mt-1 min-h-11 rounded-md border border-sand-200 bg-paper-50 px-3 text-sm text-ink-950 focus:border-jade-600 focus:outline-none"
                  >
                    <option value="入门">入门</option>
                    <option value="进阶">进阶</option>
                  </select>
                </div>
              </div>
              <div>
                <label htmlFor="s-content" className="text-sm font-medium text-ink-950">
                  稿件正文
                </label>
                <textarea
                  id="s-content"
                  value={sContent}
                  onChange={(e) => setSContent(e.target.value)}
                  rows={6}
                  placeholder="学生朗读的固定原文（20–2000 字），也是吐字一致率比对基准"
                  className="mt-1 w-full rounded-md border border-sand-200 bg-paper-50 px-3 py-2 text-sm leading-relaxed text-ink-950 focus:border-jade-600 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="s-tips" className="text-sm font-medium text-ink-950">
                  播读提示（每行一条，最多 5 条）
                </label>
                <textarea
                  id="s-tips"
                  value={sTips}
                  onChange={(e) => setSTips(e.target.value)}
                  rows={3}
                  placeholder={'如：数字、时间、地点是重音，读前先在稿上标出来'}
                  className="mt-1 w-full rounded-md border border-sand-200 bg-paper-50 px-3 py-2 text-sm leading-relaxed text-ink-950 focus:border-jade-600 focus:outline-none"
                />
              </div>
              {sError && (
                <p className="text-sm text-danger-600" role="alert">
                  {sError}
                </p>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={sSaving}
                  onClick={() => void createScript(true)}
                  className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-4 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                >
                  {sSaving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
                  保存并上线
                </button>
                <button
                  type="button"
                  disabled={sSaving}
                  onClick={() => void createScript(false)}
                  className="min-h-11 rounded-md border border-sand-200 px-4 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-card disabled:opacity-60"
                >
                  存为草稿
                </button>
              </div>
            </div>
          )}

          <ul className="mt-4 divide-y divide-sand-200">
            {scriptItems.map((s) => (
              <li key={s.id} className="py-3">
                <div className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2">
                  <button
                    type="button"
                    onClick={() => setExpandedId((v) => (v === s.id ? null : s.id))}
                    aria-expanded={expandedId === s.id}
                    className="min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
                  >
                    <p className="font-medium text-ink-950">
                      <span
                        className={cn(
                          'mr-2 rounded-full px-2 py-0.5 text-xs font-medium',
                          scriptCategoryChip[s.category] ?? 'bg-paper-100 text-ink-700',
                        )}
                      >
                        {scriptCategoryLabel[s.category] ?? s.category}
                      </span>
                      {s.title}
                      <ChevronDown
                        className={cn(
                          'ml-1 inline h-4 w-4 text-ink-700 transition-transform duration-200',
                          expandedId === s.id && 'rotate-180',
                        )}
                        aria-hidden
                      />
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-sm text-ink-700">
                      <span>{s.level}</span>
                      <span className="flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5" aria-hidden />
                        约 {s.estSeconds} 秒
                      </span>
                    </p>
                  </button>
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-medium',
                      statusMeta[s.status]?.className,
                    )}
                  >
                    {statusMeta[s.status]?.label ?? s.status}
                  </span>
                  {s.status !== 'published' && (
                    <button
                      type="button"
                      disabled={pending === s.id}
                      onClick={() => void actScript(s.id, 'publish')}
                      className="flex min-h-11 items-center gap-1 rounded-md bg-jade-600 px-3.5 text-sm font-medium text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                    >
                      {pending === s.id ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" aria-hidden />
                      )}
                      审核上线
                    </button>
                  )}
                  {s.status === 'published' && (
                    <button
                      type="button"
                      disabled={pending === s.id}
                      onClick={() => void actScript(s.id, 'archive')}
                      className="min-h-11 rounded-md border border-sand-200 px-3.5 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-paper-100 disabled:opacity-60"
                    >
                      归档
                    </button>
                  )}
                </div>
                {expandedId === s.id && (
                  <div className="mt-3 rounded-lg border border-sand-200 bg-paper-100 px-4 py-3">
                    <p className="whitespace-pre-wrap font-serif text-[15px] leading-loose text-ink-950">
                      {s.content}
                    </p>
                    {s.tips.length > 0 && (
                      <ul className="mt-3 space-y-1 border-t border-sand-200 pt-3 text-sm text-ink-700">
                        {s.tips.map((tip, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="text-jade-600">·</span>
                            {tip}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-4 rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
            「已上线」的范本会出现在学生端练习室的范本 Tab；归档后学生端立即不可见，历史录音报告不受影响。
          </p>
        </section>
      )}
    </TeacherShell>
  );
}

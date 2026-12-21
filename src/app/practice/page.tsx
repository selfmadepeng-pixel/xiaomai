'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Feather,
  FileAudio,
  Megaphone,
  Mic,
  Newspaper,
} from 'lucide-react';
import { AppShell } from '@/components/shell/app-shell';
import { cn } from '@/lib/utils';
import type { Exercise, ExerciseCategory, ScriptCategory } from '@/lib/types';

interface ExercisesResponse {
  categories: { id: ExerciseCategory; label: string; description: string }[];
  exercises: Exercise[];
}

interface ScriptListItem {
  id: string;
  category: ScriptCategory;
  title: string;
  estSeconds: number;
  level: '入门' | '进阶';
  /** 开头两句预览 */
  preview: string;
}

interface ScriptsResponse {
  categories: { id: ScriptCategory; label: string; description: string }[];
  scripts: ScriptListItem[];
}

type PracticeTab = 'exercises' | 'scripts';

/** 范本体裁视觉（4.1 功能分色）：新闻=晴空蓝 / 文艺=李子紫 / 主持=湖青 / 广告=珊瑚 */
const scriptCategoryVisual: Record<
  ScriptCategory,
  { icon: typeof Newspaper; iconWrap: string; iconClass: string; chip: string }
> = {
  news: {
    icon: Newspaper,
    iconWrap: 'bg-sky-100',
    iconClass: 'text-sky-600',
    chip: 'bg-sky-100 text-sky-600',
  },
  literary: {
    icon: Feather,
    iconWrap: 'bg-plum-100',
    iconClass: 'text-plum-500',
    chip: 'bg-plum-100 text-plum-500',
  },
  hosting: {
    icon: Mic,
    iconWrap: 'bg-jade-100',
    iconClass: 'text-jade-600',
    chip: 'bg-jade-100 text-ink-950',
  },
  commercial: {
    icon: Megaphone,
    iconWrap: 'bg-coral-100',
    iconClass: 'text-coral-500',
    chip: 'bg-coral-100 text-coral-500',
  },
};

export default function PracticeLibraryPage() {
  const [tab, setTab] = useState<PracticeTab>('exercises');
  const [data, setData] = useState<ExercisesResponse | null>(null);
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());
  const [scriptsData, setScriptsData] = useState<ScriptsResponse | null>(null);
  const [scriptCategory, setScriptCategory] = useState<ScriptCategory | null>(null);

  useEffect(() => {
    const url = category ? `/api/exercises?category=${category}` : '/api/exercises';
    fetch(url)
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {});
    fetch('/api/me/growth')
      .then((r) => r.json())
      .then((d) => {
        const ids = new Set<string>(
          (d.records ?? []).map((r: { exerciseId: string }) => r.exerciseId),
        );
        setCompletedIds(ids);
      })
      .catch(() => {});
  }, [category]);

  useEffect(() => {
    const url = scriptCategory
      ? `/api/scripts?category=${scriptCategory}`
      : '/api/scripts';
    fetch(url)
      .then((r) => r.json())
      .then((d) => setScriptsData(d))
      .catch(() => {});
  }, [scriptCategory]);

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10">
        <header>
          <h1 className="font-display text-3xl font-bold text-ink-950">
            练习室
          </h1>
          <p className="mt-2 text-ink-700">
            安静、专注、可复做。每个练习都有示范、计时和自评，练完一定知道下一步。
          </p>
        </header>

        {/* 自由上传音频分析入口 */}
        <Link
          href="/upload"
          className="group mt-6 flex min-h-11 items-center gap-4 rounded-xl border border-sand-200 bg-card p-4 shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft sm:p-5"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-jade-100 text-jade-600">
            <FileAudio className="h-5 w-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-ink-950">
              有自己的音频？直接上传分析
            </span>
            <span className="mt-0.5 block text-sm text-ink-700">
              朗读作品、命题说话、普测模拟录音，助教对照播音规范给出反馈标注
            </span>
          </span>
          <ArrowRight
            className="h-5 w-5 shrink-0 text-jade-600 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden
          />
        </Link>

        {/* 技能练习 / 播音范本 切换 */}
        <div
          className="mt-6 flex gap-1.5 rounded-full border border-sand-200 bg-card p-1 shadow-soft-sm sm:w-fit"
          role="tablist"
          aria-label="练习内容类型"
        >
          {(
            [
              { id: 'exercises', label: '技能练习' },
              { id: 'scripts', label: '播音范本' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'min-h-10 flex-1 rounded-full px-5 text-sm font-semibold transition-colors duration-200 sm:flex-none',
                tab === t.id
                  ? 'bg-jade-600 text-white'
                  : 'text-ink-700 hover:bg-paper-100',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'exercises' ? (
          <>
            {/* 分类筛选 */}
            <div
              className="mt-5 flex gap-2 overflow-x-auto pb-1"
              role="group"
              aria-label="练习分类筛选"
            >
              <button
                type="button"
                onClick={() => setCategory(null)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                  category === null
                    ? 'border-transparent bg-jade-100 text-ink-950'
                    : 'border-sand-200 bg-card text-ink-700 hover:bg-paper-100',
                )}
              >
                全部
              </button>
              {(data?.categories ?? []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  title={c.description}
                  className={cn(
                    'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                    category === c.id
                      ? 'border-transparent bg-jade-100 text-ink-950'
                      : 'border-sand-200 bg-card text-ink-700 hover:bg-paper-100',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* 练习卡列表 */}
            <ul className="mt-6 space-y-3">
              {(data?.exercises ?? []).map((ex, index) => {
                const done = completedIds.has(ex.id);
                return (
                  <li
                    key={ex.id}
                    className="anim-rise"
                    style={{ animationDelay: `${Math.min(index, 6) * 50}ms` }}
                  >
                    <div className="card-lift flex items-center gap-4 rounded-xl border border-sand-200 bg-card p-4 shadow-soft-sm sm:p-5">
                      {/* 左：序号 / 完成环 */}
                      <div
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2',
                          done
                            ? 'border-success-600 bg-jade-100'
                            : 'border-sand-200 bg-paper-50',
                        )}
                        aria-label={done ? '已完成过' : `第 ${index + 1} 个练习`}
                      >
                        {done ? (
                          <CheckCircle2
                            className="h-5 w-5 text-success-600"
                            aria-hidden
                          />
                        ) : (
                          <span className="text-sm font-semibold text-ink-700">
                            {index + 1}
                          </span>
                        )}
                      </div>
                      {/* 中：目标与时长 */}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink-950">{ex.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-sm text-ink-700">
                          {ex.objective}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-xs text-ink-700">
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden />
                            约 {ex.durationMin} 分钟
                          </span>
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 font-medium',
                              ex.level === '进阶'
                                ? 'bg-sun-100 text-sun-600'
                                : 'bg-jade-100 text-ink-950',
                            )}
                          >
                            {ex.level}
                          </span>
                          {done && (
                            <span className="text-success-600">已完成过</span>
                          )}
                        </div>
                      </div>
                      {/* 右：开始按钮 */}
                      <Link
                        href={`/practice/${ex.id}`}
                        className={cn(
                          'flex min-h-11 shrink-0 items-center gap-1.5 rounded-md px-4 text-sm font-semibold transition-colors duration-200 sm:px-5',
                          done
                            ? 'border border-sand-200 bg-paper-50 text-jade-600 hover:bg-paper-100'
                            : 'bg-coral-500 text-white hover:brightness-110',
                        )}
                      >
                        {done ? '再练一次' : '开始'}
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>

            {data && data.exercises.length === 0 && (
              <div className="mt-6 rounded-xl border border-sand-200 bg-card p-8 text-center">
                <p className="text-ink-700">这个分类下暂时没有练习。</p>
                <Link
                  href="/chat?scene=practice"
                  className="mt-3 inline-flex min-h-11 items-center rounded-md px-4 font-medium text-jade-600 hover:bg-jade-100"
                >
                  问问助教该练什么
                </Link>
              </div>
            )}
          </>
        ) : (
          <>
            {/* 范本体裁筛选 */}
            <div
              className="mt-5 flex gap-2 overflow-x-auto pb-1"
              role="group"
              aria-label="范本体裁筛选"
            >
              <button
                type="button"
                onClick={() => setScriptCategory(null)}
                className={cn(
                  'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                  scriptCategory === null
                    ? 'border-transparent bg-jade-100 text-ink-950'
                    : 'border-sand-200 bg-card text-ink-700 hover:bg-paper-100',
                )}
              >
                全部
              </button>
              {(scriptsData?.categories ?? []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setScriptCategory(c.id)}
                  title={c.description}
                  className={cn(
                    'min-h-11 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors duration-200',
                    scriptCategory === c.id
                      ? 'border-transparent bg-jade-100 text-ink-950'
                      : 'border-sand-200 bg-card text-ink-700 hover:bg-paper-100',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* 范本卡列表 */}
            <ul className="mt-6 space-y-3">
              {(scriptsData?.scripts ?? []).map((s, sIndex) => {
                const catLabel =
                  scriptsData?.categories.find((c) => c.id === s.category)
                    ?.label ?? s.category;
                const visual = scriptCategoryVisual[s.category];
                const CategoryIcon = visual.icon;
                return (
                  <li
                    key={s.id}
                    className="anim-rise"
                    style={{ animationDelay: `${Math.min(sIndex, 6) * 50}ms` }}
                  >
                    <div className="card-lift flex items-center gap-4 rounded-xl border border-sand-200 bg-card p-4 shadow-soft-sm sm:p-5">
                      {/* 左：体裁图标 */}
                      <div
                        className={cn(
                          'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
                          visual.iconWrap,
                        )}
                        aria-hidden
                      >
                        <CategoryIcon
                          className={cn('h-5 w-5', visual.iconClass)}
                        />
                      </div>
                      {/* 中：标题 + 开头预览 */}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink-950">{s.title}</p>
                        <p className="mt-0.5 line-clamp-2 text-sm text-ink-700">
                          {s.preview}
                        </p>
                        <div className="mt-1.5 flex items-center gap-3 text-xs text-ink-700">
                          <span
                            className={cn(
                              'rounded-full px-2.5 py-0.5 font-medium',
                              visual.chip,
                            )}
                          >
                            {catLabel}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden />
                            约 {Math.max(1, Math.round(s.estSeconds / 60))} 分钟
                          </span>
                          <span className="rounded-full bg-paper-100 px-2.5 py-0.5 font-medium text-ink-700">
                            {s.level}
                          </span>
                        </div>
                      </div>
                      {/* 右：开始朗读 */}
                      <Link
                        href={`/practice/scripts/${s.id}`}
                        className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-coral-500 px-4 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110 sm:px-5"
                      >
                        开始朗读
                        <ArrowRight className="h-4 w-4" aria-hidden />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>

            {scriptsData && scriptsData.scripts.length === 0 && (
              <div className="mt-6 rounded-xl border border-sand-200 bg-card p-8 text-center">
                <p className="text-ink-700">这个体裁下暂时没有范本。</p>
              </div>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

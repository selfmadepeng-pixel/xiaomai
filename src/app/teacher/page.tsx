'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import {
  AudioLines,
  BarChart3,
  CheckCircle2,
  CircleAlert,
  Dumbbell,
  Flame,
  Inbox,
  MessageCircleQuestion,
} from 'lucide-react';
import { TeacherShell } from '@/components/shell/teacher-shell';
import { RadarChart } from '@/components/teacher/radar-chart';
import { authFetch } from '@/lib/auth/api-client';
import { useCountUp } from '@/hooks/use-count-up';
import type { DimensionRadarAxis } from '@/lib/teacher/dimensions';
import { cn } from '@/lib/utils';

/** 统计卡：数据到达后数字从 0 滚动到目标值（respects reduced-motion） */
function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  tone,
  delay,
}: {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  label: string;
  value: number | null;
  suffix: string;
  tone: string;
  delay: number;
}) {
  const display = useCountUp(value ?? 0);
  return (
    <div
      className="anim-rise card-lift rounded-xl border border-sand-200 bg-card p-4 shadow-soft-sm sm:p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <Icon className={cn('h-5 w-5', tone)} aria-hidden />
      <p className="mt-3 font-display text-2xl font-bold text-ink-950">
        {value === null ? '…' : `${display}${suffix}`}
      </p>
      <p className="mt-0.5 text-sm text-ink-700">{label}</p>
    </div>
  );
}

interface Insights {
  topQuestions: { label: string; intent?: string; count: number }[];
  unanswered: { label: string; count: number }[];
  categoryBreakdown: { category: string; label: string; count: number }[];
  practiceCompletion: {
    totalSessions: number;
    completed: number;
    byExercise: Record<string, number>;
  };
  handoffs: {
    id: string;
    type: string;
    summary: string;
    status: string;
    createdAt: string;
  }[];
  feedbackInsights: {
    totalReports: number;
    reportsThisWeek: number;
    dimensionFocus: { label: string; count: number }[];
    dimensionRadar: DimensionRadarAxis[];
  };
  weeklyActive: {
    questions: number;
    practiceStarts: number;
    practiceCompletes: number;
  };
}

const intentLabel: Record<string, string> = {
  concept: '概念原理',
  software: '软件操作',
  practice: '练习实践',
  companion: '学伴交流',
};

export default function TeacherHomePage() {
  const [data, setData] = useState<Insights | null>(null);

  useEffect(() => {
    authFetch('/api/teacher/insights')
      .then((r) => (r ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {});
  }, []);

  const pendingHandoffs = (data?.handoffs ?? []).filter(
    (h) => h.status === 'pending',
  );
  const maxTop = Math.max(1, ...(data?.topQuestions ?? []).map((q) => q.count));
  const maxCat = Math.max(
    1,
    ...(data?.categoryBreakdown ?? []).map((c) => c.count),
  );
  const maxFocus = Math.max(
    1,
    ...(data?.feedbackInsights?.dimensionFocus ?? []).map((d) => d.count),
  );
  const completionRate =
    data && data.practiceCompletion.totalSessions > 0
      ? Math.round(
          (data.practiceCompletion.completed /
            data.practiceCompletion.totalSessions) *
            100,
        )
      : 0;

  return (
    <TeacherShell>
      <div className="mb-8">
        <p className="text-[11px] uppercase tracking-[0.3em] text-ink-700">Class Analysis</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink-950">班级学情分析</h1>
        <p className="mt-2 text-sm text-ink-700">
          班级提问热度、练习完成与录音反馈的聚合视图，帮你安排下一周的教学重点。
        </p>
      </div>

      <p className="rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
        本页仅展示班级聚合数据与高频主题，不包含任何学生的私聊全文或个人记录——这是产品原则，不是权限疏漏。
      </p>

      {/* 概览指标 */}
      <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            icon: MessageCircleQuestion,
            label: '本周提问',
            value: data?.weeklyActive.questions ?? null,
            suffix: '',
            tone: 'text-jade-600',
          },
          {
            icon: CircleAlert,
            label: '未命中知识的问题',
            value: data
              ? data.unanswered.reduce((sum, q) => sum + q.count, 0)
              : null,
            suffix: '',
            tone: 'text-warning-600',
          },
          {
            icon: Dumbbell,
            label: '本周练习完成',
            value: data?.weeklyActive.practiceCompletes ?? null,
            suffix: '',
            tone: 'text-coral-500',
          },
          {
            icon: Flame,
            label: '练习完成率',
            value: data ? completionRate : null,
            suffix: '%',
            tone: 'text-sun-500',
          },
        ].map((s, i) => (
          <StatCard
            key={s.label}
            icon={s.icon}
            label={s.label}
            value={s.value}
            suffix={s.suffix}
            tone={s.tone}
            delay={i * 70}
          />
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 高频问题榜 */}
        <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
            <MessageCircleQuestion
              className="h-5 w-5 text-jade-600"
              aria-hidden
            />
            本周高频问题
          </h2>
          <ul className="mt-4 space-y-4">
            {(data?.topQuestions ?? []).map((q, i) => (
              <li key={q.label}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 text-sm font-medium text-ink-950">
                    <span className="mr-2 font-display text-ink-700">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {q.label}
                  </span>
                  <span className="shrink-0 text-sm text-ink-700">
                    {q.intent && (
                      <span className="mr-2 rounded-full bg-jade-100 px-2 py-0.5 text-xs">
                        {intentLabel[q.intent] ?? q.intent}
                      </span>
                    )}
                    {q.count} 次
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-100">
                  <div
                    className="anim-grow-bar h-full w-full rounded-full bg-jade-600"
                    style={
                      {
                        '--bar-scale': (q.count / maxTop).toFixed(3),
                      } as CSSProperties
                    }
                  />
                </div>
              </li>
            ))}
            {data && data.topQuestions.length === 0 && (
              <li className="rounded-lg bg-paper-100 px-3.5 py-3 text-sm text-ink-700">
                本周还没有提问数据。
              </li>
            )}
          </ul>
        </section>

        <div className="space-y-6">
          {/* 练习完成分布 */}
          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <BarChart3 className="h-5 w-5 text-sky-500" aria-hidden />
              练习完成分布（按分类）
            </h2>
            {(data?.categoryBreakdown?.length ?? 0) > 0 ? (
              <ul className="mt-4 space-y-3">
                {data?.categoryBreakdown.map((c) => (
                  <li key={c.category}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-ink-950">{c.label}</span>
                      <span className="text-ink-700">{c.count} 次</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-100">
                      <div
                        className="anim-grow-bar h-full w-full rounded-full bg-sky-500"
                        style={
                          {
                            '--bar-scale': (c.count / maxCat).toFixed(3),
                          } as CSSProperties
                        }
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 rounded-lg bg-paper-100 px-3.5 py-3 text-sm text-ink-700">
                还没有练习完成数据。学生完成练习后，这里会按分类聚合。
              </p>
            )}
          </section>

          {/* 录音反馈标注维度聚合：五维雷达 + 建议聚焦榜 */}
          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <AudioLines className="h-5 w-5 text-coral-500" aria-hidden />
              录音反馈标注
            </h2>
            <p className="mt-1 text-sm text-ink-700">
              本周共 {data?.feedbackInsights?.reportsThisWeek ?? 0} 份录音反馈（累计{' '}
              {data?.feedbackInsights?.totalReports ?? 0} 份）。雷达图为各维度
              「符合播音规范」的占比，越靠外表现越稳；右侧为被建议「下次聚焦」的人次分布。
            </p>
            {(data?.feedbackInsights?.reportsThisWeek ?? 0) > 0 ? (
              <div className="mt-4 grid items-center gap-5 md:grid-cols-[auto_1fr]">
                <RadarChart
                  axes={(data?.feedbackInsights?.dimensionRadar ?? []).map(
                    (a) => ({ label: a.label, value: a.goodRate }),
                  )}
                  size={230}
                />
                <ul className="space-y-3">
                  {data?.feedbackInsights?.dimensionFocus.map((d) => (
                    <li key={d.label}>
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium text-ink-950">{d.label}</span>
                        <span className="text-ink-700">{d.count} 人次</span>
                      </div>
                      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-100">
                        <div
                          className="anim-grow-bar h-full w-full rounded-full bg-coral-500"
                          style={
                            {
                              '--bar-scale': (d.count / maxFocus).toFixed(3),
                            } as CSSProperties
                          }
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-4 rounded-lg bg-paper-100 px-3.5 py-3 text-sm text-ink-700">
                本周还没有录音反馈数据。学生在练习页完成「录音分析」后，这里会出现班级维度雷达与聚焦分布。
              </p>
            )}
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 知识库未命中 */}
        <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
            <CircleAlert className="h-5 w-5 text-warning-600" aria-hidden />
            知识库未命中
          </h2>
          <p className="mt-1 text-sm text-ink-700">
            学生问过、但课程资料没有覆盖的问题。优先补充高票问题。
          </p>
          <ul className="mt-3 space-y-2">
            {(data?.unanswered ?? []).map((q) => (
              <li
                key={q.label}
                className="flex items-center justify-between gap-3 rounded-lg bg-paper-100 px-3.5 py-2.5 text-sm"
              >
                <span className="min-w-0 truncate text-ink-950">{q.label}</span>
                <Link
                  href="/teacher/knowledge"
                  className="flex min-h-11 shrink-0 items-center rounded-md px-2 font-medium text-jade-600 hover:bg-jade-100"
                >
                  去补充
                </Link>
              </li>
            ))}
            {data && data.unanswered.length === 0 && (
              <li className="rounded-lg bg-paper-100 px-3.5 py-3 text-sm text-ink-700">
                本周提问都能在课程资料中找到依据。
              </li>
            )}
          </ul>
        </section>

        {/* 待处理转人工 */}
        <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
            <Inbox className="h-5 w-5 text-plum-500" aria-hidden />
            待处理的转人工（{pendingHandoffs.length}）
          </h2>
          <ul className="mt-3 space-y-2">
            {pendingHandoffs.slice(0, 6).map((h) => (
              <li
                key={h.id}
                className="rounded-lg border border-sand-200 bg-paper-50 px-3.5 py-2.5"
              >
                <p className="text-sm font-medium text-ink-950">{h.summary}</p>
                <p className="mt-0.5 text-xs text-ink-700">
                  {h.type === 'software' ? '软件求助' : h.type} ·{' '}
                  {new Date(h.createdAt).toLocaleDateString('zh-CN', {
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
              </li>
            ))}
            {data && pendingHandoffs.length === 0 && (
              <li className="flex items-center gap-2 rounded-lg bg-jade-100 px-3.5 py-3 text-sm text-ink-950">
                <CheckCircle2 className="h-4 w-4 text-success-600" aria-hidden />
                队列已清空，没有等待处理的事项。
              </li>
            )}
          </ul>
        </section>
      </div>
    </TeacherShell>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  Flame,
  Loader2,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@/components/shell/app-shell';
import { useAuth } from '@/lib/auth/auth-store';
import {
  FeedbackReportCard,
  type AnalysisSummary,
} from '@/components/practice/feedback-report-card';
import { cn } from '@/lib/utils';
import type { FeedbackReport } from '@/lib/types';

interface GrowthData {
  profile: {
    displayName: string;
    className: string;
    courseName: string;
    streakDays: number;
    weekPracticeCount: number;
    totalPracticeCount: number;
  };
  calendar: Record<string, number>;
  records: {
    id: string;
    exerciseId: string;
    title: string;
    completedAt?: string;
    practicedSeconds: number;
    nextFocus?: string;
  }[];
  analyses: AnalysisSummary[];
  recordingConsent: { agreedAt: string; version: string } | null;
  recordings: {
    id: string;
    exerciseId: string;
    exerciseTitle: string;
    durationSec: number;
    createdAt: string;
    expiresAt: string;
  }[];
  stats: {
    totalCompleted: number;
    totalSeconds: number;
    streakDays: number;
  };
}

const categoryLabel: Record<string, string> = {
  breath: '呼吸与气息',
  resonance: '共鸣与音色',
  articulation: '咬字与吐字',
  rhythm: '节奏与表达',
};

export default function MePage() {
  const { user } = useAuth();
  const [data, setData] = useState<GrowthData | null>(null);
  const [days, setDays] = useState<{ key: string; label: string; count: number }[]>([]);
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null);
  const [expandedReport, setExpandedReport] = useState<FeedbackReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const [deletingRecordingId, setDeletingRecordingId] = useState<string | null>(null);

  const load = useCallback(() => {
    fetch('/api/me/growth')
      .then((r) => r.json())
      .then((d: GrowthData) => {
        setData(d);
        // 最近 35 天日历（客户端生成，避免 hydration 差异）
        const list: { key: string; label: string; count: number }[] = [];
        for (let i = 34; i >= 0; i--) {
          const date = new Date();
          date.setDate(date.getDate() - i);
          const key = date.toISOString().slice(0, 10);
          list.push({
            key,
            label: `${date.getMonth() + 1}/${date.getDate()}`,
            count: d.calendar[key] ?? 0,
          });
        }
        setDays(list);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** 展开/收起一次完整的反馈标注（从分析任务接口取全文并标记已读） */
  const toggleReport = useCallback(
    async (taskId: string) => {
      if (expandedReportId === taskId) {
        setExpandedReportId(null);
        setExpandedReport(null);
        return;
      }
      setExpandedReportId(taskId);
      setExpandedReport(null);
      setReportLoading(true);
      try {
        const res = await fetch(`/api/analysis/${taskId}`);
        if (res.ok) {
          const d = (await res.json()) as { report?: FeedbackReport };
          setExpandedReport(d.report ?? null);
          if (d.report) {
            void fetch(`/api/analysis/${taskId}`, { method: 'POST' }).catch(() => {});
          }
        }
      } catch {
        // 网络失败保持折叠状态
      } finally {
        setReportLoading(false);
      }
    },
    [expandedReportId],
  );

  /** 撤回录音授权：级联删除全部录音与反馈报告 */
  const revokeConsent = useCallback(async () => {
    if (revoking) return;
    const ok = window.confirm(
      '撤回授权后，你的全部练习录音与对应反馈标注将被删除，且不可恢复。确定撤回吗？',
    );
    if (!ok) return;
    setRevoking(true);
    try {
      const res = await fetch('/api/consents', { method: 'DELETE' });
      if (res.ok) {
        setExpandedReportId(null);
        setExpandedReport(null);
        load();
      }
    } catch {
      // 忽略网络异常
    } finally {
      setRevoking(false);
    }
  }, [revoking, load]);

  /** 删除单条录音（级联删除其反馈报告） */
  const deleteRecording = useCallback(
    async (id: string) => {
      if (deletingRecordingId) return;
      const ok = window.confirm('删除这条录音及其反馈标注？此操作不可恢复。');
      if (!ok) return;
      setDeletingRecordingId(id);
      try {
        const res = await fetch(`/api/recordings/${id}`, { method: 'DELETE' });
        if (res.ok) load();
      } catch {
        // 忽略网络异常
      } finally {
        setDeletingRecordingId(null);
      }
    },
    [deletingRecordingId, load],
  );

  const totalMinutes = data ? Math.round(data.stats.totalSeconds / 60) : 0;

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-ink-950">
              我的成长
            </h1>
            <p className="mt-2 text-ink-700">
              看见过程，不制造焦虑。这里只有你和自己的上一次。
            </p>
          </div>
          <p className="text-sm text-ink-700">
            {user?.displayName ?? '同学'} · {data?.profile.className}
          </p>
        </header>

        {/* 概览统计 */}
        <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              icon: Flame,
              label: '连续学习',
              value: `${data?.stats.streakDays ?? '…'} 天`,
              tone: 'text-sun-500',
            },
            {
              icon: CalendarDays,
              label: '累计完成练习',
              value: `${data?.stats.totalCompleted ?? '…'} 次`,
              tone: 'text-jade-600',
            },
            {
              icon: Sparkles,
              label: '累计练习时长',
              value: `${totalMinutes} 分钟`,
              tone: 'text-plum-500',
            },
            {
              icon: ShieldCheck,
              label: '本周练习',
              value: `${data?.profile.weekPracticeCount ?? '…'} 次`,
              tone: 'text-sky-500',
            },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-sand-200 bg-card p-4 shadow-soft-sm sm:p-5"
            >
              <s.icon className={cn('h-5 w-5', s.tone)} aria-hidden />
              <p className="mt-3 font-display text-2xl font-bold text-ink-950">
                {s.value}
              </p>
              <p className="mt-0.5 text-sm text-ink-700">{s.label}</p>
            </div>
          ))}
        </section>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          {/* 学习日历 */}
          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6 lg:col-span-3">
            <h2 className="text-lg font-semibold text-ink-950">学习日历</h2>
            <p className="mt-1 text-sm text-ink-700">
              最近 5 周，每完成一次练习点亮一格。
            </p>
            <div
              className="mt-4 grid grid-cols-7 gap-1.5"
              role="img"
              aria-label="最近 35 天学习日历"
            >
              {days.map((d) => (
                <div
                  key={d.key}
                  title={`${d.label}：完成 ${d.count} 次`}
                  className={cn(
                    'flex aspect-square items-center justify-center rounded-md text-[11px] transition-colors duration-200',
                    d.count === 0 && 'bg-paper-100 text-ink-700/50',
                    d.count === 1 && 'bg-jade-100 text-ink-950',
                    d.count >= 2 && 'bg-jade-600 text-white',
                  )}
                >
                  {d.label.split('/')[1]}
                </div>
              ))}
              {days.length === 0 && (
                <p className="col-span-7 py-6 text-center text-sm text-ink-700">
                  日历加载中…
                </p>
              )}
            </div>
            <div className="mt-3 flex items-center justify-end gap-2 text-xs text-ink-700">
              <span>少</span>
              <span className="h-3 w-3 rounded bg-paper-100" />
              <span className="h-3 w-3 rounded bg-jade-100" />
              <span className="h-3 w-3 rounded bg-jade-600" />
              <span>多</span>
            </div>
          </section>

          {/* 隐私与授权 */}
          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6 lg:col-span-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <Lock className="h-5 w-5 text-jade-600" aria-hidden />
              隐私与授权
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-relaxed">
              <div className="rounded-lg bg-paper-100 p-3.5">
                <p className="flex flex-wrap items-center gap-2 font-medium text-ink-950">
                  <Mic className="h-4 w-4 text-jade-600" aria-hidden />
                  录音反馈授权
                  {data?.recordingConsent ? (
                    <span className="rounded-full bg-jade-100 px-2 py-0.5 text-xs font-medium text-success-600">
                      已开启
                    </span>
                  ) : (
                    <span className="rounded-full bg-sand-200 px-2 py-0.5 text-xs font-medium text-ink-700">
                      未开启
                    </span>
                  )}
                </p>
                <p className="mt-1.5 text-ink-700">
                  录音仅用于本次反馈标注，私有保存 30 天后自动删除；仅本人可见，不用于模型训练。
                  {data?.recordingConsent &&
                    ` 授权于 ${new Date(data.recordingConsent.agreedAt).toLocaleDateString('zh-CN')}。`}
                </p>
                {data?.recordingConsent && (
                  <button
                    type="button"
                    onClick={revokeConsent}
                    disabled={revoking}
                    className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-sand-200 text-sm font-medium text-danger-600 transition-colors duration-200 hover:bg-coral-100 disabled:opacity-50"
                  >
                    {revoking ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                    ) : (
                      <Trash2 className="h-4 w-4" aria-hidden />
                    )}
                    撤回授权并删除全部录音
                  </button>
                )}
              </div>

              {/* 录音列表：逐条可删 */}
              {(data?.recordings?.length ?? 0) > 0 && (
                <div>
                  <p className="font-medium text-ink-950">
                    我的录音（{data?.recordings.length}）
                  </p>
                  <ul className="mt-2 space-y-2">
                    {data?.recordings.map((r) => (
                      <li
                        key={r.id}
                        className="flex min-h-11 items-center gap-3 rounded-lg border border-sand-200 px-3 py-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-ink-950">
                            {r.exerciseTitle}
                          </p>
                          <p className="text-xs text-ink-700">
                            {Math.round(r.durationSec)} 秒 ·{' '}
                            {new Date(r.createdAt).toLocaleDateString('zh-CN')} 录 ·{' '}
                            {new Date(r.expiresAt).toLocaleDateString('zh-CN')} 到期自动删除
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteRecording(r.id)}
                          disabled={deletingRecordingId === r.id}
                          aria-label={`删除录音：${r.exerciseTitle}`}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-danger-600 transition-colors duration-200 hover:bg-coral-100 disabled:opacity-50"
                        >
                          {deletingRecordingId === r.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <p className="text-xs text-ink-700">
                你的对话与练习数据仅本人可见；教师端只展示班级聚合数据，不包含私聊全文。
              </p>
            </div>
          </section>
        </div>

        {/* 反馈标注历史（2.0） */}
        {(data?.analyses?.length ?? 0) > 0 && (
          <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-ink-950">反馈标注历史</h2>
                <p className="mt-1 text-sm text-ink-700">
                  每次录音分析的训练线索都保存在这里，可随时回看。
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-3">
              {data?.analyses.map((a) => {
                const attentionDims = a.dimensions.filter(
                  (d) => d.status === 'attention',
                );
                const expanded = expandedReportId === a.taskId;
                return (
                  <li
                    key={a.id}
                    className="rounded-lg border border-sand-200 bg-paper-50 p-4"
                  >
                    <button
                      type="button"
                      onClick={() => toggleReport(a.taskId)}
                      aria-expanded={expanded}
                      className="flex min-h-11 w-full items-start gap-3 rounded-md text-left transition-colors duration-200 hover:bg-paper-100"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-ink-950">
                          {a.exerciseTitle}
                          {!a.seen && (
                            <span className="ml-2 rounded-full bg-coral-100 px-2 py-0.5 text-xs font-medium text-coral-500">
                              新反馈
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-sm text-ink-700">
                          {new Date(a.createdAt).toLocaleString('zh-CN', {
                            month: 'long',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {attentionDims.length > 0
                            ? ` · 建议聚焦：${attentionDims.map((d) => d.label).join('、')}`
                            : ' · 各维度均符合教学参考'}
                        </p>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink-700">
                          {a.summary}
                        </p>
                      </div>
                      <span className="shrink-0 pt-1 text-sm font-medium text-jade-600">
                        {expanded ? '收起' : '查看全文'}
                      </span>
                    </button>
                    {expanded && (
                      <div className="mt-3 border-t border-sand-200 pt-4">
                        {reportLoading && !expandedReport ? (
                          <p className="flex items-center gap-2 py-4 text-sm text-ink-700">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            正在载入完整标注…
                          </p>
                        ) : expandedReport ? (
                          <FeedbackReportCard report={expandedReport} />
                        ) : (
                          <p className="py-2 text-sm text-ink-700">
                            完整标注暂时不可用，请稍后再试。
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* 练习记录 */}
        <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-ink-950">练习记录</h2>
            <Link
              href="/practice"
              className="flex min-h-11 items-center gap-1 text-sm font-medium text-jade-600 hover:underline"
            >
              开始新练习
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-sand-200">
            {(data?.records ?? []).slice(0, 8).map((r) => (
              <li
                key={r.id}
                className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-1 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink-950">{r.title}</p>
                  <p className="mt-0.5 text-sm text-ink-700">
                    {r.completedAt
                      ? new Date(r.completedAt).toLocaleDateString('zh-CN', {
                          month: 'long',
                          day: 'numeric',
                        })
                      : ''}{' '}
                    · 练了 {Math.max(1, Math.round(r.practicedSeconds / 60))} 分钟
                    {r.nextFocus ? ` · 下次聚焦：${r.nextFocus}` : ''}
                  </p>
                </div>
                <Link
                  href={`/practice/${r.exerciseId}`}
                  className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-jade-600 hover:bg-jade-100"
                >
                  再练一次
                </Link>
              </li>
            ))}
            {data && data.records.length === 0 && (
              <li className="py-8 text-center">
                <p className="text-ink-700">还没有练习记录。</p>
                <Link
                  href="/practice"
                  className="mt-2 inline-flex min-h-11 items-center rounded-md px-4 font-medium text-jade-600 hover:bg-jade-100"
                >
                  从一个 5 分钟气息练习开始
                </Link>
              </li>
            )}
          </ul>
        </section>

        {/* 收藏（MVP 轻量呈现） */}
        <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
          <h2 className="text-lg font-semibold text-ink-950">收藏与待完成</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {['什么是共鸣', '胸腹联合呼吸法', '吐字归音三阶段'].map((t) => (
              <Link
                key={t}
                href="/library"
                className="flex min-h-11 items-center rounded-full bg-jade-100 px-4 text-sm font-medium text-ink-950 transition-colors duration-200 hover:bg-jade-600 hover:text-white"
              >
                {t}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

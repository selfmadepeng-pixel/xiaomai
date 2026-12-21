'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, AudioLines, Loader2, UserRound } from 'lucide-react';
import { TeacherShell } from '@/components/shell/teacher-shell';
import { RadarChart } from '@/components/teacher/radar-chart';
import { authFetch } from '@/lib/auth/api-client';
import type { DimensionRadarAxis } from '@/lib/teacher/dimensions';

interface StudentProfile {
  student: { userId: string; displayName: string };
  stats: {
    questionsTotal: number;
    questionsWeek: number;
    practiceCompleted: number;
    practiceTotal: number;
    recordings: number;
    reports: number;
  };
  dimensionRadar: DimensionRadarAxis[];
  recentReports: {
    id: string;
    exerciseTitle: string;
    createdAt: string;
    attentionCount: number;
    dimensionCount: number;
  }[];
}

export default function TeacherStudentProfilePage() {
  const params = useParams<{ userId: string }>();
  const userId = params.userId;
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (!userId) return;
    authFetch(`/api/teacher/students/${encodeURIComponent(userId)}/profile`)
      .then((r) => (r && r.ok ? r.json() : null))
      .then((d) => {
        if (d?.student) {
          setProfile(d);
          setState('ready');
        } else {
          setState('error');
        }
      })
      .catch(() => setState('error'));
  }, [userId]);

  const fmtDay = (iso: string) =>
    new Date(iso).toLocaleDateString('zh-CN', { month: 'numeric', day: 'numeric' });

  return (
    <TeacherShell>
      <Link
        href="/teacher/students"
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium text-ink-700 transition-colors duration-200 hover:text-jade-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        返回学生管理
      </Link>

      {state === 'loading' && (
        <div className="flex justify-center py-16">
          <Loader2
            className="h-5 w-5 animate-spin text-jade-600"
            aria-label="正在汇总画像数据"
          />
        </div>
      )}

      {state === 'error' && (
        <p
          className="mt-6 rounded-lg bg-coral-100 px-4 py-3 text-sm text-ink-950"
          role="alert"
        >
          画像数据加载失败，请返回学生管理重试。
        </p>
      )}

      {state === 'ready' && profile && (
        <div className="anim-rise mt-4">
          <div className="flex items-center gap-3">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-jade-600 font-display text-lg font-semibold text-white"
              aria-hidden
            >
              {profile.student.displayName.slice(0, 1)}
            </span>
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-ink-700">
                Student Profile
              </p>
              <h1 className="mt-1 text-2xl font-semibold text-ink-950">
                {profile.student.displayName} · 个人学情画像
              </h1>
            </div>
          </div>
          <p className="mt-3 text-sm text-ink-700">
            仅统计该学生登录后产生的学习数据；呈现聚合指标与训练线索，不涉及对话原文、转写文本与录音内容。
          </p>

          {/* 数字概览 */}
          <section className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {[
              { label: '本周提问', value: profile.stats.questionsWeek },
              { label: '完成练习', value: profile.stats.practiceCompleted },
              { label: '录音次数', value: profile.stats.recordings },
              { label: '反馈报告', value: profile.stats.reports },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-sand-200 bg-card px-4 py-4 text-center shadow-soft-sm"
              >
                <p className="font-display text-2xl font-bold text-jade-600">
                  {item.value}
                </p>
                <p className="mt-0.5 text-sm text-ink-700">{item.label}</p>
              </div>
            ))}
          </section>

          {/* 录音反馈标注：个人五维雷达 + 最近报告 */}
          <section className="mt-6 rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm sm:p-6">
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
              <AudioLines className="h-5 w-5 text-coral-500" aria-hidden />
              录音反馈标注
            </h2>
            <p className="mt-1 text-sm text-ink-700">
              雷达图为该学生各维度「符合播音规范」的占比，越靠外表现越稳；右侧为最近 5 份反馈报告。
            </p>
            <div className="mt-4 grid items-center gap-6 md:grid-cols-[auto_1fr]">
              <div>
                <RadarChart
                  axes={profile.dimensionRadar.map((a) => ({
                    label: a.label,
                    value: a.goodRate,
                  }))}
                  size={230}
                />
                {profile.stats.reports === 0 && (
                  <p className="mt-1 text-center text-xs text-ink-700">
                    该学生还没有录音反馈报告
                  </p>
                )}
              </div>

              <div>
                <p className="text-sm font-medium text-ink-950">
                  最近反馈报告
                </p>
                {profile.recentReports.length > 0 ? (
                  <ul className="mt-2 space-y-2">
                    {profile.recentReports.map((r) => (
                      <li
                        key={r.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-sand-200 bg-card px-3 py-2.5 text-sm"
                      >
                        <span className="min-w-0 truncate font-medium text-ink-950">
                          {r.exerciseTitle}
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-xs text-ink-700">
                          <span>{fmtDay(r.createdAt)}</span>
                          {r.attentionCount > 0 ? (
                            <span className="rounded-full bg-coral-100 px-2 py-0.5 text-coral-500">
                              {r.attentionCount} 维需聚焦
                            </span>
                          ) : (
                            <span className="rounded-full bg-jade-100 px-2 py-0.5 text-jade-600">
                              全部符合参考
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 rounded-lg bg-paper-100 px-3.5 py-3 text-sm text-ink-700">
                    该学生完成录音分析后，这里会列出最近的反馈报告。
                  </p>
                )}
              </div>
            </div>
          </section>

          <p className="mt-6 flex items-center gap-2 rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
            <UserRound className="h-4 w-4 shrink-0" aria-hidden />
            提问累计 {profile.stats.questionsTotal} 次（本周 {profile.stats.questionsWeek} 次），练习发起 {profile.stats.practiceTotal} 次、完成 {profile.stats.practiceCompleted} 次。
          </p>
        </div>
      )}
    </TeacherShell>
  );
}

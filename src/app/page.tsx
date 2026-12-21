'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Flame,
  Headphones,
  MessageCircle,
  Play,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/shell/app-shell';
import { useAuth } from '@/lib/auth/auth-store';
import { cn } from '@/lib/utils';
import type { Exercise } from '@/lib/types';

interface GrowthData {
  profile: {
    displayName: string;
    className: string;
    courseName: string;
    streakDays: number;
    weekPracticeCount: number;
  };
  records: {
    id: string;
    exerciseId: string;
    title: string;
    completedAt?: string;
    practicedSeconds: number;
    nextFocus?: string;
  }[];
}

/** 快速入口功能分色（4.1 明快辅色）：知识=湖青 / 工具=晴空蓝 / 示范=珊瑚 / 学伴=李子紫 */
const quickToneStyles = {
  jade: { card: 'bg-jade-100', icon: 'text-jade-600' },
  sky: { card: 'bg-sky-100', icon: 'text-sky-600' },
  coral: { card: 'bg-coral-100', icon: 'text-coral-500' },
  plum: { card: 'bg-plum-100', icon: 'text-plum-500' },
} as const;

type QuickTone = keyof typeof quickToneStyles;

const quickEntries: {
  href: string;
  icon: typeof BookOpen;
  title: string;
  desc: string;
  tone: QuickTone;
}[] = [
  {
    href: '/chat?scene=concept',
    icon: BookOpen,
    title: '问概念',
    desc: '语音声学与发声原理',
    tone: 'jade',
  },
  {
    href: '/chat?scene=software',
    icon: Wrench,
    title: '软件求助',
    desc: '普测软件分步排障',
    tone: 'sky',
  },
  {
    href: '/practice/resonance-hum-3',
    icon: Headphones,
    title: '听示范',
    desc: '标准示范带你练',
    tone: 'coral',
  },
  {
    href: '/chat?scene=companion',
    icon: MessageCircle,
    title: '聊一聊',
    desc: '无压力的学伴对话',
    tone: 'plum',
  },
];

const recentKnowledge = [
  { title: '什么是共鸣', anchor: '第 2 章 · 2.3', href: '/library' },
  { title: '胸腹联合呼吸法', anchor: '第 3 章 · 3.1', href: '/library' },
  { title: '吐字归音三阶段', anchor: '第 4 章 · 4.2', href: '/library' },
];

export default function HomePage() {
  const { user } = useAuth();
  const [growth, setGrowth] = useState<GrowthData | null>(null);
  const [todayExercise, setTodayExercise] = useState<Exercise | null>(null);
  const [greeting, setGreeting] = useState('你好');

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 6) setGreeting('夜深了');
    else if (hour < 12) setGreeting('早上好');
    else if (hour < 14) setGreeting('中午好');
    else if (hour < 18) setGreeting('下午好');
    else setGreeting('晚上好');

    fetch('/api/me/growth')
      .then((r) => r.json())
      .then((d) => setGrowth(d))
      .catch(() => {});
    fetch('/api/exercises/breath-stable-5')
      .then((r) => r.json())
      .then((d) => setTodayExercise(d.exercise))
      .catch(() => {});
  }, []);

  const lastRecord = growth?.records[0];

  return (
    <AppShell>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10">
        {/* 欢迎区 */}
        <section className="anim-rise flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-ink-700">
              {growth?.profile.courseName ?? '《语音与发声》'}
            </p>
            <h1 className="bcast-title-breath mt-1 font-display text-3xl font-bold text-ink-950 sm:text-4xl">
              {greeting}，{user?.displayName ?? '同学'}
            </h1>
            <p className="mt-2 text-ink-700">
              今天从 {todayExercise?.durationMin ?? 5} 分钟「
              {todayExercise?.title ?? '气息练习'}」开始。
            </p>
          </div>
          <div
            className="flex items-center gap-2 rounded-full border border-sand-200 bg-paper-100 px-4 py-2"
            aria-label={`连续学习 ${growth?.profile.streakDays ?? 0} 天`}
          >
            <Flame className="h-4 w-4 text-sun-500" aria-hidden />
            <span className="text-sm font-medium text-ink-950">
              连续学习 {growth?.profile.streakDays ?? '…'} 天
            </span>
          </div>
        </section>

        {/* 今日推荐练习主行动卡 */}
        <section
          className="anim-rise mt-6 rounded-xl border border-sand-200 bg-card p-6 shadow-soft sm:p-8"
          style={{ animationDelay: '80ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-jade-600">今日推荐练习</p>
              <h2 className="mt-2 text-2xl font-semibold text-ink-950">
                {todayExercise?.title ?? '气息稳定 5 分钟'}
              </h2>
              <p className="mt-2 max-w-xl text-ink-700">
                {todayExercise?.objective ??
                  '用胸腹联合呼吸完成匀速呼气，让气息输出更平稳。'}
              </p>
              <div className="mt-3 flex items-center gap-4 text-sm text-ink-700">
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" aria-hidden />
                  约 {todayExercise?.durationMin ?? 5} 分钟
                </span>
                <span className="rounded-full bg-jade-100 px-3 py-0.5 text-xs font-medium text-ink-950">
                  {todayExercise?.level ?? '入门'}
                </span>
              </div>
            </div>
            <Link
              href={`/practice/${todayExercise?.id ?? 'breath-stable-5'}`}
              className="flex min-h-11 items-center gap-2 rounded-md bg-coral-500 px-6 font-semibold text-white transition-all duration-200 hover:brightness-110 focus-visible:outline-jade-600"
            >
              <Play className="h-4 w-4" aria-hidden />
              开始跟练
            </Link>
          </div>
        </section>

        {/* 四个快捷入口 */}
        <section
          className="anim-rise mt-8"
          style={{ animationDelay: '160ms' }}
        >
          <h2 className="text-xl font-semibold text-ink-950">快速开始</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {quickEntries.map((entry, i) => (
              <Link
                key={entry.title}
                href={entry.href}
                className={cn(
                  'card-lift anim-rise group flex min-h-28 flex-col justify-between rounded-lg border border-sand-200 p-4',
                  quickToneStyles[entry.tone].card,
                )}
                style={{ animationDelay: `${200 + i * 60}ms` }}
              >
                <entry.icon
                  className={cn(
                    'h-5 w-5 transition-transform duration-200 group-hover:scale-110',
                    quickToneStyles[entry.tone].icon,
                  )}
                  aria-hidden
                />
                <div>
                  <p className="font-semibold text-ink-950">{entry.title}</p>
                  <p className="mt-0.5 text-sm text-ink-700">{entry.desc}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 最近学到的 + 继续上次练习 */}
        <div
          className="anim-rise mt-8 grid gap-6 lg:grid-cols-2"
          style={{ animationDelay: '320ms' }}
        >
          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-ink-950">最近学到的</h2>
              <Link
                href="/library"
                className="flex min-h-11 items-center gap-1 text-sm font-medium text-jade-600 hover:underline"
              >
                全部资料
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <ul className="mt-3 divide-y divide-sand-200">
              {recentKnowledge.map((k) => (
                <li key={k.title}>
                  <Link
                    href={k.href}
                    className="flex min-h-11 items-center justify-between gap-3 py-3 transition-colors duration-200 hover:bg-paper-50"
                  >
                    <span className="font-medium text-ink-950">{k.title}</span>
                    <span className="shrink-0 text-sm text-ink-700">
                      {k.anchor}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
            <h2 className="text-lg font-semibold text-ink-950">继续上次练习</h2>
            {lastRecord ? (
              <div className="mt-3">
                <div className="rounded-lg bg-coral-100 p-4">
                  <p className="font-semibold text-ink-950">
                    {lastRecord.title}
                  </p>
                  <p className="mt-1 text-sm text-ink-700">
                    上次练了 {Math.round(lastRecord.practicedSeconds / 60)} 分钟
                    {lastRecord.nextFocus
                      ? ` · 下次聚焦：${lastRecord.nextFocus}`
                      : ''}
                  </p>
                </div>
                <Link
                  href={`/practice/${lastRecord.exerciseId}`}
                  className="mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-jade-600 font-semibold text-white transition-all duration-200 hover:brightness-110"
                >
                  再练一次
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            ) : (
              <div className="mt-3 rounded-lg bg-paper-100 p-5 text-center">
                <p className="text-ink-700">
                  还没有练习记录，从今日推荐练习开始吧。
                </p>
                <Link
                  href="/practice"
                  className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-md px-4 font-medium text-jade-600 hover:bg-jade-100"
                >
                  去练习室看看
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}

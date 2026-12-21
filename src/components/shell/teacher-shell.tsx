'use client';

import {
  BarChart3,
  BookOpen,
  GraduationCap,
  Users,
} from 'lucide-react';
import { AppShell, type ShellNavItem } from '@/components/shell/app-shell';

const teacherNav: ShellNavItem[] = [
  { href: '/teacher', label: '学情画像', icon: BarChart3 },
  { href: '/teacher/students', label: '学生管理', icon: Users },
  { href: '/teacher/knowledge', label: '资料管理', icon: BookOpen },
];

/**
 * 教师工作台外壳：仅教师角色可进入（学生访问会被送回学生端首页）。
 * 顶栏与移动端导航直接由 AppShell 渲染教师三项，教师不再看到学生端入口。
 */
export function TeacherShell({ children }: { children: React.ReactNode }) {
  return (
    <AppShell requireRole="teacher" navItems={teacherNav}>
      <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-paper-50">
              <GraduationCap className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold text-ink-950 sm:text-3xl">
                教师工作台
              </h1>
              <p className="text-sm text-ink-700">
                少打扰，能行动。默认只看班级聚合数据。
              </p>
            </div>
          </div>
          <span className="rounded-full bg-jade-100 px-3 py-1 text-xs font-medium text-ink-950">
            播音 2501 班 · 《语音与发声》
          </span>
        </header>

        <div className="mt-6">{children}</div>
      </div>
    </AppShell>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  BookOpen,
  Home,
  MessageCircle,
  Sprout,
  Wind,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LogoFull, LogoMark } from '@/components/shell/logo';
import { AuthGuard } from '@/components/auth/auth-guard';
import { UserMenu } from '@/components/auth/user-menu';
import { BreathField } from '@/components/shell/breath-field';
import { TeacherField } from '@/components/shell/teacher-field';
import { useAuth } from '@/lib/auth/auth-store';
import type { Role } from '@/lib/auth/roles';

export interface ShellNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** 学生端主导航（默认）；教师端由 TeacherShell 传入教师导航 */
const studentNavItems: ShellNavItem[] = [
  { href: '/', label: '首页', icon: Home },
  { href: '/chat', label: '问问助教', icon: MessageCircle },
  { href: '/practice', label: '练习室', icon: Wind },
  { href: '/library', label: '课程资料', icon: BookOpen },
  { href: '/me', label: '我的成长', icon: Sprout },
];

/** 未读反馈标注铃铛（2.0）：有新录音反馈时提示，点击跳「我的成长-反馈标注历史」 */
function FeedbackBell() {
  const [unseen, setUnseen] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch('/api/analysis')
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { unseenCount?: number } | null) => {
          if (!cancelled && d) setUnseen(d.unseenCount ?? 0);
        })
        .catch(() => {});
    };
    load();
    // 轻量轮询：练习页离开后回来时能及时看到新反馈
    const timer = window.setInterval(load, 30_000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  return (
    <Link
      href="/me"
      aria-label={unseen > 0 ? `${unseen} 条新的录音反馈标注，前往我的成长查看` : '反馈标注通知'}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink-700 transition-colors duration-200 hover:bg-paper-100 hover:text-ink-950"
    >
      <Bell className="h-5 w-5" aria-hidden />
      {unseen > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral-500 px-1 text-[11px] font-semibold text-white">
          {unseen > 9 ? '9+' : unseen}
        </span>
      )}
    </Link>
  );
}

function AppShellContent({
  children,
  navItems,
  requireRole = 'student',
}: {
  children: React.ReactNode;
  navItems: ShellNavItem[];
  requireRole?: Role;
}) {
  const pathname = usePathname();
  const { user } = useAuth();
  const homeHref = user?.role === 'teacher' ? '/teacher' : '/';

  const isActive = (href: string) =>
    href === '/' || href === '/teacher'
      ? pathname === href
      : pathname.startsWith(href);

  return (
    <div
      className={
        requireRole === 'teacher'
          ? 'shell-teacher flex min-h-dvh flex-col'
          : 'shell-student flex min-h-dvh flex-col'
      }
    >
      {/* 按角色分发背景：学生端气息纤维流场 / 教师端源流声场（固定层，位于全部内容之下） */}
      {requireRole === 'teacher' ? <TeacherField /> : <BreathField />}
      {/* 顶部导航 */}
      <header className="shell-nav shell-nav-edge-b sticky top-0 z-40">
        <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            href={homeHref}
            aria-label={user?.role === 'teacher' ? '小麦教师工作台' : '小麦首页'}
            className="shrink-0 rounded-md"
          >
            <span className="hidden sm:block">
              <LogoFull />
            </span>
            <span className="block sm:hidden">
              <LogoMark />
            </span>
          </Link>

          <nav
            aria-label="主导航"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex min-h-11 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition-colors duration-200',
                  isActive(item.href)
                    ? 'bg-jade-100 text-ink-950'
                    : 'text-ink-700 hover:bg-paper-100 hover:text-ink-950',
                )}
              >
                <item.icon className="h-4 w-4" aria-hidden />
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            {user?.role === 'student' && <FeedbackBell />}
            <UserMenu />
          </div>
        </div>
      </header>

      {/* 主内容 */}
      <main className="relative z-10 flex-1 pb-24 md:pb-0">{children}</main>

      {/* 移动端底部标签栏 */}
      <nav
        aria-label="移动端主导航"
        className="shell-nav shell-nav-edge-t fixed inset-x-0 bottom-0 z-40 md:hidden"
      >
        <div
          className="grid"
          style={{ gridTemplateColumns: `repeat(${navItems.length}, minmax(0, 1fr))` }}
        >
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-200',
                isActive(item.href) ? 'text-jade-600' : 'text-ink-700',
              )}
            >
              <item.icon
                className="h-5 w-5"
                aria-hidden
                strokeWidth={isActive(item.href) ? 2.4 : 1.8}
              />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}

/**
 * 应用外壳：桌面顶部导航 + 移动端底部标签栏
 * 沉浸式页面（单次练习）不使用此外壳。
 * 所有使用外壳的页面要求登录；默认仅学生角色（requireRole='student'），
 * 教师端由 TeacherShell 传入 requireRole='teacher' 与教师导航。
 * 角色不符时 AuthGuard 自动送回该角色所属端首页，双端内容互不可见。
 */
export function AppShell({
  children,
  requireRole = 'student',
  navItems = studentNavItems,
}: {
  children: React.ReactNode;
  requireRole?: Role;
  navItems?: ShellNavItem[];
}) {
  return (
    <AuthGuard requireRole={requireRole}>
      <AppShellContent navItems={navItems} requireRole={requireRole}>
        {children}
      </AppShellContent>
    </AuthGuard>
  );
}

'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-store';
import { homePathForRole, type Role } from '@/lib/auth/roles';

interface AuthGuardProps {
  children: React.ReactNode;
  /** 指定后仅该角色可见；未指定则任何登录用户可见 */
  requireRole?: Role;
}

/** 文字骨架屏（DESIGN.md：流式/加载用文字骨架，禁止跳动声波） */
function GuardSkeleton() {
  return (
    <div
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-paper-50 px-6"
      role="status"
      aria-label="正在确认登录状态"
    >
      <div className="h-3 w-40 animate-pulse rounded-full bg-paper-100" />
      <div className="h-3 w-56 animate-pulse rounded-full bg-paper-100" />
      <p className="text-sm text-ink-700">正在确认登录状态…</p>
    </div>
  );
}

/**
 * 客户端路由守卫：
 * - 未登录 → 重定向 /login（携带 next 回跳地址）
 * - 指定 requireRole 且角色不符 → 重定向到该用户角色所属端首页
 */
export function AuthGuard({ children, requireRole }: AuthGuardProps) {
  const { status, user } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'guest') {
      const next = encodeURIComponent(pathname);
      router.replace(`/login?next=${next}`);
      return;
    }
    if (status === 'authed' && user && requireRole && user.role !== requireRole) {
      router.replace(homePathForRole(user.role));
    }
  }, [status, user, requireRole, router, pathname]);

  if (status !== 'authed' || !user) {
    return <GuardSkeleton />;
  }
  if (requireRole && user.role !== requireRole) {
    return <GuardSkeleton />;
  }
  return <>{children}</>;
}

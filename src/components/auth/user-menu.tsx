'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut, User } from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-store';
import { roleLabel } from '@/lib/auth/roles';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

/**
 * 顶栏用户菜单：展示当前账号与角色，提供登出入口（二次确认）。
 * 学生端与教师端外壳共用。
 */
export function UserMenu() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  if (!user) return null;

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await signOut();
      router.push('/login');
    } finally {
      setSigningOut(false);
      setConfirmOpen(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`账号菜单：${user.displayName}`}
            title={`${user.displayName} · ${roleLabel(user.role)}`}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-950 text-sm font-semibold text-paper-50 transition-colors duration-200 hover:bg-ink-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
          >
            {user.displayName.trim() ? (
              <span aria-hidden>{user.displayName.trim().slice(0, 1)}</span>
            ) : (
              <User className="h-4.5 w-4.5" aria-hidden />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-60 rounded-xl border-sand-200 bg-card shadow-soft"
        >
          <DropdownMenuLabel className="px-3 py-2.5">
            <span className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-ink-950">
                {user.displayName}
              </span>
              <span className="shrink-0 rounded-full bg-jade-100 px-2 py-0.5 text-[11px] font-medium text-ink-950">
                {roleLabel(user.role)}
              </span>
            </span>
            <span className="mt-0.5 block truncate text-xs font-normal text-ink-700">
              {user.email}
            </span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="bg-sand-200" />
          <DropdownMenuItem
            onSelect={() => setConfirmOpen(true)}
            className="min-h-11 cursor-pointer gap-2 px-3 text-sm text-ink-950 focus:bg-paper-100"
          >
            <LogOut className="h-4 w-4 text-ink-700" aria-hidden />
            退出登录
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-2xl border-sand-200 bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-ink-950">
              确认退出登录？
            </AlertDialogTitle>
            <AlertDialogDescription className="text-ink-700">
              退出后需要重新输入邮箱和密码才能继续使用。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="min-h-11 rounded-xl border-sand-200 bg-paper-50 text-ink-950 hover:bg-paper-100">
              再想想
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSignOut}
              disabled={signingOut}
              className="min-h-11 rounded-xl bg-ink-950 text-paper-50 hover:bg-ink-700 disabled:opacity-60"
            >
              {signingOut ? '正在退出…' : '退出登录'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

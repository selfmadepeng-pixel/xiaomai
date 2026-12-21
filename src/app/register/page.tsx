'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Mic,
  MicOff,
  Music,
  Music2,
  Music4,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-store';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';
import { homePathForRole } from '@/lib/auth/roles';
import {
  BcastField,
  BcastSubmitButton,
  ImmersiveAuthShell,
  bcastInputClass,
} from '@/components/auth/immersive-auth';

const PASSWORD_MIN_LENGTH = 6;

function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  return next;
}

function mapRegisterError(message: string): string {
  if (message.includes('already registered') || message.includes('already been registered')) {
    return '该邮箱已注册，请直接登录';
  }
  if (message.includes('Password should be')) {
    return `密码长度至少 ${PASSWORD_MIN_LENGTH} 位`;
  }
  if (message.toLowerCase().includes('rate')) {
    return '尝试过于频繁，请稍后再试';
  }
  if (message.includes('invalid') && message.includes('email')) {
    return '邮箱格式不正确，请检查后重试';
  }
  return '注册失败，请检查网络后稍后再试';
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const { status, user, syncSession } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [micRippleKey, setMicRippleKey] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [brand, setBrand] = useState<{
    name: string;
    subtitle?: string;
    iconUrl: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/auth-brand')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name && data?.iconUrl) setBrand(data);
      })
      .catch(() => {});
  }, []);

  // 已登录：按角色直接进入对应端
  useEffect(() => {
    if (status === 'authed' && user) {
      router.replace(next ?? homePathForRole(user.role));
    }
  }, [status, user, next, router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`密码长度至少 ${PASSWORD_MIN_LENGTH} 位`);
      return;
    }
    if (password !== confirmPassword) {
      setError('两次输入的密码不一致，请重新确认');
      return;
    }

    setSubmitting(true);
    try {
      const supabase = await getSupabaseBrowserClientWithRetry();
      const displayName = name.trim() || email.trim().split('@')[0];
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { full_name: displayName } },
      });

      if (signUpError) {
        setError(mapRegisterError(signUpError.message));
        return;
      }

      if (data.session) {
        // 邮箱自动确认已开启：注册即登录，按角色跳转（注册入口为学生，默认进学生端）
        const profile = await syncSession();
        if (profile) {
          router.replace(next ?? homePathForRole(profile.role));
          return;
        }
        setError('登录状态同步失败，请前往登录页重试');
        return;
      }

      // 兜底：未自动确认时提示查收邮件
      setNotice('注册成功，请查收确认邮件后前往登录');
    } catch {
      setError('注册失败，请检查网络后稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ImmersiveAuthShell
      brandName={brand?.name ?? '小麦'}
      brandIconUrl={brand?.iconUrl ?? null}
      tagline={
        brand?.subtitle ?? '音频节目播音与主持AI智能教学与陪练智能体'
      }
      footer={
        <p>
          已有账号？
          <Link
            href="/login"
            className="group relative ml-1 inline-flex items-center font-medium text-jade-600 underline-offset-4 transition-colors duration-200 hover:text-ink-950 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
          >
            <Music
              aria-hidden
              className="pointer-events-none absolute -left-5 top-0 h-3.5 w-3.5 -translate-y-1 rotate-[-16deg] opacity-0 transition-all duration-500 group-hover:-translate-y-3 group-hover:opacity-100"
            />
            <Music2
              aria-hidden
              className="pointer-events-none absolute -right-5 bottom-0 h-3 w-3 translate-y-1 rotate-12 opacity-0 transition-all delay-100 duration-500 group-hover:translate-y-2.5 group-hover:opacity-100"
            />
            <Music4
              aria-hidden
              className="pointer-events-none absolute -right-6 top-0 h-3 w-3 -translate-y-0.5 rotate-6 opacity-0 transition-all delay-200 duration-500 group-hover:-translate-y-2.5 group-hover:opacity-100"
            />
            去登录
          </Link>
        </p>
      }
    >
      <h2 className="text-lg font-semibold text-ink-950">创建学生账号</h2>
      <p className="mt-1 text-sm text-ink-700">
        教师账号由课程管理端预置，请使用教师邮箱直接登录
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <BcastField label="姓名（选填）" htmlFor="name">
          <input
            id="name"
            type="text"
            autoComplete="name"
            placeholder="怎么称呼你"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={bcastInputClass}
          />
        </BcastField>

        <BcastField label="邮箱" htmlFor="email">
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={bcastInputClass}
          />
        </BcastField>

        <BcastField label="密码" htmlFor="password">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            placeholder={`至少 ${PASSWORD_MIN_LENGTH} 位`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${bcastInputClass} pr-12`}
          />
          <button
            type="button"
            onClick={() => {
              setShowPassword((v) => !v);
              setMicRippleKey((k) => k + 1);
            }}
            aria-label={showPassword ? '隐藏密码' : '显示密码'}
            className="absolute right-2 top-[7px] flex h-9 w-9 items-center justify-center rounded-full text-ink-700 transition-colors duration-200 hover:bg-paper-100 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-jade-600"
          >
            {micRippleKey > 0 ? (
              <span
                key={micRippleKey}
                aria-hidden
                className="bcast-click-ripple pointer-events-none absolute inset-0 rounded-full border border-jade-600/60"
              />
            ) : null}
            {showPassword ? (
              <MicOff className="h-5 w-5" aria-hidden />
            ) : (
              <Mic className="h-5 w-5" aria-hidden />
            )}
          </button>
        </BcastField>

        <BcastField label="确认密码" htmlFor="confirm">
          <input
            id="confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            placeholder="再次输入密码"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={bcastInputClass}
          />
        </BcastField>

        {error && (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-coral-500/40 bg-coral-500/10 px-3.5 py-3 text-sm text-coral-500"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="flex items-start gap-2 rounded-xl border border-jade-600/40 bg-jade-100 px-3.5 py-3 text-sm text-ink-950"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-jade-600" aria-hidden />
            {notice}
          </p>
        )}

        <BcastSubmitButton
          loading={submitting}
          loadingText="正在注册…"
          disabled={status === 'loading'}
        >
          <UserPlus className="h-4 w-4" aria-hidden />
          注册并进入
        </BcastSubmitButton>
      </form>
    </ImmersiveAuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense>
      <RegisterForm />
    </Suspense>
  );
}

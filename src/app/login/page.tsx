'use client';

import { Suspense, useEffect, useState, type FormEvent } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ChevronDown,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  UserRound,
} from 'lucide-react';
import { useAuth } from '@/lib/auth/auth-store';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';
import { homePathForRole, type Role } from '@/lib/auth/roles';
import { LogoMark } from '@/components/shell/logo';

/** 防止开放重定向：仅允许站内相对路径 */
function safeNext(next: string | null): string | null {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return null;
  return next;
}

function mapLoginError(message: string): string {
  if (message.includes('Invalid login credentials')) {
    return '账号或密码错误，请检查后再试';
  }
  if (message.includes('Email not confirmed')) {
    return '邮箱尚未完成确认，请先查收确认邮件';
  }
  if (message.toLowerCase().includes('rate')) {
    return '尝试过于频繁，请稍后再试';
  }
  return '登录失败，请检查网络后稍后再试';
}

interface DevAccount {
  email: string;
  role: Role;
  displayName: string;
  password: string;
}

/** 演示账号域：输入不含 @ 的短账号（如 student / teacher）时自动补全 */
const DEMO_EMAIL_DOMAIN = '@cdau.dev';

function normalizeEmail(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.includes('@') ? trimmed : `${trimmed}${DEMO_EMAIL_DOMAIN}`;
}

/** 「记住我」仅记住账号（不存密码），下次进入自动预填 */
const REMEMBER_ACCOUNT_KEY = 'xiaomai.login.account';

const inputClass =
  'h-[50px] w-full rounded-xl border border-sand-200 bg-white/90 px-3.5 text-[15px] text-ink-950 transition-colors duration-200 placeholder:text-ink-700/50 focus:border-mint-500 focus:outline-none focus:ring-2 focus:ring-mint-500/25 disabled:opacity-60';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get('next'));
  const { status, user, syncSession } = useAuth();

  const [loginRole, setLoginRole] = useState<Role>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [showForgotHint, setShowForgotHint] = useState(false);
  const [devOpen, setDevOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [brand, setBrand] = useState<{
    name: string;
    subtitle?: string;
    iconUrl: string;
  } | null>(null);
  const [devAccounts, setDevAccounts] = useState<DevAccount[] | null>(null);

  // 应用图标与名称（与 Auth 配置一致）
  useEffect(() => {
    fetch('/api/auth-brand')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.name && data?.iconUrl) setBrand(data);
      })
      .catch(() => {});
  }, []);

  // DEV 测试账号（非 DEV 环境接口 404，区域自动隐藏）
  useEffect(() => {
    fetch('/api/auth/dev-accounts')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.accounts?.length) setDevAccounts(data.accounts as DevAccount[]);
      })
      .catch(() => {});
  }, []);

  // 「记住我」预填账号
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(REMEMBER_ACCOUNT_KEY);
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    } catch {}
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
    setSubmitting(true);
    try {
      const supabase = await getSupabaseBrowserClientWithRetry();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (signInError) {
        setError(mapLoginError(signInError.message));
        return;
      }
      // 立即同步会话与角色，避免守卫误判
      const profile = await syncSession();
      if (profile) {
        try {
          if (remember) {
            window.localStorage.setItem(REMEMBER_ACCOUNT_KEY, email.trim());
          } else {
            window.localStorage.removeItem(REMEMBER_ACCOUNT_KEY);
          }
        } catch {}
        router.replace(next ?? homePathForRole(profile.role));
      } else {
        setError('登录状态同步失败，请刷新后重试');
      }
    } catch {
      setError('登录失败，请检查网络后稍后再试');
    } finally {
      setSubmitting(false);
    }
  };

  const isTeacher = loginRole === 'teacher';

  return (
    <div className="login-page">
      {/* 背景层：用户上传的「声音肖像」，独立绝对定位 img，保持原始宽高比 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="login-background"
        src="/assets/voice-portrait-login-bg.png?v=20260813"
        width={1672}
        height={941}
        alt=""
        aria-hidden
        fetchPriority="high"
        draggable={false}
      />
      {/* 发音字符消散遮罩：人物与前半段字符清晰，字符接近面板逐渐消散，不降整图透明度 */}
      <div className="login-background-mask" aria-hidden />
      {/* 胸颈暖光呼吸：12s 循环，固定于人物胸口与颈部附近 */}
      <div className="login-breath-glow" aria-hidden />
      {/* 极少量漂浮发音字符：靠近嘴边轨迹，只向右上方轻移，到达面板前完全消散 */}
      <span
        className="login-phoneme"
        aria-hidden
        style={{ left: '47%', top: '46%', fontSize: 22, animationDuration: '10s' }}
      >
        a
      </span>
      <span
        className="login-phoneme"
        aria-hidden
        style={{
          left: '52%',
          top: '41%',
          fontSize: 18,
          animationDuration: '12s',
          animationDelay: '4s',
        }}
      >
        o
      </span>
      <span
        className="login-phoneme"
        aria-hidden
        style={{
          left: '50%',
          top: '52%',
          fontSize: 16,
          animationDuration: '8s',
          animationDelay: '8s',
        }}
      >
        [ŋ]
      </span>

      {/* 品牌区：左上角，深青灰文字 + 极轻文字阴影 */}
      <header className="login-brand flex items-center gap-3">
        {brand?.iconUrl ? (
          <Image
            src={brand.iconUrl}
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-xl"
            unoptimized
          />
        ) : (
          <LogoMark className="h-10 w-10" />
        )}
        <span className="leading-tight">
          <span className="login-brand-title block font-display text-lg font-bold tracking-wide">
            小麦
          </span>
          <span className="login-brand-sub mt-0.5 block text-xs">
            《语音与发声》智能学习平台
          </span>
        </span>
      </header>

      {/* 内容区：登录面板落于右侧留白区 */}
      <main className="login-content">
        <section className="voice-panel" aria-label="登录">
          <h1 className="font-display text-[26px] font-bold text-ink-950">
            欢迎回来
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
            进入《语音与发声》，
            <br />
            继续你的声音训练。
          </p>

          {/* 身份分段选择器：紧凑胶囊，仅切换提示文案，认证分发仍以账号角色为准 */}
          <div
            role="group"
            aria-label="登录身份"
            className="mt-6 grid grid-cols-2 gap-1 rounded-full border border-sand-200 bg-paper-100 p-1"
          >
            <button
              type="button"
              aria-pressed={!isTeacher}
              onClick={() => setLoginRole('student')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600 ${
                !isTeacher
                  ? 'bg-white text-jade-600 shadow-soft-sm'
                  : 'text-ink-700 hover:text-ink-950'
              }`}
            >
              <UserRound className="h-4 w-4" aria-hidden />
              学生登录
            </button>
            <button
              type="button"
              aria-pressed={isTeacher}
              onClick={() => setLoginRole('teacher')}
              className={`flex h-9 items-center justify-center gap-1.5 rounded-full text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600 ${
                isTeacher
                  ? 'bg-white text-jade-600 shadow-soft-sm'
                  : 'text-ink-700 hover:text-ink-950'
              }`}
            >
              <GraduationCap className="h-4 w-4" aria-hidden />
              教师登录
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-[18px] space-y-[18px]">
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-ink-950"
              >
                账号
              </label>
              <input
                id="email"
                type="text"
                inputMode="email"
                autoComplete="username"
                required
                placeholder={isTeacher ? '请输入工号或手机号' : '请输入学号或手机号'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-ink-950"
              >
                密码
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  placeholder="请输入密码"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-12`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? '隐藏密码' : '显示密码'}
                  className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg text-ink-700 transition-colors duration-200 hover:bg-paper-100 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" aria-hidden />
                  ) : (
                    <Eye className="h-5 w-5" aria-hidden />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label
                htmlFor="remember"
                className="flex cursor-pointer items-center gap-2 text-sm text-ink-700"
              >
                <input
                  id="remember"
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-sand-200 accent-mint-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
                />
                记住我
              </label>
              <button
                type="button"
                onClick={() => setShowForgotHint((v) => !v)}
                aria-expanded={showForgotHint}
                className="text-sm text-mint-600 underline-offset-4 transition-colors duration-200 hover:text-mint-600/80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
              >
                忘记密码
              </button>
            </div>

            {showForgotHint && (
              <p className="rounded-lg border border-sand-200 bg-paper-100/80 px-3 py-2 text-xs leading-relaxed text-ink-700">
                请联系任课教师或管理员重置密码；演示环境可直接使用下方测试账号一键填充。
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-coral-500/40 bg-coral-500/10 px-3.5 py-3 text-sm text-coral-500"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || status === 'loading'}
              className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-mint-500 text-[15px] font-semibold text-white shadow-[0_10px_24px_rgba(53,191,178,0.28)] transition-colors duration-200 hover:bg-mint-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              ) : null}
              {submitting
                ? '正在登录…'
                : isTeacher
                  ? '进入教师工作台'
                  : '进入声音课堂'}
            </button>
          </form>

          <p className="mt-[18px] text-center text-sm text-ink-700">
            还没有账号？
            <Link
              href="/register"
              className="ml-1 font-medium text-mint-600 underline-offset-4 transition-colors duration-200 hover:text-mint-600/80 hover:underline focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
            >
              注册账号
            </Link>
          </p>

          {/* DEV 体验账号（仅开发环境可见，默认收起，不影响正式登录） */}
          {devAccounts && (
            <div className="mt-4 border-t border-sand-200 pt-3">
              <button
                type="button"
                onClick={() => setDevOpen((v) => !v)}
                aria-expanded={devOpen}
                className="flex min-h-8 w-full items-center justify-between rounded-lg px-1 text-xs text-ink-700 transition-colors duration-200 hover:text-ink-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
              >
                体验账号登录
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${devOpen ? 'rotate-180' : ''}`}
                  aria-hidden
                />
              </button>
              {devOpen && (
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  {devAccounts.map((account) => (
                    <button
                      key={account.email}
                      type="button"
                      onClick={() => {
                        setEmail(account.email);
                        setPassword(account.password);
                        setLoginRole(account.role);
                        setError(null);
                      }}
                      className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-sand-200 bg-white/70 px-3 text-xs font-medium text-ink-950 transition-colors duration-200 hover:border-mint-500/50 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mint-600"
                    >
                      {account.role === 'teacher' ? (
                        <GraduationCap
                          className="h-3.5 w-3.5 shrink-0 text-jade-600"
                          aria-hidden
                        />
                      ) : (
                        <UserRound
                          className="h-3.5 w-3.5 shrink-0 text-jade-600"
                          aria-hidden
                        />
                      )}
                      {account.role === 'teacher' ? '体验教师端' : '体验学生端'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

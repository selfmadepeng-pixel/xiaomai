'use client';

import Image from 'next/image';
import { Loader2, Mic } from 'lucide-react';
import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { WaveBackdrop } from './wave-backdrop';

/**
 * 沉浸式认证外壳（仅登录/注册页，规范见 DESIGN.md「播音主持沉浸主题」）
 * 全屏居中：声波背景 + 麦克风剪影 + 呼吸标题 + 声波路径副标题 + 玻璃表单卡。
 */

type ImmersiveAuthShellProps = {
  brandName: string;
  /** 品牌接口返回前为 null，渲染占位 */
  brandIconUrl: string | null;
  /** 沿声波路径排布的副标题 */
  tagline: string;
  /** 卡片上方的小字（如「学生登录」） */
  eyebrow?: string;
  children: ReactNode;
  /** 卡片下方区域（互链、说明等） */
  footer?: ReactNode;
};

export function ImmersiveAuthShell({
  brandName,
  brandIconUrl,
  tagline,
  eyebrow,
  children,
  footer,
}: ImmersiveAuthShellProps) {
  const wavePathId = useId();

  return (
    <div className="relative min-h-dvh overflow-hidden bg-paper-50 text-ink-950">
      <WaveBackdrop />

      {/* 麦克风剪影水印（氛围装饰） */}
      <Mic
        aria-hidden
        className="bcast-float-slow pointer-events-none absolute -left-10 bottom-[-8%] z-0 h-72 w-72 text-jade-600/[0.07] sm:h-96 sm:w-96"
        strokeWidth={1}
      />
      <Mic
        aria-hidden
        className="bcast-float-slow pointer-events-none absolute -right-12 top-[-6%] z-0 h-64 w-64 text-coral-500/[0.06] [animation-delay:2.2s] sm:h-80 sm:w-80"
        strokeWidth={1}
      />

      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-center px-5 py-10">
        {/* 品牌区 */}
        <div className="flex flex-col items-center text-center">
          {brandIconUrl ? (
            <Image
              src={brandIconUrl}
              alt={`${brandName} 图标`}
              width={72}
              height={72}
              className="h-16 w-16 rounded-2xl border border-sand-200 shadow-lg sm:h-[72px] sm:w-[72px]"
              priority
            />
          ) : (
            <span className="h-16 w-16 animate-pulse rounded-2xl border border-sand-200 bg-white/70 sm:h-[72px] sm:w-[72px]" />
          )}
          <h1 className="bcast-title-breath font-display mt-4 text-3xl font-bold text-ink-950 sm:text-4xl">
            {brandName}
          </h1>
          {/* 副标题沿声波路径排布，缓慢横向流动 */}
          <svg
            viewBox="0 0 360 44"
            aria-hidden="true"
            className="bcast-drift-slow mt-2 h-10 w-[300px] text-jade-600 sm:w-[340px]"
          >
            <defs>
              <path
                id={wavePathId}
                d="M8 24 Q 52 8, 98 24 T 188 24 T 278 24 T 368 24"
                fill="none"
              />
            </defs>
            <text
              className="fill-current"
              fontSize="12.5"
              letterSpacing="1"
            >
              <textPath href={`#${wavePathId}`} startOffset="2">
                {tagline}
              </textPath>
            </text>
          </svg>
          <span className="sr-only">{tagline}</span>
        </div>

        {/* 玻璃表单卡 */}
        <div className="bcast-glass mt-7 w-full max-w-md rounded-[20px] p-6 sm:p-8">
          {eyebrow ? (
            <p className="mb-5 text-center text-sm tracking-[0.2em] text-ink-700">
              {eyebrow}
            </p>
          ) : null}
          {children}
        </div>

        {footer ? (
          <div className="mt-6 flex flex-col items-center gap-2 text-sm text-ink-700">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* —— 表单原语 —— */

export const bcastInputClass =
  'h-12 w-full rounded-xl border border-sand-200 bg-white px-4 text-[15px] text-ink-950 placeholder:text-ink-700/50 transition-colors focus:border-jade-600 focus:outline-none focus:ring-2 focus:ring-jade-600/25 disabled:cursor-not-allowed disabled:opacity-50';

const EQ_HEIGHTS = [8, 13, 10, 14, 9];

type BcastFieldProps = {
  label: string;
  htmlFor: string;
  children: ReactNode;
};

/** 标签 + 输入位 + 聚焦时跳动的均衡器小柱 */
export function BcastField({ label, htmlFor, children }: BcastFieldProps) {
  return (
    <div className="group">
      <label
        htmlFor={htmlFor}
        className="mb-1.5 block text-sm font-medium text-ink-950"
      >
        {label}
      </label>
      <div className="relative">{children}</div>
      <div
        aria-hidden="true"
        className="mt-1.5 flex h-3.5 items-end justify-center gap-1 opacity-0 transition-opacity duration-300 group-focus-within:opacity-100"
      >
        {EQ_HEIGHTS.map((h, i) => (
          <span
            key={i}
            className="bcast-eq-bar block w-1 rounded-full bg-jade-600"
            style={{ height: `${h}px`, animationDelay: `${i * 0.12}s` }}
          />
        ))}
      </div>
    </div>
  );
}

type BcastSubmitButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  loading?: boolean;
  loadingText?: string;
};

/** 渐变主按钮：hover 两圈声波环向外扩散 */
export function BcastSubmitButton({
  loading = false,
  loadingText,
  children,
  disabled,
  ...rest
}: BcastSubmitButtonProps) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      className="group relative h-12 w-full rounded-xl bg-gradient-to-r from-bcast-500 to-bcast-700 text-[15px] font-semibold text-white shadow-[0_10px_28px_rgba(13,148,136,0.3)] transition-all duration-200 hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      {...rest}
    >
      <span
        aria-hidden="true"
        className="bcast-btn-ring pointer-events-none absolute -inset-1 rounded-2xl border-2 border-jade-600/40 opacity-0 group-hover:opacity-100"
      />
      <span
        aria-hidden="true"
        className="bcast-btn-ring bcast-btn-ring-late pointer-events-none absolute -inset-1 rounded-2xl border border-jade-600/30 opacity-0 group-hover:opacity-100"
      />
      <span className="relative flex items-center justify-center gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
        {loading ? (loadingText ?? children) : children}
      </span>
    </button>
  );
}

/** 声波分割线（测试账号区等） */
export function BcastWaveDivider({ label }: { label?: string }) {
  const line = (
    <svg
      viewBox="0 0 100 12"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-3 min-w-0 flex-1 text-jade-600/40"
    >
      <path
        d="M0 6 Q 12.5 0, 25 6 T 50 6 T 75 6 T 100 6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
  return (
    <div className="flex items-center gap-3">
      {line}
      {label ? (
        <span className="shrink-0 text-xs tracking-[0.25em] text-ink-700/80">
          {label}
        </span>
      ) : null}
      {line}
    </div>
  );
}

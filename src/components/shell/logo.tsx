import { cn } from '@/lib/utils';

/**
 * 品牌标识：声场同心弧
 * 意象——声音从中心安然扩散的三层声场，呼应「晨光声场」明快音乐设计母题。
 * 配色与 globals.css token 对齐：jade-600 #0d9488 / bcast-300 #5eead4 / sun-500 #e8a93d（暖阳金点缀）。
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden
      className={cn('h-8 w-8', className)}
    >
      <circle cx="16" cy="16" r="15" fill="#0D9488" />
      <circle cx="16" cy="16" r="3" fill="#FFFFFF" />
      <path
        d="M8.5 20.5a6.5 6.5 0 0 1 0-9"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M23.5 11.5a6.5 6.5 0 0 1 0 9"
        stroke="#FFFFFF"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M5.5 23.5a11 11 0 0 1 0-15"
        stroke="#E8A93D"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M26.5 8.5a11 11 0 0 1 0 15"
        stroke="#5EEAD4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LogoFull({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="font-display text-lg font-bold tracking-wide text-ink-950">
          小麦
        </span>
        <span className="mt-1 text-[11px] tracking-wider text-ink-700">
          播音主持 AI 教学与陪练
        </span>
      </span>
    </span>
  );
}

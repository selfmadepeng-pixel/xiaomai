'use client';

import { Loader2, ShieldCheck } from 'lucide-react';

const CONSENT_ITEMS = [
  { title: '收集目的', desc: '录音仅用于本次练习的声音反馈标注（节奏、停顿、响度、音高、吐字等训练线索）。' },
  { title: '保存时长', desc: '原始录音私有保存 30 天，到期自动删除。' },
  { title: '谁能查看', desc: '仅你本人可以回放；教师端只看全班聚合统计，看不到你的原始录音。' },
  { title: '如何删除', desc: '随时可在「我的成长 → 隐私与授权」中删除单条录音或删除全部。' },
  { title: '不用于训练', desc: '你的录音不会用于任何模型训练，也不会被公开展示。' },
];

/**
 * 录音授权卡（PRD 4.8：开始前必须展示用途、保存时长和删除入口，并获得明确同意）
 */
export function ConsentCard({
  agreeing,
  onAgree,
  onDecline,
  declineLabel = '暂不录音，直接自评',
  declineHint = '不授权也可以完成练习：示范、计时与自评都不受影响。',
}: {
  agreeing: boolean;
  onAgree: () => void;
  onDecline: () => void;
  /** 次按钮文案（默认对应练习流程的自评兜底） */
  declineLabel?: string;
  /** 次按钮下方的小字说明 */
  declineHint?: string;
}) {
  return (
    <section
      aria-labelledby="consent-title"
      className="animate-rise rounded-xl border border-sand-200 bg-card p-6 shadow-soft"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-jade-100 text-jade-600">
          <ShieldCheck className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <h2 id="consent-title" className="text-lg font-semibold text-ink-950">
            录音之前，先说明白
          </h2>
          <p className="text-sm text-ink-700">授权协议 v1 · 随时可以撤回</p>
        </div>
      </div>

      <ul className="mt-5 space-y-3">
        {CONSENT_ITEMS.map((item) => (
          <li key={item.title} className="flex gap-3">
            <span
              aria-hidden
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-jade-600"
            />
            <p className="text-sm leading-relaxed text-ink-700">
              <strong className="font-semibold text-ink-950">{item.title}：</strong>
              {item.desc}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onAgree}
          disabled={agreeing}
          className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-md bg-coral-500 px-5 font-semibold text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
        >
          {agreeing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          我已了解，同意录音
        </button>
        <button
          type="button"
          onClick={onDecline}
          disabled={agreeing}
          className="flex min-h-11 items-center justify-center rounded-md border border-sand-200 bg-paper-50 px-5 font-medium text-jade-600 transition-colors duration-200 hover:bg-paper-100"
        >
          {declineLabel}
        </button>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-ink-700">{declineHint}</p>
    </section>
  );
}

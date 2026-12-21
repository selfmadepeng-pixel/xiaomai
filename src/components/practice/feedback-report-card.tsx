'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  AudioLines,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  CirclePause,
  Gauge,
  SpellCheck,
  Volume2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  DimensionFeedback,
  FeedbackDimension,
  FeedbackReport,
} from '@/lib/types';

/** 我的成长页 / 通知列表用的反馈摘要视图模型（报告 + 关联练习） */
export interface AnalysisSummary {
  id: string;
  taskId: string;
  exerciseId: string;
  exerciseTitle: string;
  createdAt: string;
  dimensions: DimensionFeedback[];
  summary: string;
  trainingPoints: string[];
  nextPractice: { text: string; exerciseId?: string };
  seen: boolean;
}

const dimensionMeta: Record<FeedbackDimension, { icon: typeof Gauge; label: string }> = {
  pace: { icon: Gauge, label: '节奏语速' },
  pause: { icon: CirclePause, label: '停顿' },
  loudness: { icon: Volume2, label: '响度' },
  pitch: { icon: AudioLines, label: '音高' },
  articulation: { icon: SpellCheck, label: '吐字清晰度' },
};

/**
 * 反馈标注卡（PRD 4.8 / FR-04 2.0）
 * 逐维度「实测值 vs 播音规范参考」标注 + 「观察到—训练点—下一次」三段式。
 * 只呈现训练线索，不含分数与医学结论；状态必须图标 + 文案，不单独依赖颜色。
 */
export function FeedbackReportCard({ report }: { report: FeedbackReport }) {
  const [showTranscript, setShowTranscript] = useState(false);

  return (
    <article className="animate-rise space-y-4">
      {/* 维度标注 */}
      <section
        aria-label="分维度反馈标注"
        className="overflow-hidden rounded-xl border border-sand-200 bg-card shadow-soft"
      >
        <header className="border-b border-sand-200 px-5 py-4">
          <h3 className="text-base font-semibold text-ink-950">
            本次录音的反馈标注
          </h3>
          <p className="mt-0.5 text-xs text-ink-700">
            依据《语音与发声》课程教学规范 · 仅作训练线索
          </p>
        </header>
        <ul className="divide-y divide-sand-200">
          {report.dimensions.map((d) => {
            const meta = dimensionMeta[d.dimension] ?? {
              icon: Gauge,
              label: d.label,
            };
            const good = d.status === 'good';
            return (
              <li key={d.dimension} className="px-5 py-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-950">
                    <meta.icon className="h-4 w-4 text-ink-700" aria-hidden />
                    {d.label || meta.label}
                  </span>
                  <span
                    className={cn(
                      'flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium',
                      good
                        ? 'bg-jade-100 text-success-600'
                        : 'bg-coral-100 text-warning-600',
                    )}
                  >
                    {good ? (
                      <CircleCheck className="h-3.5 w-3.5" aria-hidden />
                    ) : (
                      <CircleAlert className="h-3.5 w-3.5" aria-hidden />
                    )}
                    {good ? '符合参考' : '建议下次聚焦'}
                  </span>
                </div>
                <dl className="mt-2.5 grid gap-2 text-sm sm:grid-cols-2">
                  <div className="rounded-md bg-paper-100 px-3 py-2">
                    <dt className="text-xs text-ink-700">本次实测</dt>
                    <dd className="mt-0.5 font-medium text-ink-950">{d.measured}</dd>
                  </div>
                  <div className="rounded-md bg-paper-100 px-3 py-2">
                    <dt className="text-xs text-ink-700">教学参考</dt>
                    <dd className="mt-0.5 font-medium text-ink-950">{d.reference}</dd>
                  </div>
                </dl>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-700">{d.note}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {/* 三段式：观察到 → 训练点 → 下一次 */}
      <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft-sm">
        <h3 className="text-sm font-semibold text-ink-950">观察到的现象</h3>
        <p className="mt-2 text-sm leading-relaxed text-ink-700">{report.summary}</p>

        {report.trainingPoints.length > 0 && (
          <div className="mt-4">
            <h3 className="text-sm font-semibold text-ink-950">可能关联的训练点</h3>
            <ul className="mt-2 space-y-1.5">
              {report.trainingPoints.map((p, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-ink-700">
                  <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-jade-600" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 rounded-md bg-coral-100 px-4 py-3">
          <h3 className="text-sm font-semibold text-ink-950">下一次练习</h3>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">
            {report.nextPractice.text}
          </p>
          {report.nextPractice.exerciseId && (
            <Link
              href={`/practice/${report.nextPractice.exerciseId}`}
              className="mt-2 inline-flex min-h-9 items-center rounded-md bg-coral-500 px-4 text-sm font-semibold text-white transition-all duration-200 hover:brightness-110"
            >
              前往这个练习
            </Link>
          )}
        </div>

        {report.transcript && (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => setShowTranscript((v) => !v)}
              aria-expanded={showTranscript}
              className="flex min-h-9 items-center gap-1 rounded-md px-2 text-sm font-medium text-jade-600 hover:bg-paper-100"
            >
              <ChevronDown
                className={cn('h-4 w-4 transition-transform duration-200', showTranscript && 'rotate-180')}
                aria-hidden
              />
              查看本次转写文本
            </button>
            {showTranscript && (
              <p className="mt-1 rounded-md bg-paper-100 px-3 py-2 text-sm leading-relaxed text-ink-700">
                {report.transcript}
              </p>
            )}
          </div>
        )}

        <p className="mt-4 border-t border-sand-200 pt-3 text-xs leading-relaxed text-ink-700">
          {report.disclaimer}
        </p>
      </section>
    </article>
  );
}

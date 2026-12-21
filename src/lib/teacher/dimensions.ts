import type { FeedbackDimension, FeedbackReport } from '@/lib/types';

/**
 * 录音反馈标注的五维雷达轴（固定顺序与中文标签）。
 * 聚合一律按 dimension 枚举分组——LLM 生成的 label 文案可能略有差异，枚举才是稳定键。
 */
export const DIMENSION_AXES: { dimension: FeedbackDimension; label: string }[] = [
  { dimension: 'pace', label: '语速节奏' },
  { dimension: 'pause', label: '停顿分布' },
  { dimension: 'loudness', label: '响度稳定' },
  { dimension: 'pitch', label: '音高控制' },
  { dimension: 'articulation', label: '吐字清晰' },
];

export interface DimensionRadarAxis {
  dimension: FeedbackDimension;
  label: string;
  /** 符合参考的次数 */
  good: number;
  /** 建议聚焦的次数 */
  attention: number;
  /** 该维度在报告中出现的次数（部分练习类型不出某些维度） */
  total: number;
  /** 达标率 good/total（0–1；total=0 时为 null，前端按无数据弱化显示） */
  goodRate: number | null;
}

/** 把一组反馈报告聚合为五维雷达数据 */
export function computeDimensionRadar(
  reports: FeedbackReport[],
): DimensionRadarAxis[] {
  const buckets = new Map<FeedbackDimension, { good: number; attention: number }>();
  for (const r of reports) {
    for (const d of r.dimensions) {
      const bucket = buckets.get(d.dimension) ?? { good: 0, attention: 0 };
      if (d.status === 'good') bucket.good += 1;
      else bucket.attention += 1;
      buckets.set(d.dimension, bucket);
    }
  }
  return DIMENSION_AXES.map(({ dimension, label }) => {
    const bucket = buckets.get(dimension) ?? { good: 0, attention: 0 };
    const total = bucket.good + bucket.attention;
    return {
      dimension,
      label,
      good: bucket.good,
      attention: bucket.attention,
      total,
      goodRate: total > 0 ? bucket.good / total : null,
    };
  });
}

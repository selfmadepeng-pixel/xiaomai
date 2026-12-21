import { cn } from '@/lib/utils';

export interface RadarAxis {
  label: string;
  /** 0–1 的达标率；null 表示该维度暂无数据 */
  value: number | null;
}

/**
 * 录音反馈标注雷达图（纯 SVG，零依赖）。
 * 五维达标率可视化：网格三圈 + 数据多边形 + 顶点 + 轴标签（名称 + 百分比）。
 * 色值全部取自设计 token（jade-600 数据面 / sand-200 网格 / ink 文字）。
 */
export function RadarChart({
  axes,
  size = 240,
  className,
}: {
  axes: RadarAxis[];
  size?: number;
  className?: string;
}) {
  const n = axes.length;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 40; // 给轴标签留边距
  const angleOf = (i: number) => (-90 + (360 / n) * i) * (Math.PI / 180);
  const point = (i: number, ratio: number): [number, number] => [
    cx + r * ratio * Math.cos(angleOf(i)),
    cy + r * ratio * Math.sin(angleOf(i)),
  ];
  const polygonOf = (ratio: number) =>
    axes.map((_, i) => point(i, ratio).join(',')).join(' ');

  const hasData = axes.some((a) => a.value !== null);
  // 数据多边形：null 轴按 0 收缩（该维度无报告覆盖）
  const dataPoints = axes
    .map((a, i) => point(i, a.value ?? 0).join(','))
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      role="img"
      aria-label={`反馈维度雷达图：${axes
        .map((a) =>
          a.value === null
            ? `${a.label}暂无数据`
            : `${a.label}达标率${Math.round(a.value * 100)}%`,
        )
        .join('，')}`}
      className={cn('mx-auto block', className)}
    >
      {/* 网格三圈 */}
      {[1 / 3, 2 / 3, 1].map((ratio) => (
        <polygon
          key={ratio}
          points={polygonOf(ratio)}
          fill="none"
          className="stroke-sand-200"
          strokeWidth={1}
        />
      ))}
      {/* 轴线 */}
      {axes.map((_, i) => {
        const [x, y] = point(i, 1);
        return (
          <line
            key={i}
            x1={cx}
            y1={cy}
            x2={x}
            y2={y}
            className="stroke-sand-200"
            strokeWidth={1}
          />
        );
      })}

      {hasData ? (
        <g className="anim-rise">
          {/* 数据面 */}
          <polygon
            points={dataPoints}
            className="fill-jade-600/15 stroke-jade-600"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {/* 顶点（仅在有数据的轴上显示） */}
          {axes.map((a, i) =>
            a.value === null ? null : (
              <circle
                key={i}
                cx={point(i, a.value)[0]}
                cy={point(i, a.value)[1]}
                r={3}
                className="fill-jade-600"
              />
            ),
          )}
        </g>
      ) : (
        <text
          x={cx}
          y={cy}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-ink-700 text-[12px]"
        >
          暂无反馈数据
        </text>
      )}

      {/* 轴标签：名称 + 达标率 */}
      {axes.map((a, i) => {
        const cos = Math.cos(angleOf(i));
        const sin = Math.sin(angleOf(i));
        const lx = cx + (r + 18) * cos;
        const ly = cy + (r + 18) * sin;
        const anchor = cos > 0.3 ? 'start' : cos < -0.3 ? 'end' : 'middle';
        return (
          <text
            key={a.label}
            x={lx}
            y={ly}
            textAnchor={anchor}
            className="fill-ink-950 text-[11px] font-medium"
          >
            <tspan x={lx} dy={sin < -0.5 ? 0 : sin > 0.5 ? 10 : -1}>
              {a.label}
            </tspan>
            <tspan
              x={lx}
              dy={12}
              className={cn(
                'text-[10px] font-normal',
                a.value === null ? 'fill-ink-700/60' : 'fill-jade-600',
              )}
            >
              {a.value === null ? '暂无' : `${Math.round(a.value * 100)}%`}
            </tspan>
          </text>
        );
      })}
    </svg>
  );
}

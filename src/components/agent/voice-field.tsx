'use client';

import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type VoiceFieldMode =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'breath';

interface VoiceFieldProps {
  mode: VoiceFieldMode;
  /**
   * 真实音频分析节点：聆听（麦克风）/ 讲述（TTS）时传入。
   * 声场只响应真实音频数据；缺省时退回内生节律，不伪造波形。
   */
  analyser?: AnalyserNode | null;
  /** 冻结画面（练习暂停时保持当前呼吸帧） */
  paused?: boolean;
  /** breath 模式：吸气秒数 */
  inhaleSeconds?: number;
  /** breath 模式：呼气秒数 */
  exhaleSeconds?: number;
  /**
   * 配色变体（浅色明快体系）：stage 为声场主视觉（饱和湖青）；
   * paper 为更收敛的浅底变体。
   */
  variant?: 'stage' | 'paper';
  className?: string;
}

type RGB = [number, number, number];

/* 与 globals.css 设计 token 一一对应（Canvas 需要具体色值，浅色明快版） */
const JADE: RGB = [13, 148, 136]; // jade-600 湖青绿
const INK: RGB = [80, 112, 107]; // ink-700 次级文字青灰
const CORAL: RGB = [242, 107, 78]; // coral-500 珊瑚橙
const SAND: RGB = [220, 234, 231]; // sand-200 浅青描边
const BCAST_300: RGB = [94, 234, 212]; // bcast-300 浅青高光
const BCAST_500: RGB = [20, 184, 166]; // bcast-500 明快青

/** 两套配色（浅色明快体系）：stage 饱和度更高（声场主视觉），paper 更收敛 */
interface Palette {
  ring1: RGB;
  ring2: RGB;
  ring3: RGB;
  ripple: RGB;
  nucleus: RGB;
  arc: RGB;
  guide: RGB;
  grain: boolean;
}
const PALETTE: Record<'stage' | 'paper', Palette> = {
  stage: {
    ring1: BCAST_500,
    ring2: JADE,
    ring3: BCAST_300,
    ripple: BCAST_500,
    nucleus: JADE,
    arc: BCAST_500,
    guide: INK,
    grain: false,
  },
  paper: {
    ring1: JADE,
    ring2: INK,
    ring3: JADE,
    ripple: JADE,
    nucleus: JADE,
    arc: JADE,
    guide: SAND,
    grain: false,
  },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (x: number) =>
  x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const mix3 = (a: RGB, b: RGB, t: number): RGB => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const rgba = (c: RGB, alpha: number) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${Math.max(0, Math.min(1, alpha))})`;

/** 各状态的目标参数，帧间平滑过渡 */
interface FieldParams {
  ringScale: number;
  energy: number;
  coral: number;
  rot: number;
  arc: number;
  breath: number;
}

const MODE_TARGET: Record<VoiceFieldMode, FieldParams> = {
  idle: { ringScale: 1, energy: 0.3, coral: 0, rot: 0, arc: 0, breath: 0 },
  listening: { ringScale: 1.02, energy: 1, coral: 1, rot: 0, arc: 0, breath: 0 },
  thinking: { ringScale: 0.88, energy: 0.5, coral: 0, rot: 0.6, arc: 1, breath: 0 },
  speaking: { ringScale: 1, energy: 1, coral: 0, rot: 0, arc: 0, breath: 0 },
  breath: { ringScale: 1, energy: 0.25, coral: 0, rot: 0, arc: 0, breath: 1 },
};

interface Ripple {
  r: number;
  v: number;
}

/** 宣纸颗粒底纹（仅客户端生成一次） */
function makeGrainTile(): HTMLCanvasElement | null {
  try {
    const tile = document.createElement('canvas');
    tile.width = 96;
    tile.height = 96;
    const g = tile.getContext('2d');
    if (!g) return null;
    const img = g.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 205 + Math.random() * 50;
      img.data[i] = v * 0.99;
      img.data[i + 1] = v * 0.96;
      img.data[i + 2] = v * 0.89;
      img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    return tile;
  } catch {
    return null;
  }
}

/**
 * 声场 VoiceField —— 智能体的图形化存在。
 * 意象：声音从墨核安然扩散的同心声场，呼应 LogoMark 的同心弧。
 * 五态：静息 / 聆听 / 思索 / 讲述 / 呼吸引导（详见 DESIGN.md「声场五态」）。
 */
export function VoiceField({
  mode,
  analyser = null,
  paused = false,
  inhaleSeconds = 4,
  exhaleSeconds = 6,
  variant = 'stage',
  className,
}: VoiceFieldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const modeRef = useRef<VoiceFieldMode>(mode);
  const analyserRef = useRef<AnalyserNode | null>(analyser);
  const pausedRef = useRef(paused);
  const breathRef = useRef({ inhale: inhaleSeconds, exhale: exhaleSeconds });
  const variantRef = useRef<'stage' | 'paper'>(variant);
  const dirtyRef = useRef(true);

  useEffect(() => {
    modeRef.current = mode;
    dirtyRef.current = true;
  }, [mode]);
  useEffect(() => {
    analyserRef.current = analyser;
  }, [analyser]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    breathRef.current = { inhale: inhaleSeconds, exhale: exhaleSeconds };
  }, [inhaleSeconds, exhaleSeconds]);
  useEffect(() => {
    variantRef.current = variant;
    dirtyRef.current = true;
  }, [variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const grain = makeGrainTile();
    const grainPattern = grain ? ctx.createPattern(grain, 'repeat') : null;

    let cssW = 0;
    let cssH = 0;
    let radius = 0;
    let clock = 1.7; // 起始相位偏移，首帧即有有机形态
    let last = performance.now();
    let raf = 0;
    let inView = true;

    const params: FieldParams = { ...MODE_TARGET.idle };
    const ripples: Ripple[] = [];
    let lastRippleAt = 0;
    let prevLevel = 0;
    let level = 0;
    let rotAngle = 0;
    let levelBuf: Uint8Array<ArrayBuffer> | null = null;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(16, rect.width);
      cssH = Math.max(16, rect.height || rect.width);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      radius = Math.min(cssW, cssH) / 2 - 2;
      dirtyRef.current = true;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    const io = new IntersectionObserver((entries) => {
      inView = entries[0]?.isIntersecting ?? true;
    });
    io.observe(canvas);

    /** 半径随角度低频起伏的墨晕环（非正圆） */
    const strokeInkRing = (
      cx: number,
      cy: number,
      r: number,
      t: number,
      wobble: number,
      levelWobble: number,
      color: string,
      lineWidth: number,
    ) => {
      if (r <= 0.5) return;
      ctx.beginPath();
      const N = 64;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const w =
          1 +
          wobble * Math.sin(3 * a + t * 0.6 + r * 0.05) +
          wobble * 0.6 * Math.sin(7 * a - t * 1.1) +
          levelWobble * Math.sin(4 * a - t * 3.2);
        const rr = r * w;
        const x = cx + rr * Math.cos(a);
        const y = cy + rr * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.stroke();
    };

    const step = (dt: number) => {
      const target = MODE_TARGET[modeRef.current];
      const k = 1 - Math.exp(-dt * 5);
      params.ringScale = lerp(params.ringScale, target.ringScale, k);
      params.energy = lerp(params.energy, target.energy, k);
      params.coral = lerp(params.coral, target.coral, k);
      params.rot = lerp(params.rot, target.rot, k);
      params.arc = lerp(params.arc, target.arc, k);
      params.breath = lerp(params.breath, target.breath, k);
      rotAngle += dt * 1.8 * params.rot;

      // 真实音频电平（RMS），有 analyser 才驱动
      let targetLevel = 0;
      const an = analyserRef.current;
      if (an) {
        if (!levelBuf || levelBuf.length !== an.fftSize) {
          levelBuf = new Uint8Array(an.fftSize);
        }
        an.getByteTimeDomainData(levelBuf);
        let sum = 0;
        for (let i = 0; i < levelBuf.length; i++) {
          const d = (levelBuf[i] - 128) / 128;
          sum += d * d;
        }
        targetLevel = Math.min(1, Math.sqrt(sum / levelBuf.length) * 3.2);
      }
      level = lerp(level, targetLevel, targetLevel > level ? 0.45 : 0.12);

      // 涟漪：静息定期散开；聆听/讲述在声音 onset 时激起
      const m = modeRef.current;
      if (m === 'idle' && clock - lastRippleAt > 5.4) {
        lastRippleAt = clock;
        ripples.push({ r: radius * 0.2, v: 1 });
      }
      if (
        (m === 'listening' || m === 'speaking') &&
        ((level - prevLevel > 0.12 && level > 0.12) ||
          (level > 0.36 && clock - lastRippleAt > 0.45))
      ) {
        lastRippleAt = clock;
        ripples.push({ r: radius * (0.18 + level * 0.1), v: 0.9 + level });
      }
      prevLevel = level;

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].r += dt * radius * 0.3 * ripples[i].v;
        if (ripples[i].r > radius * 1.05) ripples.splice(i, 1);
      }
    };

    const drawFrame = (t: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);
      const cx = cssW / 2;
      const cy = cssH / 2;
      const R = radius;
      if (R <= 4) return;
      const mini = R < 16; // 极小尺寸（卡片眉）简化渲染
      const audio = level * params.energy; // 音频驱动的扰动量
      const calm = 1 - params.breath;
      const pal = PALETTE[variantRef.current];

      // 颗粒底纹（仅 paper 变体）
      if (grainPattern && !mini && pal.grain) {
        ctx.save();
        ctx.globalAlpha = 0.05;
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, cssW, cssH);
        ctx.restore();
      }

      // 呼吸相位（吸 4s / 呼 6s，可配置）
      const { inhale, exhale } = breathRef.current;
      const cycle = Math.max(1, inhale + exhale);
      const phase = ((t % cycle) + cycle) % cycle;
      const breathScale =
        phase < inhale
          ? lerp(0.7, 1, easeInOut(phase / inhale))
          : lerp(1, 0.7, easeInOut((phase - inhale) / exhale));

      // 涟漪（位于环之下）
      if (!mini) {
        for (const rp of ripples) {
          const alpha = 0.3 * (1 - rp.r / (R * 1.02));
          if (alpha <= 0.01) continue;
          strokeInkRing(cx, cy, rp.r, t, 0.012, 0, rgba(pal.ripple, alpha), 1.1);
        }
      }

      // 三层声场环
      const ringDefs = [
        { f: 0.36, color: pal.ring1, a: 0.5, lw: 1.5 },
        { f: 0.57, color: pal.ring2, a: 0.34, lw: 1.2 },
        { f: 0.78, color: pal.ring3, a: 0.2, lw: 1 },
      ];
      ringDefs.forEach((rd, i) => {
        if (mini && i > 1) return;
        const idleBreath = 1 + 0.026 * Math.sin((t * Math.PI * 2) / 5.2 + i * 1.1);
        const rr = R * rd.f * params.ringScale * idleBreath;
        strokeInkRing(
          cx,
          cy,
          rr,
          t,
          0.022,
          audio * 0.09,
          rgba(rd.color, rd.a * calm),
          rd.lw,
        );
      });

      // 呼吸引导：砂色参考环 + 青绿呼吸环
      if (params.breath > 0.02 && !mini) {
        ctx.beginPath();
        ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(pal.guide, 0.9 * params.breath);
        ctx.lineWidth = 1;
        ctx.stroke();
        strokeInkRing(
          cx,
          cy,
          R * 0.62 * breathScale,
          t,
          0.015,
          0,
          rgba(pal.ring1, 0.72 * params.breath),
          2,
        );
      }

      // 思索：一弧青墨绕核缓转 + 细墨点向心汇聚
      if (params.arc > 0.02) {
        const arcR = R * 0.48 * params.ringScale;
        ctx.beginPath();
        ctx.arc(cx, cy, arcR, rotAngle, rotAngle + 1.9);
        ctx.strokeStyle = rgba(pal.arc, 0.7 * params.arc);
        ctx.lineWidth = 1.8;
        ctx.lineCap = 'round';
        ctx.stroke();
        if (!mini) {
          for (let i = 0; i < 6; i++) {
            const ang = -t * 0.7 + (i * Math.PI * 2) / 6;
            const frac = (t * 0.07 + i * 0.17) % 1;
            const pr = R * (0.24 + 0.56 * frac);
            ctx.beginPath();
            ctx.arc(
              cx + pr * Math.cos(ang),
              cy + pr * Math.sin(ang),
              1.4,
              0,
              Math.PI * 2,
            );
            ctx.fillStyle = rgba(pal.ring2, 0.45 * (1 - frac) * params.arc);
            ctx.fill();
          }
        }
      }

      // 墨核：聆听=珊瑚（学生的声音/关键行动），其余=青绿
      const idlePulse = 1 + 0.07 * Math.sin((t * Math.PI * 2) / 4.6);
      const audioPush = 1 + audio * (params.coral > 0.5 ? 0.95 : 0.6);
      const thinkPull = lerp(1, 0.9, params.arc);
      const nScale =
        idlePulse * audioPush * thinkPull * lerp(1, breathScale, params.breath);
      const nR = R * 0.16 * nScale;
      const nColor = mix3(pal.nucleus, CORAL, params.coral);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, nR * 2.4);
      grad.addColorStop(0, rgba(nColor, 0.8));
      grad.addColorStop(0.45, rgba(nColor, 0.36));
      grad.addColorStop(1, rgba(nColor, 0));
      ctx.beginPath();
      ctx.arc(cx, cy, nR * 2.4, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(1.2, nR * 0.5), 0, Math.PI * 2);
      ctx.fillStyle = rgba(nColor, 0.92);
      ctx.fill();
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (document.hidden || !inView) {
        last = now;
        return;
      }
      const frozen = pausedRef.current || reduced.matches;
      const dt = frozen ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      if (dt > 0) {
        clock += dt;
        step(dt);
        dirtyRef.current = true;
      }
      if (dirtyRef.current) {
        dirtyRef.current = false;
        drawFrame(clock);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn('block h-full w-full', className)}
    />
  );
}

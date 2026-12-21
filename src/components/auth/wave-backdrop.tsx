'use client';

import { useEffect, useRef } from 'react';

/**
 * 播音主持沉浸背景（仅登录/注册页，规范见 DESIGN.md「播音主持沉浸主题」）
 *
 * 深空蓝流动渐变 + 底部频谱柱 + 流动声波线 + 漂浮音符/麦克风粒子
 * + 随声波相位微动的半透明几何形。
 *
 * - 这是氛围装饰层，不冒充真实音频数据（DESIGN.md 禁忌豁免范围）
 * - <640px 粒子与频谱密度降至约 40%、速度减半
 * - prefers-reduced-motion：渲染静态渐变 + 一道静态声波线，不跑动画循环
 * - 页面隐藏时停帧；DPR ≤ 2
 */

/** 晨光声场浅色渐变色阶（薄荷白 → 浅青），与 globals.css bcast 家族同族 */
const BCAST = {
  950: '#eef7f4',
  900: '#e3f2ee',
  700: '#d3ece6',
  500: '#bfe8df',
  300: '#8fd9cb',
  100: '#d9f8f0',
} as const;

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vr: number;
  kind: 'note' | 'mic';
  /** 少数音符染暖阳金（4.1 明快点缀） */
  warm: boolean;
  alpha: number;
  pulse: number;
};

type GeoShape = {
  x: number;
  y: number;
  r: number;
  kind: 'ring' | 'arc';
  start: number;
  sweep: number;
  alpha: number;
  pulse: number;
};

function drawNote(ctx: CanvasRenderingContext2D, s: number): void {
  // 符头
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.3, s * 0.22, -0.35, 0, Math.PI * 2);
  ctx.fill();
  // 符杆
  ctx.beginPath();
  ctx.moveTo(s * 0.26, -s * 0.04);
  ctx.lineTo(s * 0.26, -s * 1.05);
  ctx.lineWidth = s * 0.09;
  ctx.stroke();
  // 符尾
  ctx.beginPath();
  ctx.moveTo(s * 0.26, -s * 1.05);
  ctx.quadraticCurveTo(s * 0.72, -s * 0.82, s * 0.52, -s * 0.38);
  ctx.lineWidth = s * 0.1;
  ctx.stroke();
}

function drawMic(ctx: CanvasRenderingContext2D, s: number): void {
  const r = s * 0.2;
  const capTop = -s * 0.5;
  const capBottom = s * 0.02;
  // 拾音头（胶囊）
  ctx.beginPath();
  ctx.arc(0, capTop + r, r, Math.PI, 0);
  ctx.lineTo(r, capBottom);
  ctx.arc(0, capBottom, r, 0, Math.PI);
  ctx.closePath();
  ctx.stroke();
  // 支架弧
  ctx.beginPath();
  ctx.arc(0, s * 0.08, s * 0.4, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // 立杆与底座
  ctx.beginPath();
  ctx.moveTo(0, s * 0.08 + s * 0.4);
  ctx.lineTo(0, s * 0.72);
  ctx.moveTo(-s * 0.24, s * 0.72);
  ctx.lineTo(s * 0.24, s * 0.72);
  ctx.stroke();
}

export function WaveBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let density = 1;
    let speed = 1;
    let particles: Particle[] = [];
    let shapes: GeoShape[] = [];
    let barCount = 0;
    let running = true;

    const rand = (min: number, max: number): number =>
      min + Math.random() * (max - min);

    const seed = (): void => {
      const particleCount = Math.round(16 * density);
      particles = Array.from({ length: particleCount }, () => {
        const kind = Math.random() < 0.62 ? ('note' as const) : ('mic' as const);
        return {
          x: rand(0, width),
          y: rand(0, height),
          vx: rand(-0.08, 0.08) * speed,
          vy: rand(-0.16, -0.05) * speed,
          size: rand(10, 26),
          rot: rand(-0.5, 0.5),
          vr: rand(-0.002, 0.002) * speed,
          kind,
          warm: kind === 'note' && Math.random() < 0.28,
          alpha: rand(0.1, 0.3),
          pulse: rand(0.6, 1.4),
        };
      });
      shapes = [
        { x: 0.12, y: 0.2, r: 130, kind: 'ring', start: 0, sweep: Math.PI * 2, alpha: 0.1, pulse: 1 },
        { x: 0.86, y: 0.16, r: 90, kind: 'arc', start: 0.2, sweep: Math.PI * 1.1, alpha: 0.12, pulse: 1.4 },
        { x: 0.8, y: 0.82, r: 170, kind: 'ring', start: 0, sweep: Math.PI * 2, alpha: 0.08, pulse: 0.8 },
        { x: 0.2, y: 0.88, r: 100, kind: 'arc', start: Math.PI, sweep: Math.PI * 0.9, alpha: 0.1, pulse: 1.2 },
      ];
      barCount = Math.round(72 * density);
    };

    const resize = (): void => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      density = width < 640 ? 0.4 : 1;
      speed = width < 640 ? 0.6 : 1;
      seed();
    };

    /** 播音响度包络（模拟，非真实音频） */
    const energy = (t: number): number =>
      0.55 + 0.26 * Math.sin(t * 1.3) + 0.19 * Math.sin(t * 2.7 + 1.7);

    const paintGradient = (t: number): void => {
      const cx = width * (0.5 + 0.12 * Math.sin(t * 0.21));
      const cy = height * (0.42 + 0.1 * Math.cos(t * 0.17));
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, BCAST[950]);
      g.addColorStop(0.45, BCAST[900]);
      g.addColorStop(0.78, BCAST[700]);
      g.addColorStop(1, BCAST[900]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // 两团缓慢漂移的湖青 / 珊瑚暖光（晨光感）
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.55);
      glow.addColorStop(0, 'rgba(20, 184, 166, 0.13)');
      glow.addColorStop(1, 'rgba(20, 184, 166, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      const gx = width * (0.82 - 0.08 * Math.sin(t * 0.13));
      const gy = height * (0.85 + 0.06 * Math.cos(t * 0.19));
      const glow2 = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(width, height) * 0.4);
      glow2.addColorStop(0, 'rgba(242, 107, 78, 0.07)');
      glow2.addColorStop(1, 'rgba(242, 107, 78, 0)');
      ctx.fillStyle = glow2;
      ctx.fillRect(0, 0, width, height);
    };

    const paintSpectrum = (t: number, e: number): void => {
      if (barCount <= 0) return;
      const bw = width / barCount;
      const maxH = Math.min(height * 0.22, 190);
      for (let i = 0; i < barCount; i += 1) {
        const n =
          Math.abs(Math.sin(i * 0.34 + t * 2.1)) * 0.6 +
          Math.abs(Math.sin(i * 0.12 - t * 1.35)) * 0.4;
        const h = maxH * (0.18 + 0.82 * n) * e;
        const x = i * bw;
        const fade = 0.06 + 0.1 * n;
        ctx.fillStyle = `rgba(13, 148, 136, ${fade.toFixed(3)})`;
        ctx.fillRect(x + bw * 0.18, height - h, bw * 0.64, h);
        ctx.fillStyle = `rgba(20, 184, 166, ${(fade + 0.08).toFixed(3)})`;
        ctx.fillRect(x + bw * 0.18, height - h, bw * 0.64, 2);
      }
    };

    const paintWaveLine = (t: number, cy: number, amp: number, alpha: number): void => {
      ctx.beginPath();
      const step = 6;
      for (let x = 0; x <= width + step; x += step) {
        const y =
          cy +
          amp * Math.sin(x * 0.012 + t * 0.9) +
          amp * 0.45 * Math.sin(x * 0.027 - t * 1.4);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const g = ctx.createLinearGradient(0, 0, width, 0);
      g.addColorStop(0, 'rgba(13, 148, 136, 0)');
      g.addColorStop(0.5, `rgba(13, 148, 136, ${alpha})`);
      g.addColorStop(1, 'rgba(13, 148, 136, 0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    };

    const paintShapes = (e: number): void => {
      for (const s of shapes) {
        const r = s.r * (1 + 0.07 * s.pulse * (e - 0.55));
        const x = s.x * width;
        const y = s.y * height;
        ctx.beginPath();
        ctx.arc(x, y, r, s.start, s.start + s.sweep);
        ctx.strokeStyle = `rgba(13, 148, 136, ${s.alpha})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    };

    const paintParticles = (t: number, dt: number, e: number): void => {
      for (const p of particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        if (p.y < -40) {
          p.y = height + 40;
          p.x = rand(0, width);
        }
        if (p.x < -40) p.x = width + 40;
        if (p.x > width + 40) p.x = -40;
        const a = p.alpha * (0.75 + 0.25 * Math.sin(t * p.pulse + p.x));
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const scale = 1 + 0.08 * (e - 0.55);
        ctx.scale(scale, scale);
        if (p.kind === 'note') {
          const noteColor = p.warm
            ? `rgba(232, 169, 61, ${a.toFixed(3)})`
            : `rgba(20, 184, 166, ${a.toFixed(3)})`;
          ctx.fillStyle = noteColor;
          ctx.strokeStyle = noteColor;
          drawNote(ctx, p.size);
        } else {
          ctx.strokeStyle = `rgba(242, 107, 78, ${a.toFixed(3)})`;
          ctx.lineWidth = 1.6;
          drawMic(ctx, p.size);
        }
        ctx.restore();
      }
    };

    const paintFrame = (now: number, dt: number): void => {
      const t = now / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const e = energy(t);
      paintGradient(t);
      paintShapes(e);
      paintWaveLine(t, height * 0.3, 22, 0.2);
      paintWaveLine(t + 2.4, height * 0.52, 30, 0.14);
      paintSpectrum(t, e);
      paintParticles(t, dt, e);
    };

    const paintStatic = (): void => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintGradient(0);
      paintShapes(0.55);
      paintWaveLine(0, height * 0.42, 24, 0.16);
      paintSpectrum(0, 0.55);
    };

    let last = 0;
    const loop = (now: number): void => {
      if (!running) return;
      const dt = Math.min((now - last) / 16.7, 3) || 1;
      last = now;
      paintFrame(now, dt);
      raf = requestAnimationFrame(loop);
    };

    const onVisibility = (): void => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!reduced) {
        running = true;
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    resize();
    window.addEventListener('resize', resize);
    if (reduced) {
      paintStatic();
    } else {
      document.addEventListener('visibilitychange', onVisibility);
      raf = requestAnimationFrame(loop);
    }

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}

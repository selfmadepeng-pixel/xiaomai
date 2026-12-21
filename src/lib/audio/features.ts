/**
 * 浏览器端真实声学特征提取（Web Audio DSP）
 * 对应 PRD 4.8：节奏稳定性、音高轨迹、响度变化、停顿位置等「可解释训练信号」。
 * 所有数值均来自录音 PCM 的真实计算，禁止生成装饰性假数据。
 */
import type { AcousticFeatures } from '@/lib/types';

const FRAME_SIZE = 1024; // 64ms @16kHz
const HOP_SIZE = 512; // 32ms
const MIN_PAUSE_SEC = 0.28;
const MERGE_PAUSE_GAP_SEC = 0.18;
const MIN_PITCH_HZ = 70;
const MAX_PITCH_HZ = 400;

interface FrameData {
  times: number[];
  db: number[];
  rms: number[];
  pitches: (number | null)[];
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * sorted.length)));
  return sorted[idx];
}

/** 自相关基频估计（ACF + 抛物线插值），仅在有声帧上调用 */
function estimatePitch(frame: Float32Array, sampleRate: number): number | null {
  const minLag = Math.floor(sampleRate / MAX_PITCH_HZ);
  const maxLag = Math.min(Math.floor(sampleRate / MIN_PITCH_HZ), frame.length - 2);

  // 帧能量过低或接近平直（如纯嘶声）时直接判定无基频
  let energy = 0;
  for (let i = 0; i < frame.length; i++) energy += frame[i] * frame[i];
  if (energy / frame.length < 1e-5) return null;

  let bestLag = -1;
  let bestVal = 0;
  let prevVal = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    for (let i = 0; i < frame.length - lag; i++) {
      sum += frame[i] * frame[i + lag];
    }
    const norm = sum / (energy || 1);
    // 要求峰值为局部极大且归一化相关足够高，避免倍频误判
    if (norm > bestVal && norm >= prevVal) {
      bestVal = norm;
      bestLag = lag;
    }
    prevVal = norm;
  }
  if (bestLag < 0 || bestVal < 0.3) return null;

  // 抛物线插值细化
  const corrAt = (lag: number): number => {
    let sum = 0;
    for (let i = 0; i < frame.length - lag; i++) sum += frame[i] * frame[i + lag];
    return sum / (energy || 1);
  };
  const y1 = corrAt(bestLag - 1);
  const y2 = bestVal;
  const y3 = corrAt(bestLag + 1);
  const denom = y1 - 2 * y2 + y3;
  const shift = denom !== 0 ? (0.5 * (y1 - y3)) / denom : 0;
  const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, shift));
  const hz = sampleRate / refinedLag;
  if (hz < MIN_PITCH_HZ || hz > MAX_PITCH_HZ) return null;
  return hz;
}

function analyzeFrames(pcm: Float32Array, sampleRate: number): FrameData {
  const times: number[] = [];
  const db: number[] = [];
  const rms: number[] = [];
  const pitches: (number | null)[] = [];

  for (let start = 0; start + FRAME_SIZE <= pcm.length; start += HOP_SIZE) {
    const frame = pcm.subarray(start, start + FRAME_SIZE);
    let sum = 0;
    for (let i = 0; i < frame.length; i++) sum += frame[i] * frame[i];
    const r = Math.sqrt(sum / frame.length);
    rms.push(r);
    db.push(20 * Math.log10(r + 1e-8));
    times.push((start + FRAME_SIZE / 2) / sampleRate);
    pitches.push(estimatePitch(frame, sampleRate));
  }
  return { times, db, rms, pitches };
}

/** 从 PCM 提取完整声学特征（真实 DSP，同步计算，约 1 分钟音频 < 100ms） */
export function extractAcousticFeatures(
  pcm: Float32Array,
  sampleRate: number,
): AcousticFeatures {
  const durationSec = pcm.length / sampleRate;
  const { times, db, pitches } = analyzeFrames(pcm, sampleRate);
  const frameSec = HOP_SIZE / sampleRate;

  if (times.length === 0) {
    return {
      durationSec,
      voicedSec: 0,
      silenceRatio: 1,
      pauseCount: 0,
      longestPauseSec: 0,
      pauses: [],
      loudness: { meanDb: -80, stdDb: 0, dynamicDb: 0, stability: 0 },
      pitch: null,
    };
  }

  // 自适应静音门限：噪声底（10 分位）+ 8dB，最低 -55dBFS
  const sortedDb = [...db].sort((a, b) => a - b);
  const noiseFloor = percentile(sortedDb, 10);
  const silenceThreshold = Math.max(noiseFloor + 8, -55);

  const voiced = db.map((v) => v > silenceThreshold);
  const voicedCount = voiced.filter(Boolean).length;
  const voicedSec = voicedCount * frameSec;
  const silenceRatio = 1 - voicedCount / times.length;

  // 停顿检测：连续静音段，合并间隔过短的相邻停顿
  const rawPauses: { start: number; duration: number }[] = [];
  let pauseStart: number | null = null;
  for (let i = 0; i < times.length; i++) {
    if (!voiced[i] && pauseStart === null) pauseStart = times[i];
    if (voiced[i] && pauseStart !== null) {
      const dur = times[i] - pauseStart;
      if (dur >= MIN_PAUSE_SEC) rawPauses.push({ start: pauseStart, duration: dur });
      pauseStart = null;
    }
  }
  if (pauseStart !== null) {
    const dur = durationSec - pauseStart;
    if (dur >= MIN_PAUSE_SEC) rawPauses.push({ start: pauseStart, duration: dur });
  }
  const pauses: { start: number; duration: number }[] = [];
  for (const p of rawPauses) {
    const last = pauses[pauses.length - 1];
    if (last && p.start - (last.start + last.duration) <= MERGE_PAUSE_GAP_SEC) {
      last.duration = p.start + p.duration - last.start;
    } else {
      pauses.push({ ...p });
    }
  }

  // 响度统计（只统计有声段，避免静音拉低均值）
  const voicedDb = db.filter((_, i) => voiced[i]);
  const sortedVoiced = [...voicedDb].sort((a, b) => a - b);
  const meanDb = voicedDb.length
    ? voicedDb.reduce((a, b) => a + b, 0) / voicedDb.length
    : -80;
  const stdDb = voicedDb.length
    ? Math.sqrt(
        voicedDb.reduce((a, b) => a + (b - meanDb) ** 2, 0) / voicedDb.length,
      )
    : 0;
  const dynamicDb =
    sortedVoiced.length > 4
      ? percentile(sortedVoiced, 95) - percentile(sortedVoiced, 5)
      : 0;
  // 12dB 的标准差视为「明显不稳」的经验边界
  const stability = Math.max(0, Math.min(1, 1 - stdDb / 12));

  // 音高统计：只在「有声帧」上统计有效基频。
  // 注意 estimatePitch 对所有能量达标的帧（含背景噪声帧）都会估计，
  // 若不过滤 voiced，噪声帧的基频会让 validPitches 超过 voicedCount，
  // 导致 voicedFrameRatio > 1（既是统计错误，也会被服务端校验拒绝）。
  const validPitches = pitches.filter((p, i): p is number => p !== null && voiced[i]);
  const voicedFrameRatio =
    voicedCount > 0 ? Math.min(1, validPitches.length / voicedCount) : 0;
  let pitch: AcousticFeatures['pitch'] = null;
  // 有声帧中至少 15% 能稳定检出基频，才认为这段录音含可分析的语音音高
  if (validPitches.length >= 8 && voicedFrameRatio >= 0.15) {
    const sp = [...validPitches].sort((a, b) => a - b);
    const median = percentile(sp, 50);
    const mean = validPitches.reduce((a, b) => a + b, 0) / validPitches.length;
    const std = Math.sqrt(
      validPitches.reduce((a, b) => a + (b - mean) ** 2, 0) / validPitches.length,
    );
    pitch = {
      medianHz: Math.round(median * 10) / 10,
      p10Hz: Math.round(percentile(sp, 10) * 10) / 10,
      p90Hz: Math.round(percentile(sp, 90) * 10) / 10,
      cv: mean > 0 ? Math.round((std / mean) * 1000) / 1000 : 0,
      voicedFrameRatio: Math.round(voicedFrameRatio * 100) / 100,
    };
  }

  return {
    durationSec: Math.round(durationSec * 100) / 100,
    voicedSec: Math.round(voicedSec * 100) / 100,
    silenceRatio: Math.round(silenceRatio * 1000) / 1000,
    pauseCount: pauses.length,
    longestPauseSec: pauses.length
      ? Math.round(Math.max(...pauses.map((p) => p.duration)) * 100) / 100
      : 0,
    pauses: pauses.map((p) => ({
      start: Math.round(p.start * 100) / 100,
      duration: Math.round(p.duration * 100) / 100,
    })),
    loudness: {
      meanDb: Math.round(meanDb * 10) / 10,
      stdDb: Math.round(stdDb * 10) / 10,
      dynamicDb: Math.round(dynamicDb * 10) / 10,
      stability: Math.round(stability * 100) / 100,
    },
    pitch,
  };
}

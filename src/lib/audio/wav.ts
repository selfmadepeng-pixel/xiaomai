/**
 * PCM → WAV(16-bit) 编码与重采样工具
 * 录音统一降采样到 16kHz：人声音高/响度分析足够，且显著减小上传体积。
 */

export const TARGET_SAMPLE_RATE = 16000;

/** 线性插值降采样（分析用，质量足够） */
export function downsample(
  pcm: Float32Array,
  fromRate: number,
  toRate: number = TARGET_SAMPLE_RATE,
): { pcm: Float32Array; sampleRate: number } {
  if (fromRate <= toRate) return { pcm, sampleRate: fromRate };
  const ratio = fromRate / toRate;
  const outLength = Math.floor(pcm.length / ratio);
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const src = i * ratio;
    const idx = Math.floor(src);
    const frac = src - idx;
    const a = pcm[idx] ?? 0;
    const b = pcm[idx + 1] ?? a;
    out[i] = a + (b - a) * frac;
  }
  return { pcm: out, sampleRate: toRate };
}

/** Float32 PCM 编码为标准 16-bit WAV Blob */
export function encodeWav(pcm: Float32Array, sampleRate: number): Blob {
  const bytesPerSample = 2;
  const dataSize = pcm.length * bytesPerSample;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeString = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * bytesPerSample, true); // byte rate
  view.setUint16(32, bytesPerSample, true); // block align
  view.setUint16(34, 16, true); // bit depth
  writeString(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < pcm.length; i++) {
    const s = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

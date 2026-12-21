/**
 * 学生自主上传音频的浏览器端处理（2.0 自由分析）
 * 音频文件 → decodeAudioData 解码 → 单声道混合 → 降采样 16kHz → WAV 编码。
 * 与练习录音共用同一条真实 DSP 管线（features.ts），服务端不伪造数值。
 */
import { downsample, encodeWav } from './wav';

export interface ProcessedAudio {
  wavBlob: Blob;
  /** 16kHz 单声道 PCM，用于本地特征提取 */
  pcm: Float32Array;
  sampleRate: number;
  durationSec: number;
  sizeBytes: number;
}

export class AudioDecodeError extends Error {
  constructor() {
    super('无法解析这个音频文件');
    this.name = 'AudioDecodeError';
  }
}

export class AudioTooShortError extends Error {
  constructor() {
    super('音频太短了，至少 2 秒以上才能分析');
    this.name = 'AudioTooShortError';
  }
}

export class AudioTooLongError extends Error {
  constructor(public readonly maxSec: number) {
    super(`音频最长支持 ${Math.round(maxSec / 60)} 分钟`);
    this.name = 'AudioTooLongError';
  }
}

const MIN_SEC = 2;
const MAX_SEC = 240;
/** 常见可解码格式的扩展名兜底（部分浏览器 file.type 为空） */
const AUDIO_EXT = /\.(wav|mp3|m4a|aac|ogg|oga|webm|flac|amr|wma)$/i;

/** 处理上传的音频文件：格式与时长校验 → 解码 → 16kHz 单声道 WAV */
export async function processAudioFile(file: File): Promise<ProcessedAudio> {
  const looksAudio = file.type.startsWith('audio/') || AUDIO_EXT.test(file.name);
  if (!looksAudio) {
    throw new AudioDecodeError();
  }

  const arrayBuffer = await file.arrayBuffer();
  const decodeCtx = new AudioContext();
  let audioBuffer: AudioBuffer;
  try {
    audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
  } catch {
    throw new AudioDecodeError();
  } finally {
    void decodeCtx.close();
  }

  const durationSec = audioBuffer.length / audioBuffer.sampleRate;
  if (durationSec < MIN_SEC) throw new AudioTooShortError();
  if (durationSec > MAX_SEC) throw new AudioTooLongError(MAX_SEC);

  // 多声道混合为单声道
  const mono = new Float32Array(audioBuffer.length);
  const channels = audioBuffer.numberOfChannels;
  for (let c = 0; c < channels; c++) {
    const data = audioBuffer.getChannelData(c);
    for (let i = 0; i < audioBuffer.length; i++) mono[i] += data[i] / channels;
  }

  const { pcm, sampleRate } = downsample(mono, audioBuffer.sampleRate);
  const wavBlob = encodeWav(pcm, sampleRate);
  return {
    wavBlob,
    pcm,
    sampleRate,
    durationSec: Math.round((pcm.length / sampleRate) * 10) / 10,
    sizeBytes: wavBlob.size,
  };
}

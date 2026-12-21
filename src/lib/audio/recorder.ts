/**
 * 练习录音器（2.0）
 * MediaRecorder 采集 → decodeAudioData 解码 PCM → 降采样 16kHz → WAV 编码。
 * 关闭自动增益（autoGainControl），保证响度分析反映真实发声变化。
 * 组件卸载时必须调用 cancel() 释放麦克风轨道。
 */
import { downsample, encodeWav } from './wav';

export interface RecordedAudio {
  wavBlob: Blob;
  /** 16kHz 单声道 PCM，用于本地特征提取 */
  pcm: Float32Array;
  sampleRate: number;
  durationSec: number;
  sizeBytes: number;
}

export class MicPermissionError extends Error {
  constructor() {
    super('未获得麦克风权限');
    this.name = 'MicPermissionError';
  }
}

export class PracticeRecorder {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private meterCtx: AudioContext | null = null;
  private rafId = 0;

  /** 开始录音；onLevel 回调实时响度（0–1），用于录音中的电平指示 */
  async start(onLevel?: (level: number) => void): Promise<void> {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch {
      throw new MicPermissionError();
    }
    this.stream = stream;
    this.chunks = [];

    // 实时电平（仅供录音指示，不影响采集数据）
    if (onLevel) {
      this.meterCtx = new AudioContext();
      const source = this.meterCtx.createMediaStreamSource(stream);
      const analyser = this.meterCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const data = new Uint8Array(analyser.fftSize);
      const loop = () => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        onLevel(Math.min(1, Math.sqrt(sum / data.length) * 2.5));
        this.rafId = requestAnimationFrame(loop);
      };
      loop();
    }

    const recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e: BlobEvent) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.recorder = recorder;
    recorder.start(250);
  }

  /** 停止并返回 PCM 与 WAV（供特征提取与上传） */
  async stop(): Promise<RecordedAudio> {
    const blob = await this.stopCapture();
    if (blob.size === 0) throw new Error('录音为空');

    const arrayBuffer = await blob.arrayBuffer();
    const decodeCtx = new AudioContext();
    let audioBuffer: AudioBuffer;
    try {
      audioBuffer = await decodeCtx.decodeAudioData(arrayBuffer);
    } finally {
      void decodeCtx.close();
    }

    // 多声道混合为单声道
    const length = audioBuffer.length;
    const mono = new Float32Array(length);
    const channels = audioBuffer.numberOfChannels;
    for (let c = 0; c < channels; c++) {
      const data = audioBuffer.getChannelData(c);
      for (let i = 0; i < length; i++) mono[i] += data[i] / channels;
    }

    const { pcm, sampleRate } = downsample(mono, audioBuffer.sampleRate);
    const wavBlob = encodeWav(pcm, sampleRate);
    return {
      wavBlob,
      pcm,
      sampleRate,
      durationSec: pcm.length / sampleRate,
      sizeBytes: wavBlob.size,
    };
  }

  /** 放弃录音并释放资源 */
  cancel(): void {
    if (this.recorder && this.recorder.state !== 'inactive') {
      this.recorder.ondataavailable = null;
      this.recorder.stop();
    }
    this.recorder = null;
    this.cleanup();
  }

  private stopCapture(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const recorder = this.recorder;
      if (!recorder) {
        reject(new Error('录音未开始'));
        return;
      }
      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm';
        this.recorder = null;
        this.cleanup();
        resolve(new Blob(this.chunks, { type }));
      };
      recorder.onerror = () => {
        this.recorder = null;
        this.cleanup();
        reject(new Error('录音失败'));
      };
      recorder.stop();
    });
  }

  private cleanup(): void {
    cancelAnimationFrame(this.rafId);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.meterCtx?.close();
    this.meterCtx = null;
  }
}

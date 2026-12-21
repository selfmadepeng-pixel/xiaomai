'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export interface AnalysedAudio {
  audio: HTMLAudioElement;
  objectUrl: string | null;
}

/**
 * 音频分析节点生命周期管理。
 * 为 VoiceField 提供真实音频电平来源：
 * - attachStream：麦克风流（聆听态，注意不回放，避免啸叫）
 * - attachElement：音频元素（讲述态，需转接到扬声器）
 */
export function useAudioAnalyser() {
  const ctxRef = useRef<AudioContext | null>(null);
  const sourcesRef = useRef<AudioNode[]>([]);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  const ensureContext = useCallback(() => {
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      ctxRef.current = new AC();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume();
    }
    return ctxRef.current;
  }, []);

  const attachStream = useCallback(
    (stream: MediaStream) => {
      const ctx = ensureContext();
      const node = ctx.createAnalyser();
      node.fftSize = 512;
      node.smoothingTimeConstant = 0.55;
      const source = ctx.createMediaStreamSource(stream);
      source.connect(node); // 麦克风只进分析器，不接扬声器
      sourcesRef.current.push(source);
      analyserNodeRef.current = node;
      setAnalyser(node);
      return node;
    },
    [ensureContext],
  );

  const attachElement = useCallback(
    (el: HTMLAudioElement) => {
      const ctx = ensureContext();
      const node = ctx.createAnalyser();
      node.fftSize = 512;
      node.smoothingTimeConstant = 0.5;
      const source = ctx.createMediaElementSource(el);
      source.connect(node);
      node.connect(ctx.destination); // 媒体元素必须经分析器转接到扬声器
      sourcesRef.current.push(source);
      analyserNodeRef.current = node;
      setAnalyser(node);
      return node;
    },
    [ensureContext],
  );

  const detach = useCallback(() => {
    sourcesRef.current.forEach((n) => {
      try {
        n.disconnect();
      } catch {
        // 已断开则忽略
      }
    });
    sourcesRef.current = [];
    try {
      analyserNodeRef.current?.disconnect();
    } catch {
      // 已断开则忽略
    }
    analyserNodeRef.current = null;
    setAnalyser(null);
  }, []);

  useEffect(
    () => () => {
      detach();
      void ctxRef.current?.close().catch(() => {});
      ctxRef.current = null;
    },
    [detach],
  );

  return { analyser, attachStream, attachElement, detach };
}

/**
 * 准备可被分析的 TTS 音频。
 * 优先 fetch 成 blob 转同源 objectURL（跨域音频直接接
 * MediaElementSource 会被浏览器静音），失败则退回直接播放
 * （此时无 analyser，VoiceField 按设计规范退回静息节律）。
 */
export async function createAnalysedAudio(
  uri: string,
  attachElement: (el: HTMLAudioElement) => AnalyserNode,
): Promise<AnalysedAudio> {
  try {
    const res = await fetch(uri);
    if (!res.ok) throw new Error(`audio fetch ${res.status}`);
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const audio = new Audio(objectUrl);
    attachElement(audio);
    return { audio, objectUrl };
  } catch {
    return { audio: new Audio(uri), objectUrl: null };
  }
}

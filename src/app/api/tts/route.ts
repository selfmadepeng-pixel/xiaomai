import { NextRequest, NextResponse } from 'next/server';
import { Config, HeaderUtils, TTSClient } from 'coze-coding-dev-sdk';
import { z } from 'zod';

const bodySchema = z.object({
  text: z.string().min(1).max(500),
});

/**
 * POST /api/tts —— 练习示范朗读（TTS）
 * 返回短期有效的音频地址，供前端 <audio> 播放。
 */
export async function POST(request: NextRequest) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }

  const headers = HeaderUtils.extractForwardHeaders(request.headers);
  const client = new TTSClient(new Config(), headers);

  try {
    const response = await client.synthesize({
      uid: 'cdau-voice-course',
      text: parsed.data.text,
      speaker: 'zh_female_santongyongns_saturn_bigtts',
      audioFormat: 'mp3',
      sampleRate: 24000,
      speechRate: -5,
    });
    return NextResponse.json({ audioUri: response.audioUri });
  } catch {
    return NextResponse.json(
      { error: '示范音频暂时生成失败，可直接按照文字要点练习' },
      { status: 502 },
    );
  }
}

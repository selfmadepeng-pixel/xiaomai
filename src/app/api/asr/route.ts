import { NextRequest, NextResponse } from 'next/server';
import { ASRClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';

/**
 * POST /api/asr —— 语音转文字（FormData: audio 文件）
 * 语音输入先转写，再进入与文字相同的工作流（PRD FR-01）。
 */
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const audio = form?.get('audio');
  if (!audio || !(audio instanceof Blob)) {
    return NextResponse.json({ error: '请上传音频' }, { status: 400 });
  }
  if (audio.size > 10 * 1024 * 1024) {
    return NextResponse.json(
      { error: '音频过大，请控制在 10MB 以内' },
      { status: 400 },
    );
  }

  const headers = HeaderUtils.extractForwardHeaders(request.headers);
  const client = new ASRClient(new Config(), headers);

  try {
    const buffer = Buffer.from(await audio.arrayBuffer());
    const result = await client.recognize({
      uid: 'cdau-voice-course',
      base64Data: buffer.toString('base64'),
    });
    return NextResponse.json({ text: result.text ?? '' });
  } catch {
    return NextResponse.json(
      { error: '转写服务暂时不可用，请改用文字输入' },
      { status: 502 },
    );
  }
}

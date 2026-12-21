import { NextResponse } from 'next/server';
import {
  deleteReportsForRecording,
  getRecording,
  markRecordingDeleted,
} from '@/lib/store';
import { getStorage, SIGNED_URL_TTL_SEC } from '@/lib/storage';

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/recordings/[id] — 元信息 + 短期签名回放 URL（仅本人录音，MVP 单用户） */
export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const recording = getRecording(id);
  if (!recording) {
    return NextResponse.json({ error: '录音不存在或已删除' }, { status: 404 });
  }
  try {
    const playUrl = await getStorage().generatePresignedUrl({
      key: recording.objectKey,
      expireTime: SIGNED_URL_TTL_SEC,
    });
    return NextResponse.json({ recording, playUrl });
  } catch {
    return NextResponse.json({ error: '无法生成回放链接' }, { status: 500 });
  }
}

/** DELETE /api/recordings/[id] — 删除录音（对象存储 + 关联反馈报告） */
export async function DELETE(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const recording = getRecording(id);
  if (!recording) {
    return NextResponse.json({ error: '录音不存在或已删除' }, { status: 404 });
  }
  try {
    await getStorage().deleteFile({ fileKey: recording.objectKey });
  } catch {
    // 存储侧失败仍标记删除，保证入口语义
  }
  markRecordingDeleted(id);
  deleteReportsForRecording(id);
  return NextResponse.json({ ok: true });
}

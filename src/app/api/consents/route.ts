import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  CONSENT_VERSION,
  createConsent,
  getActiveConsent,
  listRecordings,
  markRecordingDeleted,
  deleteReportsForRecording,
  revokeConsent,
} from '@/lib/store';
import { getStorage } from '@/lib/storage';

/** GET /api/consents?kind=practice_recording — 查询当前授权状态 */
export async function GET() {
  const active = getActiveConsent();
  return NextResponse.json({
    consent: active
      ? { kind: active.kind, version: active.version, agreedAt: active.agreedAt }
      : null,
    version: CONSENT_VERSION,
  });
}

const postSchema = z.object({ kind: z.literal('practice_recording') });

/** POST /api/consents — 明确同意后创建授权记录 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }
  const existing = getActiveConsent();
  if (existing) {
    return NextResponse.json({
      consent: {
        kind: existing.kind,
        version: existing.version,
        agreedAt: existing.agreedAt,
      },
    });
  }
  const consent = createConsent();
  return NextResponse.json({
    consent: {
      kind: consent.kind,
      version: consent.version,
      agreedAt: consent.agreedAt,
    },
  });
}

/** DELETE /api/consents — 撤回授权，并删除全部存量录音与其反馈报告 */
export async function DELETE() {
  const revoked = revokeConsent();
  if (!revoked) {
    return NextResponse.json({ ok: true, deletedRecordings: 0 });
  }
  const storage = getStorage();
  const active = listRecordings();
  let deleted = 0;
  for (const r of active) {
    try {
      await storage.deleteFile({ fileKey: r.objectKey });
    } catch {
      // 存储删除失败仍标记删除，避免继续被访问
    }
    markRecordingDeleted(r.id);
    deleteReportsForRecording(r.id);
    deleted += 1;
  }
  return NextResponse.json({ ok: true, deletedRecordings: deleted });
}

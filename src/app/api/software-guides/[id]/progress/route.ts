import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getGuideById } from '@/lib/data/software-guides';
import { trackEvent } from '@/lib/store';

const bodySchema = z.object({
  stepId: z.string(),
  done: z.boolean(),
  resolved: z.enum(['resolved', 'unresolved']).optional(),
});

/** POST /api/software-guides/[id]/progress —— 提交步骤完成状态 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const guide = getGuideById(id);
  if (!guide) {
    return NextResponse.json({ error: '指南不存在' }, { status: 404 });
  }
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }
  if (parsed.data.resolved === 'resolved') {
    trackEvent('question', `软件问题已自助解决：${guide.title}`, 'software');
  }
  return NextResponse.json({ ok: true });
}

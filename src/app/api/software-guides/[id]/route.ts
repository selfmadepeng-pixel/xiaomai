import { NextRequest, NextResponse } from 'next/server';
import { getGuideById } from '@/lib/data/software-guides';

/** GET /api/software-guides/[id] —— 软件任务和步骤 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const guide = getGuideById(id);
  if (!guide || guide.status !== 'published') {
    return NextResponse.json({ error: '指南不存在或未发布' }, { status: 404 });
  }
  return NextResponse.json({ guide });
}

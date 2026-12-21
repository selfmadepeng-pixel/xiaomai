import { NextRequest, NextResponse } from 'next/server';
import { getScript } from '@/lib/data/scripts';

/** GET /api/scripts/[id] —— 播音范本详情（含完整正文） */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const script = getScript(id);
  if (!script || script.status !== 'published') {
    return NextResponse.json({ error: '范本不存在' }, { status: 404 });
  }
  return NextResponse.json({ script });
}

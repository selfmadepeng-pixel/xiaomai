import { NextRequest, NextResponse } from 'next/server';
import { getExerciseById } from '@/lib/data/exercises';

/** GET /api/exercises/[id] —— 练习详情 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const exercise = getExerciseById(id);
  if (!exercise || exercise.status !== 'published') {
    return NextResponse.json({ error: '练习不存在或未发布' }, { status: 404 });
  }
  return NextResponse.json({ exercise });
}

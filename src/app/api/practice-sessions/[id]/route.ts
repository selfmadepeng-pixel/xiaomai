import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getExerciseById } from '@/lib/data/exercises';
import { trackEvent, updatePracticeSession } from '@/lib/store';

const patchSchema = z.object({
  status: z.enum(['completed', 'abandoned']).optional(),
  practicedSeconds: z.number().min(0).optional(),
  selfReview: z
    .object({
      answers: z.array(z.object({ question: z.string(), rating: z.number() })),
      note: z.string().max(500).optional(),
    })
    .optional(),
  nextFocus: z.string().max(50).optional(),
});

/** PATCH /api/practice-sessions/[id] —— 自评、完成、退出 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const json = await request.json().catch(() => null);
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }

  const patch: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.status === 'completed') {
    patch.completedAt = new Date().toISOString();
  }
  const session = updatePracticeSession(id, patch);
  if (!session) {
    return NextResponse.json({ error: '练习会话不存在' }, { status: 404 });
  }
  if (parsed.data.status === 'completed') {
    const ex = getExerciseById(session.exerciseId);
    trackEvent(
      'practice_complete',
      ex?.title ?? session.exerciseId,
      undefined,
      session.userId,
    );
  }
  return NextResponse.json({ session });
}

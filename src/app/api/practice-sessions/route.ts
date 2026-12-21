import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getExerciseById } from '@/lib/data/exercises';
import { createPracticeSession, trackEvent } from '@/lib/store';
import { resolveUser } from '@/lib/auth/server-auth';

const bodySchema = z.object({
  exerciseId: z.string(),
});

/** POST /api/practice-sessions —— 创建练习会话 */
export async function POST(request: NextRequest) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }
  const exercise = getExerciseById(parsed.data.exerciseId);
  if (!exercise || exercise.status !== 'published') {
    return NextResponse.json({ error: '练习不存在或未发布' }, { status: 404 });
  }
  // 登录用户归属（可选）：教师端个人画像按 userId 聚合
  const auth = await resolveUser(request).catch(() => null);
  const session = createPracticeSession(exercise.id, auth?.user.id);
  trackEvent('practice_start', exercise.title, undefined, auth?.user.id);
  return NextResponse.json({ session });
}

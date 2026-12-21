import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {
  exerciseCategories,
  exercises,
  listPublishedExercises,
} from '@/lib/data/exercises';
import { persistContentItem, trackEvent } from '@/lib/store';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';
import type { ExerciseCategory } from '@/lib/types';

/** GET /api/exercises?category= —— 练习列表与筛选 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') as ExerciseCategory | null;
  const valid = exerciseCategories.some((c) => c.id === category);
  return NextResponse.json({
    categories: exerciseCategories,
    exercises: listPublishedExercises(valid ? category! : undefined),
  });
}

interface CreateExerciseBody {
  title?: string;
  category?: ExerciseCategory;
  objective?: string;
  durationMin?: number;
  publish?: boolean;
}

/** POST /api/exercises —— 教师创建练习（默认草稿）。仅教师角色可操作。 */
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  let body: CreateExerciseBody;
  try {
    body = (await request.json()) as CreateExerciseBody;
  } catch {
    return NextResponse.json({ error: '请求体格式不正确' }, { status: 400 });
  }
  if (!body.title?.trim() || !body.objective?.trim()) {
    return NextResponse.json(
      { error: '请填写练习标题与目标' },
      { status: 400 },
    );
  }
  const validCategory = exerciseCategories.some((c) => c.id === body.category);
  if (!validCategory) {
    return NextResponse.json({ error: '练习分类不正确' }, { status: 400 });
  }
  const exercise = {
    id: `ex-${randomUUID().slice(0, 8)}`,
    title: body.title.trim(),
    category: body.category as ExerciseCategory,
    objective: body.objective.trim(),
    durationMin: Math.min(30, Math.max(1, body.durationMin ?? 5)),
    level: '入门' as const,
    preparations: ['找一个相对安静、可以放松站立的空间'],
    steps: [
      {
        id: 'step-1',
        instruction: body.objective.trim(),
        demoText: body.objective.trim(),
        seconds: Math.min(30, Math.max(1, body.durationMin ?? 5)) * 60,
      },
    ],
    selfReviewQuestions: ['本次练习的目标动作做到了吗？'],
    nextFocusOptions: ['保持本次找到的感觉，下次再巩固一次'],
    status: (body.publish ? 'published' : 'draft') as 'published' | 'draft',
  };
  exercises.push(exercise);
  persistContentItem('exercise', exercise);
  trackEvent('practice_complete', `教师创建练习：${exercise.title}`);
  return NextResponse.json({ ok: true, exercise }, { status: 201 });
}

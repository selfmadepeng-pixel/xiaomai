import { NextRequest, NextResponse } from 'next/server';
import { getExerciseById } from '@/lib/data/exercises';
import { getScript } from '@/lib/data/scripts';
import {
  demoProfile,
  getActiveConsent,
  listAnalysisTasks,
  listFeedbackReports,
  listPracticeSessions,
  listRecordings,
  visibleToStudent,
} from '@/lib/store';
import { resolveUser } from '@/lib/auth/server-auth';

/** GET /api/me/growth —— 学习历程与个人数据（PRD FR-06 + 2.0 反馈标注历史；按登录归属过滤，未见他人数据） */
export async function GET(request: NextRequest) {
  const auth = await resolveUser(request).catch(() => null);
  const userId = auth?.user.id;
  const sessions = visibleToStudent(listPracticeSessions(), userId);

  // 学习日历：日期 → 完成次数
  const calendar: Record<string, number> = {};
  for (const s of sessions) {
    if (s.status !== 'completed' || !s.completedAt) continue;
    const day = s.completedAt.slice(0, 10);
    calendar[day] = (calendar[day] ?? 0) + 1;
  }

  const records = sessions
    .filter((s) => s.status === 'completed')
    .slice(0, 20)
    .map((s) => {
      const ex = getExerciseById(s.exerciseId);
      return {
        id: s.id,
        exerciseId: s.exerciseId,
        title: ex?.title ?? '未知练习',
        category: ex?.category ?? 'breath',
        completedAt: s.completedAt,
        practicedSeconds: s.practicedSeconds,
        nextFocus: s.nextFocus,
        selfReview: s.selfReview,
      };
    });

  // ———— 2.0：反馈标注历史（报告 + 任务状态 + 关联练习） ————
  const tasks = visibleToStudent(listAnalysisTasks(), userId);
  const recordings = visibleToStudent(listRecordings(), userId);
  const analyses = visibleToStudent(listFeedbackReports(), userId)
    .slice(0, 20)
    .map((r) => {
      const task = tasks.find((t) => t.id === r.taskId);
      const recording = task ? recordings.find((rec) => rec.id === task.recordingId) : undefined;
      const ex = recording?.exerciseId ? getExerciseById(recording.exerciseId) : undefined;
      const script = recording?.scriptId ? getScript(recording.scriptId) : undefined;
      return {
        id: r.id,
        taskId: r.taskId,
        exerciseId: ex?.id ?? recording?.exerciseId ?? '',
        exerciseTitle:
          ex?.title ?? script?.title ?? (recording?.source === 'upload' ? '自由上传音频' : '未知练习'),
        createdAt: r.createdAt,
        dimensions: r.dimensions,
        summary: r.summary,
        trainingPoints: r.trainingPoints,
        nextPractice: r.nextPractice,
        seen: r.seen,
      };
    });

  const consent = getActiveConsent();

  return NextResponse.json({
    profile: demoProfile,
    calendar,
    records,
    analyses,
    recordingConsent: consent
      ? { agreedAt: consent.agreedAt, version: consent.version }
      : null,
    recordings: recordings.map((r) => ({
      id: r.id,
      exerciseId: r.exerciseId ?? '',
      exerciseTitle:
        (r.exerciseId ? getExerciseById(r.exerciseId)?.title : undefined) ??
        (r.scriptId ? getScript(r.scriptId)?.title : undefined) ??
        (r.source === 'upload' ? '自由上传音频' : '未知练习'),
      durationSec: r.durationSec,
      createdAt: r.createdAt,
      expiresAt: r.expiresAt,
    })),
    stats: {
      totalCompleted: sessions.filter((s) => s.status === 'completed').length,
      totalSeconds: sessions
        .filter((s) => s.status === 'completed')
        .reduce((acc, s) => acc + s.practicedSeconds, 0),
      streakDays: demoProfile.streakDays,
    },
  });
}

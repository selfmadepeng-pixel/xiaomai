import { NextRequest, NextResponse } from 'next/server';
import {
  listEvents,
  listFeedbackReports,
  listHandoffTickets,
  listPracticeSessions,
} from '@/lib/store';
import { getExerciseById } from '@/lib/data/exercises';
import { exerciseCategories } from '@/lib/data/exercises';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';
import { computeDimensionRadar } from '@/lib/teacher/dimensions';

/** GET /api/teacher/insights —— 班级聚合数据（不展示私聊全文，PRD FR-06）。仅教师角色可访问。 */
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  const events = listEvents();
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;

  // 本周高频问题（聚合计数，不含对话原文）
  const questionCount = new Map<string, number>();
  const noAnswerCount = new Map<string, number>();
  for (const e of events) {
    if (new Date(e.createdAt).getTime() < weekAgo) continue;
    if (e.type === 'question') {
      questionCount.set(e.label, (questionCount.get(e.label) ?? 0) + 1);
    } else if (e.type === 'no_answer') {
      noAnswerCount.set(e.label, (noAnswerCount.get(e.label) ?? 0) + 1);
    }
  }

  const topQuestions = [...questionCount.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const unanswered = [...noAnswerCount.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  // 练习完成概览
  const sessions = listPracticeSessions();
  const practiceByExercise = new Map<string, number>();
  const practiceByCategory = new Map<string, number>();
  for (const s of sessions) {
    if (s.status !== 'completed') continue;
    practiceByExercise.set(
      s.exerciseId,
      (practiceByExercise.get(s.exerciseId) ?? 0) + 1,
    );
    const ex = getExerciseById(s.exerciseId);
    if (ex) {
      practiceByCategory.set(
        ex.category,
        (practiceByCategory.get(ex.category) ?? 0) + 1,
      );
    }
  }
  const categoryBreakdown = exerciseCategories
    .map((c) => ({
      category: c.id,
      label: c.label,
      count: practiceByCategory.get(c.id) ?? 0,
    }))
    .filter((c) => c.count > 0);

  const handoffs = listHandoffTickets();

  // 2.0 反馈标注聚合：本周各维度「建议聚焦」计数 + 五维雷达（班级聚合，不含个人明细）
  const reports = listFeedbackReports();
  const dimensionAttention = new Map<string, number>();
  let reportsThisWeek = 0;
  const weekReports: typeof reports = [];
  for (const r of reports) {
    if (new Date(r.createdAt).getTime() < weekAgo) continue;
    reportsThisWeek += 1;
    weekReports.push(r);
    for (const d of r.dimensions) {
      if (d.status === 'attention') {
        dimensionAttention.set(d.label, (dimensionAttention.get(d.label) ?? 0) + 1);
      }
    }
  }
  const dimensionFocus = [...dimensionAttention.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
  const dimensionRadar = computeDimensionRadar(weekReports);

  return NextResponse.json({
    topQuestions,
    unanswered,
    categoryBreakdown,
    practiceCompletion: {
      totalSessions: sessions.length,
      completed: sessions.filter((s) => s.status === 'completed').length,
      byExercise: Object.fromEntries(practiceByExercise),
    },
    handoffs: handoffs.map((h) => ({
      id: h.id,
      type: h.type,
      summary: h.summary,
      status: h.status,
      createdAt: h.createdAt,
    })),
    feedbackInsights: {
      totalReports: reports.length,
      reportsThisWeek,
      dimensionFocus,
      dimensionRadar,
    },
    weeklyActive: {
      questions: events.filter(
        (e) => e.type === 'question' && new Date(e.createdAt).getTime() > weekAgo,
      ).length,
      practiceStarts: events.filter(
        (e) =>
          e.type === 'practice_start' &&
          new Date(e.createdAt).getTime() > weekAgo,
      ).length,
      practiceCompletes: events.filter(
        (e) =>
          e.type === 'practice_complete' &&
          new Date(e.createdAt).getTime() > weekAgo,
      ).length,
    },
  });
}

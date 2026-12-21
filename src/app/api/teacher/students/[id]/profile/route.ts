import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';
import {
  listEvents,
  listFeedbackReports,
  listPracticeSessions,
  listRecordings,
} from '@/lib/store';
import { computeDimensionRadar } from '@/lib/teacher/dimensions';

/**
 * GET /api/teacher/students/[id]/profile —— 学生个人学情画像（教师下钻）。
 * 仅教师角色。聚合该学生的提问、练习、录音与反馈标注五维雷达；
 * 隐私边界：不含对话原文、自评内容、转写文本与录音回放地址。
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  const { id } = await params;

  // 校验目标是学生账号
  const service = getSupabaseClient();
  const { data: profile, error } = await service
    .from('user_profiles')
    .select('user_id, display_name, role')
    .eq('user_id', id)
    .maybeSingle();
  if (error) {
    return NextResponse.json(
      { error: `查询学生档案失败：${error.message}` },
      { status: 500 },
    );
  }
  if (!profile || profile.role !== 'student') {
    return NextResponse.json({ error: '学生不存在' }, { status: 404 });
  }

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const inWeek = (iso: string) => new Date(iso).getTime() > weekAgo;

  const myEvents = listEvents().filter((e) => e.userId === id);
  const mySessions = listPracticeSessions().filter((s) => s.userId === id);
  const myRecordings = listRecordings().filter((r) => r.userId === id);
  const myReports = listFeedbackReports().filter((r) => r.userId === id);

  return NextResponse.json({
    student: {
      userId: id,
      displayName: (profile.display_name as string | null) ?? '同学',
    },
    stats: {
      questionsTotal: myEvents.filter((e) => e.type === 'question').length,
      questionsWeek: myEvents.filter(
        (e) => e.type === 'question' && inWeek(e.createdAt),
      ).length,
      practiceCompleted: mySessions.filter((s) => s.status === 'completed')
        .length,
      practiceTotal: mySessions.length,
      recordings: myRecordings.length,
      reports: myReports.length,
    },
    // 五维雷达：该学生全部反馈报告的聚合（无报告时各轴 goodRate 为 null）
    dimensionRadar: computeDimensionRadar(myReports),
    recentReports: myReports.slice(0, 5).map((r) => ({
      id: r.id,
      exerciseTitle: r.exerciseTitle,
      createdAt: r.createdAt,
      attentionCount: r.dimensions.filter((d) => d.status === 'attention')
        .length,
      dimensionCount: r.dimensions.length,
    })),
  });
}

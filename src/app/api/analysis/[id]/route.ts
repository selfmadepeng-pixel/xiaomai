import { NextResponse } from 'next/server';
import {
  getAnalysisTask,
  getFeedbackReportByTask,
  markReportSeen,
} from '@/lib/store';

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/analysis/[id] — 轮询任务状态；完成时携带反馈报告 */
export async function GET(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const task = getAnalysisTask(id);
  if (!task) {
    return NextResponse.json({ error: '分析任务不存在' }, { status: 404 });
  }
  const report = task.status === 'done' ? getFeedbackReportByTask(id) : undefined;
  return NextResponse.json({ task, report: report ?? null });
}

/** POST /api/analysis/[id] — 标记反馈已读（taskId 定位报告） */
export async function POST(_request: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const report = getFeedbackReportByTask(id);
  if (!report) {
    return NextResponse.json({ error: '反馈报告不存在' }, { status: 404 });
  }
  markReportSeen(report.id);
  return NextResponse.json({ ok: true });
}

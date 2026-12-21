import { NextRequest, NextResponse } from 'next/server';
import { HeaderUtils } from 'coze-coding-dev-sdk';
import { z } from 'zod';
import {
  countUnseenReports,
  createAnalysisTask,
  getRecording,
  listFeedbackReports,
  visibleToStudent,
} from '@/lib/store';
import { resolveUser } from '@/lib/auth/server-auth';
import { getExerciseById } from '@/lib/data/exercises';
import { getScript } from '@/lib/data/scripts';
import { runAnalysisPipeline } from '@/lib/agent/analyzer';

const featuresSchema = z.object({
  durationSec: z.number().min(0.5),
  voicedSec: z.number().min(0),
  silenceRatio: z.number().min(0).max(1),
  pauseCount: z.number().int().min(0),
  longestPauseSec: z.number().min(0),
  pauses: z.array(z.object({ start: z.number(), duration: z.number() })).max(200),
  loudness: z.object({
    meanDb: z.number(),
    stdDb: z.number().min(0),
    dynamicDb: z.number().min(0),
    stability: z.number().min(0).max(1),
  }),
  pitch: z
    .object({
      medianHz: z.number(),
      p10Hz: z.number(),
      p90Hz: z.number(),
      cv: z.number().min(0),
      voicedFrameRatio: z.number().min(0).max(1),
    })
    .nullable(),
});

const postSchema = z.object({
  recordingId: z.string().min(1),
  /** 技能练习录音必带；范本/自由上传省略（以录音自身的 source/exerciseId/scriptId 为准） */
  exerciseId: z.string().min(1).optional(),
  /** 播音范本录音必带（与 exerciseId 二选一） */
  scriptId: z.string().min(1).optional(),
  /** 学生提供的朗读原文（自由上传可选，用于吐字比对） */
  referenceText: z.string().max(1000).optional(),
  sessionId: z.string().optional(),
  features: featuresSchema,
});

/**
 * POST /api/analysis — 创建异步分析任务（PRD 4.8：异步队列，前端可离开页面）
 * 202 Accepted：立即返回 taskId，后台流水线推进（读取录音→转写→标注）。
 * 支持两类来源：练习录音（绑定练习 + 标准练习文本）/ 自由上传音频（可附朗读原文）。
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    // 附带字段级错误明细，便于定位是哪一个测量值不合法（不含业务数据）
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.')}: ${i.message}`)
      .slice(0, 5);
    return NextResponse.json({ error: '参数不正确', details }, { status: 400 });
  }
  const { recordingId, sessionId, features } = parsed.data;

  const recording = getRecording(recordingId);
  if (!recording) {
    return NextResponse.json({ error: '录音不存在或已删除' }, { status: 404 });
  }
  // 练习/范本归属以录音记录为准，请求体可显式指定（需一致且存在）
  const exerciseId = parsed.data.exerciseId ?? recording.exerciseId;
  const scriptId = parsed.data.scriptId ?? recording.scriptId;
  if (exerciseId && !getExerciseById(exerciseId)) {
    return NextResponse.json({ error: '练习不存在' }, { status: 404 });
  }
  if (scriptId && !getScript(scriptId)) {
    return NextResponse.json({ error: '播音范本不存在' }, { status: 404 });
  }
  if (recording.source === 'practice' && !exerciseId && !scriptId) {
    return NextResponse.json({ error: '练习录音缺少关联练习或范本' }, { status: 400 });
  }
  // 参考文本：优先请求体，回落到上传时随录音保存的原文
  const referenceText = parsed.data.referenceText?.trim() || recording.referenceText;

  const task = createAnalysisTask({
    recordingId,
    exerciseId,
    scriptId,
    sessionId,
    userId: recording.userId,
  });
  const headers = HeaderUtils.extractForwardHeaders(request.headers);

  // 异步执行，不阻塞响应；失败在流水线内部记录到 task
  void runAnalysisPipeline({ task, recording, features, referenceText, headers }).catch(() => {
    // 流水线内部已兜底，这里防止未捕获异常
  });

  return NextResponse.json({ taskId: task.id, status: task.status }, { status: 202 });
}

/** GET /api/analysis — 我的反馈报告列表 + 未读数（按登录归属过滤，未见他人报告） */
export async function GET(request: NextRequest) {
  const auth = await resolveUser(request).catch(() => null);
  const userId = auth?.user.id;
  return NextResponse.json({
    reports: visibleToStudent(listFeedbackReports(), userId),
    unseenCount: countUnseenReports(userId),
  });
}

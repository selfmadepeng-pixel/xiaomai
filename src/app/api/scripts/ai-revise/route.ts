import { NextRequest } from 'next/server';
import { Config, HeaderUtils, LLMClient } from 'coze-coding-dev-sdk';
import { z } from 'zod';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';
import { SCRIPT_REVISE_PROMPT } from '@/lib/agent/prompts';

const bodySchema = z.object({
  raw: z
    .string()
    .trim()
    .min(20, '原始稿件太短（至少 20 字），请粘贴完整内容')
    .max(3000, '原始稿件过长（最多 3000 字），请分段处理'),
});

/** 与主回答同款的生成模型 */
const MODEL_REVISE = 'doubao-seed-2-0-pro-260215';

type ReviseEvent =
  | { type: 'delta'; content: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

/**
 * POST /api/scripts/ai-revise
 * 范本库「AI 稿件处理」：把微信推文等非标准稿件流式改写为规范化播音稿件。
 * 仅教师角色可用。SSE 事件：delta（增量文本）/ done / error。
 * 输出契约（前端按此解析）：第 1 行标题 → 空行 → 正文 → 单独一行 ---TIPS--- → 每行一条播读提示。
 */
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({
        error: parsed.error.issues[0]?.message ?? '请求格式不正确',
      }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { raw } = parsed.data;
  const headers = HeaderUtils.extractForwardHeaders(request.headers);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ReviseEvent) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
        );
      };
      try {
        const client = new LLMClient(new Config(), headers);
        const llmStream = client.stream(
          [
            { role: 'system', content: SCRIPT_REVISE_PROMPT },
            { role: 'user', content: `原始稿件：\n${raw}` },
          ],
          { model: MODEL_REVISE, temperature: 0.4 },
        );
        let produced = false;
        for await (const chunk of llmStream) {
          if (chunk.content) {
            produced = true;
            send({ type: 'delta', content: chunk.content.toString() });
          }
        }
        if (!produced) {
          send({
            type: 'error',
            message: 'AI 这次没有产出内容，请换个稿件或稍后再试。',
          });
          return;
        }
        send({ type: 'done' });
      } catch {
        send({
          type: 'error',
          message: 'AI 修订暂时不可用，请稍后再试，或先手动整理稿件。',
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'Transfer-Encoding': 'chunked',
      'X-Accel-Buffering': 'no',
    },
  });
}

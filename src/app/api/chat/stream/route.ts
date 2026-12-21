import { NextRequest } from 'next/server';
import { HeaderUtils } from 'coze-coding-dev-sdk';
import { z } from 'zod';
import { orchestrate } from '@/lib/agent/orchestrator';
import {
  appendMessage,
  createConversation,
  getConversation,
} from '@/lib/store';
import { resolveUser } from '@/lib/auth/server-auth';
import type { StreamEvent } from '@/lib/types';

const bodySchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1).max(2000),
  sceneHint: z
    .enum(['concept', 'software', 'practice', 'companion'])
    .nullish(),
});

/**
 * POST /api/chat/stream
 * 流式对话接口：SSE 协议，事件序列见 StreamEvent（PRD 4.3 统一契约）
 */
export async function POST(request: NextRequest) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return new Response(
      JSON.stringify({ error: '请求格式不正确，请检查 message 字段' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } },
    );
  }

  const { message, sceneHint } = parsed.data;
  let { conversationId } = parsed.data;

  // 无会话则创建（PRD FR-01：同一页面完成提问、追问与场景切换）
  if (!conversationId || !getConversation(conversationId)) {
    conversationId = createConversation(sceneHint ?? 'concept', message).id;
  }
  const convId = conversationId;

  // 持久化用户消息
  const userMsg = appendMessage(convId, { role: 'user', content: message });
  const assistantMessageId = crypto.randomUUID();
  void userMsg;

  const headers = HeaderUtils.extractForwardHeaders(request.headers);
  // 登录用户归属（可选）：教师端个人画像按 userId 聚合，未登录不记录
  const auth = await resolveUser(request).catch(() => null);

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(event)}\n\n`),
        );
      };
      try {
        const gen = orchestrate({
          conversationId: convId,
          messageId: assistantMessageId,
          query: message,
          sceneHint,
          headers,
          userId: auth?.user.id,
        });
        for await (const event of gen) {
          send(event);
        }
      } catch {
        send({
          type: 'error',
          message: '服务暂时不可用，请稍后重试，或先查看课程资料。',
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

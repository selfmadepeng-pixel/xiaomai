import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createHandoffTicket, trackEvent } from '@/lib/store';

const bodySchema = z.object({
  type: z.enum(['software', 'content', 'other']),
  summary: z.string().min(2).max(300),
  context: z.record(z.string(), z.string()).optional(),
});

/** POST /api/handoffs —— 创建转人工事项 */
export async function POST(request: NextRequest) {
  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: '参数不正确' }, { status: 400 });
  }
  const ticket = createHandoffTicket({
    type: parsed.data.type,
    summary: parsed.data.summary,
    context: parsed.data.context ?? {},
  });
  trackEvent('handoff', parsed.data.summary.slice(0, 30));
  return NextResponse.json({ ticket });
}

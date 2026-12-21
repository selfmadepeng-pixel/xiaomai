import { NextRequest, NextResponse } from 'next/server';
import { getConversation, getMessages } from '@/lib/store';

/** GET /api/conversations/[id]/messages —— 会话历史消息 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!getConversation(id)) {
    return NextResponse.json({ error: '会话不存在' }, { status: 404 });
  }
  return NextResponse.json({ messages: getMessages(id) });
}

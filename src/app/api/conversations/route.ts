import { NextResponse } from 'next/server';
import { listConversations } from '@/lib/store';

/** GET /api/conversations —— 会话列表 */
export async function GET() {
  return NextResponse.json({ conversations: listConversations() });
}

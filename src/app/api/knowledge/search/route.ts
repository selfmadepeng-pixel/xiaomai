import { NextRequest, NextResponse } from 'next/server';
import { searchKnowledge } from '@/lib/agent/retrieval';

/** GET /api/knowledge/search?q= —— 资料搜索与引用预览 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim();
  if (!q) {
    return NextResponse.json({ hits: [] });
  }
  const hits = searchKnowledge(q, 'concept', 8).map((h) => ({
    sourceId: h.chunk.id,
    title: h.chunk.docTitle,
    anchor: h.chunk.anchor,
    heading: h.chunk.title,
    snippet: h.chunk.content.slice(0, 120) + '…',
    category: h.chunk.category,
    version: h.chunk.version,
  }));
  return NextResponse.json({ hits });
}

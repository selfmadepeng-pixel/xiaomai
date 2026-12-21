import { NextRequest, NextResponse } from 'next/server';
import {
  knowledgeChunks,
  listKnowledgeDocuments,
} from '@/lib/data/knowledge';

/** GET /api/knowledge —— 课程资料文档列表（含片段） */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const includeChunks = searchParams.get('include') === 'chunks';

  const documents = listKnowledgeDocuments().filter(
    (d) => !type || d.type === type,
  );

  const chunks = includeChunks
    ? knowledgeChunks.filter(
        (c) =>
          c.status === 'published' && (!type || c.category === type),
      )
    : [];

  return NextResponse.json({ documents, chunks });
}

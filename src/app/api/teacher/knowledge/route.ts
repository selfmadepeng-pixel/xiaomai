import { NextRequest, NextResponse } from 'next/server';
import {
  knowledgeChunks,
  listKnowledgeDocuments,
} from '@/lib/data/knowledge';
import { exercises } from '@/lib/data/exercises';
import { broadcastScripts } from '@/lib/data/scripts';
import { softwareGuides } from '@/lib/data/software-guides';
import { persistContentStatus } from '@/lib/store';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';

/** GET /api/teacher/knowledge —— 教师端内容与知识库管理视图。仅教师角色可访问。 */
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  return NextResponse.json({
    documents: listKnowledgeDocuments(),
    chunks: knowledgeChunks.map((c) => ({
      id: c.id,
      documentId: c.documentId,
      docTitle: c.docTitle,
      anchor: c.anchor,
      title: c.title,
      content: c.content,
      category: c.category,
      version: c.version,
      status: c.status,
    })),
    exercises: exercises.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      durationMin: e.durationMin,
      level: e.level,
      status: e.status,
    })),
    scripts: broadcastScripts.map((s) => ({
      id: s.id,
      title: s.title,
      category: s.category,
      level: s.level,
      estSeconds: s.estSeconds,
      tips: s.tips,
      content: s.content,
      status: s.status,
    })),
    guides: softwareGuides.map((g) => ({
      id: g.id,
      title: g.title,
      software: g.software,
      stepCount: g.steps.length,
      status: g.status,
    })),
  });
}

interface PublishBody {
  kind?: 'chunk' | 'exercise' | 'script';
  id?: string;
  action?: 'publish' | 'archive';
}

/** PATCH /api/teacher/knowledge —— 草稿发布 / 归档（PRD 4.7：草稿—审核—上线—归档）。仅教师角色可操作。 */
export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  let body: PublishBody;
  try {
    body = (await request.json()) as PublishBody;
  } catch {
    return NextResponse.json({ error: '请求体格式不正确' }, { status: 400 });
  }
  const nextStatus = body.action === 'archive' ? 'archived' : 'published';

  if (body.kind === 'chunk') {
    const chunk = knowledgeChunks.find((c) => c.id === body.id);
    if (!chunk) {
      return NextResponse.json({ error: '未找到知识条目' }, { status: 404 });
    }
    chunk.status = nextStatus;
    persistContentStatus('chunk', chunk.id, nextStatus);
    return NextResponse.json({ ok: true, id: chunk.id, status: chunk.status });
  }
  if (body.kind === 'exercise') {
    const exercise = exercises.find((e) => e.id === body.id);
    if (!exercise) {
      return NextResponse.json({ error: '未找到练习' }, { status: 404 });
    }
    exercise.status = nextStatus;
    persistContentStatus('exercise', exercise.id, nextStatus);
    return NextResponse.json({
      ok: true,
      id: exercise.id,
      status: exercise.status,
    });
  }
  if (body.kind === 'script') {
    const script = broadcastScripts.find((s) => s.id === body.id);
    if (!script) {
      return NextResponse.json({ error: '未找到范本' }, { status: 404 });
    }
    script.status = nextStatus;
    persistContentStatus('script', script.id, nextStatus);
    return NextResponse.json({ ok: true, id: script.id, status: script.status });
  }
  return NextResponse.json({ error: '不支持的内容类型' }, { status: 400 });
}

import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import {
  broadcastScripts,
  est,
  listPublishedScripts,
  scriptCategories,
} from '@/lib/data/scripts';
import { persistContentItem, trackEvent } from '@/lib/store';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';
import type { ScriptCategory } from '@/lib/types';

/** GET /api/scripts?category= —— 播音范本列表与筛选（仅已上线；正文较长，列表只回预览字段） */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') as ScriptCategory | null;
  const valid = scriptCategories.some((c) => c.id === category);
  const list = listPublishedScripts(valid ? category! : undefined);
  return NextResponse.json({
    categories: scriptCategories,
    scripts: list.map((s) => ({
      id: s.id,
      category: s.category,
      title: s.title,
      tips: s.tips,
      estSeconds: s.estSeconds,
      level: s.level,
      /** 开头两句预览（范本卡用） */
      preview: s.content.split(/(?<=[。！？])/).slice(0, 2).join(''),
    })),
  });
}

interface CreateScriptBody {
  title?: string;
  category?: ScriptCategory;
  level?: '入门' | '进阶';
  content?: string;
  tips?: string[];
  publish?: boolean;
}

/** POST /api/scripts —— 教师创建播音范本（默认草稿）。仅教师角色可操作。 */
export async function POST(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  let body: CreateScriptBody;
  try {
    body = (await request.json()) as CreateScriptBody;
  } catch {
    return NextResponse.json({ error: '请求体格式不正确' }, { status: 400 });
  }
  if (!body.title?.trim() || !body.content?.trim()) {
    return NextResponse.json(
      { error: '请填写范本标题与正文' },
      { status: 400 },
    );
  }
  const validCategory = scriptCategories.some((c) => c.id === body.category);
  if (!validCategory) {
    return NextResponse.json({ error: '范本体裁不正确' }, { status: 400 });
  }
  const content = body.content.trim();
  if (content.length < 20 || content.length > 2000) {
    return NextResponse.json(
      { error: '正文长度需在 20–2000 字之间' },
      { status: 400 },
    );
  }
  const tips = (body.tips ?? [])
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 5);
  const script = {
    id: `script-${randomUUID().slice(0, 8)}`,
    title: body.title.trim(),
    category: body.category as ScriptCategory,
    level: body.level === '进阶' ? ('进阶' as const) : ('入门' as const),
    content,
    tips: tips.length > 0 ? tips : ['先通读全文，标出重音与停顿，再开口朗读'],
    estSeconds: est(content),
    status: (body.publish ? 'published' : 'draft') as 'published' | 'draft',
  };
  broadcastScripts.push(script);
  persistContentItem('script', script);
  trackEvent('practice_complete', `教师创建范本：${script.title}`);
  return NextResponse.json({ ok: true, script }, { status: 201 });
}

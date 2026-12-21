import type { KnowledgeChunk } from '@/lib/types';
import { knowledgeChunks } from '@/lib/data/knowledge';

/**
 * 课程知识库检索（MVP：关键词加权评分）
 * 设计约束（PRD 4.7）：
 * - 课程理论 / 软件指南 / FAQ 分库管理，按 intent 限定检索范围
 * - 检索不足时返回空，由编排层决定「资料不足」话术，不允许编造
 * - 每个片段带标题、章节锚点与版本，引用可回溯
 */

export interface RetrievalHit {
  chunk: KnowledgeChunk;
  score: number;
}

/** 简单中文分词：提取 2-4 字 n-gram 与英文词 */
function tokenize(text: string): string[] {
  const tokens: string[] = [];
  const lower = text.toLowerCase();
  // 英文与数字词
  const enWords = lower.match(/[a-z0-9]{2,}/g);
  if (enWords) tokens.push(...enWords);
  // 中文 n-gram（2/3/4 字滑窗），用于子串命中
  const chars = lower.replace(/[^一-鿿]/g, '');
  for (let n = 2; n <= 4; n++) {
    for (let i = 0; i + n <= chars.length; i++) {
      tokens.push(chars.slice(i, i + n));
    }
  }
  return tokens;
}

function scoreChunk(chunk: KnowledgeChunk, query: string): number {
  const q = query.toLowerCase();
  let score = 0;

  // 关键词精确命中（权重最高）
  for (const kw of chunk.keywords) {
    if (q.includes(kw.toLowerCase())) score += 10;
  }
  // 标题命中
  const tokens = tokenize(q);
  for (const t of tokens) {
    if (t.length < 2) continue;
    if (chunk.title.toLowerCase().includes(t)) score += 4;
    else if (chunk.content.toLowerCase().includes(t)) score += 1.5;
  }
  // 标题整体被查询包含（如「共鸣」→「什么是共鸣」）
  if (q.includes(chunk.title.replace(/是什么|由什么决定|的关系|的调节/g, ''))) {
    score += 3;
  }
  return score;
}

const intentScope: Record<string, KnowledgeChunk['category'][]> = {
  concept: ['theory', 'faq'],
  software: ['software', 'faq'],
  practice: ['theory', 'faq'],
  companion: ['faq'],
};

export function searchKnowledge(
  query: string,
  intent: string,
  limit = 4,
): RetrievalHit[] {
  const scope = intentScope[intent] ?? ['theory', 'software', 'faq'];
  const hits: RetrievalHit[] = [];
  for (const chunk of knowledgeChunks) {
    if (chunk.status !== 'published') continue;
    if (!scope.includes(chunk.category)) continue;
    const score = scoreChunk(chunk, query);
    if (score >= 3) hits.push({ chunk, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** 把检索结果格式化为注入模型的上下文 */
export function formatRetrievalContext(hits: RetrievalHit[]): string {
  if (hits.length === 0) return '';
  const parts = hits.map(
    (h, i) =>
      `【资料 ${i + 1}】${h.chunk.docTitle} · ${h.chunk.anchor} · ${h.chunk.title}\n${h.chunk.content}`,
  );
  return `以下是本次回答必须依据的课程检索资料（不得超出其范围做专业结论）：\n\n${parts.join('\n\n')}`;
}

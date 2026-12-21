import { Config, LLMClient, SearchClient } from 'coze-coding-dev-sdk';
import type {
  Citation,
  Intent,
  SafetyInfo,
  SceneHint,
  StreamEvent,
  SuggestedAction,
} from '@/lib/types';
import {
  AGENT_SYSTEM_PROMPT,
  INTENT_CLASSIFIER_PROMPT,
  TITLE_PROMPT,
} from '@/lib/agent/prompts';
import {
  formatRetrievalContext,
  searchKnowledge,
  type RetrievalHit,
} from '@/lib/agent/retrieval';
import { exercises, getExerciseById } from '@/lib/data/exercises';
import { getGuideById } from '@/lib/data/software-guides';
import { appendMessage, getMessages, trackEvent } from '@/lib/store';

/**
 * 智能体编排器（PRD 4.2）：
 * 预处理 → 意图分类 → 场景执行（检索）→ 流式回答生成 → 后处理（来源/动作/安全/埋点）
 */

const MODEL_CLASSIFY = 'doubao-seed-2-0-mini-260215';
const MODEL_ANSWER = 'doubao-seed-2-0-pro-260215';

interface ClassifyResult {
  intent: Intent;
  confidence: number;
  normalized_query: string;
  clarifying_question: string;
}

const VALID_INTENTS: Intent[] = [
  'concept',
  'software',
  'practice',
  'companion',
  'clarify',
];

/** 危机与医疗安全关键词（PRD 4.9 安全分流） */
const CRISIS_PATTERNS = [
  '自杀', '自残', '自伤', '不想活', '轻生', '结束生命', '伤害自己', '想死',
];
const MEDICAL_PATTERNS = [
  '嘶哑两周', '声带小结', '声带息肉', '喉咙痛得', '嗓子出血', '失声',
];

function safetyPrecheck(query: string): SafetyInfo {
  if (CRISIS_PATTERNS.some((p) => query.includes(p))) {
    return {
      level: 'handoff',
      notice:
        '你提到的情况超出了课程助教能够帮助的范围。请立即联系身边可信的人，或拨打全国心理援助热线 12356；在学校也可以联系辅导员与心理健康教育中心。你不是一个人。',
    };
  }
  if (MEDICAL_PATTERNS.some((p) => query.includes(p))) {
    return {
      level: 'caution',
      notice:
        '嗓音的持续不适可能涉及健康因素。请停止勉强发声，尽快咨询校医或专业医生；课程练习不能替代医学诊断。',
    };
  }
  return { level: 'normal', notice: null };
}

function parseClassifyResult(raw: string): ClassifyResult {
  const fallback: ClassifyResult = {
    intent: 'clarify',
    confidence: 0.4,
    normalized_query: '',
    clarifying_question: '你想先了解发声原理，还是排查普测软件？',
  };
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return fallback;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<ClassifyResult>;
    const intent = VALID_INTENTS.includes(parsed.intent as Intent)
      ? (parsed.intent as Intent)
      : 'clarify';
    return {
      intent,
      confidence:
        typeof parsed.confidence === 'number'
          ? Math.min(1, Math.max(0, parsed.confidence))
          : 0.5,
      normalized_query: parsed.normalized_query ?? '',
      clarifying_question: parsed.clarifying_question ?? '',
    };
  } catch {
    return fallback;
  }
}

/** 从检索命中派生引用（引用来自检索而非模型，保证可回溯、不杜撰） */
function deriveCitations(hits: RetrievalHit[]): Citation[] {
  return hits.slice(0, 3).map((h) => ({
    sourceId: h.chunk.id,
    title: h.chunk.docTitle,
    anchor: h.chunk.anchor,
    snippet: h.chunk.content.slice(0, 60) + '…',
    kind: 'knowledge' as const,
  }));
}

/** 联网检索结果（用于补充课程知识库未覆盖的问题） */
export interface WebSource {
  title: string;
  url: string;
  siteName: string;
  snippet: string;
}

/** 联网搜索：仅在课程知识库未命中时触发，失败静默降级为空 */
async function searchWeb(
  query: string,
  headers?: Record<string, string>,
): Promise<WebSource[]> {
  try {
    const config = new Config();
    const client = new SearchClient(config, headers);
    const resp = await client.webSearch(query, 4, false);
    return (resp.web_items ?? [])
      .filter((it) => it.title && it.url)
      .slice(0, 4)
      .map((it) => ({
        title: it.title,
        url: it.url ?? '',
        siteName: it.site_name ?? '',
        snippet: (it.snippet ?? '').slice(0, 200),
      }));
  } catch {
    return [];
  }
}

/** 联网检索结果 → 可点击引用的 web 来源 */
function deriveWebCitations(sources: WebSource[]): Citation[] {
  return sources.map((s, i) => ({
    sourceId: `web-${i}`,
    title: s.title,
    anchor: s.siteName || '网络来源',
    snippet: s.snippet.slice(0, 60) + '…',
    kind: 'web' as const,
    url: s.url,
  }));
}

/** 按意图与检索结果派生「下一步动作」（PRD 产品原则 2：先帮学生行动） */
function deriveActions(
  intent: Intent,
  query: string,
  hits: RetrievalHit[],
): SuggestedAction[] {
  const actions: SuggestedAction[] = [];

  if (intent === 'concept' || intent === 'practice') {
    // 优先推荐检索结果关联的练习
    const relatedIds = new Set<string>();
    for (const h of hits) {
      h.chunk.relatedExerciseIds?.forEach((id) => relatedIds.add(id));
    }
    let exercise = [...relatedIds].map(getExerciseById).find(Boolean);
    if (!exercise && intent === 'practice') {
      // 按关键词兜底匹配练习
      exercise = exercises.find(
        (e) =>
          e.status === 'published' &&
          (query.includes(e.title.slice(0, 2)) ||
            e.objective.split('').some(() => false)),
      );
    }
    if (!exercise && intent === 'practice') {
      exercise = getExerciseById('breath-stable-5');
    }
    if (exercise) {
      actions.push({
        type: 'start_practice',
        label: `开始 ${exercise.durationMin} 分钟「${exercise.title}」`,
        target: `/practice/${exercise.id}`,
      });
    }
    if (intent === 'concept') {
      actions.push({
        type: 'ask_followup',
        label: '追问这个概念',
        payload: { prompt: '能再展开讲讲刚才这个知识点吗？' },
      });
    }
  }

  if (intent === 'software') {
    const guideIds = new Set<string>();
    for (const h of hits) {
      h.chunk.relatedGuideIds?.forEach((id) => guideIds.add(id));
    }
    const guideId = [...guideIds][0] ?? 'guide-record-fail';
    const guide = getGuideById(guideId);
    if (guide) {
      actions.push({
        type: 'open_guide',
        label: `打开分步指导「${guide.title}」`,
        target: `/library?guide=${guide.id}`,
      });
    }
    actions.push({
      type: 'handoff',
      label: '仍未解决，提交给老师',
      payload: { type: 'software' },
    });
  }

  if (intent === 'companion') {
    actions.push({
      type: 'start_practice',
      label: '做一次 5 分钟气息放松',
      target: '/practice/breath-stable-5',
    });
  }

  return actions.slice(0, 3);
}

export interface OrchestrateInput {
  conversationId: string;
  messageId: string;
  query: string;
  sceneHint?: SceneHint | null;
  headers?: Record<string, string>;
  /** 归属学生（登录时由路由注入，用于教师端个人画像聚合） */
  userId?: string;
}

/**
 * 编排主流程：产出 SSE 事件序列
 */
export async function* orchestrate(
  input: OrchestrateInput,
): AsyncGenerator<StreamEvent> {
  const { conversationId, messageId, query, sceneHint, headers, userId } = input;
  const config = new Config();
  const client = new LLMClient(config, headers);

  // —— 1. 预处理：安全预检（PRD 4.9） ——
  const safety = safetyPrecheck(query);
  if (safety.level !== 'normal') {
    yield { type: 'safety', safety };
  }

  // —— 2. 意图分类（用户手动场景覆盖模型分流） ——
  let classify: ClassifyResult;
  if (sceneHint) {
    classify = {
      intent: sceneHint,
      confidence: 1,
      normalized_query: query,
      clarifying_question: '',
    };
  } else {
    try {
      const raw = await client.invoke(
        [
          { role: 'system', content: INTENT_CLASSIFIER_PROMPT },
          { role: 'user', content: query },
        ],
        { model: MODEL_CLASSIFY, temperature: 0.1 },
      );
      classify = parseClassifyResult(raw.content);
    } catch {
      classify = parseClassifyResult('');
    }
  }

  const intent = classify.intent;
  const effectiveQuery = classify.normalized_query || query;

  yield {
    type: 'meta',
    conversationId,
    messageId,
    intent,
    confidence: classify.confidence,
  };
  trackEvent('question', effectiveQuery.slice(0, 30), intent, userId);

  // —— clarify：只问一个最短澄清问题 ——
  if (intent === 'clarify' && classify.clarifying_question) {
    const question = classify.clarifying_question;
    yield { type: 'delta', content: question };
    appendMessage(conversationId, {
      role: 'assistant',
      content: question,
      intent,
      confidence: classify.confidence,
      safety,
    });
    yield { type: 'done', title: '需要你补充一点信息' };
    return;
  }

  // —— 3. 场景执行：检索（companion / clarify 不检索） ——
  const hits: RetrievalHit[] =
    intent === 'concept' || intent === 'software' || intent === 'practice'
      ? searchKnowledge(`${query} ${effectiveQuery}`, intent)
      : [];

  if (
    (intent === 'concept' || intent === 'software') &&
    hits.length === 0
  ) {
    trackEvent('no_answer', effectiveQuery.slice(0, 30), intent, userId);
  }

  // —— 3.5 课程知识库未覆盖或仅弱命中（无关键词精确命中）时，联网检索公开资料补充 ——
  const weakRetrieval = hits.length === 0 || hits[0].score < 10;
  const webSources: WebSource[] =
    (intent === 'concept' || intent === 'software' || intent === 'practice') &&
    weakRetrieval
      ? await searchWeb(effectiveQuery, headers)
      : [];

  // —— 4. 回答生成（流式） ——
  const retrievalContext = formatRetrievalContext(hits);
  const webContext =
    webSources.length > 0
      ? `以下是联网检索到的公开资料${hits.length > 0 ? '（课程资料仅部分相关，网络资料作为补充）' : '（本课程知识库暂未覆盖此问题）'}。请基于这些资料与课程资料回答，第一句结论之后先说明「${hits.length > 0 ? '以下同时参考公开网络资料' : '课程资料暂未收录这一点，以下参考公开网络资料'}」，再展开；不要把网络资料说成课程要求：\n\n${webSources
          .map(
            (w, i) =>
              `【网络资料 ${i + 1}】${w.title}（${w.siteName || '网络来源'}）\n${w.snippet}`,
          )
          .join('\n\n')}`
      : '';
  const history = getMessages(conversationId)
    .slice(-6)
    .map((m) => ({
      role: m.role as 'user' | 'assistant',
      content: m.content,
    }));

  const userContent = [
    `当前意图分类：${intent}`,
    retrievalContext,
    webContext,
    safety.level === 'handoff'
      ? '安全提示：用户输入涉及危机风险，请先温和回应感受，并明确引导至学校正式支持渠道，不要假装能专业处置。'
      : safety.level === 'caution'
        ? '安全提示：用户描述可能涉及嗓音健康问题，请提醒停止勉强发声并咨询校医/专业医生，不做医学判断。'
        : '',
    hits.length === 0 &&
    webSources.length === 0 &&
    (intent === 'concept' || intent === 'software' || intent === 'practice')
      ? '注意：本次课程资料与网络检索均未覆盖此问题。若这是播音发声、普通话语音或普测相关的通用问题，请基于该领域可靠、通用的专业知识简要回答，并在开头说明「以下为播音发声领域的通用知识，非本课程资料」；若与课程无关，温和引导学生回到课程话题。不要编造课程资料出处。'
      : '',
    `学生的问题：${query}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  let fullAnswer = '';
  try {
    const stream = client.stream(
      [
        { role: 'system', content: AGENT_SYSTEM_PROMPT },
        ...history,
        { role: 'user', content: userContent },
      ],
      { model: MODEL_ANSWER, temperature: 0.7 },
    );
    for await (const chunk of stream) {
      if (chunk.content) {
        const text = chunk.content.toString();
        fullAnswer += text;
        yield { type: 'delta', content: text };
      }
    }
  } catch (err) {
    yield {
      type: 'error',
      message:
        '助教暂时开小差了。你可以先去「课程资料」查看相关内容，或稍后再试。',
    };
    return;
  }

  // —— 5. 后处理：引用 / 动作 / 持久化 / 标题 ——
  const citations = [...deriveCitations(hits), ...deriveWebCitations(webSources)];
  if (citations.length > 0) {
    yield { type: 'citations', citations };
  }

  const actions = deriveActions(intent, effectiveQuery, hits);
  if (actions.length > 0) {
    yield { type: 'actions', actions };
  }

  appendMessage(conversationId, {
    role: 'assistant',
    content: fullAnswer,
    intent,
    confidence: classify.confidence,
    citations,
    actions,
    safety,
  });

  // 标题：用轻量模型从回答提炼一句话结论
  let title = effectiveQuery.slice(0, 22) || '本次回答';
  try {
    const titleResp = await client.invoke(
      [
        { role: 'system', content: TITLE_PROMPT },
        { role: 'user', content: fullAnswer.slice(0, 600) },
      ],
      { model: MODEL_CLASSIFY, temperature: 0.3 },
    );
    const t = titleResp.content.trim().replace(/[。\n"']/g, '').slice(0, 22);
    if (t) title = t;
  } catch {
    // 标题失败不影响主流程
  }

  yield { type: 'done', title };
}

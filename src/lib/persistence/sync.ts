/**
 * 业务数据持久化读写（Supabase SDK / PostgREST，service_role 访问）。
 *
 * 架构：write-through 缓存——内存 Map 为运行时唯一读路径（同步签名不变），
 * 每次写入同步落库（调用方经 store.ts 的 persist 队列串行执行，防并发乱序）。
 * 启动时 loadAll 全量分页加载回内存；种子数据经 insertSeedBatch 一次性入库。
 *
 * 注意（platform 约束）：
 * - SDK 默认 limit 1000 行静默截断——全量加载必须 range 分页；
 * - 每次调用检查 { error } 并 throw；
 * - 字段一律 snake_case 列名；row<->domain 映射在本文件显式完成。
 */
import { getSupabaseClient } from '@/storage/database/supabase-client';
import type {
  AnalysisTask,
  ChatMessage,
  Conversation,
  FeedbackReport,
  HandoffTicket,
  PracticeSession,
  Recording,
  RecordingConsent,
  TrackEvent,
} from '@/lib/types';

/** 从 DB 加载的全量业务数据（domain 形态） */
export interface PersistedData {
  conversations: Conversation[];
  messages: ChatMessage[];
  practiceSessions: PracticeSession[];
  trackEvents: TrackEvent[];
  handoffTickets: HandoffTicket[];
  consents: RecordingConsent[];
  recordings: Recording[];
  analysisTasks: AnalysisTask[];
  feedbackReports: FeedbackReport[];
  /** 教师自建内容（exercise/script 全量 JSON） */
  contentItems: { kind: string; item: Record<string, unknown> }[];
  /** 内置内容发布状态覆盖 */
  contentStatuses: { kind: string; itemId: string; status: string }[];
  /** seed_meta 中 seeded 标记的值（无则 null） */
  seededFlag: string | null;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v));

/**
 * 时间统一为 UTC ISO（Z 后缀）：PostgREST 返回带本地时区偏移的 ISO（如 +08:00），
 * 而运行时新数据是 toISOString()（Z 格式）。内存混存时列表用字典序排序会错位
 * （同一时刻两种表示相差 8 小时），hydrate 时统一转 Z。
 */
const ts = (v: unknown): string => new Date(v as string).toISOString();
const tsOpt = (v: unknown): string | undefined => (v == null ? undefined : ts(v));

// ———— row -> domain ————

const toConversation = (r: Row): Conversation => ({
  id: r.id,
  title: r.title,
  scene: r.scene,
  createdAt: ts(r.created_at),
  updatedAt: ts(r.updated_at),
});

const toMessage = (r: Row): ChatMessage => ({
  id: r.id,
  conversationId: r.conversation_id,
  role: r.role,
  content: r.content,
  intent: r.intent ?? undefined,
  confidence: r.confidence == null ? undefined : num(r.confidence),
  citations: r.citations ?? undefined,
  actions: r.actions ?? undefined,
  safety: r.safety ?? undefined,
  createdAt: ts(r.created_at),
});

const toPracticeSession = (r: Row): PracticeSession => ({
  id: r.id,
  exerciseId: r.exercise_id,
  userId: r.user_id ?? undefined,
  status: r.status,
  startedAt: ts(r.started_at),
  completedAt: tsOpt(r.completed_at),
  practicedSeconds: num(r.practiced_seconds),
  selfReview: r.self_review ?? undefined,
  nextFocus: r.next_focus ?? undefined,
});

const toTrackEvent = (r: Row): TrackEvent => ({
  id: r.id,
  type: r.type,
  label: r.label,
  intent: r.intent ?? undefined,
  userId: r.user_id ?? undefined,
  createdAt: ts(r.created_at),
});

const toHandoff = (r: Row): HandoffTicket => ({
  id: r.id,
  type: r.type,
  summary: r.summary,
  context: r.context ?? {},
  status: r.status,
  createdAt: ts(r.created_at),
});

const toConsent = (r: Row): RecordingConsent => ({
  id: r.id,
  kind: r.kind,
  version: r.version,
  agreedAt: ts(r.agreed_at),
  revokedAt: tsOpt(r.revoked_at),
});

const toRecording = (r: Row): Recording => ({
  id: r.id,
  userId: r.user_id ?? undefined,
  objectKey: r.object_key,
  source: r.source,
  exerciseId: r.exercise_id ?? undefined,
  scriptId: r.script_id ?? undefined,
  referenceText: r.reference_text ?? undefined,
  sessionId: r.session_id ?? undefined,
  durationSec: num(r.duration_sec),
  sizeBytes: num(r.size_bytes),
  mime: r.mime,
  status: r.status,
  expiresAt: ts(r.expires_at),
  createdAt: ts(r.created_at),
});

const toAnalysisTask = (r: Row): AnalysisTask => ({
  id: r.id,
  recordingId: r.recording_id,
  userId: r.user_id ?? undefined,
  exerciseId: r.exercise_id ?? undefined,
  scriptId: r.script_id ?? undefined,
  sessionId: r.session_id ?? undefined,
  status: r.status,
  stage: r.stage,
  finishedAt: tsOpt(r.finished_at),
  error: r.error ?? undefined,
  createdAt: ts(r.created_at),
});

const toFeedbackReport = (r: Row): FeedbackReport => ({
  id: r.id,
  taskId: r.task_id,
  recordingId: r.recording_id,
  userId: r.user_id ?? undefined,
  exerciseId: r.exercise_id ?? undefined,
  scriptId: r.script_id ?? undefined,
  exerciseTitle: r.exercise_title,
  dimensions: r.dimensions,
  summary: r.summary,
  trainingPoints: r.training_points,
  nextPractice: r.next_practice,
  transcript: r.transcript ?? undefined,
  disclaimer: r.disclaimer,
  seen: r.seen,
  createdAt: ts(r.created_at),
});

// ———— domain -> row ————

const conversationRow = (c: Conversation): Row => ({
  id: c.id,
  title: c.title,
  scene: c.scene,
  created_at: c.createdAt,
  updated_at: c.updatedAt,
});

const messageRow = (m: ChatMessage): Row => ({
  id: m.id,
  conversation_id: m.conversationId,
  role: m.role,
  content: m.content,
  intent: m.intent ?? null,
  confidence: m.confidence ?? null,
  citations: m.citations ?? null,
  actions: m.actions ?? null,
  safety: m.safety ?? null,
  created_at: m.createdAt,
});

const practiceSessionRow = (s: PracticeSession): Row => ({
  id: s.id,
  exercise_id: s.exerciseId,
  user_id: s.userId ?? null,
  status: s.status,
  started_at: s.startedAt,
  completed_at: s.completedAt ?? null,
  practiced_seconds: s.practicedSeconds,
  self_review: s.selfReview ?? null,
  next_focus: s.nextFocus ?? null,
});

const trackEventRow = (e: TrackEvent): Row => ({
  id: e.id,
  type: e.type,
  label: e.label,
  intent: e.intent ?? null,
  user_id: e.userId ?? null,
  created_at: e.createdAt,
});

const handoffRow = (t: HandoffTicket): Row => ({
  id: t.id,
  type: t.type,
  summary: t.summary,
  context: t.context,
  status: t.status,
  created_at: t.createdAt,
});

const consentRow = (c: RecordingConsent): Row => ({
  id: c.id,
  kind: c.kind,
  version: c.version,
  agreed_at: c.agreedAt,
  revoked_at: c.revokedAt ?? null,
});

const recordingRow = (r: Recording): Row => ({
  id: r.id,
  user_id: r.userId ?? null,
  object_key: r.objectKey,
  source: r.source,
  exercise_id: r.exerciseId ?? null,
  script_id: r.scriptId ?? null,
  reference_text: r.referenceText ?? null,
  session_id: r.sessionId ?? null,
  duration_sec: r.durationSec,
  size_bytes: r.sizeBytes,
  mime: r.mime,
  status: r.status,
  expires_at: r.expiresAt,
  created_at: r.createdAt,
});

const analysisTaskRow = (t: AnalysisTask): Row => ({
  id: t.id,
  recording_id: t.recordingId,
  user_id: t.userId ?? null,
  exercise_id: t.exerciseId ?? null,
  script_id: t.scriptId ?? null,
  session_id: t.sessionId ?? null,
  status: t.status,
  stage: t.stage,
  finished_at: t.finishedAt ?? null,
  error: t.error ?? null,
  created_at: t.createdAt,
});

const feedbackReportRow = (r: FeedbackReport): Row => ({
  id: r.id,
  task_id: r.taskId,
  recording_id: r.recordingId,
  user_id: r.userId ?? null,
  exercise_id: r.exerciseId ?? null,
  script_id: r.scriptId ?? null,
  exercise_title: r.exerciseTitle,
  dimensions: r.dimensions,
  summary: r.summary,
  training_points: r.trainingPoints,
  next_practice: r.nextPractice,
  transcript: r.transcript ?? null,
  disclaimer: r.disclaimer,
  seen: r.seen,
  created_at: r.createdAt,
});

// ———— 全量加载（分页，规避 1000 行静默截断） ————

async function fetchAll(table: string, orderCol = 'id'): Promise<Row[]> {
  const client = getSupabaseClient();
  const all: Row[] = [];
  const pageSize = 1000;
  let page = 0;
  for (;;) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .order(orderCol)
      .range(page * pageSize, (page + 1) * pageSize - 1);
    if (error) throw new Error(`加载 ${table} 失败: ${error.message}`);
    if (!data?.length) break;
    all.push(...(data as Row[]));
    if (data.length < pageSize) break;
    page += 1;
  }
  return all;
}

/** 启动时全量加载业务数据 */
export async function loadAll(): Promise<PersistedData> {
  const [
    conversations,
    messages,
    practiceSessions,
    trackEvents,
    handoffTickets,
    consents,
    recordings,
    analysisTasks,
    feedbackReports,
    contentItems,
    contentStatuses,
    seedMeta,
  ] = await Promise.all([
    fetchAll('conversations'),
    fetchAll('messages'),
    fetchAll('practice_sessions'),
    fetchAll('track_events'),
    fetchAll('handoff_tickets'),
    fetchAll('recording_consents'),
    fetchAll('recordings'),
    fetchAll('analysis_tasks'),
    fetchAll('feedback_reports'),
    fetchAll('content_items'),
    fetchAll('content_status', 'kind'),
    fetchAll('seed_meta', 'key'),
  ]);

  return {
    conversations: conversations.map(toConversation),
    messages: messages.map(toMessage),
    practiceSessions: practiceSessions.map(toPracticeSession),
    trackEvents: trackEvents.map(toTrackEvent),
    handoffTickets: handoffTickets.map(toHandoff),
    consents: consents.map(toConsent),
    recordings: recordings.map(toRecording),
    analysisTasks: analysisTasks.map(toAnalysisTask),
    feedbackReports: feedbackReports.map(toFeedbackReport),
    contentItems: contentItems.map((r) => ({ kind: r.kind, item: r.item })),
    contentStatuses: contentStatuses.map((r) => ({
      kind: r.kind,
      itemId: r.item_id,
      status: r.status,
    })),
    seededFlag:
      (seedMeta.find((r) => r.key === 'seeded')?.value as string | undefined) ?? null,
  };
}

// ———— 单行写入（运行时 write-through；由 store.ts 的 persist 队列调用） ————

export const dbInsertConversation = async (c: Conversation): Promise<void> => {
  const { error } = await getSupabaseClient().from('conversations').insert(conversationRow(c));
  if (error) throw new Error(`写入会话失败: ${error.message}`);
};

export const dbUpdateConversation = async (
  id: string,
  patch: { updated_at: string },
): Promise<void> => {
  const { error } = await getSupabaseClient().from('conversations').update(patch).eq('id', id);
  if (error) throw new Error(`更新会话失败: ${error.message}`);
};

export const dbInsertMessage = async (m: ChatMessage): Promise<void> => {
  const { error } = await getSupabaseClient().from('messages').insert(messageRow(m));
  if (error) throw new Error(`写入消息失败: ${error.message}`);
};

export const dbUpsertPracticeSession = async (s: PracticeSession): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('practice_sessions')
    .upsert(practiceSessionRow(s), { onConflict: 'id' });
  if (error) throw new Error(`写入练习会话失败: ${error.message}`);
};

export const dbInsertTrackEvent = async (e: TrackEvent): Promise<void> => {
  const { error } = await getSupabaseClient().from('track_events').insert(trackEventRow(e));
  if (error) throw new Error(`写入事件失败: ${error.message}`);
};

export const dbInsertHandoff = async (t: HandoffTicket): Promise<void> => {
  const { error } = await getSupabaseClient().from('handoff_tickets').insert(handoffRow(t));
  if (error) throw new Error(`写入工单失败: ${error.message}`);
};

export const dbInsertConsent = async (c: RecordingConsent): Promise<void> => {
  const { error } = await getSupabaseClient().from('recording_consents').insert(consentRow(c));
  if (error) throw new Error(`写入授权失败: ${error.message}`);
};

export const dbUpsertConsent = async (c: RecordingConsent): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('recording_consents')
    .upsert(consentRow(c), { onConflict: 'id' });
  if (error) throw new Error(`更新授权失败: ${error.message}`);
};

export const dbInsertRecording = async (r: Recording): Promise<void> => {
  const { error } = await getSupabaseClient().from('recordings').insert(recordingRow(r));
  if (error) throw new Error(`写入录音失败: ${error.message}`);
};

export const dbUpdateRecordingStatus = async (id: string, status: string): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('recordings')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(`更新录音状态失败: ${error.message}`);
};

export const dbUpsertAnalysisTask = async (t: AnalysisTask): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('analysis_tasks')
    .upsert(analysisTaskRow(t), { onConflict: 'id' });
  if (error) throw new Error(`写入分析任务失败: ${error.message}`);
};

export const dbInsertFeedbackReport = async (r: FeedbackReport): Promise<void> => {
  const { error } = await getSupabaseClient().from('feedback_reports').insert(feedbackReportRow(r));
  if (error) throw new Error(`写入反馈报告失败: ${error.message}`);
};

export const dbUpdateReportSeen = async (id: string, seen: boolean): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('feedback_reports')
    .update({ seen })
    .eq('id', id);
  if (error) throw new Error(`更新报告已读失败: ${error.message}`);
};

export const dbDeleteReportsForRecording = async (recordingId: string): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('feedback_reports')
    .delete()
    .eq('recording_id', recordingId);
  if (error) throw new Error(`删除录音报告失败: ${error.message}`);
};

export const dbInsertContentItem = async (
  kind: string,
  item: Record<string, unknown>,
): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('content_items')
    .insert({ kind, item, created_at: new Date().toISOString() });
  if (error) throw new Error(`写入自建内容失败: ${error.message}`);
};

export const dbUpsertContentStatus = async (
  kind: string,
  itemId: string,
  status: string,
): Promise<void> => {
  const { error } = await getSupabaseClient()
    .from('content_status')
    .upsert(
      { kind, item_id: itemId, status, updated_at: new Date().toISOString() },
      { onConflict: 'kind,item_id' },
    );
  if (error) throw new Error(`写入内容状态失败: ${error.message}`);
};

// ———— 种子批量入库（首启动一次性） ————

async function batchInsert(table: string, rows: Row[], chunkSize = 200): Promise<void> {
  const client = getSupabaseClient();
  for (let i = 0; i < rows.length; i += chunkSize) {
    const { error } = await client.from(table).insert(rows.slice(i, i + chunkSize));
    if (error) throw new Error(`种子入库 ${table} 失败: ${error.message}`);
  }
}

/** 把内存中的种子数据批量写入 DB，并打上 seeded 标记 */
export async function insertSeedBatch(data: {
  conversations: Conversation[];
  messages: ChatMessage[];
  practiceSessions: PracticeSession[];
  trackEvents: TrackEvent[];
  handoffTickets: HandoffTicket[];
  recordings: Recording[];
  analysisTasks: AnalysisTask[];
  feedbackReports: FeedbackReport[];
}): Promise<void> {
  await batchInsert('conversations', data.conversations.map(conversationRow));
  await batchInsert('messages', data.messages.map(messageRow));
  await batchInsert('practice_sessions', data.practiceSessions.map(practiceSessionRow));
  await batchInsert('track_events', data.trackEvents.map(trackEventRow));
  await batchInsert('handoff_tickets', data.handoffTickets.map(handoffRow));
  await batchInsert('recordings', data.recordings.map(recordingRow));
  await batchInsert('analysis_tasks', data.analysisTasks.map(analysisTaskRow));
  await batchInsert('feedback_reports', data.feedbackReports.map(feedbackReportRow));
  const { error } = await getSupabaseClient()
    .from('seed_meta')
    .upsert(
      { key: 'seeded', value: new Date().toISOString(), updated_at: new Date().toISOString() },
      { onConflict: 'key' },
    );
  if (error) throw new Error(`写入种子标记失败: ${error.message}`);
}

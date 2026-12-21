/**
 * 幂等 DDL：应用启动时确保业务持久化表存在。
 *
 * 为什么不用 coze-coding-ai db upgrade：当前模板缺少 drizzle.config.ts，
 * upgrade 会静默推送空配置（报告成功但不建表）；且 prod 环境无法手工执行 DDL。
 * 因此统一走 pg 直连（PGDATABASE_URL，dev/prod 各自注入）做 CREATE TABLE IF NOT EXISTS。
 * 表结构定义与 src/storage/database/shared/schema.ts 保持一致（schema.ts 供平台工具链使用）。
 *
 * 访问模式：全部表仅服务端 service_role 访问（RLS 场景 A）——启用 RLS、无 policy，
 * anon key 完全阻断，service_role 天然绕过。
 */
import { Client } from 'pg';

const TABLES: string[] = [
  `CREATE TABLE IF NOT EXISTS conversations (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    title varchar(120) NOT NULL,
    scene varchar(20) NOT NULL,
    created_at timestamptz NOT NULL,
    updated_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id varchar(36) NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    role varchar(12) NOT NULL,
    content text NOT NULL,
    intent varchar(20),
    confidence numeric,
    citations jsonb,
    actions jsonb,
    safety jsonb,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS practice_sessions (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    exercise_id varchar(64) NOT NULL,
    user_id uuid,
    status varchar(16) NOT NULL,
    started_at timestamptz NOT NULL,
    completed_at timestamptz,
    practiced_seconds integer NOT NULL DEFAULT 0,
    self_review jsonb,
    next_focus varchar(120)
  )`,
  `CREATE TABLE IF NOT EXISTS track_events (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    type varchar(24) NOT NULL,
    label varchar(200) NOT NULL,
    intent varchar(20),
    user_id uuid,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS handoff_tickets (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    type varchar(16) NOT NULL,
    summary varchar(300) NOT NULL,
    context jsonb NOT NULL DEFAULT '{}',
    status varchar(16) NOT NULL DEFAULT 'pending',
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS recording_consents (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    kind varchar(32) NOT NULL,
    version varchar(40) NOT NULL,
    agreed_at timestamptz NOT NULL,
    revoked_at timestamptz
  )`,
  `CREATE TABLE IF NOT EXISTS recordings (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid,
    object_key varchar(300) NOT NULL,
    source varchar(12) NOT NULL,
    exercise_id varchar(64),
    script_id varchar(64),
    reference_text text,
    session_id varchar(36),
    duration_sec numeric NOT NULL,
    size_bytes integer NOT NULL,
    mime varchar(40) NOT NULL,
    status varchar(12) NOT NULL DEFAULT 'active',
    expires_at timestamptz NOT NULL,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS analysis_tasks (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    recording_id varchar(36) NOT NULL REFERENCES recordings(id) ON DELETE CASCADE,
    user_id uuid,
    exercise_id varchar(64),
    script_id varchar(64),
    session_id varchar(36),
    status varchar(12) NOT NULL DEFAULT 'queued',
    stage varchar(60) NOT NULL DEFAULT '排队中',
    finished_at timestamptz,
    error text,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS feedback_reports (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    task_id varchar(36) NOT NULL,
    recording_id varchar(36) NOT NULL,
    user_id uuid,
    exercise_id varchar(64),
    script_id varchar(64),
    exercise_title varchar(120) NOT NULL,
    dimensions jsonb NOT NULL,
    summary text NOT NULL,
    training_points jsonb NOT NULL,
    next_practice jsonb NOT NULL,
    transcript text,
    disclaimer text NOT NULL,
    seen boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS content_items (
    id varchar(36) PRIMARY KEY DEFAULT gen_random_uuid(),
    kind varchar(16) NOT NULL,
    item jsonb NOT NULL,
    created_at timestamptz NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS content_status (
    kind varchar(16) NOT NULL,
    item_id varchar(64) NOT NULL,
    status varchar(16) NOT NULL,
    updated_at timestamptz NOT NULL,
    PRIMARY KEY (kind, item_id)
  )`,
  `CREATE TABLE IF NOT EXISTS seed_meta (
    key varchar(40) PRIMARY KEY,
    value varchar(200),
    updated_at timestamptz NOT NULL
  )`,
];

const INDEXES: string[] = [
  'CREATE INDEX IF NOT EXISTS conversations_updated_at_idx ON conversations (updated_at)',
  'CREATE INDEX IF NOT EXISTS messages_conversation_id_idx ON messages (conversation_id)',
  'CREATE INDEX IF NOT EXISTS messages_created_at_idx ON messages (created_at)',
  'CREATE INDEX IF NOT EXISTS practice_sessions_user_id_idx ON practice_sessions (user_id)',
  'CREATE INDEX IF NOT EXISTS practice_sessions_started_at_idx ON practice_sessions (started_at)',
  'CREATE INDEX IF NOT EXISTS track_events_user_id_idx ON track_events (user_id)',
  'CREATE INDEX IF NOT EXISTS track_events_type_idx ON track_events (type)',
  'CREATE INDEX IF NOT EXISTS track_events_created_at_idx ON track_events (created_at)',
  'CREATE INDEX IF NOT EXISTS handoff_tickets_status_idx ON handoff_tickets (status)',
  'CREATE INDEX IF NOT EXISTS handoff_tickets_created_at_idx ON handoff_tickets (created_at)',
  'CREATE INDEX IF NOT EXISTS recording_consents_kind_idx ON recording_consents (kind)',
  'CREATE INDEX IF NOT EXISTS recordings_user_id_idx ON recordings (user_id)',
  'CREATE INDEX IF NOT EXISTS recordings_status_idx ON recordings (status)',
  'CREATE INDEX IF NOT EXISTS recordings_created_at_idx ON recordings (created_at)',
  'CREATE INDEX IF NOT EXISTS analysis_tasks_recording_id_idx ON analysis_tasks (recording_id)',
  'CREATE INDEX IF NOT EXISTS analysis_tasks_user_id_idx ON analysis_tasks (user_id)',
  'CREATE INDEX IF NOT EXISTS analysis_tasks_created_at_idx ON analysis_tasks (created_at)',
  'CREATE INDEX IF NOT EXISTS feedback_reports_user_id_idx ON feedback_reports (user_id)',
  'CREATE INDEX IF NOT EXISTS feedback_reports_task_id_idx ON feedback_reports (task_id)',
  'CREATE INDEX IF NOT EXISTS feedback_reports_recording_id_idx ON feedback_reports (recording_id)',
  'CREATE INDEX IF NOT EXISTS feedback_reports_created_at_idx ON feedback_reports (created_at)',
  'CREATE INDEX IF NOT EXISTS content_items_kind_idx ON content_items (kind)',
];

const RLS_TABLES = [
  'conversations', 'messages', 'practice_sessions', 'track_events', 'handoff_tickets',
  'recording_consents', 'recordings', 'analysis_tasks', 'feedback_reports',
  'content_items', 'content_status', 'seed_meta',
];

/** 确保全部业务表存在（幂等）；连接串来自平台注入的 PGDATABASE_URL */
export async function ensureTables(): Promise<void> {
  const url = process.env.PGDATABASE_URL;
  if (!url) throw new Error('PGDATABASE_URL 未配置，无法初始化业务表');
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    for (const ddl of TABLES) await client.query(ddl);
    for (const idx of INDEXES) await client.query(idx);
    for (const t of RLS_TABLES) {
      await client.query(`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY`);
    }
  } finally {
    await client.end();
  }
}

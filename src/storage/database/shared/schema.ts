import { pgTable, serial, timestamp, index, uniqueIndex, pgPolicy, varchar, uuid, text, numeric, integer, jsonb, boolean, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

export const userProfiles = pgTable("user_profiles", {
	id: varchar({ length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	userId: uuid("user_id").default(sql`auth.uid()`).notNull(),
	role: varchar({ length: 20 }).default('student').notNull(),
	displayName: varchar("display_name", { length: 64 }),
	createdAt: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }),
}, (table) => [
	index("user_profiles_role_idx").using("btree", table.role.asc().nullsLast().op("text_ops")),
	uniqueIndex("user_profiles_user_id_uidx").using("btree", table.userId.asc().nullsLast().op("uuid_ops")),
	pgPolicy("user_profiles_用户更新自己的数据", { as: "permissive", for: "update", to: ["public"], using: sql`(( SELECT auth.uid() AS uid) = user_id)`, withCheck: sql`(( SELECT auth.uid() AS uid) = user_id)`  }),
	pgPolicy("user_profiles_用户插入自己的数据", { as: "permissive", for: "insert", to: ["public"] }),
	pgPolicy("user_profiles_用户读取自己的数据", { as: "permissive", for: "select", to: ["public"] }),
]);

// ———————————— 业务持久化表（4.8 长期化存储） ————————————
// 访问模式：全部仅服务端 service_role 访问（RLS 场景 A：启用 RLS、无 policy，anon 完全阻断）。
// 应用启动时经 lib/persistence 加载全量到内存（write-through 缓存），写入同步落库。

export const conversations = pgTable("conversations", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	title: varchar("title", { length: 120 }).notNull(),
	scene: varchar("scene", { length: 20 }).notNull(),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
	updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("conversations_updated_at_idx").on(t.updated_at),
]);

export const messages = pgTable("messages", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	conversation_id: varchar("conversation_id", { length: 36 }).notNull().references(() => conversations.id, { onDelete: "cascade" }),
	role: varchar("role", { length: 12 }).notNull(),
	content: text("content").notNull(),
	intent: varchar("intent", { length: 20 }),
	confidence: numeric("confidence"),
	citations: jsonb("citations"),
	actions: jsonb("actions"),
	safety: jsonb("safety"),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("messages_conversation_id_idx").on(t.conversation_id),
	index("messages_created_at_idx").on(t.created_at),
]);

export const practiceSessions = pgTable("practice_sessions", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	exercise_id: varchar("exercise_id", { length: 64 }).notNull(),
	user_id: uuid("user_id"),
	status: varchar("status", { length: 16 }).notNull(),
	started_at: timestamp("started_at", { withTimezone: true, mode: 'string' }).notNull(),
	completed_at: timestamp("completed_at", { withTimezone: true, mode: 'string' }),
	practiced_seconds: integer("practiced_seconds").notNull().default(0),
	self_review: jsonb("self_review"),
	next_focus: varchar("next_focus", { length: 120 }),
}, (t) => [
	index("practice_sessions_user_id_idx").on(t.user_id),
	index("practice_sessions_started_at_idx").on(t.started_at),
]);

export const trackEvents = pgTable("track_events", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	type: varchar("type", { length: 24 }).notNull(),
	label: varchar("label", { length: 200 }).notNull(),
	intent: varchar("intent", { length: 20 }),
	user_id: uuid("user_id"),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("track_events_user_id_idx").on(t.user_id),
	index("track_events_type_idx").on(t.type),
	index("track_events_created_at_idx").on(t.created_at),
]);

export const handoffTickets = pgTable("handoff_tickets", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	type: varchar("type", { length: 16 }).notNull(),
	summary: varchar("summary", { length: 300 }).notNull(),
	context: jsonb("context").notNull().default({}),
	status: varchar("status", { length: 16 }).notNull().default("pending"),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("handoff_tickets_status_idx").on(t.status),
	index("handoff_tickets_created_at_idx").on(t.created_at),
]);

export const recordingConsents = pgTable("recording_consents", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	kind: varchar("kind", { length: 32 }).notNull(),
	version: varchar("version", { length: 40 }).notNull(),
	agreed_at: timestamp("agreed_at", { withTimezone: true, mode: 'string' }).notNull(),
	revoked_at: timestamp("revoked_at", { withTimezone: true, mode: 'string' }),
}, (t) => [
	index("recording_consents_kind_idx").on(t.kind),
]);

export const recordings = pgTable("recordings", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	user_id: uuid("user_id"),
	object_key: varchar("object_key", { length: 300 }).notNull(),
	source: varchar("source", { length: 12 }).notNull(),
	exercise_id: varchar("exercise_id", { length: 64 }),
	script_id: varchar("script_id", { length: 64 }),
	reference_text: text("reference_text"),
	session_id: varchar("session_id", { length: 36 }),
	duration_sec: numeric("duration_sec").notNull(),
	size_bytes: integer("size_bytes").notNull(),
	mime: varchar("mime", { length: 40 }).notNull(),
	status: varchar("status", { length: 12 }).notNull().default("active"),
	expires_at: timestamp("expires_at", { withTimezone: true, mode: 'string' }).notNull(),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("recordings_user_id_idx").on(t.user_id),
	index("recordings_status_idx").on(t.status),
	index("recordings_created_at_idx").on(t.created_at),
]);

export const analysisTasks = pgTable("analysis_tasks", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	recording_id: varchar("recording_id", { length: 36 }).notNull().references(() => recordings.id, { onDelete: "cascade" }),
	user_id: uuid("user_id"),
	exercise_id: varchar("exercise_id", { length: 64 }),
	script_id: varchar("script_id", { length: 64 }),
	session_id: varchar("session_id", { length: 36 }),
	status: varchar("status", { length: 12 }).notNull().default("queued"),
	stage: varchar("stage", { length: 60 }).notNull().default("排队中"),
	finished_at: timestamp("finished_at", { withTimezone: true, mode: 'string' }),
	error: text("error"),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("analysis_tasks_recording_id_idx").on(t.recording_id),
	index("analysis_tasks_user_id_idx").on(t.user_id),
	index("analysis_tasks_created_at_idx").on(t.created_at),
]);

export const feedbackReports = pgTable("feedback_reports", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	task_id: varchar("task_id", { length: 36 }).notNull(),
	recording_id: varchar("recording_id", { length: 36 }).notNull(),
	user_id: uuid("user_id"),
	exercise_id: varchar("exercise_id", { length: 64 }),
	script_id: varchar("script_id", { length: 64 }),
	exercise_title: varchar("exercise_title", { length: 120 }).notNull(),
	dimensions: jsonb("dimensions").notNull(),
	summary: text("summary").notNull(),
	training_points: jsonb("training_points").notNull(),
	next_practice: jsonb("next_practice").notNull(),
	transcript: text("transcript"),
	disclaimer: text("disclaimer").notNull(),
	seen: boolean("seen").notNull().default(false),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("feedback_reports_user_id_idx").on(t.user_id),
	index("feedback_reports_task_id_idx").on(t.task_id),
	index("feedback_reports_recording_id_idx").on(t.recording_id),
	index("feedback_reports_created_at_idx").on(t.created_at),
]);

/** 教师新建内容（自建练习/播音范本），全量 JSON 存储，启动时合并进内存数据数组 */
export const contentItems = pgTable("content_items", {
	id: varchar("id", { length: 36 }).default(sql`gen_random_uuid()`).primaryKey().notNull(),
	kind: varchar("kind", { length: 16 }).notNull(),
	item: jsonb("item").notNull(),
	created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	index("content_items_kind_idx").on(t.kind),
]);

/** 内置内容的发布状态覆盖（知识片段/练习/范本的 draft/published/archived 变更） */
export const contentStatus = pgTable("content_status", {
	kind: varchar("kind", { length: 16 }).notNull(),
	item_id: varchar("item_id", { length: 64 }).notNull(),
	status: varchar("status", { length: 16 }).notNull(),
	updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).notNull(),
}, (t) => [
	primaryKey({ columns: [t.kind, t.item_id] }),
]);

/** 种子元数据：标记运行数据种子已入库，防止重复生成 */
export const seedMeta = pgTable("seed_meta", {
	key: varchar("key", { length: 40 }).primaryKey().notNull(),
	value: varchar("value", { length: 200 }),
	updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).notNull(),
});

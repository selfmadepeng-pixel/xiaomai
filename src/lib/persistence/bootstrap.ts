/**
 * 启动编排：持久化初始化 + 名册账号自动补齐 + 首启动种子入库。
 *
 * 时序（server.ts）：
 * 1. listen 前 await initPersistence()——ensureTables（幂等 DDL）+ loadAll + hydrateFromDb，
 *    保证服务一可用就有完整数据（读路径全部走内存）；
 * 2. listen 后 void bootstrapRosterAndSeed()——后台补齐名册账号（任何环境部署后自动就绪，
 *    prod 无需手工跑 scripts/import-students.ts），再按 seed_meta 决定是否首次种子入库。
 *
 * 名册账号规则（与 scripts/import-students.ts 一致）：
 * 邮箱 = 学号@cdau.dev；密码 = 学号后六位；role = student；display_name = 姓名。
 * 启动补齐只做「缺号创建 + 档案校正」，已存在账号不重置密码（重置走手动脚本）。
 *
 * dev 下 Next 按路由分别编译模块，状态一律挂 globalThis 防重。
 */
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { classRoster } from '@/lib/data/class-roster';
import { ensureSeed, hydrateFromDb, snapshotSeed } from '@/lib/store';
import { ensureTables } from '@/lib/persistence/ddl';
import { insertSeedBatch, loadAll } from '@/lib/persistence/sync';

const EMAIL_DOMAIN = '@cdau.dev';
const emailOf = (studentNo: string) => `${studentNo}${EMAIL_DOMAIN}`;
const passwordOf = (studentNo: string) => studentNo.slice(-6);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const globalForBoot = globalThis as unknown as {
  __cdauPersistInited?: boolean;
  __cdauSeededFlag?: string | null;
  __cdauRosterBooted?: boolean;
};

/**
 * listen 前必须完成的持久化初始化：建表 + 全量加载回内存。
 * 失败会阻断启动（没有 DB 就无法保证数据长期化，宁可启动失败暴露问题）。
 */
export async function initPersistence(): Promise<void> {
  if (globalForBoot.__cdauPersistInited) return;
  await ensureTables();
  const data = await loadAll();
  globalForBoot.__cdauSeededFlag = data.seededFlag;
  hydrateFromDb(data);
  globalForBoot.__cdauPersistInited = true;
  console.log(
    `[persistence] 加载完成：会话 ${data.conversations.length}、消息 ${data.messages.length}、` +
      `练习会话 ${data.practiceSessions.length}、事件 ${data.trackEvents.length}、` +
      `报告 ${data.feedbackReports.length}、录音 ${data.recordings.length}、` +
      `自建内容 ${data.contentItems.length}、状态覆盖 ${data.contentStatuses.length}、` +
      `种子标记 ${data.seededFlag ?? '无'}`,
  );
}

/**
 * 名册账号补齐（幂等）：返回 学号→userId 映射。
 * - 已存在账号：直接使用，校正 user_profiles（role/display_name）；
 * - 缺失账号：createUser 创建（密码=学号后六位），60ms 间隔防 Auth Admin 限流。
 * 任何环境（含 prod）部署启动后自动就绪，无需手工执行导入脚本。
 */
async function ensureRosterAccounts(): Promise<Map<string, string>> {
  const service = getSupabaseClient();

  // 全量用户 email→id 映射（一次分页拉取，避免逐人查询）
  const idByEmail = new Map<string, string>();
  let page = 1;
  for (;;) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw new Error(`列出用户失败: ${error.message}`);
    for (const u of data.users) {
      if (u.email) idByEmail.set(u.email, u.id);
    }
    if (data.users.length < 1000) break;
    page += 1;
  }

  const rosterIds = new Map<string, string>();
  let created = 0;

  for (const s of classRoster) {
    const email = emailOf(s.studentNo);
    let userId = idByEmail.get(email) ?? null;

    if (!userId) {
      const { data, error } = await service.auth.admin.createUser({
        email,
        password: passwordOf(s.studentNo),
        email_confirm: true,
        user_metadata: { full_name: s.name },
      });
      if (error) throw new Error(`创建账号 ${email} 失败: ${error.message}`);
      userId = data.user.id;
      idByEmail.set(email, userId);
      created += 1;
      await sleep(60); // 防 Auth Admin 速率限制
    }
    rosterIds.set(s.studentNo, userId);
  }

  // 档案批量校正（role=student + display_name=姓名），一次 upsert 完成
  const { error: profileError } = await service.from('user_profiles').upsert(
    classRoster.map((s) => ({
      user_id: rosterIds.get(s.studentNo)!,
      role: 'student',
      display_name: s.name,
    })),
    { onConflict: 'user_id' },
  );
  if (profileError) throw new Error(`校正学生档案失败: ${profileError.message}`);

  if (created > 0) {
    console.log(`[bootstrap] 名册账号补齐：新建 ${created}，共 ${rosterIds.size} 名学生就绪`);
  } else {
    console.log(`[bootstrap] 名册账号已就绪：${rosterIds.size} 名学生`);
  }
  return rosterIds;
}

/**
 * listen 后后台执行：名册账号补齐 → 首次启动种子入库。
 * 失败仅记日志（服务已可用，种子缺失不影响真实使用数据）。
 */
export async function bootstrapRosterAndSeed(): Promise<void> {
  if (globalForBoot.__cdauRosterBooted) return;
  globalForBoot.__cdauRosterBooted = true;
  try {
    const rosterIds = await ensureRosterAccounts();

    if (globalForBoot.__cdauSeededFlag) {
      // DB 已有种子（hydrate 已加载回内存），无需重复
      return;
    }
    console.log('[bootstrap] 首次启动：生成种子数据并入库存档…');
    ensureSeed(rosterIds);
    await insertSeedBatch(snapshotSeed());
    console.log('[bootstrap] 种子数据已入库（seed_meta.seeded 已标记）');
  } catch (e) {
    // 不阻断服务：账号/种子可下次启动重试（rosterBooted 标志仅本次进程内防重）
    globalForBoot.__cdauRosterBooted = false;
    console.error('[bootstrap] 名册/种子初始化失败（下次启动自动重试）:', e);
  }
}

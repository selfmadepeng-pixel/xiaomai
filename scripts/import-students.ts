/**
 * 一次性运维脚本：按 class-roster 名册批量创建学生账号（幂等）
 * 用法：npx tsx scripts/import-students.ts
 *
 * 规则：邮箱 = 学号@cdau.dev（学生登录时输入学号即可，登录页自动补全域名）；
 *      密码 = 学号后六位；角色 = student；display_name = 姓名。
 * 幂等：已存在的账号仅重置密码并校正档案；执行后把 userId 回写到 class-roster.ts，
 *      供 ensureSeed 生成归属学生的演示运行数据。
 */
import { writeFileSync } from 'node:fs';
import { getSupabaseClient } from '../src/storage/database/supabase-client';
import { classRoster, type ClassStudent } from '../src/lib/data/class-roster';

const EMAIL_DOMAIN = '@cdau.dev';

const emailOf = (studentNo: string) => `${studentNo}${EMAIL_DOMAIN}`;
const passwordOf = (studentNo: string) => studentNo.slice(-6);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const service = getSupabaseClient();

  // 全量用户 email→id 映射（一次拉取，避免逐人查询）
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

  let created = 0;
  let updated = 0;
  const bound: ClassStudent[] = [];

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
      created += 1;
    } else {
      // 幂等：重置密码为规则值，保证「学号后六位」一定可用
      const { error } = await service.auth.admin.updateUserById(userId, {
        password: passwordOf(s.studentNo),
      });
      if (error) throw new Error(`重置密码 ${email} 失败: ${error.message}`);
      updated += 1;
    }

    const { error: profileError } = await service
      .from('user_profiles')
      .upsert(
        { user_id: userId, role: 'student', display_name: s.name },
        { onConflict: 'user_id' },
      );
    if (profileError) {
      throw new Error(`写入档案 ${s.name}(${s.studentNo}) 失败: ${profileError.message}`);
    }

    bound.push({ ...s, userId });
    await sleep(60); // 避免触发 Auth Admin 速率限制
  }

  // 回写名册文件（带 userId 绑定，供种子数据归属）
  const lines: string[] = [
    '/**',
    ' * 24 级本科播音与主持 1–3 班学生名册（从教师成绩录入模板 xls 导入）',
    ' * 账号规则：学号@cdau.dev，密码为学号后六位（scripts/import-students.ts 幂等创建）',
    ' * userId 由导入脚本在账号创建后回写（绑定当前 Supabase 环境）',
    ' */',
    'export interface ClassStudent {',
    '  studentNo: string;',
    '  name: string;',
    '  className: string;',
    '  /** Supabase auth user id（导入脚本回写；未导入环境为空） */',
    '  userId?: string;',
    '}',
    '',
    'export const classRoster: ClassStudent[] = [',
    ...bound.map(
      (s) =>
        `  { studentNo: '${s.studentNo}', name: '${s.name}', className: '${s.className}', userId: '${s.userId}' },`,
    ),
    '];',
    '',
  ];
  writeFileSync(
    new URL('../src/lib/data/class-roster.ts', import.meta.url),
    lines.join('\n'),
  );

  console.log(`完成：新建 ${created}，已存在重置 ${updated}，共 ${bound.length} 名学生`);
}

void main();

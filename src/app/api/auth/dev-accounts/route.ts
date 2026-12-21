import { NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';

/**
 * DEV 演示账号种子（T2 角色分级：student / teacher）。
 * 门控铁律：仅 COZE_PROJECT_ENV === 'DEV' 时可用；其余环境一律 404 并记录 error 日志。
 *
 * 账号与密码为固定演示值（课堂演示指定，非生产凭据）：
 *   student@cdau.dev / student123（学生）  teacher@cdau.dev / teacher123（教师）
 *
 * POST：幂等确保两个演示账号存在、角色正确、密码为固定演示值；自动迁移旧版 dev_* 演示账号。
 * GET ：返回账号标识 / 角色 / 演示密码，供登录页 DEV 区域展示与一键填充。
 */
const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

const DEV_ACCOUNTS = [
  {
    email: 'student@cdau.dev',
    legacyEmail: 'dev_student@cdau.dev',
    role: 'student',
    displayName: '林小满（测试学生）',
    password: 'student123',
  },
  {
    email: 'teacher@cdau.dev',
    legacyEmail: 'dev_teacher@cdau.dev',
    role: 'teacher',
    displayName: '周老师（测试教师）',
    password: 'teacher123',
  },
] as const;

async function findUserIdByEmail(email: string): Promise<string | null> {
  const service = getSupabaseClient();
  // 演示环境用户量小，单页即可覆盖
  const { data, error } = await service.auth.admin.listUsers({ perPage: 200 });
  if (error) throw new Error(`列出用户失败: ${error.message}`);
  const hit = data.users.find((u) => u.email === email);
  return hit?.id ?? null;
}

export async function POST() {
  if (!isDev) {
    console.error('[dev-accounts] 非 DEV 环境检测到测试账号种子请求，已拒绝');
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }

  try {
    const service = getSupabaseClient();
    const results: Array<{ email: string; role: string; password: string }> = [];

    for (const account of DEV_ACCOUNTS) {
      let userId = await findUserIdByEmail(account.email);

      if (!userId) {
        // 迁移旧版 dev_* 演示账号，避免新旧并存造成混淆
        const legacyId = await findUserIdByEmail(account.legacyEmail);
        if (legacyId) {
          const { error } = await service.auth.admin.deleteUser(legacyId);
          if (error) {
            throw new Error(`迁移旧演示账号 ${account.legacyEmail} 失败: ${error.message}`);
          }
          // 级联清理旧档案，避免教师端名册出现无账号的孤儿行
          await service.from('user_profiles').delete().eq('user_id', legacyId);
        }
        const { data, error } = await service.auth.admin.createUser({
          email: account.email,
          password: account.password,
          email_confirm: true,
          user_metadata: { full_name: account.displayName },
        });
        if (error) throw new Error(`创建演示账号 ${account.email} 失败: ${error.message}`);
        userId = data.user.id;
      } else {
        // 幂等：重置密码为固定演示值，保证返回的密码一定可用
        const { error } = await service.auth.admin.updateUserById(userId, {
          password: account.password,
        });
        if (error) throw new Error(`重置演示账号 ${account.email} 密码失败: ${error.message}`);
      }

      const { error: profileError } = await service
        .from('user_profiles')
        .upsert(
          { user_id: userId, role: account.role, display_name: account.displayName },
          { onConflict: 'user_id' },
        );
      if (profileError) {
        throw new Error(`写入演示账号角色失败: ${profileError.message}`);
      }

      results.push({ email: account.email, role: account.role, password: account.password });
    }

    return NextResponse.json({ seeded: true, accounts: results });
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  if (!isDev) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  return NextResponse.json({
    accounts: DEV_ACCOUNTS.map(({ email, role, displayName, password }) => ({
      email,
      role,
      displayName,
      password,
    })),
  });
}

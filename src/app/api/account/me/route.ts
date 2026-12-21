import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { resolveUser } from '@/lib/auth/server-auth';
import { isRole } from '@/lib/auth/roles';

/**
 * GET /api/account/me
 * 登录后获取当前用户档案（幂等）：首次调用时自动创建 user_profiles 记录。
 * 注册入口仅面向学生，故默认 role=student；教师账号由管理端预置角色。
 */
export async function GET(req: NextRequest) {
  const auth = await resolveUser(req);
  if (!auth) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const service = getSupabaseClient();
  const { data: existing, error: queryError } = await service
    .from('user_profiles')
    .select('role, display_name')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (queryError) {
    return NextResponse.json(
      { error: `查询用户档案失败: ${queryError.message}` },
      { status: 500 },
    );
  }

  let profile = existing;

  if (!profile) {
    const metaName =
      typeof auth.user.user_metadata?.full_name === 'string'
        ? (auth.user.user_metadata.full_name as string)
        : undefined;
    const displayName = metaName ?? auth.user.email?.split('@')[0] ?? '同学';

    const { data: created, error: insertError } = await service
      .from('user_profiles')
      .upsert(
        { user_id: auth.user.id, role: 'student', display_name: displayName },
        { onConflict: 'user_id' },
      )
      .select('role, display_name')
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: `创建用户档案失败: ${insertError.message}` },
        { status: 500 },
      );
    }
    profile = created;
  }

  return NextResponse.json({
    user: {
      id: auth.user.id,
      email: auth.user.email ?? '',
      displayName: profile.display_name as string,
      role: isRole(profile.role) ? profile.role : 'student',
    },
  });
}

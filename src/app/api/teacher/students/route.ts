import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { isAuthContext, requireRole } from '@/lib/auth/server-auth';

interface StudentRow {
  userId: string;
  displayName: string;
  email: string;
  role: string;
  joinedAt: string;
  lastSignInAt: string | null;
}

/**
 * GET /api/teacher/students?q= —— 班级学生名册（真实 Supabase 数据）。
 * 仅教师角色；返回姓名/邮箱/加入时间/最近登录，支持按姓名或邮箱搜索。
 */
export async function GET(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().toLowerCase();

  const service = getSupabaseClient();
  const { data: profiles, error } = await service
    .from('user_profiles')
    .select('user_id, display_name, role, created_at')
    .eq('role', 'student')
    .order('created_at', { ascending: true });
  if (error) {
    return NextResponse.json(
      { error: `查询学生名册失败：${error.message}` },
      { status: 500 },
    );
  }

  // 邮箱与最近登录来自 auth 用户表（service role 可调 admin 接口）
  const { data: usersPage, error: usersError } =
    await service.auth.admin.listUsers({ page: 1, perPage: 500 });
  if (usersError) {
    return NextResponse.json(
      { error: `查询账号信息失败：${usersError.message}` },
      { status: 500 },
    );
  }
  const userById = new Map(usersPage.users.map((u) => [u.id, u]));

  let students: StudentRow[] = (profiles ?? []).map((p) => {
    const u = userById.get(p.user_id as string);
    return {
      userId: p.user_id as string,
      displayName:
        (p.display_name as string | null) ??
        u?.email?.split('@')[0] ??
        '同学',
      email: u?.email ?? '',
      role: p.role as string,
      joinedAt: p.created_at as string,
      lastSignInAt: (u?.last_sign_in_at as string | undefined) ?? null,
    };
  });

  if (q) {
    students = students.filter(
      (s) =>
        s.displayName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q),
    );
  }

  return NextResponse.json({ students, total: students.length });
}

/**
 * PATCH /api/teacher/students —— 修改学生姓名（user_profiles.display_name）。
 * Body: { userId, displayName }
 */
export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, 'teacher');
  if (!isAuthContext(auth)) return auth;

  const body = (await request.json().catch(() => null)) as {
    userId?: string;
    displayName?: string;
  } | null;
  const userId = body?.userId?.trim();
  const displayName = body?.displayName?.trim();
  if (!userId || !displayName) {
    return NextResponse.json({ error: '请提供学生与姓名' }, { status: 400 });
  }
  if (displayName.length > 30) {
    return NextResponse.json({ error: '姓名最长 30 字' }, { status: 400 });
  }

  const service = getSupabaseClient();
  const { data, error } = await service
    .from('user_profiles')
    .update({ display_name: displayName })
    .eq('user_id', userId)
    .eq('role', 'student')
    .select('user_id')
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: `保存失败：${error.message}` },
      { status: 500 },
    );
  }
  if (!data) {
    return NextResponse.json({ error: '学生不存在' }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

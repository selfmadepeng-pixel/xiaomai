import { NextRequest, NextResponse } from 'next/server';
import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '@/storage/database/supabase-client';
import { isRole, type Role } from '@/lib/auth/roles';

export interface AuthContext {
  user: User;
  token: string;
  role: Role;
  displayName: string;
}

/**
 * 从请求头 x-session 解析登录用户（不查角色）。
 * 未登录或 token 无效时返回 null。
 */
export async function resolveUser(
  req: NextRequest,
): Promise<{ user: User; token: string } | null> {
  const token = req.headers.get('x-session');
  if (!token) return null;

  const client = getSupabaseClient(token);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();

  if (error || !user) return null;
  return { user, token };
}

/**
 * 解析登录用户并附带角色（经 service_role 查询 user_profiles，服务端专用）。
 * 角色是双端分发的权威来源；无 profile 时默认为 student（注册即学生）。
 */
export async function resolveUserWithRole(
  req: NextRequest,
): Promise<AuthContext | null> {
  const auth = await resolveUser(req);
  if (!auth) return null;

  const service = getSupabaseClient();
  const { data: profile, error } = await service
    .from('user_profiles')
    .select('role, display_name')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (error) throw new Error(`查询用户角色失败: ${error.message}`);

  const role: Role = isRole(profile?.role) ? profile.role : 'student';
  const metaName =
    typeof auth.user.user_metadata?.full_name === 'string'
      ? (auth.user.user_metadata.full_name as string)
      : undefined;

  return {
    ...auth,
    role,
    displayName:
      (profile?.display_name as string | undefined) ??
      metaName ??
      auth.user.email?.split('@')[0] ??
      '同学',
  };
}

/** 要求登录：未登录返回 401 NextResponse，已登录返回 AuthContext */
export async function requireAuth(
  req: NextRequest,
): Promise<AuthContext | NextResponse> {
  const ctx = await resolveUserWithRole(req);
  if (!ctx) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }
  return ctx;
}

/** 要求指定角色：未登录 401，角色不符 403 */
export async function requireRole(
  req: NextRequest,
  role: Role,
): Promise<AuthContext | NextResponse> {
  const ctx = await requireAuth(req);
  if (ctx instanceof NextResponse) return ctx;
  if (ctx.role !== role) {
    return NextResponse.json({ error: '没有访问权限' }, { status: 403 });
  }
  return ctx;
}

/** 类型守卫：区分鉴权结果与错误响应 */
export function isAuthContext(
  result: AuthContext | NextResponse,
): result is AuthContext {
  return !(result instanceof NextResponse);
}

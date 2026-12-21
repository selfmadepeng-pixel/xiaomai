'use client';

import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';

/**
 * 携带登录态的 fetch 封装：每次请求从 Supabase client 取当前 session，
 * 以 x-session 头发送（token 不做缓存）。
 * 未登录时跳转登录页并返回 null。
 */
export async function authFetch(
  path: string,
  options?: RequestInit,
): Promise<Response | null> {
  const supabase = await getSupabaseBrowserClientWithRetry();
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session) {
    window.location.href = '/login';
    return null;
  }

  return fetch(path, {
    ...options,
    headers: {
      ...(options?.headers || {}),
      'x-session': session.access_token,
    },
  });
}

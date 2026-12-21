'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useSupabaseConfig } from '@/lib/supabase-config-inject';
import { getSupabaseBrowserClientWithRetry } from '@/lib/supabase-browser';
import type { Role } from '@/lib/auth/roles';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: Role;
}

export type AuthStatus = 'loading' | 'guest' | 'authed';

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** 登录/注册成功后立即同步会话与角色（避免路由守卫误判） */
  syncSession: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  status: 'loading',
  user: null,
  syncSession: async () => null,
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

/** 用当前 session 调 /api/account/me 换取角色档案 */
async function fetchProfile(accessToken: string): Promise<AuthUser | null> {
  const res = await fetch('/api/account/me', {
    headers: { 'x-session': accessToken },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { user?: AuthUser };
  return data.user ?? null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { isLoading: configLoading, error: configError } = useSupabaseConfig();
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<AuthUser | null>(null);
  const syncingRef = useRef<Promise<AuthUser | null> | null>(null);

  const syncSession = useCallback((): Promise<AuthUser | null> => {
    // 并发去重：登录成功瞬间可能同时触发 onAuthStateChange 与手动同步
    if (syncingRef.current) return syncingRef.current;

    const task = (async (): Promise<AuthUser | null> => {
      try {
        const supabase = await getSupabaseBrowserClientWithRetry();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          setUser(null);
          setStatus('guest');
          return null;
        }

        const profile = await fetchProfile(session.access_token);
        if (profile) {
          setUser(profile);
          setStatus('authed');
          return profile;
        }

        // session 存在但档案接口失败：保守按游客处理，避免死循环
        setUser(null);
        setStatus('guest');
        return null;
      } catch {
        setUser(null);
        setStatus('guest');
        return null;
      } finally {
        syncingRef.current = null;
      }
    })();

    syncingRef.current = task;
    return task;
  }, []);

  useEffect(() => {
    if (configLoading) return;
    if (configError) {
      setStatus('guest');
      return;
    }

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const supabase = await getSupabaseBrowserClientWithRetry();
      await syncSession();
      if (cancelled) return;

      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (event === 'SIGNED_OUT') {
          setUser(null);
          setStatus('guest');
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
          void syncSession();
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [configLoading, configError, syncSession]);

  const signOut = useCallback(async () => {
    const supabase = await getSupabaseBrowserClientWithRetry();
    await supabase.auth.signOut();
    setUser(null);
    setStatus('guest');
  }, []);

  return (
    <AuthContext.Provider value={{ status, user, syncSession, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

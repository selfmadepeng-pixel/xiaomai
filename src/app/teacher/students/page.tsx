'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Loader2,
  Mail,
  Pencil,
  Radar,
  Search,
  Users,
  X,
} from 'lucide-react';
import { TeacherShell } from '@/components/shell/teacher-shell';
import { authFetch } from '@/lib/auth/api-client';

interface StudentRow {
  userId: string;
  displayName: string;
  email: string;
  joinedAt: string;
  lastSignInAt: string | null;
}

export default function TeacherStudentsPage() {
  const [students, setStudents] = useState<StudentRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [loadError, setLoadError] = useState(false);

  // 改名态
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = useCallback((q: string) => {
    const url = q ? `/api/teacher/students?q=${encodeURIComponent(q)}` : '/api/teacher/students';
    authFetch(url)
      .then((r) => (r ? r.json() : null))
      .then((d) => {
        if (d?.error) {
          setLoadError(true);
          return;
        }
        if (d) setStudents(d.students ?? []);
      })
      .catch(() => setLoadError(true));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(query), 250);
    return () => clearTimeout(t);
  }, [query, load]);

  const startEdit = useCallback((s: StudentRow) => {
    setEditingId(s.userId);
    setEditingName(s.displayName);
    setActionError('');
  }, []);

  const saveEdit = useCallback(async () => {
    if (!editingId) return;
    const name = editingName.trim();
    if (!name) {
      setActionError('姓名不能为空');
      return;
    }
    setSaving(true);
    setActionError('');
    try {
      const r = await authFetch('/api/teacher/students', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: editingId, displayName: name }),
      });
      if (!r) return;
      if (!r.ok) {
        const d = await r.json();
        setActionError(d.error ?? '保存失败，请重试');
        return;
      }
      setStudents((prev) =>
        (prev ?? []).map((s) =>
          s.userId === editingId ? { ...s, displayName: name } : s,
        ),
      );
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  }, [editingId, editingName]);

  return (
    <TeacherShell>
      <section className="rounded-xl border border-sand-200 bg-card p-5 shadow-soft sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-semibold text-ink-950">
            <Users className="h-5 w-5 text-jade-600" aria-hidden />
            学生名册{students ? `（${students.length}）` : ''}
          </h2>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-700"
              aria-hidden
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="按姓名或邮箱搜索"
              aria-label="搜索学生"
              className="min-h-11 w-full rounded-md border border-sand-200 bg-paper-50 pl-9 pr-3 text-sm text-ink-950 placeholder:text-ink-700/50 focus:border-jade-600 focus:outline-none sm:w-64"
            />
          </div>
        </div>
        <p className="mt-2 text-sm text-ink-700">
          名册来自课程账号体系。教师可查看与修正姓名，点击「学情画像」查看该学生的提问、练习与录音反馈雷达；学生的私聊内容与录音不在这里展示。
        </p>

        {loadError && (
          <p className="mt-4 rounded-lg bg-coral-100 px-4 py-3 text-sm text-ink-950" role="alert">
            名册加载失败，请刷新重试。
          </p>
        )}

        {!students && !loadError && (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-jade-600" aria-label="加载中" />
          </div>
        )}

        {students && students.length === 0 && (
          <p className="mt-4 rounded-lg bg-paper-100 px-4 py-3 text-sm text-ink-700">
            {query ? '没有匹配的学生，换个关键词试试。' : '还没有学生注册。学生从登录页「注册」进入后即会出现在这里。'}
          </p>
        )}

        {students && students.length > 0 && (
          <ul className="mt-4 divide-y divide-sand-200">
            {students.map((s) => (
              <li
                key={s.userId}
                className="flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 py-3"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-jade-100 font-display text-sm font-semibold text-jade-600">
                  {s.displayName.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  {editingId === s.userId ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        maxLength={30}
                        autoFocus
                        aria-label="学生姓名"
                        className="min-h-11 rounded-md border border-jade-600 bg-paper-50 px-3 text-sm text-ink-950 focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') void saveEdit();
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void saveEdit()}
                        aria-label="保存姓名"
                        className="flex h-10 w-10 items-center justify-center rounded-md bg-jade-600 text-white transition-all duration-200 hover:brightness-110 disabled:opacity-60"
                      >
                        {saving ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                        ) : (
                          <Check className="h-4 w-4" aria-hidden />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="取消"
                        className="flex h-10 w-10 items-center justify-center rounded-md border border-sand-200 text-ink-700 transition-colors duration-200 hover:bg-paper-100"
                      >
                        <X className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  ) : (
                    <>
                      <p className="font-medium text-ink-950">{s.displayName}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-ink-700">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3.5 w-3.5" aria-hidden />
                          {s.email || '未绑定邮箱'}
                        </span>
                      </p>
                    </>
                  )}
                </div>
                {editingId !== s.userId && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/teacher/students/${s.userId}`}
                      aria-label={`查看 ${s.displayName} 的学情画像`}
                      className="flex min-h-11 items-center gap-1 rounded-md border border-jade-600 px-3.5 text-sm font-medium text-jade-600 transition-colors duration-200 hover:bg-jade-100"
                    >
                      <Radar className="h-4 w-4" aria-hidden />
                      学情画像
                    </Link>
                    <button
                      type="button"
                      onClick={() => startEdit(s)}
                      className="flex min-h-11 items-center gap-1 rounded-md border border-sand-200 px-3.5 text-sm font-medium text-ink-700 transition-colors duration-200 hover:bg-paper-100"
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                      修改姓名
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {actionError && (
          <p className="mt-3 text-sm font-medium text-danger-600" role="alert">
            {actionError}
          </p>
        )}
      </section>
    </TeacherShell>
  );
}

/**
 * 角色定义与双端分发规则。
 * 同一个登录页登录后，按账号对应 user_profiles.role 决定进入哪一端：
 * - student → 学生端（/）
 * - teacher → 教师工作台（/teacher）
 */
export type Role = 'student' | 'teacher';

export const ROLES: readonly Role[] = ['student', 'teacher'] as const;

export function isRole(value: unknown): value is Role {
  return value === 'student' || value === 'teacher';
}

/** 角色登录后的默认落地页 */
export function homePathForRole(role: Role): string {
  return role === 'teacher' ? '/teacher' : '/';
}

export function roleLabel(role: Role): string {
  return role === 'teacher' ? '教师' : '学生';
}

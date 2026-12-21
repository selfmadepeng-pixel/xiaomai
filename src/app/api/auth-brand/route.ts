import { NextResponse } from 'next/server';

/**
 * GET /api/auth-brand —— 登录页展示所需的应用品牌信息。
 * 取值与 Supabase Auth 配置（get-config-v2 的 name / icon_url）保持一致。
 */
export async function GET() {
  return NextResponse.json({
    name: '小麦',
    subtitle: '音频节目播音与主持AI智能教学与陪练智能体',
    iconUrl: '/brand-icon.jpg',
  });
}

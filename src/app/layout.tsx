import type { Metadata, Viewport } from 'next';
import { Inspector } from 'react-dev-inspector';
import { SupabaseConfigProvider } from '@/lib/supabase-config-inject';
import { AuthProvider } from '@/lib/auth/auth-store';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '小麦 | 音频节目播音与主持AI智能教学与陪练智能体',
    template: '%s | 小麦',
  },
  description:
    '小麦是服务成都艺术职业大学《语音与发声》课程的音频节目播音与主持 AI 智能教学与陪练智能体：依据课程知识库答疑、指导普测软件操作、陪伴完成发声练习，让每一次开口都被专业而温柔地听见。',
  keywords: [
    '小麦',
    '播音与主持',
    '语音与发声',
    '成都艺术职业大学',
    'AI 课程助教',
    '发声练习',
    '普通话水平测试',
    '学习伙伴',
  ],
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f6faf9',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth">
      <body className="min-h-dvh bg-paper-50 font-sans text-ink-950 antialiased">
        <Inspector />
        <SupabaseConfigProvider>
          <AuthProvider>{children}</AuthProvider>
        </SupabaseConfigProvider>
      </body>
    </html>
  );
}

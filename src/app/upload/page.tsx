import type { Metadata } from 'next';
import { AppShell } from '@/components/shell/app-shell';
import { UploadPanel } from '@/components/practice/upload-panel';

export const metadata: Metadata = {
  title: '上传音频分析 · 小麦',
  description: '上传自己的朗读或说话音频，由 AI 助教对照播音规范给出反馈标注',
};

/**
 * 自由上传音频分析（2.0）
 * 与练习录音并列的入口：不绑定课程练习，学生上传任意朗读/说话音频直接获得反馈标注。
 */
export default function UploadAnalysisPage() {
  return (
    <AppShell>
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
        <header>
          <h1 className="font-display text-3xl font-bold text-ink-950">
            上传音频分析
          </h1>
          <p className="mt-2 text-ink-700">
            不限于课程练习——你自己的朗读作品、命题说话、普测模拟录音，都可以交给助教听一听。
          </p>
        </header>
        <div className="mt-6">
          <UploadPanel />
        </div>
      </div>
    </AppShell>
  );
}

import type { Intent, SceneHint } from '@/lib/types';

/** 场景切换器配置（PRD 2.4：四个短标签，选中项 jade-100 底） */
export const sceneOptions: {
  id: SceneHint;
  label: string;
  hint: string;
}[] = [
  { id: 'concept', label: '问概念', hint: '语音声学与发声原理' },
  { id: 'software', label: '解决软件', hint: '普测软件操作排障' },
  { id: 'practice', label: '带我练', hint: '跟练指导与练习计划' },
  { id: 'companion', label: '聊一聊', hint: '无压力的学伴对话' },
];

export const intentLabel: Record<Intent, string> = {
  concept: '问概念',
  software: '解决软件',
  practice: '带我练',
  companion: '聊一聊',
  clarify: '澄清',
};

/** 场景标签配色（4.1 功能分色）：知识=湖青、软件=晴空蓝、练习=珊瑚、学伴=李子紫 */
export const intentBadgeClass: Record<Intent, string> = {
  concept: 'bg-jade-100 text-ink-950',
  software: 'bg-sky-100 text-sky-600',
  practice: 'bg-coral-100 text-ink-950',
  companion: 'bg-plum-100 text-plum-500',
  clarify: 'bg-paper-100 text-ink-700',
};

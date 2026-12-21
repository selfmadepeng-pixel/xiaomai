/**
 * 小麦 —— 全局类型定义
 * 对应 PRD 4.3 统一 AI 返回契约 / 4.5 数据模型
 */

/** 意图枚举（PRD 4.2） */
export type Intent =
  | 'concept'
  | 'software'
  | 'practice'
  | 'companion'
  | 'clarify';

/** 场景切换器（与意图一一对应，用户可手动覆盖） */
export type SceneHint = 'concept' | 'software' | 'practice' | 'companion';

export type SafetyLevel = 'normal' | 'caution' | 'handoff';

/** 知识片段（PRD knowledge_chunks） */
export interface KnowledgeChunk {
  id: string;
  documentId: string;
  /** 资料标题 */
  docTitle: string;
  /** 章节 / 小节锚点，如「2.3 共鸣的调节」 */
  anchor: string;
  /** 片段标题 */
  title: string;
  category: 'theory' | 'software' | 'faq';
  /** 检索关键词 */
  keywords: string[];
  content: string;
  version: string;
  status: 'draft' | 'published' | 'archived';
  /** 关联练习，用于「下一步动作」推荐 */
  relatedExerciseIds?: string[];
  /** 关联软件指南 */
  relatedGuideIds?: string[];
}

/** 练习分类 */
export type ExerciseCategory =
  | 'breath'
  | 'resonance'
  | 'articulation'
  | 'rhythm';

/** 练习（PRD exercises） */
export interface Exercise {
  id: string;
  category: ExerciseCategory;
  title: string;
  /** 本次只练什么 */
  objective: string;
  /** 建议时长（分钟） */
  durationMin: number;
  level: '入门' | '进阶';
  /** 准备与注意事项 */
  preparations: string[];
  /** 跟练步骤：短而可做 */
  steps: ExerciseStep[];
  /**
   * 标准练习文本（学生录音时照着读的固定文本）。
   * 用于：录音页「照着读」引导、分析时与 ASR 转写比对（吐字一致率）。
   * 气息/哼鸣/命题说话等无固定文本的练习不设此字段。
   */
  practiceText?: string;
  /** 完成后自评问题 */
  selfReviewQuestions: string[];
  /** 下次只聚焦的一点（候选） */
  nextFocusOptions: string[];
  status: 'draft' | 'published' | 'archived';
}

export interface ExerciseStep {
  id: string;
  /** 步骤说明 */
  instruction: string;
  /** 示范文本（用于 TTS 示范朗读），可选 */
  demoText?: string;
  /** 该步骤建议秒数 */
  seconds: number;
}

/** 播音范本体裁（3.1：练习室的课程特色稿件） */
export type ScriptCategory = 'news' | 'literary' | 'hosting' | 'commercial';

/** 播音范本（播音稿文字范本，学生照着朗读并录音分析） */
export interface BroadcastScript {
  id: string;
  category: ScriptCategory;
  title: string;
  /** 完整稿件正文（学生朗读的固定原文，也是吐字比对基准） */
  content: string;
  /** 播读提示（该体裁的训练要点） */
  tips: string[];
  /** 预计朗读秒数（按 220 字/分估算） */
  estSeconds: number;
  level: '入门' | '进阶';
  /** 内容流转：草稿—上线—归档（仅 published 出现在学生端） */
  status: 'draft' | 'published' | 'archived';
}

/** 软件操作指南（PRD software_guides / guide_steps） */
export interface SoftwareGuide {
  id: string;
  title: string;
  software: string;
  summary: string;
  /** 30 秒快速排查 */
  quickChecks: string[];
  steps: GuideStep[];
  /** 转人工时需要提交的信息 */
  handoffFields: string[];
  status: 'draft' | 'published' | 'archived';
}

export interface GuideStep {
  id: string;
  order: number;
  title: string;
  /** 操作 */
  action: string;
  /** 成功标志 */
  successSignal: string;
  /** 失败怎么办 */
  fallback: string;
}

/** 消息中的结构化内容块（PRD 4.3 blocks） */
export interface AnswerBlock {
  type: 'summary' | 'explanation' | 'steps' | 'practice' | 'notice';
  heading?: string;
  content?: string;
  items?: string[];
}

export interface Citation {
  sourceId: string;
  title: string;
  anchor: string;
  /** 命中片段摘要 */
  snippet?: string;
  /** 来源类型：knowledge=课程知识库（可跳转资料页定位）；web=联网检索（新窗口打开原网页）。历史数据无此字段时按 knowledge 处理 */
  kind?: 'knowledge' | 'web';
  /** web 来源的原网页链接 */
  url?: string;
}

export interface SuggestedAction {
  type:
    | 'start_practice'
    | 'open_guide'
    | 'ask_followup'
    | 'handoff'
    | 'listen_demo';
  label: string;
  target?: string;
  payload?: Record<string, string>;
}

export interface SafetyInfo {
  level: SafetyLevel;
  notice: string | null;
}

export interface HandoffInfo {
  required: boolean;
  reason: string | null;
}

/** 对话消息 */
export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant';
  content: string;
  intent?: Intent;
  confidence?: number;
  citations?: Citation[];
  actions?: SuggestedAction[];
  safety?: SafetyInfo;
  createdAt: string;
}

export interface Conversation {
  id: string;
  title: string;
  scene: Intent;
  createdAt: string;
  updatedAt: string;
}

/** 练习会话（PRD practice_sessions） */
export interface PracticeSession {
  id: string;
  exerciseId: string;
  /** 归属学生（登录时由服务端注入；演示种子数据无此字段） */
  userId?: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  startedAt: string;
  completedAt?: string;
  /** 实际练习秒数 */
  practicedSeconds: number;
  selfReview?: {
    answers: { question: string; rating: number }[];
    note?: string;
  };
  /** 下次聚焦 */
  nextFocus?: string;
}

/** 转人工工单（PRD handoff_tickets） */
export interface HandoffTicket {
  id: string;
  type: 'software' | 'content' | 'other';
  summary: string;
  context: Record<string, string>;
  status: 'pending' | 'processing' | 'resolved';
  createdAt: string;
}

/** 事件埋点（PRD events，用于教师端洞察） */
export interface TrackEvent {
  id: string;
  type:
    | 'question'
    | 'no_answer'
    | 'practice_start'
    | 'practice_complete'
    | 'handoff';
  label: string;
  intent?: Intent;
  /** 归属学生（登录时由服务端注入，用于教师端个人画像；演示种子数据无此字段） */
  userId?: string;
  createdAt: string;
}

// ———————————— 2.0 录音反馈标注（PRD 4.8） ————————————

/** 录音授权（PRD consents：用途/保存周期/查看范围/删除入口/不用于训练） */
export interface RecordingConsent {
  id: string;
  kind: 'practice_recording';
  /** 授权文案版本，便于追溯 */
  version: string;
  agreedAt: string;
  revokedAt?: string;
}

/** 录音资产（PRD media_assets：只存私有对象 key，不存公共 URL） */
export interface Recording {
  id: string;
  /** 归属学生（登录时由服务端注入，用于教师端个人画像） */
  userId?: string;
  /** 私有对象存储 key，访问时动态生成短期签名 URL */
  objectKey: string;
  /** 来源：practice=练习流程内录音（绑定练习或播音范本）；upload=学生自主上传音频直接分析 */
  source: 'practice' | 'upload';
  /** 关联练习（source=practice 且为技能练习时必有；与 scriptId 二选一） */
  exerciseId?: string;
  /** 关联播音范本（source=practice 且为范本朗读时必有；与 exerciseId 二选一） */
  scriptId?: string;
  /** 学生提供的朗读原文（自由上传可选；提供后分析会做吐字比对） */
  referenceText?: string;
  sessionId?: string;
  durationSec: number;
  sizeBytes: number;
  mime: string;
  createdAt: string;
  /** 默认创建后 30 天自动过期 */
  expiresAt: string;
  status: 'active' | 'deleted';
}

/** 反馈标注维度（播音规范训练线索，非评分、非医学结论） */
export type FeedbackDimension =
  | 'pace' // 节奏 / 语速
  | 'pause' // 停顿位置与分布
  | 'loudness' // 响度稳定与变化
  | 'pitch' // 音高轨迹与稳定
  | 'articulation'; // 吐字清晰度（基于转写比对）

export interface DimensionFeedback {
  dimension: FeedbackDimension;
  label: string;
  /** 实测值描述，如「212 字/分钟」 */
  measured: string;
  /** 播音规范参考区间（课程教学口径，仅作训练线索） */
  reference: string;
  /** good = 符合参考；attention = 建议下次聚焦（不构成评价） */
  status: 'good' | 'attention';
  /** 观察到的现象（一段具体描述） */
  note: string;
}

/** 浏览器端真实计算的声学特征（随分析请求上报） */
export interface AcousticFeatures {
  durationSec: number;
  /** 有声段时长（去除静音） */
  voicedSec: number;
  silenceRatio: number;
  pauseCount: number;
  longestPauseSec: number;
  /** 停顿位置（秒），用于和语义单元对照 */
  pauses: { start: number; duration: number }[];
  loudness: {
    meanDb: number;
    stdDb: number;
    /** p95 - p5 动态范围 */
    dynamicDb: number;
    /** 响度稳定性 0–1（越接近 1 越稳） */
    stability: number;
  };
  pitch: {
    medianHz: number;
    p10Hz: number;
    p90Hz: number;
    /** 变异系数，越小越稳 */
    cv: number;
    voicedFrameRatio: number;
  } | null;
}

/** 异步分析任务（PRD 4.8：异步队列、可离开页面、完成后提醒） */
export interface AnalysisTask {
  id: string;
  recordingId: string;
  /** 归属学生（继承自录音，用于报告归属） */
  userId?: string;
  /** 关联练习；自由上传音频的分析无此字段 */
  exerciseId?: string;
  /** 关联播音范本；范本朗读的分析带此字段 */
  scriptId?: string;
  sessionId?: string;
  status: 'queued' | 'processing' | 'done' | 'failed';
  /** 当前阶段说明，用于前端进度提示 */
  stage: string;
  createdAt: string;
  finishedAt?: string;
  error?: string;
}

/** 反馈报告（PRD feedback_reports：三段式 + 免责声明） */
export interface FeedbackReport {
  id: string;
  taskId: string;
  recordingId: string;
  /** 归属学生（继承自分析任务；演示种子报告无此字段） */
  userId?: string;
  /** 关联练习；自由上传音频的报告无此字段（exerciseTitle 为「自由上传音频」） */
  exerciseId?: string;
  /** 关联播音范本；范本朗读的报告带此字段（exerciseTitle 为范本标题） */
  scriptId?: string;
  exerciseTitle: string;
  /** 维度标注（依播音规范，逐维度实测 vs 参考） */
  dimensions: DimensionFeedback[];
  /** 观察到的现象（一段总结） */
  summary: string;
  /** 可能关联的训练点 */
  trainingPoints: string[];
  /** 下一次练习 */
  nextPractice: { text: string; exerciseId?: string };
  /** 转写文本（语音类练习） */
  transcript?: string;
  disclaimer: string;
  seen: boolean;
  createdAt: string;
}

/** SSE 事件协议（前端消费） */
export type StreamEvent =
  | {
      type: 'meta';
      conversationId: string;
      messageId: string;
      intent: Intent;
      confidence: number;
    }
  | { type: 'delta'; content: string }
  | { type: 'citations'; citations: Citation[] }
  | { type: 'actions'; actions: SuggestedAction[] }
  | { type: 'safety'; safety: SafetyInfo }
  | { type: 'done'; title: string }
  | { type: 'error'; message: string };

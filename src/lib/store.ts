import type {
  AnalysisTask,
  ChatMessage,
  Conversation,
  DimensionFeedback,
  FeedbackReport,
  HandoffTicket,
  Intent,
  PracticeSession,
  Recording,
  RecordingConsent,
  TrackEvent,
} from '@/lib/types';
import { randomUUID } from 'crypto';
import { classRoster } from '@/lib/data/class-roster';
import { exercises } from '@/lib/data/exercises';
import { broadcastScripts } from '@/lib/data/scripts';
import { knowledgeChunks } from '@/lib/data/knowledge';
import { softwareGuides } from '@/lib/data/software-guides';
import {
  dbDeleteReportsForRecording,
  dbInsertConsent,
  dbInsertContentItem,
  dbInsertConversation,
  dbInsertFeedbackReport,
  dbInsertHandoff,
  dbInsertMessage,
  dbInsertRecording,
  dbInsertTrackEvent,
  dbUpdateConversation,
  dbUpdateRecordingStatus,
  dbUpdateReportSeen,
  dbUpsertAnalysisTask,
  dbUpsertConsent,
  dbUpsertContentStatus,
  dbUpsertPracticeSession,
  type PersistedData,
} from '@/lib/persistence/sync';

/**
 * 服务端数据存储（4.8 起：PostgreSQL 长期化 + 进程内 write-through 缓存）
 * 前端一律通过 /api/* 访问，不在页面中硬编码业务数据。
 *
 * 读写模型：
 * - 读：全部走内存 Map（同步签名，调用点零改动）；
 * - 写：内存立即生效 + persist() 串行队列异步落库（失败仅记日志，不影响请求）；
 * - 启动：server.ts 在 listen 前调 initPersistence()（建表 + DB 全量加载回内存），
 *   listen 后后台 bootstrapRosterAndSeed()（名册账号补齐 + 首启动种子入库）。
 *
 * 注意：状态必须挂在 globalThis 单例上。Next.js dev 模式会按路由分别编译模块，
 * 普通模块级 Map 会产生多份实例（授权写进 A 实例、另一个路由读 B 实例导致 403）。
 */

/** 持久化写队列（挂 globalThis，dev 多模块实例共享同一串行队列） */
const globalForQueue = globalThis as unknown as {
  __cdauWriteQueue?: Promise<void>;
  __cdauSuspendPersist?: boolean;
};

/**
 * 串行持久化：内存写入已生效，DB 落库异步排队执行。
 * 失败只记日志不抛出——保证接口可用性；极端情况（进程崩溃）仅丢失队列尾部。
 * ensureSeed 期间挂起（种子由 bootstrap 经 insertSeedBatch 一次性批量入库，避免重复主键）。
 */
function persist(op: () => Promise<void>): void {
  if (globalForQueue.__cdauSuspendPersist) return;
  const q = (globalForQueue.__cdauWriteQueue ??= Promise.resolve());
  globalForQueue.__cdauWriteQueue = q.then(op).catch((e) => {
    console.error('[persist] 落库失败（内存已生效，重启后回退到最后成功写入点）:', e);
  });
}

interface SharedStore {
  conversations: Map<string, Conversation>;
  messages: Map<string, ChatMessage[]>;
  practiceSessions: Map<string, PracticeSession>;
  handoffTickets: Map<string, HandoffTicket>;
  events: TrackEvent[];
  consents: Map<string, RecordingConsent>;
  recordings: Map<string, Recording>;
  analysisTasks: Map<string, AnalysisTask>;
  feedbackReports: Map<string, FeedbackReport>;
  seeded: boolean;
  /** 持久化数据是否已装配（initPersistence 后成立） */
  hydrated?: boolean;
}

function createSharedStore(): SharedStore {
  return {
    conversations: new Map(),
    messages: new Map(),
    practiceSessions: new Map(),
    handoffTickets: new Map(),
    events: [],
    consents: new Map(),
    recordings: new Map(),
    analysisTasks: new Map(),
    feedbackReports: new Map(),
    seeded: false,
  };
}

const globalForStore = globalThis as unknown as { __cdauStore?: SharedStore };
const shared: SharedStore = (globalForStore.__cdauStore ??= createSharedStore());

const conversations = shared.conversations;
const messages = shared.messages;
const practiceSessions = shared.practiceSessions;
const handoffTickets = shared.handoffTickets;
const events = shared.events;

/** 学生演示档案（对应 PRD profiles，脱敏展示；姓名一律以当前登录用户为准，此处不再提供人名） */
export const demoProfile = {
  displayName: '同学',
  className: '播音 2501 班',
  courseName: '《语音与发声》2026 春季',
  streakDays: 6,
  weekPracticeCount: 4,
  totalPracticeCount: 23,
};

function iso(daysAgo: number, hour = 20): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, Math.floor(Math.random() * 50) + 5, 0, 0);
  return d.toISOString();
}

/**
 * 幂等种子：演示会话、练习历史与洞察事件 + 名册学生运行数据。
 * rosterIds：学号→当前环境 Supabase userId 映射（由 bootstrap 在名册账号补齐后传入；
 * 未传时退回名册文件中的 userId 字段，兼容脚本直跑场景）。
 * 仅写内存，不入库——种子入库由 bootstrap 经 insertSeedBatch 统一完成。
 */
export function ensureSeed(rosterIds?: Map<string, string>) {
  if (shared.seeded) return;
  shared.seeded = true;
  // 种子仅写内存：挂起 persist，入库由 bootstrap 的 insertSeedBatch 统一完成
  globalForQueue.__cdauSuspendPersist = true;

  // —— 演示会话（覆盖五类意图） ——
  const demoConvs: { title: string; scene: Intent; daysAgo: number }[] = [
    { title: '什么是共鸣？怎么感受它', scene: 'concept', daysAgo: 1 },
    { title: '普测软件录不到声音', scene: 'software', daysAgo: 2 },
    { title: '气息练习怎么安排', scene: 'practice', daysAgo: 3 },
  ];
  for (const c of demoConvs) {
    const id = randomUUID();
    conversations.set(id, {
      id,
      title: c.title,
      scene: c.scene,
      createdAt: iso(c.daysAgo, 19),
      updatedAt: iso(c.daysAgo, 20),
    });
  }

  // —— 练习历史（近 3 周，支撑学习日历） ——
  const history: { ex: string; daysAgo: number; seconds: number }[] = [
    { ex: 'breath-stable-5', daysAgo: 0, seconds: 300 },
    { ex: 'resonance-hum-3', daysAgo: 1, seconds: 180 },
    { ex: 'breath-stable-5', daysAgo: 2, seconds: 300 },
    { ex: 'articulation-lip-tongue', daysAgo: 2, seconds: 360 },
    { ex: 'rhythm-tone-flow', daysAgo: 4, seconds: 480 },
    { ex: 'breath-quick-slow', daysAgo: 5, seconds: 240 },
    { ex: 'breath-stable-5', daysAgo: 6, seconds: 300 },
    { ex: 'resonance-oral-open', daysAgo: 8, seconds: 300 },
    { ex: 'articulation-lip-tongue', daysAgo: 9, seconds: 340 },
    { ex: 'breath-stable-5', daysAgo: 11, seconds: 300 },
    { ex: 'rhythm-tone-flow', daysAgo: 13, seconds: 420 },
    { ex: 'resonance-hum-3', daysAgo: 15, seconds: 180 },
    { ex: 'breath-stable-5', daysAgo: 17, seconds: 280 },
    { ex: 'articulation-lip-tongue', daysAgo: 19, seconds: 360 },
  ];
  history.forEach((h, i) => {
    const id = randomUUID();
    practiceSessions.set(id, {
      id,
      exerciseId: h.ex,
      status: 'completed',
      startedAt: iso(h.daysAgo, 8),
      completedAt: iso(h.daysAgo, 8),
      practicedSeconds: h.seconds,
      nextFocus:
        i % 3 === 0 ? '呼气后半段再稳一点' : i % 3 === 1 ? '保持声音位置' : '字头再清晰一点',
    });
  });

  // —— 洞察事件（教师端聚合） ——
  const eventSeeds: { type: TrackEvent['type']; label: string; intent?: Intent; n: number; spread: number }[] = [
    { type: 'question', label: '什么是共鸣', intent: 'concept', n: 18, spread: 7 },
    { type: 'question', label: '普测软件录不到声音', intent: 'software', n: 14, spread: 6 },
    { type: 'question', label: '气息不稳怎么办', intent: 'concept', n: 11, spread: 6 },
    { type: 'question', label: '每天练多久合适', intent: 'practice', n: 9, spread: 5 },
    { type: 'question', label: '一开口就紧张', intent: 'companion', n: 7, spread: 5 },
    { type: 'question', label: '吐字不清怎么练', intent: 'practice', n: 6, spread: 4 },
    { type: 'no_answer', label: '普测报名截止时间', n: 4, spread: 4 },
    { type: 'no_answer', label: '机房周末开放时间', n: 3, spread: 3 },
    { type: 'no_answer', label: '嗓音嘶哑两周要不要紧', n: 2, spread: 2 },
  ];
  for (const e of eventSeeds) {
    for (let i = 0; i < e.n; i++) {
      events.push({
        id: randomUUID(),
        type: e.type,
        label: e.label,
        intent: e.intent,
        createdAt: iso(Math.floor(Math.random() * e.spread), 10 + (i % 10)),
      });
    }
  }

  // —— 演示反馈报告（近一周，支撑教师端班级雷达图；无 userId，不归属具体学生） ——
  const dim = (
    dimension: DimensionFeedback['dimension'],
    label: string,
    measured: string,
    reference: string,
    status: 'good' | 'attention',
    note: string,
  ): DimensionFeedback => ({ dimension, label, measured, reference, status, note });

  const reportSeeds: {
    exerciseId?: string;
    scriptId?: string;
    title: string;
    daysAgo: number;
    dimensions: DimensionFeedback[];
    summary: string;
    points: string[];
    nextText: string;
  }[] = [
    {
      exerciseId: 'articulation-lip-tongue',
      title: '唇舌力度与吐字',
      daysAgo: 1,
      dimensions: [
        dim('pace', '语速节奏', '238 字/分钟', '180–260 字/分钟', 'good', '语速落在参考区间内，推进平稳。'),
        dim('pause', '停顿分布', '最长 0.9s', '单处 ≤1.5s', 'good', '停顿位置基本落在语义边界。'),
        dim('loudness', '响度稳定', '稳定性 0.81', '≥0.7', 'good', '输出整体平稳。'),
        dim('pitch', '音高控制', 'cv 0.18', '≤0.15', 'attention', '音高波动略大，句尾有下坠。'),
        dim('articulation', '吐字清晰', '一致率 84%', '≥90%', 'attention', '“z/c/s”与“zh/ch/sh”有互换，字头力度不足。'),
      ],
      summary: '整体节奏平稳，吐字环节平翘舌有混淆，是本次最值得关注的训练点。',
      points: ['平翘舌对比词分组练', '字头夸张慢读'],
      nextText: '回到绕口令慢速版，先求准再求快。',
    },
    {
      exerciseId: 'rhythm-tone-flow',
      title: '语调流动训练',
      daysAgo: 2,
      dimensions: [
        dim('pace', '语速节奏', '312 字/分钟', '180–260 字/分钟', 'attention', '语速偏快，信息密度高的句子尤其明显。'),
        dim('pause', '停顿分布', '最长 1.1s', '单处 ≤1.5s', 'good', '停顿位置合理。'),
        dim('loudness', '响度稳定', '稳定性 0.78', '≥0.7', 'good', '响度输出平稳。'),
        dim('pitch', '音高控制', 'cv 0.19', '≤0.15', 'attention', '语调起伏偏大，陈述句尾音上扬。'),
        dim('articulation', '吐字清晰', '一致率 93%', '≥90%', 'good', '吐字清晰度达标。'),
      ],
      summary: '表达欲强、语速偏快，语调变化活跃但陈述句需要收住。',
      points: ['快句慢读打拍子', '陈述句尾音下沉'],
      nextText: '用节拍器按 220 字/分钟跟读一遍。',
    },
    {
      scriptId: 'news-campus-morning',
      title: '校园早间新闻一则',
      daysAgo: 3,
      dimensions: [
        dim('pace', '语速节奏', '286 字/分钟', '180–260 字/分钟', 'attention', '新闻语速略快，导语之后没有明显换挡。'),
        dim('pause', '停顿分布', '最长 1.2s', '单处 ≤1.5s', 'good', '停顿落在标点上。'),
        dim('loudness', '响度稳定', '稳定性 0.83', '≥0.7', 'good', '播报状态稳定。'),
        dim('pitch', '音高控制', 'cv 0.13', '≤0.15', 'good', '音高平稳，符合新闻语态。'),
        dim('articulation', '吐字清晰', '一致率 86%', '≥90%', 'attention', '数字与专有名词处有吞字。'),
      ],
      summary: '新闻语态初具模样，语速与数字读法是下一步焦点。',
      points: ['数字重音提前标记', '导语与主体间换挡'],
      nextText: '再录一遍，把三处数字读满。',
    },
    {
      exerciseId: 'breath-stable-5',
      title: '气息稳定 5 分钟',
      daysAgo: 4,
      dimensions: [
        dim('loudness', '响度稳定', '稳定性 0.86', '≥0.7', 'good', '匀速呼气输出平稳，后半段无明显衰减。'),
      ],
      summary: '气息支撑稳定，呼气曲线平直。',
      points: ['保持当前练习节奏'],
      nextText: '可进阶到快吸慢呼。',
    },
    {
      scriptId: 'literary-spring-river',
      title: '散文《春》节选',
      daysAgo: 5,
      dimensions: [
        dim('pace', '语速节奏', '205 字/分钟', '180–260 字/分钟', 'good', '散文节奏舒展。'),
        dim('pause', '停顿分布', '最长 2.1s', '单处 ≤1.5s', 'attention', '两处停顿偏长，情绪留白过度影响连贯。'),
        dim('loudness', '响度稳定', '稳定性 0.74', '≥0.7', 'good', '响度自然。'),
        dim('pitch', '音高控制', 'cv 0.14', '≤0.15', 'good', '音高变化贴合意境。'),
        dim('articulation', '吐字清晰', '一致率 91%', '≥90%', 'good', '吐字清晰。'),
      ],
      summary: '文艺稿件的情感表达到位，停顿尺度需要收一点。',
      points: ['停顿心里默数 1.5s', '排比句连贯推进'],
      nextText: '跟示范音频比对停顿位置再录一次。',
    },
    {
      exerciseId: 'resonance-hum-3',
      title: '哼鸣共鸣 3 分钟',
      daysAgo: 6,
      dimensions: [
        dim('loudness', '响度稳定', '稳定性 0.62', '≥0.7', 'attention', '哼鸣中段响度下滑，位置有掉。'),
      ],
      summary: '共鸣位置保持不稳定，中段有松懈。',
      points: ['手扶颧骨感受振动位置'],
      nextText: '缩短到 2 分钟，分段保质量。',
    },
  ];

  for (const r of reportSeeds) {
    const report = createFeedbackReport({
      taskId: randomUUID(),
      recordingId: randomUUID(),
      exerciseId: r.exerciseId,
      scriptId: r.scriptId,
      exerciseTitle: r.title,
      dimensions: r.dimensions,
      summary: r.summary,
      trainingPoints: r.points,
      nextPractice: { text: r.nextText, exerciseId: r.exerciseId },
      disclaimer:
        '以上反馈来自本次录音的客观测量，仅用于课程练习参考，不构成能力评价或医学结论。',
    });
    // 演示报告：时间覆盖近一周、标记已读（不占用学生的未读反馈铃铛）
    feedbackReports.set(report.id, {
      ...report,
      createdAt: iso(r.daysAgo, 15),
      seen: true,
    });
  }

  // —— 24 级本科 1–3 班学生运行数据（名册经 scripts/import-students.ts 绑定账号后生效） ——
  // 确定性随机（学号 hash 作种子）：同一学生多次部署轨迹一致；水平值 level 让个体雷达图有真实差异
  const hashSeed = (s: string): number => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  const mulberry32 = (a: number) => () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const questionPool: { label: string; intent: Intent }[] = [
    { label: '什么是共鸣', intent: 'concept' },
    { label: '胸腹联合呼吸怎么找感觉', intent: 'concept' },
    { label: '普测软件录不到声音', intent: 'software' },
    { label: '气息不稳怎么办', intent: 'concept' },
    { label: '每天练多久合适', intent: 'practice' },
    { label: '一开口就紧张', intent: 'companion' },
    { label: '吐字不清怎么练', intent: 'practice' },
    { label: '平翘舌总是分不清', intent: 'practice' },
    { label: '声音发虚怎么改善', intent: 'concept' },
    { label: '朗读时重音怎么找', intent: 'practice' },
    { label: '喉部放松怎么做', intent: 'practice' },
    { label: '考前一周怎么安排练习', intent: 'practice' },
  ];

  const sessionExercisePool = [
    'breath-stable-5', 'resonance-hum-3', 'articulation-lip-tongue',
    'rhythm-tone-flow', 'breath-quick-slow', 'resonance-oral-open',
    'breath-count-gourd', 'breath-huanqi-5', 'articulation-kouqiang-cao',
    'articulation-zaohuxing-5', 'articulation-nl-5', 'articulation-pingqiao-5',
    'rhythm-sisheng-5', 'rhythm-biandiao-5', 'rhythm-qingsheng-erhua-5',
    'rhythm-langdu-8', 'rhythm-shuohua-8', 'resonance-qipao-3',
    'resonance-xiongqiang-5', 'breath-qingshengqi-8',
  ];

  // 报告池：固定文本练习/范本出五维；无文本练习（哼鸣/口部操等）只出响度维
  const textReportPool: { exerciseId?: string; scriptId?: string; title: string }[] = [
    { exerciseId: 'articulation-lip-tongue', title: '唇舌力度与慢速绕口令 6 分钟' },
    { exerciseId: 'articulation-pingqiao-5', title: '平翘舌辨正特训' },
    { exerciseId: 'articulation-nl-5', title: 'n/l 辨正特训' },
    { exerciseId: 'articulation-zaohuxing-5', title: '吐字归音·枣核形' },
    { exerciseId: 'rhythm-tone-flow', title: '意群停顿与重音朗读 8 分钟' },
    { exerciseId: 'rhythm-langdu-8', title: '朗读停连与重音设计' },
    { exerciseId: 'rhythm-sisheng-5', title: '声调夸张训练' },
    { exerciseId: 'breath-stable-5', title: '气息稳定 5 分钟' },
    { scriptId: 'news-campus-morning', title: '校园早间新闻一则' },
    { scriptId: 'news-expo-brief', title: '文化展会消息' },
    { scriptId: 'literary-spring-river', title: '散文《春》节选' },
    { scriptId: 'hosting-arts-evening', title: '校园文艺晚会开场白' },
    { scriptId: 'commercial-tea-ad', title: '茶饮品牌广告' },
  ];
  const breathReportPool: { exerciseId: string; title: string }[] = [
    { exerciseId: 'resonance-hum-3', title: '哼鸣找共鸣 3 分钟' },
    { exerciseId: 'breath-quick-slow', title: '快吸慢呼 4 分钟' },
    { exerciseId: 'articulation-kouqiang-cao', title: '口部操：唤醒唇舌' },
    { exerciseId: 'resonance-qipao-3', title: '气泡音放松喉部' },
    { exerciseId: 'resonance-xiongqiang-5', title: '胸腔共鸣体验' },
  ];

  const focusAdvice: Record<string, { point: string; next: string }> = {
    pace: { point: '打拍子控制语速', next: '用节拍器按 220 字/分钟跟读一遍。' },
    pause: { point: '在稿上提前标出停顿位置', next: '跟示范音频比对停顿位置，再录一次。' },
    loudness: { point: '气息支撑延长练习', next: '先做 3 分钟气息稳定，再录一遍。' },
    pitch: { point: '陈述句尾音收住下沉', next: '单独练句尾收音，再整体录一遍。' },
    articulation: { point: '对比词分组慢练', next: '回到绕口令慢速版，先求准再求快。' },
  };

  for (const stu of classRoster) {
    // 归属以当前环境真实账号为准（名册文件 userId 仅为 dev 参考值）
    const uid = rosterIds?.get(stu.studentNo) ?? stu.userId;
    if (!uid) continue;
    const rand = mulberry32(hashSeed(stu.studentNo));
    const level = 0.55 + rand() * 0.4;
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
    const daysAgo = () => Math.floor(rand() * 27);
    const hourOf = () => 8 + Math.floor(rand() * 12);

    // 提问（1–7 条）
    const questionCount = 1 + Math.floor(rand() * 7);
    for (let i = 0; i < questionCount; i++) {
      const q = pick(questionPool);
      events.push({
        id: randomUUID(),
        type: 'question',
        label: q.label,
        intent: q.intent,
        createdAt: iso(daysAgo(), hourOf()),
        userId: uid,
      });
    }

    // 练习（1–6 次，约 85% 完成）
    const sessionCount = 1 + Math.floor(rand() * 6);
    for (let i = 0; i < sessionCount; i++) {
      const d = daysAgo();
      const h = hourOf();
      const done = rand() < 0.85;
      const id = randomUUID();
      practiceSessions.set(id, {
        id,
        exerciseId: pick(sessionExercisePool),
        status: done ? 'completed' : 'in_progress',
        startedAt: iso(d, h),
        completedAt: done ? iso(d, h) : undefined,
        practicedSeconds: 120 + Math.floor(rand() * 420),
        nextFocus: pick([
          '字头再清晰一点',
          '呼气后半段再稳一点',
          '保持声音位置',
          '停顿再干脆一点',
          '句尾不要往下掉',
        ]),
        userId: uid,
      });
    }

    // 录音反馈报告（每生 1–4 份，配套占位录音与分析任务：教师端个人画像各项数据必有展示）
    {
      const genPace = (): DimensionFeedback => {
        const good = rand() < level;
        const v = good
          ? 190 + Math.floor(rand() * 60)
          : rand() < 0.7
            ? 265 + Math.floor(rand() * 55)
            : 150 + Math.floor(rand() * 25);
        return dim(
          'pace', '语速节奏', `${v} 字/分钟`, '180–260 字/分钟',
          good ? 'good' : 'attention',
          good
            ? pick(['语速落在参考区间内，推进平稳。', '节奏控制得当，听感舒适。'])
            : v > 260
              ? '语速偏快，信息密度高的句子尤其明显。'
              : '语速偏慢，推进感不足。',
        );
      };
      const genPause = (): DimensionFeedback => {
        const good = rand() < level;
        const v = good ? 0.6 + rand() * 0.8 : 1.6 + rand() * 0.8;
        return dim(
          'pause', '停顿分布', `最长 ${v.toFixed(1)}s`, '单处 ≤1.5s',
          good ? 'good' : 'attention',
          good ? '停顿位置基本落在语义边界。' : '有停顿偏长，连贯性受影响。',
        );
      };
      const genLoudness = (): DimensionFeedback => {
        const good = rand() < level;
        const v = good ? 0.72 + rand() * 0.2 : 0.55 + rand() * 0.13;
        return dim(
          'loudness', '响度稳定', `稳定性 ${v.toFixed(2)}`, '≥0.7',
          good ? 'good' : 'attention',
          good ? '输出整体平稳。' : '中后段响度有下滑，气息支撑不足。',
        );
      };
      const genPitch = (): DimensionFeedback => {
        const good = rand() < level;
        const v = good ? 0.08 + rand() * 0.06 : 0.16 + rand() * 0.07;
        return dim(
          'pitch', '音高控制', `cv ${v.toFixed(2)}`, '≤0.15',
          good ? 'good' : 'attention',
          good ? '音高变化贴合语意。' : '音高波动偏大，句尾有下坠。',
        );
      };
      const genArticulation = (): DimensionFeedback => {
        const good = rand() < level;
        const v = good ? 90 + Math.floor(rand() * 8) : 76 + Math.floor(rand() * 12);
        return dim(
          'articulation', '吐字清晰', `一致率 ${v}%`, '≥90%',
          good ? 'good' : 'attention',
          good ? '吐字清晰度达标。' : '声母有混淆，字头力度不足。',
        );
      };

      const reportCount = 1 + Math.floor(rand() * 4);
      for (let i = 0; i < reportCount; i++) {
        const withText = rand() < 0.75;
        const target = withText ? pick(textReportPool) : pick(breathReportPool);
        const scriptId = 'scriptId' in target ? target.scriptId : undefined;
        const dims: DimensionFeedback[] = withText
          ? [genPace(), genPause(), genLoudness(), genPitch(), genArticulation()]
          : [genLoudness()];
        const attentionDims = dims.filter((d) => d.status === 'attention');
        const weakest = attentionDims[0];
        const createdAt = iso(daysAgo(), 13 + Math.floor(rand() * 8));
        const durationSec = 30 + Math.floor(rand() * 150);
        // 占位录音（无真实存储文件，仅让录音计数/数据关系自洽）与已完成分析任务
        const recordingId = randomUUID();
        recordings.set(recordingId, {
          id: recordingId,
          userId: uid,
          objectKey: `seed/${recordingId}.wav`,
          source: 'practice',
          exerciseId: target.exerciseId,
          scriptId,
          durationSec,
          sizeBytes: durationSec * 32000,
          mime: 'audio/wav',
          createdAt,
          expiresAt: new Date(
            new Date(createdAt).getTime() + RECORDING_TTL_DAYS * 24 * 3600 * 1000,
          ).toISOString(),
          status: 'active',
        });
        const taskId = randomUUID();
        analysisTasks.set(taskId, {
          id: taskId,
          recordingId,
          userId: uid,
          exerciseId: target.exerciseId,
          scriptId,
          status: 'done',
          stage: '已完成',
          createdAt,
          finishedAt: createdAt,
        });
        const report = createFeedbackReport({
          taskId,
          recordingId,
          exerciseId: target.exerciseId,
          scriptId,
          exerciseTitle: target.title,
          dimensions: dims,
          summary:
            attentionDims.length === 0
              ? '各维度表现稳定，保持当前练习节奏。'
              : `本次${attentionDims.map((d) => d.label).join('、')}还有提升空间，其余维度表现稳定。`,
          trainingPoints: attentionDims.length === 0
            ? ['保持当前练习节奏', '可尝试进阶稿件']
            : attentionDims.slice(0, 2).map((d) => focusAdvice[d.dimension].point),
          nextPractice: {
            text: weakest
              ? focusAdvice[weakest.dimension].next
              : '保持每周 3 次练习节奏，下周尝试进阶内容。',
            exerciseId: target.exerciseId,
          },
          disclaimer:
            '以上反馈来自本次录音的客观测量，仅用于课程练习参考，不构成能力评价或医学结论。',
        });
        feedbackReports.set(report.id, {
          ...report,
          createdAt,
          seen: rand() < 0.7,
          userId: uid,
        });
      }
    }
  }

  // —— 待处理转人工 ——
  const tickets: { summary: string; type: HandoffTicket['type']; daysAgo: number; status: HandoffTicket['status'] }[] = [
    { summary: '机房电脑录音无声，已完成全部排查仍失败', type: 'software', daysAgo: 1, status: 'pending' },
    { summary: '导出成绩单 PDF 打不开，换浏览器无效', type: 'software', daysAgo: 2, status: 'pending' },
    { summary: '希望补充「命题说话」专项练习', type: 'content', daysAgo: 3, status: 'processing' },
  ];
  for (const t of tickets) {
    const id = randomUUID();
    handoffTickets.set(id, {
      id,
      type: t.type,
      summary: t.summary,
      context: {},
      status: t.status,
      createdAt: iso(t.daysAgo, 16),
    });
  }

  // 种子完成：恢复 persist（种子入库由 bootstrap 的 insertSeedBatch 统一完成）
  globalForQueue.__cdauSuspendPersist = false;
}

// ———————————— Conversations ————————————

export function createConversation(scene: Intent, firstMessage: string): Conversation {
  const id = randomUUID();
  const conv: Conversation = {
    id,
    title: firstMessage.slice(0, 24) || '新的对话',
    scene,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  conversations.set(id, conv);
  messages.set(id, []);
  persist(() => dbInsertConversation(conv));
  return conv;
}

export function listConversations(): Conversation[] {
  return Array.from(conversations.values()).sort((a, b) =>
    b.updatedAt.localeCompare(a.updatedAt),
  );
}

export function getConversation(id: string): Conversation | undefined {
  return conversations.get(id);
}

export function getMessages(conversationId: string): ChatMessage[] {
  return messages.get(conversationId) ?? [];
}

export function appendMessage(
  conversationId: string,
  msg: Omit<ChatMessage, 'id' | 'conversationId' | 'createdAt'>,
): ChatMessage {
  const full: ChatMessage = {
    ...msg,
    id: randomUUID(),
    conversationId,
    createdAt: new Date().toISOString(),
  };
  const list = messages.get(conversationId) ?? [];
  list.push(full);
  messages.set(conversationId, list);
  const conv = conversations.get(conversationId);
  if (conv) conv.updatedAt = new Date().toISOString();
  persist(async () => {
    await dbInsertMessage(full);
    if (conv) await dbUpdateConversation(conversationId, { updated_at: conv.updatedAt });
  });
  return full;
}

// ———————————— Practice Sessions ————————————

export function createPracticeSession(
  exerciseId: string,
  userId?: string,
): PracticeSession {
  const id = randomUUID();
  const session: PracticeSession = {
    id,
    exerciseId,
    userId,
    status: 'in_progress',
    startedAt: new Date().toISOString(),
    practicedSeconds: 0,
  };
  practiceSessions.set(id, session);
  persist(() => dbUpsertPracticeSession(session));
  return session;
}

export function updatePracticeSession(
  id: string,
  patch: Partial<PracticeSession>,
): PracticeSession | undefined {
  const s = practiceSessions.get(id);
  if (!s) return undefined;
  const next = { ...s, ...patch };
  practiceSessions.set(id, next);
  persist(() => dbUpsertPracticeSession(next));
  return next;
}

export function listPracticeSessions(): PracticeSession[] {
  return Array.from(practiceSessions.values()).sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  );
}

// ———————————— Handoffs & Events ————————————

export function createHandoffTicket(
  data: Pick<HandoffTicket, 'type' | 'summary' | 'context'>,
): HandoffTicket {
  const id = randomUUID();
  const ticket: HandoffTicket = {
    id,
    ...data,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  handoffTickets.set(id, ticket);
  persist(() => dbInsertHandoff(ticket));
  return ticket;
}

export function listHandoffTickets(): HandoffTicket[] {
  return Array.from(handoffTickets.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function trackEvent(
  type: TrackEvent['type'],
  label: string,
  intent?: Intent,
  userId?: string,
): void {
  const event: TrackEvent = {
    id: randomUUID(),
    type,
    label,
    intent,
    userId,
    createdAt: new Date().toISOString(),
  };
  events.push(event);
  persist(() => dbInsertTrackEvent(event));
}

export function listEvents(): TrackEvent[] {
  return events;
}

// ———————————— 2.0 录音授权 / 录音资产 / 分析任务 / 反馈报告 ————————————

const consents = shared.consents;
const recordings = shared.recordings;
const analysisTasks = shared.analysisTasks;
const feedbackReports = shared.feedbackReports;

/** 授权文案版本（PRD 4.8：展示用途、保存时长、删除入口并获得明确同意） */
export const CONSENT_VERSION = 'recording-consent-v1';
/** 原始录音私有保存 30 天 */
export const RECORDING_TTL_DAYS = 30;

export function getActiveConsent(): RecordingConsent | undefined {
  return Array.from(consents.values()).find(
    (c) => c.kind === 'practice_recording' && !c.revokedAt,
  );
}

export function createConsent(): RecordingConsent {
  const consent: RecordingConsent = {
    id: randomUUID(),
    kind: 'practice_recording',
    version: CONSENT_VERSION,
    agreedAt: new Date().toISOString(),
  };
  consents.set(consent.id, consent);
  persist(() => dbInsertConsent(consent));
  return consent;
}

/** 撤回授权：记录撤回时间；存量录音由调用方删除 */
export function revokeConsent(): RecordingConsent | undefined {
  const active = getActiveConsent();
  if (!active) return undefined;
  active.revokedAt = new Date().toISOString();
  consents.set(active.id, active);
  persist(() => dbUpsertConsent(active));
  return active;
}

export function createRecording(
  data: Pick<
    Recording,
    | 'objectKey'
    | 'source'
    | 'exerciseId'
    | 'scriptId'
    | 'referenceText'
    | 'sessionId'
    | 'durationSec'
    | 'sizeBytes'
    | 'mime'
    | 'userId'
  >,
): Recording {
  const now = Date.now();
  const recording: Recording = {
    id: randomUUID(),
    ...data,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + RECORDING_TTL_DAYS * 24 * 3600 * 1000).toISOString(),
    status: 'active',
  };
  recordings.set(recording.id, recording);
  persist(() => dbInsertRecording(recording));
  return recording;
}

export function getRecording(id: string): Recording | undefined {
  const r = recordings.get(id);
  return r && r.status === 'active' ? r : undefined;
}

export function markRecordingDeleted(id: string): void {
  const r = recordings.get(id);
  if (r) {
    r.status = 'deleted';
    recordings.set(id, r);
    persist(() => dbUpdateRecordingStatus(id, 'deleted'));
  }
}

export function listRecordings(): Recording[] {
  return Array.from(recordings.values())
    .filter((r) => r.status === 'active')
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createAnalysisTask(
  data: Pick<
    AnalysisTask,
    'recordingId' | 'exerciseId' | 'scriptId' | 'sessionId' | 'userId'
  >,
): AnalysisTask {
  const task: AnalysisTask = {
    id: randomUUID(),
    ...data,
    status: 'queued',
    stage: '排队中',
    createdAt: new Date().toISOString(),
  };
  analysisTasks.set(task.id, task);
  persist(() => dbUpsertAnalysisTask(task));
  return task;
}

export function updateAnalysisTask(
  id: string,
  patch: Partial<AnalysisTask>,
): AnalysisTask | undefined {
  const t = analysisTasks.get(id);
  if (!t) return undefined;
  const next = { ...t, ...patch };
  analysisTasks.set(id, next);
  persist(() => dbUpsertAnalysisTask(next));
  return next;
}

export function getAnalysisTask(id: string): AnalysisTask | undefined {
  return analysisTasks.get(id);
}

export function listAnalysisTasks(): AnalysisTask[] {
  return Array.from(analysisTasks.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function createFeedbackReport(
  data: Omit<FeedbackReport, 'id' | 'createdAt' | 'seen'>,
): FeedbackReport {
  const report: FeedbackReport = {
    ...data,
    id: randomUUID(),
    seen: false,
    createdAt: new Date().toISOString(),
  };
  feedbackReports.set(report.id, report);
  persist(() => dbInsertFeedbackReport(report));
  return report;
}

export function getFeedbackReportByTask(taskId: string): FeedbackReport | undefined {
  return Array.from(feedbackReports.values()).find((r) => r.taskId === taskId);
}

export function listFeedbackReports(): FeedbackReport[] {
  return Array.from(feedbackReports.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function countUnseenReports(userId?: string): number {
  return Array.from(feedbackReports.values()).filter(
    (r) => !r.seen && (userId ? r.userId === userId : !r.userId),
  ).length;
}

/**
 * 学生端数据归属过滤（4.7 班级名册导入后必须有，否则学生互相可见）：
 * 登录学生仅见本人归属数据；未登录仅见无归属演示数据。
 * 教师端聚合（insights/学生画像）走全量列表，不经此函数。
 */
export function visibleToStudent<T extends { userId?: string }>(items: T[], userId?: string): T[] {
  return items.filter((it) => (userId ? it.userId === userId : !it.userId));
}

export function markReportSeen(id: string): void {
  const r = feedbackReports.get(id);
  if (r) {
    r.seen = true;
    feedbackReports.set(id, r);
    persist(() => dbUpdateReportSeen(id, true));
  }
}

export function deleteReportsForRecording(recordingId: string): void {
  let removed = false;
  for (const [id, r] of feedbackReports) {
    if (r.recordingId === recordingId) {
      feedbackReports.delete(id);
      removed = true;
    }
  }
  if (removed) persist(() => dbDeleteReportsForRecording(recordingId));
}

// ———————————— 持久化装配（由 bootstrap 调用） ————————————

/** 是否已加载过持久化数据（initPersistence 后成立；供诊断/测试） */
export function isHydrated(): boolean {
  return shared.hydrated === true;
}

/**
 * 启动装配：把 DB 全量数据载入内存，并把教师自建内容/发布状态覆盖合并进静态数据数组。
 * 仅在服务启动时调用一次（initPersistence）。
 */
export function hydrateFromDb(data: PersistedData): void {
  if (shared.hydrated) return;
  shared.hydrated = true;

  for (const c of data.conversations) conversations.set(c.id, c);
  const msgByConv = new Map<string, ChatMessage[]>();
  for (const m of data.messages) {
    const list = msgByConv.get(m.conversationId) ?? [];
    list.push(m);
    msgByConv.set(m.conversationId, list);
  }
  for (const [convId, list] of msgByConv) messages.set(convId, list);
  for (const s of data.practiceSessions) practiceSessions.set(s.id, s);
  for (const e of data.trackEvents) events.push(e);
  for (const t of data.handoffTickets) handoffTickets.set(t.id, t);
  for (const c of data.consents) consents.set(c.id, c);
  for (const r of data.recordings) recordings.set(r.id, r);
  for (const t of data.analysisTasks) analysisTasks.set(t.id, t);
  for (const r of data.feedbackReports) feedbackReports.set(r.id, r);

  applyContentOverrides(data.contentItems, data.contentStatuses);
}

/**
 * 把教师自建内容（content_items）与发布状态覆盖（content_status）合并进静态数据数组。
 * 仅在 hydrateFromDb 中调用一次；幂等（按 id 去重）。
 */
function applyContentOverrides(
  contentItems: { kind: string; item: Record<string, unknown> }[],
  contentStatuses: { kind: string; itemId: string; status: string }[],
): void {
  for (const { kind, item } of contentItems) {
    if (kind === 'exercise') {
      const ex = item as unknown as (typeof exercises)[number];
      if (ex?.id && !exercises.some((e) => e.id === ex.id)) exercises.push(ex);
    } else if (kind === 'script') {
      const sc = item as unknown as (typeof broadcastScripts)[number];
      if (sc?.id && !broadcastScripts.some((s) => s.id === sc.id)) broadcastScripts.push(sc);
    }
  }
  for (const { kind, itemId, status } of contentStatuses) {
    const s = status as 'draft' | 'published' | 'archived';
    if (kind === 'chunk') {
      const c = knowledgeChunks.find((x) => x.id === itemId);
      if (c) c.status = s;
    } else if (kind === 'exercise') {
      const e = exercises.find((x) => x.id === itemId);
      if (e) e.status = s;
    } else if (kind === 'script') {
      const sc = broadcastScripts.find((x) => x.id === itemId);
      if (sc) sc.status = s;
    } else if (kind === 'guide') {
      const g = softwareGuides.find((x) => x.id === itemId);
      if (g) g.status = s;
    }
  }
}

/** 教师自建内容（练习/范本）落库——路由在 push 进静态数组后调用 */
export function persistContentItem(kind: 'exercise' | 'script', item: Record<string, unknown>): void {
  persist(() => dbInsertContentItem(kind, item));
}

/** 内容发布状态变更（发布/归档）落库——teacher/knowledge PATCH 调用 */
export function persistContentStatus(
  kind: 'chunk' | 'exercise' | 'script' | 'guide',
  itemId: string,
  status: string,
): void {
  persist(() => dbUpsertContentStatus(kind, itemId, status));
}

/** 种子数据快照（bootstrap 在 ensureSeed 后取快照批量入库） */
export function snapshotSeed(): {
  conversations: Conversation[];
  messages: ChatMessage[];
  practiceSessions: PracticeSession[];
  trackEvents: TrackEvent[];
  handoffTickets: HandoffTicket[];
  recordings: Recording[];
  analysisTasks: AnalysisTask[];
  feedbackReports: FeedbackReport[];
} {
  return {
    conversations: Array.from(conversations.values()),
    messages: Array.from(messages.values()).flat(),
    practiceSessions: Array.from(practiceSessions.values()),
    trackEvents: [...events],
    handoffTickets: Array.from(handoffTickets.values()),
    recordings: Array.from(recordings.values()),
    analysisTasks: Array.from(analysisTasks.values()),
    feedbackReports: Array.from(feedbackReports.values()),
  };
}

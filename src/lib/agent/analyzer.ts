/**
 * 练习录音分析引擎（2.0，PRD 4.8）
 * 流水线：读取录音 → ASR 转写 → 汇总声学测量 → LLM 按播音规范 rubric 生成标注反馈。
 * 原则：
 * - 只输出可解释的训练信号，不做医学判断、不给权威评分；
 * - 反馈结构为「观察到的现象 — 可能关联的训练点 — 下一次练习」三段式；
 * - 维度标注必须引用真实测量值，禁止编造「听到了」数据之外的内容。
 */
import { ASRClient, Config, LLMClient } from 'coze-coding-dev-sdk';
import type {
  AcousticFeatures,
  AnalysisTask,
  DimensionFeedback,
  FeedbackReport,
  Recording,
} from '@/lib/types';
import { getExerciseById, listPublishedExercises } from '@/lib/data/exercises';
import { getScript, scriptCategories } from '@/lib/data/scripts';
import { getStorage } from '@/lib/storage';
import {
  createFeedbackReport,
  updateAnalysisTask,
} from '@/lib/store';

const DISCLAIMER = '以上反馈来自本次录音的客观测量，仅用于课程练习参考，不构成能力评价或医学结论。';

/** 播音教学参考口径（课程教学规范，作为训练线索而非评分线） */
const RUBRIC = `
【播音发声教学参考区间（仅作训练线索）】
- 语速：朗读类练习参考 180–260 字/分钟；低于 160 偏慢、高于 300 偏快。
- 停顿：单处停顿不宜超过约 1.5 秒，应落在标点或语义单元边界；频繁的小碎停顿往往和气息支撑或视读熟练度有关。
- 响度：稳定性（0–1）≥ 0.7 为输出平稳；动态范围约 6–15 dB 较为自然，全程几乎无变化容易显得平。
- 音高：变异系数（cv）≤ 0.15 为平稳；中位音高应处于说话者自然舒适音域，不刻意拔高或压低。
- 吐字（仅固定文本练习）：转写与标准练习文本的一致率 ≥ 90% 视为清晰参考线；丢字、替换字集中的位置就是下次要盯的字头字尾。
- 纯气息/哼鸣类练习（无语音内容）：只看响度稳定性与有效发声时长，不涉及语速、停顿与吐字。`;

const FEEDBACK_PROMPT = `你是「小麦」的声音训练反馈生成器，服务成都艺术职业大学《语音与发声》课程。
你的唯一任务：把一次练习录音的【客观声学测量】转写成符合播音教学规范的训练反馈标注。

严格要求：
1. 只能基于提供的测量数据与转写文本下结论，禁止编造没有数据支撑的听感描述。
2. 这是训练线索，不是评分、不是排名、不是医学结论。禁止使用百分制/等级分，禁止任何医学表述（如声带、病变、健康诊断）。
3. 每个维度输出：measured（实测值，直接引用给出的数字）、reference（参考区间，使用下方教学口径原文）、status（good=符合参考 / attention=建议下次聚焦，不构成评价）、note（观察到的现象，一两句具体、鼓励、对事不对人）。
4. 数据缺失的维度（如气息练习无音高/无转写）直接不出现在 dimensions 中，不要硬凑。
5. summary：一段「观察到的现象」总结（60 字内）；trainingPoints：1–2 条可能关联的训练点；nextPractice：一个 3–10 分钟可完成的下一次练习建议，若候选练习中有合适的，填上它的 exerciseId。
6. 一次只聚焦最关键的一个改进点，不要把所有问题都列成任务。
7. 【标准比对文本】是学生本次朗读所依据的固定文本（课程练习的标准练习文本，或学生自主上传时自报的朗读原文）：
   - 若提供了转写文本，吐字维度的 note 必须落到具体位置——指出哪几个字/词与标准文本不一致（丢字、替换、添字），而不是泛泛说「不够清晰」。
   - 若转写文本缺失但给了标准文本，吐字维度不出现，但 summary 或 trainingPoints 里要提醒学生「这次没听清你的朗读内容，下次在安静处、离麦克风近一点再录」。
   - 若没有标准文本（自由表达类练习或未提供原文的自主上传），不出吐字维度，语速与停顿照常评估。

${RUBRIC}

只输出合法 JSON，不要 Markdown 代码块：
{
  "dimensions": [
    { "dimension": "pace|pause|loudness|pitch|articulation", "label": "节奏语速|停顿|响度|音高|吐字清晰度", "measured": "...", "reference": "...", "status": "good|attention", "note": "..." }
  ],
  "summary": "...",
  "trainingPoints": ["..."],
  "nextPractice": { "text": "...", "exerciseId": "可空字符串" }
}`;

/** 统计中文/英文单词数（语速估算用） */
function countSpeechUnits(text: string): number {
  const cjk = (text.match(/[一-鿿]/g) ?? []).length;
  const latinWords = (text.match(/[A-Za-z]+/g) ?? []).length;
  return cjk + latinWords;
}

/** 字符级 LCS 一致率（固定文本练习的吐字清晰度代理指标） */
function textMatchRate(expected: string, actual: string): number {
  const a = expected.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
  const b = actual.replace(/[^\u4e00-\u9fffA-Za-z0-9]/g, '');
  if (!a.length || !b.length) return 0;
  // DP LCS（文本短，O(n*m) 可接受）
  const dp: number[] = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]);
      prev = tmp;
    }
  }
  return dp[b.length] / a.length;
}

/** 一次分析的上下文：课程练习 / 播音范本（绑定 Exercise / BroadcastScript）或学生自主上传音频（可附朗读原文） */
interface AnalysisContext {
  /** 展示名：练习标题 / 范本标题 / 自由上传音频 */
  title: string;
  /** 练习目标（仅技能练习） */
  objective?: string;
  /** 练习分类中文名 / 范本体裁中文名 */
  categoryLabel?: string;
  /** 比对用标准文本：练习的 practiceText、范本正文或学生自报的朗读原文 */
  practiceText?: string;
  /** 是否播音范本朗读（有固定原文，必出吐字维度） */
  isScript?: boolean;
  /** 是否学生自主上传（非课程内容） */
  isFreeUpload: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  breath: '呼吸与气息',
  resonance: '共鸣与音色',
  articulation: '咬字与吐字',
  rhythm: '节奏与表达',
};

function buildMeasurementSummary(
  context: AnalysisContext,
  features: AcousticFeatures,
  transcript: string,
  speakingRate: number | null,
  matchRate: number | null,
): string {
  const lines: string[] = [
    context.isFreeUpload
      ? `音频来源：学生自主上传的音频「${context.title}」（非课程内容，文本与时长由学生自选）。`
      : context.isScript
        ? `播音范本朗读：${context.title}（体裁：${context.categoryLabel}；学生照完整稿件朗读）。`
        : `练习：${context.title}（分类：${context.categoryLabel}；目标：${context.objective}）`,
    `录音总时长 ${features.durationSec}s，有效发声 ${features.voicedSec}s，静音占比 ${Math.round(features.silenceRatio * 100)}%。`,
    `响度：平均 ${features.loudness.meanDb} dBFS，波动(std) ${features.loudness.stdDb} dB，动态范围 ${features.loudness.dynamicDb} dB，稳定性 ${features.loudness.stability}。`,
    `停顿：${features.pauseCount} 处，最长 ${features.longestPauseSec}s。停顿位置(秒)：${features.pauses.map((p) => `${p.start}(+${p.duration})`).join('、') || '无'}。`,
  ];
  if (features.pitch) {
    lines.push(
      `音高：中位 ${features.pitch.medianHz}Hz，主体区间 ${features.pitch.p10Hz}–${features.pitch.p90Hz}Hz，变异系数 ${features.pitch.cv}。`,
    );
  } else {
    lines.push('音高：未检出稳定基频（可能为纯气息/嘶声类内容）。');
  }
  if (speakingRate !== null) lines.push(`语速：约 ${speakingRate} 字/分钟（按有效发声时长计）。`);
  // 标准比对文本：无论转写是否成功都提供，让反馈始终落在学生读的内容上
  if (context.practiceText) {
    lines.push(`【标准比对文本】「${context.practiceText}」`);
  } else {
    lines.push('【标准比对文本】无（自由表达类内容或未提供朗读原文，不要求固定文本）。');
  }
  if (transcript) {
    lines.push(`【转写文本】「${transcript}」`);
  } else {
    lines.push('【转写文本】无（本次音频未识别出可转写的语音内容）。');
  }
  if (matchRate !== null) {
    lines.push(`转写与标准文本一致率：${Math.round(matchRate * 100)}%。`);
  }
  return lines.join('\n');
}

interface AnalyzeInput {
  task: AnalysisTask;
  recording: Recording;
  features: AcousticFeatures;
  /** 学生自报的朗读原文（自由上传可选；练习录音用练习的 practiceText） */
  referenceText?: string;
  /** 请求转发头（SDK 链路追踪/鉴权需要） */
  headers?: Record<string, string>;
}

/** 从模型输出中稳健提取 JSON 对象 */
function extractJson(content: string): string {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : content;
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('模型输出不是有效 JSON');
  return raw.slice(start, end + 1);
}

/** 异步执行分析流水线（fire-and-forget，由 API 路由触发） */
export async function runAnalysisPipeline({ task, recording, features, referenceText, headers }: AnalyzeInput): Promise<void> {
  const exercise = recording.exerciseId ? getExerciseById(recording.exerciseId) : undefined;
  if (recording.exerciseId && !exercise) {
    updateAnalysisTask(task.id, { status: 'failed', stage: '失败', error: '练习不存在', finishedAt: new Date().toISOString() });
    return;
  }
  const script = recording.scriptId ? getScript(recording.scriptId) : undefined;
  if (recording.scriptId && !script) {
    updateAnalysisTask(task.id, { status: 'failed', stage: '失败', error: '播音范本不存在', finishedAt: new Date().toISOString() });
    return;
  }
  // 分析上下文：技能练习 / 播音范本 / 学生自主上传音频
  const context: AnalysisContext = exercise
    ? {
        title: exercise.title,
        objective: exercise.objective,
        categoryLabel: CATEGORY_LABELS[exercise.category] ?? exercise.category,
        practiceText: exercise.practiceText?.trim() || undefined,
        isFreeUpload: false,
      }
    : script
      ? {
          title: script.title,
          categoryLabel:
            scriptCategories.find((c) => c.id === script.category)?.label ??
            script.category,
          practiceText: script.content,
          isScript: true,
          isFreeUpload: false,
        }
      : {
          title: '自由上传音频',
          practiceText: referenceText?.trim() || undefined,
          isFreeUpload: true,
        };

  try {
    // 1. 读取录音
    updateAnalysisTask(task.id, { status: 'processing', stage: '读取录音' });
    const audioBuffer = await getStorage().readFile({ fileKey: recording.objectKey });

    // 2. ASR 转写（气息类练习可能无语音内容，失败不阻断）
    updateAnalysisTask(task.id, { stage: '语音转写' });
    let transcript = '';
    try {
      const asr = new ASRClient(new Config(), headers);
      const result = await asr.recognize({
        uid: 'cdau-practice-analysis',
        base64Data: audioBuffer.toString('base64'),
      });
      transcript = result.text?.trim() ?? '';
    } catch {
      transcript = '';
    }

    // 3. 汇总测量（语速 / 吐字一致率）——标准文本取练习 practiceText 或学生自报原文
    const expectedText = context.practiceText ?? '';
    const units = countSpeechUnits(transcript);
    const speakingRate =
      transcript && features.voicedSec >= 3 && units > 0
        ? Math.round(units / (features.voicedSec / 60))
        : null;
    const matchRate =
      transcript && expectedText ? textMatchRate(expectedText, transcript) : null;

    // 4. LLM 按播音规范 rubric 生成标注
    updateAnalysisTask(task.id, { stage: '对照播音规范生成标注' });
    const candidates = listPublishedExercises()
      .map((e) => `${e.id}｜${e.title}｜${e.objective}`)
      .join('\n');

    const llm = new LLMClient(new Config(), headers);
    const response = await llm.invoke(
      [
        { role: 'system', content: FEEDBACK_PROMPT },
        {
          role: 'user',
          content: `【本次测量数据】\n${buildMeasurementSummary(context, features, transcript, speakingRate, matchRate)}\n\n【候选练习（供 nextPractice 选择）】\n${candidates}`,
        },
      ],
      { model: 'doubao-seed-2-0-pro-260215', temperature: 0.3 },
    );

    const parsed = JSON.parse(extractJson(response.content)) as {
      dimensions?: DimensionFeedback[];
      summary?: string;
      trainingPoints?: string[];
      nextPractice?: { text?: string; exerciseId?: string };
    };

    const dimensions = (parsed.dimensions ?? [])
      .filter((d) => d && typeof d.dimension === 'string' && typeof d.note === 'string')
      .slice(0, 5)
      .map((d) => ({
        dimension: d.dimension,
        label: d.label ?? '',
        measured: d.measured ?? '',
        reference: d.reference ?? '',
        status: d.status === 'good' ? ('good' as const) : ('attention' as const),
        note: d.note,
      }));

    const report: Omit<FeedbackReport, 'id' | 'createdAt' | 'seen'> = {
      taskId: task.id,
      recordingId: recording.id,
      userId: task.userId,
      exerciseId: exercise?.id,
      scriptId: script?.id,
      exerciseTitle: exercise?.title ?? script?.title ?? '自由上传音频',
      dimensions,
      summary: parsed.summary ?? '本次练习已完成分析。',
      trainingPoints: (parsed.trainingPoints ?? []).slice(0, 2),
      nextPractice: {
        text: parsed.nextPractice?.text ?? '重复本次练习一遍，只聚焦一个地方。',
        exerciseId: parsed.nextPractice?.exerciseId || undefined,
      },
      transcript: transcript || undefined,
      disclaimer: DISCLAIMER,
    };
    createFeedbackReport(report);
    updateAnalysisTask(task.id, {
      status: 'done',
      stage: '完成',
      finishedAt: new Date().toISOString(),
    });
  } catch (e) {
    updateAnalysisTask(task.id, {
      status: 'failed',
      stage: '失败',
      error: e instanceof Error ? e.message : '分析服务暂时不可用',
      finishedAt: new Date().toISOString(),
    });
  }
}

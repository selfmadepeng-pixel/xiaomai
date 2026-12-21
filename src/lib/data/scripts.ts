import type { BroadcastScript, ScriptCategory } from '@/lib/types';

/** 范本体裁元信息 */
export const scriptCategories: {
  id: ScriptCategory;
  label: string;
  description: string;
}[] = [
  { id: 'news', label: '新闻播报', description: '字正腔圆、客观稳健的消息播读' },
  { id: 'literary', label: '文艺稿件', description: '散文诗歌的情感表达与意境营造' },
  { id: 'hosting', label: '节目主持', description: '开场串联的亲和与控场' },
  { id: 'commercial', label: '广告配音', description: '短篇幅里的表现力与记忆点' },
];

/** 按 220 字/分估算朗读秒数 */
export function est(content: string): number {
  return Math.round((content.replace(/\s/g, '').length / 220) * 60);
}

/**
 * 播音范本库（课程特色模拟稿件，正文为学生朗读的固定原文，
 * 同时作为吐字一致率比对与 LLM 标注的基准）
 */
const rawScripts: Omit<BroadcastScript, 'estSeconds' | 'status'>[] = [
  {
    id: 'news-campus-morning',
    category: 'news',
    title: '校园早间新闻一则',
    level: '入门',
    tips: [
      '新闻播音重「清楚」：每个字声母到位，句尾不拖音',
      '数字、时间、地点是重音，读前先在稿上标出来',
      '语速控制在 220 字/分左右，导语与主体之间略作停顿',
    ],
    content:
      '各位老师、各位同学，早上好。欢迎收听今天的校园新闻。昨天，我校播音与主持专业汇报展演在艺术中心举行，来自三个年级的一百二十余名同学登台亮相，展示了新闻播报、文艺演播和现场主持三个板块的学习成果。本次展演特邀五位业内专家现场点评，专家们对我校学生的专业素养给予高度评价，并就吐字归音、对象感训练等方面提出了宝贵建议。据悉，优秀节目将于下月初赴兄弟院校进行交流演出。今天的校园新闻播送完了，感谢您的收听。',
  },
  {
    id: 'news-expo-brief',
    category: 'news',
    title: '文化展会消息',
    level: '进阶',
    tips: [
      '进阶稿件信息密度更高，注意长句的换气点设计',
      '并列成分之间用「微停」区分层次，不要一口气读到底',
      '数字读清楚：年份逐位读，数量带单位',
    ],
    content:
      '为期五天的西部文化艺术博览会昨天在成都开幕。本届博览会共设六个展区，集中展示了来自十二个省份的三千余件文化艺术作品，涵盖传统工艺美术、数字艺术、民族民间艺术等多个门类。开幕式当天，还举办了非遗技艺展演、青年艺术家论坛等十余场配套活动。主办方介绍，博览会期间将免费向公众开放，预计接待观众超过八万人次。据了解，下一届博览会将于明年十月在重庆举办。',
  },
  {
    id: 'literary-spring-river',
    category: 'literary',
    title: '散文《春》节选',
    level: '入门',
    tips: [
      '文艺稿件先「入心」再「出声」：想象画面，让声音带温度',
      '排比句要有推进感，一层比一层更舒展',
      '句尾适当放缓、放轻，留出回味',
    ],
    content:
      '盼望着，盼望着，东风来了，春天的脚步近了。一切都像刚睡醒的样子，欣欣然张开了眼。山朗润起来了，水涨起来了，太阳的脸红起来了。小草偷偷地从土里钻出来，嫩嫩的，绿绿的。园子里，田野里，瞧去，一大片一大片满是的。坐着，躺着，打两个滚，踢几脚球，赛几趟跑，捉几回迷藏。风轻悄悄的，草软绵绵的。',
  },
  {
    id: 'literary-moon-night',
    category: 'literary',
    title: '诗歌《静夜思》扩读',
    level: '进阶',
    tips: [
      '诗歌朗读节奏先于情感：先划好停顿，再处理轻重',
      '「疑是地上霜」的「疑」字要读出恍惚感，声音略虚',
      '结句收得低、收得慢，把思乡之情留给听众',
    ],
    content:
      '床前明月光，疑是地上霜。举头望明月，低头思故乡。这是李白笔下最质朴的乡愁。夜深人静，一轮明月洒下清辉，诗人恍惚之间，竟把月光当作了地上的寒霜。他抬起头，遥望那轮千古不变的明月；又低下头，思念起千里之外的故乡。短短二十个字，没有华丽的辞藻，却道尽了千百年来游子心中最柔软的牵挂。今夜，无论我们身在何处，抬头所见，都是同一轮明月。',
  },
  {
    id: 'hosting-arts-evening',
    category: 'hosting',
    title: '校园文艺晚会开场白',
    level: '入门',
    tips: [
      '主持词要有「对象感」：想象台下坐满观众，声音送出去',
      '问候语上扬、舒展；报幕信息清晰、干脆',
      '情绪饱满但不喊，用气息支撑音量',
    ],
    content:
      '尊敬的各位领导、各位老师，亲爱的同学们，大家晚上好！春风送暖，艺满校园。今夜，我们欢聚在艺术中心，共同迎来成都艺术职业大学「春之声」文艺晚会的精彩时刻。歌声里有青春的梦想，舞姿中有奋斗的足迹。今晚，让我们用艺术点亮校园，用热情拥抱春天。下面我宣布，「春之声」文艺晚会现在开始！首先请欣赏由播音与主持专业带来的诗朗诵——《青春中国》，掌声有请！',
  },
  {
    id: 'hosting-radio-link',
    category: 'hosting',
    title: '广播节目串联词',
    level: '进阶',
    tips: [
      '广播串联讲究「丝滑」：上一话题自然过渡到下一话题',
      '与时间相关的提示（「接下来」「最后」）要读得明确',
      '语气亲切如聊天，但吐字不能含糊',
    ],
    content:
      '各位听众朋友，欢迎继续收听《声音漫步》，我是主持人小满。刚刚我们一起聆听了作家笔下的春天，不知道有没有哪一段，让您想起了自己的家乡？接下来的时间里，让我们换个角度，走进音乐厅的幕后，去听听一场音乐会诞生之前，那些调音师和乐手们的故事。在节目最后，依然是我们熟悉的「听众来信」环节，今天又有什么样的心情要与大家分享呢？别走开，精彩继续。',
  },
  {
    id: 'commercial-tea-ad',
    category: 'commercial',
    title: '茶饮品牌广告',
    level: '入门',
    tips: [
      '广告配音贵在「记忆点」：品牌名与 slogan 必须字字清楚',
      '短句多、节奏快，但每个字都不能糊',
      '情绪上扬而不飘，重音落在产品名上',
    ],
    content:
      '一杯好茶，从一片叶子开始。高山云雾之间，清晨的第一缕阳光，唤醒了沉睡的茶芽。手工采摘，古法炒制，只为留住春天最鲜的那一口。「云芽」高山绿茶，清香回甘，自然本味。这一刻，让忙碌慢下来，让心，回到山里。云芽，每一片，都是春天的味道。',
  },
  {
    id: 'commercial-city-promo',
    category: 'commercial',
    title: '城市形象宣传片旁白',
    level: '进阶',
    tips: [
      '宣传片旁白要「大气」：气息沉下去，声音立起来',
      '画面感是关键：读每一句时脑中要有对应的镜头',
      '长句中间的气息支撑要稳，结尾句舒展收束',
    ],
    content:
      '这里，是锦官城。两千三百年的时光，在青砖黛瓦间缓缓流淌。清晨，茶馆里的一盏盖碗，泡开了这座城市的烟火气；夜晚，锦江两岸的灯火，点亮了年轻人奋斗的梦想。传统与现代在这里相遇，诗意与远方在这里同行。成都，一座来了就不想离开的城市。雪山下的公园城市，烟火里的幸福成都，欢迎您。',
  },
];

// 挂 globalThis 单例：Next dev 多模块实例共享（教师自建范本/发布状态变更/持久化装配依赖单例）
const globalForScripts = globalThis as unknown as { __cdauBroadcastScripts?: BroadcastScript[] };
export const broadcastScripts: BroadcastScript[] = (globalForScripts.__cdauBroadcastScripts ??= rawScripts.map((s) => ({
  ...s,
  estSeconds: est(s.content),
  status: 'published' as const,
})));

export function getScript(id: string): BroadcastScript | undefined {
  return broadcastScripts.find((s) => s.id === id);
}

/** 学生端只可见已上线范本 */
export function listPublishedScripts(category?: ScriptCategory): BroadcastScript[] {
  return broadcastScripts.filter(
    (s) => s.status === 'published' && (!category || s.category === category),
  );
}

import type { KnowledgeChunk } from '@/lib/types';

/**
 * 《语音与发声》课程知识库（种子数据）
 * 四个独立库：课程理论库 theory / 普测软件库 software / 课程 FAQ / 教师发布练习库（练习另存）
 * 每个片段带标题、章节锚点、版本与状态，引用可回溯。
 * 挂 globalThis 单例：Next dev 多模块实例共享（发布状态变更/持久化装配依赖单例）。
 */
const globalForKnowledge = globalThis as unknown as { __cdauKnowledgeChunks?: KnowledgeChunk[] };
export const knowledgeChunks: KnowledgeChunk[] = (globalForKnowledge.__cdauKnowledgeChunks ??= [
  // ———————————— 课程理论库 ————————————
  {
    id: 'kb-theory-pitch-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 1 章 · 1.2 音高与音调',
    title: '音高是什么',
    category: 'theory',
    keywords: ['音高', '音调', '频率', '声调', '高低', '调值', 'key'],
    content:
      '音高是声音的高低，由声带振动的频率决定：频率越高，音高越高。普通话的四声（阴平、阳平、上声、去声）本质上是音高变化的不同模式。日常说话的自然音高区间称为「自如声区」，在自如声区发声最省力、声带负担最小。练习时先找到自己的自如声区，再逐步扩展高低范围，不要强行拔高或压低。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-tone-flow'],
  },
  {
    id: 'kb-theory-intensity-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 1 章 · 1.3 音强与响度',
    title: '音强与气息的关系',
    category: 'theory',
    keywords: ['音强', '响度', '音量', '大声', '小声', '气息支持'],
    content:
      '音强是声音的强弱，主观感受上接近「响度」。音强主要取决于气流量与声带闭合的配合：气息流量大、声带闭合适度，声音就洪亮。想喊大声只靠喉咙用力，会让声带快速疲劳；正确做法是加强气息支持，用腹部呼吸提供稳定气流，让音量来自气息而不是嗓子的挤压。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['breath-stable-5'],
  },
  {
    id: 'kb-theory-timbre-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 1 章 · 1.4 音色与音质',
    title: '音色由什么决定',
    category: 'theory',
    keywords: ['音色', '音质', '共鸣腔', '泛音', '辨识度', '嗓音特点'],
    content:
      '音色是声音的个性与品质，让人能分辨「这是谁的声音」。音色由声带的原始振动与共鸣腔（咽腔、口腔、鼻腔）的塑造共同决定。共鸣腔的形状可以主动调节：打开牙关、抬起软腭、放松下巴，都会改变音色。音色没有绝对的好坏，课程的目标是让你的音色更通透、更省力、更适合表达场景。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['resonance-hum-3'],
  },
  {
    id: 'kb-theory-resonance-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 2 章 · 2.3 共鸣的调节',
    title: '什么是共鸣',
    category: 'theory',
    keywords: ['共鸣', '共振', '腔体', '口腔共鸣', '胸腔共鸣', '鼻腔共鸣', '哼鸣'],
    content:
      '共鸣是声带发出的原始声音在共鸣腔中被放大和美化的过程。可以把它理解为：声带是琴弦，共鸣腔是琴箱——只有琴弦没有琴箱，声音单薄干瘪。主要共鸣腔包括胸腔（低音共鸣）、口腔（中音与清晰度）、鼻腔（高音明亮感）。感受共鸣的简单方法是哼鸣：闭口发「嗯——」，把手轻放在鼻梁与胸口，感受振动位置的变化。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['resonance-hum-3'],
  },
  {
    id: 'kb-theory-breath-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 3 章 · 3.1 胸腹联合呼吸',
    title: '胸腹联合呼吸法',
    category: 'theory',
    keywords: ['呼吸', '腹式呼吸', '胸腹联合', '气息', '吸气', '呼气', '丹田'],
    content:
      '胸腹联合呼吸是发声的推荐呼吸方式：吸气时横膈膜下降、腹部自然向外扩张，肋骨同时向两侧打开；呼气时腹部肌肉有控制地收缩，让气流均匀、缓慢、持续地送出。与浅层的胸式呼吸相比，它能提供更稳定的气息支持，减少喉部代偿。判断做对了没有：把手放在腰腹两侧，吸气时感觉腰一圈都在扩张，肩膀保持不动。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['breath-stable-5'],
  },
  {
    id: 'kb-theory-articulation-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 4 章 · 4.2 吐字归音',
    title: '吐字归音与咬字器官',
    category: 'theory',
    keywords: ['咬字', '吐字', '归音', '唇', '舌', '字正腔圆', '绕口令', '清晰度'],
    content:
      '吐字归音指把一个音节分成字头（声母）、字腹（韵腹）、字尾（韵尾）三个阶段完整交代：字头要叼住有力，字腹要拉开立起，字尾要到位弱收。咬字不清常见的原因是唇舌力度不足、牙关没打开。练习路径：先做唇舌操唤醒咬字器官，再用慢速绕口令练清晰度，最后放回语流中保持。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['articulation-lip-tongue'],
  },
  {
    id: 'kb-theory-voice-care-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '附录 A · 嗓音保护常识',
    title: '日常嗓音保护',
    category: 'theory',
    keywords: ['嗓音保护', '嗓子累', '嘶哑', '疲劳', '喝水', '保护嗓子'],
    content:
      '嗓音保护的基本原则：1）用自如声区说话，避免长时间大声喊叫或耳语（耳语同样伤声带）；2）保持喉部湿润，少量多次喝温水；3）感冒或声音嘶哑时减少用声，让声带休息；4）练习发声前先做热身（哼鸣、唇颤音）。注意：如果声音嘶哑持续两周以上，或伴随疼痛，请停止勉强发声并咨询校医或专业医生，课程练习不能替代医学诊断。',
    version: '2025 秋季版',
    status: 'published',
  },
  {
    id: 'kb-theory-rhythm-01',
    documentId: 'doc-theory-textbook',
    docTitle: '《语音与发声》课程讲义',
    anchor: '第 5 章 · 5.1 节奏与停连',
    title: '朗读中的节奏与停顿',
    category: 'theory',
    keywords: ['节奏', '停顿', '停连', '重音', '语速', '朗读', '表达'],
    content:
      '朗读的表达力很大程度来自节奏设计：停顿用于划分意群、制造期待；重音用于突出关键信息；语速变化用于匹配情绪。基本原则是「按意群停顿」——在意思完整的一组词之后停，而不是按字数机械停顿。练习方法：先默读标出意群与重音，再慢速朗读一遍，最后回到正常语速。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-tone-flow'],
  },

  // ———————————— 普测软件库 ————————————
  {
    id: 'kb-soft-mic-01',
    documentId: 'doc-software-manual',
    docTitle: '普测实训软件操作手册',
    anchor: '第 2 节 · 设备连接',
    title: '麦克风无法识别 / 录不到声音',
    category: 'software',
    keywords: ['麦克风', '录不到', '没有声音', '录音失败', '设备', '识别不到', '权限'],
    content:
      '普测软件录不到声音的常见原因按概率排序：1）系统麦克风权限未授予浏览器或软件；2）输入设备选错（系统默认成了虚拟设备）；3）麦克风硬件松动或被静音键关闭；4）声卡驱动异常。排查顺序：先确认系统录音机能否录到声音，能录到则问题在软件设置，不能录到则问题在系统或硬件。',
    version: 'v3.2',
    status: 'published',
    relatedGuideIds: ['guide-record-fail'],
  },
  {
    id: 'kb-soft-task-01',
    documentId: 'doc-software-manual',
    docTitle: '普测实训软件操作手册',
    anchor: '第 3 节 · 创建与开始任务',
    title: '如何创建普测模拟任务',
    category: 'software',
    keywords: ['创建任务', '模拟测试', '开始测试', '任务', '普测流程'],
    content:
      '创建普测模拟任务的流程：1）登录后进入「模拟实训」页；2）选择试卷类型（单音节/多音节/朗读/说话四个模块可单选或组合）；3）确认设备检测通过（进度条变绿）；4）点击「开始任务」后按提示音作答。注意：任务开始后不要刷新页面或切换标签页，否则本次成绩作废。',
    version: 'v3.2',
    status: 'published',
    relatedGuideIds: ['guide-device-check'],
  },
  {
    id: 'kb-soft-export-01',
    documentId: 'doc-software-manual',
    docTitle: '普测实训软件操作手册',
    anchor: '第 4 节 · 成绩查看与导出',
    title: '成绩查看与导出失败',
    category: 'software',
    keywords: ['成绩', '导出', '下载', '报告', '查看结果', 'PDF'],
    content:
      '成绩在任务提交后约 1 分钟生成，在「我的成绩」页查看。导出 PDF 失败常见原因：浏览器拦截了弹窗（地址栏右侧允许弹窗后重试）；网络波动（刷新后重新导出）；成绩单仍在生成中（状态显示「分析中」时请稍候）。若超过 10 分钟仍是「分析中」，记录任务编号并联系管理员。',
    version: 'v3.2',
    status: 'published',
  },

  {
    id: 'kb-soft-au-record-01',
    documentId: 'doc-au-manual',
    docTitle: 'Adobe Audition 实训教程',
    anchor: '基础篇 · 录音与保存',
    title: 'AU 录音基本流程',
    category: 'software',
    keywords: ['AU', 'Audition', '录音', '采样率', '新建音频', '录音键', '保存'],
    content:
      'AU 录音基本流程（2026 版）：新建音频文件（采样率选 44100Hz、16 位、单声道即可满足课程录音要求）→ 点击红色圆形录音键开始 → 录音中保持环境安静、离麦克风约一拳距离 → 再次点击停止 → 另存为 MP3 格式提交作业。AU 3.0 版本操作：打开软件后点左上角红色 R 键建立波形文件，按 Alt+1 回到编辑视图，再点左下角红色圆形键开始录音；保存时选「另存为」，格式选 MP3。录音前先检查任务栏音量小喇叭没有静音、录音设备勾选「麦克风音量」。',
    version: '2026 版',
    status: 'published',
    relatedGuideIds: ['guide-record-fail'],
  },
  {
    id: 'kb-soft-au-edit-01',
    documentId: 'doc-au-manual',
    docTitle: 'Adobe Audition 实训教程',
    anchor: '进阶篇 · 剪辑与降噪',
    title: 'AU 音频剪辑与降噪基础',
    category: 'software',
    keywords: ['AU', '剪辑', '降噪', '删除', '选区', '静音', '波形', '淡入淡出'],
    content:
      'AU 剪辑基础：在波形上拖动鼠标选中要删除的部分（如杂音、错读），按 Delete 删除；误操作用 Ctrl+Z 撤销。降噪流程：选中一段纯背景噪声作为采样 → 效果菜单选「降噪」→ 捕捉噪声样本 → 全选音频 → 应用降噪（注意降噪过度会让声音发闷）。常用处理：开头结尾的静音剪掉；音量过小的段落用「增幅」提升；段落之间加 0.5 秒静音过渡更自然。多轨模式下可以给人声加背景音乐：把人声放音轨 1、音乐放音轨 2，音乐音量调到人声的三分之一左右，避免喧宾夺主。',
    version: '2026 版',
    status: 'published',
  },
  {
    id: 'kb-soft-au-twotrack-01',
    documentId: 'doc-au-manual',
    docTitle: 'Adobe Audition 实训教程',
    anchor: '技巧篇 · 双音轨录音法',
    title: 'AU 3.0 双音轨录音法（防喷麦与失真）',
    category: 'software',
    keywords: ['双音轨', '多轨', '喷麦', '失真', '过载', '音轨', 'AU 3.0', '左声道'],
    content:
      '双音轨录音法：多轨模式下建立两个音轨同时录同一内容，音轨 1 用正常音量，音轨 2 把左声道音量调低 3–5 分贝。正常情况用音轨 1 的声音；当音轨 1 因喷麦、喊叫出现过载失真时，从音轨 2 把对应片段拷贝过来替换，相当于买了一份"保险"。这是录音师处理不可重录素材的经典方法。关键设置：音轨 1 左声道音量 100%，音轨 2 左声道音量约 60%（调音台或音轨属性中设置）。课程录音作业也可以用这个方法：第一遍正常录，若出现爆音片段，补录该段后剪辑拼接，注意保持两次录音的麦克风距离一致。',
    version: '2026 版',
    status: 'published',
  },
  {
    id: 'kb-soft-au-export-01',
    documentId: 'doc-au-manual',
    docTitle: 'Adobe Audition 实训教程',
    anchor: '输出篇 · 导出与格式',
    title: 'AU 导出：MP3 与 WAV 怎么选',
    category: 'software',
    keywords: ['AU', '导出', 'MP3', 'WAV', '码率', '格式', '另存为', '比特率'],
    content:
      '导出格式选择：交课程作业选 MP3（文件小、通用性强），码率 128kbps 以上语音即可清晰；需要继续剪辑的半成品保存为 WAV 或 AU 工程文件（无损、保留编辑空间）。操作：文件→另存为→格式选 MP3，采样率保持 44100Hz。注意：MP3 是有损压缩，反复另存会累积音质损失，所以保留一份 WAV 母版。文件命名建议「学号-姓名-练习名-日期」，便于老师批阅和自己归档。',
    version: '2026 版',
    status: 'published',
  },
  {
    id: 'kb-soft-psc-flow-01',
    documentId: 'doc-software-manual',
    docTitle: '普测实训软件操作手册',
    anchor: '第 5 节 · 模拟测试全流程',
    title: '普测模拟测试全流程与高分技巧',
    category: 'software',
    keywords: ['普测', '模拟测试', '流程', '试音', '命题说话', '朗读', '单音节', '多音节', '高分技巧'],
    content:
      '平台测试流程：登录（学号/身份证 + 密码）→ 选择模拟测试 → 调整耳机和麦克风（大声试音让音量条达 60%–80%）→ 依次完成四题 → 查看成绩报告。四题现场技巧：单音节字横向从左到右读，遇到不认识的字凭感觉读过去不停顿；多音节词读完立即点"下一题"；朗读短文不回读、语速平稳、读错就过；命题说话选二选一的话题，开头就点题，语速稍慢拉长内容，说满 3 分钟。全程注意：音量不要过小（系统会提示"音量过小"影响评分）；不要刷新页面、关闭网页或按 F5，否则系统可能异常。',
    version: 'v3.2',
    status: 'published',
    relatedGuideIds: ['guide-device-check'],
  },

  // ———————————— 课程 FAQ ————————————
  {
    id: 'kb-faq-nervous-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '练习篇 · Q3',
    title: '一开口就紧张怎么办',
    category: 'faq',
    keywords: ['紧张', '害怕', '不敢开口', '焦虑', '压力', '害羞'],
    content:
      '开口紧张是发声学习中最常见的反应，不代表你不适合这门课。课程建议的渐进路径：先独自在安静房间练（没有听众），再录音只听自己的进步点，最后才在小范围展示。每次练习前做 3 轮缓慢的腹式呼吸，能明显降低身体的紧张反应。记住课程的原则：练习的目的是「比上一次好一点点」，不是完美。',
    version: '2025 秋季版',
    status: 'published',
    relatedExerciseIds: ['breath-stable-5'],
  },
  {
    id: 'kb-faq-frequency-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '练习篇 · Q1',
    title: '每天练多久合适',
    category: 'faq',
    keywords: ['练习频率', '每天', '练多久', '时间安排', '练习计划'],
    content:
      '发声练习贵在高频短时：每天 2 次、每次 10–15 分钟，效果优于周末一次练 1 小时。声带肌肉需要规律刺激和充分休息，过度练习会导致疲劳甚至损伤。建议固定时间段（如早晨起床后、晚自习前），形成习惯。感觉嗓子累就立即停止当天的练习。',
    version: '2025 秋季版',
    status: 'published',
  },
  {
    id: 'kb-faq-putonghua-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '考试篇 · Q2',
    title: '普测和课程的关系',
    category: 'faq',
    keywords: ['普测', '普通话水平测试', '考试', '等级', '证书'],
    content:
      '普通话水平测试（PSC）考查单音节字词、多音节词语、朗读短文和命题说话四个部分。本课程的发声训练（气息、共鸣、吐字）是普测的基本功支撑：气息稳则声音不飘，吐字清则字词得分高，表达有节奏则朗读和说话更自然。课程不承诺考试结果，但持续完成练习闭环的同学普遍反馈应试状态更稳定。',
    version: '2025 秋季版',
    status: 'published',
  },

  // ———————————— 课程理论库 · 语音与发声Ⅰ（普通话语音）————————————
  {
    id: 'kb-theory-putonghua-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案一 · 普通话语音概说',
    title: '什么是普通话：定义、方言与语音特点',
    category: 'theory',
    keywords: ['普通话', '方言', '北京语音', '标准音', '七大方言', '共同语', '什么是普通话', '特点'],
    content:
      '普通话是以北京语音为标准音，以北方话为基础方言，以典范的现代白话文著作为语法规范的现代汉民族共同语，是联合国六种工作语言之一。七大方言区：北方方言（分布最广、使用人口最多）、吴方言、湘方言、赣方言、客家方言、闽方言、粤方言。普通话语音特点：声调简单、声音响亮；调型变化明显、抑扬顿挫富有音乐性；音节界限分明、节律感强。',
    version: '2026 春季版',
    status: 'published',
  },
  {
    id: 'kb-theory-syllable-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案二 · 语音的基本概念',
    title: '音节与音素：400 个音节的组合逻辑',
    category: 'theory',
    keywords: ['音节', '音素', '元音', '辅音', '音节结构', '韵头', '韵腹', '韵尾'],
    content:
      '一个汉字就是一个音节（儿化韵如"花儿"是例外），普通话共有 400 个音节；音素是从音节中分析出来的最小语音单位，一个音节由一到四个音素组成（"啊 a"一个音素，"庄 zhuāng"四个音素）。普通话有 10 个元音音素、22 个辅音音素：元音气流振动声带、在口腔咽头不受阻碍；辅音气流在口腔咽头受阻碍。音节结构成分：声母、韵头、韵腹、韵尾、声调，其中韵腹必须由元音充当，声调由音高构成。一个音节最多四个音素，元音占优势，可以没有辅音。',
    version: '2026 春季版',
    status: 'published',
  },
  {
    id: 'kb-theory-initials-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案三 · 声母发音总表',
    title: '声母：七类发音部位与五种发音方法',
    category: 'theory',
    keywords: ['声母', '发音部位', '发音方法', '双唇音', '唇齿音', '翘舌', '平舌', '送气', '清浊', '21个声母'],
    content:
      '声母是音节开头的辅音，普通话有 21 个辅音声母。按发音部位分七类：双唇音 b p m、唇齿音 f、舌尖中音 d t n l、舌根音 g k h、舌面音 j q x、舌尖后音（翘舌音）zh ch sh r、舌尖前音（平舌音）z c s。按发音方法分五种：塞音 b p d t g k、擦音 f h x sh r s、塞擦音 j q zh ch z c、鼻音 m n、边音 l。还要分清浊（只有 m n l r 是浊音）与送气（p t k q ch c 送气，b d g j zh z 不送气）。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-lip-tongue'],
  },
  {
    id: 'kb-theory-initials-02',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案四 · 声母辨正',
    title: '声母辨正：n/l、平翘舌、f/h 常见问题',
    category: 'theory',
    keywords: ['声母辨正', 'n和l', '平翘舌', 'f和h', '送气', '鼻音边音', 'nl不分', '鼻边音', '辨正'],
    content:
      '常见声母问题与纠正：① n、l 混淆：n 气流从鼻腔通过，l 气流从舌头两边通过，捏住鼻子发不出 n 但能发出 l，可借此自检；② 平翘舌不分：平舌 z c s 舌尖抵下齿背，翘舌 zh ch sh 舌尖翘起接近硬腭前部；③ f、h 混淆：f 是唇齿音（上齿轻触下唇），h 是舌根音（舌根接近软腭）；④ 送气与不送气混淆：在嘴前放一张薄纸，送气音纸片明显吹动；⑤ j q x 部位偏移：正确部位是舌面前部与硬腭前部成阻。辨正路径：先听辨再模仿，配合字表对照练习并录音回听。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-nl-5', 'articulation-pingqiao-5'],
  },
  {
    id: 'kb-theory-finals-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案五至七 · 韵母',
    title: '韵母系统：39 个韵母与四呼分类',
    category: 'theory',
    keywords: ['韵母', '单韵母', '复韵母', '鼻韵母', '四呼', '前鼻音', '后鼻音', '开口呼', '撮口呼'],
    content:
      '普通话共 39 个韵母，按结构分三类：单韵母 10 个（a o e ê i u ü 及 -i 前、-i 后、er），要领是"口形定、舌位准"；复韵母 13 个（ai ei ao ou、ia ie ua uo üe、iao iou uai uei），要领是"有动程、韵腹响"，发音要有滑动感；鼻韵母 16 个，前鼻音 8 个（an en in ün ian uan üan uen）、后鼻音 8 个（ang eng ing ong iang uang ueng iong），要领是"收尾到位、前后分清"。按开头元音口形分四呼：开口呼、齐齿呼（i 开头）、合口呼（u 开头）、撮口呼（ü 开头）。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-lip-tongue'],
  },
  {
    id: 'kb-theory-tones-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案九至十一 · 声调',
    title: '声调与五度标记法：四声的标准读法',
    category: 'theory',
    keywords: ['声调', '调值', '调类', '阴平', '阳平', '上声', '去声', '五度标记法', '四声', '214'],
    content:
      '声调是音节高低升降的变化形式，由音高决定。调值用五度标记法：阴平（第一声）55 高平调，起音高高一路平，气息均匀压力稳；阳平（第二声）35 中升调，由中到高往上升，弱起渐强气恰好；上声（第三声）214 降升调，先降后升曲折起，降时气稳扬时强；去声（第四声）51 全降调，高起猛降到底层，强起到弱气通畅。常见问题：上声只降不升（读成 21）、阳平升不上去、去声降不下来。练习可用手势比划调值走向辅助建立音高感。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-sisheng-5', 'rhythm-tone-flow'],
  },
  {
    id: 'kb-theory-pinhe-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案八 · 音节结构与拼合规律',
    title: '声韵拼合规律：哪些声母不能拼哪些韵母',
    category: 'theory',
    keywords: ['拼合规律', '声韵拼合', '四呼', 'jqx', 'ü省写', '撮口呼', '拼写规则', 'iu', 'un'],
    content:
      '声韵拼合受发音部位和四呼制约：j q x 只拼齐齿呼、撮口呼，所以 j q x 后面的 u 实际是 ü（如"居 jū"）；g k h、zh ch sh r、z c s 只拼开口呼、合口呼，不拼齐齿呼、撮口呼；b p m、d t 能拼开口呼、齐齿呼、合口呼（b p m 拼合口呼限于 u），不拼撮口呼；n l 与零声母能拼全部四呼。拼写省写规则：ü 与 j q x 相拼省去两点、与 n l 相拼保留；iou、uei、uen 与声母相拼省写为 iu、ui、un（流 liú、归 guī、论 lùn）。',
    version: '2026 春季版',
    status: 'published',
  },
  {
    id: 'kb-theory-biandiao-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案十二 · 语流音变：变调',
    title: '变调规则：上声变调与"一、不"变调',
    category: 'theory',
    keywords: ['变调', '上声变调', '一的变调', '不的变调', '语流音变', '半上', '音变规则'],
    content:
      '上声变调：两个上声相连，前一个变成近似阳平（美好 méihǎo、领导）；三个上声相连按结构前两字变（展览馆）或一字半上二字阳平（纸老虎）；上声在非上声前读半上 21（老师、北京）。「一」：单念、词末或序数读阴平（第一、统一）；去声前变阳平（一样、一定）；非去声前变去声（一天、一年、一起）；夹在重叠动词中读轻声（看一看）。「不」：去声前变阳平（不对、不怕）；非去声前仍读去声（不安、不行）；夹在词语中间读轻声（对不对）。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-biandiao-5'],
  },
  {
    id: 'kb-theory-qingsheng-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案十二 · 语流音变：轻声',
    title: '轻声：判断规律与表达作用',
    category: 'theory',
    keywords: ['轻声', '语气词', '助词', '轻声词', '必读轻声', '词义区别', '习惯轻声'],
    content:
      '轻声是音节失去原调、读得又轻又短的音变现象，物理上表现为音长变短、音强变弱。读轻声的规律：语气词（吧、吗、呢、啊）；助词（的、地、得、着、了、过）；名词后缀（桌子、石头）；重叠词后一音节（妈妈、看看）；方位词（桌上、屋里）；趋向动词（进来、出去）；一批习惯轻声词（规矩、朋友、葡萄、耳朵）。轻声有区别词义（东西 dōngxi 物品／dōngxī 方向）、区分词性（大意 dàyi 名词／dàyì 形容词）的作用，是普测第二题必考内容。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-qingsheng-erhua-5'],
  },
  {
    id: 'kb-theory-erhua-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案十二 · 语流音变：儿化',
    title: '儿化：卷舌方式与表达作用',
    category: 'theory',
    keywords: ['儿化', '卷舌', '儿化韵', '儿化词', '音变', '韵尾', '亲切'],
    content:
      '儿化是韵母带上卷舌色彩的音变，"儿"不独立成音节。基本方式：韵腹便于卷舌的直接加 r（花儿 huār、鸟儿 niǎor）；韵尾是 i、n 的丢韵尾再卷舌（一块儿 yíkuàir、一点儿 yìdiǎnr）；韵母是 i、ü 的加 er（小鸡儿、小鱼儿）；in、ün 丢 n 加 er（脚印儿）；舌尖元音 -i 变 er（棋子儿、树枝儿）；韵尾是 ng 的丢 ng 卷舌并鼻化（帮忙儿）。作用：区分词义（头—头儿）、区分词性（盖—盖儿）、表示细小亲切（小孩儿、花瓣儿）。普测第二题必读儿化词一般不少于 4 个。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-qingsheng-erhua-5'],
  },
  {
    id: 'kb-theory-abiandu-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案十二 · 语流音变："啊"的音变',
    title: '"啊"的音变：六种读法一次说清',
    category: 'theory',
    keywords: ['啊的音变', '语气词', 'ya', 'wa', 'na', 'nga', '音变', '读法'],
    content:
      '语气词"啊"受前一音节末尾音素影响产生六种音变：前音是 a o e ê i ü 时读 ya（他啊、说啊）；前音是 u（含 ao、iao）时读 wa（好啊、走啊）；前音是 n 时读 na（看啊、难啊）；前音是 ng 时读 nga（听啊、唱啊）；前音是舌尖后元音 -i（zh ch sh r 后）时读 ra（是啊、吃啊）；前音是舌尖前元音 -i（z c s 后）时读 za（字啊、丝啊）。记忆窍门：顺着前字的尾音自然滑过去就是正确读音，不必死记。',
    version: '2026 春季版',
    status: 'published',
  },
  {
    id: 'kb-theory-qingzhong-01',
    documentId: 'doc-phonetics-1',
    docTitle: '《语音与发声Ⅰ》课程教案',
    anchor: '教案十二 · 语流音变：轻重格式',
    title: '轻重格式：普通话词语的节奏骨架',
    category: 'theory',
    keywords: ['轻重格式', '中重', '重轻', '词语节奏', '方言语调', '双音节', '节奏骨架'],
    content:
      '双音节词主要是"中·重"格式（国家、伟大、电视），后一音节读得较重较长；"重·轻"格式即轻声词（月亮、石头、客气）；少量"重·次轻"（批评、手艺）。三音节词多为"中·次轻·重"（图书馆、普通话、播音员），中间音节轻短。轻重格式出错是"方言语调"的重要来源：方言区学生常把双音节词读成前后等重。训练方法：选常用双音节词表，每词慢读两遍再常速连读，录音回听检查后字是否"站得住"。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-tone-flow'],
  },

  // ———————————— 课程理论库 · 语音与发声Ⅱ（发声技巧）————————————
  {
    id: 'kb-theory-breath-02',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案二 · 呼吸控制',
    title: '呼吸控制进阶：吸气三要领与换气技巧',
    category: 'theory',
    keywords: ['呼吸控制', '吸气', '呼气', '换气', '偷气', '抢气', '补气', '两肋打开', '腹壁站定', '气息控制'],
    content:
      '吸气三要领：吸到肺底、两肋打开、腹壁站定——不要端肩、不要明显收腹，后腰两侧有撑开感，吸气满至七八成即可。呼气控制要求稳劲、持久、变化：保持两肋张开和小腹微收，让气流均匀缓慢呼出。换气五要领：句首换气、换气无声、进气快而适度、长句换气位置恰当、随情感变化换气。补气技巧：偷气（极快不被察觉地吸少量气，保持语流连贯）、抢气（紧急或情感需要时较明显补气）、就气（利用语气停顿顺势补气）。训练：慢吸慢呼数葫芦、快吸慢呼发"丝——"音计时。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['breath-count-gourd', 'breath-huanqi-5', 'breath-stable-5'],
  },
  {
    id: 'kb-theory-kouqiang-01',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案三 · 口腔控制',
    title: '吐字归音与"枣核形"：打开口腔四步',
    category: 'theory',
    keywords: ['吐字归音', '枣核形', '出字', '立字', '归音', '打开口腔', '提颧肌', '挺软腭', '声挂前腭', '咬字'],
    content:
      '吐字归音要求音节发音过程完整：出字（声母韵头）准确有力、叼住弹出；立字（韵腹）拉开立起、饱满响亮；归音（韵尾）弱收到位、趋向鲜明。整个音节读成头小尾大中间饱满的"枣核形"。打开口腔四步：提颧肌（微笑状）、打牙关（加大上下颌开合度）、挺软腭（半打哈欠状）、松下巴（自然下放不前伸）。字音要"声挂前腭"：感觉字音集中打到硬腭前部再弹出，避免声音散、闷、包在嘴里。唇舌力量靠口部操：唇"喷咧撇绕"、舌"刮顶伸立"。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-kouqiang-cao', 'articulation-zaohuxing-5'],
  },
  {
    id: 'kb-theory-houbu-01',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案四 · 喉部控制',
    title: '喉部控制：喉头稳定与科学用声',
    category: 'theory',
    keywords: ['喉部控制', '喉头稳定', '声带', '气泡音', '颈中音区', '喉部放松', '实声', '挤卡'],
    content:
      '喉是声源器官，声带振动产生喉原音。喉部控制要点：喉头相对稳定——发音时喉头不过度上提或下压，高音时喉头自然上移但避免挤卡；喉部放松——颈部肌肉不紧张，可轻摇头部检查；用声在"颈中音区"——以最自然舒适的音高为中心上下浮动，不长期用过高或过低的调门；虚实结合——以实声为主，避免纯虚声漏气。气泡音是放松喉部的经典练习：用微弱气流发出断续的"啊"，像水泡破裂，可按摩声带、检查喉部是否紧张，适合清晨或疲劳时做。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['resonance-qipao-3'],
  },
  {
    id: 'kb-theory-gongming-02',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案五 · 共鸣控制',
    title: '共鸣控制：以口腔共鸣为主、胸腔共鸣为基础',
    category: 'theory',
    keywords: ['共鸣控制', '口腔共鸣', '胸腔共鸣', '鼻腔共鸣', '声道共鸣', '共鸣位置', '播音腔'],
    content:
      '播音共鸣方式是"以口腔共鸣为主、以胸腔共鸣为基础，其他腔体微量辅助"的声道共鸣。口腔共鸣：字音在硬腭前部集中冲击，通过打开口腔获得；胸腔共鸣：低音时手按胸部有振动感，使声音宽厚结实，但不可过度压喉追求"厚重"；鼻腔共鸣只用于 m n ng 等鼻音，避免习惯性"囔鼻音"。调节训练：单元音 a i u 做低—中—高音滑动，体会共鸣位置变化；夸大上声字练胸腔振动；m 与 a 交替（ma—ma）体会鼻口腔转换。共鸣要随内容情感自然调节，不可固定一种"播音腔"。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['resonance-hum-3', 'resonance-oral-open', 'resonance-xiongqiang-5'],
  },
  {
    id: 'kb-theory-tanxing-01',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案六 · 声音弹性',
    title: '声音弹性：让声音随思想感情变化的能力',
    category: 'theory',
    keywords: ['声音弹性', '音高变化', '虚实', '对比', '明暗', '刚柔', '声音变化', '情感表达'],
    content:
      '声音弹性是声音对不同思想感情的适应能力。单一要素：音高（高低）、音强（强弱）、音长（快慢）、音色（明暗虚实）、气息（深浅疾徐）。对比要素：高与低、强与弱、快与慢、刚与柔、纵与收、厚与薄、明与暗——情感变化正通过这些对比体现。获得途径：先有"情"的动才有"声"的变，气息随情而动是桥梁。训练方法：选择情感色彩对比强烈的语句，先默想情境再发声，录音对比两种情感的声音形式差异是否可感，例如用同一句话分别表达喜悦与悲伤。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['breath-qingshengqi-8'],
  },
  {
    id: 'kb-theory-qingshengqi-01',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案七 · 情声气结合',
    title: '情、声、气的结合：播音发声的总纲',
    category: 'theory',
    keywords: ['情声气', '气随情动', '声随情出', '感情', '气息状态', '播音发声'],
    content:
      '情是内涵（主导）、声是形式（载体）、气是动力（桥梁），要领是"气随情动、声随情出、气生于情而融于声"。不同情感的气息状态：喜气满声高（欢乐时气息上提、声音明快）；悲气沉声缓（悲伤时气息下沉、声音迟缓）；爱气缓声柔（亲切时气息舒缓、声音柔和）；憎气足声硬（愤怒时气息充足、声音强硬）；惧气提声抖（恐惧时气息上提、声音发抖）；急气短声促（着急时气息短促、语速加快）。练习：同一句话（如"你来了"）分别用喜悦、悲伤、亲切、惊讶说出，体会气息与声音的自然变化，先内心有感受、再外在有节制。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['breath-qingshengqi-8'],
  },
  {
    id: 'kb-theory-yaoling-01',
    documentId: 'doc-phonetics-2',
    docTitle: '《语音与发声Ⅱ》课程教案',
    anchor: '教案一 · 播音发声概说',
    title: '播音发声的要求：什么叫"字正腔圆"',
    category: 'theory',
    keywords: ['字正腔圆', '播音发声', '虚实结合', '准确规范', '清晰流畅', '变化自如', '练声'],
    content:
      '播音发声特点：以实声为主的虚实结合，声音清晰圆润；变化幅度不大但层次丰富；接近口语用声、状态自如。要求概括为：准确规范（语音符合普通话标准）、清晰流畅（吐字清楚、语流顺畅）、变化自如（随内容情感灵活调节）。"字正"指声韵调准确、吐字清晰，"腔圆"指共鸣充分、声音圆润响亮。日常练声顺序：先无声练习（口部操、呼吸），再轻声练习（气泡音、单元音），后放大声音（字词、绕口令、稿件），每次 20–30 分钟，少量多次优于一次猛练。',
    version: '2026 春季版',
    status: 'published',
  },

  // ———————————— 普测应试专项 ————————————
  {
    id: 'kb-theory-psc-danyinjie-01',
    documentId: 'doc-psc-tutor',
    docTitle: '普测辅导专项讲义',
    anchor: '项目二 · 单音节字应试训练',
    title: '普测第一题「单音节字」应试技巧',
    category: 'theory',
    keywords: ['单音节字', '第一题', '上声读全', '多音字', '生僻字', '字词朗读', '应试技巧', '普测'],
    content:
      '读单音节字词 100 个，限时 3.5 分钟，共 10 分。技巧：上声（第三声）要读完整——调值 214 的降升都要到位，这是单字题最常见失分点；多音字读最常用的一个音即可；遇到生僻字不要慌，可凭形声字声旁合理推断，读错也不必纠正，马上进入下一字；语速均匀，横向从左到右朗读，不要跳行；声音响亮、字正腔圆。准备策略：重点复习普通话异读词审音表和常用易错字表，每天跟读字表并录音对照。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-sisheng-5'],
  },
  {
    id: 'kb-theory-psc-duoyinjie-01',
    documentId: 'doc-psc-tutor',
    docTitle: '普测辅导专项讲义',
    anchor: '项目三 · 多音节词语应试训练',
    title: '普测第二题「多音节词语」应试技巧',
    category: 'theory',
    keywords: ['多音节词', '第二题', '轻声', '儿化', '变调', '轻重格式', '必读轻声', '应试技巧', '普测'],
    content:
      '读多音节词语约 50 个，限时 2.5 分钟，共 20 分。除语音标准外，还考轻声、儿化、变调和轻重格式。技巧：必读轻声词和儿化词各有 4 个以上，儿化词一般有"儿"字提示，轻声词没有标记要靠平时积累（规矩、朋友、热闹）；上声变调要自然（"美好"读如"梅好"）；双音节词用"中·重"格式，末尾音节读完整饱满；不要一个词一个词蹦着读；读完立即点击"下一题"不要留白等待。失分重灾区：轻声没读出来、儿化卷舌不到位、上声相连不变调。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-qingsheng-erhua-5', 'rhythm-biandiao-5'],
  },
  {
    id: 'kb-theory-psc-langdu-01',
    documentId: 'doc-psc-tutor',
    docTitle: '普测辅导专项讲义',
    anchor: '项目四 · 短文朗读应试训练',
    title: '普测第三题「朗读短文」应试技巧',
    category: 'theory',
    keywords: ['朗读短文', '第三题', '停连', '流畅', '回读', '60篇', '方言语调', '应试技巧', '普测'],
    content:
      '朗读短文 400 个音节，限时 4 分钟，共 30 分。评分看三点：语音标准程度、流畅程度、语调。技巧：忠于原文——不添字、不漏字、不改字、不回读（回读按错误扣分，读错就让它过去）；语速控制在每分钟 200 字左右；按语义停连，不要在词中间破句；语调自然有起伏，避免"唱读""念经式"的固定腔调，也不要夸张表演；读到"//"处（400 音节标记）即可停止。准备：篇目从 60 篇固定题库抽取，提前把每篇读熟 3 遍以上，标注易错字音和长句停连。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-langdu-8'],
  },
  {
    id: 'kb-theory-psc-shuohua-01',
    documentId: 'doc-psc-tutor',
    docTitle: '普测辅导专项讲义',
    anchor: '项目五 · 命题说话应试训练',
    title: '普测第四题「命题说话」应试技巧',
    category: 'theory',
    keywords: ['命题说话', '第四题', '背稿', '提纲', '总分总', '口语化', '缺时', '话题', '应试技巧', '普测'],
    content:
      '命题说话限时 3 分钟，共 40 分，是分值最高也最拉开差距的一项。评分四维度：语音标准度、词汇语法规范度、自然流畅度、缺时扣分。技巧：从两个话题中选最有话说的；用备考时间列关键词提纲，推荐"总—分—总"结构：开头一句点题，中间"首先…其次…此外…"分 2–3 层，每层配一个真实事例，结尾一句收束；内容真实化——讲自己的经历和感受，背网上范文会被扣分；表达口语化——用日常交谈的语气；忘记内容时用过渡句衔接（"说到这里，我还想…"）。备考：把 30 个固定话题归为叙述、说明、议论三类，每类准备 2–3 个通用素材。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-shuohua-8'],
  },

  // ———————————— 播音主持创作基础 ————————————
  {
    id: 'kb-theory-beigao-01',
    documentId: 'doc-creation-basics',
    docTitle: '《播音主持创作基础》教案',
    anchor: '第二章 · 备稿六步',
    title: '备稿六步：朗读播读前的标准准备流程',
    category: 'theory',
    keywords: ['备稿六步', '划分层次', '概括主题', '确定基调', '备稿', '稿件分析', '朗读准备'],
    content:
      '备稿六步：① 划分层次——通读全文，归并自然段为层次，理清逻辑脉络；② 概括主题——用一句话说出稿件中心思想；③ 联系背景——了解写作背景与播出背景，明确针对性；④ 明确目的——播给谁听、要达到什么效果；⑤ 找出重点——最能体现主题的段落和语句；⑥ 确定基调——全篇总的感情色彩和分量（赞扬、怀念、平实、深沉）。广义备稿是平时的知识积累和生活体验，狭义备稿是拿到稿件后的六步分析，二者互补。没有备稿的朗读容易"见字出声"、有口无心。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-langdu-8'],
  },
  {
    id: 'kb-theory-biaoda-01',
    documentId: 'doc-creation-basics',
    docTitle: '《播音主持创作基础》教案',
    anchor: '第三章 · 语言表达技巧',
    title: '语言表达四技巧：停连、重音、语气、节奏',
    category: 'theory',
    keywords: ['停连', '重音', '语气', '节奏', '语言表达', '逻辑重音', '语势', '表达技巧', '朗读技巧'],
    content:
      '停连：语流中声音的中断与连接，依据是语法结构、语义层次和气息需要——停错位置会改变语义（"最贵的一张/值八百美元"与"最贵的/一张值八百美元"）。重音：为突出语义而重读的词或词组，分语法重音和逻辑重音——"我知道你会唱歌"重音落在不同位置语义各不相同。语气：具体思想感情支配下的声音形式，通过高低升降的语势体现。节奏：全篇回环往复形成的抑扬顿挫的整体韵律。四者关系：停连重音是"点"的处理，语气是"句"的处理，节奏是"篇"的处理。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-langdu-8', 'rhythm-tone-flow'],
  },
  {
    id: 'kb-faq-nl-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '语音篇 · Q4',
    title: 'n 和 l 不分怎么办',
    category: 'faq',
    keywords: ['n和l', 'nl不分', '鼻音', '边音', '南京', '牛奶', '老刘', '分不清'],
    content:
      'n、l 不分是方言区学生的典型问题。两者发音部位相同（舌尖中音），区别在于气流通道：n 是鼻音，舌尖抵住上齿龈、软腭下降、气流从鼻腔出；l 是边音，舌尖抵住上齿龈、气流从舌头两边出。自检法：捏住鼻子发"拿 ná"，鼻子被捏就发不出来；发"拉 lā"则不受影响。训练：先做捏鼻对比找感觉，再用对照字表（拿—拉、泥—梨、女—吕、恼—老）逐个慢读，最后绕口令"刘郎恋刘娘"巩固，全程录音回听。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-nl-5'],
  },
  {
    id: 'kb-faq-pingqiao-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '语音篇 · Q5',
    title: '平翘舌不分怎么纠正',
    category: 'faq',
    keywords: ['平翘舌', '翘舌音', '平舌音', 'zhchsh', 'zcs', '四十', '分不清'],
    content:
      '平翘舌混淆指 z c s（平舌）与 zh ch sh（翘舌）互相替代。发音区别：平舌音舌尖平伸、抵住或接近下齿背，舌面接近上齿背成阻；翘舌音舌尖翘起、接触或接近硬腭前部成阻。纠正步骤：① 先练纯发音——把手掌竖在嘴前当"隔板"，发 z 时舌头绝不能碰到手，发 zh 时舌头要翘起来；② 对照字表（资—知、此—尺、四—是、早—找）慢读；③ 绕口令"四十四个字和词"综合巩固；④ 日常说话时"宁可少翘、不可乱翘"，先建立听辨能力再逐步校正发音习惯。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['articulation-pingqiao-5'],
  },
  {
    id: 'kb-faq-shangsheng-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '语音篇 · Q6',
    title: '上声（第三声）总读不完整怎么办',
    category: 'faq',
    keywords: ['上声', '第三声', '214', '读不完整', '只降不升', '声调'],
    content:
      '上声完整调值是 214：先由半低降到低，再升到半高，是一个"先降后升"的曲折调。方言区常见问题是只降不升（读成 21 半上），在单字朗读中会被判为缺陷。纠正方法：① 夸张练习——把 214 的降和升都拉长（如"好 hǎ—ǎo"），故意读得慢而完整，建立肌肉记忆；② 手势辅助——用手先向下再向上划出 V 形轨迹，让动作带动音高；③ 单字巩固：我、好、美、老、小、秒；④ 词语检验："美好、领导、展览"（前两字上声相连，第一个变近似阳平）。注意：语流中上声在非上声前读半上是对的，但普测第一题单字必须读全 214。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['rhythm-sisheng-5'],
  },
  {
    id: 'kb-faq-beigaoqiang-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '考试篇 · Q7',
    title: '命题说话背稿会被识别吗？无话可说怎么办',
    category: 'faq',
    keywords: ['背稿', '命题说话', '无话可说', '没话说', '口语化', '缺时'],
    content:
      '背稿在普测中会被明显识别并扣分：背诵的语流速度均匀、语气平直、没有自然停顿和即兴修正，与真实口语差异明显。正确策略：准备"素材"而不是"成稿"——把 30 个话题归类，每类准备 2–3 个亲身事例（谁、何时、何地、发生了什么、感受如何），考场用"总—分—总"结构即兴组织。无话可说时：用关键词发散法，围绕话题联想人物、事件、感受、评价四个角度；用"小时候—现在—将来"的时间线索展开；宁可说具体的"小事"，不说空泛的"大道理"。',
    version: '2026 春季版',
    status: 'published',
  },
  {
    id: 'kb-faq-qita-01',
    documentId: 'doc-course-faq',
    docTitle: '课程常见问题 FAQ',
    anchor: '练习篇 · Q8',
    title: '练声时嗓子哑了、累了怎么办',
    category: 'faq',
    keywords: ['嗓子哑', '练声', '疲劳', '嘶哑', '用声过度', '嗓子疼'],
    content:
      '练声中出现嗓子哑、累、干痒，说明用声方法或强度有问题，应立即停止当天练习。处理：当天禁声休息或只做无声练习（口部操、呼吸），少量多次喝温水，避免清嗓、耳语和大喊。次日恢复时先做气泡音和哼鸣检查嗓音状态，确认无嘶哑再逐步恢复。预防：每次练习前热身（气泡音、唇颤），练习中保持气息支持不挤嗓子，单次练声不超过 30 分钟。注意：如果嘶哑持续两周以上或伴随疼痛，请停止勉强发声并咨询校医或专业医生，课程练习不能替代医学诊断。',
    version: '2026 春季版',
    status: 'published',
    relatedExerciseIds: ['resonance-qipao-3', 'resonance-hum-3'],
  },
]);

/** 课程资料页的文档级视图 */
export interface KnowledgeDocumentView {
  id: string;
  title: string;
  type: 'theory' | 'software' | 'faq';
  typeLabel: string;
  version: string;
  status: 'draft' | 'published' | 'archived';
  chunkCount: number;
  summary: string;
  updatedAt: string;
}

export function listKnowledgeDocuments(): KnowledgeDocumentView[] {
  const docs = new Map<string, KnowledgeDocumentView>();
  const typeLabel: Record<string, string> = {
    theory: '课程知识卡',
    software: '软件操作手册',
    faq: '常见问题',
  };
  const summaries: Record<string, string> = {
    'doc-theory-textbook':
      '语音声学基础与发声原理：音高、音强、音色、共鸣、呼吸与吐字归音。',
    'doc-phonetics-1':
      '普通话语音系统：音节音素、声母发音与辨正、韵母与四呼、声调调值、拼合规律与语流音变。',
    'doc-phonetics-2':
      '播音发声技巧：胸腹联合呼吸、吐字归音与枣核形、喉部控制、共鸣调节、声音弹性与情声气结合。',
    'doc-psc-tutor':
      '普测四项应试专项：单音节字、多音节词语、朗读短文、命题说话的评分标准与提分技巧。',
    'doc-creation-basics':
      '播音主持创作基础：备稿六步与停连、重音、语气、节奏四达技巧。',
    'doc-au-manual':
      'Adobe Audition 实训教程：录音流程、剪辑降噪、双音轨录音法与导出格式选择。',
    'doc-software-manual':
      '普测实训软件的设备连接、任务创建、录音排查与成绩导出指引。',
    'doc-course-faq': '学生高频问题：练习安排、开口紧张、普测与课程关系、声母辨正与嗓音疲劳。',
  };
  for (const c of knowledgeChunks) {
    const existed = docs.get(c.documentId);
    if (existed) {
      existed.chunkCount += 1;
      continue;
    }
    docs.set(c.documentId, {
      id: c.documentId,
      title: c.docTitle,
      type: c.category,
      typeLabel: typeLabel[c.category] ?? c.category,
      version: c.version,
      status: c.status,
      chunkCount: 1,
      summary: summaries[c.documentId] ?? '',
      updatedAt: '2026-08-01',
    });
  }
  return Array.from(docs.values());
}

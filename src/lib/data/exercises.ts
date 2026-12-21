import type { Exercise, ExerciseCategory } from '@/lib/types';

/** 练习分类元信息 */
export const exerciseCategories: {
  id: ExerciseCategory;
  label: string;
  description: string;
}[] = [
  { id: 'breath', label: '呼吸与气息', description: '建立稳定的气息支持' },
  { id: 'resonance', label: '共鸣与音色', description: '让声音更通透省力' },
  { id: 'articulation', label: '咬字与吐字', description: '字正腔圆的清晰度训练' },
  { id: 'rhythm', label: '节奏与表达', description: '朗读的停连、重音与语速' },
];

/**
 * 练习库（教师已发布，PRD 演示数据 ≥ 4 个不同分类）
 * 挂 globalThis 单例：Next dev 按路由分别编译模块会产生多份模块级数组，
 * 教师自建练习/发布状态变更必须在所有模块实例间共享（4.8 持久化装配同样依赖单例）。
 */
const globalForExercises = globalThis as unknown as { __cdauExercises?: Exercise[] };
export const exercises: Exercise[] = (globalForExercises.__cdauExercises ??= [
  {
    id: 'breath-stable-5',
    practiceText: '一、二、三、四、五、六、七、八、九、十',
    category: 'breath',
    title: '气息稳定 5 分钟',
    objective: '用胸腹联合呼吸完成匀速呼气，让气息输出更平稳',
    durationMin: 5,
    level: '入门',
    preparations: [
      '找一个安静、可以站立的空间，穿不勒腰腹的衣服',
      '练习前 10 分钟不要大量进食',
      '手机调至静音，这 5 分钟只属于你',
    ],
    steps: [
      {
        id: 'b5-s1',
        instruction:
          '站姿放松，双脚与肩同宽。双手放在腰腹两侧，用鼻子缓慢吸气 4 秒，感受腰腹一圈向外扩张，肩膀保持不动。',
        demoText: '先和我一起吸气——感受腰腹像气球一样向四周打开，肩膀放松，不要耸肩。',
        seconds: 60,
      },
      {
        id: 'b5-s2',
        instruction:
          '嘴唇轻闭留一条小缝，发出均匀的「嘶——」声，用 8 秒把气匀速呼完。重复 4 轮，注意气流不要前猛后弱。',
        demoText: '现在呼气，发出均匀的嘶声——像给轮胎缓慢放气，从头到尾保持一样的力度。',
        seconds: 120,
      },
      {
        id: 'b5-s3',
        instruction:
          '把呼气延长到 12 秒，仍然保持均匀。最后 2 轮在呼气时轻声数「一、二、三……」，感受声音搭在气流上的感觉。',
        demoText: '很好，这次我们延长到十二秒。声音要像坐在平稳的气流上，不推、不挤。',
        seconds: 120,
      },
    ],
    selfReviewQuestions: [
      '呼气过程中气流是否保持均匀，没有前猛后弱？',
      '吸气时肩膀是否保持放松不动？',
      '练完后喉咙是否感觉轻松，没有紧绷？',
    ],
    nextFocusOptions: ['呼气时长再延长 4 秒', '关注呼气后半段的稳定', '坐姿下保持同样的气息支持'],
    status: 'published',
  },
  {
    id: 'resonance-hum-3',
    category: 'resonance',
    title: '哼鸣找共鸣 3 分钟',
    objective: '通过闭口哼鸣感受鼻腔与口腔共鸣的位置',
    durationMin: 3,
    level: '入门',
    preparations: [
      '洗净双手，练习中会轻触鼻梁与胸口感受振动',
      '保持环境安静，能听清自己的声音细节',
    ],
    steps: [
      {
        id: 'rh-s1',
        instruction:
          '闭口发「嗯——」（像赞同别人时的应声），音高选最省力的位置。把手指轻放在鼻梁两侧，感受轻微振动，持续 30 秒。',
        demoText: '嗯——找到鼻梁上微微发麻的感觉，那就是鼻腔共鸣的位置。',
        seconds: 45,
      },
      {
        id: 'rh-s2',
        instruction:
          '保持哼鸣，慢慢把音高往下滑再滑回来，像滑梯一样。注意振动位置的变化，重复 5 次。',
        demoText: '嗯——音高慢慢滑下来，再滑回去。感受振动从鼻梁移向胸口。',
        seconds: 60,
      },
      {
        id: 'rh-s3',
        instruction:
          '哼鸣 3 秒后张开嘴变成「啊——」，保持声音位置不掉下来。重复 5 次，体会「声音挂在前上方」的感觉。',
        demoText: '嗯——啊——张开嘴之后，声音还留在刚才哼鸣的位置上，不要掉到喉咙里。',
        seconds: 75,
      },
    ],
    selfReviewQuestions: [
      '是否在鼻梁或胸口感受到明显的振动？',
      '哼鸣转开口音时，声音位置是否保持住了？',
      '整个过程嗓子是否没有挤压感？',
    ],
    nextFocusOptions: ['延长哼鸣的振动感', '开口音保持共鸣位置', '用更省力的音量做同样的练习'],
    status: 'published',
  },
  {
    id: 'articulation-lip-tongue',
    practiceText: '八百标兵奔北坡，炮兵并排北边跑。炮兵怕把标兵碰，标兵怕碰炮兵炮。',
    category: 'articulation',
    title: '唇舌力度与慢速绕口令 6 分钟',
    objective: '唤醒咬字器官，用慢速绕口令练字头清晰度',
    durationMin: 6,
    level: '进阶',
    preparations: ['准备一杯温水，练习间隙小口润喉', '面对镜子可以观察口型（可选）'],
    steps: [
      {
        id: 'al-s1',
        instruction:
          '唇部操：双唇用力向前撮起再向两边咧开，重复 10 次；然后打嘟（唇颤音）15 秒，放松唇部。',
        demoText: '先活动嘴唇——用力撮起来，再展开。然后放松地打嘟，让嘴唇自己颤起来。',
        seconds: 60,
      },
      {
        id: 'al-s2',
        instruction:
          '舌部操：舌尖用力顶左右腮帮各 10 次，再顺时针、逆时针绕齿龈各 5 圈。',
        demoText: '接下来是舌头——舌尖顶左腮、顶右腮，要有被顶起的小鼓包。',
        seconds: 60,
      },
      {
        id: 'al-s3',
        instruction:
          '慢速绕口令「八百标兵奔北坡」，一字一顿，把每个声母「叼住」，b/p 要有爆发力。先慢 3 遍，再中速 2 遍。',
        demoText: '八、百、标、兵、奔、北、坡——每个字头像小锤子一样敲出来，不着急连起来。',
        seconds: 150,
      },
    ],
    selfReviewQuestions: [
      '慢速时每个声母是否都交代清楚了？',
      '加速后清晰度是否保持了八成以上？',
      '唇舌是否有微微发热、被唤醒的感觉？',
    ],
    nextFocusOptions: ['保持字头力度提升到中速', '换一组鼻音绕口令', '把清晰度带入一段朗读'],
    status: 'published',
  },
  {
    id: 'rhythm-tone-flow',
    practiceText: '盼望着，盼望着，东风来了，春天的脚步近了。一切都像刚睡醒的样子，欣欣然张开了眼。山朗润起来了，水涨起来了，太阳的脸红起来了。',
    category: 'rhythm',
    title: '意群停顿与重音朗读 8 分钟',
    objective: '按意群设计停顿与重音，让朗读有节奏感',
    durationMin: 8,
    level: '进阶',
    preparations: [
      '准备本次朗读文本：《春》选段（练习中会逐句展示）',
      '一支笔，用于在文本上标记停顿与重音（可在心中标记）',
    ],
    steps: [
      {
        id: 'rt-s1',
        instruction:
          '默读文本，按意思划分意群：在意思完整的一组词后标「/」，在最重要的词下标重音点。',
        demoText: '盼望着，盼望着，东风来了，春天的脚步近了。先别急着读出声，先用眼睛找到句子的骨架。',
        seconds: 90,
      },
      {
        id: 'rt-s2',
        instruction:
          '慢速朗读一遍，严格执行标记：意群之间停顿半拍，重音词声音稍加重、放慢。',
        demoText: '盼望着——盼望着——东风来了。停顿的地方把气息留住，重音落在「来」字上。',
        seconds: 120,
      },
      {
        id: 'rt-s3',
        instruction:
          '回到正常语速朗读第二遍，保留节奏设计但让停顿更自然。读完后回想：哪一处停顿最让你满意？',
        demoText: '这次把标记藏在心里，像平时说话一样自然地读出来，节奏还在，但听不出刻意。',
        seconds: 150,
      },
    ],
    selfReviewQuestions: [
      '停顿是否都落在意群边界，而不是句子中间？',
      '重音词是否听得出来，且不突兀？',
      '第二遍是否比第一遍更自然流畅？',
    ],
    nextFocusOptions: ['换一段议论性文本练节奏', '把停顿半拍延长为一拍', '录音回听自己的重音设计（2.0）'],
    status: 'published',
  },
  {
    id: 'breath-quick-slow',
    category: 'breath',
    title: '快吸慢呼 4 分钟',
    objective: '训练快速补气与慢速控制呼气的切换能力',
    durationMin: 4,
    level: '进阶',
    preparations: ['在「气息稳定 5 分钟」之后练习效果更好'],
    steps: [
      {
        id: 'bq-s1',
        instruction:
          '像闻花香一样用鼻子快速吸满气（2 秒内），然后屏住 2 秒，感受气息储存在腰腹。',
        demoText: '快速吸气——像突然闻到一阵花香。停一停，别急着呼出去。',
        seconds: 45,
      },
      {
        id: 'bq-s2',
        instruction:
          '用 10 秒缓慢呼气发「嘶——」，重复 6 轮。快吸与慢呼之间的转换要干脆，不拖泥带水。',
        demoText: '吸得快，呼得慢。这一快一慢之间，就是朗诵时补气不被人察觉的秘密。',
        seconds: 120,
      },
    ],
    selfReviewQuestions: [
      '快速吸气是否做到了无声、不耸肩？',
      '慢呼 10 秒是否全程均匀？',
    ],
    nextFocusOptions: ['在朗读句子间隙练快吸补气', '把慢呼延长到 14 秒'],
    status: 'published',
  },
  {
    id: 'resonance-oral-open',
    practiceText: '阳光、海浪、花朵、明亮',
    category: 'resonance',
    title: '打开牙关与口腔共鸣 5 分钟',
    objective: '通过打开牙关扩大口腔空间，改善音色闷暗',
    durationMin: 5,
    level: '入门',
    preparations: ['先做 1 分钟哼鸣热身（可回顾「哼鸣找共鸣」的第一步）'],
    steps: [
      {
        id: 'ro-s1',
        instruction:
          '半打哈欠的状态打开口腔后部，保持软腭抬起，发「啊——」5 秒，重复 5 次。感受声音在口腔中变「圆」。',
        demoText: '像含着半口水说话的感觉——后口腔打开，啊——声音一下子变得圆润了。',
        seconds: 90,
      },
      {
        id: 'ro-s2',
        instruction:
          '用打开的状态读词语：「阳光、海浪、花朵、明亮」，每个词都保持牙关打开，重复 3 组。',
        demoText: '阳光——海浪——让每个字都在打开的口腔里滚一圈再出来。',
        seconds: 90,
      },
    ],
    selfReviewQuestions: [
      '打开牙关后音色是否比闭合状态更明亮？',
      '读词语时是否保持了打开状态没有回缩？',
    ],
    nextFocusOptions: ['把打开状态带入短句', '录音对比打开前后的音色（2.0）'],
    status: 'published',
  },
  {
    id: 'breath-count-gourd',
    practiceText: '一个葫芦，两个葫芦，三个葫芦，四个葫芦，五个葫芦，六个葫芦，七个葫芦，八个葫芦，九个葫芦，十个葫芦。',
    category: 'breath',
    title: '数葫芦气息挑战',
    objective: '一口气匀速数葫芦，训练呼气的持久与稳定',
    durationMin: 5,
    level: '入门',
    preparations: [
      '站立练习，保持呼吸道通畅',
      '先完成一轮缓慢的腹式呼吸热身',
      '不要憋到头晕，量力而行',
    ],
    steps: [
      {
        id: 'bcg-s1',
        instruction:
          '慢吸慢呼：用鼻子吸气 4 秒至七八成满，然后匀速数「一个葫芦、两个葫芦……」，一口气能数多少算多少，记录数字。重复 3 轮。',
        demoText: '一个葫芦，两个葫芦，三个葫芦——声音保持一样大小，不要越数越弱。',
        seconds: 150,
      },
      {
        id: 'bcg-s2',
        instruction:
          '快吸慢呼：快速吸气 1 秒（像被吓了一跳），立即控制两肋张开，发均匀的「丝——」音 20 秒以上。重复 3 轮。',
        demoText: '快吸——控制住！让气息像细线一样均匀地拉出来，不要一下子泄掉。',
        seconds: 120,
      },
    ],
    selfReviewQuestions: [
      '数葫芦时声音是否从头到尾保持一样响？',
      '最后几个葫芦是否靠挤嗓子硬撑？（应该是靠气息控制）',
      '快吸时是否真的做到了「快而无声」？',
    ],
    nextFocusOptions: ['一口气数葫芦突破自己的纪录', '快吸慢呼延长到 30 秒', '把气息控制带进绕口令'],
    status: 'published',
  },
  {
    id: 'breath-huanqi-5',
    practiceText: '盼望着，盼望着，东风来了，春天的脚步近了。出东门，过大桥，大桥底下一树枣，拿着竿子去打枣，青的多，红的少。',
    category: 'breath',
    title: '换气与补气训练',
    objective: '学会偷气、抢气、就气三种补气方法，长句不断气',
    durationMin: 5,
    level: '进阶',
    preparations: [
      '准备一段 100 字左右的长句稿件（新闻或散文均可）',
      '已经完成过基础气息稳定练习',
    ],
    steps: [
      {
        id: 'bh-s1',
        instruction:
          '就气练习：在标点的自然停顿处顺势补气，读「盼望着，盼望着，东风来了，春天的脚步近了。」每个逗号处快速无声地补一口气。',
        demoText: '盼望着（补气），盼望着（补气），东风来了（补气），春天的脚步近了。',
        seconds: 90,
      },
      {
        id: 'bh-s2',
        instruction:
          '偷气练习：读长句「出东门，过大桥，大桥底下一树枣，拿着竿子去打枣，青的多红的少」，在语义允许处极快地偷吸半口气，保持语流不断。',
        demoText: '出东门，过大桥，大桥底下一树枣——在中间偷偷补半口气，听众几乎察觉不到。',
        seconds: 120,
      },
      {
        id: 'bh-s3',
        instruction:
          '综合应用：自选一段 60 秒的新闻稿，先标出所有换气点，再朗读录音，回听检查换气是否无声、位置是否恰当。',
        demoText: '记住换气五要领：句首换气、换气无声、进气快而适度、位置恰当、随情变化。',
        seconds: 90,
      },
    ],
    selfReviewQuestions: [
      '换气时有没有明显的吸气声？',
      '长句读到结尾是否气息见底、声音变弱？',
      '换气点是否都在语义允许的位置，没有破句？',
    ],
    nextFocusOptions: ['更长稿件的换气设计', '偷气速度再快一点', '在朗读短文练习中应用换气'],
    status: 'published',
  },
  {
    id: 'articulation-kouqiang-cao',
    category: 'articulation',
    title: '口部操：唤醒唇舌',
    objective: '通过唇部与舌部操增强咬字器官的力量与灵活度',
    durationMin: 5,
    level: '入门',
    preparations: [
      '洗净双手和面部，放松面部肌肉',
      '可以对着镜子做，观察动作是否到位',
    ],
    steps: [
      {
        id: 'akc-s1',
        instruction:
          '唇部四动作：喷（双唇紧闭后突然打开发出「p」）、咧（嘴角向两边咧开）、撇（双唇撮起向左右撇）、绕（双唇撮起顺时针逆时针绕圈）。每个动作 8 拍。',
        demoText: '喷、咧、撇、绕——唇部动作要夸张到位，感觉嘴唇「活」了起来。',
        seconds: 120,
      },
      {
        id: 'akc-s2',
        instruction:
          '舌部四动作：刮（舌尖抵下齿背，舌面刮上齿龈）、顶（舌尖用力顶左右脸颊）、伸（舌头尽力前伸再收回）、立（舌头在口腔内左右立起翻转）。每个动作 8 拍。',
        demoText: '刮、顶、伸、立——舌头要有力度，像在做体操。',
        seconds: 120,
      },
      {
        id: 'akc-s3',
        instruction:
          '打开口腔：提颧肌（微笑状）、打牙关（像咬苹果一样张开）、挺软腭（半打哈欠）、松下巴（自然下垂）。保持 10 秒，重复 3 次。',
        demoText: '提颧肌、打牙关、挺软腭、松下巴——口腔像含了一个鸡蛋，空间打开了。',
        seconds: 60,
      },
    ],
    selfReviewQuestions: [
      '做完后唇舌是否有微微发酸的感觉？（说明练到位了）',
      '打开口腔后说话是否感觉字音更响亮？',
    ],
    nextFocusOptions: ['口部操后立即做绕口令', '每天练声前固定做一遍'],
    status: 'published',
  },
  {
    id: 'articulation-zaohuxing-5',
    practiceText: '庄、窗、双、光。兰个南瓜拉过去，山东出产好苹果。',
    category: 'articulation',
    title: '吐字归音·枣核形',
    objective: '把每个音节读成头小尾大中间饱满的「枣核形」',
    durationMin: 5,
    level: '进阶',
    preparations: [
      '已完成口部操热身',
      '准备纸笔记录自己易「吃字」的音节',
    ],
    steps: [
      {
        id: 'azx-s1',
        instruction:
          '单音节慢读：「庄、窗、双、光」，每个字拉长发音，体会字头（zh/ch/sh/g）短促有力、字腹（a）拉开立起、字尾（ng）弱收到位的过程。',
        demoText: '庄 zhuāng——zh 叼住弹出，a 拉开立起，ng 归音到位。整个字像一颗两头尖中间圆的枣核。',
        seconds: 120,
      },
      {
        id: 'azx-s2',
        instruction:
          '句段练习：「兰个南瓜拉过去，山东出产好苹果」，每个字都按枣核形完整交代，先慢速读 2 遍，再常速读 2 遍。',
        demoText: '兰个南瓜拉过去——每个字的韵腹都要拉开，字尾都要收住，不能含混带过。',
        seconds: 120,
      },
    ],
    selfReviewQuestions: [
      '慢读时能否清楚感觉到字头、字腹、字尾三段？',
      '常速读时字尾是否仍然到位，没有「吃字」？',
      '录音回听，哪个音节的归音最不到位？',
    ],
    nextFocusOptions: ['把枣核形带入绕口令', '重点练自己归音最差的韵尾'],
    status: 'published',
  },
  {
    id: 'articulation-nl-5',
    practiceText: '拿—拉、泥—梨、女—吕、恼—老、牛—刘、娘—良。刘郎恋刘娘，刘娘念刘郎，郎恋娘来娘念郎。',
    category: 'articulation',
    title: 'n/l 辨正特训',
    objective: '分清鼻音 n 与边音 l，改掉「牛奶」读成「流来」',
    durationMin: 5,
    level: '入门',
    preparations: [
      '洗净双手，练习中会捏鼻子自检',
      '准备录音设备回听对比',
    ],
    steps: [
      {
        id: 'anl-s1',
        instruction:
          '捏鼻自检：捏住鼻子发「拿 ná」，鼻子被捏就发不出来（鼻音）；再发「拉 lā」，捏不捏鼻子都能发（边音）。交替练习 10 次，建立气流通道的肌肉感觉。',
        demoText: 'n 的气流走鼻腔，l 的气流走舌头两边。捏住鼻子一试就知道。',
        seconds: 90,
      },
      {
        id: 'anl-s2',
        instruction:
          '对照字表慢读：拿—拉、泥—梨、女—吕、恼—老、牛—刘、娘—良，每组先慢读 2 遍再连读 2 遍。',
        demoText: '拿——拉，泥——梨。注意两个字的舌尖位置一样，区别只在气流走鼻子还是走两边。',
        seconds: 120,
      },
      {
        id: 'anl-s3',
        instruction:
          '绕口令巩固：「刘郎恋刘娘，刘娘念刘郎，郎恋娘来娘念郎」。先慢后快，录音回听每个 l 和 n 是否清晰。',
        demoText: '刘郎恋刘娘——先一字一顿读准，再逐渐加快，快而不乱。',
        seconds: 90,
      },
    ],
    selfReviewQuestions: [
      '捏鼻自检时能否明确区分 n 和 l 的气流通道？',
      '绕口令加速后 n/l 是否仍然清晰不混？',
      '日常词语（牛奶、河南、努力）能否读准？',
    ],
    nextFocusOptions: ['找一份 n/l 辨正字表完整过一遍', '在日常说话中有意识纠正'],
    status: 'published',
  },
  {
    id: 'articulation-pingqiao-5',
    practiceText: '资—知、此—尺、四—是、早—找、草—吵、送—剩。四十四个字和词，组成一组子词丝的绕口词。桃子李子梨子栗子橘子柿子槟子榛子，栽满院子村子和寨子。',
    category: 'articulation',
    title: '平翘舌辨正特训',
    objective: '分清平舌 z c s 与翘舌 zh ch sh，读准「四」和「十」',
    durationMin: 5,
    level: '入门',
    preparations: [
      '完成口部操热身，舌头保持灵活',
      '准备录音设备回听对比',
    ],
    steps: [
      {
        id: 'apq-s1',
        instruction:
          '纯发音对比：发 z 时舌尖平伸抵下齿背；发 zh 时舌尖翘起接近硬腭前部。手掌竖在嘴前当「隔板」：发平舌时舌头不能碰手，发翘舌时舌头翘起来。交替 10 组。',
        demoText: 'z——舌尖平放；zh——舌尖翘起。一个平一个翘，动作完全不同。',
        seconds: 90,
      },
      {
        id: 'apq-s2',
        instruction:
          '对照字表慢读：资—知、此—尺、四—是、早—找、草—吵、送—剩，每组慢读 2 遍再连读 2 遍。',
        demoText: '资——知，四——是。先听出区别，再读出区别。',
        seconds: 120,
      },
      {
        id: 'apq-s3',
        instruction:
          '绕口令综合：「四十四个字和词，组成一组子词丝的绕口词。桃子李子梨子栗子橘子柿子槟子榛子，栽满院子村子和寨子。」先慢后快，录音检查。',
        demoText: '四是四，十是十，十四是十四，四十是四十——谁说十四是四十，就罚他说十四遍。',
        seconds: 90,
      },
    ],
    selfReviewQuestions: [
      '能否稳定听出平舌与翘舌的区别？',
      '绕口令加速后平翘舌是否仍然准确？',
      '日常词语（知道、吃饭、思想）能否读准？',
    ],
    nextFocusOptions: ['整理自己常错的平翘舌词语表', '在朗读短文中保持平翘舌准确'],
    status: 'published',
  },
  {
    id: 'rhythm-sisheng-5',
    practiceText: '妈、麻、马、骂。学好声韵辨四声，阴阳上去要分明。部位方法须找准，开齐合撮属口形。花红柳绿、山明水秀、风调雨顺、心明眼亮。',
    category: 'rhythm',
    title: '声调夸张训练',
    objective: '把四声调值 55/35/214/51 读足读满，纠正声调缺陷',
    durationMin: 5,
    level: '入门',
    preparations: [
      '用手势辅助：阴平平推、阳平上扬、上声划 V、去声下劈',
      '保持环境安静，能听清自己的音高变化',
    ],
    steps: [
      {
        id: 'rss-s1',
        instruction:
          '单字夸张四声：「妈 mā、麻 má、马 mǎ、骂 mà」，每个声调都拉长读满，手势同步比划调值走向。重点把上声 mǎ 的 214 降升读完整。',
        demoText: '妈——高高平；麻——往上升；马——先降再升，拐个弯；骂——从高猛降到低。',
        seconds: 120,
      },
      {
        id: 'rss-s2',
        instruction:
          '四声歌练习：「学好声韵辨四声，阴阳上去要分明。部位方法须找准，开齐合撮属口形。」逐句朗读，每个字的声调都读到位。',
        demoText: '学好声韵辨四声——每个字的调值都要站得住，不飘不塌。',
        seconds: 120,
      },
      {
        id: 'rss-s3',
        instruction:
          '词语检验：「花红柳绿、山明水秀、风调雨顺、心明眼亮」，这些成语正好按阴阳上去排列，读准每个字的声调。',
        demoText: '花红柳绿——阴平阳平上声去声，四个声调一轮，像走了一遍楼梯。',
        seconds: 60,
      },
    ],
    selfReviewQuestions: [
      '上声是否读出了完整的降升过程？',
      '阳平是否升到了 5 度的高度？',
      '录音回听，哪个声调最不稳定？',
    ],
    nextFocusOptions: ['重点突破自己最弱的声调', '把四声读准带入字表朗读'],
    status: 'published',
  },
  {
    id: 'rhythm-biandiao-5',
    practiceText: '美好、领导、展览、水果、演讲。老师、北京、好玩、早晨。一样、一定、一天、一年；不对、不怕、不行、不来。',
    category: 'rhythm',
    title: '上声变调与「一、不」变调',
    objective: '让语流中的变调自然自动化，不再生硬',
    durationMin: 5,
    level: '进阶',
    preparations: [
      '已能稳定读准单字四声',
      '准备录音设备回听',
    ],
    steps: [
      {
        id: 'rbd-s1',
        instruction:
          '双上声变调：「美好、领导、展览、水果、演讲」，前一个上声变近似阳平（读如「梅好」）。先慢读体会，再常速连读。',
        demoText: '美好——「美」不再读完整的 214，变得像「梅」。两个三声在一起，前面那个让一让。',
        seconds: 90,
      },
      {
        id: 'rbd-s2',
        instruction:
          '半上练习：「老师、北京、好玩、早晨」，上声在非上声前读半上（只降不升）。对比单字的完整上声，体会区别。',
        demoText: '老师——「老」在这里只降不升，和单独念「老 lǎo」不一样。',
        seconds: 90,
      },
      {
        id: 'rbd-s3',
        instruction:
          '「一、不」变调造句：用「一样、一定、一天、一年、不对、不怕、不行、不来」各造一个短句并朗读，录音检查变调是否到位。',
        demoText: '「一」在去声前变阳平：一样、一定；在非去声前读去声：一天、一年。「不」在去声前变阳平：不对。',
        seconds: 120,
      },
    ],
    selfReviewQuestions: [
      '双上声相连时前字是否自然变调，没有硬读两个完整 214？',
      '「一、不」的变调是否符合规则？',
      '语流中变调是否自动化，不需要刻意思考？',
    ],
    nextFocusOptions: ['在多音节词表朗读中应用变调', '挑战三上声相连词语（展览馆、纸老虎）'],
    status: 'published',
  },
  {
    id: 'rhythm-qingsheng-erhua-5',
    practiceText: '规矩、朋友、葡萄、耳朵、月亮、石头、妈妈、看看。花儿、鸟儿、一块儿、一点儿、小孩儿、花瓣儿。咱们去公园看花儿吧，妈妈给孩子们买了一点儿吃的。',
    category: 'rhythm',
    title: '轻声与儿化专项',
    objective: '读准必读轻声词与儿化词，攻克普测第二题失分点',
    durationMin: 5,
    level: '进阶',
    preparations: [
      '准备课程提供的必读轻声词表与儿化词表',
      '准备录音设备回听',
    ],
    steps: [
      {
        id: 'rqe-s1',
        instruction:
          '轻声词慢读：「规矩、朋友、葡萄、耳朵、月亮、石头、妈妈、看看」，后字读得又轻又短，一带而过。每词 2 遍。',
        demoText: '规矩——「矩」轻轻带过，像蜻蜓点水。轻声不是不要了，是又轻又短。',
        seconds: 120,
      },
      {
        id: 'rqe-s2',
        instruction:
          '儿化词慢读：「花儿、鸟儿、一块儿、一点儿、小孩儿、花瓣儿」，卷舌动作自然，「儿」不独立成音节。每词 2 遍。',
        demoText: '花儿——「花」的韵腹一出来就卷舌，成一个音，不是「花」加「儿」两个音。',
        seconds: 120,
      },
      {
        id: 'rqe-s3',
        instruction:
          '句中巩固：读句子「咱们去公园看花儿吧，妈妈给孩子们买了一点儿吃的。」轻声儿化自然带出，录音回听。',
        demoText: '把轻声和儿化放进句子里，要像说话一样自然，不要一个词一个词地蹦。',
        seconds: 60,
      },
    ],
    selfReviewQuestions: [
      '轻声词的后字是否足够轻短？',
      '儿化是否一个音节完成，没有读成两个音节？',
      '句子朗读中轻声儿化是否自然不生硬？',
    ],
    nextFocusOptions: ['完整过一遍必读轻声词表', '在多音节词模拟测试中检验'],
    status: 'published',
  },
  {
    id: 'rhythm-langdu-8',
    practiceText: '盼望着，盼望着，东风来了，春天的脚步近了。一切都像刚睡醒的样子，欣欣然张开了眼。山朗润起来了，水涨起来了，太阳的脸红起来了。小草偷偷地从土里钻出来，嫩嫩的，绿绿的。园子里，田野里，瞧去，一大片一大片满是的。',
    category: 'rhythm',
    title: '朗读停连与重音设计',
    objective: '用备稿六步给短文做停连重音标记，读出层次感',
    durationMin: 8,
    level: '进阶',
    preparations: [
      '选一篇普测朗读题库中的短文（300 字左右）',
      '准备铅笔做标记：「/」停顿、「^」连接、「·」重音',
    ],
    steps: [
      {
        id: 'rld-s1',
        instruction:
          '备稿分析：通读短文 2 遍，用一句话概括主题，确定感情基调（平实、赞扬、怀念等），标出不认识的字并查准字音。',
        demoText: '先别急着出声。这篇文章讲什么？要用什么样的感情读？把基调定下来。',
        seconds: 150,
      },
      {
        id: 'rld-s2',
        instruction:
          '技巧标注：用铅笔标出主要停顿（/）、连接（^）和重音（·）。原则：按语义停连不破句，重音只标最关键的词。',
        demoText: '「最贵的一张/值八百美元」和「最贵的/一张值八百美元」意思完全不同。停顿位置决定语义。',
        seconds: 150,
      },
      {
        id: 'rld-s3',
        instruction:
          '朗读录音：按标注朗读全文并录音，语速控制在每分钟约 200 字；回听检查停连是否自然、重音是否突出、有无唱读腔。',
        demoText: '现在按你的设计读出来。技巧是手段，把意思清楚地送到听的人耳朵里才是目的。',
        seconds: 180,
      },
    ],
    selfReviewQuestions: [
      '停顿是否都在语义完整处，没有破句？',
      '重音是否突出了语句的核心信息？',
      '回听时是否还有「念经式」的平调？',
    ],
    nextFocusOptions: ['换一篇陌生短文限时备稿', '重点打磨长句的停连设计'],
    status: 'published',
  },
  {
    id: 'rhythm-shuohua-8',
    category: 'rhythm',
    title: '命题说话构思训练',
    objective: '用关键词发散法 1 分钟搭出说话提纲，做到有话可说',
    durationMin: 8,
    level: '进阶',
    preparations: [
      '准备纸笔和一个普测话题（如「我的愿望」「我喜爱的动物」）',
      '准备计时器与录音设备',
    ],
    steps: [
      {
        id: 'rsh-s1',
        instruction:
          '关键词发散：围绕话题快速写下 5 个关键词——相关的人物、事件、感受、评价各至少一个。限时 1 分钟。',
        demoText: '比如「我的愿望」：什么时候有的这个愿望？和谁有关？为此做过什么？现在怎么想？',
        seconds: 90,
      },
      {
        id: 'rsh-s2',
        instruction:
          '搭建「总—分—总」提纲：开头一句点题；中间用「首先…其次…此外…」分 2–3 层，每层配一个真实事例；结尾一句收束。限时 2 分钟。',
        demoText: '开头点题一句话，中间三层各带一个小故事，结尾回到主题。真实的经历永远比背诵的范文动听。',
        seconds: 150,
      },
      {
        id: 'rsh-s3',
        instruction:
          '3 分钟说话演练：按提纲进行完整 3 分钟说话并录音；卡壳时用过渡句衔接（「说到这里，我还想…」），不冷场超过 3 秒。',
        demoText: '说满三分钟，用日常交谈的语气。忘了就看看关键词，自然地接下去。',
        seconds: 240,
      },
    ],
    selfReviewQuestions: [
      '提纲是否在 3 分钟内搭好，且结构完整？',
      '说话中是否有超过 3 秒的冷场或明显背稿腔？',
      '内容是否真实具体，有事例支撑？',
    ],
    nextFocusOptions: ['换一个话题再来一轮', '压缩构思时间到 1 分钟', '重点打磨开头 30 秒'],
    status: 'published',
  },
  {
    id: 'resonance-qipao-3',
    category: 'resonance',
    title: '气泡音放松喉部',
    objective: '用气泡音按摩声带、检查喉部紧张度',
    durationMin: 3,
    level: '入门',
    preparations: [
      '适合清晨起床后或练声疲劳时做',
      '刚吃饱或嗓子急性发炎时不要做',
    ],
    steps: [
      {
        id: 'rqp-s1',
        instruction:
          '放松颈部：轻轻左右摇头、低头抬头各 4 次，用手指轻按喉部两侧，确认没有紧绷感。',
        demoText: '先让脖子和喉咙彻底放松，气泡音才能发得出来。',
        seconds: 60,
      },
      {
        id: 'rqp-s2',
        instruction:
          '发气泡音：用微弱的气息发「啊——」，让声音变成断续的、像水泡破裂的「咕嘟」声，持续 5 秒，重复 5 次。',
        demoText: '气息一点点就好，声音像一串小水泡从喉咙里冒出来。发不出来说明气多了或喉咙紧了。',
        seconds: 90,
      },
      {
        id: 'rqp-s3',
        instruction:
          '气泡音滑向正常音：从气泡音自然滑到舒适的「啊」音，保持喉部放松状态不变，重复 5 次。',
        demoText: '咕嘟咕嘟——啊——。记住这个放松的位置，一会儿练声也要保持它。',
        seconds: 30,
      },
    ],
    selfReviewQuestions: [
      '气泡音是否均匀断续，没有中断或挤卡？',
      '发完后喉部是否感觉放松舒适？',
    ],
    nextFocusOptions: ['把气泡音作为每天练声前的固定热身', '疲劳时用气泡音检查嗓音状态'],
    status: 'published',
  },
  {
    id: 'resonance-xiongqiang-5',
    category: 'resonance',
    title: '胸腔共鸣体验',
    objective: '找到胸腔振动感，让低音更宽厚结实',
    durationMin: 5,
    level: '进阶',
    preparations: [
      '洗净双手，练习中会手按胸口感受振动',
      '已完成哼鸣找共鸣练习更佳',
    ],
    steps: [
      {
        id: 'rxq-s1',
        instruction:
          '低音「啊」练习：手按胸口，用自然音高偏低的位置发「啊——」，感受胸腔的振动；逐步向下滑动音高，振动感应更明显。',
        demoText: '啊——手放在胸口，像摸一台低音炮，找到那种嗡嗡的振动。',
        seconds: 120,
      },
      {
        id: 'rxq-s2',
        instruction:
          '夸大上声练习：读「好、美、老、小」，把上声的下降部分故意压到最低，体会声音「沉到胸口」的感觉。',
        demoText: '好——把音降到底，让声音落在胸腔里，而不是吊在喉咙上。',
        seconds: 90,
      },
      {
        id: 'rxq-s3',
        instruction:
          '句段应用：用胸腔共鸣读沉稳的句子「夕阳渐渐落下，大地一片宁静」，录音对比加入胸腔共鸣前后的音色。',
        demoText: '沉稳的内容配沉稳的声音。让低音托住整句话，但不要故意压喉。',
        seconds: 90,
      },
    ],
    selfReviewQuestions: [
      '低音时胸口是否有明显振动感？',
      '追求宽厚时有没有压喉、挤喉？',
    ],
    nextFocusOptions: ['在朗读中根据内容调节共鸣位置', '与口腔共鸣练习结合做上下滑动'],
    status: 'published',
  },
  {
    id: 'breath-qingshengqi-8',
    practiceText: '你来了。太好了，我们终于成功了！他走了，再也没有回来。别怕，有我在呢。',
    category: 'breath',
    title: '情声气对比练习',
    objective: '体会「气随情动、声随情出」，让声音有真实情感',
    durationMin: 8,
    level: '进阶',
    preparations: [
      '选择一段可以独处的时间，允许自己投入情感',
      '准备录音设备做前后对比',
    ],
    steps: [
      {
        id: 'bqs-s1',
        instruction:
          '同一句话四种情感：用「你来了」分别表达喜悦、悲伤、亲切、惊讶，每种先说前默想 3 秒情境，再开口。',
        demoText: '先让心里有画面、有感受，声音自然会变。喜悦时气往上走，悲伤时气往下沉。',
        seconds: 150,
      },
      {
        id: 'bqs-s2',
        instruction:
          '情感短句练习：「太好了，我们终于成功了！」（喜气满声高）；「他走了，再也没有回来。」（悲气沉声缓）；「别怕，有我在呢。」（爱气缓声柔）。',
        demoText: '喜——气满声高；悲——气沉声缓；爱——气缓声柔。情感一变，气息和声音跟着变。',
        seconds: 150,
      },
      {
        id: 'bqs-s3',
        instruction:
          '录音对比：任选一个短句，先用「没有感情」的平调读一遍录音，再投入真实情感读一遍录音，回听对比两者的差别。',
        demoText: '听一听：有感受和没感受，声音是不是判若两人？这就是情声气结合的力量。',
        seconds: 180,
      },
    ],
    selfReviewQuestions: [
      '不同情感下气息状态是否有可感知的变化？',
      '投入情感的版本是否明显比平调版本更打动人？',
      '表达时是否「内心有感受，外在有节制」，没有过度夸张？',
    ],
    nextFocusOptions: ['在朗读短文中找情感变化点', '尝试更复杂的复合情感（悲喜交加）'],
    status: 'published',
  },
]);

export function getExerciseById(id: string): Exercise | undefined {
  return exercises.find((e) => e.id === id);
}

/** getExerciseById 的别名（录音分析模块使用） */
export function getExercise(id: string): Exercise | undefined {
  return getExerciseById(id);
}

export function listExercises(): Exercise[] {
  return exercises;
}

export function listPublishedExercises(category?: ExerciseCategory): Exercise[] {
  return exercises.filter(
    (e) => e.status === 'published' && (!category || e.category === category),
  );
}

# 项目上下文

「小麦」—— 音频节目播音与主持 AI 智能教学与陪练智能体，成都艺术职业大学《语音与发声》课程的 AI 课程助教。产品骨架为「学—练—评—伴」闭环：课程知识答疑、普测软件指导、发声练习与自评、学伴陪伴。品牌主名「小麦」，副标题「音频节目播音与主持AI智能教学与陪练智能体」（/api/auth-brand 下发 name+subtitle，登录/注册页品牌区展示）。

### 版本技术栈

- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4
- **AI 能力**: coze-coding-dev-sdk（LLM 流式 / TTS / ASR）+ S3 私有对象存储（录音）
- **设计语言**: 「晨光声场 · 明快音乐」（4.0 浅色体系），全部色彩来自 `src/app/globals.css` 中的 token，禁止散落色值（详见 DESIGN.md）
- **2.0 已上线**: 录音反馈标注（PRD 4.8）——浏览器端真实 DSP + ASR 转写 + LLM 播音规范标注
- **认证**: Supabase Auth（邮箱密码登录）+ `user_profiles` 角色表（student/teacher，RLS 场景 D），双端共用 /login 按账号角色分发

## 目录结构

```
├── src/
│   ├── app/                        # 页面路由
│   │   ├── page.tsx                # 首页「今天的声场」
│   │   ├── chat/page.tsx           # 问问助教（SSE 流式对话工作台）
│   │   ├── practice/page.tsx       # 练习室（技能练习/播音范本双 Tab + 自由上传入口卡）
│   │   ├── practice/[id]/page.tsx  # 沉浸式练习流程（目标→要点→示范→计时→录音分析→自评→下一步）
│   │   ├── practice/scripts/[id]/page.tsx # 范本朗读页（衬线大字稿件→播读提示→TTS 示范→录音分析）
│   │   ├── upload/page.tsx         # 自由上传音频分析（不绑定练习，可附朗读原文比对）
│   │   ├── library/page.tsx        # 课程资料（知识卡/软件手册/FAQ + 分步排障 + 转人工）
│   │   ├── me/page.tsx             # 我的成长（学习日历/记录/反馈标注历史/录音与授权管理）
│   │   ├── login/page.tsx          # 登录页（双端共用，按账号角色分发；4.5「声音肖像」呼吸优化版：右侧乳白面板 + 字符消散遮罩 + 胸颈呼吸光 + DEV 体验账号折叠）
│   │   ├── register/page.tsx       # 学生注册页（教师账号由管理端预置）
│   │   ├── teacher/                # 教师端（班级学情分析/学生管理/资料管理；学生画像独立页 students/[userId]；旧 /teacher/exercises 与 /teacher/insights 301 至新页）
│   │   └── api/                    # API 路由（见下）
│   ├── components/
│   │   ├── shell/                  # 应用外壳（含未读反馈铃铛）、Logo、教师端外壳、breath-field 学生端背景（4.3）/ teacher-field 教师端背景（4.4）
│   │   ├── chat/                   # 场景配置、回答卡片（引用/动作/安全提示/听回答）
│   │   ├── agent/                  # 智能体图形：voice-field 声场画布（五态）
│   │   ├── practice/               # 2.0：consent-card 授权卡 / record-panel 录音面板 / feedback-report-card 反馈标注卡 / upload-panel 自由上传面板
│   │   ├── teacher/                # 4.2：radar-chart 纯 SVG 五维雷达图（班级/个人画像共用）
│   │   ├── auth/                   # 登录体系：auth-guard 路由守卫 / user-menu 顶栏用户菜单 / immersive-auth 沉浸认证外壳（现仅 /register 使用）/ wave-backdrop 声波背景
│   │   └── ui/                     # shadcn 原子组件
│   ├── hooks/
│   │   └── use-audio-analyser.ts   # AudioContext/AnalyserNode 生命周期 + createAnalysedAudio（TTS 转同源 blob 再接分析）
│   └── lib/
│       ├── types.ts                # 全部领域类型（统一 AI 返回契约见 StreamEvent；2.0 录音/分析/报告类型）
│       ├── store.ts                # 服务端数据存储（4.8 起：PostgreSQL 长期化 + 进程内 write-through 缓存）
│       ├── persistence/            # 4.8 持久化层：ddl.ts 幂等建表（pg 直连 PGDATABASE_URL）
│       │                           #   sync.ts 行映射+全量加载+单行写入+种子批量入库
│       │                           #   bootstrap.ts 启动编排（initPersistence / bootstrapRosterAndSeed）
│       ├── storage.ts              # S3 私有对象存储单例（录音文件，签名 URL 1h）
│       ├── data/                   # 种子数据：knowledge / exercises / software-guides / scripts / class-roster（4.7 学生名册）
├── scripts/
│   └── import-students.ts          # 4.7 名册账号幂等导入（建号/重置密码/upsert role/回写 userId）
│       ├── teacher/                # 4.2 教师端聚合：dimensions.ts 五维雷达口径
│       ├── audio/                  # 2.0 浏览器端音频管线
│       │   ├── recorder.ts         # PracticeRecorder：MediaRecorder→解码→单声道→16kHz WAV；autoGainControl:false
│       │   ├── features.ts         # 真实 DSP：RMS/dBFS 帧、自适应静音门限、停顿检测、ACF 基频、响度/音高统计
│       │   ├── upload-audio.ts     # 自由上传：浏览器端解码任意音频文件→单声道 16kHz WAV（2–240s）
│       │   └── wav.ts              # 线性插值降采样 + 16-bit PCM WAV 编码
│       ├── agent/                  # 智能体编排
│       │   ├── prompts.ts          # 意图分类提示词 + 主智能体系统提示词（源自 PRD 第 6 节）
│       │   ├── retrieval.ts        # 知识库关键词加权检索（按 intent 限定分库范围）
│       │   ├── orchestrator.ts     # 编排：安全预检→意图分类→检索→流式生成→引用/动作派生
│       │   └── analyzer.ts         # 2.0 异步分析流水线：读录音→ASR→语速/一致率→LLM 播音规范标注→FeedbackReport
│       └── auth/                   # 登录体系：roles 角色定义 / server-auth 服务端鉴权 / api-client 携带 x-session / auth-store 会话状态
```

## API 路由地图

| Method | Path | 用途 |
|---|---|---|
| POST | /api/chat/stream | SSE 流式对话（事件：meta/delta/citations/actions/safety/done/error） |
| GET | /api/conversations · /api/conversations/[id]/messages | 会话列表与消息 |
| GET | /api/knowledge · /api/knowledge/search?q= | 知识文档与检索 |
| GET/POST | /api/exercises · GET /api/exercises/[id] | 练习列表/详情/教师创建 |
| GET | /api/scripts · /api/scripts/[id] | 3.1 播音范本列表（按体裁筛选）/详情 |
| POST | /api/scripts/ai-revise | 4.5 AI 稿件处理（仅教师，SSE 流式）：微信推文等非标准稿件 → 规范化播音稿（delta/done/error） |
| GET | /api/software-guides · /api/software-guides/[id] · POST .../progress | 软件指南与步骤勾选 |
| POST | /api/practice-sessions · PATCH /api/practice-sessions/[id] | 练习会话创建/自评/完成 |
| POST | /api/handoffs | 转人工（自动携带排查上下文） |
| GET | /api/me/growth | 学习日历、练习记录、反馈标注历史、录音与授权状态 |
| GET | /api/teacher/insights · GET/PATCH /api/teacher/knowledge | 教师聚合洞察（含反馈维度聚合 dimensionFocus、五维 dimensionRadar、categoryBreakdown）与内容发布 |
| GET/PATCH | /api/teacher/students?q= | 3.1 学生名册（真实 Supabase：user_profiles + auth.admin 邮箱/最近登录；PATCH 改 display_name；行字段主键为 `userId`） |
| GET | /api/teacher/students/[userId]/profile | 4.2 学生个人学情画像（教师下钻）：提问/练习/录音/报告计数 + 个人五维雷达 + 最近 5 条报告摘要；隐私边界——不含对话原文、自评内容、转写文本与录音回放 URL |
| POST | /api/tts · /api/asr | 示范音频合成 / 语音输入转写 |
| GET/POST/DELETE | /api/consents?kind=practice_recording | 2.0 录音授权：查询/创建/撤回（撤回级联删除录音与报告） |
| GET/POST | /api/recordings · GET/DELETE /api/recordings/[id] | 2.0 录音：上传（≤8MB，需授权，source=practice/upload）/列表/元信息+签名回放/级联删除 |
| GET/POST | /api/analysis · GET/POST /api/analysis/[taskId] | 2.0 分析：创建任务（202 异步）/报告列表+未读数/轮询任务/标记已读 |
| GET | /api/supabase-config · /api/auth-brand | 前端 Supabase 配置注入 / 登录页品牌信息（应用名+图标） |
| GET | /api/account/me | 当前用户档案（幂等创建 user_profiles，返回 role/displayName） |
| GET/POST | /api/auth/dev-accounts | DEV 测试账号：查询邮箱 / 重置并下发一次性密码（仅 COZE_PROJECT_ENV=DEV，否则 404） |

## 关键约定

- **意图枚举**仅五种：`concept / software / practice / companion / clarify`；用户手动场景（sceneHint）优先于模型分类。
- **引用可追溯且可点击**：citations 只能来自检索命中（`retrieval.ts`）或真实联网搜索结果（`orchestrator.ts` 的 `searchWeb`），模型不得杜撰出处；`Citation.kind='knowledge'` 前端渲染为 Link → `/library?chunk=<sourceId>`（library 页按 category 自动切 tab + 展开 + 滚动定位），`kind='web'` 渲染为 `<a target="_blank">` 打开原网页。
- **联网搜索兜底（3.2）**：concept/software/practice 意图下，知识库未命中或仅弱命中（最高分 <10，即无关键词精确命中）时，用 `SearchClient.webSearch(effectiveQuery, 4, false)` 联网补充；结果注入上下文（明确声明「参考公开网络资料」，不得说成课程要求）并派生 web 引用；知识库与联网均无结果时，允许模型基于播音发声领域通用知识回答但必须在开头声明「非本课程资料」，与课程无关的问题温和引导回课程；companion/clarify 不检索不联网。
- **流式协议**：SSE，前端用 `fetch` + `body.getReader()` 逐事件渲染，禁止跳动声波 loading（用文字骨架屏）。
- **数据获取**：前端一律走 `/api/*`，不把业务数据硬编码在页面组件中。
- **进程内存储必须挂 globalThis**：`lib/store.ts` 的所有 Map/标志位经 `shared` 单例访问——Next.js dev 按路由分别编译模块，普通模块级状态会产生多份实例（已观测：授权写入 A 实例、另一路由读 B 实例导致 403）。新增存储字段一律加入 `SharedStore`。**4 个内容数组（exercises/knowledgeChunks/broadcastScripts/softwareGuides）同样挂 globalThis**（4.8 修复：教师自建内容落库后重启未恢复，根因就是模块级数组多份实例、hydrate 只合并到其中一份）。`ensureSeed()` 调用必须放在文件末尾（所有模块级 const 提取之后，否则 TDZ 500）；**修改种子逻辑后必须重启进程并清除 `.next` 缓存**（`rm -rf .next && touch src/server.ts`）——globalThis 的 seeded 标志阻止 HMR 重种，且 Next dev 磁盘缓存可能提供旧版 store chunk（已观测：新种子代码存在但接口返回空）。
- **PostgreSQL 长期化存储（4.8）**：业务数据全部落库（12 张表：conversations/messages/practice_sessions/track_events/handoff_tickets/recording_consents/recordings/analysis_tasks/feedback_reports/content_items/content_status/seed_meta），表结构同时维护于 `src/storage/database/shared/schema.ts`（平台工具链用）与 `src/lib/persistence/ddl.ts`（运行时用——平台 db upgrade 依赖 drizzle.config.ts 会静默失败，故统一走 pg 直连 `PGDATABASE_URL` 幂等 DDL；全部表启用 RLS 无 policy，仅 service_role 访问）。**读写模型 = write-through 缓存**：内存 Map 为唯一读路径（同步签名，调用点零改动）；写函数内存生效后 `persist()` 串行队列异步落库（挂 globalThis 的 Promise 链，失败仅记日志）；启动时 `initPersistence()`（listen 前：ensureTables + loadAll 分页全量加载 + hydrateFromDb 合并内容覆盖）→ listen → `bootstrapRosterAndSeed()`（listen 后后台：名册账号补齐 → seed_meta 无标记则 ensureSeed + insertSeedBatch）。seed_meta.seeded 标记防重复种子；DB 初始化失败降级纯内存模式（ensureSeed 兜底，服务可用）。**新增写函数必须加 persist 调用；新增表需同步 ddl.ts + schema.ts + sync.ts 三处**。**时间统一 UTC Z 格式**：PostgREST 返回带本地时区偏移的 ISO（+08:00），与运行时 toISOString()（Z）混存会让字典序排序错位 8 小时——sync.ts 的 toXxx 映射一律经 `ts()/tsOpt()` 转 Z（内存与接口时间全部 Z，前端 new Date() 本地化显示）。
- **名册账号启动自动补齐（4.8）**：`bootstrap.ts` 的 `ensureRosterAccounts()` 在任何环境（含 prod）启动时幂等补齐 111 名学生账号（缺号 createUser / 已有跳过不重置密码 / 批量 upsert user_profiles），返回 学号→userId 映射供种子归属——替代手工跑 `scripts/import-students.ts`（脚本保留用于密码重置）。名册文件 userId 仅是 dev 参考值，种子以运行时映射为准。
- **userId 维度（4.2）**：`TrackEvent/PracticeSession/Recording/AnalysisTask/FeedbackReport` 均有可选 `userId`（Supabase auth user id）。写入点：chat/stream（orchestrate 两处 trackEvent）、practice-sessions POST/PATCH、recordings POST、analysis 创建（task 继承 recording.userId）、analyzer（report 继承 task.userId）——均经 `resolveUser` 可选提取，学生端 API 不强制鉴权，未登录写入 userId=undefined。教师端聚合按此字段归属学生；种子演示数据一律不带 userId（班级口径可见、不归属具体学生）。学生名册行字段主键为 `userId`（非 `id`），下钻 URL 用 `/api/teacher/students/${userId}/profile`。
- **班级名册与学生运行数据（4.7）**：`lib/data/class-roster.ts` 收录 24 级本科 1–3 班共 111 名学生（studentNo/name/className/userId?）。账号规则：邮箱 `学号@cdau.dev`、密码=学号后六位；`scripts/import-students.ts`（`pnpm tsx scripts/import-students.ts`）幂等完成建号（已存在则重置密码）→ upsert user_profiles(role=student) → 回写名册 userId。**userId 绑定是环境相关的**（Supabase 实例重建后需重跑脚本，否则种子跳过无 userId 学生）。学生运行数据种子在 `store.ts` ensureSeed 内：确定性随机（学号 FNV hash + mulberry32，多次部署轨迹一致），每学生提问 1–7 条、练习 1–6 次（85% 完成）、**保底 1–4 份反馈报告**（75% 固定文本五维/25% 无文本单维，全名册 100% 覆盖，保证教师端个人画像各板块必有数据），`level` 值让个体雷达有真实差异；每份学生种子报告配套占位 Recording（`seed/` 前缀 objectKey，无真实存储文件，回放不可播，仅让录音计数与数据关系自洽）与 status=done 的 AnalysisTask，二者随 insertSeedBatch 一并入库（snapshotSeed/insertSeedBatch 已含 recordings/analysis_tasks）；演示报告（无 userId）仍只有占位 recordingId、不配套录音。
- **学生端数据归属过滤（4.7 起强制）**：`store.ts` 的 `visibleToStudent(items, userId)`——登录学生仅见本人归属数据、未登录仅见无归属演示数据。已接入：`/api/me/growth`（sessions/calendar/analyses/recordings）、`/api/analysis` GET（reports + unseenCount，`countUnseenReports(userId)`）、`/api/recordings` GET。教师端聚合（insights/学生画像）走全量列表不过滤。**新增学生端个人数据接口必须过此函数**，否则学生互相可见。
- **五维雷达聚合（4.2）**：`lib/teacher/dimensions.ts` 的 `computeDimensionRadar(reports)` 按 FeedbackDimension 固定五轴（pace 语速节奏/pause 停顿分布/loudness 响度稳定/pitch 音高控制/articulation 吐字清晰）聚合，口径 `goodRate = good/(good+attention)`（无数据的轴返回 null，前端雷达图该轴按空处理，全空显示「暂无反馈数据」）。前端组件 `components/teacher/radar-chart.tsx`（纯 SVG，props `axes:{label,value:number|null}[]`）；教师端首页（标题「班级学情分析」）反馈维度板块 = 班级雷达 + 聚焦榜并排；**学生个人画像为独立页 `/teacher/students/[userId]`**（返回链接 + 姓名标题 + 数字 chips + 个人雷达 + 最近报告，TeacherShell 自带 teacher 守卫），入口在学生管理页每行的「学情画像」链接（与「修改姓名」并列）。
- **设计约束**：珊瑚橙（coral-500）只用于开始练习/录音等关键行动，面积 ≤10%；图标只用 Lucide；禁用 Emoji 图标与装饰性波形。
- **智能体图形**：全站智能体视觉只用 `components/agent/voice-field.tsx`（声场五态 idle/listening/thinking/speaking/breath，规范见 DESIGN.md「声场五态」）；listening/speaking 必须由 `use-audio-analyser` 的真实音频电平驱动，拿不到数据退回静息节律，禁止伪造波形；状态旁必须配文字说明。
- **Hydration**：动态时间/随机内容必须在 `useEffect` 中生成（参考 me/page.tsx 的日历）。
- **2.0 录音分析**：声学特征只认浏览器端真实 DSP（`lib/audio/features.ts`），服务端不伪造数值；`autoGainControl:false` 保证响度分析真实；录音 ≤90s、≥2s、16kHz WAV。音高统计只计有声帧（`voicedFrameRatio` 必须 ≤1，噪声帧参与估计会导致服务端 zod 校验 400）。
- **标准练习文本（practiceText）**：`Exercise.practiceText` 是学生录音时照着读的固定文本（区别于 `steps[].demoText` 教练口播稿），是吐字一致率比对与 LLM 标注的唯一基准；无论 ASR 是否成功都必须注入分析上下文。气息嘶声/哼鸣/气泡音/命题说话等无固定文本的练习不设此字段，不出吐字维度。录音面板「照着读」优先展示它。
- **播音规范 rubric**（训练线索非评分）：语速 180–260 字/分、停顿 ≤1.5s、响度稳定性 ≥0.7 且动态 6–15dB、音高 cv ≤0.15、固定文本转写一致率 ≥90%（`lib/agent/analyzer.ts` 的 RUBRIC）。
- **自由上传音频（2.1）**：`/upload` 页学生上传自有音频文件（不绑定练习），`lib/audio/upload-audio.ts` 浏览器端解码任意音频→单声道 16kHz WAV（2–240s、≤8MB），复用录音授权与同一分析管线。`Recording.source` 区分 `practice`（≤95s，exerciseId 或 scriptId 二选一）/ `upload`（≤245s，无绑定，存储前缀 `uploaded-audio/`）；可选 `referenceText`（≤1000 字）作为吐字一致率比对基准——附原文出吐字维度、不附则不出。`AnalysisTask`/`FeedbackReport.exerciseId` 改可选，无绑定报告标题固定「自由上传音频」，分析上下文走 `AnalysisContext.isFreeUpload` 分支（无固定文本比对，LLM 只做声学维度标注）。
- **播音范本（3.1）**：`lib/data/scripts.ts` 提供课程特色播音稿（新闻播报/文艺稿件/节目主持/广告配音四类），范本正文 `content` 即固定朗读原文，是学生录音的比对基准（必出吐字维度）。范本应内容流转含 `status`（draft/published/archived），学生端 `/api/scripts` 列表与详情、`POST /api/recordings` 绑定校验均只认 published；教师可经 `POST /api/scripts`（角色鉴权）创建范本、经 `/api/teacher/knowledge` PATCH kind='script' 发布/归档，管理入口在资料管理页「范本库」Tab（与知识片段、练习库并列，支持展开正文与播读提示）；教师端不提供学生内容的预览入口（已移除练习预览链接）。录音面板泛化为 `RecordTarget` 联合类型（`{kind:'exercise'}` ≤90s / `{kind:'script'}` ≤240s）；`Recording`/`AnalysisTask`/`FeedbackReport` 增 `scriptId?`，分析上下文走 `AnalysisContext.isScript` 分支（categoryLabel=体裁标签）。范本练习页 `/practice/scripts/[id]` 复用录音授权与同一分析管线，完成后不回自评直接返回练习室。
- **AI 稿件处理（4.5）**：资料管理「范本库」新建表单内的可选模块（sky 色系=工具）。教师粘贴非标准稿件（20–3000 字）→ `POST /api/scripts/ai-revise`（requireRole teacher，zod 校验，模型 doubao-seed-2-0-pro、temperature 0.4，提示词 `SCRIPT_REVISE_PROMPT`）→ SSE 流式返回。**输出契约**：第 1 行标题 → 空行 → 正文（自然段空行分隔）→ 单独一行 `---TIPS---` → 每行一条播读提示；前端 `parseRevisedScript()` 按此实时解析流式累积文本，打字机预览（标题/正文/提示三区），完成后「应用到下方表单」回填 sTitle/sContent/sTips（教师可再编辑），保存成功清空 AI 状态。前端用 AbortController 管理中断（重新修订/组件卸载）。
- **问问助教（3.1 标准对话框）**：聊天页为左侧历史栏（w-60，lg+）+ 居中消息列（≤780px）+ 底部 sticky 输入区，已取消右栏 ReferenceRail 与 agent-presence 声场面板；引用/动作内嵌于回答卡全端一致显示；声场仅保留输入区聆听条（listening，真实电平）与回答卡头部 thinking/speaking 小标，空态为 LogoMark+引导语+场景示例网格。
- **隐私红线**：录音必须授权后上传（403 CONSENT_REQUIRED）；30 天 TTL；签名回放 URL 1h 过期；撤回授权/删除录音必须级联删存储文件与反馈报告；反馈文案严禁分数、评级与医学结论。
- **全站沉浸主题（4.0 浅色明快）**：「晨光声场·明快音乐」——globals.css 语义 token 值已整体迁移浅色明快体系（paper-50 #F6FAF9 薄荷白底、ink-950/700 青墨文字、jade-600 #0D9488 湖青绿主色、card 纯白、sand-200 浅青描边、bcast 家族浅青绿氛围色），页面继续只写语义 token 类，禁止散落色值。浅色底对比度规则：jade-600/coral-500/success-600 实底按钮一律 `text-white`，hover 用 `hover:brightness-110`（禁硬编码 hex 与不存在的 bg-jade-700 等色阶）；白底上禁用 text-bcast-100/300 等浅青文字；destructive 按钮/徽章用 `text-destructive-foreground`。学生端背景为 `components/shell/breath-field.tsx`「气息纤维流场」（4.3 画作版：本地音节水彩图 `public/assets/student-bg-breath-field.jpg`，cover 铺满、无 JS 无动画），教师端背景为 `components/shell/teacher-field.tsx`「源流声场」（4.4 画作版：`public/assets/teacher-bg-flow-field.jpg`）——AppShell 按 requireRole 分发背景（teacher→TeacherField，否则 BreathField），practice/[id]、practice/scripts/[id] 单独挂 BreathField（fixed inset-0 z-0），页面内容须 `relative z-10`；两端背景内含 4.6 动态声场层（暖白遮罩 + 纯 CSS transform/opacity 动画：学生端音素漂移/语调轨迹/蜜桃重音节点/薄荷光呼吸，教师端汇聚音素/汇聚柔光/轨迹显隐，装饰元素学生 ≤10 教师 ≤7，平板减半、移动端仅留静态+柔光、reduced-motion 全关，规范见 DESIGN.md「动态声场」）；卡片分离经 `.shell-student/.shell-teacher` 作用域覆盖 `--color-card/--color-border/--shadow-soft*`，导航薄雾用 `.shell-nav`（含 backdrop-filter 回退）；WaveBackdrop 现仅注册页（immersive-auth.tsx）使用；VoiceField 默认 `variant="stage"` 湖青配色（PALETTE 在组件内）。/register 独享白色磨砂玻璃表单卡与 bcast 湖青渐变按钮等认证页原语（immersive-auth.tsx）；/login 为 4.2「声音肖像」背景版（全屏画作 + 右侧乳白玻璃面板 + mint-500 #35BFB2 主按钮 + Eye/EyeOff 密码显隐 + 学生/教师分段选择器仅切文案，规范见 DESIGN.md），其视觉改动不得破坏 Supabase 登录/注册、角色分发、/api/auth-brand、/api/auth/dev-accounts 逻辑。4.0 动效原语：anim-rise 载入浮入（列表 stagger）、card-lift hover 提升、anim-grow-bar 教师端条形图生长（--bar-scale 传入）、anim-pop-check 完成弹跳、useCountUp 数字滚动，全部尊重 prefers-reduced-motion。4.1 明快辅色（功能语义分色，详见 DESIGN.md「功能分色」）：sky 晴空蓝=信息/工具、sun 暖阳金=成就/进阶，配合 jade/coral/plum 用于入口卡图标、场景徽章/胶囊选中、范本体裁标签、统计图标与小面积 tint；辅色不做大底/按钮实底，白底文字用 600 档。
- **登录体系**：双端共用 /login，角色权威来源是 `user_profiles.role`（非 user_metadata）；分发规则 student→`/`、teacher→`/teacher`。前端经 `authFetch` 携带 `x-session` 头（非 Authorization，每次现取不缓存）；服务端 `requireAuth`（401）/`requireRole`（403）。**双端互不可见**：AppShell 默认 `requireRole='student'`（教师访问任何学生端页面会被 AuthGuard 重定向回 /teacher；practice/[id] 与 practice/scripts/[id] 的单独守卫同样限 student），TeacherShell 传 `requireRole='teacher'` + 教师导航（顶栏与移动端底部栏按角色渲染各自导航，教师不再看到学生端入口，Logo 按角色回各自首页）。页面展示的用户姓名一律取 `useAuth().user.displayName`（真实登录档案），禁止用 demoProfile.displayName（仅保留班级等课程维度演示字段）。教师端 API（insights/knowledge/exercises POST/scripts POST）已接角色鉴权。注册仅开放学生，教师账号由管理端预置（Supabase 后台建用户后将 `user_profiles.role` 置 teacher）。
- **DEV 测试账号**：`/api/auth/dev-accounts` 仅在 `COZE_PROJECT_ENV=DEV` 可用；演示账号固定为 `student@cdau.dev / student123`（学生）与 `teacher@cdau.dev / teacher123`（教师），POST 幂等重置为固定演示值并自动迁移旧版 `dev_*` 账号；登录页支持短账号输入（`student`/`teacher` 自动补 `@cdau.dev`），DEV 区点击卡片一键填充；学生端业务 API 未强制鉴权（未登录写入 userId=undefined，经 visibleToStudent 仅匿名可见）。

## 包管理规范

**仅允许使用 pnpm**：`pnpm add <pkg>` / `pnpm add -D <pkg>` / `pnpm install` / `pnpm remove <pkg>`。

## 开发规范

- TypeScript strict 心智；禁止隐式 any / as any；清理未使用的导入。
- next.config 路径用 `import.meta.dirname` / `process.cwd()` 动态拼接。
- 禁止使用 head 标签；字体经 `globals.css` 顶部 `@import`（fonts.googleapis.cn）引入。
- 组件需有 hover/focus/pressed/disabled 状态；键盘焦点 2px jade-600 描边；可点击控件最小高度 44px。

## 验证

- 静态检查与接口冒烟一律使用 test_run 工具（`pnpm lint --quiet`、`pnpm ts-check` + curl）。
- 含中文的查询参数必须 percent-encode（Node HTTP 解析器拒绝原始非 ASCII 请求行）。

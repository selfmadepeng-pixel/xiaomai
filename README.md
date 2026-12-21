# 小麦 · 音频节目播音与主持 AI 智能教学与陪练智能体

「小麦」是面向《语音与发声》课程的 7×24 小时 AI 课程助教，围绕「**学—练—评—伴**」闭环构建：课程知识答疑、普测软件指导、发声练习与录音反馈、学伴陪伴，并为教师提供班级学情洞察与内容管理能力。

## 功能特性

### 学生端
- **问问助教**：SSE 流式对话，场景切换（问概念/解决软件/带我练/聊一聊），回答附可点击的课程资料出处，支持 TTS「听回答」与 ASR 语音输入；知识库未命中时联网搜索兜底并明确标注来源
- **技能练习**：目标 → 要点 → 示范音频 → 计时 → 录音分析 → 自评 → 下一步建议的沉浸式流程
- **播音范本**：新闻播报/文艺稿件/节目主持/广告配音四类稿件，TTS 示范 + 录音分析
- **录音反馈标注**：浏览器端真实 DSP（RMS/静音检测/ACF 基频）+ ASR 转写 + LLM 播音规范标注，输出五维训练线索（语速/停顿/响度/音高/吐字），无分数、无评级
- **自由上传**：上传自有音频（2–240 秒）直接分析，可附朗读原文做吐字比对
- **课程资料**：知识卡/软件手册/FAQ，分步排障失败可一键转人工（自动携带排查上下文）
- **我的成长**：学习日历、练习记录、反馈历史、录音与授权管理（撤回授权级联删除）

### 教师端
- **班级学情分析**：高频问题榜、知识库未命中、练习完成分布、班级五维雷达与聚焦榜、转人工工单
- **学生管理**：名册搜索、姓名修正、个人学情画像（计数 + 五维雷达 + 最近报告；不含私聊原文与录音回放）
- **资料管理**：知识片段上线/归档（实时作用于助教检索）、新建练习、新建范本，内置 **AI 稿件处理**（非标准稿件流式改写为规范播音稿）

## 技术栈

Next.js 16（App Router）· React 19 · TypeScript 5 · Tailwind CSS 4 · shadcn/ui · Supabase Auth + PostgreSQL（write-through 缓存 + RLS）· S3 私有对象存储（录音，签名 URL）· LLM/TTS/ASR（coze-coding-dev-sdk）

## 快速开始

```bash
pnpm install
pnpm dev        # 开发（热更新）
pnpm build      # 生产构建
pnpm start      # 生产启动
```

### 环境变量

| 变量 | 用途 |
|---|---|
| `COZE_SUPABASE_URL` / `COZE_SUPABASE_ANON_KEY` / `COZE_SUPABASE_SERVICE_ROLE_KEY` | Supabase 认证与数据访问 |
| `PGDATABASE_URL` | PostgreSQL 直连（幂等建表 DDL） |
| `COZE_BUCKET_ENDPOINT_URL` / `COZE_BUCKET_NAME` | S3 兼容对象存储（录音文件） |
| `COZE_PROJECT_ENV` | `DEV` 开启演示账号接口，生产为 `PROD` |
| `PORT` / `HOSTNAME` | 服务监听（默认 5000） |

首次启动自动完成：建表 → 全量加载 → 名册账号补齐 → 种子数据入库（`seed_meta` 防重复）；数据库不可用时降级为纯内存模式。

## 项目结构

```
src/
├── app/                  # 页面与 API 路由（学生端 /teacher 教师端 /api/*）
├── components/           # shell / chat / practice / teacher / agent / ui
├── hooks/                # 音频分析等 React Hooks
├── lib/
│   ├── agent/            # 智能体编排（意图分类/检索/流式生成/录音分析）
│   ├── audio/            # 浏览器端录音与真实 DSP 管线
│   ├── auth/             # 角色与鉴权
│   ├── persistence/      # PostgreSQL 持久化（DDL/行映射/启动编排）
│   ├── data/             # 知识、练习、范本等种子数据
│   └── store.ts          # 服务端存储（globalThis 单例 + write-through）
└── storage/              # Supabase 客户端与 Drizzle schema
docs/teacher-guide.md     # 教师教学使用手册
```

## 文档

- [教师教学使用手册](docs/teacher-guide.md)
- [AGENTS.md](AGENTS.md)：架构约定、API 路由地图、开发规范
- [DESIGN.md](DESIGN.md)：设计母题「晨光声场 · 明快音乐」与 Design Tokens

## 隐私与安全

- 录音须学生授权后上传，30 天 TTL，回放签名 URL 1 小时过期，撤回授权级联删除
- 教师端仅见聚合数据与标注结果，不含学生私聊原文、自评与转写文本
- 全部业务表启用 RLS 且无 policy，仅服务端 service_role 访问
- 反馈文案为训练线索，不构成能力评价或医学结论

## License

[MIT](LICENSE)

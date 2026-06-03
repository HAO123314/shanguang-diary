# 闪光日记 Spark Diary

面向学生与职场新人的 AI 小成就记录与治愈徽章工具。

「闪光日记」关注用户每天完成的微小但有意义的事情，例如早睡、完成报告、认真学习、顺利答辩、整理房间、没有内耗等。产品将这些输入转化为结构化的治愈徽章，并沉淀到「我的闪光墙」中，形成可回看、可筛选、可导出的个人成长记录。

当前版本已接入 DeepSeek，并通过 Vercel Serverless Function 代理调用模型。API Key 只在服务端环境变量中读取，不暴露到前端。未配置 API Key、AI 请求失败或 AI 返回格式异常时，系统会自动进入 mock / fallback 流程，保证页面不崩溃、核心体验可继续演示。

## 项目定位

闪光日记不是 Todo List，也不是简单的 AI 夸夸工具。它更接近一个轻量 AI 产品 Demo：围绕用户完成后的正反馈，构建从输入、AI 结构化生成、本地保存、历史回看、分类管理到图片导出的完整闭环。

一句话定位：

```text
把普通一天里的小努力，变成一枚可以收藏的小徽章。
```

## 目标用户

- 学生、考研考证人群：需要记录学习进展，缓解焦虑和拖延带来的低反馈感。
- 职场新人、实习生：日常工作琐碎，容易低估自己的完成和推进。
- 轻量自我记录用户：希望用低压力方式记录生活、情绪和小胜利。

## 用户痛点

- 小成就容易被忽略，用户容易觉得自己“一天什么都没做”。
- 传统打卡工具强调连续天数和任务完成，容易制造压力。
- 普通 AI 聊天可以生成鼓励，但结果难以沉淀为长期记录。
- 情绪类小胜利难以被传统效率工具识别，例如“今天没有内耗”。
- 用户需要完成之后的温柔确认，而不是新增一套任务管理负担。

## 核心闭环

```text
记录闪光
  -> AI 生成小徽章
  -> 结果页展示
  -> 上墙保存
  -> 我的闪光墙回看
  -> 分类筛选 / 移下墙 / 导出图片
```

V0.1 的重点不是堆功能，而是验证这条 AI 产品链路能稳定运行，并且符合“低压力、可收藏、可回看”的产品目标。

## 核心功能

- 首页记录：输入今天完成的一件小成就。
- 提示标签：提供学习、工作、生活、健康、情绪 5 个固定入口。
- 可选分类：用户可选择类别，也可不选；不选时交给 AI 判断。
- AI 徽章生成：生成徽章图标、名称、类别、闪光等级、治愈文案和闪光理由。
- 异常输入处理：对模糊输入、自我否定、严重风险、不适合奖励的内容进行温柔引导。
- 结果页操作：支持「上墙啦」「换一个说法」「导出图片」「继续记录」。
- 我的闪光墙：展示历史徽章、徽章总数、闪光日数量和分类筛选。
- 本地保存：仅在用户点击「上墙啦」后写入 localStorage。
- 移下墙：支持单枚徽章二次确认后删除。
- 单张导出：结果页和闪光墙卡片均可导出 PNG 图片。

## AI 方案

### 调用架构

```text
前端页面
  -> src/utils/ai/index.js
  -> deepseek provider
  -> POST /api/generate-badge
  -> Vercel Serverless Function
  -> DeepSeek OpenAI-compatible Chat Completions API
```

前端不会直接请求 DeepSeek，也不会读取 `DEEPSEEK_API_KEY`。真实密钥只配置在 `.env` 或 Vercel Project Environment Variables 中，并由 `api/generate-badge.js` 在服务端读取。

### Provider 设计

AI 相关逻辑拆成可扩展 provider 结构：

```text
src/utils/ai/
├── index.js
├── validateBadgeJson.js
└── providers
    ├── deepseek.js
    └── mock.js
```

- `index.js` 暴露 `generateBadgeWithAI(input)`。
- `deepseek.js` 调用项目自己的 `/api/generate-badge`。
- `mock.js` 保留本地生成能力，方便无 API Key 或接口失败时演示。
- 后续新增 OpenAI、Claude、通义、智谱等模型时，可以新增 provider 文件，减少对页面逻辑的影响。

### JSON 输出约束

AI 输出必须是固定 JSON，包含 9 个字段：

```json
{
  "input_status": "valid",
  "refined_text": "今天早睡了",
  "badge_icon": "🌙",
  "badge_name": "早睡小月亮",
  "category": "健康",
  "glow_level": "认真发光",
  "healing_comment": "今天的你，也有好好照顾自己。",
  "glow_reason": "因为愿意早点休息，本身就是一种温柔的自律。",
  "clarification_question": ""
}
```

校验逻辑位于 `src/badgeGenerator.js`，并通过 `src/utils/ai/validateBadgeJson.js` 暴露给 AI 调用链路使用。

校验范围包括：

- 必须包含 9 个字段。
- 字段类型必须为字符串。
- `input_status` 只能是 `valid`、`transformable`、`need_clarification`。
- `category` 只能是学习、工作、生活、健康、情绪。
- `glow_level` 只能是小小闪光、认真发光、很了不起、超级闪亮、隐藏小彩蛋。
- `badge_icon` 必须来自固定 emoji 图标库。
- `valid` / `transformable` 状态下，徽章核心字段不得为空。
- `need_clarification` 状态下，`clarification_question` 不得为空。

### Fallback 机制

以下情况会触发 fallback：

- 未配置 `DEEPSEEK_API_KEY`。
- DeepSeek 请求失败或返回空内容。
- 返回纯文本、Markdown、坏 JSON。
- 字段缺失、类型错误、枚举非法、图标非法。
- 生成内容无法通过本地 JSON 校验。

fallback 优先级：

```text
DeepSeek 失败 / 输出非法
  -> mock fallback
  -> mock 也失败
  -> 统一 fallback 文案
```

统一 fallback 文案：

```text
小徽章刚刚走神了，再试一次吧～
```

## 产品亮点

- 完整 AI 产品闭环：不是一次性 Prompt，而是包含输入引导、结构化生成、保存、回看、筛选、删除和导出的完整体验。
- 低压力正反馈：避免连续打卡、排行榜和强刺激奖励，强调完成之后的温柔确认。
- 情绪边界意识：对“我好废”“不想活了”“今天骗了别人”等输入做区分处理，避免轻浮徽章化。
- 可沉淀的数据体验：使用 localStorage 保存用户上墙徽章，刷新后仍可回看。
- 可分享的视觉结果：单张徽章可导出为 PNG，便于作品集展示和社交分享。
- 产品语言一致：保存叫「上墙啦」，删除叫「移下墙」，减少后台式和命令式表达。

## 技术亮点

- 原生 JavaScript + Vite 实现轻量 SPA，无重型框架依赖。
- Vercel Serverless Function 代理 DeepSeek，避免前端暴露 API Key。
- Provider 架构预留多模型扩展能力。
- 固定 JSON Schema 思路 + 本地强校验，降低大模型输出不稳定带来的页面风险。
- mock fallback 保留离线演示能力，适合无 Key、接口失败或作品集现场展示。
- Canvas 生成单张徽章 PNG，不依赖第三方导图库。
- localStorage 持久化规则清晰：只在「上墙啦」后保存，移下墙后同步删除。

## 技术栈

- 前端：原生 JavaScript 单页应用
- 构建工具：Vite
- 样式：原生 CSS
- AI 模型：DeepSeek
- AI 调用方式：Vercel Serverless Function 代理
- 数据存储：浏览器 localStorage
- 图片导出：Canvas + `toDataURL("image/png")` + `a[download]`
- fallback：mock provider + JSON 校验兜底

## 本地运行

安装依赖：

```bash
npm install
```

启动 Vite 前端开发服务：

```bash
npm run dev
```

默认访问：

```text
http://127.0.0.1:5173/
```

构建：

```bash
npm run build
```

预览构建产物：

```bash
npm run preview
```

说明：普通 `npm run dev` 只启动 Vite 前端服务，不完整模拟 Vercel Serverless Function。此时如果 `/api/generate-badge` 不可用，前端会自动使用 mock fallback。

如需本地联调 serverless 接口，建议使用 Vercel CLI：

```bash
vercel dev
```

## 环境变量

复制 `.env.example` 创建 `.env`：

```bash
cp .env.example .env
```

Windows PowerShell：

```powershell
Copy-Item .env.example .env
```

`.env.example`：

```env
VITE_AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
```

说明：

- `VITE_AI_PROVIDER` 可暴露到浏览器端，只用于选择 provider。
- `DEEPSEEK_API_KEY` 不带 `VITE_` 前缀，只在 serverless 端读取。
- `.env` 和 `.env.local` 已加入 `.gitignore`，不要提交真实密钥。
- 如果 `deepseek-v4-pro` 对当前账号不可用，可临时切换为 DeepSeek 控制台可用模型进行验证。

## 线上部署

推荐部署平台：Vercel。

### Vercel 配置

导入项目后使用以下配置：

```text
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

### Vercel 环境变量

在 `Project Settings -> Environment Variables` 中配置：

```env
VITE_AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
```

建议至少配置到 Production 和 Preview 环境。`DEEPSEEK_API_KEY` 是敏感变量，不应暴露到前端。

### 部署后验证

线上可使用以下输入检查核心链路：

```text
今天早睡了
今天很累但还是完成了答辩
今天很累但还是顺利完成了答辩
今天没有内耗
烦
我好废
今天骗了别人
```

预期：

- 普通小成就进入结果页并生成徽章。
- 答辩类输入归为学习，强结果倾向「超级闪亮」。
- 模糊输入、自我否定、不适合奖励内容停留首页并温柔追问。
- 生成后点击「上墙啦」进入闪光墙。
- 刷新后 localStorage 数据仍存在。
- 分类筛选、移下墙、导出图片正常。

## V0.1 功能边界

已实现：

- 首页记录小成就
- 5 个提示标签
- 可选分类与取消选择
- DeepSeek 真实 AI 生成
- mock fallback
- JSON 校验与 fallback
- 结果页徽章展示
- 上墙保存
- 换一个说法
- 我的闪光墙
- localStorage 本地保存
- 分类筛选
- 最近 3 枚徽章展示
- 单枚徽章移下墙
- 结果页和闪光墙单张图片导出
- 空状态与异常输入提示
- 响应式展示

V0.1 明确不做：

- 登录注册
- 云端数据库
- 多设备同步
- 排行榜
- AI 图片生成
- 复杂社交功能
- 个人分享链接
- 成就详情页
- 强打卡机制
- 搜索、批量管理、清空全部

## V0.2 规划

- 徽章编辑：允许用户编辑徽章名称、文案和图标。
- 周/月总结：基于历史徽章生成阶段性回顾。
- 分享海报：生成更适合社交平台传播的长图。
- 云端同步：接入 Supabase / Firebase 等服务，支持多设备访问。
- 个人闪光墙链接：生成可分享的个人主页。
- 多模型 Provider：扩展 OpenAI、Claude、通义、智谱等模型。
- 更系统的测试：补充单元测试、端到端测试和 AI 输出回归样例。

## 版本管理

当前建议将 `main` 作为线上稳定分支，保留 V1 版本；后续 2.0 功能开发在 `v2` 分支进行，避免直接影响已经部署的线上版本。

推荐分支策略：

```text
main        线上稳定版 / V1
v2          2.0 开发分支
feature/*   具体功能分支
```

推荐流程：

```bash
git checkout main
git tag v1.0.0
git push origin v1.0.0

git checkout -b v2
git push -u origin v2
```

开发 V2 时优先在 `v2` 或 `feature/*` 分支提交。确认 2.0 功能、验收和部署都稳定后，再将 `v2` 合并回 `main`，触发正式线上版本更新。

如果需要保留线上 V1，同时预览 V2，可以将正式域名绑定 `main` 分支，将测试域名或 Vercel Preview Deployment 用于 `v2` 分支。

## 项目结构

```text
.
├── api
│   └── generate-badge.js
├── index.html
├── package.json
├── PRD_V0.1.md
├── UI_STYLE_GUIDE.md
├── AGENTS.md
├── src
│   ├── badgeGenerator.js
│   ├── main.js
│   ├── styles.css
│   └── utils
│       └── ai
│           ├── index.js
│           ├── validateBadgeJson.js
│           └── providers
│               ├── deepseek.js
│               └── mock.js
└── dist
```

说明：

- `api/generate-badge.js`：Vercel serverless 代理，负责调用 DeepSeek。
- `src/main.js`：页面状态、渲染和核心交互。
- `src/badgeGenerator.js`：AI JSON 字段、枚举、图标库和校验逻辑。
- `src/utils/ai/`：AI provider 入口、DeepSeek provider、mock fallback。
- `src/styles.css`：全站样式和响应式适配。
- `dist/`：构建产物，不建议手动编辑。

## 当前状态

- `npm run build` 已验证通过。
- DeepSeek serverless provider 已接入。
- JSON 校验与 fallback 机制已接入主生成链路。
- 未配置 API Key 时，核心流程可通过 mock fallback 演示。
- 配置 Vercel 环境变量后，可在线上使用真实 DeepSeek 生成。

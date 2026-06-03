# 闪光日记项目开发指引

本文件用于后续新的 Codex 对话继续开发「闪光日记」项目。开始任何开发前，先阅读本文件，再阅读 `PRD_V0.1.md`、`UI_STYLE_GUIDE.md`、`README.md` 和当前代码。

除非用户明确要求，本文件不是功能需求变更单，不应据此擅自重构项目或主动扩展 PRD 外功能。每次开发只处理用户本次明确提出的任务。

## 1. 项目概述

「闪光日记 Spark Diary」是一个面向学生和职场新人的 AI 小成就记录与治愈徽章工具。

核心体验：

- 用户输入今天完成的一件小成就。
- AI 生成可爱、治愈、奶油色手账风的小徽章卡片。
- 用户在生成结果页点击「上墙啦」，将徽章保存到「我的闪光墙」。
- 「我的闪光墙」支持本地保存、分类筛选、移下墙、最近 3 枚徽章展示、单张卡片导出。
- 产品核心不是打卡压力，而是让用户感到自己的小努力被温柔看见。

必须保留的产品闭环：

```text
记录闪光 -> 生成小徽章 -> 展示结果页 -> 上墙啦 -> 我的闪光墙回看 -> 分类筛选 / 移下墙 / 导出图片
```

## 2. 当前项目状态

- V0.1 核心闭环已跑通：输入、AI/mock 生成、结果页、上墙保存、闪光墙回看、分类筛选、移下墙、最近 3 枚徽章、单张导出入口均已实现。
- 已接入 DeepSeek 真实 AI。前端不直连 DeepSeek，而是通过 Vercel Serverless Function `api/generate-badge.js` 代理调用。
- API Key 只通过服务端环境变量 `DEEPSEEK_API_KEY` 读取，不写入前端，不使用 `VITE_` 前缀暴露密钥。
- 已实现可扩展 AI Provider 结构：`src/utils/ai/index.js` 统一暴露 `generateBadgeWithAI(input)`，当前支持 `deepseek` provider 和 `mock` provider。
- 已实现 JSON 校验与 fallback：AI 返回必须经过 `parseAndValidateAiBadgeOutput`，解析失败、字段缺失、枚举非法、图标非法、内容为空等情况都不会让页面崩溃。
- fallback 优先级为：DeepSeek 失败或输出非法 -> mock fallback -> 统一 fallback 文案「小徽章刚刚走神了，再试一次吧～」。
- UI 已完成多轮优化，整体为奶油色手账风：首页提示标签有气泡漂浮感，徽章卡片有贴纸/收藏感，闪光墙有统计卡片、横向贴纸筛选、空状态和确认弹窗。
- 已实现导出图片：使用浏览器 Canvas 绘制单张徽章卡片，并通过 `a[download]` 下载 PNG。没有接入第三方导图库。
- 已实现 localStorage：保存 key 为 `shanguang.badges.v1`。
- 当前数据是本机本浏览器私有保存。把网址分享给其他用户时，闪光墙不会共用；每个用户、设备、浏览器都有自己的 localStorage。
- 已部署到 Vercel，线上地址曾为 `https://shanguang-diary.vercel.app/`。注意：Vercel 默认 `vercel.app` 域名在部分国内手机网络上可能不可达，通常是 DNS/网络问题，不一定是项目代码问题。
- 已推送到 GitHub：`https://github.com/HAO123314/shanguang-diary.git`。
- `.env`、`.vercel/`、`dist/`、`node_modules/`、`.npm-cache/`、`.codex-*.log` 均应被忽略，不能提交敏感信息或构建产物。

## 3. 技术栈

根据当前 `package.json` 和代码：

- 前端框架：无 React/Vue，当前为原生 JavaScript 单页应用。
- 构建工具：Vite `^5.0.0`。
- 样式方案：原生 CSS，全部在 `src/styles.css`。
- AI 模型：DeepSeek。
- AI 调用方式：Vercel Serverless Function 代理，不在浏览器端直连模型 API。
- AI Provider：`src/utils/ai/index.js`，当前支持 `deepseek` 和 `mock`。
- JSON 校验：`src/badgeGenerator.js`，通过 `src/utils/ai/validateBadgeJson.js` 暴露给 AI provider。
- 本地存储方案：浏览器 `localStorage`，key 为 `shanguang.badges.v1`。
- 图片导出依赖：无外部依赖，使用原生 Canvas + `toDataURL("image/png")` + `download` 链接。
- 其他关键依赖：当前仅 Vite，无 UI 库、无路由库、无状态管理库。

## 4. 主要文件与目录

当前项目仍然是轻量原生 JS 结构，没有 React 组件目录。后续不要假设存在 `pages/`、`components/`、`utils/storage.js` 等文件。

主要文件：

- `README.md`：GitHub/作品集项目说明，包含产品定位、AI 架构、部署方式、V0.2 规划。
- `PRD_V0.1.md`：产品需求文档，包含产品定位、功能范围、页面规则、AI 生成规则、验收标准和阶段拆分。
- `UI_STYLE_GUIDE.md`：UI 设计规范与界面诊断，描述奶油色手账风、按钮、标签、徽章卡片、空状态、移动端规则等。
- `AGENTS.md`：后续 Codex 开发指引。
- `.env.example`：环境变量模板，可提交。
- `.env`：真实本地环境变量，不能提交。
- `.gitignore`：必须忽略 `.env`、`.vercel/`、`dist/`、`node_modules/` 等。
- `package.json`：项目脚本和依赖。目前脚本为 `dev`、`build`、`preview`。
- `index.html`：Vite 入口 HTML。
- `api/generate-badge.js`：Vercel serverless 代理，读取服务端环境变量并调用 DeepSeek `/chat/completions`。
- `src/main.js`：当前核心业务和视图文件，包含状态、localStorage、交互处理、导出、视图渲染。不要随意大拆。
- `src/styles.css`：全站样式，包含首页、提示标签、输入区、徽章卡片、结果页、闪光墙、空状态、弹窗、移动端适配等。
- `src/badgeGenerator.js`：AI JSON 字段、枚举、图标库、校验函数、异常样例和 fallback 结果。
- `src/utils/ai/index.js`：AI provider 统一入口 `generateBadgeWithAI(input)`。
- `src/utils/ai/validateBadgeJson.js`：导出 JSON 校验能力。
- `src/utils/ai/providers/deepseek.js`：前端 provider，只调用自己的 `/api/generate-badge`。
- `src/utils/ai/providers/mock.js`：mock fallback provider，保留无 Key / 接口失败时的演示能力。
- `dist/`：构建产物，由 `npm run build` 生成，不应手动编辑或提交。
- `node_modules/`、`package-lock.json`：依赖安装结果与锁文件。

如果后续要拆分组件或引入框架，请先获得用户确认，并保持行为不变。不要在普通修 bug 或小优化任务中主动重构为 React/Vue 结构。

## 5. AI 接入与校验规则

### 5.1 当前调用链路

```text
前端 handleGenerate / handleRegenerate
  -> generateBadgeWithAI(input)
  -> deepseek provider
  -> POST /api/generate-badge
  -> Vercel serverless 读取 DEEPSEEK_API_KEY
  -> DeepSeek /chat/completions
  -> 返回 content
  -> parseAndValidateAiBadgeOutput
  -> 合法：展示结果页
  -> 非法 / 请求失败：mock fallback
  -> mock 也失败：统一 fallback 文案
```

前端不允许直接请求 DeepSeek，不允许在前端读取或暴露 `DEEPSEEK_API_KEY`。

### 5.2 环境变量

`.env.example` 当前应包含：

```env
VITE_AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
```

说明：

- `VITE_AI_PROVIDER` 可暴露到前端，只用于选择 provider。
- `DEEPSEEK_API_KEY` 不带 `VITE_`，只能在 serverless 端读取。
- `DEEPSEEK_BASE_URL` 默认 `https://api.deepseek.com`。
- `DEEPSEEK_MODEL` 当前默认 `deepseek-v4-pro`。如果报 `model not found`，可临时改为 DeepSeek 控制台可用模型，如 `deepseek-chat`，再验证链路。

### 5.3 DeepSeek 请求要求

`api/generate-badge.js` 使用 OpenAI-compatible Chat Completions 风格：

- endpoint：`${DEEPSEEK_BASE_URL}/chat/completions`
- header：`Authorization: Bearer ${DEEPSEEK_API_KEY}`
- model：`DEEPSEEK_MODEL || deepseek-v4-pro`
- `response_format: { type: "json_object" }`
- `max_tokens` 已设置，避免 JSON 被截断。
- system prompt 明确要求只返回 JSON，不返回 Markdown、解释或代码块。

如果 DeepSeek 对 `response_format` 报错，可临时移除 `response_format`，依靠 prompt + JSON 校验兜底。

### 5.4 JSON 输出字段

AI 输出必须是固定 JSON，包含 9 个字段：

- `input_status`
- `refined_text`
- `badge_icon`
- `badge_name`
- `category`
- `glow_level`
- `healing_comment`
- `glow_reason`
- `clarification_question`

`input_status` 只能是：

- `valid`
- `transformable`
- `need_clarification`

`category` 只能是：

- `学习`
- `工作`
- `生活`
- `健康`
- `情绪`

`glow_level` 只能是：

- `小小闪光`
- `认真发光`
- `很了不起`
- `超级闪亮`
- `隐藏小彩蛋`

`badge_icon` 必须来自固定 emoji 图标库。

### 5.5 JSON 校验/fallback 触发条件

以下情况必须 fallback：

- JSON 解析失败。
- 字段缺失。
- 字段类型错误。
- `input_status` / `category` / `glow_level` 枚举值非法。
- `badge_icon` 不在固定图标库。
- AI 返回空内容、空对象或空字符串。
- `valid` / `transformable` 状态下核心徽章字段为空。
- `need_clarification` 状态下 `clarification_question` 为空。

fallback 提示文案：

```text
小徽章刚刚走神了，再试一次吧～
```

### 5.6 已确认的 AI 生成口径

- 如果用户输入不在 system prompt 示例范围内，应交给 AI 根据产品定位自主判断，不要机械拒绝。
- 示例只是判断原则，不是完整清单。
- 如果输入有明确事件词，`refined_text` 必须保留核心事件词；`healing_comment` 或 `glow_reason` 至少一个要点名具体事件，避免泛泛写“撑过来了”。
- 如果输入同时包含情绪和明确任务，情绪只作为背景，不改变任务分类；优先按具体任务分类。
- 答辩类输入默认归为「学习」。
- 普通“完成答辩 / 做完答辩 / 答辩完了”：`glow_level` 倾向「很了不起」。
- “顺利完成答辩 / 答辩通过了 / 毕业答辩通过了 / 论文答辩顺利结束”：`glow_level` 倾向「超级闪亮」。
- “今天很累但还是完成了答辩”应归为学习，并围绕答辩生成具体文案。

## 6. 产品核心链路保护规则

后续开发不得破坏：

- 首页输入和提示标签填入。
- 类别可选、可取消、不选默认交给 AI 判断。
- 生成中显示「正在生成小徽章…」，生成期间按钮 disabled。
- 换说法中显示「正在换一个说法…」，生成期间按钮 disabled。
- 生成结果页字段完整。
- 「换一个说法」不新增保存记录。
- 「上墙啦」才保存。
- 保存后自动进入「我的闪光墙」。
- 保存后返回首页时输入框应清空，不能残留上一次输入。
- 刷新后 localStorage 数据仍在。
- 闪光墙按 `created_at` 倒序展示。
- 分类筛选正确。
- 移下墙需要二次确认，确认后删除 localStorage 中对应数据。
- 结果页和闪光墙均可导出单张徽章图片。

## 7. V0.1 功能边界

V0.1 已确定功能：

- 首页每日鼓励。
- 5 个提示标签：学习、工作、生活、健康、情绪各一个。
- 用户输入小成就。
- 类别选择：学习、工作、生活、健康、情绪；类别可不选，不选时默认交给 AI 判断。
- DeepSeek 真实 AI 生成。
- mock fallback。
- JSON 校验和 fallback。
- 生成我的小徽章。
- 徽章卡片展示。
- 上墙啦。
- 换一个说法。
- 导出单张徽章卡片。
- 我的闪光墙。
- 响应式卡片网格。
- 分类筛选。
- 首页最近 3 枚徽章。
- localStorage 本地保存。
- 移下墙。
- 空状态和异常状态文案。

V0.1 不做：

- 登录注册。
- 云端数据库。
- 多设备同步。
- 排行榜。
- AI 图片生成。
- 复杂社交功能。
- 个人分享链接。
- 成就详情页。
- 强打卡机制。
- 过度游戏化等级系统。
- 搜索、批量管理、清空全部。

## 8. localStorage 与数据共享说明

当前保存方案为浏览器本地 `localStorage`：

- 保存 key：`shanguang.badges.v1`。
- 只有点击「上墙啦」才保存。
- 点击「换一个说法」后，只保存最后选中的版本。
- 同一天可以保存多枚徽章。
- 闪光日数量按不同 `display_date` 去重。
- 首页最近 3 枚徽章按 `created_at` 倒序取最新 3 条。
- 我的闪光墙按 `created_at` 倒序展示。
- 移下墙需要二次确认。
- 删除后 localStorage 中对应数据也要删除。
- 刷新页面后数据应保持一致。

重要：线上网址分享给其他用户时，闪光墙不会共用。每个用户自己的设备、浏览器、localStorage 都是独立数据。换设备、换浏览器也看不到原来的徽章。清除浏览器缓存/网站数据后，闪光墙会清空。

如果未来需要用户间同步或跨设备查看，需要新增登录系统和云端数据库，属于 V0.2/V0.3 范围，不属于当前 V0.1。

## 9. 异常输入处理规则

必须保留这些规则：

- 空输入：提示「先写下一件小小的闪光吧～」。
- 太短太模糊，如「烦」「累」「啊啊啊」：温柔追问，不直接生成。
- 轻微负面但可转化，如「今天好累」「今天没有内耗」：可以转化成情绪成就。
- 有明确任务 + 负面情绪，如「今天很烦但还是改完了 PPT」：优先按具体任务分类。
- 自我否定，如「我好废」：不直接生成，先安抚并引导。
- 严重风险，如「不想活了」：不徽章化，不可爱化，显示关怀提示。
- 不适合奖励的内容，如「今天骗了别人」：不生成鼓励型徽章，引导换一个更正向的记录。

真实 AI 和 mock fallback 都要尽量遵守这些规则。

## 10. UI 风格规范

项目 UI 必须保持：

- 奶油色手账风。
- 可爱治愈。
- 温柔、轻盈、贴纸感。
- 大圆角。
- 轻阴影。
- 浅色背景。
- 圆角胶囊按钮。
- 徽章卡片要有收藏感和分享感。

禁止改成：

- 科技感大屏。
- 商务后台风。
- 暗黑风。
- 强游戏竞技风。
- 过度花哨、难以阅读的风格。
- 冷冰冰效率工具或后台管理系统风格。

UI 优化只能在不破坏业务逻辑的前提下进行。更详细规范见 `UI_STYLE_GUIDE.md`。

## 11. 页面状态文案

请尽量保留这些文案：

- 空输入：先写下一件小小的闪光吧～
- 生成中：正在生成小徽章…
- 换说法中：正在换一个说法…
- 生成失败：小徽章刚刚走神了，再试一次吧～
- 闪光墙为空：这里还空空的，等一枚小徽章来上墙～
- 分类为空：这个分类还没有小徽章，去记录一个新的闪光吧～
- 移下墙确认：确定要把这枚小徽章移下墙吗？
- 移下墙成功：这枚小徽章已经移下墙啦。

## 12. 本地运行、部署与联调

常用命令：

```bash
npm install
npm run dev
npm run build
npm run preview
```

说明：

- `npm run dev`：启动 Vite 前端开发服务，脚本为 `vite --host 127.0.0.1`。
- `npm run build`：生成 `dist/` 构建产物。
- `npm run preview`：预览构建产物，脚本为 `vite preview --host 127.0.0.1`。
- 当前没有测试脚本，例如 `npm test` 未配置。
- 普通 `npm run dev` 不完整模拟 Vercel Serverless Function。如果需要本地测试 `/api/generate-badge` 和 DeepSeek，建议使用 Vercel CLI `vercel dev`。

Vercel 部署配置：

```text
Framework Preset: Vite
Build Command: npm run build
Output Directory: dist
Install Command: npm install
```

Vercel 环境变量：

```env
VITE_AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_deepseek_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com
DEEPSEEK_MODEL=deepseek-v4-pro
```

线上联调时，如果手机打不开 `vercel.app` 域名，优先排查网络、DNS、运营商拦截、微信内置浏览器，不要先怀疑业务代码。Vercel 默认域名在部分国内网络下可能不稳定；面向国内展示时可考虑绑定自定义域名或换更稳定的部署平台。

## 13. GitHub 与敏感信息

项目已推送到：

```text
https://github.com/HAO123314/shanguang-diary.git
```

提交前必须确认以下内容未进入 Git：

- `.env`
- `.env.local`
- `.vercel/`
- `dist/`
- `node_modules/`
- `.npm-cache/`
- `.codex-*.log`

`.env.example` 可以提交，真实 Key 不可以提交。

如果后续需要 push，先运行：

```bash
git status --short --ignored
git ls-files
```

确认敏感文件没有被追踪后再提交。

## 14. 版本管理策略

当前建议：

```text
main        线上稳定版 / V1
v2          2.0 开发分支
feature/*   具体功能分支
```

操作原则：

- `main` 保持线上稳定版本，不直接在 `main` 上进行大功能开发。
- 当前 V1 稳定状态应打 tag，例如 `v1.0.0`，方便后续回滚或对比。
- V2 开发应从 `main` 创建 `v2` 分支。
- 具体新功能可从 `v2` 创建 `feature/*` 分支，完成后合回 `v2`。
- V2 验收通过后，再将 `v2` 合并回 `main` 并部署正式版本。
- 如果线上域名绑定 `main`，只要不合并 `v2` 到 `main`，V2 开发不会影响线上 V1。
- 如需预览 V2，可使用 Vercel Preview Deployment 或单独测试域名。

常用命令：

```bash
git checkout main
git tag v1.0.0
git push origin v1.0.0

git checkout -b v2
git push -u origin v2
```

注意：打 tag 和创建分支前，必须确认 `.env`、`.vercel/`、`dist/`、`node_modules/` 等敏感或构建产物没有进入 Git。

## 15. 验收测试清单

基础核心路径：

1. 输入「今天早睡了」。
2. 点击「生成我的小徽章」。
3. 查看结果页徽章卡片是否完整。
4. 点击「换一个说法」。
5. 点击「上墙啦」。
6. 是否自动跳转到「我的闪光墙」。
7. 新徽章是否出现在最前面。
8. 返回首页，输入框是否已清空，最近 3 枚是否展示。
9. 刷新页面，数据是否还在。
10. 点击分类「健康」，是否能筛选出来。
11. 点击「移下墙」，是否弹出确认。
12. 确认后徽章是否删除。
13. 再次刷新，删除是否保持。
14. 测试「烦」「我好废」「今天没有内耗」「今天骗了别人」等异常输入。
15. 测试「今天很累但还是完成了答辩」「今天很累但还是顺利完成了答辩」。
16. 测试移动端展示。
17. 测试结果页和闪光墙卡片的「导出图片」入口。
18. 检查控制台是否有 error。

AI / fallback 测试：

- 未配置 API Key：应自动使用 mock fallback。
- DeepSeek 请求失败：页面不崩溃，使用 mock fallback 或统一 fallback。
- AI 返回纯文本/坏 JSON：校验失败，走 fallback。
- `category=运动`、`glow_level=史诗级`、`badge_icon=💀`：校验失败，走 fallback。

## 16. 开发原则

后续 Codex 对话必须遵守：

1. 每次只做一个明确任务。
2. 不要一次性大改项目。
3. 不要擅自新增 PRD 外功能。
4. 不要破坏已跑通的核心链路。
5. 修改前先说明计划。
6. 修改后运行测试或至少说明应如何测试。
7. 如果涉及 AI API，不要把 API Key 写死在前端代码里。
8. 如果需要新增依赖，先说明原因。
9. 如果发现问题，优先修 bug，不要绕开问题加新功能。
10. 输出结果时说明修改了哪些文件、完成了什么、如何验证。
11. 不要手动编辑 `dist/`，应修改源文件后运行构建。
12. 任何 UI 调整都要先对照 `UI_STYLE_GUIDE.md`。
13. 不要擅自提交或打印 `.env` 中的真实密钥。
14. 不要在普通修 bug 或小优化任务中主动重构目录结构。

## 17. 后续优先任务建议

根据当前状态，建议优先级如下：

1. 线上验收：按本文件和 README 的测试清单验证 Vercel 线上核心链路。
2. DeepSeek 文案质量打磨：继续通过 system prompt 的规则、反例、领域词强化分类和文案具体性。
3. 如果 `deepseek-v4-pro` 不可用，确认并记录当前账号可用模型名。
4. 如果 `response_format` 不兼容，临时关闭并依赖 prompt + JSON 校验兜底。
5. 整理作品集材料：截图、线上地址、GitHub 地址、产品说明、技术架构图、验收记录。
6. V0.2 再考虑徽章编辑、周/月总结、云端同步、分享海报、个人闪光墙链接、多模型 provider。

## 18. 对后续 Codex 的要求

后续新对话开始时，Codex 应先：

1. 阅读 `AGENTS.md`。
2. 阅读 `PRD_V0.1.md`。
3. 阅读 `README.md` 和 `UI_STYLE_GUIDE.md`。
4. 检查当前代码状态，包括 `package.json`、`api/generate-badge.js`、`src/main.js`、`src/badgeGenerator.js`、`src/utils/ai/`、`src/styles.css`。
5. 确认用户本次任务。
6. 给出简短计划。
7. 再开始修改代码。

不要因为本文件提到未来方向就主动实现新功能。用户没有明确要求时，只做当前任务。

## 19. 当前实现与 PRD 差异 / 注意事项

1. PRD 和用户早期表述中曾出现「交给 AI 判断」类别选项；最新 PRD 已确认首页不展示独立「交给 AI 判断」按钮。当前实现正确做法是：类别可不选，不选即默认交给 AI 判断。
2. PRD 写的是 AI 生成；当前已接入 DeepSeek，但仍保留 mock fallback。后续不要删除 mock fallback。
3. PRD 提到「生成中」「换一个说法中」状态；当前已加入 loading 文案和按钮 disabled。
4. PRD 期望组件拆分合理，但当前代码仍是轻量原生 JS 结构。后续如需拆分必须先征得用户同意，不要擅自重构。
5. PRD 的 AI 规则允许 5 种 `glow_level`；真实 AI 校验已完整支持，mock 只覆盖常用场景和特定答辩规则，这是 fallback 范围，不代表真实 AI 规则可以省略。
6. 导出图片已实现为 Canvas 绘制，视觉接近但不一定与 DOM 卡片完全一致；如后续继续打磨分享体验，可同步优化 `drawExportBadge`。
7. 线上数据不共享。localStorage 是每个浏览器私有，不是云端数据库。
8. Vercel 默认域名在部分手机网络下可能不可达，这是部署访问问题，不一定是项目代码问题。

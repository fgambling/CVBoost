# CVBoost — AI-Powered Job Application Manager

> Build a personal resume vault, generate tailored resumes & cover letters with a 4-step AI pipeline, and track every application — all running locally in your browser.

**中文说明见下方 · Chinese docs below**

---

## Features

- **Resume Vault** — Manage your experience, projects, skills, education, and certifications as atomic building blocks. Supports bullet variants (e.g. a Java version vs a TypeScript version of the same bullet) so the AI can pick the best fit for each JD.
- **4-Step AI Pipeline** — Analyze JD → match evidence-backed atoms → generate resume & cover letter → gap analysis. Never fabricates experience.
- **Multi-provider AI** — Supports Anthropic Claude, OpenAI GPT-4o, and Google Gemini. Switch providers and models in Settings.
- **Rich Text Resume Editor** — Edit the generated resume in a WYSIWYG editor; cover letter in plain text. Auto-saves edits.
- **Keyword Highlighting** — Toggle keyword highlights on the cover letter to verify JD coverage.
- **PDF Export** — Print-to-PDF for both resume and cover letter with clean A4 styling.
- **Layout Customisation** — Drag sections into any order. Configure per-section formatting: job title vs. company on the first line, show/hide Technologies, skill category labels.
- **Application Tracker** — Inline expandable cards with tabs for Resume, Cover Letter, Gaps, JD, and Notes. Update status directly from the list. Sort by newest or oldest.
- **Style Learning** — When you mark an application as Applied, the AI compares its draft to your edits and updates a compact style profile. Future generations apply your preferences automatically.
- **Full Resume Import** — Paste any existing resume; AI parses it into all vault sections in one call.
- **Dashboard** — Today's count, total applied, interview rate, status breakdown, recent applications.
- **100% local** — All data stored in localStorage; no backend, no account required.

---

## Tech Stack

| Layer       | Technology                                          |
|-------------|-----------------------------------------------------|
| UI          | React 18 + Vite                                     |
| Styling     | Tailwind CSS 3                                      |
| State       | Zustand 5                                           |
| Rich text   | Tiptap (StarterKit)                                 |
| Markdown    | marked                                              |
| Persistence | localStorage                                        |
| AI          | Anthropic Claude / OpenAI GPT-4o / Google Gemini   |
| Router      | React Router v6                                     |

---

## Getting Started

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd CVBoost
npm install
```

### 2. Start development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 3. Build for production

```bash
npm run build
npm run preview
```

---

## Getting an API Key

CVBoost supports three AI providers. You only need one.

| Provider  | Free tier | Get key |
|-----------|-----------|---------|
| Anthropic Claude | No (pay-per-use) | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| OpenAI GPT-4o | No (pay-per-use) | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Google Gemini | Yes (Gemini 2.5 Flash) | [aistudio.google.com](https://aistudio.google.com/app/apikey) |

In CVBoost, go to **Settings**, select your provider, and paste the key. It is saved only in your browser's localStorage and sent directly to the provider's API — never through any intermediate server.

---

## Usage Guide

### Step 1: Fill Your Resume Vault

Navigate to **Resume Vault** and fill in:

- **Basics** — name, email, phone, LinkedIn, GitHub, website, and a base summary paragraph
- **Experience** — each role as a separate entry with bullet points. Add *variants* to any bullet (e.g. a Java-focused and a TypeScript-focused version) and the AI will pick the best match for each JD.
- **Projects** — tech stack, description bullets, optional link
- **Skills** — organised into named groups (Programming Languages, Frameworks, etc.)
- **Education** — school, degree, major, dates, GPA
- **Certifications** — name, issuer, date
- **Layout** — drag sections into order; expand each section to configure formatting details

> **Before generating:** Basics must have a name, and at least one Experience, Project, or Skill must be filled. The generator will warn you if anything is missing.

**Shortcut:** Use the **Import Resume** button to paste an existing resume and have AI parse all sections automatically.

### Step 2: Generate a Resume

1. Go to **Generate**
2. Enter the target company and role
3. Paste the full job description
4. Click **Generate Resume**

The 4-step pipeline runs automatically:

| Step | What it does |
|------|-------------|
| 1 — Analyze JD | Extracts hard requirements, keywords, and priorities |
| 2 — Match atoms | Selects the best bullets, projects, and skills from your vault (never fabricates) |
| 3 — Generate | Produces a tailored resume and cover letter following your layout preferences |
| 4 — Gap analysis | Identifies missing qualifications with actionable suggestions |

The result appears inline — no page navigation required. Your form and result are preserved if you switch to another section and come back.

### Step 3: Review & Edit

- **Resume tab** — WYSIWYG editor. Select text to apply bold, italic, headings. Auto-saves.
- **Cover Letter tab** — Plain text editor. Toggle **Highlight Keywords** to see JD keyword coverage. Auto-saves.
- **Gaps tab** — Colour-coded gap analysis (critical / moderate / minor) with suggested actions.
- **Export PDF** — Opens a print dialog with A4-optimised styling. Available for both resume and cover letter.
- **Mark as Applied** — Updates the application status and triggers style-preference learning in the background.

### Step 4: Track Applications

**Applications** page shows all generated resumes as expandable cards:

- Click any card to expand: view Resume, Cover Letter, Gaps, JD, or Notes inline
- Update status directly from the list (Draft → Applied → Interview → Offer / Rejected)
- Add per-application notes as a list of items
- Sort by newest or oldest; filter by status

---

## Style Learning

When you **Mark as Applied**, CVBoost compares the AI's original draft to your final edited version and updates a compact *style profile* (≤ 500 words). Future generations automatically apply your preferences (word choices, tone, structure, etc.).

View, edit, or clear the profile in **Settings → Learned Style Preferences**.

---

## Layout Customisation

In **Resume Vault → Layout**:

- Drag sections into your preferred order
- Expand **Working Experiences** to choose: Job title first or Company first on the header line; show/hide Technologies
- Expand **Projects** to show/hide Technologies
- Expand **Skills** to show category labels or output all skills as a flat list

---

## Data

All data lives in your browser's localStorage:

- `cvboost_resume` — resume vault (experiences, projects, skills, education, certifications, layout options)
- `cvboost_app` — applications and settings (including learned style preferences)

There are no export/import buttons in the current build — use your browser's DevTools to back up localStorage if needed.

---

---

# CVBoost — AI 求职全流程管理系统

> 建立个人简历原子库，通过 4 步 AI 流水线生成定制简历与 Cover Letter，并追踪每一条投递记录——完全运行在本地浏览器中。

---

## 功能特性

- **简历原子库** — 分板块管理工作经历、项目、技能、学历、证书。支持 bullet 变体（如同一条经历的 Java 版和 TypeScript 版），AI 自动按 JD 选择最合适的版本。
- **4 步 AI 流水线** — 分析 JD → 匹配有证据支撑的内容 → 生成简历 & Cover Letter → 缺口分析。不编造经历。
- **多 AI 提供商** — 支持 Anthropic Claude、OpenAI GPT-4o、Google Gemini，在设置中自由切换。
- **富文本简历编辑器** — 所见即所得编辑生成的简历；Cover Letter 使用纯文本编辑器。自动保存。
- **关键词高亮** — Cover Letter 中一键高亮 JD 关键词，验证覆盖率。
- **PDF 导出** — 简历和 Cover Letter 均支持 A4 格式打印导出。
- **布局自定义** — 拖动调整各版块顺序，并可展开配置每个版块的排版细节（如首行显示岗位名称还是公司名称、是否显示技术栈等）。
- **投递记录追踪** — 内嵌展开卡片，含简历、Cover Letter、缺口分析、JD、备注五个 Tab。直接在列表修改状态，支持时间排序和状态筛选。
- **风格学习** — 标记为"已投递"时，AI 自动对比初稿与编辑后的版本，更新风格偏好档案，下次生成时自动应用。
- **整份简历导入** — 粘贴现有简历，AI 一次性解析并填入所有版块。
- **数据面板** — 今日投递数、总投递数、面试率、状态分布、近期投递记录。
- **完全本地** — 数据存储在 localStorage，无后端，无需注册。

---

## 快速开始

```bash
git clone <your-repo-url>
cd CVBoost
npm install
npm run dev
```

浏览器打开 [http://localhost:5173](http://localhost:5173)

---

## 获取 API Key

CVBoost 支持三个 AI 提供商，选择一个即可：

| 提供商 | 免费额度 | 获取地址 |
|--------|----------|---------|
| Anthropic Claude | 无（按量计费） | [console.anthropic.com](https://console.anthropic.com/settings/keys) |
| OpenAI GPT-4o | 无（按量计费） | [platform.openai.com/api-keys](https://platform.openai.com/api-keys) |
| Google Gemini | 有（Gemini 2.5 Flash） | [aistudio.google.com](https://aistudio.google.com/app/apikey) |

进入 **设置**，选择提供商，粘贴 API Key。Key 仅保存在浏览器本地，直接发往提供商 API，不经过任何中间服务器。

---

## 使用说明

### 第一步：填写简历原子库

进入 **Resume Vault**，依次填写：

- **基础信息** — 姓名、邮箱、电话、LinkedIn、GitHub、个人网站、个人简介段落
- **工作经历** — 每段经历单独录入，以 bullet point 形式描述。可为每条 bullet 添加**变体**（如 Java 版和 TypeScript 版），AI 将自动选择最匹配的版本
- **项目** — 技术栈、描述 bullet、可选链接
- **技能** — 按自定义分组管理
- **教育背景** — 学校、学位、专业、日期、GPA
- **证书** — 名称、颁发机构、日期
- **布局** — 拖动调整版块顺序，展开各版块配置排版细节

> **生成前必填：** 基础信息中至少填写姓名，工作经历、项目、技能中至少填写一项，否则生成时会有提示。

**快捷方式：** 点击 **Import Resume**，粘贴现有简历，AI 自动解析并填入各版块。

### 第二步：生成简历

1. 进入 **Generate**
2. 填写目标公司和职位
3. 粘贴完整 JD
4. 点击 **Generate Resume**

4 步流水线自动执行：

| 步骤 | 说明 |
|------|------|
| 1 — 分析 JD | 提取硬性要求、关键词、优先级 |
| 2 — 匹配原子 | 从原子库选取有证据的内容（不编造） |
| 3 — 生成 | 按照你的布局偏好生成简历和 Cover Letter |
| 4 — 缺口分析 | 识别与 JD 的差距，给出可操作的建议 |

生成结果直接显示在同一页面，切换到其他版块再回来内容不会丢失。

### 第三步：查看与编辑

- **Resume tab** — 富文本编辑，支持加粗、标题等格式。自动保存。
- **Cover Letter tab** — 纯文本编辑。点击**高亮关键词**查看 JD 关键词覆盖情况。自动保存。
- **Gaps tab** — 按严重程度分色的缺口分析（critical / moderate / minor）。
- **Export PDF** — 以 A4 格式打印导出，简历和 Cover Letter 各有独立按钮。
- **Mark as Applied** — 更新投递状态，并在后台触发风格学习。

### 第四步：追踪投递

**Applications** 页面以可展开卡片形式显示所有记录：

- 点击任意卡片展开，可内嵌查看简历、Cover Letter、缺口分析、JD 或备注
- 直接在列表修改状态
- 备注支持逐条添加和删除
- 按新旧排序；按状态筛选

---

## 风格学习

标记为「已投递」时，CVBoost 对比 AI 初稿与你最终编辑的版本，将发现的偏好（用词、语气、结构等）更新到一份最多 500 字的风格档案。后续生成自动应用该档案。

在 **设置 → Learned Style Preferences** 中可查看、编辑或清空。

---

## 布局自定义

在 **Resume Vault → Layout** 中：

- 拖动版块调整顺序
- 展开**工作经历**：选择首行显示岗位名称还是公司名称；是否显示技术栈行
- 展开**项目**：是否显示技术栈行
- 展开**技能**：是否显示分类标签，或将所有技能合并为一行

---

## 数据说明

所有数据存储在浏览器 localStorage：

- `cvboost_resume` — 简历原子库（含布局配置）
- `cvboost_app` — 投递记录与设置（含风格偏好档案）

如需备份，可通过浏览器 DevTools 手动导出 localStorage 数据。

---

## License

MIT

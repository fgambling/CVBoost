# CVBoost — AI-Powered Job Application Manager

> Build a personal resume atom library, generate tailored resumes & cover letters with a 4-step AI pipeline, and track every application — all running locally in your browser.

**中文说明见下方 · Chinese docs below**

---

## Features

- **Resume Vault** — Manage your experience, projects, skills, education, and certifications as atomic building blocks
- **AI Generator** — 4-step pipeline powered by Claude: analyze JD → match atoms → generate resume & cover letter → gap analysis
- **Application Tracker** — Track every application through drafting → applied → replied → interview → offer / rejected
- **Dashboard** — Today's count, total applied, reply rate, status breakdown
- **100% local** — All data stored in localStorage; no backend, no account required
- **Export / Import** — Backup and restore your data as JSON

---

## Tech Stack

| Layer       | Technology                              |
|-------------|----------------------------------------|
| UI          | React 18 + Vite                        |
| Styling     | Tailwind CSS 3                         |
| State       | Zustand 5                              |
| Persistence | localStorage                           |
| AI          | Anthropic Claude (claude-opus-4-7)     |
| Router      | React Router v6                        |

---

## Getting Started

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd CVBoost
npm install
```

### 2. Configure environment (optional)

```bash
cp .env.example .env
# Edit .env if you want to pre-set the API key
```

### 3. Start development server

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### 4. Build for production

```bash
npm run build
npm run preview
```

---

## Getting an Anthropic API Key

1. Go to [console.anthropic.com](https://console.anthropic.com)
2. Sign up or log in
3. Navigate to **Settings → API Keys**
4. Click **Create Key**, copy it
5. In CVBoost, go to **Settings** and paste the key — it's saved only in your browser's localStorage

> The key is used directly from your browser to call Anthropic's API. It never passes through any intermediate server.

---

## Usage Guide

### Step 1: Fill Your Resume Vault

Navigate to **Resume Vault** and add:
- **Basics** — name, email, contact info
- **Experience** — each job as a separate entry with free-text description
- **Projects** — personal or professional projects with tech stack
- **Skills** — categorized as Frontend / Backend / Cloud / Language / Soft
- **Education** — degrees and coursework
- **Certifications** — professional certs with issuer and date

The more detail you add, the better the AI can match and tailor your content.

### Step 2: Generate a Resume

1. Go to **Generate**
2. Paste the full job description
3. Enter the company name and target role
4. Choose output language (English / 中文)
5. Click **Generate Resume**

The 4-step pipeline runs:
- **Step 1** — Extracts hard requirements, soft requirements, and keywords from the JD
- **Step 2** — Matches only evidence-backed content from your vault (never fabricates)
- **Step 3** — Generates a tailored resume (Markdown) and cover letter
- **Step 4** — Produces concrete gap analysis with actionable suggestions

### Step 3: Review & Apply

After generation, the result is saved as a **Draft** application. Click **View Result** to:
- Read the generated resume and cover letter
- Review gap analysis with prioritized, specific suggestions
- Copy content to paste into your application

### Step 4: Track Progress

In **Applications**, update status as things progress:
`Draft → Applied → Replied → Interview → Offer / Rejected`

Add notes to each application (interview prep, contacts, links).

---

## Data Management

All data lives in your browser's localStorage under two keys:
- `cvboost_resume` — your resume vault
- `cvboost_app` — applications and settings

**Export:** Settings → Export Applications / Export Resume Vault  
**Import:** Settings → Import Applications (accepts the exported JSON)

---

---

# CVBoost — AI 求职全流程管理系统

> 建立个人简历原子库，通过 4 步 AI 流水线生成定制简历与 Cover Letter，并追踪每一条投递记录——完全运行在本地浏览器中。

---

## 功能特性

- **简历原子库** — 分板块管理工作经历、项目、技能、学历、证书
- **AI 生成器** — 基于 Claude 的 4 步流水线：分析 JD → 匹配原子 → 生成简历 & Cover Letter → 缺口分析
- **投递记录** — 全状态追踪：草稿 → 已投递 → 已回复 → 面试 → Offer / 拒绝
- **数据面板** — 今日投递、总投递数、回复率、状态分布
- **完全本地** — 数据存储在 localStorage，无需后端，无需注册账号
- **导入导出** — JSON 备份与恢复

---

## 快速开始

### 1. 安装依赖

```bash
git clone <your-repo-url>
cd CVBoost
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```

浏览器打开 [http://localhost:5173](http://localhost:5173)

### 3. 打包生产版本

```bash
npm run build
npm run preview
```

---

## 获取 Anthropic API Key

1. 访问 [console.anthropic.com](https://console.anthropic.com)
2. 注册或登录账号
3. 进入 **Settings → API Keys**
4. 点击 **Create Key**，复制密钥
5. 在 CVBoost 的 **设置** 页面粘贴 API Key，它只会保存在你的浏览器本地存储中

---

## 使用说明

### 第一步：填写简历原子库

进入 **Resume Vault**，依次填写：
- **基础信息** — 姓名、邮箱、联系方式
- **工作经历** — 每段经历单独录入，自由文本描述
- **项目** — 项目描述 + 技术栈标签
- **技能** — 按类别（前端/后端/云/语言/软技能）分组
- **教育背景** — 学校、学位、专业、GPA
- **证书** — 认证名称、颁发机构、获得日期

内容越详细，AI 匹配效果越好。

### 第二步：生成简历

1. 进入 **Generate（生成器）**
2. 粘贴完整职位描述（JD）
3. 填写目标公司和职位
4. 选择输出语言（英文 / 中文）
5. 点击 **Generate Resume**

4 步流水线依次执行：
- **第 1 步** — 提取 JD 的硬性/软性要求、关键词
- **第 2 步** — 从原子库匹配有证据支撑的内容（不会编造）
- **第 3 步** — 生成定制简历（Markdown 格式）和 Cover Letter
- **第 4 步** — 生成具体可操作的缺口分析建议

### 第三步：查看与投递

生成完成后自动保存为一条**草稿**投递记录。点击查看：
- 生成的简历和 Cover Letter（可一键复制）
- 按优先级排列的缺口分析和具体建议
- 原始 JD

### 第四步：追踪状态

在 **Applications** 中更新状态：
`草稿 → 已投递 → 已回复 → 面试 → Offer / 拒绝`

为每条记录添加备注（面试准备、联系人、相关链接等）。

---

## 数据管理

所有数据存储在浏览器 localStorage，键名：
- `cvboost_resume` — 简历原子库
- `cvboost_app` — 投递记录与设置

**导出：** 设置页 → 导出投递记录 / 导出简历原子库  
**导入：** 设置页 → 导入投递记录（支持导出的 JSON 格式）

---

## License

MIT

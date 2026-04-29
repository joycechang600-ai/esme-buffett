# Esme-巴菲特知识库 设计文档

**日期**：2026-04-29  
**状态**：已批准  
**项目根目录**：`H:/EsmeProj/buffett/`

---

## 概述

基于 Andrej Karpathy 的 LLM Wiki 模式，构建巴菲特投资思想知识图谱网站。核心理念：LLM 预编译知识成结构化 Wiki，查询时直接使用已编译好的知识回答，而非每次从零检索的传统 RAG。

三大模块：
1. **知识库**（Markdown Wiki）— 结构化页面，使用 `[[双向链接]]`，兼容 Obsidian
2. **前端网站**（Vue 3）— 深邃蓝金配色，D3.js 知识图谱，全文搜索
3. **AI 巴菲特**（Express + Anthropic API）— 基于知识库的巴菲特风格对话，SSE 流式，密码验证

---

## 第一节：目录结构与数据组织

```
H:/EsmeProj/buffett/
├── 项目需求.md              ← 已存在，保留
├── 巴菲特数据/              ← 已存在，只读不动（原始数据源）
├── raw/                     ← 从巴菲特数据复制，只读
│   ├── letters/
│   │   ├── berkshire/       (60篇)
│   │   ├── partnership/     (35篇)
│   │   └── special/         (3篇)
│   ├── interviews/          (27篇，过滤非巴菲特内容)
│   ├── concepts/            (49个)
│   ├── companies/           (61家)
│   ├── people/              (7位)
│   └── data/
├── wiki/                    ← LLM 生成和维护的知识页面（目标 241 页）
│   ├── SCHEMA.md
│   ├── README.md
│   ├── index.md             ← 自动生成
│   ├── log.md
│   ├── concepts/            (49页，convert_existing.py 生成)
│   ├── companies/           (61页，convert_existing.py 生成)
│   ├── people/              (7页，convert_existing.py 生成)
│   ├── interviews/          (27页，ingest.py 生成)
│   ├── letters/             (98页，ingest.py 生成)
│   └── insights/            (后续生成)
├── docs/
│   └── superpowers/specs/   ← 本文件所在位置
└── code/
    ├── convert_existing.py
    ├── fix_headings.py
    ├── fix_headings2.py
    ├── fix_paragraphs.py
    ├── update_index.py
    ├── ingest.py
    └── web/
        ├── package.json
        ├── vite.config.js
        ├── .env                 ← gitignore
        ├── .gitignore
        ├── index.html
        ├── server.js
        ├── scripts/
        │   └── build-data.py
        ├── public/data/
        └── src/
```

---

## 第二节：Python 脚本流水线

执行顺序：`convert_existing.py` → `fix_headings.py` → `fix_headings2.py` → `fix_paragraphs.py` → `ingest.py` → `update_index.py`

### convert_existing.py
处理 raw/concepts、raw/companies、raw/people（不调 API）：
- 去掉 `> **Source**`、`> **Type**` 行和所有 `---` 分隔线（遍历每行删除）
- 添加 YAML frontmatter（title/type/date/source/tags/related/created/updated）
- 扫描正文插入 `[[双向链接]]`：按名称长度降序匹配，避免自链接，跳过标题行和代码块
- `insert_wikilinks` 函数不跟踪 frontmatter 状态（输入文本不含 frontmatter）
- 支持 `--dry-run` 和 `--category` 参数

### fix_headings.py
第一轮修复 raw/ 中子标题缺失 `##`：检测独立短行（≤25字、前一行为空、非正文特征）自动加 `##`。

### fix_headings2.py
第二轮精确修复：基于已知标题列表（`概念解析`、`定义与起源`、`核心要义`、`实践应用`、`公司简介`、`投资故事`、`巴菲特评价精选`、`人物简介` 等）在标题前后加空行。

### fix_paragraphs.py
修复超长行（>150字符），在中文句号后分段加空行。

### ingest.py
调用 Claude API 批量生成 wiki/letters（98篇）和 wiki/interviews（27篇）：
- 每篇摘要约为原文 20-30%
- 自动插入 `[[双向链接]]`
- 摘要结构：`# 标题` → `## 核心要点` → `## 详细摘要` → `## 提到的概念` → `## 提到的公司` → `## 提到的人物` → `## 原文金句`
- 支持 `--all` / `--dry-run` / 单文件 / 单目录模式
- 更新 log.md

### update_index.py
扫描 wiki/ 所有页面，重新生成 index.md（按分类组织的表格目录）。

### SCHEMA.md 核心规则
所有 wiki 页面必须包含 YAML frontmatter：
```yaml
---
title: "页面标题"
type: letter-summary | interview-summary | concept | company | person | insight | index
date: YYYY-MM-DD
source: "原始文件路径"
tags: [标签1, 标签2]
related: []
created: YYYY-MM-DD
updated: YYYY-MM-DD
---
```

---

## 第三节：前端架构

**技术栈**：Vue 3 (Composition API `<script setup>`) + Vite 6 + D3.js 7 + markdown-it 14，全项目 ESM（`"type": "module"`）。Vite proxy `/api` → `http://localhost:3001`。

### build-data.py
扫描 wiki/ 生成前端所需 JSON 数据：
- `public/data/wiki-index.json` — title/type/date/path/category/summary/links/tags
- `public/data/graph.json` — nodes + edges（从 `[[双向链接]]` 提取）
- `public/data/search-index.json` — 全文搜索
- `public/data/pages/*.md` — wiki markdown 副本
- `public/data/raw/` — 原文副本（letters + interviews）

### 路由

| 路由 | 组件 | 说明 |
|------|------|------|
| `/` | Home.vue | 首页仪表盘 |
| `/page/:category/:slug` | PageView.vue | 知识页面详情 |
| `/category/:type` | CategoryView.vue | 分类列表 |
| `/graph` | GraphView.vue | 知识图谱 |
| `/chat` | ChatView.vue | AI 巴菲特 |

### 各视图功能

**Home.vue**：
- Hero 区（深蓝渐变 + 迷你 D3 图谱动画 240×150px，4秒后停止模拟）
- 统计卡片（4列，顶部彩色装饰条，点击跳转分类）
- 搜索框（搜索 wiki-index.json）
- 核心投资概念 TOP 15（米黄色区块 #F7F3EC，白底 chip + 金色数字徽章，按引用次数排序）
- 重要公司 TOP 15（浅绿色区块 #F0F4EF，绿色数字徽章）
- 关键人物（首字母彩色头像网格）
- 时间线（1956-2025，蓝/绿/紫/橙圆点）
- 快速导航（6按钮网格）

**PageView.vue**：
- 面包屑 + 深蓝渐变页头 + 分类彩色 badge
- Markdown 渲染，`[[双向链接]]` 可点击跳转
- 原文折叠展开（仅信件和访谈，从 source 字段推断路径，过滤 `> **Source**` 和 `> **Type**` 行）

**CategoryView.vue**：分类列表 + 搜索过滤，数据来自 wiki-index.json。

**GraphView.vue**：D3.js 力导向图，全宽，高 calc(100vh - 200px)，支持缩放（0.2-5x）、拖拽、点击节点跳转。节点大小 6px（unknown 3px），白色描边 1.5px，连线 #E5E5EA 0.5px，标签 9px 灰色。

**ChatView.vue**：密码验证卡片（后端验证）→ 对话界面（SSE 流式，markdown-it 渲染，用户蓝色气泡右对齐，AI 灰色气泡左对齐）。

### 设计系统：深邃蓝金

```css
body background: #E8E6E1
--sidebar-bg: #191D2B
--accent: #3B7DD8
--gold: #C5961B
--color-concept: #3B7DD8
--color-company: #47956A
--color-person: #C5961B
--color-interview: #7E5FAD
--color-letter: #C2604A
```

三层层次：#E8E6E1 底色 → #FAFAFA 内容区 → #FFFFFF 卡片。所有交互 `transition: all 0.2s ease`。

---

## 第四节：后端与 AI 巴菲特

**Express server.js**，监听 `:3001`。

### POST /api/chat（SSE 流式）

**密码验证**：请求体含 `password` 字段，与 `ACCESS_PASSWORD` 环境变量对比，不匹配返回 401。

**两阶段检索**：
- 阶段1：中文 ngram（2-4字滑动窗口）+ 英文词匹配，评分规则（标题完全包含+50，问题包含在标题+40，ngram命中标题+8，ngram命中摘要+3，links关联词命中+6），取 TOP 4
- 阶段2：图谱邻居扩展，邻居需 score > 0，补充最多 2 个，最终 4-6 个页面

**上下文构建**：读取命中页面 wiki markdown 前 3000 字。

**SSE 格式**：
```
data: {"text":"生成的文本片段"}
...
data: {"done":true,"sources":["页面1","页面2"]}
```

使用 Anthropic SDK `.messages.stream()` 流式输出。

### 环境变量（.env，gitignore）

```
ANTHROPIC_API_KEY=<用户提供>
ANTHROPIC_BASE_URL=https://api.aicodewith.com
ANTHROPIC_MODEL=claude-sonnet-4-6
ACCESS_PASSWORD=Belkin
```

### 启动方式

```bash
cd H:/EsmeProj/buffett/code/web
python scripts/build-data.py
npm install
node --env-file=.env server.js    # :3001
npx vite --host                    # :5173
```

---

## 实现顺序（方案 A：顺序构建）

1. 创建目录结构，复制 raw/ 数据
2. 编写 wiki/SCHEMA.md
3. 编写并运行 convert_existing.py（生成 117 个概念/公司/人物页）
4. 编写并运行 fix_headings.py → fix_headings2.py → fix_paragraphs.py
5. 编写并运行 ingest.py（生成 125 个信件/访谈摘要页）
6. 编写并运行 update_index.py
7. 编写 build-data.py，生成前端 JSON 数据
8. 搭建 Vue 3 前端（App.vue + router + 5个视图 + 设计系统）
9. 编写 Express server.js（AI 巴菲特后端）
10. 联调验证

---

## 技术约束

- JavaScript ES6+，`"type": "module"`
- Vue 3 Composition API（`<script setup>`）
- 不用 gray-matter，直接字符串 split `---` 解析 frontmatter
- Node v22+ 使用 `--env-file=.env`，不需要 dotenv
- convert_existing.py 的 `insert_wikilinks` 不跟踪 frontmatter 状态
- 前端 SSE 使用 `fetch` + `ReadableStream`，Vue 响应式数组替换触发视图更新

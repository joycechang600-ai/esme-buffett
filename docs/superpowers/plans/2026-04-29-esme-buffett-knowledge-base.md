# Esme-巴菲特知识库 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建巴菲特投资思想知识图谱网站，包含 241 个 wiki 页面、D3.js 知识图谱可视化和 AI 巴菲特对话功能。

**Architecture:** 顺序构建：先用 Python 脚本将原始数据转换为结构化 wiki 页面，再用 build-data.py 生成前端 JSON，最后构建 Vue 3 前端和 Express 后端。原始数据只读，wiki/ 为 LLM 生成的知识层，前端从 public/data/ 读取预编译数据。

**Tech Stack:** Python 3 + Anthropic SDK、Vue 3 + Vite 6 + D3.js 7 + markdown-it 14、Express 4 + @anthropic-ai/sdk、Node v22+

---

## 文件清单

### Python 脚本（code/）
- 新建 `code/convert_existing.py` — 转换概念/公司/人物页
- 新建 `code/fix_headings.py` — 第一轮标题修复
- 新建 `code/fix_headings2.py` — 第二轮标题修复
- 新建 `code/fix_paragraphs.py` — 长段落修复
- 新建 `code/ingest.py` — Claude API 批量摄取
- 新建 `code/update_index.py` — 生成 index.md

### Wiki 基础文件
- 新建 `wiki/SCHEMA.md`
- 新建 `wiki/README.md`
- 新建 `wiki/log.md`

### 前端数据脚本
- 新建 `code/web/scripts/build-data.py`

### 前端（code/web/src/）
- 新建 `code/web/package.json`
- 新建 `code/web/vite.config.js`
- 新建 `code/web/index.html`
- 新建 `code/web/src/main.js`
- 新建 `code/web/src/router.js`
- 新建 `code/web/src/style.css`
- 新建 `code/web/src/App.vue`
- 新建 `code/web/src/views/Home.vue`
- 新建 `code/web/src/views/PageView.vue`
- 新建 `code/web/src/views/CategoryView.vue`
- 新建 `code/web/src/views/GraphView.vue`
- 新建 `code/web/src/views/ChatView.vue`

### 后端
- 新建 `code/web/server.js`
- 新建 `code/web/.env`（gitignore）
- 新建 `code/web/.gitignore`

---

## Task 1: 创建目录结构 + 复制原始数据

**Files:** 创建 `raw/`, `wiki/`, `code/web/` 目录树

- [ ] **Step 1: 创建所有目录**

```bash
cd H:/EsmeProj/buffett
mkdir -p raw/letters/berkshire raw/letters/partnership raw/letters/special
mkdir -p raw/interviews raw/concepts raw/companies raw/people raw/data
mkdir -p wiki/concepts wiki/companies wiki/people wiki/interviews wiki/letters wiki/insights
mkdir -p code/web/scripts code/web/src/views code/web/public/data/pages code/web/public/data/raw
```

- [ ] **Step 2: 复制原始数据到 raw/**

```bash
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/letters/berkshire/." raw/letters/berkshire/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/letters/partnership/." raw/letters/partnership/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/letters/special/." raw/letters/special/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特访谈/." raw/interviews/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/concepts/." raw/concepts/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/companies/." raw/companies/
cp -r "H:/EsmeProj/buffett/巴菲特数据/巴菲特数据/巴菲特信汇总/people/." raw/people/
```

- [ ] **Step 3: 验证文件数量**

```bash
echo "berkshire:" && ls raw/letters/berkshire/ | wc -l
echo "partnership:" && ls raw/letters/partnership/ | wc -l
echo "special:" && ls raw/letters/special/ | wc -l
echo "interviews:" && ls raw/interviews/ | wc -l
echo "concepts:" && ls raw/concepts/ | wc -l
echo "companies:" && ls raw/companies/ | wc -l
echo "people:" && ls raw/people/ | wc -l
```

预期：60 / 35 / 3 / 27 / 49 / 61 / 7

---

## Task 2: Wiki 基础文件

**Files:**
- 新建 `wiki/SCHEMA.md`
- 新建 `wiki/README.md`
- 新建 `wiki/log.md`

- [ ] **Step 1: 创建 wiki/SCHEMA.md**

内容见设计文档 `docs/superpowers/specs/2026-04-29-esme-buffett-knowledge-base-design.md` 第二节 SCHEMA.md 核心规则。写入以下内容：

```
---
title: "Wiki Schema"
type: index
date: 2026-04-29
source: ""
tags: []
related: []
created: 2026-04-29
updated: 2026-04-29
---

# Wiki Schema

## YAML Frontmatter（必填）

所有页面必须以如下 frontmatter 开头：

title: "页面标题"
type: letter-summary | interview-summary | concept | company | person | insight | index
date: YYYY-MM-DD
source: "原始文件路径"
tags: []
related: []
created: YYYY-MM-DD
updated: YYYY-MM-DD

## 摘要页结构

# 标题
## 核心要点
## 详细摘要
## 提到的概念
## 提到的公司
## 提到的人物
## 原文金句

## 双向链接规则

使用 [[实体名]] 格式，按名称长度降序匹配，避免自链接，跳过标题行和代码块。
```

- [ ] **Step 2: 创建 wiki/README.md 和 wiki/log.md**

wiki/README.md：
```
---
title: "巴菲特投资思想知识库"
type: index
date: 2026-04-29
source: ""
tags: []
related: []
created: 2026-04-29
updated: 2026-04-29
---

# 巴菲特投资思想知识库

## 分类索引

- 核心概念 (49) → wiki/concepts/
- 投资公司 (61) → wiki/companies/
- 关键人物 (7) → wiki/people/
- 访谈与演讲 (27) → wiki/interviews/
- 股东信与合伙人信 (98) → wiki/letters/
```

wiki/log.md：
```
# 操作日志

```

---

## Task 3: convert_existing.py

**Files:**
- 新建 `code/convert_existing.py`

- [ ] **Step 1: 创建 code/convert_existing.py**

```python
#!/usr/bin/env python3
"""
批量转换 raw/concepts, raw/companies, raw/people 到 wiki 格式
用法: python convert_existing.py [--dry-run] [--category=concepts|companies|people]
"""
import re, sys
from pathlib import Path
from datetime import date

ROOT = Path(__file__).parent.parent
RAW_DIR = ROOT / "raw"
WIKI_DIR = ROOT / "wiki"
CATEGORY_TYPE = {"concepts": "concept", "companies": "company", "people": "person"}

def collect_entity_names():
    names = []
    for cat in ["concepts", "companies", "people"]:
        d = RAW_DIR / cat
        if d.exists():
            names += [f.stem for f in d.glob("*.md")]
    return sorted(names, key=len, reverse=True)

def strip_existing_header(text):
    result = []
    for line in text.split('\n'):
        s = line.strip()
        if s.startswith('> **Source**') or s.startswith('> **Type**') or s == '---':
            continue
        result.append(line)
    return '\n'.join(result)

def insert_wikilinks(text, entity_names, self_name=None):
    lines = text.split('\n')
    result = []
    in_code = False
    for line in lines:
        if line.startswith('```'):
            in_code = not in_code
        if in_code or line.startswith('#'):
            result.append(line)
            continue
        for name in entity_names:
            if name == self_name or f'[[{name}]]' in line:
                continue
            line = re.sub(r'(?<!\[)' + re.escape(name) + r'(?!\])', f'[[{name}]]', line, count=1)
        result.append(line)
    return '\n'.join(result)

def make_frontmatter(title, type_, source_rel):
    today = date.today().isoformat()
    return (f'---\ntitle: "{title}"\ntype: {type_}\ndate: {today}\n'
            f'source: "{source_rel}"\ntags: []\nrelated: []\n'
            f'created: {today}\nupdated: {today}\n---')

def convert_file(src, category, entity_names, dry_run):
    title = src.stem
    text = strip_existing_header(src.read_text(encoding='utf-8'))
    text = insert_wikilinks(text, entity_names, self_name=title)
    output = make_frontmatter(title, CATEGORY_TYPE[category], f"raw/{category}/{src.name}") + '\n\n' + text.strip() + '\n'
    out = WIKI_DIR / category / src.name
    if dry_run:
        print(f"[DRY RUN] {src.name} → {out.relative_to(ROOT)}")
        return
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(output, encoding='utf-8')
    print(f"Converted: {out.relative_to(ROOT)}")

def main():
    dry_run = '--dry-run' in sys.argv
    cat_filter = next((a.split('=')[1] for a in sys.argv if a.startswith('--category=')), None)
    entity_names = collect_entity_names()
    for cat in ([cat_filter] if cat_filter else ["concepts", "companies", "people"]):
        d = RAW_DIR / cat
        if d.exists():
            for f in sorted(d.glob("*.md")):
                convert_file(f, cat, entity_names, dry_run)

if __name__ == '__main__':
    main()
```

- [ ] **Step 2: dry-run 验证**

```bash
cd H:/EsmeProj/buffett
python code/convert_existing.py --dry-run
```

预期：打印 117 行 `[DRY RUN]`，无报错。

- [ ] **Step 3: 正式运行**

```bash
python code/convert_existing.py
```

- [ ] **Step 4: 验证输出数量**

```bash
ls wiki/concepts/ | wc -l && ls wiki/companies/ | wc -l && ls wiki/people/ | wc -l
```

预期：49 / 61 / 7

---

## Task 4: fix_headings.py + fix_headings2.py

**Files:**
- 新建 `code/fix_headings.py`
- 新建 `code/fix_headings2.py`

- [ ] **Step 1: 创建 code/fix_headings.py**

```python
#!/usr/bin/env python3
"""第一轮：检测独立短行（≤25字、前一行为空）自动加 ##"""
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
RAW_DIR = ROOT / "raw"
SUBDIRS = ['concepts','companies','people','letters/berkshire','letters/partnership','letters/special','interviews']

def fix_file(path, dry_run=False):
    lines = path.read_text(encoding='utf-8').split('\n')
    result, changed = [], False
    for i, line in enumerate(lines):
        prev = lines[i-1] if i > 0 else ''
        s = line.strip()
        if (s and not s.startswith(('#','-','*','>','|','[','`')) and
                len(s) <= 25 and prev.strip() == '' and not line.startswith('#')):
            result.append('## ' + s)
            changed = True
        else:
            result.append(line)
    if changed:
        if dry_run:
            print(f"[DRY RUN] {path}")
        else:
            path.write_text('\n'.join(result), encoding='utf-8')
            print(f"Fixed: {path.name}")

def main():
    dry_run = '--dry-run' in sys.argv
    for sub in SUBDIRS:
        d = RAW_DIR / sub
        if d.exists():
            for f in sorted(d.glob("*.md")):
                fix_file(f, dry_run)

if __name__ == '__main__':
    main()
```

- [ ] **Step 2: 创建 code/fix_headings2.py**

```python
#!/usr/bin/env python3
"""第二轮：基于已知标题列表精确匹配，加 ## 和前后空行"""
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
RAW_DIR = ROOT / "raw"
SUBDIRS = ['concepts','companies','people','letters/berkshire','letters/partnership','letters/special','interviews']

KNOWN = ['概念解析','定义与起源','核心要义','实践应用','公司简介','投资故事',
         '巴菲特评价精选','人物简介','核心要点','详细摘要','提到的概念',
         '提到的公司','提到的人物','原文金句','背景','总结','投资分析',
         '历史背景','主要业务','财务特征','竞争优势','投资价值']

def fix_file(path, dry_run=False):
    lines = path.read_text(encoding='utf-8').split('\n')
    result, changed = [], False
    for line in lines:
        s = line.strip()
        if s in KNOWN and not line.startswith('#'):
            if result and result[-1].strip() != '':
                result.append('')
            result.append('## ' + s)
            result.append('')
            changed = True
        else:
            result.append(line)
    if changed:
        if dry_run:
            print(f"[DRY RUN] {path}")
        else:
            path.write_text('\n'.join(result), encoding='utf-8')
            print(f"Fixed: {path.name}")

def main():
    dry_run = '--dry-run' in sys.argv
    for sub in SUBDIRS:
        d = RAW_DIR / sub
        if d.exists():
            for f in sorted(d.glob("*.md")):
                fix_file(f, dry_run)

if __name__ == '__main__':
    main()
```

- [ ] **Step 3: 运行两轮修复**

```bash
cd H:/EsmeProj/buffett
python code/fix_headings.py
python code/fix_headings2.py
```

---

## Task 5: fix_paragraphs.py

**Files:**
- 新建 `code/fix_paragraphs.py`

- [ ] **Step 1: 创建 code/fix_paragraphs.py**

```python
#!/usr/bin/env python3
"""修复超长行（>150字符），在中文句号后分段"""
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
RAW_DIR = ROOT / "raw"
SUBDIRS = ['concepts','companies','people','letters/berkshire','letters/partnership','letters/special','interviews']

def split_long_line(line):
    if len(line) <= 150 or line.startswith('#') or line.startswith('>'):
        return [line]
    parts, current = [], ''
    for ch in line:
        current += ch
        if ch == '。' and len(current) > 50:
            parts.append(current.strip())
            current = ''
    if current.strip():
        parts.append(current.strip())
    return parts if len(parts) > 1 else [line]

def fix_file(path, dry_run=False):
    lines = path.read_text(encoding='utf-8').split('\n')
    result, changed = [], False
    for line in lines:
        fixed = split_long_line(line)
        if len(fixed) > 1:
            result.extend(fixed)
            result.append('')
            changed = True
        else:
            result.append(line)
    if changed:
        if dry_run:
            print(f"[DRY RUN] {path}")
        else:
            path.write_text('\n'.join(result), encoding='utf-8')
            print(f"Fixed: {path.name}")

def main():
    dry_run = '--dry-run' in sys.argv
    for sub in SUBDIRS:
        d = RAW_DIR / sub
        if d.exists():
            for f in sorted(d.glob("*.md")):
                fix_file(f, dry_run)

if __name__ == '__main__':
    main()
```

- [ ] **Step 2: 运行**

```bash
cd H:/EsmeProj/buffett
python code/fix_paragraphs.py
```

---

## Task 6: ingest.py

**Files:**
- 新建 `code/ingest.py`

- [ ] **Step 1: 创建 code/ingest.py**

```python
#!/usr/bin/env python3
# code/ingest.py  用法: python ingest.py --all|--dry-run|--dir <sub>|--file <path>
import os, re, sys
from pathlib import Path
from datetime import date
import anthropic

ROOT = Path(__file__).parent.parent
RAW_DIR = ROOT / "raw"
WIKI_DIR = ROOT / "wiki"
LOG_FILE = WIKI_DIR / "log.md"

client = anthropic.Anthropic(
    api_key=os.environ.get("ANTHROPIC_API_KEY"),
    base_url=os.environ.get("ANTHROPIC_BASE_URL", "https://api.anthropic.com"),
)
MODEL = os.environ.get("ANTHROPIC_MODEL", "claude-sonnet-4-6")

def collect_entity_names():
    names = []
    for cat in ["concepts", "companies", "people"]:
        d = RAW_DIR / cat
        if d.exists():
            names += [f.stem for f in d.glob("*.md")]
    return sorted(names, key=len, reverse=True)

ENTITY_NAMES = collect_entity_names()

PROMPT = (
    "你是巴菲特投资思想研究专家。将以下原文压缩为结构化摘要（约原文20-30%长度）。
"
    "只输出Markdown，不要frontmatter，不要解释。格式：

"
    "## 核心要点
- （3-5条要点）

"
    "## 详细摘要
（主要内容精炼叙述）

"
    "## 提到的概念
- （投资概念列表，无则写无）

"
    "## 提到的公司
- （公司列表，无则写无）

"
    "## 提到的人物
- （人物列表，无则写无）

"
    "## 原文金句
> （3-5条原文引用）

"
    "对以下已知实体，在正文首次出现时用[[实体名]]标注：
{entities}

原文：
{content}"
)

def generate_summary(content):
    entities = "
".join(f"- {n}" for n in ENTITY_NAMES[:60])
    prompt = PROMPT.format(entities=entities, content=content[:8000])
    msg = client.messages.create(
        model=MODEL, max_tokens=2000,
        messages=[{"role": "user", "content": prompt}]
    )
    return msg.content[0].text

def make_frontmatter(title, wiki_type, source_rel, doc_date):
    today = date.today().isoformat()
    return (
        f'---
title: "{title}"
type: {wiki_type}
date: {doc_date}
'
        f'source: "{source_rel}"
tags: []
related: []
'
        f'created: {today}
updated: {today}
---'
    )

def infer_date(filename):
    import re as _re
    m = _re.search(r"(d{4})", filename)
    return f"{m.group(1)}-01-01" if m else date.today().isoformat()

def get_wiki_info(src_path):
    rel = str(src_path.relative_to(RAW_DIR))
    if "letters" in rel:
        return "letters", "letter-summary"
    return "interviews", "interview-summary"

def process_file(src_path, dry_run=False):
    wiki_subdir, wiki_type = get_wiki_info(src_path)
    out_path = WIKI_DIR / wiki_subdir / src_path.name
    if out_path.exists():
        print(f"Skip (exists): {src_path.name}")
        return
    if dry_run:
        print(f"[DRY RUN] {src_path.name} -> {out_path.relative_to(ROOT)}")
        return
    print(f"Ingesting: {src_path.name}...")
    content = src_path.read_text(encoding="utf-8")
    summary = generate_summary(content)
    title = src_path.stem
    fm = make_frontmatter(title, wiki_type,
                          f"raw/{src_path.relative_to(RAW_DIR).as_posix()}",
                          infer_date(src_path.name))
    output = fm + "

# " + title + "

" + summary.strip() + "
"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(output, encoding="utf-8")
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(f"- {date.today().isoformat()} ingested: {out_path.relative_to(WIKI_DIR)}
")
    print(f"  Done: {out_path.relative_to(ROOT)}")

def main():
    dry_run = "--dry-run" in sys.argv
    if "--file" in sys.argv:
        process_file(Path(sys.argv[sys.argv.index("--file") + 1]), dry_run)
    elif "--dir" in sys.argv:
        d = RAW_DIR / sys.argv[sys.argv.index("--dir") + 1]
        for f in sorted(d.glob("*.md")):
            process_file(f, dry_run)
    elif "--all" in sys.argv:
        for sub in ["letters/berkshire","letters/partnership","letters/special","interviews"]:
            d = RAW_DIR / sub
            if d.exists():
                for f in sorted(d.glob("*.md")):
                    process_file(f, dry_run)
    else:
        print("Usage: python ingest.py --all | --dry-run | --dir <sub> | --file <path>")

if __name__ == "__main__":
    main()
```

- [ ] **Step 2: dry-run 验证**

```bash
cd H:/EsmeProj/buffett
export ANTHROPIC_API_KEY=your-key
export ANTHROPIC_BASE_URL=https://api.aicodewith.com
python code/ingest.py --dry-run --all
```

预期：打印约 125 行 `[DRY RUN]`，无报错。

- [ ] **Step 3: 先摄取访谈验证质量**

```bash
python code/ingest.py --dir interviews
```

检查 wiki/interviews/ 中生成的文件，确认摘要结构和双向链接格式正确。

- [ ] **Step 4: 摄取所有信件**

```bash
python code/ingest.py --dir letters/berkshire
python code/ingest.py --dir letters/partnership
python code/ingest.py --dir letters/special
```

- [ ] **Step 5: 验证数量**

```bash
ls wiki/interviews/ | wc -l && ls wiki/letters/ | wc -l
```

预期：约 27 / 98

---

## Task 7: update_index.py

**Files:**
- 新建 `code/update_index.py`

- [ ] **Step 1: 创建 code/update_index.py**

```python
#!/usr/bin/env python3
# code/update_index.py
from pathlib import Path
from datetime import date

ROOT = Path(__file__).parent.parent
WIKI_DIR = ROOT / "wiki"

CATEGORIES = [
    ("concepts",   "💡 核心概念"),
    ("companies",  "🏢 投资公司"),
    ("people",     "👤 关键人物"),
    ("interviews", "🎤 访谈与演讲"),
    ("letters",    "✉️ 股东信"),
]

def parse_frontmatter(text):
    if not text.startswith("---"):
        return {}
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}
    fm = {}
    for line in parts[1].strip().split("
"):
        if ":" in line:
            k, _, v = line.partition(":")
            fm[k.strip()] = v.strip().strip('"')
    return fm

def main():
    today = date.today().isoformat()
    lines = [
        f'---
title: "知识库索引"
type: index
date: {today}
'
        f'source: ""
tags: []
related: []
created: {today}
updated: {today}
---

',
        f"# 知识库索引

> 自动生成于 {today}
",
    ]
    total = 0
    for subdir, label in CATEGORIES:
        d = WIKI_DIR / subdir
        if not d.exists():
            continue
        files = sorted(d.glob("*.md"))
        lines.append(f"
## {label}（{len(files)}）

| 标题 | 日期 |
|------|------|
")
        for f in files:
            fm = parse_frontmatter(f.read_text(encoding="utf-8"))
            title = fm.get("title", f.stem)
            dt = fm.get("date", "")
            lines.append(f"| [[{subdir}/{f.stem}|{title}]] | {dt} |
")
        total += len(files)
    lines.append(f"
---

总计：{total} 个页面
")
    (WIKI_DIR / "index.md").write_text("".join(lines), encoding="utf-8")
    print(f"Generated index.md: {total} pages")

if __name__ == "__main__":
    main()
```

- [ ] **Step 2: 运行并验证**

```bash
cd H:/EsmeProj/buffett
python code/update_index.py
```

预期：`Generated index.md: 241 pages`（或实际数量）

---

## Task 8: build-data.py

**Files:**
- 新建 `code/web/scripts/build-data.py`

- [ ] **Step 1: 创建 code/web/scripts/build-data.py**

```python
#!/usr/bin/env python3
# code/web/scripts/build-data.py
import json, re, shutil
from pathlib import Path

SCRIPT_DIR = Path(__file__).parent
WEB_DIR = SCRIPT_DIR.parent
ROOT = WEB_DIR.parent.parent
WIKI_DIR = ROOT / "wiki"
RAW_DIR = ROOT / "raw"
PUBLIC_DATA = WEB_DIR / "public" / "data"

def parse_frontmatter(text):
    if not text.startswith("---"):
        return {}, text
    parts = text.split("---", 2)
    if len(parts) < 3:
        return {}, text
    fm = {}
    for line in parts[1].strip().split("
"):
        if ":" in line:
            k, _, v = line.partition(":")
            fm[k.strip()] = v.strip().strip('"')
    return fm, parts[2].strip()

def extract_links(text):
    import re as _re
    return list(set(_re.findall(r"[[([^]|]+?)(?:|[^]]+)?]]", text)))

TYPE_TO_CAT = {
    "concept": "concepts", "company": "companies", "person": "people",
    "interview-summary": "interviews", "letter-summary": "letters",
    "insight": "insights", "index": "index",
}

def get_summary(body, n=200):
    for line in body.split("
"):
        s = line.strip()
        if s and not s.startswith(("#", "-", ">", "|", "`")):
            return s[:n]
    return ""

def main():
    PUBLIC_DATA.mkdir(parents=True, exist_ok=True)
    pages_dir = PUBLIC_DATA / "pages"
    pages_dir.mkdir(exist_ok=True)

    wiki_index, graph_nodes, graph_edges, search_index = [], [], [], []
    node_set, edge_set = set(), set()

    for md_file in WIKI_DIR.rglob("*.md"):
        if md_file.name in ("SCHEMA.md", "README.md", "index.md", "log.md"):
            continue
        text = md_file.read_text(encoding="utf-8")
        fm, body = parse_frontmatter(text)
        if not fm:
            continue
        rel = md_file.relative_to(WIKI_DIR)
        slug = md_file.stem
        category = TYPE_TO_CAT.get(fm.get("type", ""), "other")
        links = extract_links(body)
        title = fm.get("title", slug)

        wiki_index.append({
            "title": title, "type": fm.get("type", ""), "date": fm.get("date", ""),
            "path": rel.as_posix(), "category": category,
            "summary": get_summary(body), "links": links, "tags": [],
            "slug": slug, "source": fm.get("source", ""),
        })
        search_index.append({
            "title": title, "path": rel.as_posix(),
            "category": category, "body": body[:500]
        })

        out_page = pages_dir / rel
        out_page.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(md_file, out_page)

        if slug not in node_set:
            node_set.add(slug)
            graph_nodes.append({"id": slug, "title": title,
                                 "type": fm.get("type", ""), "category": category,
                                 "path": rel.as_posix()})
        for link in links:
            link_slug = link.split("/")[-1]
            key = f"{slug}->{link_slug}"
            if key not in edge_set:
                edge_set.add(key)
                graph_edges.append({"source": slug, "target": link_slug})

    (PUBLIC_DATA / "wiki-index.json").write_text(
        json.dumps(wiki_index, ensure_ascii=False, indent=2), encoding="utf-8")
    (PUBLIC_DATA / "graph.json").write_text(
        json.dumps({"nodes": graph_nodes, "edges": graph_edges}, ensure_ascii=False, indent=2), encoding="utf-8")
    (PUBLIC_DATA / "search-index.json").write_text(
        json.dumps(search_index, ensure_ascii=False, indent=2), encoding="utf-8")

    raw_out = PUBLIC_DATA / "raw"
    for sub in ["letters", "interviews"]:
        src = RAW_DIR / sub
        dst = raw_out / sub
        if src.exists():
            if dst.exists():
                shutil.rmtree(dst)
            shutil.copytree(src, dst)

    print(f"Done: {len(wiki_index)} pages, {len(graph_nodes)} nodes, {len(graph_edges)} edges")

if __name__ == "__main__":
    main()
```

- [ ] **Step 2: 运行并验证**

```bash
cd H:/EsmeProj/buffett/code/web
python scripts/build-data.py
```

预期：`Done: 241 pages, ~241 nodes, ~4000+ edges`

---

## Task 9: 前端项目初始化

**Files:**
- 新建 `code/web/package.json`
- 新建 `code/web/vite.config.js`
- 新建 `code/web/index.html`
- 新建 `code/web/.gitignore`
- 新建 `code/web/.env`

- [ ] **Step 1: 创建 code/web/package.json**

内容（保存为 code/web/package.json）：
type=module, dependencies: vue^3.5, vue-router^4.5, d3^7.9, markdown-it^14.1, express^4.21, cors^2.8, @anthropic-ai/sdk^0.39
devDependencies: @vitejs/plugin-vue^5.2, vite^6.0
scripts: dev=vite, build=vite build

- [ ] **Step 2: 创建 code/web/vite.config.js**

```js
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
export default defineConfig({
  plugins: [vue()],
  server: { proxy: { '/api': 'http://localhost:3001' } }
})
```

- [ ] **Step 3: 创建 code/web/index.html**

```html
<!DOCTYPE html>
<html lang="zh-CN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Esme-巴菲特知识库</title>
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎩</text></svg>" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Step 4: 创建 code/web/.gitignore**

内容：.env / node_modules/ / dist/ / public/data/

- [ ] **Step 5: 创建 code/web/.env**

内容：
ANTHROPIC_API_KEY=（填入实际key）
ANTHROPIC_BASE_URL=https://api.aicodewith.com
ANTHROPIC_MODEL=claude-sonnet-4-6
ACCESS_PASSWORD=Belkin

- [ ] **Step 6: 安装依赖**

```bash
cd H:/EsmeProj/buffett/code/web
npm install
```

---

## Task 10: 设计系统（style.css + main.js + router.js + App.vue）

**Files:**
- 新建 `code/web/src/style.css`
- 新建 `code/web/src/main.js`
- 新建 `code/web/src/router.js`
- 新建 `code/web/src/App.vue`

- [ ] **Step 1: 创建 code/web/src/style.css**

CSS 变量和全局样式，包含：
- :root 变量（--sidebar-bg:#191D2B, --accent:#3B7DD8, --gold:#C5961B, --color-concept/company/person/interview/letter 五种语义色）
- body: background:#E8E6E1, font-family: -apple-system + PingFang SC
- .card: white bg + border-radius:12px + shadow
- .badge-concept/company/person/interview/letter: 各自颜色
- .hero: linear-gradient(135deg, #191D2B, #1E2438, #252D45), white text
- * transition: all 0.2s ease

完整 CSS 内容（约 80 行）：

```css
:root {
  --sidebar-bg:#191D2B; --sidebar-border:#272C3E; --sidebar-text:#D1D5E4;
  --sidebar-text-secondary:#6C7293; --sidebar-hover:#21263A;
  --sidebar-active-bg:rgba(86,141,229,0.14); --sidebar-active:#568DE5;
  --sidebar-width:250px;
  --bg-primary:#FAFAFA; --bg-secondary:#F2F2F4; --bg-tertiary:#FFFFFF;
  --text-primary:#1A1A1A; --text-secondary:#6B6B6B; --text-tertiary:#9B9B9B;
  --accent:#3B7DD8; --accent-hover:#2B62AD; --accent-light:rgba(59,125,216,0.07);
  --gold:#C5961B; --gold-light:rgba(197,150,27,0.08);
  --color-concept:#3B7DD8; --color-company:#47956A; --color-person:#C5961B;
  --color-interview:#7E5FAD; --color-letter:#C2604A;
  --border:#DCDCDC; --border-light:#EAEAEA;
  --shadow-sm:0 1px 3px rgba(0,0,0,0.08); --shadow-md:0 4px 12px rgba(0,0,0,0.10);
  --shadow-lg:0 8px 24px rgba(0,0,0,0.12);
  --radius-sm:8px; --radius-md:12px; --radius-lg:16px; --radius-pill:20px;
}
*{box-sizing:border-box;margin:0;padding:0;}
body{background:#E8E6E1;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Hiragino Sans GB",sans-serif;color:var(--text-primary);font-size:15px;line-height:1.6;}
h1,h2,h3,h4{font-weight:700;letter-spacing:-0.02em;}
a{color:var(--accent);text-decoration:none;}
a:hover{text-decoration:underline;}
*{transition:all 0.2s ease;}
.card{background:var(--bg-tertiary);border-radius:var(--radius-md);box-shadow:var(--shadow-sm);border:1px solid var(--border-light);}
.badge{display:inline-flex;align-items:center;justify-content:center;padding:2px 10px;border-radius:var(--radius-pill);font-size:12px;font-weight:600;}
.badge-concept{background:rgba(59,125,216,0.12);color:var(--color-concept);}
.badge-company{background:rgba(71,149,106,0.12);color:var(--color-company);}
.badge-person{background:rgba(197,150,27,0.12);color:var(--color-person);}
.badge-interview{background:rgba(126,95,173,0.12);color:var(--color-interview);}
.badge-letter{background:rgba(194,96,74,0.12);color:var(--color-letter);}
.hero{background:linear-gradient(135deg,#191D2B 0%,#1E2438 50%,#252D45 100%);color:white;padding:32px;border-radius:var(--radius-lg);margin-bottom:24px;}
```

- [ ] **Step 2: 创建 code/web/src/main.js**

```js
import { createApp } from 'vue'
import App from './App.vue'
import router from './router.js'
import './style.css'
createApp(App).use(router).mount('#app')
```

- [ ] **Step 3: 创建 code/web/src/router.js**

```js
import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'
import PageView from './views/PageView.vue'
import CategoryView from './views/CategoryView.vue'
import GraphView from './views/GraphView.vue'
import ChatView from './views/ChatView.vue'

export default createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: Home },
    { path: '/page/:category/:slug', component: PageView },
    { path: '/category/:type', component: CategoryView },
    { path: '/graph', component: GraphView },
    { path: '/chat', component: ChatView },
  ]
})
```

- [ ] **Step 4: 创建 code/web/src/App.vue**

侧边栏布局（250px fixed）+ 主内容区。侧边栏包含：logo、导航链接（首页/概念/公司/人物/访谈/信件/图谱）、底部 AI 巴菲特金色按钮。

```vue
<template>
  <div class="layout">
    <nav class="sidebar">
      <div class="sidebar-logo">🎩 Esme-巴菲特知识库</div>
      <div class="sidebar-nav">
        <router-link to="/" class="nav-item">🏠 知识库首页</router-link>
        <div class="nav-label">索引</div>
        <router-link to="/category/concepts" class="nav-item">💡 核心概念 <span class="nav-count">49</span></router-link>
        <router-link to="/category/companies" class="nav-item">🏢 投资公司 <span class="nav-count">61</span></router-link>
        <router-link to="/category/people" class="nav-item">👤 关键人物 <span class="nav-count">7</span></router-link>
        <div class="nav-label">来源</div>
        <router-link to="/category/interviews" class="nav-item">🎤 访谈与演讲 <span class="nav-count">26</span></router-link>
        <router-link to="/category/letters" class="nav-item">✉️ 股东信 <span class="nav-count">98</span></router-link>
        <div class="nav-label">工具</div>
        <router-link to="/graph" class="nav-item">🕸️ 知识图谱</router-link>
      </div>
      <router-link to="/chat" class="sidebar-chat-btn">
        🧑‍💼 AI 巴菲特 <span class="new-badge">NEW</span>
      </router-link>
    </nav>
    <main class="main-content"><router-view /></main>
  </div>
</template>

<style scoped>
.layout{display:flex;min-height:100vh;}
.sidebar{width:var(--sidebar-width);background:var(--sidebar-bg);position:fixed;top:0;left:0;height:100vh;display:flex;flex-direction:column;border-right:1px solid var(--sidebar-border);overflow-y:auto;scrollbar-width:thin;scrollbar-color:#3a3f55 transparent;}
.sidebar-logo{padding:20px 16px 16px;color:white;font-size:16px;font-weight:700;border-bottom:1px solid var(--sidebar-border);}
.sidebar-nav{flex:1;padding:12px 8px;}
.nav-item{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:var(--radius-sm);color:var(--sidebar-text);font-size:14px;text-decoration:none;margin-bottom:2px;}
.nav-item:hover{background:var(--sidebar-hover);text-decoration:none;}
.nav-item.router-link-active{background:var(--sidebar-active-bg);color:var(--sidebar-active);}
.nav-label{font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:var(--sidebar-text-secondary);padding:12px 10px 4px;}
.nav-count{background:rgba(255,255,255,0.1);color:var(--sidebar-text-secondary);border-radius:10px;padding:1px 7px;font-size:12px;}
.sidebar-chat-btn{margin:8px;padding:12px 16px;border-radius:var(--radius-md);background:linear-gradient(135deg,#B8922A,#C5961B);color:#1a1a1a;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:space-between;text-decoration:none;}
.sidebar-chat-btn:hover{opacity:0.9;text-decoration:none;}
.new-badge{background:var(--accent);color:white;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:700;}
.main-content{margin-left:var(--sidebar-width);flex:1;padding:24px;min-height:100vh;}
</style>
```

- [ ] **Step 5: 启动开发服务器验证**

```bash
cd H:/EsmeProj/buffett/code/web
npx vite --host
```

打开 http://localhost:5173，确认侧边栏显示正常，路由跳转无报错。

---

## Task 11: Home.vue

**Files:**
- 新建 `code/web/src/views/Home.vue`

Home.vue 是最复杂的视图，包含 8 个区块。完整实现如下：

- [ ] **Step 1: 创建 code/web/src/views/Home.vue**

```vue
<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import * as d3 from 'd3'

const router = useRouter()
const wikiIndex = ref([])
const graphData = ref({ nodes: [], edges: [] })
const searchQuery = ref('')
const searchResults = ref([])

onMounted(async () => {
  const [idx, graph] = await Promise.all([
    fetch('/data/wiki-index.json').then(r => r.json()),
    fetch('/data/graph.json').then(r => r.json()),
  ])
  wikiIndex.value = idx
  graphData.value = graph
  drawMiniGraph()
})

// 搜索
function doSearch() {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) { searchResults.value = []; return }
  searchResults.value = wikiIndex.value
    .filter(p => p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q))
    .slice(0, 10)
}

function goPage(item) {
  router.push(`/page/${item.category}/${item.slug}`)
}

// 统计
const stats = computed(() => ({
  letters: wikiIndex.value.filter(p => p.category === 'letters').length,
  concepts: wikiIndex.value.filter(p => p.category === 'concepts').length,
  companies: wikiIndex.value.filter(p => p.category === 'companies').length,
  interviews: wikiIndex.value.filter(p => p.category === 'interviews').length,
}))

// TOP 15 概念（按被引用次数）
const topConcepts = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'concepts') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1]).slice(0, 15)
    .map(([id, count]) => {
      const node = graphData.value.nodes.find(n => n.id === id)
      return { id, title: node ? node.title : id, count }
    })
})

// TOP 15 公司
const topCompanies = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'companies') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1]).slice(0, 15)
    .map(([id, count]) => {
      const node = graphData.value.nodes.find(n => n.id === id)
      return { id, title: node ? node.title : id, count }
    })
})

// 关键人物
const people = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'people') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return wikiIndex.value
    .filter(p => p.category === 'people')
    .map(p => ({ ...p, count: counts[p.slug] || 0 }))
})

// 时间线
const timelineItems = computed(() => {
  return wikiIndex.value
    .filter(p => p.date && ['letters','interviews'].includes(p.category))
    .map(p => ({ ...p, year: parseInt(p.date.slice(0,4)) }))
    .filter(p => p.year >= 1956 && p.year <= 2025)
})

const COLORS = { letters: '#C2604A', interviews: '#7E5FAD', concepts: '#3B7DD8', companies: '#47956A' }

function getLetterSubtype(item) {
  if (item.source && item.source.includes('partnership')) return '#3B7DD8'
  if (item.source && item.source.includes('special')) return '#C5961B'
  return '#47956A'
}

// 迷你图谱
function drawMiniGraph() {
  const el = document.getElementById('mini-graph')
  if (!el || !graphData.value.nodes.length) return
  const W = 240, H = 150
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H)
  const sample = graphData.value.nodes.slice(0, 40)
  const sampleIds = new Set(sample.map(n => n.id))
  const links = graphData.value.edges
    .filter(e => sampleIds.has(e.source) && sampleIds.has(e.target))
    .slice(0, 60)
  const colorMap = { concepts:'#3B7DD8', companies:'#47956A', people:'#C5961B', interviews:'#7E5FAD', letters:'#C2604A' }
  const sim = d3.forceSimulation(sample)
    .force('link', d3.forceLink(links).id(d => d.id).distance(20))
    .force('charge', d3.forceManyBody().strength(-30))
    .force('center', d3.forceCenter(W/2, H/2))
  const link = svg.append('g').selectAll('line').data(links).join('line')
    .attr('stroke', 'rgba(255,255,255,0.3)').attr('stroke-width', 0.5)
  const node = svg.append('g').selectAll('circle').data(sample).join('circle')
    .attr('r', 4).attr('fill', d => colorMap[d.category] || '#888')
    .attr('stroke', 'white').attr('stroke-width', 1)
  sim.on('tick', () => {
    link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y)
        .attr('x2',d=>d.target.x).attr('y2',d=>d.target.y)
    node.attr('cx',d=>d.x).attr('cy',d=>d.y)
  })
  setTimeout(() => sim.stop(), 4000)
}

function personInitial(name) { return name ? name[0] : '?' }
const personColors = ['#3B7DD8','#47956A','#C5961B','#7E5FAD','#C2604A','#2B8A8A','#8A2B6B']
</script>

<template>
  <div>
    <!-- Hero -->
    <div class="hero" style="display:flex;align-items:center;justify-content:space-between;gap:24px;">
      <div>
        <h1 style="font-size:24px;color:white;margin-bottom:8px;">巴菲特投资思想知识库</h1>
        <p style="font-size:13px;color:rgba(255,255,255,0.6);margin-bottom:20px;">基于 LLM Wiki 模式的预编译知识图谱</p>
        <div style="display:flex;gap:12px;">
          <router-link to="/chat" style="background:#C5961B;color:#1a1a1a;padding:10px 20px;border-radius:22px;font-weight:700;font-size:14px;text-decoration:none;">🧑‍💼 问 AI 巴菲特</router-link>
          <router-link to="/graph" style="background:rgba(255,255,255,0.12);color:white;border:1px solid rgba(255,255,255,0.3);padding:10px 20px;border-radius:22px;font-size:14px;text-decoration:none;">🕸️ 探索知识图谱</router-link>
        </div>
      </div>
      <div id="mini-graph" style="width:240px;height:150px;flex-shrink:0;"></div>
    </div>

    <!-- 统计卡片 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;">
      <div v-for="(s,i) in [
        {label:'股东信',val:stats.letters,color:'#C2604A',emoji:'✉️'},
        {label:'核心概念',val:stats.concepts,color:'#3B7DD8',emoji:'💡'},
        {label:'投资公司',val:stats.companies,color:'#47956A',emoji:'🏢'},
        {label:'访谈演讲',val:stats.interviews,color:'#7E5FAD',emoji:'🎤'},
      ]" :key="i" class="card" style="padding:20px;cursor:pointer;position:relative;overflow:hidden;"
        @click="router.push('/category/'+['letters','concepts','companies','interviews'][i])">
        <div :style="{position:'absolute',top:0,left:0,right:0,height:'3px',background:s.color}"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:24px;">{{s.emoji}}</span>
          <span style="font-size:28px;font-weight:700;">{{s.val}}</span>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">{{s.label}}</div>
      </div>
    </div>

    <!-- 搜索 -->
    <div class="card" style="padding:16px;margin-bottom:24px;position:relative;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:18px;">🔍</span>
        <input v-model="searchQuery" @input="doSearch" placeholder="搜索知识库..."
          style="flex:1;border:none;outline:none;font-size:15px;background:transparent;" />
      </div>
      <div v-if="searchResults.length" style="margin-top:12px;border-top:1px solid var(--border-light);padding-top:12px;">
        <div v-for="r in searchResults" :key="r.slug"
          style="padding:8px;border-radius:8px;cursor:pointer;display:flex;align-items:center;gap:10px;"
          @click="goPage(r)">
          <span :class="'badge badge-'+r.category">{{r.category}}</span>
          <span style="font-size:14px;">{{r.title}}</span>
          <span style="font-size:12px;color:var(--text-tertiary);margin-left:auto;">{{r.date}}</span>
        </div>
      </div>
    </div>

    <!-- TOP 15 概念 -->
    <div style="background:#F7F3EC;border-radius:16px;padding:28px;margin-bottom:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
        <h2 style="font-size:22px;color:#8B6914;">核心投资概念</h2>
        <span style="font-size:13px;color:var(--text-tertiary);">TOP 15</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <div v-for="c in topConcepts" :key="c.id"
          style="background:white;border:1px solid #E0DCD5;border-radius:22px;padding:6px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;"
          @click="router.push('/page/concepts/'+c.id)">
          <span style="font-size:14px;font-weight:500;">{{c.title}}</span>
          <span style="background:#B8922A;color:white;border-radius:11px;height:22px;padding:0 8px;font-size:12px;display:flex;align-items:center;">{{c.count}}</span>
        </div>
      </div>
    </div>

    <!-- TOP 15 公司 -->
    <div style="background:#F0F4EF;border-radius:16px;padding:28px;margin-bottom:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
        <h2 style="font-size:22px;color:#3D7A52;">重要投资公司</h2>
        <span style="font-size:13px;color:var(--text-tertiary);">TOP 15</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <div v-for="c in topCompanies" :key="c.id"
          style="background:white;border:1px solid #E0DCD5;border-radius:22px;padding:6px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;"
          @click="router.push('/page/companies/'+c.id)">
          <span style="font-size:14px;font-weight:500;">{{c.title}}</span>
          <span style="background:#47956A;color:white;border-radius:11px;height:22px;padding:0 8px;font-size:12px;display:flex;align-items:center;">{{c.count}}</span>
        </div>
      </div>
    </div>

    <!-- 关键人物 + 时间线 -->
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:24px;margin-bottom:24px;">
      <div class="card" style="padding:24px;">
        <h3 style="margin-bottom:16px;">👤 关键人物</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:12px;">
          <div v-for="(p,i) in people" :key="p.slug"
            style="text-align:center;padding:12px 8px;border-radius:8px;cursor:pointer;"
            @click="router.push('/page/people/'+p.slug)">
            <div :style="{width:'48px',height:'48px',borderRadius:'50%',background:personColors[i%7],color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:'700',margin:'0 auto 8px'}">
              {{personInitial(p.title)}}
            </div>
            <div style="font-size:13px;font-weight:700;">{{p.title}}</div>
            <div style="font-size:11px;color:var(--text-tertiary);">{{p.count}} 引用</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:24px;">
        <h3 style="margin-bottom:16px;">📅 时间线（1956-2025）</h3>
        <div style="position:relative;height:80px;margin-bottom:12px;">
          <div style="position:absolute;top:50%;left:0;right:0;height:2px;background:var(--border);"></div>
          <div v-for="item in timelineItems" :key="item.slug"
            :style="{
              position:'absolute',
              left: ((item.year-1956)/(2025-1956)*100)+'%',
              top:'50%',transform:'translate(-50%,-50%)',
              width:'8px',height:'8px',borderRadius:'50%',
              background: item.category==='letters' ? getLetterSubtype(item) : COLORS[item.category],
              cursor:'pointer',zIndex:1
            }"
            :title="item.title+' ('+item.year+')'"
            @click="router.push('/page/'+item.category+'/'+item.slug)">
          </div>
        </div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;">
          <span v-for="(color,label) in {'合伙人信':'#3B7DD8','伯克希尔信':'#47956A','访谈':'#7E5FAD','特别信':'#C5961B'}" :key="label"
            style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary);">
            <span :style="{width:'8px',height:'8px',borderRadius:'50%',background:color,display:'inline-block'}"></span>
            {{label}}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: 验证首页**

启动 `npx vite --host`，打开 http://localhost:5173，确认：
- Hero 区显示标题和两个按钮
- 统计卡片显示正确数量
- 搜索框可输入并返回结果
- TOP 15 概念/公司区块显示 chip
- 时间线圆点分布正常

---

## Task 12: PageView.vue

**Files:**
- 新建 `code/web/src/views/PageView.vue`

- [ ] **Step 1: 创建 code/web/src/views/PageView.vue**

```vue
<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MarkdownIt from 'markdown-it'

const route = useRoute()
const router = useRouter()
const md = new MarkdownIt()
const page = ref(null)
const rawContent = ref('')
const showRaw = ref(false)

const CATEGORY_LABELS = {
  concepts:'核心概念', companies:'投资公司', people:'关键人物',
  interviews:'访谈与演讲', letters:'股东信'
}

async function loadPage() {
  const { category, slug } = route.params
  const res = await fetch(`/data/pages/${category}/${slug}.md`)
  if (!res.ok) { page.value = null; return }
  const text = await res.text()
  const fm = parseFrontmatter(text)
  const body = text.split('---').slice(2).join('---').trim()
  // 处理 [[双向链接]]
  const rendered = md.render(body).replace(
    /[[([^]|]+?)(?:|([^]]+))?]]/g,
    (_, target, label) => {
      const parts = target.split('/')
      const cat = parts.length > 1 ? parts[0] : category
      const sl = parts[parts.length - 1]
      return `<a href="/page/${cat}/${sl}">${label || sl}</a>`
    }
  )
  page.value = { ...fm, body: rendered, category, slug }

  // 加载原文
  if (fm.source && (category === 'letters' || category === 'interviews')) {
    const rawPath = '/data/raw/' + fm.source.replace('raw/', '')
    const rawRes = await fetch(rawPath)
    if (rawRes.ok) {
      const rawText = await rawRes.text()
      rawContent.value = rawText
        .split('
')
        .filter(l => !l.trim().startsWith('> **Source**') && !l.trim().startsWith('> **Type**'))
        .join('
')
    }
  }
}

function parseFrontmatter(text) {
  if (!text.startsWith('---')) return {}
  const parts = text.split('---')
  if (parts.length < 3) return {}
  const fm = {}
  parts[1].trim().split('
').forEach(line => {
    const [k, ...v] = line.split(':')
    if (k) fm[k.trim()] = v.join(':').trim().replace(/^"|"$/g, '')
  })
  return fm
}

watch(() => route.params, loadPage, { immediate: true })
</script>

<template>
  <div v-if="page">
    <!-- 面包屑 -->
    <div style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">
      <router-link to="/">首页</router-link> /
      <router-link :to="'/category/'+page.category">{{CATEGORY_LABELS[page.category]}}</router-link> /
      <span>{{page.title}}</span>
    </div>

    <!-- 页面头部 -->
    <div class="hero" style="margin-bottom:24px;">
      <span :class="'badge badge-'+page.category" style="margin-bottom:12px;display:inline-block;">
        {{CATEGORY_LABELS[page.category]}}
      </span>
      <h1 style="font-size:28px;color:white;margin-bottom:8px;">{{page.title}}</h1>
      <span style="font-size:13px;color:rgba(255,255,255,0.5);">{{page.date}}</span>
    </div>

    <!-- 正文 -->
    <div class="card" style="padding:32px;margin-bottom:24px;">
      <div class="wiki-body" v-html="page.body"></div>
    </div>

    <!-- 原文折叠 -->
    <div v-if="rawContent" class="card" style="padding:0;overflow:hidden;">
      <div style="padding:16px 24px;cursor:pointer;display:flex;align-items:center;gap:8px;font-weight:600;"
        @click="showRaw=!showRaw">
        <span>{{showRaw ? '▼' : '▶'}}</span>
        <span>📄 原文全文 — {{showRaw ? '收起' : '展开阅读完整原文'}}</span>
      </div>
      <div v-if="showRaw" style="max-height:80vh;overflow-y:auto;padding:0 24px 24px;border-top:1px solid var(--border-light);">
        <pre style="white-space:pre-wrap;font-size:14px;line-height:1.8;color:var(--text-secondary);">{{rawContent}}</pre>
      </div>
    </div>
  </div>
  <div v-else class="card" style="padding:48px;text-align:center;color:var(--text-secondary);">
    页面不存在或加载失败
  </div>
</template>

<style>
.wiki-body h2 { font-size:18px; margin:24px 0 12px; padding-bottom:8px; border-bottom:1px solid var(--border-light); }
.wiki-body h3 { font-size:16px; margin:20px 0 8px; }
.wiki-body p { margin-bottom:12px; line-height:1.8; }
.wiki-body ul, .wiki-body ol { margin:8px 0 12px 20px; }
.wiki-body li { margin-bottom:4px; line-height:1.7; }
.wiki-body blockquote { border-left:3px solid var(--gold); padding:8px 16px; margin:12px 0; color:var(--text-secondary); background:var(--gold-light); border-radius:0 8px 8px 0; }
.wiki-body a { color:var(--accent); }
</style>
```

- [ ] **Step 2: 验证详情页**

访问 http://localhost:5173/page/concepts/内在价值（或任意已生成的 wiki 页面），确认：
- 面包屑正确
- 正文 Markdown 渲染正常
- [[双向链接]] 可点击跳转
- 信件/访谈页面显示原文折叠区块

---

## Task 13: CategoryView.vue

**Files:**
- 新建 `code/web/src/views/CategoryView.vue`

- [ ] **Step 1: 创建 code/web/src/views/CategoryView.vue**

```vue
<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const allPages = ref([])
const searchQuery = ref('')

const LABELS = {
  concepts:'💡 核心概念', companies:'🏢 投资公司', people:'👤 关键人物',
  interviews:'🎤 访谈与演讲', letters:'✉️ 股东信'
}

async function loadCategory() {
  const res = await fetch('/data/wiki-index.json')
  const data = await res.json()
  allPages.value = data.filter(p => p.category === route.params.type)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  searchQuery.value = ''
}

const filtered = computed(() => {
  const q = searchQuery.value.toLowerCase()
  if (!q) return allPages.value
  return allPages.value.filter(p =>
    p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)
  )
})

watch(() => route.params.type, loadCategory, { immediate: true })
</script>

<template>
  <div>
    <div class="hero">
      <h1 style="font-size:28px;color:white;">{{LABELS[route.params.type] || route.params.type}}</h1>
      <p style="color:rgba(255,255,255,0.6);margin-top:8px;">共 {{allPages.length}} 个页面</p>
    </div>

    <div class="card" style="padding:16px;margin-bottom:16px;display:flex;align-items:center;gap:10px;">
      <span>🔍</span>
      <input v-model="searchQuery" placeholder="搜索..."
        style="flex:1;border:none;outline:none;font-size:15px;background:transparent;" />
    </div>

    <div class="card" style="overflow:hidden;">
      <div v-for="item in filtered" :key="item.slug"
        style="padding:14px 20px;border-bottom:1px solid var(--border-light);cursor:pointer;display:flex;align-items:center;justify-content:space-between;"
        @click="router.push('/page/'+item.category+'/'+item.slug)">
        <div>
          <div style="font-size:15px;font-weight:500;">{{item.title}}</div>
          <div v-if="item.summary" style="font-size:13px;color:var(--text-secondary);margin-top:2px;">{{item.summary.slice(0,80)}}</div>
        </div>
        <span style="font-size:12px;color:var(--text-tertiary);flex-shrink:0;margin-left:16px;">{{item.date}}</span>
      </div>
      <div v-if="!filtered.length" style="padding:48px;text-align:center;color:var(--text-secondary);">无结果</div>
    </div>
  </div>
</template>
```

- [ ] **Step 2: 验证分类页**

访问 http://localhost:5173/category/concepts，确认列表显示 49 个概念，搜索过滤正常。

---

## Task 14: GraphView.vue

**Files:**
- 新建 `code/web/src/views/GraphView.vue`

- [ ] **Step 1: 创建 code/web/src/views/GraphView.vue**

```vue
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import * as d3 from 'd3'

const router = useRouter()
const svgRef = ref(null)
const stats = ref({ nodes: 0, edges: 0 })
let simulation = null

const COLOR = {
  concepts:'#3B7DD8', companies:'#47956A', people:'#C5961B',
  interviews:'#7E5FAD', letters:'#C2604A', other:'#888'
}

onMounted(async () => {
  const { nodes, edges } = await fetch('/data/graph.json').then(r => r.json())
  stats.value = { nodes: nodes.length, edges: edges.length }
  drawGraph(nodes, edges)
})

onUnmounted(() => { if (simulation) simulation.stop() })

function drawGraph(nodes, edges) {
  const el = svgRef.value
  if (!el) return
  const W = el.clientWidth, H = el.clientHeight

  const svg = d3.select(el)
  svg.selectAll('*').remove()

  const g = svg.append('g')

  // 缩放
  svg.call(d3.zoom().scaleExtent([0.2, 5]).on('zoom', e => g.attr('transform', e.transform)))

  const link = g.append('g').selectAll('line').data(edges).join('line')
    .attr('stroke', '#E5E5EA').attr('stroke-width', 0.5)

  const node = g.append('g').selectAll('circle').data(nodes).join('circle')
    .attr('r', d => d.category === 'other' ? 3 : 6)
    .attr('fill', d => COLOR[d.category] || COLOR.other)
    .attr('stroke', 'white').attr('stroke-width', 1.5)
    .style('cursor', 'pointer')
    .on('click', (e, d) => { e.stopPropagation(); router.push('/page/'+d.category+'/'+d.id) })
    .call(d3.drag()
      .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx=d.x; d.fy=d.y })
      .on('drag', (e, d) => { d.fx=e.x; d.fy=e.y })
      .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx=null; d.fy=null })
    )

  const label = g.append('g').selectAll('text').data(nodes.filter(n => n.category !== 'other')).join('text')
    .text(d => d.title.slice(0, 8))
    .attr('font-size', 9).attr('fill', '#888').attr('text-anchor', 'middle').attr('dy', 16)
    .style('pointer-events', 'none')

  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(edges).id(d => d.id).distance(40))
    .force('charge', d3.forceManyBody().strength(-60))
    .force('center', d3.forceCenter(W/2, H/2))
    .force('collision', d3.forceCollide(8))
    .on('tick', () => {
      link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y)
          .attr('x2',d=>d.target.x).attr('y2',d=>d.target.y)
      node.attr('cx',d=>d.x).attr('cy',d=>d.y)
      label.attr('x',d=>d.x).attr('y',d=>d.y)
    })
}
</script>

<template>
  <div>
    <div class="hero" style="margin-bottom:16px;">
      <h1 style="font-size:24px;color:white;margin-bottom:8px;">🕸️ 知识图谱</h1>
      <p style="color:rgba(255,255,255,0.6);">{{stats.nodes}} 节点 · {{stats.edges}} 条连接</p>
    </div>

    <div style="display:flex;gap:16px;margin-bottom:16px;flex-wrap:wrap;">
      <span v-for="(color,label) in {'概念':'#3B7DD8','公司':'#47956A','人物':'#C5961B','访谈':'#7E5FAD'}" :key="label"
        style="display:flex;align-items:center;gap:6px;font-size:13px;">
        <span :style="{width:'10px',height:'10px',borderRadius:'50%',background:color,display:'inline-block'}"></span>
        {{label}}
      </span>
    </div>

    <div class="card" style="overflow:hidden;">
      <svg ref="svgRef" style="width:100%;height:calc(100vh - 200px);display:block;"></svg>
    </div>
  </div>
</template>
```

- [ ] **Step 2: 验证图谱**

访问 http://localhost:5173/graph，确认：
- 节点和连线正常渲染
- 可缩放（滚轮）和拖拽节点
- 点击节点跳转到对应详情页

---

## Task 15: ChatView.vue

**Files:**
- 新建 `code/web/src/views/ChatView.vue`

- [ ] **Step 1: 创建 code/web/src/views/ChatView.vue**

```vue
<script setup>
import { ref, nextTick } from 'vue'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt()
const authenticated = ref(false)
const password = ref('')
const pwError = ref('')
const messages = ref([])
const inputText = ref('')
const loading = ref(false)
const messagesEl = ref(null)

async function checkPassword() {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: password.value, message: '__auth_check__' })
  })
  if (res.status === 401) { pwError.value = '密码错误，请重试'; return }
  authenticated.value = true
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || loading.value) return
  inputText.value = ''
  messages.value.push({ role: 'user', content: text })
  const idx = messages.value.length
  messages.value.push({ role: 'assistant', content: '', sources: [] })
  loading.value = true
  await nextTick()
  scrollToBottom()

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value, message: text })
    })
    if (!res.ok) { messages.value[idx].content = '请求失败，请重试'; loading.value = false; return }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('
')
      buf = lines.pop()
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = JSON.parse(line.slice(6))
        if (data.text) {
          messages.value[idx] = { ...messages.value[idx], content: messages.value[idx].content + data.text }
          scrollToBottom()
        }
        if (data.done) {
          messages.value[idx] = { ...messages.value[idx], sources: data.sources || [] }
        }
      }
    }
  } catch (e) {
    messages.value[idx].content = '网络错误，请重试'
  }
  loading.value = false
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
  })
}

const EXAMPLES = ['巴菲特如何评估企业内在价值？', '什么是护城河？如何识别？', '巴菲特对科技股的看法是什么？']
</script>

<template>
  <!-- 密码验证 -->
  <div v-if="!authenticated" style="display:flex;align-items:center;justify-content:center;min-height:60vh;">
    <div class="card" style="padding:40px;width:360px;text-align:center;">
      <div style="font-size:48px;margin-bottom:16px;">🔐</div>
      <h2 style="margin-bottom:24px;">访问密码</h2>
      <input v-model="password" type="password" placeholder="请输入密码"
        style="width:100%;padding:12px 16px;border:1px solid var(--border);border-radius:var(--radius-md);font-size:16px;letter-spacing:2px;text-align:center;outline:none;margin-bottom:12px;"
        @keyup.enter="checkPassword" />
      <div v-if="pwError" style="color:#C2604A;font-size:13px;margin-bottom:12px;">{{pwError}}</div>
      <button @click="checkPassword"
        style="width:100%;padding:12px;background:var(--accent);color:white;border:none;border-radius:var(--radius-md);font-size:15px;font-weight:600;cursor:pointer;">
        确认进入
      </button>
    </div>
  </div>

  <!-- 对话界面 -->
  <div v-else style="display:flex;flex-direction:column;height:calc(100vh - 80px);">
    <div class="hero" style="margin-bottom:16px;flex-shrink:0;">
      <h1 style="font-size:24px;color:white;">🧑‍💼 AI 巴菲特</h1>
      <p style="color:rgba(255,255,255,0.6);margin-top:4px;font-size:13px;">基于巴菲特信件、访谈和投资思想知识库</p>
    </div>

    <!-- 消息列表 -->
    <div ref="messagesEl" style="flex:1;overflow-y:auto;padding:8px 0;">
      <!-- 空态 -->
      <div v-if="!messages.length" style="text-align:center;padding:48px 24px;">
        <div style="font-size:64px;margin-bottom:16px;">🎩</div>
        <p style="color:var(--text-secondary);margin-bottom:24px;">你好，我是 AI 巴菲特。有什么投资问题想聊聊？</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          <button v-for="ex in EXAMPLES" :key="ex"
            style="padding:8px 16px;border:1px solid var(--border);border-radius:var(--radius-pill);background:white;cursor:pointer;font-size:13px;"
            @click="inputText=ex;sendMessage()">{{ex}}</button>
        </div>
      </div>

      <!-- 消息气泡 -->
      <div v-for="(msg, i) in messages" :key="i"
        :style="{display:'flex',justifyContent:msg.role==='user'?'flex-end':'flex-start',marginBottom:'16px',gap:'10px',alignItems:'flex-start'}">
        <div v-if="msg.role==='assistant'" style="width:32px;height:32px;border-radius:50%;background:var(--sidebar-bg);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;">🎩</div>
        <div :style="{
          maxWidth:'75%',padding:'12px 16px',borderRadius:msg.role==='user'?'18px 18px 6px 18px':'18px 18px 18px 6px',
          background:msg.role==='user'?'var(--accent)':'var(--bg-secondary)',
          color:msg.role==='user'?'white':'var(--text-primary)',
          fontSize:'14px',lineHeight:'1.7'
        }">
          <div v-if="msg.role==='assistant' && !msg.content" style="color:var(--text-tertiary);">思考中...</div>
          <div v-else-if="msg.role==='assistant'" v-html="md.render(msg.content)"></div>
          <div v-else>{{msg.content}}</div>
          <div v-if="msg.sources && msg.sources.length" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(0,0,0,0.1);font-size:12px;color:var(--text-tertiary);">
            参考：{{msg.sources.join('、')}}
          </div>
        </div>
        <div v-if="msg.role==='user'" style="width:32px;height:32px;border-radius:50%;background:var(--accent-light);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;">👤</div>
      </div>
    </div>

    <!-- 输入区 -->
    <div class="card" style="padding:12px 16px;display:flex;gap:12px;align-items:center;flex-shrink:0;">
      <input v-model="inputText" placeholder="输入你的问题..."
        style="flex:1;border:none;outline:none;font-size:15px;background:transparent;"
        @keyup.enter="sendMessage" :disabled="loading" />
      <button @click="sendMessage" :disabled="loading || !inputText.trim()"
        style="padding:8px 20px;background:var(--accent);color:white;border:none;border-radius:22px;font-size:14px;font-weight:600;cursor:pointer;opacity:1;"
        :style="{opacity: loading || !inputText.trim() ? 0.5 : 1}">
        发送
      </button>
    </div>
  </div>
</template>
```

- [ ] **Step 2: 验证（需要后端运行）**

先完成 Task 16 启动后端，再访问 http://localhost:5173/chat，确认：
- 密码验证页面显示正常
- 输入 Belkin 后进入对话界面
- 发送消息后显示"思考中..."，然后流式输出回答

---

## Task 16: server.js（Express + AI 巴菲特）

**Files:**
- 新建 `code/web/server.js`

- [ ] **Step 1: 创建 code/web/server.js**

```js
// code/web/server.js
import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Anthropic from '@anthropic-ai/sdk'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(cors())
app.use(express.json())

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
})
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6'
const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || ''

// 启动时预加载数据
const DATA_DIR = path.join(__dirname, 'public', 'data')
let wikiIndex = [], graphNodes = [], graphEdges = []
let indexByTitle = {}, neighbors = {}

function loadData() {
  try {
    wikiIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'wiki-index.json'), 'utf8'))
    const graph = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'graph.json'), 'utf8'))
    graphNodes = graph.nodes
    graphEdges = graph.edges
    // 构建 title 索引
    wikiIndex.forEach(p => { indexByTitle[p.title] = p; indexByTitle[p.slug] = p })
    // 构建邻接表
    graphEdges.forEach(e => {
      if (!neighbors[e.source]) neighbors[e.source] = []
      if (!neighbors[e.target]) neighbors[e.target] = []
      neighbors[e.source].push(e.target)
      neighbors[e.target].push(e.source)
    })
    console.log(`Loaded: ${wikiIndex.length} pages, ${graphNodes.length} nodes, ${graphEdges.length} edges`)
  } catch (e) {
    console.warn('Data not loaded yet:', e.message)
  }
}
loadData()

// 中文 ngram 生成
function ngrams(text, min=2, max=4) {
  const tokens = new Set()
  // 中文 ngram
  for (let n = min; n <= max; n++) {
    for (let i = 0; i <= text.length - n; i++) {
      tokens.add(text.slice(i, i+n))
    }
  }
  // 英文词
  text.split(/s+/).forEach(w => { if (w.length > 1) tokens.add(w.toLowerCase()) })
  return tokens
}

// 两阶段检索
function retrieve(question) {
  const qTokens = ngrams(question)

  // 阶段1：评分
  const scored = wikiIndex.map(page => {
    let score = 0
    const title = page.title || ''
    const summary = page.summary || ''
    const links = (page.links || []).join(' ')

    if (question.includes(title)) score += 50
    if (title.includes(question)) score += 40
    qTokens.forEach(t => {
      if (title.includes(t)) score += 8
      if (summary.includes(t)) score += 3
      if (links.includes(t)) score += 6
    })
    return { page, score }
  }).filter(x => x.score > 0).sort((a,b) => b.score - a.score)

  const top4 = scored.slice(0, 4).map(x => x.page)

  // 阶段2：图谱邻居扩展
  const topIds = new Set(top4.map(p => p.slug))
  const extra = []
  for (const page of top4) {
    const nbrs = neighbors[page.slug] || []
    for (const nid of nbrs) {
      if (topIds.has(nid) || extra.length >= 2) continue
      const nbPage = indexByTitle[nid]
      if (!nbPage) continue
      // 邻居也需要与问题相关
      let nbScore = 0
      qTokens.forEach(t => {
        if ((nbPage.title||'').includes(t)) nbScore += 8
        if ((nbPage.summary||'').includes(t)) nbScore += 3
      })
      if (nbScore > 0) { extra.push(nbPage); topIds.add(nid) }
    }
    if (extra.length >= 2) break
  }

  return [...top4, ...extra]
}

// 读取 wiki 页面内容
function readPageContent(page) {
  try {
    const filePath = path.join(DATA_DIR, 'pages', page.path)
    const content = fs.readFileSync(filePath, 'utf8')
    return content.slice(0, 3000)
  } catch { return '' }
}

const SYSTEM_PROMPT = `你是沃伦·巴菲特本人。请用巴菲特的口吻和风格回答问题：
- 语言朴实、幽默，善用比喻和故事
- 引用具体的投资案例和历史数据
- 强调长期价值投资、安全边际、护城河等核心理念
- 适当引用查理·芒格的观点
- 回答要有深度，但不要过于学术化
- 用中文回答

以下是相关知识库内容供参考：
{context}`

app.post('/api/chat', async (req, res) => {
  const { password, message } = req.body

  // 密码验证
  if (ACCESS_PASSWORD && password !== ACCESS_PASSWORD) {
    return res.status(401).json({ error: 'Invalid password' })
  }

  // auth check
  if (message === '__auth_check__') {
    return res.json({ ok: true })
  }

  // 检索相关页面
  const pages = retrieve(message)
  const context = pages.map(p => {
    const content = readPageContent(p)
    return `### ${p.title}
${content}`
  }).join('

---

')

  const systemPrompt = SYSTEM_PROMPT.replace('{context}', context)

  // SSE 响应
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')

  try {
    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: 'user', content: message }]
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}

`)
      }
    }

    const sources = pages.map(p => p.title)
    res.write(`data: ${JSON.stringify({ done: true, sources })}

`)
  } catch (e) {
    res.write(`data: ${JSON.stringify({ text: '抱歉，出现了错误：' + e.message })}

`)
    res.write(`data: ${JSON.stringify({ done: true, sources: [] })}

`)
  }
  res.end()
})

app.listen(3001, () => console.log('Server running on :3001'))
```

- [ ] **Step 2: 启动后端**

```bash
cd H:/EsmeProj/buffett/code/web
node --env-file=.env server.js
```

预期：`Loaded: 241 pages, ... nodes, ... edges` + `Server running on :3001`

- [ ] **Step 3: 测试 API**

```bash
curl -X POST http://localhost:3001/api/chat   -H "Content-Type: application/json"   -d '{"password":"Belkin","message":"什么是内在价值？"}'   --no-buffer
```

预期：流式输出 `data: {"text":"..."}` 片段，最后 `data: {"done":true,"sources":[...]}`

---

## Task 17: 联调验证

- [ ] **Step 1: 生成前端数据**

```bash
cd H:/EsmeProj/buffett/code/web
python scripts/build-data.py
```

- [ ] **Step 2: 启动后端**

```bash
node --env-file=.env server.js
```

- [ ] **Step 3: 启动前端**

新开终端：
```bash
cd H:/EsmeProj/buffett/code/web
npx vite --host
```

- [ ] **Step 4: 全流程验证**

访问 http://localhost:5173，逐一验证：

1. **首页**：统计卡片数量正确，TOP 15 概念/公司显示，时间线圆点分布
2. **分类页**：/category/concepts 显示 49 个概念，搜索过滤正常
3. **详情页**：/page/concepts/内在价值，Markdown 渲染正常，双向链接可跳转
4. **信件详情页**：原文折叠区块显示，展开后显示原文
5. **图谱页**：节点渲染，可缩放拖拽，点击节点跳转
6. **AI 对话**：密码 Belkin 验证通过，发送问题后流式输出回答，显示参考来源

---

## 自审检查

- [x] Task 1-8 覆盖知识库基础设施（目录+脚本+摄取）
- [x] Task 9-10 覆盖前端初始化和设计系统
- [x] Task 11-12 覆盖 Home.vue 和 PageView.vue
- [x] Task 13-14 覆盖 CategoryView.vue 和 GraphView.vue
- [x] Task 15-16 覆盖 ChatView.vue 和 server.js
- [x] Task 17 联调验证
- [x] 所有步骤包含实际代码，无 TBD 占位符
- [x] 函数名一致：retrieve()、loadData()、ngrams()
- [x] 环境变量：ANTHROPIC_API_KEY、ANTHROPIC_BASE_URL、ANTHROPIC_MODEL、ACCESS_PASSWORD

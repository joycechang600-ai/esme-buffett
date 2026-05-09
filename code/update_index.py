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
    for line in parts[1].strip().split("\n"):
        if ":" in line:
            k, _, v = line.partition(":")
            fm[k.strip()] = v.strip().strip('"')
    return fm

def main():
    today = date.today().isoformat()
    lines = [
        f'---\ntitle: "知识库索引"\ntype: index\ndate: {today}\n'
        f'source: ""\ntags: []\nrelated: []\ncreated: {today}\nupdated: {today}\n---\n\n',
        f"# 知识库索引\n\n> 自动生成于 {today}\n",
    ]
    total = 0
    for subdir, label in CATEGORIES:
        d = WIKI_DIR / subdir
        if not d.exists():
            continue
        files = sorted(d.glob("*.md"))
        lines.append(f"\n## {label}（{len(files)}）\n\n| 标题 | 日期 |\n|------|------|\n")
        for f in files:
            fm = parse_frontmatter(f.read_text(encoding="utf-8"))
            title = fm.get("title", f.stem)
            dt = fm.get("date", "")
            lines.append(f"| [[{subdir}/{f.stem}|{title}]] | {dt} |\n")
        total += len(files)
    lines.append(f"\n---\n\n总计：{total} 个页面\n")
    (WIKI_DIR / "index.md").write_text("".join(lines), encoding="utf-8")
    print(f"Generated index.md: {total} pages")

if __name__ == "__main__":
    main()

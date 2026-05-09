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
    "你是巴菲特投资思想研究专家。将以下原文压缩为结构化摘要（约原文20-30%长度）。\n"
    "只输出Markdown，不要frontmatter，不要解释。格式：\n\n"
    "## 核心要点\n- （3-5条要点）\n\n"
    "## 详细摘要\n（主要内容精炼叙述）\n\n"
    "## 提到的概念\n- （投资概念列表，无则写无）\n\n"
    "## 提到的公司\n- （公司列表，无则写无）\n\n"
    "## 提到的人物\n- （人物列表，无则写无）\n\n"
    "## 原文金句\n> （3-5条原文引用）\n\n"
    "对以下已知实体，在正文首次出现时用[[实体名]]标注：\n{entities}\n\n原文：\n{content}"
)

def generate_summary(content):
    entities = "\n".join(f"- {n}" for n in ENTITY_NAMES[:60])
    prompt = PROMPT.format(entities=entities, content=content[:8000])
    msg = client.messages.create(
        model=MODEL, max_tokens=2000,
        messages=[{"role": "user", "content": prompt}]
    )
    return msg.content[0].text

def make_frontmatter(title, wiki_type, source_rel, doc_date):
    today = date.today().isoformat()
    return (
        f'---\ntitle: "{title}"\ntype: {wiki_type}\ndate: {doc_date}\n'
        f'source: "{source_rel}"\ntags: []\nrelated: []\n'
        f'created: {today}\nupdated: {today}\n---'
    )

def infer_date(filename):
    import re as _re
    m = _re.search(r"(\d{4})", filename)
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
    output = fm + "\n\n# " + title + "\n\n" + summary.strip() + "\n"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(output, encoding="utf-8")
    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(f"- {date.today().isoformat()} ingested: {out_path.relative_to(WIKI_DIR)}\n")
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
        for sub in ["letters/berkshire", "letters/partnership", "letters/special", "interviews"]:
            d = RAW_DIR / sub
            if d.exists():
                for f in sorted(d.glob("*.md")):
                    process_file(f, dry_run)
    else:
        print("Usage: python ingest.py --all | --dry-run | --dir <sub> | --file <path>")

if __name__ == "__main__":
    main()

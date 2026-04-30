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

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

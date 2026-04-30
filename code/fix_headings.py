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

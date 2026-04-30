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

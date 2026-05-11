#!/usr/bin/env node
/**
 * 修复超长行（>150字符），在中文句号后分段
 * Node.js 等价实现
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'raw');
const SUBDIRS = [
  'concepts',
  'companies',
  'people',
  'letters/berkshire',
  'letters/partnership',
  'letters/special',
  'interviews'
];

function splitLongLine(line) {
  if (line.length <= 150 || line.startsWith('#') || line.startsWith('>')) {
    return [line];
  }
  const parts = [];
  let current = '';
  for (const ch of line) {
    current += ch;
    if (ch === '。' && current.length > 50) {
      parts.push(current.trim());
      current = '';
    }
  }
  if (current.trim()) {
    parts.push(current.trim());
  }
  return parts.length > 1 ? parts : [line];
}

function fixFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const result = [];
  let changed = false;

  for (const line of lines) {
    const fixed = splitLongLine(line);
    if (fixed.length > 1) {
      result.push(...fixed);
      result.push('');
      changed = true;
    } else {
      result.push(line);
    }
  }

  if (changed) {
    fs.writeFileSync(filePath, result.join('\n'), 'utf-8');
    return true;
  }
  return false;
}

function main() {
  let fixedCount = 0;
  const fixedFiles = [];

  for (const sub of SUBDIRS) {
    const dir = path.join(RAW_DIR, sub);
    if (!fs.existsSync(dir)) continue;

    const files = fs.readdirSync(dir)
      .filter(f => f.endsWith('.md'))
      .sort();

    for (const file of files) {
      const filePath = path.join(dir, file);
      if (fixFile(filePath)) {
        fixedCount++;
        fixedFiles.push(path.relative(ROOT, filePath));
        console.log(`Fixed: ${file}`);
      }
    }
  }

  console.log(`\n总计修复文件数: ${fixedCount}`);
  return fixedCount;
}

main();

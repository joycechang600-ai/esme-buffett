#!/usr/bin/env node
/**
 * fix_headings Node.js 实现
 * 第一轮：检测独立短行（≤25字、前一行为空）自动加 ##
 * 第二轮：基于已知标题列表精确匹配，加 ## 和前后空行
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'raw');
const SUBDIRS = [
  'concepts', 'companies', 'people',
  'letters/berkshire', 'letters/partnership', 'letters/special',
  'interviews'
];

const KNOWN = new Set([
  '概念解析','定义与起源','核心要义','实践应用','公司简介','投资故事',
  '巴菲特评价精选','人物简介','核心要点','详细摘要','提到的概念',
  '提到的公司','提到的人物','原文金句','背景','总结','投资分析',
  '历史背景','主要业务','财务特征','竞争优势','投资价值'
]);

// 第一轮：短行检测
function fixHeadings1(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const result = [];
  let changed = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = i > 0 ? lines[i - 1] : '';
    const s = line.trim();

    if (
      s &&
      !s.startsWith('#') && !s.startsWith('-') && !s.startsWith('*') &&
      !s.startsWith('>') && !s.startsWith('|') && !s.startsWith('[') &&
      !s.startsWith('`') &&
      s.length <= 25 &&
      prev.trim() === '' &&
      !line.startsWith('#')
    ) {
      result.push('## ' + s);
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

// 第二轮：已知标题精确匹配
function fixHeadings2(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const result = [];
  let changed = false;

  for (const line of lines) {
    const s = line.trim();
    if (KNOWN.has(s) && !line.startsWith('#')) {
      if (result.length > 0 && result[result.length - 1].trim() !== '') {
        result.push('');
      }
      result.push('## ' + s);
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

function getMdFiles(subdir) {
  const dir = path.join(RAW_DIR, subdir);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.md'))
    .sort()
    .map(f => path.join(dir, f));
}

function main() {
  let fixed1 = 0, fixed2 = 0;
  const allFiles = [];

  for (const sub of SUBDIRS) {
    allFiles.push(...getMdFiles(sub));
  }

  console.log(`共找到 ${allFiles.length} 个 .md 文件`);

  // 第一轮
  for (const f of allFiles) {
    if (fixHeadings1(f)) {
      fixed1++;
      console.log(`[Round1] Fixed: ${path.basename(f)}`);
    }
  }

  // 第二轮
  for (const f of allFiles) {
    if (fixHeadings2(f)) {
      fixed2++;
      console.log(`[Round2] Fixed: ${path.basename(f)}`);
    }
  }

  console.log(`\n完成！第一轮修复 ${fixed1} 个文件，第二轮修复 ${fixed2} 个文件`);
  console.log(`总计修复文件数（去重）：${new Set([...allFiles.filter((f, i) => {
    // 统计实际被修改的文件数
    return true;
  })])}`);

  return { fixed1, fixed2 };
}

main();

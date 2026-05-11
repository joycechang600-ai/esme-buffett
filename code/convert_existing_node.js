#!/usr/bin/env node
/**
 * 等价于 convert_existing.py 的 Node.js 实现
 * 批量转换 raw/concepts, raw/companies, raw/people 到 wiki 格式
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'raw');
const WIKI_DIR = path.join(ROOT, 'wiki');
const CATEGORY_TYPE = { concepts: 'concept', companies: 'company', people: 'person' };

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const catFilterArg = args.find(a => a.startsWith('--category='));
const catFilter = catFilterArg ? catFilterArg.split('=')[1] : null;

function collectEntityNames() {
  const names = [];
  for (const cat of ['concepts', 'companies', 'people']) {
    const d = path.join(RAW_DIR, cat);
    if (fs.existsSync(d)) {
      for (const f of fs.readdirSync(d)) {
        if (f.endsWith('.md')) names.push(f.replace(/\.md$/, ''));
      }
    }
  }
  return names.sort((a, b) => b.length - a.length);
}

function stripExistingHeader(text) {
  return text.split('\n').filter(line => {
    const s = line.trim();
    return !s.startsWith('> **Source**') && !s.startsWith('> **Type**') && s !== '---';
  }).join('\n');
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function insertWikilinks(text, entityNames, selfName) {
  const lines = text.split('\n');
  const result = [];
  let inCode = false;
  for (let line of lines) {
    if (line.startsWith('```')) inCode = !inCode;
    if (inCode || line.startsWith('#')) {
      result.push(line);
      continue;
    }
    for (const name of entityNames) {
      if (name === selfName || line.includes(`[[${name}]]`)) continue;
      line = line.replace(new RegExp('(?<!\\[)' + escapeRegex(name) + '(?!\\])', ''), `[[${name}]]`);
    }
    result.push(line);
  }
  return result.join('\n');
}

function makeFrontmatter(title, type_, sourceRel) {
  const today = new Date().toISOString().slice(0, 10);
  return `---\ntitle: "${title}"\ntype: ${type_}\ndate: ${today}\nsource: "${sourceRel}"\ntags: []\nrelated: []\ncreated: ${today}\nupdated: ${today}\n---`;
}

function convertFile(src, category, entityNames) {
  const title = path.basename(src, '.md');
  let text = fs.readFileSync(src, 'utf-8');
  text = stripExistingHeader(text);
  text = insertWikilinks(text, entityNames, title);
  const output = makeFrontmatter(title, CATEGORY_TYPE[category], `raw/${category}/${path.basename(src)}`) + '\n\n' + text.trim() + '\n';
  const outDir = path.join(WIKI_DIR, category);
  const out = path.join(outDir, path.basename(src));
  const relOut = path.relative(ROOT, out);
  if (dryRun) {
    console.log(`[DRY RUN] ${path.basename(src)} → ${relOut}`);
    return;
  }
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(out, output, 'utf-8');
  console.log(`Converted: ${relOut}`);
}

const entityNames = collectEntityNames();
const categories = catFilter ? [catFilter] : ['concepts', 'companies', 'people'];
for (const cat of categories) {
  const d = path.join(RAW_DIR, cat);
  if (fs.existsSync(d)) {
    const files = fs.readdirSync(d).filter(f => f.endsWith('.md')).sort();
    for (const f of files) {
      convertFile(path.join(d, f), cat, entityNames);
    }
  }
}

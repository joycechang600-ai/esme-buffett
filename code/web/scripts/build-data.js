#!/usr/bin/env node
// code/web/scripts/build-data.js
// Node.js equivalent of build-data.py. Run with: node scripts/build-data.js from code/web/.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(__filename);
const WEB_DIR = path.dirname(SCRIPT_DIR);
const ROOT = path.dirname(path.dirname(WEB_DIR));
const WIKI_DIR = path.join(ROOT, 'wiki');
const RAW_DIR = path.join(ROOT, 'raw');
const PUBLIC_DATA = path.join(WEB_DIR, 'public', 'data');

const SKIP_FILES = new Set(['SCHEMA.md', 'README.md', 'index.md', 'log.md']);

const TYPE_TO_CAT = {
  concept: 'concepts',
  company: 'companies',
  person: 'people',
  'interview-summary': 'interviews',
  'letter-summary': 'letters',
  insight: 'insights',
  index: 'index',
};

const SUMMARY_SKIP_FIRST_CHARS = new Set(['#', '-', '>', '|', '`']);

function* walkMd(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      yield* walkMd(p);
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      yield p;
    }
  }
}

function parseFrontmatter(text) {
  // Strip UTF-8 BOM if present
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  if (!text.startsWith('---')) return [{}, text];
  // Mimic Python's str.split('---', 2): only consume the first two '---' delimiters,
  // keep everything after the second one (incl. any further '---') as body.
  const second = text.indexOf('---', 3);
  if (second === -1) return [{}, text];
  const fmRaw = text.slice(3, second);
  const body = text.slice(second + 3);
  const fm = {};
  for (const line of fmRaw.trim().split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx !== -1) {
      const k = line.slice(0, colonIdx).trim();
      let v = line.slice(colonIdx + 1).trim();
      // Equivalent to Python .strip('"'): trim runs of " on both ends
      v = v.replace(/^"+|"+$/g, '');
      fm[k] = v;
    }
  }
  return [fm, body.trim()];
}

function extractLinks(text) {
  const re = /\[\[([^\]|]+?)(?:\|[^\]]+)?\]\]/g;
  const seen = new Set();
  for (const m of text.matchAll(re)) {
    seen.add(m[1]);
  }
  return [...seen];
}

function getSummary(body, n = 200) {
  for (const line of body.split(/\r?\n/)) {
    const s = line.trim();
    if (s && !SUMMARY_SKIP_FIRST_CHARS.has(s[0])) {
      return s.slice(0, n);
    }
  }
  return '';
}

function main() {
  fs.mkdirSync(PUBLIC_DATA, { recursive: true });
  const pagesDir = path.join(PUBLIC_DATA, 'pages');
  fs.mkdirSync(pagesDir, { recursive: true });

  const wikiIndex = [];
  const graphNodes = [];
  const graphEdges = [];
  const searchIndex = [];
  const nodeSet = new Set();
  const edgeSet = new Set();

  for (const mdFile of walkMd(WIKI_DIR)) {
    const name = path.basename(mdFile);
    if (SKIP_FILES.has(name)) continue;

    const text = fs.readFileSync(mdFile, 'utf-8');
    const [fm, body] = parseFrontmatter(text);
    if (Object.keys(fm).length === 0) continue;

    const rel = path.relative(WIKI_DIR, mdFile).split(path.sep).join('/');
    const slug = name.replace(/\.md$/, '');
    const fmType = fm.type || '';
    const category = TYPE_TO_CAT[fmType] || 'other';
    const links = extractLinks(body);
    const title = fm.title || slug;

    wikiIndex.push({
      title,
      type: fmType,
      date: fm.date || '',
      path: rel,
      category,
      summary: getSummary(body),
      links,
      tags: [],
      slug,
      source: fm.source || '',
    });

    searchIndex.push({
      title,
      path: rel,
      category,
      body: body.slice(0, 500),
    });

    const outPage = path.join(pagesDir, rel);
    fs.mkdirSync(path.dirname(outPage), { recursive: true });
    fs.copyFileSync(mdFile, outPage);

    if (!nodeSet.has(slug)) {
      nodeSet.add(slug);
      graphNodes.push({
        id: slug,
        title,
        type: fmType,
        category,
        path: rel,
      });
    }
    for (const link of links) {
      const linkSlug = link.split('/').pop();
      const key = `${slug}->${linkSlug}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        graphEdges.push({ source: slug, target: linkSlug });
      }
    }
  }

  fs.writeFileSync(
    path.join(PUBLIC_DATA, 'wiki-index.json'),
    JSON.stringify(wikiIndex, null, 2),
    'utf-8',
  );
  fs.writeFileSync(
    path.join(PUBLIC_DATA, 'graph.json'),
    JSON.stringify({ nodes: graphNodes, edges: graphEdges }, null, 2),
    'utf-8',
  );
  fs.writeFileSync(
    path.join(PUBLIC_DATA, 'search-index.json'),
    JSON.stringify(searchIndex, null, 2),
    'utf-8',
  );

  const rawOut = path.join(PUBLIC_DATA, 'raw');
  for (const sub of ['letters', 'interviews']) {
    const src = path.join(RAW_DIR, sub);
    const dst = path.join(rawOut, sub);
    if (fs.existsSync(src)) {
      if (fs.existsSync(dst)) {
        fs.rmSync(dst, { recursive: true, force: true });
      }
      fs.cpSync(src, dst, { recursive: true });
    }
  }

  console.log(
    `Done: ${wikiIndex.length} pages, ${graphNodes.length} nodes, ${graphEdges.length} edges`,
  );
}

main();

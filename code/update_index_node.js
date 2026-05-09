#!/usr/bin/env node
// code/update_index_node.js
// Node.js 等价实现：扫描 wiki 子目录并生成 wiki/index.md
import { readFileSync, writeFileSync, readdirSync, existsSync } from "fs";
import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");
const WIKI_DIR = join(ROOT, "wiki");

const CATEGORIES = [
  ["concepts",   "💡 核心概念"],
  ["companies",  "🏢 投资公司"],
  ["people",     "👤 关键人物"],
  ["interviews", "🎤 访谈与演讲"],
  ["letters",    "✉️ 股东信"],
];

function parseFrontmatter(text) {
  if (!text.startsWith("---")) return {};
  const parts = text.split("---");
  if (parts.length < 3) return {};
  const body = parts[1].trim();
  const fm = {};
  for (const line of body.split(/\r?\n/)) {
    const idx = line.indexOf(":");
    if (idx === -1) continue;
    const k = line.slice(0, idx).trim();
    let v = line.slice(idx + 1).trim();
    if (v.startsWith('"') && v.endsWith('"')) v = v.slice(1, -1);
    fm[k] = v;
  }
  return fm;
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function main() {
  const today = todayIso();
  const out = [];
  out.push(
    `---\ntitle: "知识库索引"\ntype: index\ndate: ${today}\n` +
    `source: ""\ntags: []\nrelated: []\ncreated: ${today}\nupdated: ${today}\n---\n\n`
  );
  out.push(`# 知识库索引\n\n> 自动生成于 ${today}\n`);

  let total = 0;
  for (const [subdir, label] of CATEGORIES) {
    const dir = join(WIKI_DIR, subdir);
    if (!existsSync(dir)) continue;
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".md"))
      .sort((a, b) => a.localeCompare(b, "zh-Hans-CN"));
    out.push(`\n## ${label}（${files.length}）\n\n| 标题 | 日期 |\n|------|------|\n`);
    for (const f of files) {
      const stem = f.replace(/\.md$/, "");
      const text = readFileSync(join(dir, f), "utf8");
      const fm = parseFrontmatter(text);
      const title = fm.title || stem;
      const dt = fm.date || "";
      out.push(`| [[${subdir}/${stem}|${title}]] | ${dt} |\n`);
    }
    total += files.length;
  }
  out.push(`\n---\n\n总计：${total} 个页面\n`);
  writeFileSync(join(WIKI_DIR, "index.md"), out.join(""), "utf8");
  console.log(`Generated index.md: ${total} pages`);
}

main();

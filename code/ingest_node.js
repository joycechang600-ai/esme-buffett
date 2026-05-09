#!/usr/bin/env node
// code/ingest_node.js - Node.js equivalent of ingest.py
// Usage: node ingest_node.js --all|--dry-run|--dir <sub>|--file <path>
import Anthropic from "@anthropic-ai/sdk";
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, appendFileSync } from "fs";
import { join, basename, relative, dirname, resolve } from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const ROOT = resolve(__dirname, "..");
const RAW_DIR = join(ROOT, "raw");
const WIKI_DIR = join(ROOT, "wiki");
const LOG_FILE = join(WIKI_DIR, "log.md");

// Load .env if env vars not set
function loadEnv() {
  const envPath = join(__dirname, "web", ".env");
  if (existsSync(envPath)) {
    const lines = readFileSync(envPath, "utf-8").split("\n");
    for (const line of lines) {
      const m = line.match(/^([A-Z_]+)=(.+)$/);
      if (m && !process.env[m[1]]) {
        process.env[m[1]] = m[2].trim();
      }
    }
  }
}
loadEnv();

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com",
});
const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-4-6";

function collectEntityNames() {
  const names = [];
  for (const cat of ["concepts", "companies", "people"]) {
    const d = join(RAW_DIR, cat);
    if (existsSync(d)) {
      for (const f of readdirSync(d)) {
        if (f.endsWith(".md")) names.push(f.replace(/\.md$/, ""));
      }
    }
  }
  return names.sort((a, b) => b.length - a.length);
}

const ENTITY_NAMES = collectEntityNames();

const PROMPT_TEMPLATE =
  "你是巴菲特投资思想研究专家。将以下原文压缩为结构化摘要（约原文20-30%长度）。\n" +
  "只输出Markdown，不要frontmatter，不要解释。格式：\n\n" +
  "## 核心要点\n- （3-5条要点）\n\n" +
  "## 详细摘要\n（主要内容精炼叙述）\n\n" +
  "## 提到的概念\n- （投资概念列表，无则写无）\n\n" +
  "## 提到的公司\n- （公司列表，无则写无）\n\n" +
  "## 提到的人物\n- （人物列表，无则写无）\n\n" +
  "## 原文金句\n> （3-5条原文引用）\n\n" +
  "对以下已知实体，在正文首次出现时用[[实体名]]标注：\n{entities}\n\n原文：\n{content}";

async function generateSummary(content) {
  const entities = ENTITY_NAMES.slice(0, 60).map((n) => `- ${n}`).join("\n");
  const prompt = PROMPT_TEMPLATE
    .replace("{entities}", entities)
    .replace("{content}", content.slice(0, 8000));
  const maxRetries = 5;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const msg = await client.messages.create({
        model: MODEL,
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      });
      return msg.content[0].text;
    } catch (err) {
      const isRetryable = err.message && (
        err.message.includes("Connection error") ||
        err.message.includes("overloaded") ||
        err.message.includes("rate") ||
        err.message.includes("529") ||
        err.message.includes("500") ||
        err.message.includes("timeout") ||
        err.status === 429 || err.status === 529 || err.status === 500
      );
      if (isRetryable && attempt < maxRetries) {
        const wait = attempt * 15000;
        console.log(`  Retry ${attempt}/${maxRetries} after ${wait/1000}s: ${err.message}`);
        await new Promise((r) => setTimeout(r, wait));
      } else {
        throw err;
      }
    }
  }
}

function makeFrontmatter(title, wikiType, sourceRel, docDate) {
  const today = new Date().toISOString().slice(0, 10);
  return [
    "---",
    `title: "${title}"`,
    `type: ${wikiType}`,
    `date: ${docDate}`,
    `source: "${sourceRel}"`,
    "tags: []",
    "related: []",
    `created: ${today}`,
    `updated: ${today}`,
    "---",
  ].join("\n");
}

function inferDate(filename) {
  const m = filename.match(/(\d{4})/);
  return m ? `${m[1]}-01-01` : new Date().toISOString().slice(0, 10);
}

function getWikiInfo(srcPath) {
  const rel = relative(RAW_DIR, srcPath).replace(/\\/g, "/");
  if (rel.includes("letters")) return { subdir: "letters", type: "letter-summary" };
  return { subdir: "interviews", type: "interview-summary" };
}

function globMd(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => f.endsWith(".md")).sort();
}

async function processFile(srcPath, dryRun = false) {
  const { subdir, type: wikiType } = getWikiInfo(srcPath);
  const fname = basename(srcPath);
  const outPath = join(WIKI_DIR, subdir, fname);
  if (existsSync(outPath)) {
    console.log(`Skip (exists): ${fname}`);
    return;
  }
  if (dryRun) {
    console.log(`[DRY RUN] ${fname} -> wiki/${subdir}/${fname}`);
    return;
  }
  console.log(`Ingesting: ${fname}...`);
  const content = readFileSync(srcPath, "utf-8");
  const summary = await generateSummary(content);
  const title = fname.replace(/\.md$/, "");
  const sourceRel = "raw/" + relative(RAW_DIR, srcPath).replace(/\\/g, "/");
  const fm = makeFrontmatter(title, wikiType, sourceRel, inferDate(fname));
  const output = fm + "\n\n# " + title + "\n\n" + summary.trim() + "\n";
  const outDir = dirname(outPath);
  if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
  writeFileSync(outPath, output, "utf-8");
  const logLine = `- ${new Date().toISOString().slice(0, 10)} ingested: ${subdir}/${fname}\n`;
  appendFileSync(LOG_FILE, logLine, "utf-8");
  console.log(`  Done: wiki/${subdir}/${fname}`);
}

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");

  if (args.includes("--file")) {
    const idx = args.indexOf("--file");
    await processFile(resolve(args[idx + 1]), dryRun);
  } else if (args.includes("--dir")) {
    const idx = args.indexOf("--dir");
    const d = join(RAW_DIR, args[idx + 1]);
    for (const f of globMd(d)) {
      await processFile(join(d, f), dryRun);
    }
  } else if (args.includes("--all")) {
    const subs = [
      "interviews",
      "letters/berkshire",
      "letters/partnership",
      "letters/special",
    ];
    for (const sub of subs) {
      const d = join(RAW_DIR, sub);
      if (existsSync(d)) {
        for (const f of globMd(d)) {
          await processFile(join(d, f), dryRun);
        }
      }
    }
  } else {
    console.log("Usage: node ingest_node.js --all | --dry-run | --dir <sub> | --file <path>");
  }
}

main().catch((err) => {
  console.error("Fatal error:", err.message || err);
  process.exit(1);
});

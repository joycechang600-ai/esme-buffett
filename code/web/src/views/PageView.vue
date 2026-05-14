<script setup>
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MarkdownIt from 'markdown-it'

const route = useRoute()
const router = useRouter()
const md = new MarkdownIt()
const page = ref(null)
const rawContent = ref('')
const showRaw = ref(false)

const CATEGORY_LABELS = {
  concepts:'核心概念', companies:'投资公司', people:'关键人物',
  interviews:'访谈与演讲', letters:'股东信'
}

async function loadPage() {
  const { category, slug } = route.params
  const res = await fetch(`/data/pages/${category}/${slug}.md`)
  if (!res.ok) { page.value = null; return }
  const text = await res.text()
  const fm = parseFrontmatter(text)
  const body = text.split('---').slice(2).join('---').trim()
  const rendered = md.render(body).replace(
    /\[\[([^\]|]+?)(?:\|([^\]]+))?\]\]/g,
    (_, target, label) => {
      const parts = target.split('/')
      const cat = parts.length > 1 ? parts[0] : category
      const sl = parts[parts.length - 1]
      return `<a href="/page/${cat}/${sl}">${label || sl}</a>`
    }
  )
  page.value = { ...fm, body: rendered, category, slug }

  if (fm.source && (category === 'letters' || category === 'interviews')) {
    const rawPath = '/data/raw/' + fm.source.replace('raw/', '')
    const rawRes = await fetch(rawPath)
    if (rawRes.ok) {
      const rawText = await rawRes.text()
      rawContent.value = rawText
        .split('\n')
        .filter(l => !l.trim().startsWith('> **Source**') && !l.trim().startsWith('> **Type**'))
        .join('\n')
    }
  }
}

function parseFrontmatter(text) {
  if (!text.startsWith('---')) return {}
  const parts = text.split('---')
  if (parts.length < 3) return {}
  const fm = {}
  parts[1].trim().split('\n').forEach(line => {
    const [k, ...v] = line.split(':')
    if (k) fm[k.trim()] = v.join(':').trim().replace(/^"|"$/g, '')
  })
  return fm
}

watch(() => route.params, loadPage, { immediate: true })
</script>

<template>
  <div v-if="page">
    <div style="font-size:13px;color:var(--text-secondary);margin-bottom:16px;">
      <router-link to="/">首页</router-link> /
      <router-link :to="'/category/'+page.category">{{CATEGORY_LABELS[page.category]}}</router-link> /
      <span>{{page.title}}</span>
    </div>

    <div class="hero" style="margin-bottom:24px;">
      <span :class="'badge badge-'+page.category" style="margin-bottom:12px;display:inline-block;">
        {{CATEGORY_LABELS[page.category]}}
      </span>
      <h1 style="font-size:28px;color:white;margin-bottom:8px;">{{page.title}}</h1>
      <span style="font-size:13px;color:rgba(255,255,255,0.5);">{{page.date}}</span>
    </div>

    <div class="card" style="padding:32px;margin-bottom:24px;">
      <div class="wiki-body" v-html="page.body"></div>
    </div>

    <div v-if="rawContent" class="card" style="padding:0;overflow:hidden;">
      <div style="padding:16px 24px;cursor:pointer;display:flex;align-items:center;gap:8px;font-weight:600;"
        @click="showRaw=!showRaw">
        <span>{{showRaw ? '▼' : '▶'}}</span>
        <span>📄 原文全文 — {{showRaw ? '收起' : '展开阅读完整原文'}}</span>
      </div>
      <div v-if="showRaw" style="max-height:80vh;overflow-y:auto;padding:0 24px 24px;border-top:1px solid var(--border-light);">
        <pre style="white-space:pre-wrap;font-size:14px;line-height:1.8;color:var(--text-secondary);">{{rawContent}}</pre>
      </div>
    </div>
  </div>
  <div v-else class="card" style="padding:48px;text-align:center;color:var(--text-secondary);">
    页面不存在或加载失败
  </div>
</template>

<style>
.wiki-body h2 { font-size:18px; margin:24px 0 12px; padding-bottom:8px; border-bottom:1px solid var(--border-light); }
.wiki-body h3 { font-size:16px; margin:20px 0 8px; }
.wiki-body p { margin-bottom:12px; line-height:1.8; }
.wiki-body ul, .wiki-body ol { margin:8px 0 12px 20px; }
.wiki-body li { margin-bottom:4px; line-height:1.7; }
.wiki-body blockquote { border-left:3px solid var(--gold); padding:8px 16px; margin:12px 0; color:var(--text-secondary); background:var(--gold-light); border-radius:0 8px 8px 0; }
.wiki-body a { color:var(--accent); }
</style>

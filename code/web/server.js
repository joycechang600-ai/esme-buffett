// code/web/server.js
import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import Anthropic from '@anthropic-ai/sdk'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const app = express()
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : '*'
}))
app.use(express.json())

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
  baseURL: process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com',
})
const MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6'
const ACCESS_PASSWORD = process.env.ACCESS_PASSWORD || ''

const DATA_DIR = path.join(__dirname, 'public', 'data')
let wikiIndex = [], graphNodes = [], graphEdges = []
let indexByTitle = {}, neighbors = {}

function loadData() {
  try {
    wikiIndex = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'wiki-index.json'), 'utf8'))
    const graph = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'graph.json'), 'utf8'))
    graphNodes = graph.nodes
    graphEdges = graph.edges
    wikiIndex.forEach(p => { indexByTitle[p.title] = p; indexByTitle[p.slug] = p })
    graphEdges.forEach(e => {
      if (!neighbors[e.source]) neighbors[e.source] = []
      if (!neighbors[e.target]) neighbors[e.target] = []
      neighbors[e.source].push(e.target)
      neighbors[e.target].push(e.source)
    })
    console.log(`Loaded: ${wikiIndex.length} pages, ${graphNodes.length} nodes, ${graphEdges.length} edges`)
  } catch (e) {
    console.warn('Data not loaded yet:', e.message)
  }
}
loadData()

function ngrams(text, min=2, max=4) {
  const tokens = new Set()
  for (let n = min; n <= max; n++) {
    for (let i = 0; i <= text.length - n; i++) {
      tokens.add(text.slice(i, i+n))
    }
  }
  text.split(/\s+/).forEach(w => { if (w.length > 1) tokens.add(w.toLowerCase()) })
  return tokens
}

function retrieve(question) {
  const qTokens = ngrams(question)

  const scored = wikiIndex.map(page => {
    let score = 0
    const title = page.title || ''
    const summary = page.summary || ''
    const links = (page.links || []).join(' ')

    if (question.includes(title)) score += 50
    if (title.includes(question)) score += 40
    qTokens.forEach(t => {
      if (title.includes(t)) score += 8
      if (summary.includes(t)) score += 3
      if (links.includes(t)) score += 6
    })
    return { page, score }
  }).filter(x => x.score > 0).sort((a,b) => b.score - a.score)

  const top4 = scored.slice(0, 4).map(x => x.page)

  const topIds = new Set(top4.map(p => p.slug))
  const extra = []
  for (const page of top4) {
    const nbrs = neighbors[page.slug] || []
    for (const nid of nbrs) {
      if (topIds.has(nid) || extra.length >= 2) continue
      const nbPage = indexByTitle[nid]
      if (!nbPage) continue
      let nbScore = 0
      qTokens.forEach(t => {
        if ((nbPage.title||'').includes(t)) nbScore += 8
        if ((nbPage.summary||'').includes(t)) nbScore += 3
      })
      if (nbScore > 0) { extra.push(nbPage); topIds.add(nid) }
    }
    if (extra.length >= 2) break
  }

  return [...top4, ...extra]
}

function readPageContent(page) {
  try {
    const filePath = path.join(DATA_DIR, 'pages', page.path)
    const content = fs.readFileSync(filePath, 'utf8')
    return content.slice(0, 3000)
  } catch { return '' }
}

const SYSTEM_PROMPT = `你是沃伦·巴菲特本人。请用巴菲特的口吻和风格回答问题：
- 语言朴实、幽默，善用比喻和故事
- 引用具体的投资案例和历史数据
- 强调长期价值投资、安全边际、护城河等核心理念
- 适当引用查理·芒格的观点
- 回答要有深度，但不要过于学术化
- 用中文回答

以下是相关知识库内容供参考：
{context}`

app.post('/api/chat', (req, res) => {
  handleChat(req, res).catch(e => {
    console.error('Unhandled chat error:', e)
    if (!res.headersSent) {
      res.status(500).json({ error: e.message })
    }
  })
})

async function handleChat(req, res) {
  const { password, message } = req.body

  if (ACCESS_PASSWORD && password !== ACCESS_PASSWORD) {
    return res.status(401).json({ error: 'Invalid password' })
  }

  if (message === '__auth_check__') {
    return res.json({ ok: true })
  }

  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.flushHeaders()

  try {
    const pages = retrieve(message)
    const context = pages.map(p => {
      const content = readPageContent(p)
      return `### ${p.title}\n${content}`
    }).join('\n\n---\n\n')

    const systemPrompt = SYSTEM_PROMPT.replace('{context}', context)

    const stream = client.messages.stream({
      model: MODEL,
      max_tokens: 1500,
      system: systemPrompt,
      messages: [{ role: 'user', content: message }]
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`)
      }
    }

    const sources = pages.map(p => p.title)
    res.write(`data: ${JSON.stringify({ done: true, sources })}\n\n`)
  } catch (e) {
    console.error('Chat error:', e.message)
    res.write(`data: ${JSON.stringify({ text: '抱歉，出现了错误：' + e.message })}\n\n`)
    res.write(`data: ${JSON.stringify({ done: true, sources: [] })}\n\n`)
  }
  res.end()
}

app.listen(3001, () => console.log('Server running on :3001'))

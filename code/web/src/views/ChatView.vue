<script setup>
import { ref, nextTick } from 'vue'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt()
const API_BASE = import.meta.env.VITE_API_BASE || ''
const authenticated = ref(false)
const password = ref('')
const pwError = ref('')
const messages = ref([])
const inputText = ref('')
const loading = ref(false)
const messagesEl = ref(null)

async function checkPassword() {
  const res = await fetch(`${API_BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password: password.value, message: '__auth_check__' })
  })
  if (res.status === 401) { pwError.value = '密码错误，请重试'; return }
  authenticated.value = true
}

async function sendMessage() {
  const text = inputText.value.trim()
  if (!text || loading.value) return
  inputText.value = ''
  messages.value.push({ role: 'user', content: text })
  const idx = messages.value.length
  messages.value.push({ role: 'assistant', content: '', sources: [] })
  loading.value = true
  await nextTick()
  scrollToBottom()

  try {
    const res = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value, message: text })
    })
    if (!res.ok) { messages.value[idx].content = '请求失败，请重试'; loading.value = false; return }

    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop()
      for (const line of lines) {
        if (!line.startsWith('data: ')) continue
        const data = JSON.parse(line.slice(6))
        if (data.text) {
          messages.value[idx] = { ...messages.value[idx], content: messages.value[idx].content + data.text }
          scrollToBottom()
        }
        if (data.done) {
          messages.value[idx] = { ...messages.value[idx], sources: data.sources || [] }
        }
      }
    }
  } catch (e) {
    messages.value[idx].content = '网络错误，请重试'
  }
  loading.value = false
}

function scrollToBottom() {
  nextTick(() => {
    if (messagesEl.value) messagesEl.value.scrollTop = messagesEl.value.scrollHeight
  })
}

const EXAMPLES = ['巴菲特如何评估企业内在价值？', '什么是护城河？如何识别？', '巴菲特对科技股的看法是什么？']
</script>

<template>
  <div v-if="!authenticated" style="display:flex;align-items:center;justify-content:center;min-height:60vh;">
    <div class="card" style="padding:40px;width:360px;text-align:center;">
      <div style="font-size:48px;margin-bottom:16px;">🔐</div>
      <h2 style="margin-bottom:24px;">访问密码</h2>
      <input v-model="password" type="password" placeholder="请输入密码"
        style="width:100%;padding:12px 16px;border:1px solid var(--border);border-radius:var(--radius-md);font-size:16px;letter-spacing:2px;text-align:center;outline:none;margin-bottom:12px;"
        @keyup.enter="checkPassword" />
      <div v-if="pwError" style="color:#C2604A;font-size:13px;margin-bottom:12px;">{{pwError}}</div>
      <button @click="checkPassword"
        style="width:100%;padding:12px;background:var(--accent);color:white;border:none;border-radius:var(--radius-md);font-size:15px;font-weight:600;cursor:pointer;">
        确认进入
      </button>
    </div>
  </div>

  <div v-else style="display:flex;flex-direction:column;height:calc(100vh - 80px);">
    <div class="hero" style="margin-bottom:16px;flex-shrink:0;">
      <h1 style="font-size:24px;color:white;">🧑‍💼 AI 巴菲特</h1>
      <p style="color:rgba(255,255,255,0.6);margin-top:4px;font-size:13px;">基于巴菲特信件、访谈和投资思想知识库</p>
    </div>

    <div ref="messagesEl" style="flex:1;overflow-y:auto;padding:8px 0;">
      <div v-if="!messages.length" style="text-align:center;padding:48px 24px;">
        <div style="font-size:64px;margin-bottom:16px;">🎩</div>
        <p style="color:var(--text-secondary);margin-bottom:24px;">你好，我是 AI 巴菲特。有什么投资问题想聊聊？</p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
          <button v-for="ex in EXAMPLES" :key="ex"
            style="padding:8px 16px;border:1px solid var(--border);border-radius:var(--radius-pill);background:white;cursor:pointer;font-size:13px;"
            @click="inputText=ex;sendMessage()">{{ex}}</button>
        </div>
      </div>

      <div v-for="(msg, i) in messages" :key="i"
        :style="{display:'flex',justifyContent:msg.role==='user'?'flex-end':'flex-start',marginBottom:'16px',gap:'10px',alignItems:'flex-start'}">
        <div v-if="msg.role==='assistant'" style="width:32px;height:32px;border-radius:50%;background:var(--sidebar-bg);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;">🎩</div>
        <div :style="{
          maxWidth:'75%',padding:'12px 16px',borderRadius:msg.role==='user'?'18px 18px 6px 18px':'18px 18px 18px 6px',
          background:msg.role==='user'?'var(--accent)':'var(--bg-secondary)',
          color:msg.role==='user'?'white':'var(--text-primary)',
          fontSize:'14px',lineHeight:'1.7'
        }">
          <div v-if="msg.role==='assistant' && !msg.content" style="color:var(--text-tertiary);">思考中...</div>
          <div v-else-if="msg.role==='assistant'" v-html="md.render(msg.content)"></div>
          <div v-else>{{msg.content}}</div>
          <div v-if="msg.sources && msg.sources.length" style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(0,0,0,0.1);font-size:12px;color:var(--text-tertiary);">
            参考：{{msg.sources.join('、')}}
          </div>
        </div>
        <div v-if="msg.role==='user'" style="width:32px;height:32px;border-radius:50%;background:var(--accent-light);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:16px;">👤</div>
      </div>
    </div>

    <div class="card" style="padding:12px 16px;display:flex;gap:12px;align-items:center;flex-shrink:0;">
      <input v-model="inputText" placeholder="输入你的问题..."
        style="flex:1;border:none;outline:none;font-size:15px;background:transparent;"
        @keyup.enter="sendMessage" :disabled="loading" />
      <button @click="sendMessage" :disabled="loading || !inputText.trim()"
        style="padding:8px 20px;background:var(--accent);color:white;border:none;border-radius:22px;font-size:14px;font-weight:600;cursor:pointer;"
        :style="{opacity: loading || !inputText.trim() ? 0.5 : 1}">
        发送
      </button>
    </div>
  </div>
</template>

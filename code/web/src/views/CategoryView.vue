<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const allPages = ref([])
const searchQuery = ref('')

const LABELS = {
  concepts:'💡 核心概念', companies:'🏢 投资公司', people:'👤 关键人物',
  interviews:'🎤 访谈与演讲', letters:'✉️ 股东信'
}

async function loadCategory() {
  const res = await fetch('/data/wiki-index.json')
  const data = await res.json()
  allPages.value = data.filter(p => p.category === route.params.type)
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
  searchQuery.value = ''
}

const filtered = computed(() => {
  const q = searchQuery.value.toLowerCase()
  if (!q) return allPages.value
  return allPages.value.filter(p =>
    p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q)
  )
})

watch(() => route.params.type, loadCategory, { immediate: true })
</script>

<template>
  <div>
    <div class="hero">
      <h1 style="font-size:28px;color:white;">{{LABELS[route.params.type] || route.params.type}}</h1>
      <p style="color:rgba(255,255,255,0.6);margin-top:8px;">共 {{allPages.length}} 个页面</p>
    </div>

    <div class="card" style="padding:16px;margin-bottom:16px;display:flex;align-items:center;gap:10px;">
      <span>🔍</span>
      <input v-model="searchQuery" placeholder="搜索..."
        style="flex:1;border:none;outline:none;font-size:15px;background:transparent;" />
    </div>

    <div class="card" style="overflow:hidden;">
      <div v-for="item in filtered" :key="item.slug"
        style="padding:14px 20px;border-bottom:1px solid var(--border-light);cursor:pointer;display:flex;align-items:center;justify-content:space-between;"
        @click="router.push('/page/'+item.category+'/'+item.slug)">
        <div>
          <div style="font-size:15px;font-weight:500;">{{item.title}}</div>
          <div v-if="item.summary" style="font-size:13px;color:var(--text-secondary);margin-top:2px;">{{item.summary.slice(0,80)}}</div>
        </div>
        <span style="font-size:12px;color:var(--text-tertiary);flex-shrink:0;margin-left:16px;">{{item.date}}</span>
      </div>
      <div v-if="!filtered.length" style="padding:48px;text-align:center;color:var(--text-secondary);">无结果</div>
    </div>
  </div>
</template>

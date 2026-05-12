<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import * as d3 from 'd3'

const router = useRouter()
const wikiIndex = ref([])
const graphData = ref({ nodes: [], edges: [] })
const searchQuery = ref('')
const searchResults = ref([])

onMounted(async () => {
  const [idx, graph] = await Promise.all([
    fetch('/data/wiki-index.json').then(r => r.json()),
    fetch('/data/graph.json').then(r => r.json()),
  ])
  wikiIndex.value = idx
  graphData.value = graph
  drawMiniGraph()
})

function doSearch() {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) { searchResults.value = []; return }
  searchResults.value = wikiIndex.value
    .filter(p => p.title.toLowerCase().includes(q) || p.summary.toLowerCase().includes(q))
    .slice(0, 10)
}

function goPage(item) {
  router.push(`/page/${item.category}/${item.slug}`)
}

const stats = computed(() => ({
  letters: wikiIndex.value.filter(p => p.category === 'letters').length,
  concepts: wikiIndex.value.filter(p => p.category === 'concepts').length,
  companies: wikiIndex.value.filter(p => p.category === 'companies').length,
  interviews: wikiIndex.value.filter(p => p.category === 'interviews').length,
}))

const topConcepts = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'concepts') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1]).slice(0, 15)
    .map(([id, count]) => {
      const node = graphData.value.nodes.find(n => n.id === id)
      return { id, title: node ? node.title : id, count }
    })
})

const topCompanies = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'companies') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1]).slice(0, 15)
    .map(([id, count]) => {
      const node = graphData.value.nodes.find(n => n.id === id)
      return { id, title: node ? node.title : id, count }
    })
})

const people = computed(() => {
  const counts = {}
  graphData.value.edges.forEach(e => {
    const node = graphData.value.nodes.find(n => n.id === e.target)
    if (node && node.category === 'people') {
      counts[e.target] = (counts[e.target] || 0) + 1
    }
  })
  return wikiIndex.value
    .filter(p => p.category === 'people')
    .map(p => ({ ...p, count: counts[p.slug] || 0 }))
})

const timelineItems = computed(() => {
  return wikiIndex.value
    .filter(p => p.date && ['letters','interviews'].includes(p.category))
    .map(p => ({ ...p, year: parseInt(p.date.slice(0,4)) }))
    .filter(p => p.year >= 1956 && p.year <= 2025)
})

const COLORS = { letters: '#C2604A', interviews: '#7E5FAD', concepts: '#3B7DD8', companies: '#47956A' }

function getLetterSubtype(item) {
  if (item.source && item.source.includes('partnership')) return '#3B7DD8'
  if (item.source && item.source.includes('special')) return '#C5961B'
  return '#47956A'
}

function drawMiniGraph() {
  const el = document.getElementById('mini-graph')
  if (!el || !graphData.value.nodes.length) return
  const W = 240, H = 150
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H)
  const sample = graphData.value.nodes.slice(0, 40)
  const sampleIds = new Set(sample.map(n => n.id))
  const links = graphData.value.edges
    .filter(e => sampleIds.has(e.source) && sampleIds.has(e.target))
    .slice(0, 60)
  const colorMap = { concepts:'#3B7DD8', companies:'#47956A', people:'#C5961B', interviews:'#7E5FAD', letters:'#C2604A' }
  const sim = d3.forceSimulation(sample)
    .force('link', d3.forceLink(links).id(d => d.id).distance(20))
    .force('charge', d3.forceManyBody().strength(-30))
    .force('center', d3.forceCenter(W/2, H/2))
  const link = svg.append('g').selectAll('line').data(links).join('line')
    .attr('stroke', 'rgba(255,255,255,0.3)').attr('stroke-width', 0.5)
  const node = svg.append('g').selectAll('circle').data(sample).join('circle')
    .attr('r', 4).attr('fill', d => colorMap[d.category] || '#888')
    .attr('stroke', 'white').attr('stroke-width', 1)
  sim.on('tick', () => {
    link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y)
        .attr('x2',d=>d.target.x).attr('y2',d=>d.target.y)
    node.attr('cx',d=>d.x).attr('cy',d=>d.y)
  })
  setTimeout(() => sim.stop(), 4000)
}

function personInitial(name) { return name ? name[0] : '?' }
const personColors = ['#3B7DD8','#47956A','#C5961B','#7E5FAD','#C2604A','#2B8A8A','#8A2B6B']
</script>

<template>
  <div>
    <!-- Hero -->
    <div class="hero" style="display:flex;align-items:center;justify-content:space-between;gap:24px;">
      <div>
        <h1 style="font-size:24px;color:white;margin-bottom:8px;">巴菲特投资思想知识库</h1>
        <p style="font-size:13px;color:rgba(255,255,255,0.6);margin-bottom:20px;">基于 LLM Wiki 模式的预编译知识图谱</p>
        <div style="display:flex;gap:12px;">
          <router-link to="/chat" style="background:#C5961B;color:#1a1a1a;padding:10px 20px;border-radius:22px;font-weight:700;font-size:14px;text-decoration:none;">🧑‍💼 问 AI 巴菲特</router-link>
          <router-link to="/graph" style="background:rgba(255,255,255,0.12);color:white;border:1px solid rgba(255,255,255,0.3);padding:10px 20px;border-radius:22px;font-size:14px;text-decoration:none;">🕸️ 探索知识图谱</router-link>
        </div>
      </div>
      <div id="mini-graph" style="width:240px;height:150px;flex-shrink:0;"></div>
    </div>

    <!-- 统计卡片 -->
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:24px;">
      <div v-for="(s,i) in [
        {label:'股东信',val:stats.letters,color:'#C2604A',emoji:'✉️'},
        {label:'核心概念',val:stats.concepts,color:'#3B7DD8',emoji:'💡'},
        {label:'投资公司',val:stats.companies,color:'#47956A',emoji:'🏢'},
        {label:'访谈演讲',val:stats.interviews,color:'#7E5FAD',emoji:'🎤'},
      ]" :key="i" class="card" style="padding:20px;cursor:pointer;position:relative;overflow:hidden;"
        @click="router.push('/category/'+['letters','concepts','companies','interviews'][i])">
        <div :style="{position:'absolute',top:0,left:0,right:0,height:'3px',background:s.color}"></div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
          <span style="font-size:24px;">{{s.emoji}}</span>
          <span style="font-size:28px;font-weight:700;">{{s.val}}</span>
        </div>
        <div style="font-size:13px;color:var(--text-secondary);">{{s.label}}</div>
      </div>
    </div>

    <!-- 搜索 -->
    <div class="card" style="padding:16px;margin-bottom:24px;position:relative;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-size:18px;">🔍</span>
        <input v-model="searchQuery" @input="doSearch" placeholder="搜索知识库..."
          style="flex:1;border:none;outline:none;font-size:15px;background:transparent;" />
      </div>
      <div v-if="searchResults.length" style="margin-top:12px;border-top:1px solid var(--border-light);padding-top:12px;">
        <div v-for="r in searchResults" :key="r.slug"
          style="padding:8px;border-radius:8px;cursor:pointer;display:flex;align-items:center;gap:10px;"
          @click="goPage(r)">
          <span :class="'badge badge-'+r.category">{{r.category}}</span>
          <span style="font-size:14px;">{{r.title}}</span>
          <span style="font-size:12px;color:var(--text-tertiary);margin-left:auto;">{{r.date}}</span>
        </div>
      </div>
    </div>

    <!-- TOP 15 概念 -->
    <div style="background:#F7F3EC;border-radius:16px;padding:28px;margin-bottom:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
        <h2 style="font-size:22px;color:#8B6914;">核心投资概念</h2>
        <span style="font-size:13px;color:var(--text-tertiary);">TOP 15</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <div v-for="c in topConcepts" :key="c.id"
          style="background:white;border:1px solid #E0DCD5;border-radius:22px;padding:6px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;"
          @click="router.push('/page/concepts/'+c.id)">
          <span style="font-size:14px;font-weight:500;">{{c.title}}</span>
          <span style="background:#B8922A;color:white;border-radius:11px;height:22px;padding:0 8px;font-size:12px;display:flex;align-items:center;">{{c.count}}</span>
        </div>
      </div>
    </div>

    <!-- TOP 15 公司 -->
    <div style="background:#F0F4EF;border-radius:16px;padding:28px;margin-bottom:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
        <h2 style="font-size:22px;color:#3D7A52;">重要投资公司</h2>
        <span style="font-size:13px;color:var(--text-tertiary);">TOP 15</span>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;">
        <div v-for="c in topCompanies" :key="c.id"
          style="background:white;border:1px solid #E0DCD5;border-radius:22px;padding:6px 14px;display:flex;align-items:center;gap:8px;cursor:pointer;"
          @click="router.push('/page/companies/'+c.id)">
          <span style="font-size:14px;font-weight:500;">{{c.title}}</span>
          <span style="background:#47956A;color:white;border-radius:11px;height:22px;padding:0 8px;font-size:12px;display:flex;align-items:center;">{{c.count}}</span>
        </div>
      </div>
    </div>

    <!-- 关键人物 + 时间线 -->
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:24px;margin-bottom:24px;">
      <div class="card" style="padding:24px;">
        <h3 style="margin-bottom:16px;">👤 关键人物</h3>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:12px;">
          <div v-for="(p,i) in people" :key="p.slug"
            style="text-align:center;padding:12px 8px;border-radius:8px;cursor:pointer;"
            @click="router.push('/page/people/'+p.slug)">
            <div :style="{width:'48px',height:'48px',borderRadius:'50%',background:personColors[i%7],color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'20px',fontWeight:'700',margin:'0 auto 8px'}">
              {{personInitial(p.title)}}
            </div>
            <div style="font-size:13px;font-weight:700;">{{p.title}}</div>
            <div style="font-size:11px;color:var(--text-tertiary);">{{p.count}} 引用</div>
          </div>
        </div>
      </div>

      <div class="card" style="padding:24px;">
        <h3 style="margin-bottom:16px;">📅 时间线（1956-2025）</h3>
        <div style="position:relative;height:80px;margin-bottom:12px;">
          <div style="position:absolute;top:50%;left:0;right:0;height:2px;background:var(--border);"></div>
          <div v-for="item in timelineItems" :key="item.slug"
            :style="{
              position:'absolute',
              left: ((item.year-1956)/(2025-1956)*100)+'%',
              top:'50%',transform:'translate(-50%,-50%)',
              width:'8px',height:'8px',borderRadius:'50%',
              background: item.category==='letters' ? getLetterSubtype(item) : COLORS[item.category],
              cursor:'pointer',zIndex:1
            }"
            :title="item.title+' ('+item.year+')'"
            @click="router.push('/page/'+item.category+'/'+item.slug)">
          </div>
        </div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;">
          <span v-for="(color,label) in {'合伙人信':'#3B7DD8','伯克希尔信':'#47956A','访谈':'#7E5FAD','特别信':'#C5961B'}" :key="label"
            style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--text-secondary);">
            <span :style="{width:'8px',height:'8px',borderRadius:'50%',background:color,display:'inline-block'}"></span>
            {{label}}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import * as d3 from 'd3'

const router = useRouter()
const svgRef = ref(null)
const stats = ref({ nodes: 0, edges: 0 })
let simulation = null

const COLOR = {
  concepts:'#3B7DD8', companies:'#47956A', people:'#C5961B',
  interviews:'#7E5FAD', letters:'#C2604A', other:'#888'
}

onMounted(async () => {
  const { nodes, edges } = await fetch('/data/graph.json').then(r => r.json())
  const nodeIds = new Set(nodes.map(n => n.id))
  const validEdges = edges.filter(e => nodeIds.has(e.source) && nodeIds.has(e.target))
  stats.value = { nodes: nodes.length, edges: validEdges.length }
  drawGraph(nodes, validEdges)
})

onUnmounted(() => { if (simulation) simulation.stop() })

function drawGraph(nodes, edges) {
  const el = svgRef.value
  if (!el) return
  const W = el.clientWidth, H = el.clientHeight

  // compute degree for each node
  const degree = {}
  nodes.forEach(n => { degree[n.id] = 0 })
  edges.forEach(e => {
    degree[e.source] = (degree[e.source] || 0) + 1
    degree[e.target] = (degree[e.target] || 0) + 1
  })

  // top 30 nodes by degree get permanent labels
  const labelCategories = new Set(['concepts', 'companies', 'people'])
  const ranked = nodes
    .filter(n => labelCategories.has(n.category))
    .sort((a, b) => (degree[b.id] || 0) - (degree[a.id] || 0))
  const topIds = new Set(ranked.slice(0, 30).map(n => n.id))

  const radius = d => {
    if (d.category === 'other') return 3
    const deg = degree[d.id] || 0
    return Math.max(4, Math.min(16, 4 + deg * 0.4))
  }

  const svg = d3.select(el)
  svg.selectAll('*').remove()

  const g = svg.append('g')

  svg.call(d3.zoom().scaleExtent([0.2, 5]).on('zoom', e => g.attr('transform', e.transform)))

  const link = g.append('g').selectAll('line').data(edges).join('line')
    .attr('stroke', '#D1D1D6').attr('stroke-width', 0.4).attr('stroke-opacity', 0.6)

  // hover label (shown on mouseover for non-top nodes)
  const tooltip = g.append('text')
    .attr('font-size', 11).attr('fill', '#333').attr('text-anchor', 'middle')
    .attr('pointer-events', 'none').attr('dy', -4)
    .style('font-weight', '600').style('display', 'none')

  const node = g.append('g').selectAll('circle').data(nodes).join('circle')
    .attr('r', radius)
    .attr('fill', d => COLOR[d.category] || COLOR.other)
    .attr('stroke', 'white').attr('stroke-width', 1.5)
    .style('cursor', 'pointer')
    .on('click', (e, d) => { e.stopPropagation(); router.push('/page/'+d.category+'/'+d.id) })
    .on('mouseover', (e, d) => {
      if (!topIds.has(d.id)) {
        tooltip.style('display', null).text(d.title).attr('x', d.x).attr('y', d.y)
      }
      d3.select(e.currentTarget).attr('stroke', '#333').attr('stroke-width', 2)
    })
    .on('mouseout', (e, d) => {
      tooltip.style('display', 'none')
      d3.select(e.currentTarget).attr('stroke', 'white').attr('stroke-width', 1.5)
    })
    .call(d3.drag()
      .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx=d.x; d.fy=d.y })
      .on('drag', (e, d) => { d.fx=e.x; d.fy=e.y })
      .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx=null; d.fy=null })
    )

  // permanent labels only for top 30 nodes
  const label = g.append('g').selectAll('text').data(ranked.slice(0, 30)).join('text')
    .text(d => d.title.slice(0, 10))
    .attr('font-size', 10).attr('fill', '#444').attr('text-anchor', 'middle')
    .attr('dy', d => radius(d) + 11)
    .style('pointer-events', 'none').style('font-weight', '500')

  const outerCategories = new Set(['letters', 'interviews'])
  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(edges).id(d => d.id).distance(50))
    .force('charge', d3.forceManyBody().strength(-120))
    .force('center', d3.forceCenter(W/2, H/2))
    .force('collision', d3.forceCollide(d => radius(d) + 4))
    .force('radial', d3.forceRadial(d => outerCategories.has(d.category) ? Math.min(W, H) * 0.42 : 0, W/2, H/2).strength(d => outerCategories.has(d.category) ? 0.15 : 0))
    .on('tick', () => {
      link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y)
          .attr('x2',d=>d.target.x).attr('y2',d=>d.target.y)
      node.attr('cx',d=>d.x).attr('cy',d=>d.y)
      label.attr('x',d=>d.x).attr('y',d=>d.y)
      if (tooltip.style('display') !== 'none') {
        const td = tooltip.datum()
        if (td) tooltip.attr('x', td.x).attr('y', td.y)
      }
    })
}
</script>

<template>
  <div>
    <div class="hero" style="margin-bottom:16px;">
      <h1 style="font-size:24px;color:white;margin-bottom:8px;">🕸️ 知识图谱</h1>
      <p style="color:rgba(255,255,255,0.6);">{{stats.nodes}} 节点 · {{stats.edges}} 条连接</p>
    </div>

    <div style="display:flex;gap:16px;margin-bottom:16px;flex-wrap:wrap;align-items:center;">
      <span v-for="(color,label) in {'概念':'#3B7DD8','公司':'#47956A','人物':'#C5961B','访谈':'#7E5FAD','股东信':'#C2604A'}" :key="label"
        style="display:flex;align-items:center;gap:6px;font-size:13px;">
        <span :style="{width:'10px',height:'10px',borderRadius:'50%',background:color,display:'inline-block'}"></span>
        {{label}}
      </span>
      <span style="font-size:12px;color:rgba(255,255,255,0.4);margin-left:8px;">滚轮缩放 · 拖拽移动 · 点击节点查看详情</span>
    </div>

    <div class="card" style="overflow:hidden;">
      <svg ref="svgRef" style="width:100%;height:calc(100vh - 200px);display:block;"></svg>
    </div>
  </div>
</template>

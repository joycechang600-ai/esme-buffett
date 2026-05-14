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
  stats.value = { nodes: nodes.length, edges: edges.length }
  drawGraph(nodes, edges)
})

onUnmounted(() => { if (simulation) simulation.stop() })

function drawGraph(nodes, edges) {
  const el = svgRef.value
  if (!el) return
  const W = el.clientWidth, H = el.clientHeight

  const svg = d3.select(el)
  svg.selectAll('*').remove()

  const g = svg.append('g')

  svg.call(d3.zoom().scaleExtent([0.2, 5]).on('zoom', e => g.attr('transform', e.transform)))

  const link = g.append('g').selectAll('line').data(edges).join('line')
    .attr('stroke', '#E5E5EA').attr('stroke-width', 0.5)

  const node = g.append('g').selectAll('circle').data(nodes).join('circle')
    .attr('r', d => d.category === 'other' ? 3 : 6)
    .attr('fill', d => COLOR[d.category] || COLOR.other)
    .attr('stroke', 'white').attr('stroke-width', 1.5)
    .style('cursor', 'pointer')
    .on('click', (e, d) => { e.stopPropagation(); router.push('/page/'+d.category+'/'+d.id) })
    .call(d3.drag()
      .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx=d.x; d.fy=d.y })
      .on('drag', (e, d) => { d.fx=e.x; d.fy=e.y })
      .on('end', (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx=null; d.fy=null })
    )

  const label = g.append('g').selectAll('text').data(nodes.filter(n => n.category !== 'other')).join('text')
    .text(d => d.title.slice(0, 8))
    .attr('font-size', 9).attr('fill', '#888').attr('text-anchor', 'middle').attr('dy', 16)
    .style('pointer-events', 'none')

  simulation = d3.forceSimulation(nodes)
    .force('link', d3.forceLink(edges).id(d => d.id).distance(40))
    .force('charge', d3.forceManyBody().strength(-60))
    .force('center', d3.forceCenter(W/2, H/2))
    .force('collision', d3.forceCollide(8))
    .on('tick', () => {
      link.attr('x1',d=>d.source.x).attr('y1',d=>d.source.y)
          .attr('x2',d=>d.target.x).attr('y2',d=>d.target.y)
      node.attr('cx',d=>d.x).attr('cy',d=>d.y)
      label.attr('x',d=>d.x).attr('y',d=>d.y)
    })
}
</script>

<template>
  <div>
    <div class="hero" style="margin-bottom:16px;">
      <h1 style="font-size:24px;color:white;margin-bottom:8px;">🕸️ 知识图谱</h1>
      <p style="color:rgba(255,255,255,0.6);">{{stats.nodes}} 节点 · {{stats.edges}} 条连接</p>
    </div>

    <div style="display:flex;gap:16px;margin-bottom:16px;flex-wrap:wrap;">
      <span v-for="(color,label) in {'概念':'#3B7DD8','公司':'#47956A','人物':'#C5961B','访谈':'#7E5FAD'}" :key="label"
        style="display:flex;align-items:center;gap:6px;font-size:13px;">
        <span :style="{width:'10px',height:'10px',borderRadius:'50%',background:color,display:'inline-block'}"></span>
        {{label}}
      </span>
    </div>

    <div class="card" style="overflow:hidden;">
      <svg ref="svgRef" style="width:100%;height:calc(100vh - 200px);display:block;"></svg>
    </div>
  </div>
</template>

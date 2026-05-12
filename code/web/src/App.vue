<template>
  <div class="layout">
    <nav class="sidebar">
      <div class="sidebar-logo">🎩 Esme-巴菲特知识库</div>
      <div class="sidebar-nav">
        <router-link to="/" class="nav-item">🏠 知识库首页</router-link>
        <div class="nav-label">索引</div>
        <router-link to="/category/concepts" class="nav-item">💡 核心概念 <span class="nav-count">49</span></router-link>
        <router-link to="/category/companies" class="nav-item">🏢 投资公司 <span class="nav-count">61</span></router-link>
        <router-link to="/category/people" class="nav-item">👤 关键人物 <span class="nav-count">7</span></router-link>
        <div class="nav-label">来源</div>
        <router-link to="/category/interviews" class="nav-item">🎤 访谈与演讲 <span class="nav-count">27</span></router-link>
        <router-link to="/category/letters" class="nav-item">✉️ 股东信 <span class="nav-count">98</span></router-link>
        <div class="nav-label">工具</div>
        <router-link to="/graph" class="nav-item">🕸️ 知识图谱</router-link>
      </div>
      <router-link to="/chat" class="sidebar-chat-btn">
        🧑‍💼 AI 巴菲特 <span class="new-badge">NEW</span>
      </router-link>
    </nav>
    <main class="main-content"><router-view /></main>
  </div>
</template>

<style scoped>
.layout{display:flex;min-height:100vh;}
.sidebar{width:var(--sidebar-width);background:var(--sidebar-bg);position:fixed;top:0;left:0;height:100vh;display:flex;flex-direction:column;border-right:1px solid var(--sidebar-border);overflow-y:auto;scrollbar-width:thin;scrollbar-color:#3a3f55 transparent;}
.sidebar-logo{padding:20px 16px 16px;color:white;font-size:16px;font-weight:700;border-bottom:1px solid var(--sidebar-border);}
.sidebar-nav{flex:1;padding:12px 8px;}
.nav-item{display:flex;align-items:center;justify-content:space-between;padding:8px 10px;border-radius:var(--radius-sm);color:var(--sidebar-text);font-size:14px;text-decoration:none;margin-bottom:2px;}
.nav-item:hover{background:var(--sidebar-hover);text-decoration:none;}
.nav-item.router-link-active{background:var(--sidebar-active-bg);color:var(--sidebar-active);}
.nav-label{font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:var(--sidebar-text-secondary);padding:12px 10px 4px;}
.nav-count{background:rgba(255,255,255,0.1);color:var(--sidebar-text-secondary);border-radius:10px;padding:1px 7px;font-size:12px;}
.sidebar-chat-btn{margin:8px;padding:12px 16px;border-radius:var(--radius-md);background:linear-gradient(135deg,#B8922A,#C5961B);color:#1a1a1a;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:space-between;text-decoration:none;}
.sidebar-chat-btn:hover{opacity:0.9;text-decoration:none;}
.new-badge{background:var(--accent);color:white;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:700;}
.main-content{margin-left:var(--sidebar-width);flex:1;padding:24px;min-height:100vh;}
</style>

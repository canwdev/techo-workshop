<script setup lang="ts">
import { ref } from 'vue'

const paperLabel = ref('A5 · 148 × 210 mm')
const templateLabel = ref('普通线条内页')
</script>

<template>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">手</span>
        <div class="brand-text">
          <strong>手账工作室</strong>
          <span>Techō Workshop</span>
        </div>
      </div>

      <div class="topbar-actions">
        <button class="btn btn-ghost" disabled>预览打印</button>
        <button class="btn btn-solid" disabled>导出 PDF</button>
      </div>
    </header>

    <div class="workspace">
      <aside class="sidebar">
        <section class="panel">
          <div class="panel-title">纸张</div>
          <div class="field-value">{{ paperLabel }}</div>
        </section>
        <section class="panel">
          <div class="panel-title">模版</div>
          <div class="field-value">{{ templateLabel }}</div>
        </section>
      </aside>

      <main class="stage">
        <div class="stage-inner">
          <div class="page-placeholder">
            <span>A5 · 148 × 210 mm</span>
          </div>
        </div>
        <div class="stage-footer">脚手架已就绪 · 等待实施方案确认</div>
      </main>

      <aside class="inspector">
        <section class="panel">
          <div class="panel-title">参数</div>
          <p class="hint">参数面板将根据模版声明的 schema 自动生成。</p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.topbar {
  height: var(--topbar-h);
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  border-bottom: 1px solid var(--c-border);
  background: var(--c-surface);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-mark {
  width: 28px;
  height: 28px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: var(--c-ink);
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.25;
}

.brand-text strong {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-text span {
  font-size: 10px;
  color: var(--c-ink-3);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.topbar-actions {
  display: flex;
  gap: 8px;
}

.btn {
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--c-border-strong);
  background: var(--c-surface);
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    opacity 0.15s ease;
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-solid {
  background: var(--c-ink);
  border-color: var(--c-ink);
  color: #fff;
}

.workspace {
  flex: 1;
  display: grid;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr) var(--inspector-w);
  min-height: 0;
}

.sidebar,
.inspector {
  overflow-y: auto;
  background: var(--c-surface);
  padding: 4px 0;
}

.sidebar {
  border-right: 1px solid var(--c-border);
}

.inspector {
  border-left: 1px solid var(--c-border);
}

.panel {
  padding: 14px 16px;
  border-bottom: 1px solid var(--c-border);
}

.field-value {
  margin-top: 8px;
  padding: 7px 10px;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  background: var(--c-bg);
  font-size: 12px;
  color: var(--c-ink-2);
}

.hint {
  margin-top: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--c-ink-3);
}

.stage {
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: var(--c-bg);
  background-image: radial-gradient(#dcd8d0 0.5px, transparent 0.5px);
  background-size: 16px 16px;
}

.stage-inner {
  flex: 1;
  min-height: 0;
  display: grid;
  place-items: center;
  padding: 32px;
}

.page-placeholder {
  width: 210px;
  height: 297px;
  background: var(--c-surface);
  box-shadow: var(--shadow-soft);
  border-radius: 2px;
  display: grid;
  place-items: center;
  color: var(--c-ink-3);
  font-family: var(--font-num);
  font-size: 11px;
}

.stage-footer {
  flex: 0 0 auto;
  height: 36px;
  display: grid;
  place-items: center;
  font-size: 11px;
  color: var(--c-ink-3);
  border-top: 1px solid var(--c-border);
}
</style>

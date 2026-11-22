<script setup lang="ts">
import TopBar from '@/components/layout/TopBar.vue'
import Inspector from '@/components/panel/Inspector.vue'
import PaperPanel from '@/components/panel/PaperPanel.vue'
import TemplatePanel from '@/components/panel/TemplatePanel.vue'
import PreviewStage from '@/components/preview/PreviewStage.vue'
</script>

<template>
  <div class="app">
    <TopBar />
    <div class="workspace">
      <aside class="sidebar">
        <PaperPanel />
        <TemplatePanel />
      </aside>
      <PreviewStage />
      <Inspector />
    </div>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.workspace {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: var(--sidebar-w) minmax(0, 1fr) var(--inspector-w);
}

.sidebar {
  overflow-y: auto;
  border-right: 1px solid var(--c-border);
  background: var(--c-surface);
}
</style>

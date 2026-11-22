<script setup lang="ts">
import { useDocument } from '@/composables/useDocument'
import { templateGroups } from '@/templates/registry'

const { settings, selectTemplate } = useDocument()
const groups = templateGroups()

function isActive(id: string) {
  return settings.value.templateId === id
}
</script>

<template>
  <section class="panel">
    <header class="panel-head">
      <span class="panel-title">模版</span>
    </header>

    <div v-for="g in groups" :key="g.group" class="group">
      <div class="group-label">{{ g.group }}</div>
      <button
        v-for="t in g.items"
        :key="t.id"
        type="button"
        class="item"
        :class="{ active: isActive(t.id) }"
        @click="selectTemplate(t.id)"
      >
        <span class="item-name">
          {{ t.name }}
          <span v-if="t.spread" class="tag">双页</span>
        </span>
        <span class="item-desc">{{ t.description }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.panel {
  padding: 14px 16px 18px;
}

.panel-head {
  margin-bottom: 10px;
}

.group + .group {
  margin-top: 14px;
}

.group-label {
  font-size: 10px;
  letter-spacing: 0.06em;
  color: var(--c-ink-3);
  margin-bottom: 6px;
}

.item {
  display: flex;
  flex-direction: column;
  gap: 3px;
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  margin-bottom: 6px;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  cursor: pointer;
  transition:
    border-color 0.12s ease,
    background 0.12s ease;
}

.item:hover {
  border-color: var(--c-border-strong);
}

.item.active {
  border-color: var(--c-ink);
  background: var(--c-bg);
}

.item-name {
  font-size: 12.5px;
  color: var(--c-ink);
  display: flex;
  align-items: center;
  gap: 6px;
}

.item.active .item-name {
  font-weight: 600;
}

.tag {
  font-size: 9px;
  padding: 1px 4px;
  border-radius: 3px;
  background: var(--c-accent-soft);
  color: var(--c-accent);
  line-height: 1.4;
}

.item-desc {
  font-size: 10.5px;
  line-height: 1.45;
  color: var(--c-ink-3);
}
</style>

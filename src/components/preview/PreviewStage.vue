<script setup lang="ts">
import SheetView from './SheetView.vue'
import { useDocument } from '@/composables/useDocument'
import { clamp, fmtNum } from '@/core/units'
import { findPaper } from '@/data/papers'

const { sheets, template, params, settings, pageTotal, paperSize } = useDocument()

const scroller = ref<HTMLDivElement | null>(null)
const viewport = ref({ width: 900, height: 700 })
const zoom = ref(1)

useResizeObserver(scroller, (entries) => {
  const rect = entries[0]?.contentRect
  if (rect && rect.width > 0 && rect.height > 0) {
    viewport.value = { width: rect.width, height: rect.height }
  }
})

/** 同时按宽高适配：一张纸完整落在视口里 */
const baseScale = computed(() => {
  const maxW = sheets.value.reduce((m, s) => Math.max(m, s.sheet.size.width), 1)
  const maxH = sheets.value.reduce((m, s) => Math.max(m, s.sheet.size.height), 1)
  const byWidth = (viewport.value.width - 96) / maxW
  const byHeight = (viewport.value.height - 96) / maxH
  return clamp(Math.min(byWidth, byHeight), 0.4, 6)
})

const displayScale = computed(() => baseScale.value * zoom.value)

const renderScale = computed(() => {
  const dpr = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
  return clamp(displayScale.value * dpr, 2.5, 8)
})

const paperName = computed(() => findPaper(settings.value.paperId)?.name ?? '自定义')

function zoomBy(delta: number): void {
  zoom.value = clamp(Math.round((zoom.value + delta) * 100) / 100, 0.4, 3)
}

function labelOf(meta: { year: number; month: number; day: number }, index: number): string {
  switch (template.value.dateMode) {
    case 'month':
      return `${meta.year} 年 ${meta.month} 月`
    case 'year':
      return `${meta.year} 年`
    case 'week':
      return `${meta.month} 月 ${meta.day} 日 那周`
    case 'day':
      return `${meta.month} 月 ${meta.day} 日`
    default:
      return `第 ${index + 1} 张`
  }
}
</script>

<template>
  <main class="stage">
    <div ref="scroller" class="scroller">
      <div class="sheets">
        <div v-for="(item, i) in sheets" :key="item.key" class="sheet-block">
          <SheetView
            :sheet="item.sheet"
            :template="template"
            :params="params"
            :meta="item.meta"
            :page-number="item.pageNumber"
            :scale="renderScale"
            :css-width="item.sheet.size.width * displayScale"
            :guides="settings.showGuides"
          />
          <div class="sheet-caption">
            <span>{{ labelOf(item.meta, i) }}</span>
            <span class="sep">·</span>
            <span class="mono">P{{ item.pageNumber }}{{ template.spread ? `–${item.pageNumber + 1}` : '' }}</span>
          </div>
        </div>
      </div>
    </div>

    <footer class="toolbar">
      <div class="tool-left">
        <span>{{ paperName }}</span>
        <span class="sep">·</span>
        <span class="mono">{{ fmtNum(paperSize.width) }} × {{ fmtNum(paperSize.height) }} mm</span>
        <span class="sep">·</span>
        <span>共 {{ pageTotal }} 页</span>
      </div>

      <div class="tool-right">
        <label class="guide-toggle" title="预览辅助线：内容区边界与跨页中缝，不会出现在导出文件里">
          <el-switch v-model="settings.showGuides" size="small" />
          <span>辅助线</span>
        </label>

        <div class="zoom">
          <button type="button" class="zbtn" title="缩小" @click="zoomBy(-0.25)">−</button>
          <span class="zval">{{ Math.round(zoom * 100) }}%</span>
          <button type="button" class="zbtn" title="放大" @click="zoomBy(0.25)">+</button>
          <button type="button" class="fit" @click="zoom = 1">适应</button>
        </div>
      </div>
    </footer>
  </main>
</template>

<style scoped>
.stage {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  background: var(--c-bg);
  background-image: radial-gradient(#dcd8d0 0.5px, transparent 0.5px);
  background-size: 16px 16px;
}

.scroller {
  flex: 1;
  min-height: 0;
  overflow: auto;
}

.sheets {
  min-width: max-content;
  padding: 32px 48px 56px;
}

.sheet-block {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  width: fit-content;
  margin: 0 auto 26px;
}

.sheet-caption {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 10.5px;
  color: var(--c-ink-3);
}

.sep {
  opacity: 0.5;
}

.mono {
  font-family: var(--font-num);
}

.toolbar {
  flex: 0 0 auto;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 14px;
  border-top: 1px solid var(--c-border);
  background: var(--c-surface);
  font-size: 11px;
  color: var(--c-ink-3);
}

.tool-left,
.tool-right {
  display: flex;
  align-items: center;
  gap: 6px;
}

.guide-toggle {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-right: 10px;
  cursor: pointer;
}

.zoom {
  display: flex;
  align-items: center;
  gap: 2px;
}

.zbtn,
.fit {
  border: 0;
  background: transparent;
  color: var(--c-ink-2);
  cursor: pointer;
  height: 20px;
  border-radius: 3px;
  padding: 0 5px;
  font-size: 12px;
  line-height: 1;
}

.zbtn:hover,
.fit:hover {
  background: var(--c-bg-sunken);
}

.zval {
  font-family: var(--font-num);
  font-size: 10.5px;
  min-width: 34px;
  text-align: center;
  color: var(--c-ink-2);
}

.fit {
  font-size: 10.5px;
  margin-left: 4px;
}
</style>

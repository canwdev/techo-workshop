<script setup lang="ts">
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useDocument } from '@/composables/useDocument'
import { CUSTOM_PAPER_ID, findPaper, groupedPapers } from '@/data/papers'
import { fmtNum, fmtSize } from '@/core/units'

const { settings, paperSize, template } = useDocument()

const groups = groupedPapers()

const orientationOptions = [
  { label: '竖', value: 'portrait' },
  { label: '横', value: 'landscape' },
]

const bindingOptions = [
  { label: '左', value: 'left' },
  { label: '右', value: 'right' },
]

/** 展开成两页时装订线固定在中缝，单页且装订线为 0 时也没有意义 */
const showBindingSide = computed(() => !template.value.spread && settings.value.gutter > 0)

const sizeHint = computed(() => {
  const p = findPaper(settings.value.paperId)
  if (settings.value.paperId === CUSTOM_PAPER_ID) return '自定义尺寸'
  return p?.note || ' '
})

const spreadWidth = computed(() => fmtNum(paperSize.value.width * 2))
</script>

<template>
  <section class="panel">
    <header class="panel-head">
      <span class="panel-title">纸张</span>
      <span class="panel-meta">{{ fmtSize(paperSize) }}</span>
    </header>

    <el-select v-model="settings.paperId" size="small" class="full" filterable>
      <el-option-group v-for="g in groups" :key="g.group" :label="g.group">
        <el-option v-for="p in g.items" :key="p.id" :label="p.name" :value="p.id">
          <span class="opt-name">{{ p.name }}</span>
          <span class="opt-size">{{ fmtNum(p.width) }} × {{ fmtNum(p.height) }}</span>
        </el-option>
      </el-option-group>
      <el-option label="自定义…" :value="CUSTOM_PAPER_ID" />
    </el-select>

    <p class="note">{{ sizeHint }}</p>

    <div v-if="settings.paperId === CUSTOM_PAPER_ID" class="custom">
      <el-input-number
        v-model="settings.customWidth"
        :min="40"
        :max="500"
        :controls="false"
        size="small"
        class="dim"
      />
      <span class="times">×</span>
      <el-input-number
        v-model="settings.customHeight"
        :min="40"
        :max="500"
        :controls="false"
        size="small"
        class="dim"
      />
      <span class="unit">mm</span>
    </div>

    <div class="row">
      <span class="row-label">方向</span>
      <SegmentedControl
        :options="orientationOptions"
        :model-value="settings.orientation"
        small
        @update:model-value="(v) => (settings.orientation = v as 'portrait' | 'landscape')"
      />
    </div>

    <div class="row">
      <span class="row-label">页边距</span>
      <div class="row-control">
        <el-input-number
          v-model="settings.margin"
          :min="0"
          :max="40"
          :step="1"
          :controls="false"
          size="small"
          class="dim"
        />
        <span class="unit">mm</span>
      </div>
    </div>

    <div class="row">
      <span class="row-label">装订线</span>
      <div class="row-control">
        <el-input-number
          v-model="settings.gutter"
          :min="0"
          :max="30"
          :step="1"
          :controls="false"
          size="small"
          class="dim"
        />
        <span class="unit">mm</span>
      </div>
    </div>

    <div v-if="showBindingSide" class="row">
      <span class="row-label">首张装订侧</span>
      <SegmentedControl
        :options="bindingOptions"
        :model-value="settings.bindingSide"
        small
        @update:model-value="(v) => (settings.bindingSide = v as 'left' | 'right')"
      />
    </div>

    <p class="note">
      <template v-if="template.spread">
        展开成两页时装订线落在中缝，宽 {{ fmtNum(settings.gutter) }} mm。
      </template>
      <template v-else-if="settings.gutter > 0">
        首张的装订线在{{ settings.bindingSide === 'left' ? '左' : '右' }}侧，双面打印时偶数页自动镜像。
      </template>
      <template v-else>装订线为 0，不额外收缩内容区。</template>
    </p>

    <div v-if="template.spread" class="meta-line">
      展开宽度 <span class="mono">{{ spreadWidth }}</span> mm
    </div>
  </section>
</template>

<style scoped>
.panel {
  padding: 14px 16px 16px;
  border-bottom: 1px solid var(--c-border);
}

.panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.panel-meta {
  font-family: var(--font-num);
  font-size: 10px;
  color: var(--c-ink-3);
}

.full {
  width: 100%;
}

.opt-name {
  float: left;
}

.opt-size {
  float: right;
  color: var(--c-ink-3);
  font-family: var(--font-num);
  font-size: 11px;
  margin-left: 12px;
}

.note {
  margin-top: 6px;
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--c-ink-3);
}

.custom {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
}

.times {
  color: var(--c-ink-3);
  font-size: 11px;
}

.dim {
  width: 66px;
}

.dim :deep(.el-input__inner) {
  text-align: right;
  font-family: var(--font-num);
  font-size: 11px;
}

.unit {
  font-size: 10px;
  color: var(--c-ink-3);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}

.row-label {
  font-size: 12px;
  color: var(--c-ink-2);
}

.row-control {
  display: flex;
  align-items: center;
  gap: 4px;
}

.meta-line {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px dashed var(--c-border);
  font-size: 10.5px;
  color: var(--c-ink-3);
}

.mono {
  font-family: var(--font-num);
  color: var(--c-ink-2);
}
</style>

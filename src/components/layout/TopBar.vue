<script setup lang="ts">
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { useDocument } from '@/composables/useDocument'
import { exportPdf } from '@/core/pdf'
import { findPaper } from '@/data/papers'

const { settings, template, params, sheets, pageTotal } = useDocument()

const exporting = ref(false)
const progress = ref('')

function safeName(input: string): string {
  return input.replace(/[\\/:*?"<>|]/g, '-')
}

async function handleExport(): Promise<void> {
  if (exporting.value || sheets.value.length === 0) return
  exporting.value = true
  progress.value = ''
  try {
    const paper = findPaper(settings.value.paperId)?.name ?? '自定义'
    const fileName = safeName(
      `手账工作室-${template.value.name}-${paper}-${settings.value.startMonth}.pdf`,
    )
    const { pages } = await exportPdf({
      sheets: sheets.value.map((s) => ({
        sheet: s.sheet,
        meta: s.meta,
        pageNumber: s.pageNumber,
      })),
      template: template.value,
      params: params.value,
      dpi: settings.value.dpi,
      mergeSpread: !settings.value.splitSpread,
      fileName,
      guides: false,
      onProgress: (_ratio, label) => {
        progress.value = label
      },
    })
    ElMessage.success(`已导出 ${pages} 页 PDF`)
  } catch (error) {
    ElMessage.error(`导出失败：${(error as Error).message ?? '未知错误'}`)
  } finally {
    exporting.value = false
    progress.value = ''
  }
}
</script>

<template>
  <header class="topbar">
    <div class="brand">
      <span class="brand-mark">手</span>
      <div class="brand-text">
        <strong>手账工作室</strong>
        <span>Techō Workshop</span>
      </div>
    </div>

    <div class="doc">
      <span>{{ template.name }}</span>
      <span class="sep">/</span>
      <span>共 {{ pageTotal }} 页</span>
    </div>

    <button type="button" class="export" :disabled="exporting" @click="handleExport">
      {{ exporting ? progress || '导出中…' : '导出 PDF' }}
    </button>
  </header>
</template>

<style scoped>
.topbar {
  height: var(--topbar-h);
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 16px;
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
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border-radius: 6px;
  background: var(--c-ink);
  color: #fff;
  font-size: 13px;
}

.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.brand-text strong {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-text span {
  font-size: 9px;
  color: var(--c-ink-3);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.doc {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--c-ink-3);
}

.sep {
  opacity: 0.5;
}

.export {
  height: 30px;
  padding: 0 14px;
  border: 1px solid var(--c-ink);
  border-radius: var(--radius-sm);
  background: var(--c-ink);
  color: #fff;
  font-size: 12px;
  cursor: pointer;
  transition:
    opacity 0.15s ease,
    background 0.15s ease;
}

.export:hover:not(:disabled) {
  background: #3a3833;
}

.export:disabled {
  opacity: 0.55;
  cursor: progress;
}
</style>

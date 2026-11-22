<script setup lang="ts">
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import { useDocument } from '@/composables/useDocument'
import { exportImages } from '@/core/images'
import { exportPdf } from '@/core/pdf'
import { printDocument } from '@/core/print'
import { findPaper } from '@/data/papers'

const { settings, template, params, sheets } = useDocument()

type Job = '' | 'print' | 'images' | 'pdf'
const job = ref<Job>('')
const progress = ref('')

const busy = computed(() => job.value !== '')

function safeName(input: string): string {
  return input.replace(/[\\/:*?"<>|]/g, '-')
}

function baseName(): string {
  const paper = findPaper(settings.value.paperId)?.name ?? '自定义'
  const date = settings.value.startDate
  const mode = template.value.dateMode
  const stamp =
    mode === 'year'
      ? date.slice(0, 4)
      : mode === 'month'
        ? date.slice(0, 7)
        : mode === 'none'
          ? `${settings.value.count}张`
          : date
  return safeName(`手账工作室-${template.value.name}-${paper}-${stamp}`)
}

async function handlePrint(): Promise<void> {
  if (busy.value) return
  job.value = 'print'
  try {
    const pages = await printDocument({
      jobs: sheets.value,
      template: template.value,
      params: params.value,
      splitSpread: settings.value.splitSpread,
    })
    progress.value = `已准备 ${pages} 页`
  } catch (error) {
    ElMessage.error(`打印失败：${(error as Error).message ?? '未知错误'}`)
  } finally {
    job.value = ''
    progress.value = ''
  }
}

async function handleImages(): Promise<void> {
  if (busy.value) return
  job.value = 'images'
  try {
    const { pages } = await exportImages({
      jobs: sheets.value,
      template: template.value,
      params: params.value,
      splitSpread: settings.value.splitSpread,
      dpi: settings.value.dpi,
      fileName: `${baseName()}.zip`,
      onProgress: (_ratio, label) => {
        progress.value = label
      },
    })
    ElMessage.success(`已导出 ${pages} 张图片`)
  } catch (error) {
    ElMessage.error(`导出失败：${(error as Error).message ?? '未知错误'}`)
  } finally {
    job.value = ''
    progress.value = ''
  }
}

async function handlePdf(): Promise<void> {
  if (busy.value) return
  job.value = 'pdf'
  try {
    const { pages } = await exportPdf({
      jobs: sheets.value,
      template: template.value,
      params: params.value,
      dpi: settings.value.dpi,
      mergeSpread: !settings.value.splitSpread,
      fileName: `${baseName()}.pdf`,
      onProgress: (_ratio, label) => {
        progress.value = label
      },
    })
    ElMessage.success(`已导出 ${pages} 页 PDF`)
  } catch (error) {
    ElMessage.error(`导出失败：${(error as Error).message ?? '未知错误'}`)
  } finally {
    job.value = ''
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

    <div class="actions">
      <button type="button" class="btn" :disabled="busy" @click="handlePrint">
        {{ job === 'print' ? progress || '准备中…' : '打印' }}
      </button>
      <button type="button" class="btn" :disabled="busy" @click="handleImages">
        {{ job === 'images' ? progress || '导出中…' : '导出图片' }}
      </button>
      <button type="button" class="btn primary" :disabled="busy" @click="handlePdf">
        {{ job === 'pdf' ? progress || '导出中…' : '导出 PDF' }}
      </button>
    </div>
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

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn {
  height: 30px;
  padding: 0 14px;
  border: 1px solid var(--c-border-strong);
  border-radius: var(--radius-sm);
  background: var(--c-surface);
  color: var(--c-ink);
  font-size: 12px;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    opacity 0.15s ease;
}

.btn:hover:not(:disabled) {
  border-color: var(--c-ink);
}

.btn:disabled {
  opacity: 0.55;
  cursor: progress;
}

.btn.primary {
  background: var(--c-ink);
  border-color: var(--c-ink);
  color: #fff;
}

.btn.primary:hover:not(:disabled) {
  background: #3a3833;
}
</style>

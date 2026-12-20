<script setup lang="ts">
import ParamControl from './ParamControl.vue'
import SegmentedControl from '@/components/ui/SegmentedControl.vue'
import { useDocument } from '@/composables/useDocument'
import { addDays, formatDate, formatMonth, parseDate, startOfWeek } from '@/core/plan'
import { HOLIDAY_YEARS, hasHolidayData } from '@/data/holidays'

const { settings, template, params, pageTotal, setParam, resetParams } = useDocument()

const scopeOptions = [
  { label: '单月', value: 'single' },
  { label: '整年', value: 'year' },
]

const dpiOptions = [
  { label: '150', value: 150 },
  { label: '300', value: 300 },
  { label: '600', value: 600 },
]

const count = computed({
  get: () => {
    const v = settings.value.count
    return Number.isFinite(v) ? v : 1
  },
  set: (v: number | null | undefined) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return
    settings.value.count = v
  },
})

const anchor = computed(() => parseDate(settings.value.startDate))
const year = computed(() => anchor.value.getFullYear())
const holidayMissing = computed(
  () => template.value.dateMode === 'month' && !hasHolidayData(year.value),
)

const monthValue = computed({
  get: () => formatMonth(anchor.value),
  set: (v: string) => {
    if (v) settings.value.startDate = `${v}-01`
  },
})

const yearValue = computed({
  get: () => String(anchor.value.getFullYear()),
  set: (v: string) => {
    if (v) settings.value.startDate = `${v}-01-01`
  },
})

const dateValue = computed({
  get: () => formatDate(anchor.value),
  set: (v: string) => {
    if (v) settings.value.startDate = v
  },
})

/** 周模版：显示实际渲染的起止日期，避免“选了周三却从周一开始”的疑惑 */
const weekRange = computed(() => {
  const first = startOfWeek(anchor.value, 1)
  const last = addDays(first, 6)
  return `${first.getMonth() + 1} 月 ${first.getDate()} 日 – ${last.getMonth() + 1} 月 ${last.getDate()} 日`
})
</script>

<template>
  <aside class="inspector">
    <section class="panel">
      <div class="panel-head">
        <span class="panel-title">内容</span>
      </div>

      <template v-if="template.dateMode === 'month'">
        <div class="row">
          <span class="row-label">月份</span>
          <el-date-picker
            v-model="monthValue"
            type="month"
            value-format="YYYY-MM"
            format="YYYY 年 M 月"
            :clearable="false"
            size="small"
            class="picker"
          />
        </div>
        <div class="row">
          <span class="row-label">范围</span>
          <SegmentedControl
            :options="scopeOptions"
            :model-value="settings.scope"
            small
            @update:model-value="(v) => (settings.scope = v as 'single' | 'year')"
          />
        </div>
        <p class="note">
          {{ settings.scope === 'year' ? '整年 12 个月' : '单月' }} · 共 {{ pageTotal }} 页
        </p>
        <p v-if="holidayMissing" class="warn">
          {{ year }} 年的放假安排未内置（现有 {{ HOLIDAY_YEARS[0] }}–{{ HOLIDAY_YEARS[HOLIDAY_YEARS.length - 1] }}），将不显示「休 / 班」。
        </p>
      </template>

      <template v-else-if="template.dateMode === 'year'">
        <div class="row">
          <span class="row-label">年份</span>
          <el-date-picker
            v-model="yearValue"
            type="year"
            value-format="YYYY"
            format="YYYY 年"
            :clearable="false"
            size="small"
            class="picker"
          />
        </div>
        <p class="note">一张 · 共 {{ pageTotal }} 页</p>
      </template>

      <template v-else-if="template.dateMode === 'week' || template.dateMode === 'day'">
        <div class="row">
          <span class="row-label">{{ template.dateMode === 'week' ? '起始' : '日期' }}</span>
          <el-date-picker
            v-model="dateValue"
            type="date"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            :clearable="false"
            size="small"
            class="picker"
          />
        </div>
        <div class="row">
          <span class="row-label">张数</span>
          <div class="row-control">
            <el-input-number
              v-model="count"
              :min="1"
              :max="60"
              :controls="false"
              size="small"
              class="dim"
            />
            <span class="unit">{{ template.dateMode === 'week' ? '周' : '天' }}</span>
          </div>
        </div>
        <p v-if="template.dateMode === 'week'" class="note">实际从 {{ weekRange }} 开始</p>
        <p class="note">共 {{ pageTotal }} 页</p>
      </template>

      <template v-else>
        <div class="row">
          <span class="row-label">张数</span>
          <div class="row-control">
            <el-input-number
              v-model="count"
              :min="1"
              :max="80"
              :controls="false"
              size="small"
              class="dim"
            />
            <span class="unit">张</span>
          </div>
        </div>
        <p class="note">共 {{ pageTotal }} 页</p>
      </template>
    </section>

    <section class="panel">
      <div class="panel-head">
        <span class="panel-title">参数</span>
        <button type="button" class="link" @click="resetParams">重置</button>
      </div>
      <ParamControl
        v-for="f in template.params"
        :key="f.key"
        :field="f"
        :value="params[f.key]"
        @change="(v) => setParam(f.key, v)"
      />
    </section>

    <section class="panel">
      <div class="panel-head">
        <span class="panel-title">输出</span>
      </div>
      <div class="row">
        <span class="row-label">分辨率</span>
        <SegmentedControl
          :options="dpiOptions"
          :model-value="settings.dpi"
          small
          @update:model-value="(v) => (settings.dpi = Number(v))"
        />
      </div>
      <p class="note">300 dpi 适合家用喷墨 / 激光打印机。</p>

      <template v-if="template.spread">
        <div class="row">
          <span class="row-label">拆成左右两张</span>
          <el-switch v-model="settings.splitSpread" size="small" />
        </div>
        <p class="note">关闭后整幅输出为一页大纸（需自己折页装订）。</p>
      </template>
    </section>
  </aside>
</template>

<style scoped>
.inspector {
  height: 100%;
  overflow-y: auto;
  background: var(--c-surface);
}

.panel {
  padding: 14px 16px 16px;
  border-bottom: 1px solid var(--c-border);
}

.panel-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 8px;
}

.link {
  border: 0;
  background: transparent;
  font-size: 10.5px;
  color: var(--c-ink-3);
  cursor: pointer;
  padding: 0;
}

.link:hover {
  color: var(--c-accent);
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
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

.picker {
  width: 132px;
}

.dim {
  width: 62px;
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

.note {
  margin-top: 8px;
  font-size: 10.5px;
  line-height: 1.55;
  color: var(--c-ink-3);
}

.warn {
  margin-top: 8px;
  padding: 6px 8px;
  border-radius: 4px;
  background: var(--c-accent-soft);
  font-size: 10.5px;
  line-height: 1.55;
  color: var(--c-accent);
}
</style>

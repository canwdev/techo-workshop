<script setup lang="ts">
import type { ColorParam, NumberParam, SelectParam, TextParam, ParamField, ParamValue } from '@/templates/types'

const props = defineProps<{
  field: ParamField
  value: ParamValue
}>()

const emit = defineEmits<{ change: [ParamValue] }>()

const num = computed(() => props.field as NumberParam)
const sel = computed(() => props.field as SelectParam)
const color = computed(() => props.field as ColorParam)
const text = computed(() => props.field as TextParam)

function setNumber(v: number | number[] | null | undefined): void {
  const n = Array.isArray(v) ? v[0] : v
  if (n === undefined || n === null || Number.isNaN(n)) return
  emit('change', n)
}
</script>

<template>
  <div class="field">
    <div class="head">
      <span class="label">{{ field.label }}</span>

      <div v-if="field.type === 'number'" class="num-wrap">
        <el-input-number
          :model-value="Number(value)"
          :min="num.min"
          :max="num.max"
          :step="num.step"
          :controls="false"
          :precision="num.step < 0.1 ? 2 : num.step < 1 ? 1 : 0"
          size="small"
          class="num"
          @update:model-value="setNumber"
        />
        <span v-if="num.unit" class="unit">{{ num.unit }}</span>
      </div>

      <el-switch
        v-else-if="field.type === 'switch'"
        :model-value="Boolean(value)"
        size="small"
        @update:model-value="(v) => emit('change', Boolean(v))"
      />

      <div v-else-if="field.type === 'color'" class="color-wrap">
        <span class="hex">{{ String(value).toUpperCase() }}</span>
        <el-color-picker
          :model-value="String(value)"
          size="small"
          :predefine="['#b4443a', '#2b2a27', '#9c968c', '#b8b2a8', '#c8c2b6', '#4a6b7c']"
          @update:model-value="(v) => emit('change', v || color.default)"
        />
      </div>

      <el-select
        v-else-if="field.type === 'select'"
        :model-value="value"
        size="small"
        class="select"
        @update:model-value="(v) => emit('change', v as ParamValue)"
      >
        <el-option v-for="o in sel.options" :key="o.value" :label="o.label" :value="o.value" />
      </el-select>

      <el-input
        v-else-if="field.type === 'text'"
        :model-value="String(value)"
        size="small"
        :placeholder="text.placeholder"
        class="select"
        @update:model-value="(v) => emit('change', v)"
      />
    </div>

    <el-slider
      v-if="field.type === 'number'"
      :model-value="Number(value)"
      :min="num.min"
      :max="num.max"
      :step="num.step"
      :show-tooltip="false"
      size="small"
      class="slider"
      @update:model-value="setNumber"
    />

    <p v-if="field.hint" class="hint">{{ field.hint }}</p>
  </div>
</template>

<style scoped>
.field {
  padding: 9px 0 4px;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
}

.label {
  font-size: 12px;
  color: var(--c-ink-2);
  white-space: nowrap;
}

.num-wrap,
.color-wrap {
  display: flex;
  align-items: center;
  gap: 4px;
}

.num {
  width: 62px;
}

.num :deep(.el-input__wrapper) {
  padding: 0 6px;
}

.num :deep(.el-input__inner) {
  text-align: right;
  font-family: var(--font-num);
  font-size: 11px;
}

.unit {
  font-size: 10px;
  color: var(--c-ink-3);
  width: 16px;
}

.hex {
  font-family: var(--font-num);
  font-size: 10px;
  color: var(--c-ink-3);
}

.select {
  width: 108px;
}

.slider {
  margin: 4px 0 0;
  --el-slider-height: 2px;
}

.slider :deep(.el-slider__button) {
  width: 10px;
  height: 10px;
  border-width: 1px;
}

.hint {
  margin-top: 4px;
  font-size: 10.5px;
  line-height: 1.5;
  color: var(--c-ink-3);
}
</style>

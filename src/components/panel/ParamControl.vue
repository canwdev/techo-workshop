<script setup lang="ts">
import { ElMessage } from 'element-plus'
import 'element-plus/es/components/message/style/css'
import {
  detectedFonts,
  fontAccessSupported,
  fontOptions,
  loadFontsIfGranted,
  loadSystemFonts,
  systemFontsLoaded,
} from '@/core/fonts'
import { COLOR_PRESETS } from '@/core/palette'
import { fontStack } from '@/core/surface'
import type {
  ColorParam,
  NumberParam,
  SelectParam,
  TextParam,
  ParamField,
  ParamValue,
} from '@/templates/types'

const props = defineProps<{
  field: ParamField
  value: ParamValue
}>()

const emit = defineEmits<{ change: [ParamValue] }>()

const num = computed(() => props.field as NumberParam)
const sel = computed(() => props.field as SelectParam)
const color = computed(() => props.field as ColorParam)
const text = computed(() => props.field as TextParam)

const loadingFonts = ref(false)
const canReadFonts = fontAccessSupported()

onMounted(() => {
  void loadFontsIfGranted()
})

function setNumber(v: number | number[] | null | undefined): void {
  const n = Array.isArray(v) ? v[0] : v
  if (n === undefined || n === null || Number.isNaN(n)) return
  emit('change', n)
}

async function readSystemFonts(): Promise<void> {
  loadingFonts.value = true
  try {
    const result = await loadSystemFonts()
    if (result.ok) {
      ElMessage.success(`已读取 ${result.count} 个系统字体`)
    } else if (result.reason === 'denied') {
      ElMessage.warning('已拒绝字体权限，可在地址栏左侧的站点设置里重新允许')
    } else if (result.reason === 'unsupported') {
      ElMessage.warning('当前浏览器不支持读取本机字体（需 Chrome / Edge，HTTPS 或 localhost）')
    } else {
      ElMessage.error('读取本机字体失败，请重试')
    }
  } finally {
    loadingFonts.value = false
  }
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
          :precision="num.step < 0.1 ? 2 : 1"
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
          :predefine="COLOR_PRESETS"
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

      <el-select
        v-else-if="field.type === 'font'"
        :model-value="value"
        size="small"
        filterable
        class="select"
        @update:model-value="(v) => emit('change', v as ParamValue)"
      >
        <el-option v-for="f in fontOptions" :key="f.value" :label="f.label" :value="f.value">
          <span :style="{ fontFamily: fontStack(f.value) }">{{ f.label }}</span>
        </el-option>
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

    <p v-if="field.type === 'font'" class="hint">
      <template v-if="systemFontsLoaded">已读取全部 {{ fontOptions.length - 2 }} 个本机字体</template>
      <template v-else-if="canReadFonts">
        <button type="button" class="link" :disabled="loadingFonts" @click="readSystemFonts">
          {{ loadingFonts ? '读取中…（需授权）' : '读取全部本机字体' }}
        </button>
        <span v-if="detectedFonts > 0"> · 已识别 {{ detectedFonts }} 个</span>
      </template>
      <template v-else-if="detectedFonts > 0">已识别 {{ detectedFonts }} 个本机字体</template>
      <template v-else>未识别到本机字体，先用内置两项</template>
    </p>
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

.link {
  border: 0;
  background: transparent;
  padding: 0;
  font-size: 10.5px;
  color: var(--c-ink-2);
  text-decoration: underline;
  text-underline-offset: 2px;
  cursor: pointer;
}

.link:disabled {
  color: var(--c-ink-3);
  cursor: default;
}

.hint-text {
  color: var(--c-ink-3);
}
</style>

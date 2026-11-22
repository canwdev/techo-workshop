<script setup lang="ts">
import { drawSheet } from '@/core/render'
import type { SheetGeometry } from '@/core/geometry'
import type { MonthMeta, ParamValues, TemplateDefinition } from '@/templates/types'

const props = defineProps<{
  sheet: SheetGeometry
  template: TemplateDefinition
  params: ParamValues
  meta: MonthMeta
  pageNumber: number
  /** canvas 像素 / 毫米 */
  scale: number
  cssWidth: number
  guides: boolean
}>()

const root = ref<HTMLDivElement | null>(null)
const canvasEl = ref<HTMLCanvasElement | null>(null)
const visible = ref(false)

const cssHeight = computed(
  () => (props.cssWidth / props.sheet.size.width) * props.sheet.size.height,
)

useIntersectionObserver(
  root,
  ([entry]) => {
    visible.value = !!entry?.isIntersecting
  },
  { rootMargin: '700px 0px' },
)

function paint(): void {
  const canvas = canvasEl.value
  if (!canvas || !visible.value) return
  drawSheet(canvas, {
    sheet: props.sheet,
    template: props.template,
    params: props.params,
    meta: props.meta,
    scale: props.scale,
    pageNumber: props.pageNumber,
    guides: props.guides,
  })
}

watch(
  [
    () => props.params,
    () => props.sheet,
    () => props.meta,
    () => props.scale,
    () => props.pageNumber,
    () => props.guides,
  ],
  paint,
)

watch(visible, (v) => {
  if (v) {
    paint()
    return
  }
  // 离屏后释放画布，长文档滚动时不会堆积位图内存
  const canvas = canvasEl.value
  if (canvas && canvas.width > 1) {
    canvas.width = 1
    canvas.height = 1
  }
})
</script>

<template>
  <div ref="root" class="sheet" :style="{ width: `${cssWidth}px`, height: `${cssHeight}px` }">
    <canvas ref="canvasEl" class="canvas" />
  </div>
</template>

<style scoped>
.sheet {
  position: relative;
  background: #fff;
  border-radius: 1px;
  box-shadow:
    0 1px 1px rgb(35 34 32 / 8%),
    0 8px 28px rgb(35 34 32 / 7%);
  overflow: hidden;
}

.canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>

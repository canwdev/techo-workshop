import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type TodoParams = {
  columns: number
  gap: number
  box: number
  showRule: boolean
  lineColor: string
  lineWidth: number
}

export default {
  id: 'todo',
  name: '待办清单',
  group: '内页',
  description: '方框 + 横线的清单页，可单栏或双栏',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 8,
  params: [
    {
      key: 'columns',
      type: 'select',
      label: '分栏',
      default: 1,
      options: [
        { label: '单栏', value: 1 },
        { label: '双栏', value: 2 },
      ],
    },
    { key: 'gap', type: 'number', label: '行距', default: 9, min: 5, max: 20, step: 0.5, unit: 'mm' },
    { key: 'box', type: 'number', label: '方框', default: 3.2, min: 1.5, max: 8, step: 0.2, unit: 'mm' },
    { key: 'showRule', type: 'switch', label: '横线', default: true, hint: '关掉只留方框' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.2, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as TodoParams
    const gap = clamp(Number(p.gap) || 9, 3, 40)
    const boxSize = clamp(Number(p.box) || 3.2, 1, 12)
    const columns = Number(p.columns) === 2 ? 2 : 1
    const style = { color: p.lineColor, width: p.lineWidth }
    const gutter = columns === 2 ? 8 : 0

    for (const frame of ctx.frames) {
      const colW = (frame.width - gutter * (columns - 1)) / columns
      const rows = Math.max(1, Math.floor(frame.height / gap))

      for (let c = 0; c < columns; c++) {
        const x = frame.x + c * (colW + gutter)
        for (let r = 0; r < rows; r++) {
          const top = frame.y + r * gap
          const baseline = top + gap * 0.8

          surface.rect(x, baseline - boxSize, boxSize, boxSize, style)

          if (p.showRule) {
            const lineX = x + boxSize + 2.2
            if (colW > boxSize + 8) {
              surface.hline(baseline, lineX, x + colW, style)
            }
          }
        }
      }
    }
  },
} satisfies TemplateDefinition<TodoParams>

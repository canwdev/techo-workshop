import type { TemplateDefinition } from '../types'

type LinesParams = {
  spacing: number
  offset: number
  color: string
  lineWidth: number
}

const template = {
  id: 'lines',
  name: '普通线条',
  group: '内页',
  description: '横线内页，行距、颜色、线宽可调',
  layout: 'tile',
  spread: false,
  needsMonth: false,
  defaultCount: 8,
  params: [
    {
      key: 'spacing',
      type: 'number',
      label: '行距',
      default: 7,
      min: 4,
      max: 16,
      step: 0.5,
      unit: 'mm',
      hint: '打印后实际的行间距，不随纸张大小缩放',
    },
    { key: 'offset', type: 'number', label: '首行偏移', default: 0, min: 0, max: 40, step: 1, unit: 'mm' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.2, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'color', type: 'color', label: '线条颜色', default: '#b8b2a8' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as LinesParams
    for (const frame of ctx.frames) {
      // 每张纸单独起算，翻页后首行位置一致
      const start = frame.y + p.offset
      for (let y = start; y <= frame.y + frame.height + 0.001; y += p.spacing) {
        surface.hline(y, frame.x, frame.x + frame.width, { color: p.color, width: p.lineWidth })
      }
    }
  },
} satisfies TemplateDefinition<LinesParams>

export default template

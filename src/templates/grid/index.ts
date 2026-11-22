import type { TemplateDefinition } from '../types'

type GridParams = {
  cell: number
  color: string
  lineWidth: number
  divider: boolean
}

const template = {
  id: 'grid',
  name: '网格',
  group: '内页',
  description: '方格网，适合子弹笔记与图表',
  layout: 'tile',
  spread: false,
  needsMonth: false,
  defaultCount: 8,
  params: [
    {
      key: 'cell',
      type: 'number',
      label: '格子边长',
      default: 5,
      min: 2.5,
      max: 16,
      step: 0.5,
      unit: 'mm',
      hint: '经典 5mm 方格，点阵可用 3mm',
    },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.18, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'color', type: 'color', label: '线条颜色', default: '#bdb7ac' },
    { key: 'divider', type: 'switch', label: '中线加粗', default: false, hint: '每 4 格加一条浅中线，便于分区' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as GridParams
    for (const frame of ctx.frames) {
      // 取整后居中，保证左右留白对称
      const cols = Math.max(1, Math.floor(frame.width / p.cell + 1e-6))
      const rows = Math.max(1, Math.floor(frame.height / p.cell + 1e-6))
      const w = cols * p.cell
      const h = rows * p.cell
      const x = frame.x + (frame.width - w) / 2
      const y = frame.y + (frame.height - h) / 2

      for (let i = 0; i <= cols; i++) {
        surface.vline(x + i * p.cell, y, y + h, { color: p.color, width: p.lineWidth })
      }
      for (let j = 0; j <= rows; j++) {
        surface.hline(y + j * p.cell, x, x + w, { color: p.color, width: p.lineWidth })
      }

      if (p.divider) {
        const strong = { color: p.color, width: p.lineWidth * 1.8, dash: [2, 1.6] }
        for (let i = 4; i < cols; i += 4) surface.vline(x + i * p.cell, y, y + h, strong)
        for (let j = 4; j < rows; j += 4) surface.hline(y + j * p.cell, x, x + w, strong)
      }
    }
  },
} satisfies TemplateDefinition<GridParams>

export default template

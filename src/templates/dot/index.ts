import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type DotParams = {
  pitch: number
  size: number
  color: string
}

export default {
  id: 'dot',
  name: '点阵',
  group: '内页',
  description: '均匀点阵，子弹笔记常用底纹',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 8,
  params: [
    {
      key: 'pitch',
      type: 'number',
      label: '点距',
      default: 5,
      min: 3,
      max: 20,
      step: 0.5,
      unit: 'mm',
    },
    {
      key: 'size',
      type: 'number',
      label: '点径',
      default: 0.35,
      min: 0.15,
      max: 1.2,
      step: 0.05,
      unit: 'mm',
    },
    { key: 'color', type: 'color', label: '颜色', default: '#b8b8b8' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as DotParams
    const pitch = clamp(Number(p.pitch) || 5, 1, 50)
    const size = clamp(Number(p.size) || 0.35, 0.1, 3)

    for (const frame of ctx.frames) {
      // 居中取整，左右留白对称
      const cols = Math.max(1, Math.floor(frame.width / pitch))
      const rows = Math.max(1, Math.floor(frame.height / pitch))
      const x0 = frame.x + (frame.width - (cols - 1) * pitch) / 2
      const y0 = frame.y + (frame.height - (rows - 1) * pitch) / 2

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          surface.dot(x0 + c * pitch, y0 + r * pitch, size, p.color)
        }
      }
    }
  },
} satisfies TemplateDefinition<DotParams>

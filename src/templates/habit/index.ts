import { daysInMonth, weekdayOf } from '@/core/calendar'
import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type HabitParams = {
  rows: number
  showDays: boolean
  lineColor: string
  lineWidth: number
  accent: string
}

const INK2 = '#5a5a5a'

export default {
  id: 'habit',
  name: '习惯打卡',
  group: '内页',
  description: '按月排的打卡格，左边写习惯，右边逐日打勾',
  layout: 'tile',
  spread: false,
  dateMode: 'month',
  params: [
    {
      key: 'rows',
      type: 'number',
      label: '习惯数',
      default: 10,
      min: 3,
      max: 24,
      step: 1,
      unit: '行',
    },
    { key: 'showDays', type: 'switch', label: '日期表头', default: true },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.18, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '周末列的数字' },
  ],
  draw(ctx) {
    const { surface, meta } = ctx
    const p = ctx.params as HabitParams
    const C = ctx.frame
    const days = daysInMonth(meta.year, meta.month)
    const rows = clamp(Math.round(Number(p.rows) || 10), 1, 40)
    const style = { color: p.lineColor, width: p.lineWidth }

    const headerH = p.showDays ? clamp(C.height * 0.06, 8, 16) : 0
    const labelW = C.width * 0.3
    const gridX = C.x + labelW
    const cellW = (C.width - labelW) / days
    const rowH = (C.height - headerH) / rows

    // 横线（含最上面和最下面）
    for (let r = 0; r <= rows; r++) {
      const y = C.y + headerH + r * rowH
      surface.hline(y, C.x, C.x + C.width, style)
    }

    // 竖向分隔：左侧标签列 + 每日一格，最右边不画
    surface.vline(gridX, C.y, C.y + C.height, style)
    for (let d = 1; d < days; d++) {
      surface.vline(gridX + d * cellW, C.y + headerH, C.y + C.height, style)
    }

    if (!p.showDays) return

    const size = clamp(Math.min(cellW * 0.66, headerH * 0.4), 1.3, 3.6)
    for (let d = 1; d <= days; d++) {
      const weekday = weekdayOf(meta.year, meta.month, d)
      const weekend = weekday === 0 || weekday === 6
      surface.text(String(d), gridX + (d - 0.5) * cellW, C.y + headerH * 0.62, {
        size,
        align: 'center',
        baseline: 'middle',
        color: weekend ? p.accent : INK2,
      })
    }
  },
} satisfies TemplateDefinition<HabitParams>

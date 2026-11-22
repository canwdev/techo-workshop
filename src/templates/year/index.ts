import { MONTH_NAMES_EN, buildMonthGrid, weekdayLabels } from '@/core/calendar'
import { clamp } from '@/core/units'
import type { Surface } from '@/core/surface'
import { fitText } from '../shared'
import type { TemplateDefinition } from '../types'

type YearParams = {
  columns: number
  showName: boolean
  showWeekday: boolean
  fontDisplay: string
  fontText: string
  fontScale: number
  lineColor: string
  lineWidth: number
  accent: string
}

const INK = '#1f1f1f'
const MUTED = '#8a8a8a'

export default {
  id: 'year',
  name: '年度总览',
  group: '日历',
  description: '一页排下十二个月，配封面的第二页',
  layout: 'tile',
  spread: false,
  dateMode: 'year',
  params: [
    {
      key: 'columns',
      type: 'select',
      label: '列数',
      default: 3,
      options: [
        { label: '3 列 × 4 行', value: 3 },
        { label: '4 列 × 3 行', value: 4 },
      ],
    },
    { key: 'showName', type: 'switch', label: '英文月名', default: true },
    { key: 'showWeekday', type: 'switch', label: '星期表头', default: true },
    { key: 'fontDisplay', type: 'font', label: '数字字体', default: 'display', hint: '月份与日期数字' },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans' },
    { key: 'fontScale', type: 'number', label: '字号', default: 1, min: 0.6, max: 2, step: 0.1, unit: '×' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.18, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '周末日期的颜色' },
  ],
  draw(ctx) {
    const { surface, meta } = ctx
    const p = ctx.params as YearParams
    const C = ctx.frame
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 2)
    const cols = Number(p.columns) === 4 ? 4 : 3
    const rows = Math.ceil(12 / cols)

    // 顶部年份：占一条横带，月份格子从它下方开始
    const yearSize = clamp(Math.min(C.height * 0.075, C.width * 0.2), 5, 36) * scale
    surface.text(String(meta.year), C.x, C.y + yearSize * 0.8, {
      size: yearSize,
      family: p.fontDisplay,
      baseline: 'alphabetic',
      color: p.accent,
    })

    const gridTop = C.y + yearSize * 1.55
    const cellW = C.width / cols
    const cellH = (C.height - (gridTop - C.y)) / rows

    for (let m = 1; m <= 12; m++) {
      const col = (m - 1) % cols
      const row = Math.floor((m - 1) / cols)
      const x = C.x + col * cellW
      const y = gridTop + row * cellH
      drawMonth(surface, x, y, cellW, cellH, meta.year, m, p, scale)
    }
  },
} satisfies TemplateDefinition<YearParams>

function drawMonth(
  surface: Surface,
  x: number,
  y: number,
  w: number,
  h: number,
  year: number,
  month: number,
  p: YearParams,
  scale: number,
): void {
  const pad = Math.min(w, h) * 0.06
  const inner = w - pad * 2

  // 月号 + 英文名同一行：01 January
  const numSize = clamp(Math.min(w * 0.26, h * 0.12), 3, 14) * scale
  const labelText = String(month).padStart(2, '0')
  const baseline = y + pad + numSize * 0.78
  surface.text(labelText, x + pad, baseline, {
    size: numSize,
    family: p.fontDisplay,
    baseline: 'alphabetic',
    color: p.accent,
  })

  const headBottom = baseline + numSize * 0.3
  if (p.showName) {
    const nameSize = clamp(numSize * 0.5, 1.6, 7)
    const gap = numSize * 0.32
    const numW = surface.measure(labelText, { size: numSize, family: p.fontDisplay })
    const rest = inner - numW - gap
    if (rest > nameSize * 2) {
      const full = MONTH_NAMES_EN[month - 1]
      const style = { size: nameSize, family: p.fontText }
      // 列窄时先退成三字母缩写，实在放不下才省略号
      let name = full
      if (surface.measure(full, style) > rest) {
        const abbr = full.slice(0, 3)
        name = surface.measure(abbr, style) <= rest ? abbr : fitText(surface, full, rest, style)
      }
      surface.text(name, x + pad + numW + gap, baseline, {
        ...style,
        baseline: 'alphabetic',
        color: MUTED,
      })
    }
  }

  const grid = buildMonthGrid(year, month, 1)
  const cellW = inner / 7
  const headSize = clamp(cellW * 0.5, 1.3, 3)

  let top = headBottom + h * 0.065
  if (p.showWeekday) {
    const labels = weekdayLabels(1)
    for (let i = 0; i < 7; i++) {
      surface.text(labels[i], x + pad + cellW * (i + 0.5), top + headSize, {
        size: headSize,
        family: p.fontText,
        align: 'center',
        baseline: 'alphabetic',
        color: MUTED,
      })
    }
    top += headSize * 2
  }

  const rowH = (y + h - pad - top) / grid.weeks.length
  const daySize = clamp(Math.min(cellW * 0.62, rowH * 0.62), 1.4, 5) * scale

  grid.weeks.forEach((week, r) => {
    week.forEach((day, c) => {
      if (!day) return
      const weekend = day.weekday === 0 || day.weekday === 6
      surface.text(String(day.day), x + pad + cellW * (c + 0.5), top + rowH * (r + 0.72), {
        size: daySize,
        family: p.fontDisplay,
        align: 'center',
        baseline: 'alphabetic',
        color: weekend ? p.accent : INK,
      })
    })
  })
}

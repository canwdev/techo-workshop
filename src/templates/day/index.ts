import { dayCaption, dayInfoOf } from '@/core/calendar'
import { clamp } from '@/core/units'
import { fitText } from '../shared'
import type { TemplateDefinition } from '../types'

type DayParams = {
  startHour: number
  endHour: number
  showTime: boolean
  fontDisplay: string
  fontText: string
  fontScale: number
  lineColor: string
  lineWidth: number
  accent: string
}

const WEEK_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const INK = '#1f1f1f'
const INK2 = '#5a5a5a'
const MUTED = '#8a8a8a'

export default {
  id: 'day',
  name: '日计划',
  group: '内页',
  description: '一天一页，左侧时间轴，右侧逐小时书写',
  layout: 'tile',
  spread: false,
  dateMode: 'day',
  params: [
    {
      key: 'startHour',
      type: 'number',
      label: '起始时间',
      default: 6,
      min: 0,
      max: 12,
      step: 1,
      unit: '点',
    },
    {
      key: 'endHour',
      type: 'number',
      label: '结束时间',
      default: 24,
      min: 12,
      max: 24,
      step: 1,
      unit: '点',
    },
    { key: 'showTime', type: 'switch', label: '时间刻度', default: true },
    { key: 'fontDisplay', type: 'font', label: '数字字体', default: 'display' },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans' },
    { key: 'fontScale', type: 'number', label: '字号', default: 1, min: 0.6, max: 2, step: 0.1, unit: '×' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.2, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '周末与放假的日期' },
  ],
  draw(ctx) {
    const { surface, meta } = ctx
    const p = ctx.params as DayParams
    const C = ctx.frame
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 3)
    const date = meta.date
    const info = dayInfoOf(date, 1)

    const startHour = clamp(Math.round(Number(p.startHour) ?? 6), 0, 22)
    const endHour = clamp(Math.round(Number(p.endHour) ?? 24), startHour + 2, 24)
    const hours = endHour - startHour

    const weekend = date.getDay() === 0 || date.getDay() === 6
    const holiday = info?.holiday?.off === 1
    const accent = weekend || holiday

    // 页眉
    const headerH = C.height * 0.2
    const numSize = clamp(headerH * 0.55, 8, 40) * scale
    const numW = surface.text(String(date.getDate()), C.x, C.y + numSize * 0.78, {
      size: numSize,
      family: p.fontDisplay,
      baseline: 'alphabetic',
      color: accent ? p.accent : INK,
    })

    const rightX = C.x + Math.max(numW, 6) + 4
    const metaSize = clamp(numSize * 0.2, 2, 6)
    surface.text(`${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}`, rightX, C.y + metaSize * 2.4, {
      size: metaSize,
      family: p.fontText,
      baseline: 'alphabetic',
      color: INK2,
    })
    surface.text(WEEK_EN[date.getDay()], rightX, C.y + metaSize * 4.4, {
      size: metaSize,
      family: p.fontText,
      baseline: 'alphabetic',
      color: INK2,
    })

    if (info) {
      const capSize = clamp(metaSize * 0.9, 1.6, 5)
      const label = [info.festivals[0], info.jieQi || dayCaption(info)].filter(Boolean).join(' · ')
      surface.text(fitText(surface, label, C.width - (rightX - C.x) - 2, { size: capSize, family: p.fontText }), rightX, C.y + metaSize * 6.4, {
        size: capSize,
        family: p.fontText,
        baseline: 'alphabetic',
        color: MUTED,
      })
    }

    // 时间轴
    const style = { color: p.lineColor, width: p.lineWidth }
    const top = C.y + headerH
    surface.hline(top, C.x, C.x + C.width, style)

    const timeW = p.showTime ? clamp(C.width * 0.15, 6, 24) : 0
    const rowH = (C.y + C.height - top) / hours

    for (let i = 1; i <= hours; i++) {
      const y = top + i * rowH
      surface.hline(y, C.x, C.x + C.width, style)
    }

    if (!p.showTime) return

    const timeSize = clamp(rowH * 0.34, 1.6, 5)
    for (let i = 0; i < hours; i++) {
      const y = top + i * rowH + rowH * 0.5
      surface.text(`${String(startHour + i).padStart(2, '0')}:00`, C.x, y, {
        size: timeSize,
        family: p.fontText,
        align: 'left',
        baseline: 'middle',
        color: MUTED,
      })
    }
    surface.vline(C.x + timeW, top, C.y + C.height, { ...style, color: p.lineColor })
  },
} satisfies TemplateDefinition<DayParams>

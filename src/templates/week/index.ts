import { dayInfoOf, dayCaption } from '@/core/calendar'
import { addDays, startOfWeek } from '@/core/plan'
import { clamp } from '@/core/units'
import { fitText } from '../shared'
import type { TemplateDefinition } from '../types'

type WeekParams = {
  linesPerDay: number
  showLunar: boolean
  fontDisplay: string
  fontText: string
  fontScale: number
  lineColor: string
  lineWidth: number
  accent: string
}

const WEEK_CN = ['日', '一', '二', '三', '四', '五', '六']
const INK = '#1f1f1f'
const INK2 = '#5a5a5a'
const MUTED = '#8a8a8a'

export default {
  id: 'week',
  name: '周计划',
  group: '内页',
  description: '一周七天，每天几条书写线',
  layout: 'tile',
  spread: false,
  dateMode: 'week',
  params: [
    {
      key: 'linesPerDay',
      type: 'number',
      label: '每天行数',
      default: 3,
      min: 1,
      max: 8,
      step: 1,
      unit: '行',
    },
    { key: 'showLunar', type: 'switch', label: '农历 / 节日', default: true },
    { key: 'fontDisplay', type: 'font', label: '数字字体', default: 'display', hint: '日期数字' },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans' },
    { key: 'fontScale', type: 'number', label: '字号', default: 1, min: 0.6, max: 2, step: 0.1, unit: '×' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.2, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '周末与放假' },
  ],
  draw(ctx) {
    const { surface, meta } = ctx
    const p = ctx.params as WeekParams
    const C = ctx.frame
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 3)
    const perDay = clamp(Math.round(Number(p.linesPerDay) || 3), 1, 12)
    const style = { color: p.lineColor, width: p.lineWidth }

    const monday = startOfWeek(meta.date, 1)
    const sunday = addDays(monday, 6)

    // 页眉：日期区间 + 年份
    const headSize = clamp(C.height * 0.017, 2.2, 7) * scale
    const range = `${monday.getFullYear()}.${monday.getMonth() + 1}.${monday.getDate()} – ${sunday.getMonth() + 1}.${sunday.getDate()}`
    surface.text(range, C.x, C.y + headSize * 1.2, {
      size: headSize,
      family: p.fontText,
      baseline: 'alphabetic',
      color: INK2,
    })

    const headerH = headSize * 3
    const labelW = C.width * 0.2
    const top = C.y + headerH
    const gridX = C.x + labelW
    const subH = (C.y + C.height - top) / (7 * perDay)

    surface.vline(gridX, top, C.y + C.height, style)
    surface.hline(top, C.x, C.x + C.width, style)

    for (let i = 0; i < 7 * perDay; i++) {
      const y = top + (i + 1) * subH
      surface.hline(y, gridX, C.x + C.width, style)
    }

    for (let d = 0; d < 7; d++) {
      const date = addDays(monday, d)
      const weekday = date.getDay()
      const weekend = weekday === 0 || weekday === 6
      const info = dayInfoOf(date, 1)
      const holiday = info?.holiday?.off === 1
      const blockTop = top + d * perDay * subH
      const blockH = perDay * subH

      const numSize = clamp(Math.min(blockH * 0.34, labelW * 0.42), 3, 16) * scale
      const wdSize = clamp(numSize * 0.28, 1.3, 3.6)
      const capSize = clamp(numSize * 0.3, 1.6, 3.4)
      const showCap = p.showLunar && !!info

      // 三行整体在日期块内垂直居中
      const blockHUsed = wdSize * 1.35 + numSize + (showCap ? capSize * 2.1 : 0)
      const baseline0 = blockTop + (blockH - blockHUsed) / 2 + wdSize * 1.1

      surface.text(WEEK_CN[weekday], C.x, baseline0, {
        size: wdSize,
        family: p.fontText,
        baseline: 'alphabetic',
        color: MUTED,
      })
      surface.text(String(date.getDate()), C.x, baseline0 + numSize, {
        size: numSize,
        family: p.fontDisplay,
        baseline: 'alphabetic',
        color: weekend || holiday ? p.accent : INK,
      })

      if (showCap && info) {
        const label = info.festivals[0] ?? (info.jieQi || dayCaption(info))
        surface.text(
          fitText(surface, label, labelW - 2, { size: capSize, family: p.fontText }),
          C.x,
          baseline0 + numSize + capSize * 1.9,
          { size: capSize, family: p.fontText, baseline: 'alphabetic', color: MUTED },
        )
      }
    }
  },
} satisfies TemplateDefinition<WeekParams>

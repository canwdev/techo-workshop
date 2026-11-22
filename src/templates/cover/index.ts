import { MONTH_NAMES_EN, yearGanZhi } from '@/core/calendar'
import type { Surface } from '@/core/surface'
import { clamp, type Box } from '@/core/units'
import type { TemplateDefinition } from '../types'

type CoverParams = {
  fontDisplay: string
  fontText: string
  fontScale: number
  subtitle: string
  showMonths: boolean
  showGanzhi: boolean
  accent: string
  lineColor: string
  lineWidth: number
}

const INK = '#1f1f1f'
const INK2 = '#5a5a5a'
const MUTED = '#8a8a8a'

const COLS = 3
const ROWS = 4

export default {
  id: 'cover',
  name: '年度封面',
  group: '日历',
  description: '一年一张的封面，含年份大字与十二个月索引',
  layout: 'tile',
  spread: false,
  needsMonth: false,
  needsYear: true,
  params: [
    {
      key: 'subtitle',
      type: 'text',
      label: '副标题',
      default: 'PLANNER',
      placeholder: 'PLANNER',
      hint: '年份下方的小字，可留空',
    },
    { key: 'showMonths', type: 'switch', label: '十二月索引', default: true, hint: '下方列出 01–12 与英文月名' },
    { key: 'showGanzhi', type: 'switch', label: '干支', default: true },
    {
      key: 'fontDisplay',
      type: 'font',
      label: '数字字体',
      default: 'display',
      hint: '年份与月份数字',
    },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans', hint: '月名、干支、副标题' },
    {
      key: 'fontScale',
      type: 'number',
      label: '字号',
      default: 1,
      min: 0.6,
      max: 2,
      step: 0.1,
      unit: '×',
    },
    {
      key: 'lineWidth',
      type: 'number',
      label: '线宽',
      default: 0.22,
      min: 0.08,
      max: 0.8,
      step: 0.02,
      unit: 'mm',
    },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '用于年份大字' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as CoverParams
    const C = ctx.frame
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 3)
    const year = ctx.meta.year
    const gz = yearGanZhi(year, 6)

    let y = C.y

    if (p.showGanzhi) {
      const gzSize = C.height * 0.022 * scale
      surface.text(`${gz.ganZhi} · ${gz.zodiac}`, C.x, y + gzSize * 0.85, {
        size: gzSize,
        family: p.fontText,
        baseline: 'alphabetic',
        color: MUTED,
      })
      y += gzSize * 2.4
    }

    // 年份大字：先按页面比例取字号，再按可用宽度收缩
    let yearSize = Math.min(C.height * 0.26, C.width * 0.62) * scale
    const yearText = String(year)
    const yearW = surface.measure(yearText, { size: yearSize, family: p.fontDisplay })
    const maxW = C.width * 0.94
    if (yearW > maxW) yearSize *= maxW / yearW

    surface.text(yearText, C.x, y + yearSize * 0.74, {
      size: yearSize,
      family: p.fontDisplay,
      baseline: 'alphabetic',
      color: p.accent,
    })
    y += yearSize * 0.96

    if (p.subtitle.trim()) {
      const subSize = C.height * 0.028 * scale
      surface.text(p.subtitle.trim().toUpperCase(), C.x, y + subSize, {
        size: subSize,
        family: p.fontText,
        baseline: 'alphabetic',
        tracking: subSize * 0.32,
        color: INK2,
      })
      y += subSize * 2.1
    }

    if (!p.showMonths) {
      const P = ctx.sheet.pages[0].box
      const margin = Math.max(0, (P.width - C.width) / 2)
      drawCorners(
        surface,
        {
          x: P.x + margin / 2,
          y: P.y + margin / 2,
          width: P.width - margin,
          height: P.height - margin,
        },
        p,
      )
      return
    }

    // 分隔线 + 十二个月索引，整体压在下半页
    const gridTop = y + C.height * 0.07
    const gridBottom = C.y + C.height
    const gridH = Math.max(C.height * 0.2, gridBottom - gridTop)

    surface.hline(gridTop - C.height * 0.035, C.x, C.x + C.width, {
      color: p.lineColor,
      width: p.lineWidth,
    })

    const cellW = C.width / COLS
    const cellH = gridH / ROWS
    const numSize = Math.min(cellH * 0.34, cellW * 0.34) * scale
    const nameSize = numSize * 0.32

    for (let m = 1; m <= 12; m++) {
      const col = (m - 1) % COLS
      const row = Math.floor((m - 1) / COLS)
      const x = C.x + col * cellW
      const top = gridTop + row * cellH
      const baseline = top + numSize * 0.78

      surface.text(String(m).padStart(2, '0'), x, baseline, {
        size: numSize,
        family: p.fontDisplay,
        baseline: 'alphabetic',
        color: INK,
      })

      surface.text(MONTH_NAMES_EN[m - 1], x, baseline + nameSize * 2, {
        size: nameSize,
        family: p.fontText,
        baseline: 'alphabetic',
        color: MUTED,
      })
    }

    // 角线画在页面四角（页边距的一半处），避免压到左上角的干支
    const P = ctx.sheet.pages[0].box
    const margin = Math.max(0, (P.width - C.width) / 2)
    drawCorners(
      surface,
      {
        x: P.x + margin / 2,
        y: P.y + margin / 2,
        width: P.width - margin,
        height: P.height - margin,
      },
      p,
    )
  },
} satisfies TemplateDefinition<CoverParams>

/** 四角短角线，纸感的一点暗示，不画完整边框 */
function drawCorners(surface: Surface, C: Box, p: CoverParams): void {
  const len = Math.min(C.width, C.height) * 0.05
  const style = { color: p.lineColor, width: p.lineWidth }

  const corners: Array<[number, number, number, number]> = [
    [C.x, C.y, 1, 1],
    [C.x + C.width, C.y, -1, 1],
    [C.x, C.y + C.height, 1, -1],
    [C.x + C.width, C.y + C.height, -1, -1],
  ]

  for (const [x, y, dx, dy] of corners) {
    surface.line(x, y, x + len * dx, y, style)
    surface.line(x, y, x, y + len * dy, style)
  }
}

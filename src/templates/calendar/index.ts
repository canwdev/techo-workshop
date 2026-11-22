import {
  buildMonthGrid,
  dayCaption,
  MONTH_NAMES_EN,
  shiftMonth,
  weekdayLabels,
  yearGanZhi,
  type DayInfo,
  type MonthGrid,
} from '@/core/calendar'
import type { Surface } from '@/core/surface'
import { box, clamp, type Box } from '@/core/units'
import { badgeHeight, badgeWidth, drawBadge, drawTable, fitText } from '../shared'
import type { TemplateDefinition } from '../types'

type CalendarParams = {
  weekStart: number
  accent: string
  lineColor: string
  lineWidth: number
  showLunar: boolean
  showFestivals: boolean
  showHoliday: boolean
  showMini: boolean
}

const INK = '#2b2a27'
const INK2 = '#57534c'
const MUTED = '#8b8478'

/** 左页放几天：3 天 + 标签列 ≈ 右页 4 天，列宽自然接近 */
const LEFT_COLS = 3

export default {
  id: 'calendar',
  name: '月历（双页）',
  group: '日历',
  description: '一个月份铺满左右两页，含农历、节气、节日与休 / 班标记',
  layout: 'spread',
  spread: true,
  needsMonth: true,
  params: [
    {
      key: 'weekStart',
      type: 'select',
      label: '一周起始',
      default: 1,
      options: [
        { label: '周一', value: 1 },
        { label: '周日', value: 0 },
      ],
      hint: '中文习惯从周一开始，周末落在右页',
    },
    { key: 'showLunar', type: 'switch', label: '农历 / 节气', default: true },
    { key: 'showFestivals', type: 'switch', label: '节日名', default: true },
    { key: 'showHoliday', type: 'switch', label: '休 / 班', default: true, hint: '依据国务院放假安排，内置 2024–2027' },
    { key: 'showMini', type: 'switch', label: '上月 / 下月', default: true, hint: '左页角落的迷你月历，标签列够宽才显示' },
    { key: 'lineWidth', type: 'number', label: '线宽', default: 0.22, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3d3a34' },
    { key: 'accent', type: 'color', label: '强调色', default: '#b4443a', hint: '月份数字、周末、节日' },
  ],
  draw(ctx) {
    const { surface, sheet, meta } = ctx
    const p = ctx.params as CalendarParams
    const weekStart = (p.weekStart === 0 ? 0 : 1) as 0 | 1
    const grid = buildMonthGrid(meta.year, meta.month, weekStart)

    const L = sheet.pages[0].content
    const R = sheet.pages[1].content

    const labelW = L.width / 4
    const headerH = clamp(L.height * 0.048, 5, 11)
    const gridTop = L.y + headerH
    const gridBottom = L.y + L.height
    const weeks = grid.weeks.length
    const rowH = (gridBottom - gridTop) / weeks

    const leftTable = box(L.x + labelW, gridTop, L.width - labelW, gridBottom - gridTop)
    const rightTable = box(R.x, gridTop, R.width, gridBottom - gridTop)
    const line = { color: p.lineColor, width: p.lineWidth }

    // 表格
    drawTable(surface, leftTable, LEFT_COLS, weeks, line)
    drawTable(surface, rightTable, 7 - LEFT_COLS, weeks, line)

    // 星期表头
    const labels = weekdayLabels(weekStart)
    const headSize = clamp(rowH * 0.17, 2.2, 5.2)
    const headY = L.y + headerH / 2
    for (let i = 0; i < 7; i++) {
      const isLeft = i < LEFT_COLS
      const table = isLeft ? leftTable : rightTable
      const cols = isLeft ? LEFT_COLS : 7 - LEFT_COLS
      const colIdx = isLeft ? i : i - LEFT_COLS
      const cw = table.width / cols
      const abs = (i + weekStart) % 7
      surface.text(labels[i], table.x + colIdx * cw + cw / 2, headY, {
        size: headSize,
        align: 'center',
        baseline: 'middle',
        color: abs === 0 || abs === 6 ? p.accent : INK2,
        family: 'display',
      })
    }

    // 日期格
    grid.weeks.forEach((row, r) => {
      for (let c = 0; c < 7; c++) {
        const day = row[c]
        if (!day) continue
        const isLeft = c < LEFT_COLS
        const table = isLeft ? leftTable : rightTable
        const cols = isLeft ? LEFT_COLS : 7 - LEFT_COLS
        const colIdx = isLeft ? c : c - LEFT_COLS
        const cw = table.width / cols
        const cell = box(table.x + colIdx * cw, table.y + r * rowH, cw, rowH)
        drawDay(surface, day, cell, p)
      }
    })

    drawTitle(surface, L, labelW, meta, p)

    // 标签列太窄时迷你月历会小到看不清，直接不画
    if (p.showMini && labelW >= 22) {
      const minis = [
        { title: '上月', ...shiftMonth(meta.year, meta.month, -1) },
        { title: '下月', ...shiftMonth(meta.year, meta.month, 1) },
      ].map((m) => ({
        label: MONTH_NAMES_EN[m.month - 1].slice(0, 3),
        grid: buildMonthGrid(m.year, m.month, weekStart),
      }))
      drawMinis(surface, L, labelW, minis, p)
    }
  },
} satisfies TemplateDefinition<CalendarParams>

function drawDay(surface: Surface, day: DayInfo, cell: Box, p: CalendarParams): void {
  const pad = clamp(Math.min(cell.width, cell.height) * 0.1, 1.2, 4)
  const inner = cell.width - pad * 2
  const cellRight = cell.x + cell.width
  const numSize = clamp(Math.min(cell.height * 0.27, cell.width * 0.44), 3, 15)
  const weekend = day.weekday === 0 || day.weekday === 6
  const numColor = weekend ? p.accent : INK
  const numText = String(day.day)

  // 数字与其所在「视觉行」的中线，农历与徽标都对这条线居中对齐
  const bandCenter = cell.y + pad + numSize * 0.46

  const numW = surface.text(numText, cell.x + pad, cell.y + pad, {
    size: numSize,
    family: 'display',
    baseline: 'top',
    color: numColor,
  })

  const numEnd = cell.x + pad + numW
  const gap = Math.max(0.5, pad * 0.4)

  // 右上角整组靠右：日期数字 | 休/班 | 农历
  const capSize = clamp(numSize * 0.31, 1.5, 4.4)
  const caption = p.showLunar ? dayCaption(day) : ''
  const capW = caption ? surface.measure(caption, { size: capSize }) : 0
  const hasBadge = p.showHoliday && !!day.holiday
  const bSize = hasBadge ? clamp(numSize * 0.42, 1.5, 5) : 0
  const badgeW = hasBadge ? badgeWidth(bSize) : 0
  const badgeH = hasBadge ? badgeHeight(bSize) : 0

  const topRight = cellRight - pad
  const showCaption = capW > 0 && topRight - capW >= numEnd + gap
  let captionOnSecondLine = false
  let badgeX = topRight - badgeW

  if (hasBadge) {
    const captionLeft = topRight - (showCaption ? capW + gap : 0)
    if (numEnd + gap + badgeW <= captionLeft) {
      // 空间够：紧跟日期数字
      badgeX = numEnd + gap
    } else if (showCaption && captionLeft - gap - badgeW >= numEnd + gap) {
      // 挤一挤：贴到农历左侧
      badgeX = captionLeft - gap - badgeW
    } else {
      // 一行放不下：农历退到下一行，徽标紧贴数字
      captionOnSecondLine = showCaption
      badgeX = Math.min(numEnd + gap, topRight - badgeW)
    }
  }

  const fSize = clamp(numSize * 0.29, 1.4, 4)
  const festival = p.showFestivals && day.festivals.length > 0 ? day.festivals[0] : ''
  const festivalY = cell.y + pad + numSize * 1.12
  let festivalW = 0
  if (festival) {
    festivalW = surface.text(
      fitText(surface, festival, inner, { size: fSize }),
      cell.x + pad,
      festivalY,
      { size: fSize, baseline: 'top', color: p.accent },
    )
  }

  if (showCaption && !captionOnSecondLine) {
    surface.text(caption, topRight, bandCenter, {
      size: capSize,
      align: 'right',
      baseline: 'middle',
      color: day.jieQi ? p.accent : MUTED,
    })
  } else if (showCaption) {
    const room = topRight - (cell.x + pad + festivalW) - (festival ? gap : 0)
    if (capW <= room) {
      surface.text(caption, topRight, festivalY, {
        size: capSize,
        align: 'right',
        baseline: 'top',
        color: day.jieQi ? p.accent : MUTED,
      })
    }
  }

  if (hasBadge && day.holiday && badgeX >= numEnd + gap * 0.5) {
    const by = bandCenter - badgeH / 2
    if (day.holiday.off) {
      drawBadge(surface, '休', badgeX, by, bSize, { color: '#ffffff', background: p.accent })
    } else {
      drawBadge(surface, '班', badgeX, by, bSize, {
        color: MUTED,
        background: 'transparent',
        border: p.lineColor,
      })
    }
  }

  if (day.isToday) {
    surface.dot(cell.x + cell.width - pad - numSize * 0.1, cell.y + pad + numSize * 0.1, numSize * 0.12, p.accent)
  }
}

function drawTitle(
  surface: Surface,
  L: Box,
  labelW: number,
  meta: { year: number; month: number },
  p: CalendarParams,
): void {
  const monthText = String(meta.month)
  let numSize = labelW * 0.92
  const measured = surface.measure(monthText, { size: numSize, family: 'display' })
  if (measured > labelW) numSize *= labelW / measured

  let cy = L.y
  surface.text(monthText, L.x, cy + numSize * 0.72, {
    size: numSize,
    family: 'display',
    baseline: 'alphabetic',
    color: p.accent,
  })
  cy += numSize * 0.94

  // 英文月份，随标签列宽度收缩
  let nameSize = labelW * 0.16
  const name = MONTH_NAMES_EN[meta.month - 1]
  const nameW = surface.measure(name, { size: nameSize, family: 'display', tracking: 0.15 })
  if (nameW > labelW) nameSize *= labelW / nameW
  surface.text(name, L.x, cy + nameSize * 0.82, {
    size: nameSize,
    family: 'display',
    baseline: 'alphabetic',
    color: p.accent,
    tracking: 0.15,
  })
  cy += nameSize * 1.85

  const yearSize = labelW * 0.135
  surface.text(String(meta.year), L.x, cy + yearSize * 0.82, {
    size: yearSize,
    baseline: 'alphabetic',
    color: INK2,
    tracking: 0.18,
  })
  cy += yearSize * 1.9

  const gz = yearGanZhi(meta.year, meta.month)
  const gzSize = labelW * 0.1
  surface.text(`${gz.ganZhi} · ${gz.zodiac}`, L.x, cy + gzSize * 0.84, {
    size: gzSize,
    baseline: 'alphabetic',
    color: MUTED,
  })
}

function drawMinis(
  surface: Surface,
  L: Box,
  labelW: number,
  minis: Array<{ label: string; grid: MonthGrid }>,
  p: CalendarParams,
): void {
  const miniW = labelW * 0.9
  const cellW = miniW / 7
  const rowH = cellW * 0.9
  const titleSize = clamp(miniW * 0.115, 1.5, 4)
  const gap = titleSize * 1.1

  const blocks = minis.map((m) => ({
    ...m,
    height: titleSize * 1.8 + m.grid.weeks.length * rowH,
  }))

  let y = L.y + L.height
  for (let i = blocks.length - 1; i >= 0; i--) {
    const b = blocks[i]
    const top = y - b.height
    if (top < L.y + labelW * 1.9) break

    surface.text(b.label, L.x, top + titleSize * 0.2, {
      size: titleSize,
      baseline: 'top',
      color: MUTED,
    })

    const gTop = top + titleSize * 1.9
    b.grid.weeks.forEach((row, r) => {
      row.forEach((d, c) => {
        if (!d) return
        const weekend = d.weekday === 0 || d.weekday === 6
        surface.text(String(d.day), L.x + c * cellW + cellW / 2, gTop + r * rowH + rowH / 2, {
          size: rowH * 0.52,
          align: 'center',
          baseline: 'middle',
          color: weekend ? p.accent : INK2,
        })
      })
    })

    y = top - gap
  }
}

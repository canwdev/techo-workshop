import {
  buildMonthGrid,
  MONTH_NAMES_EN,
  shiftMonth,
  weekdayLabels,
  yearGanZhi,
  type DayInfo,
  type MonthGrid,
} from '@/core/calendar'
import type { Surface } from '@/core/surface'
import { box, clamp, type Box } from '@/core/units'
import { drawTable, fitText } from '../shared'
import type { TemplateDefinition } from '../types'

type CalendarParams = {
  weekStart: number
  /** 'sans' 黑体 / 'display' 宋体 */
  font: string
  accent: string
  lineColor: string
  lineWidth: number
  showLunar: boolean
  showFestivals: boolean
  showHoliday: boolean
  showMini: boolean
}

const INK = '#232220'
const INK2 = '#5c5852'
const MUTED = '#8b8478'

const WEEK_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** 左页放几天：3 天 + 标签列 ≈ 右页 4 天，列宽自然接近 */
const LEFT_COLS = 3
/** 标签列窄于这个宽度时，迷你月历换成节气/节日清单 */
const MINI_MIN_WIDTH = 22

export default {
  id: 'calendar',
  name: '月历（双页）',
  group: '日历',
  description: '一个月份铺满左右两页，含农历、节气、节日与补班标记',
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
    {
      key: 'font',
      type: 'select',
      label: '字体',
      default: 'sans',
      options: [
        { label: '黑体', value: 'sans' },
        { label: '宋体', value: 'display' },
      ],
      hint: '整页统一字体，数字与文字同一种',
    },
    { key: 'showLunar', type: 'switch', label: '农历 / 节气', default: true },
    { key: 'showFestivals', type: 'switch', label: '节日名', default: true },
    {
      key: 'showHoliday',
      type: 'switch',
      label: '放假 / 补班',
      default: true,
      hint: '放假用主题色，补班在节日后加「· 班」。内置 2024–2027',
    },
    {
      key: 'showMini',
      type: 'switch',
      label: '角标信息',
      default: true,
      hint: '标签列够宽画上月/下月月历，太窄改为本月节气节日清单',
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
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3d3a34' },
    {
      key: 'accent',
      type: 'color',
      label: '主题色',
      default: '#b4443a',
      hint: '放假日期的数字与节日名',
    },
  ],
  draw(ctx) {
    const { surface, sheet, meta } = ctx
    const p = ctx.params as CalendarParams
    const weekStart = (p.weekStart === 0 ? 0 : 1) as 0 | 1
    const grid = buildMonthGrid(meta.year, meta.month, weekStart)

    const L = sheet.pages[0].content
    const R = sheet.pages[1].content

    const labelW = L.width / 4
    const headerH = clamp(L.height * 0.05, 5.2, 11)
    const gridTop = L.y + headerH
    const gridBottom = L.y + L.height
    const weeks = grid.weeks.length
    const rowH = (gridBottom - gridTop) / weeks

    const leftTable = box(L.x + labelW, gridTop, L.width - labelW, gridBottom - gridTop)
    const rightTable = box(R.x, gridTop, R.width, gridBottom - gridTop)
    const line = { color: p.lineColor, width: p.lineWidth }

    // 只画横线与内部竖线，左右两端不要边框
    drawTable(surface, leftTable, LEFT_COLS, weeks, line, false)
    drawTable(surface, rightTable, 7 - LEFT_COLS, weeks, line, false)

    // 星期栏：Mon 一 / Tue 二，单元格之间也画分隔线
    const tables = [
      { table: leftTable, cols: LEFT_COLS, offset: 0 },
      { table: rightTable, cols: 7 - LEFT_COLS, offset: LEFT_COLS },
    ]
    const labels = weekdayLabels(weekStart)
    const headSize = clamp(rowH * 0.13, 1.8, 5)

    for (const t of tables) {
      const cw = t.table.width / t.cols
      for (let i = 1; i < t.cols; i++) {
        surface.vline(t.table.x + cw * i, L.y, gridTop, line)
      }
      for (let i = 0; i < t.cols; i++) {
        const abs = (t.offset + i + weekStart) % 7
        const weekend = abs === 0 || abs === 6
        surface.text(`${WEEK_ABBR[abs]} ${labels[t.offset + i]}`, t.table.x + cw * i + cw / 2, L.y + headerH / 2, {
          size: headSize,
          align: 'center',
          baseline: 'middle',
          color: weekend ? p.accent : INK2,
          family: p.font,
        })
      }
    }

    // 日期格
    const metrics = cellMetrics(surface, leftTable.width / LEFT_COLS, rowH, grid, p)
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
        drawDay(surface, day, cell, p, metrics)
      }
    })

    const titleBottom = drawTitle(surface, L, labelW, meta, p)

    if (p.showMini) {
      if (labelW >= MINI_MIN_WIDTH) {
        const minis = [
          shiftMonth(meta.year, meta.month, -1),
          shiftMonth(meta.year, meta.month, 1),
        ].map((m) => ({
          label: MONTH_NAMES_EN[m.month - 1].slice(0, 3),
          grid: buildMonthGrid(m.year, m.month, weekStart),
        }))
        drawMinis(surface, L, labelW, minis, titleBottom, p)
      } else {
        drawMonthList(surface, L, labelW, grid, titleBottom, p)
      }
    }
  },
} satisfies TemplateDefinition<CalendarParams>

function isRestDay(day: DayInfo, p: CalendarParams): boolean {
  if (p.showHoliday && day.holiday) return day.holiday.off === 1
  return day.weekday === 0 || day.weekday === 6
}

interface DayText {
  primary: string
  secondary: string
  /** 补班标记「 · 班」，放不下时折到第二行 */
  suffix: string
  isFestival: boolean
}

/** 节日挡住农历普通日期；节气始终保留；补班用「· 班」跟在节日后面 */
function cellText(day: DayInfo, p: CalendarParams): DayText {
  const festival = p.showFestivals && day.festivals.length > 0 ? day.festivals[0] : ''
  const jq = p.showLunar ? day.jieQi : ''
  const makeup = !!(p.showHoliday && day.holiday && day.holiday.off === 0)

  if (festival) {
    return {
      primary: festival,
      secondary: jq && !festival.startsWith(jq) ? jq : '',
      suffix: makeup ? ' · 班' : '',
      isFestival: true,
    }
  }
  if (jq) return { primary: jq, secondary: '', suffix: '', isFestival: false }
  if (!p.showLunar) return { primary: '', secondary: '', suffix: '', isFestival: false }

  return {
    primary: day.lunarDay === '初一' ? `${day.lunarMonth}月` : day.lunarDay,
    secondary: '',
    suffix: '',
    isFestival: false,
  }
}

interface CellMetrics {
  pad: number
  numSize: number
  fs: number
  gap: number
  /** 文字放在数字右侧还是下面：整页统一，避免同一页出现两种排法 */
  beside: boolean
  /** 并排时文字列宽，按最宽数字预留，保证每格一致 */
  besideW: number
}

function cellMetrics(
  surface: Surface,
  cellW: number,
  rowH: number,
  grid: MonthGrid,
  p: CalendarParams,
): CellMetrics {
  const pad = clamp(Math.min(cellW, rowH) * 0.1, 1.2, 4)
  const numSize = clamp(Math.min(rowH * 0.28, cellW * 0.32), 3, 15)
  const fs = clamp(Math.min(numSize * 0.34, rowH * 0.115), 1.4, 5)
  const gap = Math.max(0.8, pad * 0.5)
  const maxNumW = surface.measure('88', { size: numSize, family: p.font })
  const besideW = cellW - pad * 2 - maxNumW - gap

  let widest = 0
  for (const d of grid.days) {
    const t = cellText(d, p)
    if (!t.primary) continue
    widest = Math.max(widest, surface.measure(t.primary, { size: fs, family: p.font }))
  }

  return { pad, numSize, fs, gap, beside: widest > 0 && widest <= besideW, besideW }
}

function drawDay(
  surface: Surface,
  day: DayInfo,
  cell: Box,
  p: CalendarParams,
  m: CellMetrics,
): void {
  const cellRight = cell.x + cell.width
  const inner = cell.width - m.pad * 2
  const rest = isRestDay(day, p)

  const numText = String(day.day)
  const numW = surface.measure(numText, { size: m.numSize, family: p.font })
  // 数字与右侧文字共用一条基线，读起来像「日期 + 注」而不是两行各说各话
  const baseline = cell.y + m.pad + m.numSize * 0.78

  surface.text(numText, cell.x + m.pad, baseline, {
    size: m.numSize,
    family: p.font,
    baseline: 'alphabetic',
    color: rest ? p.accent : INK,
  })

  const text = cellText(day, p)
  if (!text.primary) return

  const x = m.beside ? cell.x + m.pad + numW + m.gap : cell.x + m.pad
  const maxW = m.beside ? m.besideW : inner

  let primary = text.primary
  let secondary = text.secondary
  if (text.suffix) {
    if (surface.measure(primary + text.suffix, { size: m.fs, family: p.font }) <= maxW) {
      primary += text.suffix
    } else {
      secondary = [text.suffix.trim(), secondary].filter(Boolean).join(' · ')
    }
  }

  const lineH = m.fs * 1.55
  const line1 = m.beside ? baseline : baseline + m.fs * 1.7

  surface.text(fitText(surface, primary, maxW, { size: m.fs, family: p.font }), x, line1, {
    size: m.fs,
    family: p.font,
    baseline: 'alphabetic',
    color: text.isFestival && rest ? p.accent : INK,
  })

  if (secondary) {
    surface.text(
      fitText(surface, secondary, maxW, { size: m.fs, family: p.font }),
      x,
      line1 + (m.beside ? lineH : m.fs * 1.55),
      { size: m.fs, family: p.font, baseline: 'alphabetic', color: INK },
    )
  }

  if (day.isToday) {
    surface.dot(
      cellRight - m.pad - m.numSize * 0.1,
      cell.y + cell.height - m.pad - m.numSize * 0.1,
      m.numSize * 0.13,
      p.accent,
    )
  }
}

function drawTitle(
  surface: Surface,
  L: Box,
  labelW: number,
  meta: { year: number; month: number },
  p: CalendarParams,
): number {
  const monthText = String(meta.month)
  let numSize = labelW * 0.92
  const measured = surface.measure(monthText, { size: numSize, family: p.font })
  if (measured > labelW) numSize *= labelW / measured

  let cy = L.y
  surface.text(monthText, L.x, cy + numSize * 0.72, {
    size: numSize,
    family: p.font,
    baseline: 'alphabetic',
    color: p.accent,
  })
  cy += numSize * 0.94

  // 英文月份，随标签列宽度收缩
  let nameSize = labelW * 0.16
  const name = MONTH_NAMES_EN[meta.month - 1]
  const nameW = surface.measure(name, { size: nameSize, family: p.font, tracking: 0.15 })
  if (nameW > labelW) nameSize *= labelW / nameW
  surface.text(name, L.x, cy + nameSize * 0.82, {
    size: nameSize,
    family: p.font,
    baseline: 'alphabetic',
    color: p.accent,
    tracking: 0.15,
  })
  cy += nameSize * 1.85

  const yearSize = labelW * 0.135
  surface.text(String(meta.year), L.x, cy + yearSize * 0.82, {
    size: yearSize,
    family: p.font,
    baseline: 'alphabetic',
    color: INK2,
    tracking: 0.18,
  })
  cy += yearSize * 1.9

  const gz = yearGanZhi(meta.year, meta.month)
  const gzSize = labelW * 0.1
  surface.text(`${gz.ganZhi} · ${gz.zodiac}`, L.x, cy + gzSize * 0.84, {
    size: gzSize,
    family: p.font,
    baseline: 'alphabetic',
    color: MUTED,
  })

  return cy + gzSize * 0.84
}

/** 标签列放不下迷你月历时，改成「日期 + 节气/节日」清单，避免整列空白 */
function drawMonthList(
  surface: Surface,
  L: Box,
  labelW: number,
  grid: MonthGrid,
  top: number,
  p: CalendarParams,
): void {
  const entries = grid.days
    .map((d) => ({
      day: d.day,
      label: (p.showFestivals && d.festivals[0]) || (p.showLunar ? d.jieQi : ''),
      rest: isRestDay(d, p),
    }))
    .filter((e) => e.label)

  if (entries.length === 0) return

  const fs = clamp(labelW * 0.125, 1.25, 3.2)
  const rowH = fs * 2
  const numW = fs * 2.2
  const bottom = L.y + L.height
  let y = top + fs * 1.6

  for (const entry of entries) {
    if (y + fs > bottom) break
    surface.text(String(entry.day), L.x + numW, y, {
      size: fs,
      family: p.font,
      baseline: 'top',
      align: 'right',
      color: MUTED,
    })
    surface.text(
      fitText(surface, entry.label, labelW - numW - 0.6, { size: fs, family: p.font }),
      L.x + numW + 0.7,
      y,
      {
        size: fs,
        family: p.font,
        baseline: 'top',
        color: entry.rest ? p.accent : INK2,
      },
    )
    y += rowH
  }
}

function drawMinis(
  surface: Surface,
  L: Box,
  labelW: number,
  minis: Array<{ label: string; grid: MonthGrid }>,
  top: number,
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

  const bottom = L.y + L.height
  let y = top + titleSize * 1.6
  for (const b of blocks) {
    if (y + b.height > bottom) break

    surface.text(b.label, L.x, y + titleSize * 0.2, {
      size: titleSize,
      family: p.font,
      baseline: 'top',
      color: MUTED,
    })

    const gTop = y + titleSize * 1.9
    b.grid.weeks.forEach((row, r) => {
      row.forEach((d, c) => {
        if (!d) return
        const rest = d.weekday === 0 || d.weekday === 6
        surface.text(String(d.day), L.x + c * cellW + cellW / 2, gTop + r * rowH + rowH / 2, {
          size: rowH * 0.52,
          family: p.font,
          align: 'center',
          baseline: 'middle',
          color: rest ? p.accent : INK2,
        })
      })
    })

    y += b.height + gap * 0.8
  }
}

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
  /** 数字与月份名的字体 */
  fontDisplay: string
  /** 农历、星期、年份等文字的字体 */
  fontText: string
  /** 全局字号倍数 */
  fontScale: number
  accent: string
  lineColor: string
  lineWidth: number
  showLunar: boolean
  showFestivals: boolean
  showHoliday: boolean
  showExtra: boolean
}

const INK = '#1f1f1f'
const INK2 = '#5a5a5a'
const MUTED = '#8a8a8a'

const WEEK_ABBR = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** 左页放几天：3 天 + 标签列 ≈ 右页 4 天，列宽自然接近 */
const LEFT_COLS = 3
/** 标签列窄于这个宽度时，迷你月历会小到看不清，直接不画 */
const EXTRA_MIN_WIDTH = 22

export default {
  id: 'calendar',
  name: '月历',
  group: '日历',
  description: '一个月份铺满左右两页，含农历、节气、节日与补班标记',
  layout: 'spread',
  spread: true,
  dateMode: 'month',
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
      key: 'fontDisplay',
      type: 'font',
      label: '数字字体',
      default: 'display',
      hint: '日期数字与月份名',
    },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans', hint: '农历、星期、年份等' },
    {
      key: 'fontScale',
      type: 'number',
      label: '字号',
      default: 1,
      min: 0.6,
      max: 2,
      step: 0.1,
      unit: '×',
      hint: '整页文字统一缩放，不影响线条',
    },
    { key: 'showLunar', type: 'switch', label: '农历 / 节气', default: true },
    { key: 'showFestivals', type: 'switch', label: '节日名', default: true },
    {
      key: 'showHoliday',
      type: 'switch',
      label: '放假 / 补班',
      default: true,
      hint: '放假日用主题色，补班在节日后加「· 班」。内置 2024–2027',
    },
    {
      key: 'showExtra',
      type: 'switch',
      label: '额外信息',
      default: true,
      hint: '标签列够宽时画上月/下月月历，太窄就不显示',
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
    {
      key: 'accent',
      type: 'color',
      label: '主题色',
      default: '#b4443a',
      hint: '只用于放假日期的数字与节日名',
    },
  ],
  draw(ctx) {
    const { surface, sheet, meta } = ctx
    const p = ctx.params as CalendarParams
    const weekStart = (p.weekStart === 0 ? 0 : 1) as 0 | 1
    const grid = buildMonthGrid(meta.year, meta.month, weekStart)
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 3)

    const L = sheet.pages[0].content
    const R = sheet.pages[1].content

    const labelW = L.width / 4
    const headerH = clamp(L.height * 0.038, 3.6, 8)
    const gridTop = L.y + headerH
    const gridBottom = L.y + L.height
    const weeks = grid.weeks.length
    const rowH = (gridBottom - gridTop) / weeks

    const leftTable = box(L.x + labelW, gridTop, L.width - labelW, gridBottom - gridTop)
    const rightTable = box(R.x, gridTop, R.width, gridBottom - gridTop)
    const line = { color: p.lineColor, width: p.lineWidth }

    // 日期格四面封闭；星期栏本身不画边框
    drawTable(surface, leftTable, LEFT_COLS, weeks, line)
    drawTable(surface, rightTable, 7 - LEFT_COLS, weeks, line)

    // 星期栏：Mon 一 / Tue 二，单元格之间也画分隔线
    const tables = [
      { table: leftTable, cols: LEFT_COLS, offset: 0 },
      { table: rightTable, cols: 7 - LEFT_COLS, offset: LEFT_COLS },
    ]
    const labels = weekdayLabels(weekStart)

    // 表头字号只看列宽与页高，**不跟行高走**：否则 4 周的月份（行更高）表头会比 5 周的大一圈
    const cellCW = (L.width - labelW) / LEFT_COLS
    let headSize = clamp(Math.min(cellCW * 0.22, L.height * 0.017), 1.4, 3.2) * scale

    // 英文用数字字体、中文用文字字体，中间留一个比空格更明显的固定间隙
    const headGap = () => headSize * 0.55
    const pairW = (en: string, cn: string) =>
      surface.measure(en, { size: headSize, family: p.fontDisplay }) +
      headGap() +
      surface.measure(cn, { size: headSize, family: p.fontText })

    // 「Wed 三」这类最宽的能塞进格子，否则整体缩小
    let widest = 0
    for (let c = 0; c < 7; c++) widest = Math.max(widest, pairW(WEEK_ABBR[(c + weekStart) % 7], labels[c]))
    const room = cellCW - headSize * 0.5
    if (widest > room) headSize *= room / widest

    for (const t of tables) {
      const cw = t.table.width / t.cols
      for (let i = 0; i < t.cols; i++) {
        const abs = (t.offset + i + weekStart) % 7
        const weekend = abs === 0 || abs === 6
        const en = WEEK_ABBR[abs]
        const cn = labels[t.offset + i]
        const color = weekend ? p.accent : INK2
        const y = L.y + headerH / 2
        const startX = t.table.x + cw * i + cw / 2 - pairW(en, cn) / 2

        const enW = surface.text(en, startX, y, {
          size: headSize,
          family: p.fontDisplay,
          baseline: 'middle',
          color,
        })
        surface.text(cn, startX + enW + headGap(), y, {
          size: headSize,
          family: p.fontText,
          baseline: 'middle',
          color,
        })
      }
    }

    // 日期格
    const metrics = cellMetrics(surface, leftTable.width / LEFT_COLS, rowH, grid, p, scale)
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

    const titleBottom = drawTitle(surface, L, labelW, sheet.pages[0].box.x, meta, p, scale)

    // 额外信息：标签列够宽才放得下迷你月历，太窄直接不显示
    if (p.showExtra && labelW >= EXTRA_MIN_WIDTH) {
      const minis = [
        shiftMonth(meta.year, meta.month, -1),
        shiftMonth(meta.year, meta.month, 1),
      ].map((m) => ({
        label: MONTH_NAMES_EN[m.month - 1].slice(0, 3),
        grid: buildMonthGrid(m.year, m.month, weekStart),
      }))
      drawMinis(surface, L, labelW, minis, titleBottom, p, scale)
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
    }
  }
  if (jq) return { primary: jq, secondary: '', suffix: '' }
  if (!p.showLunar) return { primary: '', secondary: '', suffix: '' }

  return {
    primary: day.lunarDay === '初一' ? `${day.lunarMonth}月` : day.lunarDay,
    secondary: '',
    suffix: '',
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
  scale: number,
): CellMetrics {
  const pad = clamp(Math.min(cellW, rowH) * 0.1, 1.2, 4)
  // 日期字号只有原来的 2/3；小字按更大的比例跟随，免得一起缩成蚂蚁
  const baseNum = clamp(Math.min(rowH * 0.19, cellW * 0.215), 2.2, 11)
  const baseFs = clamp(Math.min(baseNum * 0.45, rowH * 0.115), 1.4, 4.6)

  const numSize = baseNum * scale
  const fs = baseFs * scale
  const gap = Math.max(0.8, pad * 0.5)

  const maxNumW = surface.measure('88', { size: numSize, family: p.fontDisplay })
  const besideW = cellW - pad * 2 - maxNumW - gap

  let widest = 0
  for (const d of grid.days) {
    const t = cellText(d, p)
    if (!t.primary) continue
    widest = Math.max(widest, surface.measure(t.primary, { size: fs, family: p.fontText }))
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
  const numStyle = { size: m.numSize, family: p.fontDisplay }
  const numBox = surface.measureBox(numText, numStyle)
  const top = cell.y + m.pad
  // 固定基线：按字形包围盒算会让 1 / 7 / 3 这种字高不同的数字上下跳
  const numBaseline = top + m.numSize * 0.74

  surface.text(numText, cell.x + m.pad, numBaseline, {
    ...numStyle,
    baseline: 'alphabetic',
    color: rest ? p.accent : INK,
  })

  const text = cellText(day, p)
  if (!text.primary) return

  const x = m.beside ? cell.x + m.pad + numBox.width + m.gap : cell.x + m.pad
  const maxW = m.beside ? m.besideW : inner

  let primary = text.primary
  let secondary = text.secondary
  if (text.suffix) {
    if (surface.measure(primary + text.suffix, { size: m.fs, family: p.fontText }) <= maxW) {
      primary += text.suffix
    } else {
      secondary = [text.suffix.trim(), secondary].filter(Boolean).join(' · ')
    }
  }

  const capStyle = { size: m.fs, family: p.fontText }
  const capBox = surface.measureBox(primary, capStyle)
  const lineH = m.fs * 1.55
  // 并排时顶边对齐；换行时落在数字下方
  const line1 = m.beside
    ? top + capBox.ascent
    : numBaseline + m.numSize * 0.26 + m.fs * 0.9 + capBox.ascent

  // 统一逻辑：只有日期数字用主题色，右侧文字一律墨色，不做任何特例
  surface.text(fitText(surface, primary, maxW, capStyle), x, line1, {
    ...capStyle,
    baseline: 'alphabetic',
    color: INK,
  })

  if (secondary) {
    surface.text(fitText(surface, secondary, maxW, capStyle), x, line1 + lineH, {
      ...capStyle,
      baseline: 'alphabetic',
      color: INK,
    })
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
  pageLeft: number,
  meta: { year: number; month: number },
  p: CalendarParams,
  scale: number,
): number {
  const monthText = String(meta.month)
  let numSize = labelW * 0.68 * scale
  const measured = surface.measure(monthText, { size: numSize, family: p.fontDisplay })
  if (measured > labelW) numSize *= labelW / measured

  const name = MONTH_NAMES_EN[meta.month - 1]
  let nameSize = labelW * 0.135 * scale
  const nameW = surface.measure(name, { size: nameSize, family: p.fontDisplay, tracking: 0.15 })
  if (nameW > labelW) nameSize *= labelW / nameW

  const yearText = String(meta.year)
  const yearSize = labelW * 0.135 * scale
  const gz = yearGanZhi(meta.year, meta.month)
  const gzText = `${gz.ganZhi} · ${gz.zodiac}`
  const gzSize = labelW * 0.1 * scale

  // 四行各自居中：中轴取「纸张左边缘 → 表格左边界」这段视觉留白的中点。
  // 用内容区中点会显得偏右（页边距也算在留白里），所以不按 labelW 算。
  const axis = (pageLeft + L.x + labelW) / 2

  let cy = L.y
  const numStyle = { size: numSize, family: p.fontDisplay }
  surface.text(monthText, surface.inkCenterX(monthText, axis, numStyle), cy + numSize * 0.72, {
    ...numStyle,
    baseline: 'alphabetic',
    color: p.accent,
  })
  cy += numSize * 0.94

  const nameStyle = { size: nameSize, family: p.fontDisplay, tracking: 0.15 }
  surface.text(name, surface.inkCenterX(name, axis, nameStyle), cy + nameSize * 0.82, {
    ...nameStyle,
    baseline: 'alphabetic',
    color: p.accent,
  })
  cy += nameSize * 1.85

  const yearStyle = { size: yearSize, family: p.fontText, tracking: 0.18 }
  surface.text(yearText, surface.inkCenterX(yearText, axis, yearStyle), cy + yearSize * 0.82, {
    ...yearStyle,
    baseline: 'alphabetic',
    color: INK2,
  })
  cy += yearSize * 1.9

  const gzStyle = { size: gzSize, family: p.fontText }
  surface.text(gzText, surface.inkCenterX(gzText, axis, gzStyle), cy + gzSize * 0.84, {
    ...gzStyle,
    baseline: 'alphabetic',
    color: MUTED,
  })

  return cy + gzSize * 0.84
}

function drawMinis(
  surface: Surface,
  L: Box,
  labelW: number,
  minis: Array<{ label: string; grid: MonthGrid }>,
  top: number,
  p: CalendarParams,
  scale: number,
): void {
  const miniW = labelW * 0.9
  const cellW = miniW / 7
  const rowH = cellW * 0.9
  const titleSize = clamp(miniW * 0.115, 1.5, 4) * scale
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
      family: p.fontText,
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
          family: p.fontText,
          align: 'center',
          baseline: 'middle',
          color: rest ? p.accent : INK2,
        })
      })
    })

    y += b.height + gap * 0.8
  }
}

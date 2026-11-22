import { Solar } from 'lunar-javascript'
import { holidayOf, type HolidayDay } from '@/data/holidays'

export const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六']
export const MONTH_NAMES_CN = [
  '一月',
  '二月',
  '三月',
  '四月',
  '五月',
  '六月',
  '七月',
  '八月',
  '九月',
  '十月',
  '十一月',
  '十二月',
]

export const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

const FESTIVAL_ALIAS: Record<string, string> = {
  元旦节: '元旦',
}

/** 主题日 / 国际日在手账日历里只是噪音，不如把位置留给农历 */
const FESTIVAL_NOISE = /^(世界|国际|全国)/
const FESTIVAL_BLOCK = new Set(['万圣节'])

function normalize(name: string): string {
  return FESTIVAL_ALIAS[name] ?? name
}

function isNoise(name: string): boolean {
  return FESTIVAL_NOISE.test(name) || FESTIVAL_BLOCK.has(name)
}

export interface DayInfo {
  year: number
  month: number
  day: number
  /** YYYY-MM-DD */
  key: string
  /** 0 = 周日 */
  weekday: number
  /** 农历日，如「初八」 */
  lunarDay: string
  /** 农历月，含闰，如「闰六」 */
  lunarMonth: string
  /** 节气，仅当天有值 */
  jieQi: string
  /** 节日（农历 + 公历），已去重 */
  festivals: string[]
  /** 法定节假日 / 调休 */
  holiday: HolidayDay | null
  isToday: boolean
}

export interface MonthGrid {
  year: number
  month: number
  /** 该月内所有日期 */
  days: DayInfo[]
  /** 按周分行，空位为 null */
  weeks: Array<Array<DayInfo | null>>
}

function keyOf(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** 0 = 周日 */
export function weekdayOf(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay()
}

function buildDay(year: number, month: number, day: number, today: string): DayInfo {
  const solar = Solar.fromYmd(year, month, day)
  const lunar = solar.getLunar()
  const festivals: string[] = []
  for (const name of [...lunar.getFestivals(), ...solar.getFestivals()]) {
    const n = normalize(name)
    if (isNoise(n) || festivals.includes(n)) continue
    festivals.push(n)
  }
  const key = keyOf(year, month, day)
  return {
    year,
    month,
    day,
    key,
    weekday: solar.getWeek(),
    lunarDay: lunar.getDayInChinese(),
    lunarMonth: lunar.getMonthInChinese(),
    jieQi: lunar.getJieQi(),
    festivals,
    holiday: holidayOf(year, month, day),
    isToday: key === today,
  }
}

const gridCache = new Map<string, MonthGrid>()

/** 组装一个月的日期网格（含前后补位空槽） */
export function buildMonthGrid(year: number, month: number, weekStart: 0 | 1 = 1): MonthGrid {
  const cacheKey = `${year}-${month}-${weekStart}`
  const cached = gridCache.get(cacheKey)
  if (cached) return cached

  const today = keyOf(
    new Date().getFullYear(),
    new Date().getMonth() + 1,
    new Date().getDate(),
  )
  const total = daysInMonth(year, month)
  const days: DayInfo[] = []
  for (let d = 1; d <= total; d++) days.push(buildDay(year, month, d, today))

  const lead = (weekdayOf(year, month, 1) - weekStart + 7) % 7
  const cells: Array<DayInfo | null> = [
    ...Array.from({ length: lead }, () => null),
    ...days,
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const weeks: Array<Array<DayInfo | null>> = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))

  const grid: MonthGrid = { year, month, days, weeks }
  gridCache.set(cacheKey, grid)
  return grid
}

/** 周一到周日（或周日起）排列的星期标签 */
/** 取某一天的信息（复用月度网格的缓存） */
export function dayInfoOf(date: Date, weekStart: 0 | 1 = 1): DayInfo | undefined {
  const grid = buildMonthGrid(date.getFullYear(), date.getMonth() + 1, weekStart)
  return grid.days.find((d) => d.day === date.getDate())
}

export function weekdayLabels(weekStart: 0 | 1): string[] {
  return Array.from({ length: 7 }, (_, i) => WEEKDAY_LABELS[(i + weekStart) % 7])
}

/** 该月的干支年与生肖，取月中以避免立春前后歧义 */
export function yearGanZhi(year: number, month: number): { ganZhi: string; zodiac: string } {
  const mid = Math.min(15, daysInMonth(year, month))
  const lunar = Solar.fromYmd(year, month, mid).getLunar()
  return { ganZhi: lunar.getYearInGanZhi(), zodiac: lunar.getYearShengXiao() }
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const idx = year * 12 + (month - 1) + delta
  return { year: Math.floor(idx / 12), month: (idx % 12) + 1 }
}

/** 格子里顶部小字：优先节气，其次农历初一显示月名，否则农历日 */
export function dayCaption(day: DayInfo): string {
  if (day.jieQi) return day.jieQi
  if (day.lunarDay === '初一') return `${day.lunarMonth}月`
  return day.lunarDay
}

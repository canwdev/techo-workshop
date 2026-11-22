import h2024 from './2024.json'
import h2025 from './2025.json'
import h2026 from './2026.json'
import h2027 from './2027.json'

export interface HolidayDay {
  name: string
  /** YYYY-MM-DD */
  date: string
  /** 1 = 放假（休），0 = 调休上班（班） */
  off: number
}

interface HolidayFile {
  year: number
  days: HolidayDay[]
}

/**
 * 数据来源：https://github.com/NateScarlet/holiday-cn
 * 只保留 name / date / off 三个字段，随构建产物一起打包，离线可用。
 * 新增年份：把 <year>.json 放进本目录并在此登记。
 */
const FILES: Record<number, HolidayFile> = {
  2024: h2024 as HolidayFile,
  2025: h2025 as HolidayFile,
  2026: h2026 as HolidayFile,
  2027: h2027 as HolidayFile,
}

export const HOLIDAY_YEARS: number[] = Object.keys(FILES)
  .map(Number)
  .sort((a, b) => a - b)

const maps = new Map<number, Map<string, HolidayDay>>()

function mapOf(year: number): Map<string, HolidayDay> | null {
  const file = FILES[year]
  if (!file) return null
  let map = maps.get(year)
  if (!map) {
    map = new Map(file.days.map((d) => [d.date, d]))
    maps.set(year, map)
  }
  return map
}

export function hasHolidayData(year: number): boolean {
  return year in FILES
}

export function holidayOf(year: number, month: number, day: number): HolidayDay | null {
  const map = mapOf(year)
  if (!map) return null
  const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return map.get(key) ?? null
}

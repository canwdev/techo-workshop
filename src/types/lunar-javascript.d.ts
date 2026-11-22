declare module 'lunar-javascript' {
  export interface Lunar {
    getYear(): number
    getMonth(): number
    getDay(): number
    getMonthInChinese(): string
    getDayInChinese(): string
    getJieQi(): string
    getFestivals(): string[]
    getOtherFestivals(): string[]
    getYearInGanZhi(): string
    getYearShengXiao(): string
    getDayInGanZhi(): string
  }

  export interface SolarDate {
    getYear(): number
    getMonth(): number
    getDay(): number
    getWeek(): number
    getLunar(): Lunar
    getFestivals(): string[]
    getOtherFestivals(): string[]
    toYmd(): string
  }

  export const Solar: {
    fromYmd(year: number, month: number, day: number): SolarDate
    fromDate(date: Date): SolarDate
  }

  export const Lunar: {
    fromDate(date: Date): Lunar
  }
}

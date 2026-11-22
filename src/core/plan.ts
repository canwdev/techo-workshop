import type { PageMeta, TemplateDefinition } from '@/templates/types'

export interface PlanEntry {
  key: string
  meta: PageMeta
  pageNumber: number
}

export type Scope = 'single' | 'year'

export function metaOf(date: Date): PageMeta {
  return { year: date.getFullYear(), month: date.getMonth() + 1, day: date.getDate(), date }
}

/** 解析 YYYY-MM 或 YYYY-MM-DD，坏值退化成今天 */
export function parseDate(value: string): Date {
  const m = /^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/.exec(String(value ?? '').trim())
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3] ?? 1))
    if (!Number.isNaN(d.getTime())) return d
  }
  return new Date()
}

export function formatDate(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${mm}-${dd}`
}

export function formatMonth(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  d.setDate(d.getDate() + days)
  return d
}

/** 所在周的起始日 */
export function startOfWeek(date: Date, weekStart: 0 | 1): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const diff = (d.getDay() - weekStart + 7) % 7
  return addDays(d, -diff)
}

/**
 * 生成需要渲染的纸张列表。
 * - none：按张数重复
 * - year：一年一张
 * - month：单月 1 张 / 整年 12 张
 * - week：从锚点所在周起连续 count 周
 * - day：从锚点起连续 count 天
 */
export function planSheets(
  template: TemplateDefinition,
  opts: { count: number; scope: Scope; anchor: Date },
): PlanEntry[] {
  const step = template.spread ? 2 : 1
  const anchor = opts.anchor
  const entries: PlanEntry[] = []

  const push = (key: string, date: Date) => {
    entries.push({ key, meta: metaOf(date), pageNumber: entries.length * step + 1 })
  }

  switch (template.dateMode) {
    case 'year': {
      push(`y-${anchor.getFullYear()}`, new Date(anchor.getFullYear(), 0, 1))
      return entries
    }
    case 'month': {
      const year = anchor.getFullYear()
      const months =
        opts.scope === 'year' ? Array.from({ length: 12 }, (_, i) => i + 1) : [anchor.getMonth() + 1]
      for (const m of months) push(`m-${year}-${m}`, new Date(year, m - 1, 1))
      return entries
    }
    case 'week': {
      const first = startOfWeek(anchor, 1)
      const weeks = Math.max(1, Math.round(opts.count))
      for (let i = 0; i < weeks; i++) {
        const d = addDays(first, i * 7)
        push(`w-${formatDate(d)}`, d)
      }
      return entries
    }
    case 'day': {
      const days = Math.max(1, Math.round(opts.count))
      for (let i = 0; i < days; i++) {
        const d = addDays(anchor, i)
        push(`d-${formatDate(d)}`, d)
      }
      return entries
    }
    default: {
      const count = Math.max(1, Math.round(opts.count))
      for (let i = 0; i < count; i++) push(`p-${i}`, anchor)
      return entries
    }
  }
}

export function totalPages(entries: PlanEntry[], template: TemplateDefinition): number {
  if (entries.length === 0) return 0
  const last = entries[entries.length - 1]
  return last.pageNumber + (template.spread ? 1 : 0)
}

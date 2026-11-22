import type { MonthMeta, TemplateDefinition } from '@/templates/types'

export interface PlanEntry {
  key: string
  meta: MonthMeta
  /** 起始页码（1 起） */
  pageNumber: number
}

export type Scope = 'single' | 'year'

export function parseMonth(value: string): MonthMeta {
  const [y, m] = value.split('-').map(Number)
  const now = new Date()
  return {
    year: Number.isFinite(y) && y > 1900 ? y : now.getFullYear(),
    month: Number.isFinite(m) && m >= 1 && m <= 12 ? m : now.getMonth() + 1,
  }
}

export function formatMonth(meta: MonthMeta): string {
  return `${meta.year}-${String(meta.month).padStart(2, '0')}`
}

export function currentMonth(): MonthMeta {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}

/**
 * 生成需要渲染的纸张列表。
 * - 依赖年月的模版：单月 = 1 张（跨页即 2 页）；整年 = 该年 1–12 月
 * - 内页模版：按张数重复
 */
export function planSheets(
  template: TemplateDefinition,
  opts: { count: number; scope: Scope; start: MonthMeta },
): PlanEntry[] {
  const step = template.spread ? 2 : 1
  const entries: PlanEntry[] = []

  if (template.needsYear) {
    return [{ key: `year-${opts.start.year}`, meta: { year: opts.start.year, month: 1 }, pageNumber: 1 }]
  }

  if (template.needsMonth) {
    const months: MonthMeta[] =
      opts.scope === 'year'
        ? Array.from({ length: 12 }, (_, i) => ({ year: opts.start.year, month: i + 1 }))
        : [opts.start]
    months.forEach((meta, i) => {
      entries.push({ key: `${formatMonth(meta)}-${i}`, meta, pageNumber: i * step + 1 })
    })
    return entries
  }

  const count = Math.max(1, Math.round(opts.count))
  for (let i = 0; i < count; i++) {
    entries.push({
      key: `p-${i}`,
      meta: opts.start,
      pageNumber: i * step + 1,
    })
  }
  return entries
}

export function totalPages(entries: PlanEntry[], template: TemplateDefinition): number {
  if (entries.length === 0) return 0
  const last = entries[entries.length - 1]
  return last.pageNumber + (template.spread ? 1 : 0)
}

export function isYearTemplate(template: TemplateDefinition): boolean {
  return !!template.needsYear
}

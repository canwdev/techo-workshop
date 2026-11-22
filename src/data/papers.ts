import raw from './papers.json'
import type { Size } from '@/core/units'

export interface Paper {
  id: string
  name: string
  group: string
  width: number
  height: number
  note: string
}

export const papers = raw as Paper[]

export const CUSTOM_PAPER_ID = 'custom'

export const GROUP_ORDER = ['手账', 'ISO', '国内开本', '打印纸']

export function findPaper(id: string): Paper | undefined {
  return papers.find((p) => p.id === id)
}

export function resolvePaperSize(
  paperId: string,
  orientation: 'portrait' | 'landscape',
  custom: Size,
): Size {
  const base: Size =
    paperId === CUSTOM_PAPER_ID
      ? { width: custom.width, height: custom.height }
      : (() => {
          const p = findPaper(paperId) ?? papers[0]
          return { width: p.width, height: p.height }
        })()

  const [w, h] =
    orientation === 'landscape'
      ? [Math.max(base.width, base.height), Math.min(base.width, base.height)]
      : [Math.min(base.width, base.height), Math.max(base.width, base.height)]

  return { width: w, height: h }
}

export function groupedPapers(): Array<{ group: string; items: Paper[] }> {
  const map = new Map<string, Paper[]>()
  for (const p of papers) {
    const list = map.get(p.group) ?? []
    list.push(p)
    map.set(p.group, list)
  }
  return Array.from(map, ([group, items]) => ({ group, items })).sort(
    (a, b) => GROUP_ORDER.indexOf(a.group) - GROUP_ORDER.indexOf(b.group),
  )
}

import type { TemplateDefinition } from './types'

type Module = { default: TemplateDefinition }

const modules = import.meta.glob<Module>('./*/index.ts', { eager: true })

const GROUP_ORDER = ['内页', '日历']
const PAGE_ORDER = ['lines', 'dot', 'grid', 'todo', 'day', 'tracker', 'drink', 'visit', 'watch']

function pageOrder(id: string): number {
  const i = PAGE_ORDER.indexOf(id)
  return i < 0 ? 99 : i
}

export const templates: TemplateDefinition[] = Object.values(modules)
  .map((m) => m.default)
  .filter((t): t is TemplateDefinition => !!t && typeof t.id === 'string')
  .sort((a, b) => {
    const ga = GROUP_ORDER.indexOf(a.group)
    const gb = GROUP_ORDER.indexOf(b.group)
    return (
      (ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb) ||
      pageOrder(a.id) - pageOrder(b.id) ||
      a.name.localeCompare(b.name, 'zh')
    )
  })

export function getTemplate(id: string): TemplateDefinition {
  return templates.find((t) => t.id === id) ?? templates[0]
}

export function templateGroups(): Array<{ group: string; items: TemplateDefinition[] }> {
  const map = new Map<string, TemplateDefinition[]>()
  for (const t of templates) {
    const list = map.get(t.group) ?? []
    list.push(t)
    map.set(t.group, list)
  }
  return Array.from(map, ([group, items]) => ({ group, items }))
}

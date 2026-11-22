import { computed, ref } from 'vue'
import { buildSheet, type SheetGeometry } from '@/core/geometry'
import { parseDate, planSheets, totalPages, type PlanEntry } from '@/core/plan'
import type { Size } from '@/core/units'
import { resolvePaperSize } from '@/data/papers'
import { getTemplate } from '@/templates/registry'
import { mergeParams, type ParamValue, type ParamValues } from '@/templates/types'
import { useSettings } from './useSettings'

export interface DocSheet extends PlanEntry {
  sheet: SheetGeometry
}

function create() {
  const settings = useSettings()

  const template = computed(() => getTemplate(settings.value.templateId))

  const paperSize = computed<Size>(() =>
    resolvePaperSize(settings.value.paperId, settings.value.orientation, {
      width: settings.value.customWidth,
      height: settings.value.customHeight,
    }),
  )

  const anchor = computed(() => parseDate(settings.value.startDate))

  const entries = computed<PlanEntry[]>(() =>
    planSheets(template.value, {
      count: settings.value.count,
      scope: settings.value.scope,
      anchor: anchor.value,
    }),
  )

  /** 第一张纸的日期：自动参数（干支等）按它推算 */
  const headMeta = computed(
    () => entries.value[0]?.meta ?? { year: anchor.value.getFullYear(), month: anchor.value.getMonth() + 1 },
  )

  // 自动参数的临时覆盖值：不落盘；记下它属于哪一年，换年份即失效
  const overrides = ref<Record<string, { year: number; values: ParamValues }>>({})

  const params = computed<ParamValues>(() => {
    const tpl = template.value
    const saved = { ...(settings.value.params[tpl.id] ?? {}) }
    const auto = tpl.autoParams

    // 自动参数以当前上下文为准，存档里的旧值直接忽略（保证不持久化）
    if (auto) for (const key of auto.keys) delete saved[key]

    const merged = mergeParams(tpl, saved)
    if (auto) Object.assign(merged, auto.compute(headMeta.value))

    const mine = overrides.value[tpl.id]
    if (mine && mine.year === headMeta.value.year) Object.assign(merged, mine.values)

    return merged
  })

  const sheets = computed<DocSheet[]>(() =>
    entries.value.map((entry) => ({
      ...entry,
      sheet: buildSheet(paperSize.value, {
        spread: template.value.spread,
        margins: {
          top: settings.value.margin,
          right: settings.value.margin,
          bottom: settings.value.margin,
          left: settings.value.margin,
        },
        gutter: settings.value.gutter,
        mirrorGutter: settings.value.mirrorGutter,
        bindingSide: settings.value.bindingSide,
        spreadBinding: settings.value.spreadBinding,
        safeInset: settings.value.safeInset,
        firstPageNumber: entry.pageNumber,
      }),
    })),
  )

  const pageTotal = computed(() => totalPages(entries.value, template.value))

  function setParam(key: string, value: ParamValue): void {
    const tpl = template.value

    // 自动参数：只改内存里的临时值，不写存档；换年份自动回到重算结果
    if (tpl.autoParams?.keys.includes(key)) {
      const prev = overrides.value[tpl.id]
      const values = prev && prev.year === headMeta.value.year ? prev.values : {}
      overrides.value[tpl.id] = { year: headMeta.value.year, values: { ...values, [key]: value } }
      return
    }

    settings.value.params[tpl.id] = { ...(settings.value.params[tpl.id] ?? {}), [key]: value }
  }

  function resetParams(): void {
    delete settings.value.params[template.value.id]
    delete overrides.value[template.value.id]
  }

  function selectTemplate(id: string): void {
    settings.value.templateId = id
  }

  return {
    settings,
    template,
    params,
    paperSize,
    entries,
    sheets,
    pageTotal,
    setParam,
    resetParams,
    selectTemplate,
  }
}

export type DocumentApi = ReturnType<typeof create>

let instance: DocumentApi | null = null

export function useDocument(): DocumentApi {
  if (!instance) instance = create()
  return instance
}

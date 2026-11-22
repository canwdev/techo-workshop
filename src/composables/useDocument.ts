import { computed } from 'vue'
import { buildSheet, type SheetGeometry } from '@/core/geometry'
import { planSheets, parseMonth, totalPages, type PlanEntry } from '@/core/plan'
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

  const params = computed<ParamValues>(() =>
    mergeParams(template.value, settings.value.params[template.value.id]),
  )

  const paperSize = computed<Size>(() =>
    resolvePaperSize(settings.value.paperId, settings.value.orientation, {
      width: settings.value.customWidth,
      height: settings.value.customHeight,
    }),
  )

  const start = computed(() => parseMonth(settings.value.startMonth))

  const entries = computed<PlanEntry[]>(() =>
    planSheets(template.value, {
      count: settings.value.count,
      scope: settings.value.scope,
      start: start.value,
    }),
  )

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
        safeInset: settings.value.safeInset,
        firstPageNumber: entry.pageNumber,
      }),
    })),
  )

  const pageTotal = computed(() => totalPages(entries.value, template.value))

  function setParam(key: string, value: ParamValue): void {
    const id = template.value.id
    settings.value.params[id] = { ...params.value, [key]: value }
  }

  function resetParams(): void {
    delete settings.value.params[template.value.id]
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

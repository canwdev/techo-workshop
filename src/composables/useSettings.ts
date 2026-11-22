import { useLocalStorage } from '@vueuse/core'
import { currentMonth, formatMonth } from '@/core/plan'
import type { ParamValues } from '@/templates/types'

export const STORAGE_KEY = 'techo-workshop.v1'
export const SETTINGS_VERSION = 1

export interface Settings {
  version: number
  paperId: string
  orientation: 'portrait' | 'landscape'
  customWidth: number
  customHeight: number
  /** 页边距（mm，四边一致） */
  margin: number
  /** 装订线（mm） */
  gutter: number
  mirrorGutter: boolean
  bindingSide: 'left' | 'right'
  /** 打印机安全区（mm） */
  safeInset: number
  dpi: number
  /** 跨页模版导出时是否拆成左右两张纸 */
  splitSpread: boolean
  showGuides: boolean
  templateId: string
  /** 内页模版张数 */
  count: number
  scope: 'single' | 'year'
  /** YYYY-MM */
  startMonth: string
  params: Record<string, ParamValues>
}

function createDefaults(): Settings {
  return {
    version: SETTINGS_VERSION,
    paperId: 'tn-regular',
    orientation: 'portrait',
    customWidth: 120,
    customHeight: 200,
    margin: 8,
    gutter: 6,
    mirrorGutter: true,
    bindingSide: 'left',
    safeInset: 0,
    dpi: 300,
    splitSpread: true,
    showGuides: true,
    templateId: 'lines',
    count: 8,
    scope: 'single',
    startMonth: formatMonth(currentMonth()),
    params: {},
  }
}

const state = useLocalStorage<Settings>(STORAGE_KEY, createDefaults(), { mergeDefaults: true })

if (state.value.version !== SETTINGS_VERSION) {
  state.value = { ...createDefaults(), ...state.value, version: SETTINGS_VERSION }
}

export function useSettings() {
  return state
}

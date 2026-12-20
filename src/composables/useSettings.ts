import { useLocalStorage } from '@vueuse/core'
import { formatDate } from '@/core/plan'
import type { ParamValues } from '@/templates/types'

export const STORAGE_KEY = 'techo-workshop.v1'
export const SETTINGS_VERSION = 2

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
  /** 双页展开时装订线的落位：中缝 / 整张纸左沿 / 右沿 */
  spreadBinding: 'spine' | 'left' | 'right'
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
  /** 锚点日期 YYYY-MM-DD：月/周/日模版都从这天起算 */
  startDate: string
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
    spreadBinding: 'spine',
    safeInset: 0,
    dpi: 300,
    splitSpread: true,
    showGuides: true,
    templateId: 'lines',
    count: 8,
    scope: 'single',
    startDate: formatDate(new Date()),
    params: {},
  }
}

// 先读原始存档：mergeDefaults 会把缺的键补成默认值，补完就看不出是老数据了
const legacyRaw = (() => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as {
      startMonth?: string
      startDate?: string
    } | null
  } catch {
    return null
  }
})()

const state = useLocalStorage<Settings>(STORAGE_KEY, createDefaults(), { mergeDefaults: true })

// v1 → v2：startMonth(YYYY-MM) 升级成 startDate(YYYY-MM-DD)，保住用户选过的月份
if (legacyRaw?.startMonth && !legacyRaw.startDate) {
  state.value.startDate = `${legacyRaw.startMonth}-01`
}

if (state.value.version !== SETTINGS_VERSION) {
  state.value = { ...createDefaults(), ...state.value, version: SETTINGS_VERSION }
}

// 存档或输入框清空可能留下 null / NaN，回退到默认值避免格式化与几何计算崩溃
{
  const d = createDefaults()
  if (!Number.isFinite(state.value.customWidth)) state.value.customWidth = d.customWidth
  if (!Number.isFinite(state.value.customHeight)) state.value.customHeight = d.customHeight
  if (!Number.isFinite(state.value.margin)) state.value.margin = d.margin
  if (!Number.isFinite(state.value.gutter)) state.value.gutter = d.gutter
  if (!Number.isFinite(state.value.safeInset)) state.value.safeInset = d.safeInset
  if (!Number.isFinite(state.value.dpi)) state.value.dpi = d.dpi
  if (!Number.isFinite(state.value.count)) state.value.count = d.count
}

export function useSettings() {
  return state
}

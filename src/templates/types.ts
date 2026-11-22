import type { SheetGeometry } from '@/core/geometry'
import type { Surface } from '@/core/surface'
import type { Box } from '@/core/units'

export interface ParamOption {
  label: string
  value: string | number
}

interface ParamBase {
  key: string
  label: string
  hint?: string
}

export type NumberParam = ParamBase & {
  type: 'number'
  default: number
  min: number
  max: number
  step: number
  unit?: string
}

export type ColorParam = ParamBase & { type: 'color'; default: string }
export type SelectParam = ParamBase & { type: 'select'; default: string | number; options: ParamOption[] }
export type SwitchParam = ParamBase & { type: 'switch'; default: boolean }
export type MonthParam = ParamBase & { type: 'month'; default: string }
export type TextParam = ParamBase & { type: 'text'; default: string; placeholder?: string }
/** 字体选择，选项来自 core/fonts 的系统字体列表 */
export type FontParam = ParamBase & { type: 'font'; default: string }

export type ParamField =
  | NumberParam
  | ColorParam
  | SelectParam
  | SwitchParam
  | MonthParam
  | TextParam
  | FontParam

export type ParamValue = string | number | boolean
export type ParamValues = Record<string, ParamValue>

/**
 * 每张纸对应的日期。
 * 年/月模版只用 year/month，周/日模版用完整 date。
 */
export interface PageMeta {
  year: number
  month: number
  day: number
  date: Date
}

/** 模版依赖的时间粒度 */
export type DateMode = 'none' | 'month' | 'year' | 'week' | 'day'

export interface DrawContext<P extends ParamValues = ParamValues> {
  surface: Surface
  params: P
  meta: PageMeta
  sheet: SheetGeometry
  /** tile 模版：每个页面的可绘制区；spread 模版：整幅可绘制区 */
  frames: Box[]
  frame: Box
  /** 全书页码，1 起 */
  pageNumber: number
  /** 预览时的辅助线（中缝折叠线等） */
  guides: boolean
}

export interface TemplateDefinition<P extends ParamValues = ParamValues> {
  id: string
  name: string
  group: string
  description: string
  /** tile：按物理尺寸平铺填满；spread：整幅布局，跨页输出 */
  layout: 'tile' | 'spread'
  spread: boolean
  /** 时间粒度：none 按张数，month 按年月，year 一年一张，week 按周，day 按天 */
  dateMode: DateMode
  params: ParamField[]
  /**
   * 依赖上下文自动计算的参数（例如随年份变化的干支）。
   * 这些键**不写入 localStorage**，每次按当前 meta 重算；用户在界面上改过的值
   * 只保留到年份/锚点变化为止，随后自动回到重算值。
   */
  autoParams?: {
    keys: string[]
    compute: (meta: { year: number; month: number }) => ParamValues
  }
  /** 单页模版默认生成张数 */
  defaultCount?: number
  draw(ctx: DrawContext<P>): void
}

export function paramDefaults(template: { params: ParamField[] }): ParamValues {
  const out: ParamValues = {}
  for (const p of template.params) out[p.key] = p.default
  return out
}

export function mergeParams(template: { params: ParamField[] }, saved?: ParamValues): ParamValues {
  return { ...paramDefaults(template), ...(saved ?? {}) }
}

export function isNumberParam(p: ParamField): p is NumberParam {
  return p.type === 'number'
}

export function isSelectParam(p: ParamField): p is SelectParam {
  return p.type === 'select'
}

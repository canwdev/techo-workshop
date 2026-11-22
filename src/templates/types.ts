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

export interface MonthMeta {
  year: number
  month: number
}

export interface DrawContext<P extends ParamValues = ParamValues> {
  surface: Surface
  params: P
  meta: MonthMeta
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
  /** 是否依赖年月 */
  needsMonth: boolean
  /** 是否只需要年份（一年一张，如封面） */
  needsYear?: boolean
  params: ParamField[]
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

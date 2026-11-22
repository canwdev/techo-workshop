import type { SheetGeometry } from './geometry'
import { Surface } from './surface'
import type { Box } from './units'
import type { MonthMeta, ParamValues, TemplateDefinition } from '@/templates/types'

export interface DrawSheetOptions {
  sheet: SheetGeometry
  template: TemplateDefinition
  params: ParamValues
  meta: MonthMeta
  /** 每毫米多少像素 */
  scale: number
  pageNumber: number
  /** 预览辅助线：中缝 */
  guides?: boolean
  background?: string
}

/**
 * 唯一的绘制入口。预览与 PDF 导出都走这里，区别只在于 scale。
 */
export function drawSheet(canvas: HTMLCanvasElement, opts: DrawSheetOptions): void {
  const { sheet, template, params, meta, scale } = opts
  const width = Math.max(1, Math.round(sheet.size.width * scale))
  const height = Math.max(1, Math.round(sheet.size.height * scale))

  if (canvas.width !== width) canvas.width = width
  if (canvas.height !== height) canvas.height = height

  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = opts.background ?? '#ffffff'
  ctx.fillRect(0, 0, width, height)

  const surface = new Surface(ctx, scale, sheet.size)

  const frames: Box[] = template.spread ? [sheet.content] : sheet.pages.map((p) => p.content)

  template.draw({
    surface,
    params,
    meta,
    sheet,
    frames,
    frame: frames[0],
    pageNumber: opts.pageNumber,
    guides: !!opts.guides,
  })

  if (opts.guides && sheet.spread && sheet.pages.length > 1) {
    const foldX = sheet.pages[1].box.x
    surface.vline(foldX, 0, sheet.size.height, {
      color: '#d8d3cb',
      width: 0.15,
      dash: [1.5, 1.5],
    })
  }
}

export function renderSheet(opts: DrawSheetOptions): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  drawSheet(canvas, opts)
  return canvas
}

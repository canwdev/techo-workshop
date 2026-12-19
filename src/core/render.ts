import type { SheetGeometry } from './geometry'
import { Surface } from './surface'
import type { Box } from './units'
import type { PageMeta, ParamValues, TemplateDefinition } from '@/templates/types'

export interface DrawSheetOptions {
  sheet: SheetGeometry
  template: TemplateDefinition
  params: ParamValues
  meta: PageMeta
  /** 每毫米多少像素 */
  scale: number
  pageNumber: number
  /** 预览辅助线：各页可绘制区边界 + 跨页中缝（仅预览，导出不传） */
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

  if (opts.guides) {
    // 预览专属的玫红虚线：和印刷内容明显区分
    const guide = { color: 'rgba(180, 68, 58, 0.55)', width: 0.18, dash: [1.6, 1.2] }

    // 每页可绘制区（扣掉页边距、装订线、安全区之后）
    for (const page of sheet.pages) {
      const c = page.content
      surface.rect(c.x, c.y, c.width, c.height, guide)
    }

    // 跨页折线 / 中缝
    if (sheet.spread && sheet.pages.length > 1) {
      const foldX = sheet.pages[1].box.x
      surface.vline(foldX, 0, sheet.size.height, guide)
    }
  }
}

export function renderSheet(opts: DrawSheetOptions): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  drawSheet(canvas, opts)
  return canvas
}

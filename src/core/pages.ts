import type { SheetGeometry } from './geometry'
import { drawSheet } from './render'
import type { MonthMeta, ParamValues, TemplateDefinition } from '@/templates/types'

export interface PageJob {
  sheet: SheetGeometry
  meta: MonthMeta
  pageNumber: number
}

export interface PageOptions {
  template: TemplateDefinition
  params: ParamValues
  dpi: number
  /** 跨页模版是否拆成左右两页 */
  splitSpread: boolean
}

export interface PageImage {
  canvas: HTMLCanvasElement
  widthMm: number
  heightMm: number
}

/** 单边最大像素，避免 600dpi 的 A3 把内存打爆 */
const MAX_EDGE = 8000

function limitScale(sheet: SheetGeometry, scale: number): number {
  const longest = Math.max(sheet.size.width, sheet.size.height) * scale
  return longest > MAX_EDGE ? scale * (MAX_EDGE / longest) : scale
}

function cropHalf(src: HTMLCanvasElement, half: 0 | 1): HTMLCanvasElement {
  const w = Math.floor(src.width / 2)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = src.height
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, w, src.height)
    ctx.drawImage(src, half === 0 ? 0 : src.width - w, 0, w, src.height, 0, 0, w, src.height)
  }
  return canvas
}

/**
 * 逐页产出位图：PDF、打印、图片导出共用同一套分页逻辑。
 * 一次只持有一张纸的画布，调用方可以边拿边写，避免整本 PDF 堆在内存里。
 */
export async function* iteratePageImages(
  jobs: PageJob[],
  opts: PageOptions,
): AsyncGenerator<PageImage> {
  for (const job of jobs) {
    const scale = limitScale(job.sheet, opts.dpi / 25.4)
    const canvas = document.createElement('canvas')
    drawSheet(canvas, {
      sheet: job.sheet,
      template: opts.template,
      params: opts.params,
      meta: job.meta,
      scale,
      pageNumber: job.pageNumber,
    })

    const pageW = job.sheet.pages[0].box.width
    const pageH = job.sheet.pages[0].box.height

    if (opts.template.spread && opts.splitSpread) {
      yield { canvas: cropHalf(canvas, 0), widthMm: pageW, heightMm: pageH }
      yield { canvas: cropHalf(canvas, 1), widthMm: pageW, heightMm: pageH }
    } else {
      yield { canvas, widthMm: job.sheet.size.width, heightMm: job.sheet.size.height }
    }

    // 让出主线程，进度条才动得起来
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}

/** 页数多的时候降分辨率，否则几十页位图会吃掉几 GB 内存 */
export function printDpiFor(pageCount: number): number {
  if (pageCount <= 4) return 300
  if (pageCount <= 12) return 200
  return 150
}

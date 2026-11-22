import type { SheetGeometry } from './geometry'
import { drawSheet } from './render'
import type { MonthMeta, ParamValues, TemplateDefinition } from '@/templates/types'

export interface PdfSheet {
  sheet: SheetGeometry
  meta: MonthMeta
  pageNumber: number
}

export interface ExportOptions {
  sheets: PdfSheet[]
  template: TemplateDefinition
  params: ParamValues
  dpi: number
  /** 跨页模版是否合并成一整页（默认拆成左右两张） */
  mergeSpread: boolean
  fileName: string
  guides?: boolean
  onProgress?: (ratio: number, label: string) => void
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

export async function exportPdf(opts: ExportOptions): Promise<{ pages: number }> {
  const { jsPDF } = await import('jspdf')
  const holder: { doc: InstanceType<typeof jsPDF> | null } = { doc: null }
  let pages = 0

  const push = (canvas: HTMLCanvasElement, widthMm: number, heightMm: number) => {
    const orientation = widthMm > heightMm ? 'landscape' : 'portrait'
    if (!holder.doc) {
      holder.doc = new jsPDF({ unit: 'mm', format: [widthMm, heightMm], orientation, compress: true })
      holder.doc.setProperties({
        title: opts.fileName.replace(/\.pdf$/i, ''),
        creator: '手账工作室',
      })
    } else {
      holder.doc.addPage([widthMm, heightMm], orientation)
    }
    holder.doc.addImage(
      canvas.toDataURL('image/png'),
      'PNG',
      0,
      0,
      widthMm,
      heightMm,
      undefined,
      'FAST',
    )
    pages++
  }

  for (let i = 0; i < opts.sheets.length; i++) {
    const item = opts.sheets[i]
    const scale = limitScale(item.sheet, opts.dpi / 25.4)
    const canvas = document.createElement('canvas')
    drawSheet(canvas, {
      sheet: item.sheet,
      template: opts.template,
      params: opts.params,
      meta: item.meta,
      scale,
      pageNumber: item.pageNumber,
      guides: opts.guides,
    })

    const split = opts.template.spread && !opts.mergeSpread
    if (split) {
      // 每一半都是「一页」的大小，不是整幅
      const pageW = item.sheet.pages[0].box.width
      const pageH = item.sheet.pages[0].box.height
      push(cropHalf(canvas, 0), pageW, pageH)
      push(cropHalf(canvas, 1), pageW, pageH)
    } else {
      push(canvas, item.sheet.size.width, item.sheet.size.height)
    }

    opts.onProgress?.((i + 1) / opts.sheets.length, `已渲染 ${i + 1} / ${opts.sheets.length} 张`)
    // 让出主线程，进度条才能动
    await new Promise((resolve) => setTimeout(resolve, 0))
  }

  if (!holder.doc) throw new Error('没有可导出的页面')
  holder.doc.save(opts.fileName)
  return { pages }
}

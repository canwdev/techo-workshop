import { iteratePageImages, type PageJob } from './pages'
import type { ParamValues, TemplateDefinition } from '@/templates/types'

export interface ExportOptions {
  jobs: PageJob[]
  template: TemplateDefinition
  params: ParamValues
  dpi: number
  /** 跨页模版是否合并成一整页（默认拆成左右两张） */
  mergeSpread: boolean
  fileName: string
  onProgress?: (ratio: number, label: string) => void
}

export async function exportPdf(opts: ExportOptions): Promise<{ pages: number }> {
  const { jsPDF } = await import('jspdf')
  const holder: { doc: InstanceType<typeof jsPDF> | null } = { doc: null }
  let pages = 0

  const push = (canvas: HTMLCanvasElement, widthMm: number, heightMm: number) => {
    const orientation = widthMm > heightMm ? 'landscape' : 'portrait'
    if (!holder.doc) {
      holder.doc = new jsPDF({
        unit: 'mm',
        format: [widthMm, heightMm],
        orientation,
        compress: true,
      })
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

  const total = opts.jobs.length * (opts.template.spread && !opts.mergeSpread ? 2 : 1)
  let done = 0

  for await (const page of iteratePageImages(opts.jobs, {
    template: opts.template,
    params: opts.params,
    dpi: opts.dpi,
    splitSpread: !opts.mergeSpread,
  })) {
    push(page.canvas, page.widthMm, page.heightMm)
    page.canvas.width = 1
    page.canvas.height = 1
    done++
    opts.onProgress?.(done / Math.max(1, total), `已渲染 ${done} / ${total} 页`)
  }

  if (!holder.doc) throw new Error('没有可导出的页面')
  holder.doc.save(opts.fileName)
  return { pages }
}

import { iteratePageImages, type PageJob } from './pages'
import type { ParamValues, TemplateDefinition } from '@/templates/types'

export interface ExportImagesOptions {
  jobs: PageJob[]
  template: TemplateDefinition
  params: ParamValues
  splitSpread: boolean
  dpi: number
  fileName: string
  onProgress?: (ratio: number, label: string) => void
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

/** 每页一张 PNG，用 JSZip 打包成 zip 下载 */
export async function exportImages(opts: ExportImagesOptions): Promise<{ pages: number }> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const folder = zip.folder(opts.fileName.replace(/\.zip$/i, '')) ?? zip
  let index = 0

  const total = opts.jobs.length * (opts.template.spread && opts.splitSpread ? 2 : 1)

  for await (const page of iteratePageImages(opts.jobs, {
    template: opts.template,
    params: opts.params,
    dpi: opts.dpi,
    splitSpread: opts.splitSpread,
  })) {
    index++
    const blob = await new Promise<Blob | null>((resolve) =>
      page.canvas.toBlob((b) => resolve(b), 'image/png'),
    )
    if (blob) folder.file(`${String(index).padStart(2, '0')}.png`, blob)

    page.canvas.width = 1
    page.canvas.height = 1

    opts.onProgress?.(index / total, `已导出 ${index} / ${total} 页`)
  }

  if (index === 0) throw new Error('没有可导出的页面')

  // PNG 本身已压缩，再压一次只是浪费时间
  const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' })
  saveBlob(blob, opts.fileName)
  return { pages: index }
}

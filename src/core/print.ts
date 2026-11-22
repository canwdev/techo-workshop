import { iteratePageImages, printDpiFor, type PageJob } from './pages'
import type { ParamValues, TemplateDefinition } from '@/templates/types'

export interface PrintOptions {
  jobs: PageJob[]
  template: TemplateDefinition
  params: ParamValues
  splitSpread: boolean
  /** 不传则按页数自动选分辨率 */
  dpi?: number
}

/**
 * 调起浏览器打印。
 * 页面尺寸用动态注入的 @page 规则写死，保证一张纸一页、不留白边。
 */
export async function printDocument(opts: PrintOptions): Promise<number> {
  const cleanup = () => {
    document.getElementById('print-root')?.remove()
    document.getElementById('print-page-size')?.remove()
  }
  cleanup()

  const pageCount = opts.jobs.length * (opts.template.spread && opts.splitSpread ? 2 : 1)
  const dpi = opts.dpi ?? printDpiFor(pageCount)

  const root = document.createElement('div')
  root.id = 'print-root'
  let widthMm = 0
  let heightMm = 0
  let index = 0

  for await (const page of iteratePageImages(opts.jobs, {
    template: opts.template,
    params: opts.params,
    dpi,
    splitSpread: opts.splitSpread,
  })) {
    widthMm = page.widthMm
    heightMm = page.heightMm
    index++

    const wrap = document.createElement('div')
    wrap.className = 'print-page'
    wrap.style.width = `${page.widthMm}mm`
    wrap.style.height = `${page.heightMm}mm`

    const img = document.createElement('img')
    img.src = page.canvas.toDataURL('image/png')
    img.alt = `page ${index}`
    wrap.appendChild(img)
    root.appendChild(wrap)

    page.canvas.width = 1
    page.canvas.height = 1
  }

  if (index === 0) throw new Error('没有可打印的页面')

  const style = document.createElement('style')
  style.id = 'print-page-size'
  style.textContent = `@page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }`
  document.head.appendChild(style)
  document.body.appendChild(root)

  // 等图片解码，否则会打出空白页
  await new Promise((resolve) => setTimeout(resolve, 200))

  const onAfter = () => {
    cleanup()
    window.removeEventListener('afterprint', onAfter)
  }
  window.addEventListener('afterprint', onAfter)

  window.print()

  // Safari 可能不触发 afterprint
  setTimeout(onAfter, 60_000)
  return index
}

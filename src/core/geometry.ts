import { box, type Box, type Insets, type Size, unionBox } from './units'

export type BindingSide = 'left' | 'right'
export type LeafSide = 'left' | 'right' | 'single'

export interface SheetConfig {
  /** 是否展开成左右两页 */
  spread: boolean
  margins: Insets
  /** 装订线宽度（中缝损失） */
  gutter: number
  /** 双面打印时，偶数页的装订线镜像到另一侧 */
  mirrorGutter: boolean
  /** 单页模版的装订侧 */
  bindingSide: BindingSide
  /**
   * 双页展开时的装订位置：
   * - spine（默认）：中缝，左页右沿 + 右页左沿（折页 / 骑马订）
   * - left / right：整张纸的左沿 / 右沿（整张装订成册，不折）
   */
  spreadBinding?: 'spine' | 'left' | 'right'
  /** 打印机不可打印区域，四边额外收缩 */
  safeInset: number
  /** 本张纸的起始页码（1 起） */
  firstPageNumber: number
}

export interface PageGeometry {
  /** 在 sheet 内的序号：0 = 左页 / 单页，1 = 右页 */
  index: number
  pageNumber: number
  leaf: LeafSide
  /** 整页矩形（sheet 坐标） */
  box: Box
  /** 去掉页边距（装订侧取页边距与装订线的较大值）、安全区之后的可绘制区 */
  content: Box
  gutterSide: BindingSide | 'none'
}

export interface SheetGeometry {
  /** 整张纸的尺寸：跨页时宽度为 2 × 页面宽度 */
  size: Size
  spread: boolean
  pages: PageGeometry[]
  /** 所有页面可绘制区的并集，跨页模版用它做整体布局 */
  content: Box
  config: SheetConfig
}

export function buildSheet(size: Size, config: SheetConfig): SheetGeometry {
  const count = config.spread ? 2 : 1
  const pages: PageGeometry[] = []

  for (let i = 0; i < count; i++) {
    const pageBox = box(i * size.width, 0, size.width, size.height)
    const pageNumber = config.firstPageNumber + i
    let leaf: LeafSide = 'single'
    let gutterSide: BindingSide | 'none' = 'none'

    if (count === 2) {
      leaf = i === 0 ? 'left' : 'right'
      // 展开时默认装订线在中缝；也可以让整张纸的左沿 / 右沿留装订边
      const mode = config.spreadBinding ?? 'spine'
      if (mode === 'spine') gutterSide = i === 0 ? 'right' : 'left'
      else if (mode === 'left') gutterSide = i === 0 ? 'left' : 'none'
      else gutterSide = i === 1 ? 'right' : 'none'
    } else if (config.gutter > 0) {
      const mirrored = config.mirrorGutter && pageNumber % 2 === 0
      const base = config.bindingSide
      gutterSide = mirrored ? (base === 'left' ? 'right' : 'left') : base
    }

    const g = config.gutter > 0 && gutterSide !== 'none' ? config.gutter : 0
    // 装订线不叠加在页边距之上：装订侧取两者较大值
    const left = Math.max(config.margins.left, gutterSide === 'left' ? g : 0)
    const rightInset = Math.max(config.margins.right, gutterSide === 'right' ? g : 0)

    const content = box(
      pageBox.x + left,
      pageBox.y + config.margins.top,
      Math.max(10, size.width - left - rightInset),
      Math.max(10, size.height - config.margins.top - config.margins.bottom),
    )

    pages.push({
      index: i,
      pageNumber,
      leaf,
      box: pageBox,
      content: config.safeInset > 0 ? shrink(content, config.safeInset) : content,
      gutterSide,
    })
  }

  return {
    size: { width: size.width * count, height: size.height },
    spread: config.spread,
    pages,
    content: pages.reduce<Box>((acc, p) => unionBox(acc, p.content), pages[0].content),
    config,
  }
}

function shrink(b: Box, amount: number): Box {
  return box(
    b.x + amount,
    b.y + amount,
    Math.max(6, b.width - amount * 2),
    Math.max(6, b.height - amount * 2),
  )
}

/** 页面可绘制区的水平中线以下，便于模版做上下分区 */
export function splitVertical(b: Box, topHeight: number): { top: Box; bottom: Box } {
  const h = Math.min(Math.max(0, topHeight), b.height)
  return {
    top: box(b.x, b.y, b.width, h),
    bottom: box(b.x, b.y + h, b.width, b.height - h),
  }
}

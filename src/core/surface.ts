import type { Box, Size } from './units'

const SANS =
  "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', sans-serif"
const DISPLAY = "Georgia, 'Songti SC', 'STSong', 'SimSun', 'Noto Serif SC', serif"

/** 把参数里的字体值翻译成可直接用的 font-family；系统字体后面兜一层中文栈 */
export function fontStack(family?: string): string {
  if (!family || family === 'sans') return SANS
  if (family === 'display') return DISPLAY
  return `'${family.replace(/["']/g, '')}', ${SANS}`
}

export interface Stroke {
  color?: string
  /** 线宽，mm */
  width?: number
  /** 虚线，mm 为单位 */
  dash?: number[]
  cap?: CanvasLineCap
}

export interface RectStyle extends Stroke {
  fill?: string
  /** 圆角，mm */
  radius?: number
}

export interface TextStyle {
  /** 字号（em 高度），mm */
  size?: number
  /** 'sans' 系统黑体 / 'display' 系统宋体 / 其它按系统字体名处理 */
  family?: 'sans' | 'display' | string
  weight?: number | string
  color?: string
  align?: CanvasTextAlign
  baseline?: 'top' | 'middle' | 'bottom' | 'alphabetic'
  /** 超宽时横向压缩到的宽度（mm） */
  maxWidth?: number
  /** 字距，mm */
  tracking?: number
  italic?: boolean
}

const DEFAULT_COLOR = '#2b2a27'

/**
 * 以毫米为单位的绘制面。
 * 预览与导出共用同一个实现，只是 scale 不同。
 */
export class Surface {
  readonly ctx: CanvasRenderingContext2D
  readonly scale: number
  readonly size: Size

  constructor(ctx: CanvasRenderingContext2D, scale: number, size: Size) {
    this.ctx = ctx
    this.scale = scale
    this.size = size
    ctx.lineCap = 'butt'
    ctx.lineJoin = 'miter'
    ctx.textBaseline = 'alphabetic'
  }

  private px(mm: number): number {
    return mm * this.scale
  }

  /**
   * 把横线的 y / 竖线的 x 对齐到设备像素中心。
   * 0.2 mm 的线在预览里只有 1 px 左右，落在像素边界时会被抗锯齿摊成两条半透明线，
   * 看上去「一条粗一条细」；对齐后每条线都正好压在一个像素上。
   */
  private snapAxis(v: number, widthPx: number): number {
    const p = v * this.scale
    const odd = Math.max(1, Math.round(widthPx)) % 2 === 1
    const snapped = odd ? Math.floor(p) + 0.5 : Math.round(p)
    return snapped / this.scale
  }

  private applyStroke(s: Stroke = {}): void {
    const c = this.ctx
    // 预览时线宽可能小于 1px，保底 0.6px 以免完全消失
    const w = Math.max(0.6, this.px(s.width ?? 0.2))
    c.strokeStyle = s.color ?? DEFAULT_COLOR
    c.lineWidth = w
    c.lineCap = s.cap ?? 'butt'
    c.setLineDash(s.dash ? s.dash.map((d) => this.px(d)) : [])
  }

  line(x1: number, y1: number, x2: number, y2: number, s: Stroke = {}): void {
    const c = this.ctx
    this.applyStroke(s)

    // 正交线对齐像素，斜线保持原样
    const w = Math.max(0.6, this.px(s.width ?? 0.2))
    let ax = x1
    let ay = y1
    let bx = x2
    let by = y2
    if (y1 === y2) {
      ay = by = this.snapAxis(y1, w)
    } else if (x1 === x2) {
      ax = bx = this.snapAxis(x1, w)
    }

    c.beginPath()
    c.moveTo(this.px(ax), this.px(ay))
    c.lineTo(this.px(bx), this.px(by))
    c.stroke()
  }

  hline(y: number, x1: number, x2: number, s: Stroke = {}): void {
    this.line(x1, y, x2, y, s)
  }

  vline(x: number, y1: number, y2: number, s: Stroke = {}): void {
    this.line(x, y1, x, y2, s)
  }

  polyline(points: Array<[number, number]>, s: Stroke = {}): void {
    if (points.length < 2) return
    const c = this.ctx
    this.applyStroke(s)
    c.beginPath()
    c.moveTo(this.px(points[0][0]), this.px(points[0][1]))
    for (let i = 1; i < points.length; i++) c.lineTo(this.px(points[i][0]), this.px(points[i][1]))
    c.stroke()
  }

  rect(x: number, y: number, w: number, h: number, s: RectStyle = {}): void {
    if (w <= 0 || h <= 0) return
    const c = this.ctx
    c.beginPath()
    if (s.radius && c.roundRect) {
      c.roundRect(this.px(x), this.px(y), this.px(w), this.px(h), this.px(s.radius))
    } else {
      c.rect(this.px(x), this.px(y), this.px(w), this.px(h))
    }
    if (s.fill) {
      c.fillStyle = s.fill
      c.fill()
    }
    if (s.color !== 'none') {
      this.applyStroke(s)
      c.stroke()
    } else {
      c.setLineDash([])
    }
  }

  fillRect(x: number, y: number, w: number, h: number, color: string, radius = 0): void {
    const c = this.ctx
    c.beginPath()
    if (radius && c.roundRect) {
      c.roundRect(this.px(x), this.px(y), this.px(w), this.px(h), this.px(radius))
    } else {
      c.rect(this.px(x), this.px(y), this.px(w), this.px(h))
    }
    c.fillStyle = color
    c.fill()
  }

  dot(x: number, y: number, diameter: number, color = DEFAULT_COLOR): void {
    const c = this.ctx
    c.beginPath()
    c.arc(this.px(x), this.px(y), Math.max(0.15, this.px(diameter / 2)), 0, Math.PI * 2)
    c.fillStyle = color
    c.fill()
  }

  private fontString(s: TextStyle): string {
    const family = fontStack(s.family)
    const weight = s.weight ?? 400
    const style = s.italic ? 'italic ' : ''
    return `${style}${weight} ${this.px(s.size ?? 3)}px ${family}`
  }

  measure(content: string, s: TextStyle = {}): number {
    const c = this.ctx
    c.font = this.fontString(s)
    return c.measureText(content).width / this.scale
  }

  /**
   * 真实字形边界（mm）。
   * ascent/descent 用来让字号不同的文字按视觉顶边对齐；
   * inkOffset 用来按“墨迹”而不是“字宽”做水平居中（数字 1 的左侧留白很大）。
   */
  measureBox(
    content: string,
    s: TextStyle = {},
  ): { width: number; ascent: number; descent: number; inkOffset: number } {
    const c = this.ctx
    c.font = this.fontString(s)

    // 字距会影响墨迹宽度，居中时必须一起算
    const spacing = c as CanvasRenderingContext2D & { letterSpacing?: string }
    const tracked = spacing.letterSpacing !== undefined
    if (s.tracking && tracked) spacing.letterSpacing = `${this.px(s.tracking)}px`
    const m = c.measureText(content)
    if (s.tracking && tracked) spacing.letterSpacing = '0px'

    const fallback = (s.size ?? 3) * 0.78
    const left = m.actualBoundingBoxLeft ?? 0
    const right = m.actualBoundingBoxRight ?? m.width
    return {
      width: m.width / this.scale,
      ascent: (m.actualBoundingBoxAscent || fallback) / this.scale,
      descent: (m.actualBoundingBoxDescent ?? 0) / this.scale,
      inkOffset: (left - right) / 2 / this.scale,
    }
  }

  /** 按墨迹居中：返回应当作为 align:'left' 起点的 x */
  inkCenterX(content: string, centerX: number, s: TextStyle = {}): number {
    return centerX + this.measureBox(content, s).inkOffset
  }

  /**
   * 绘制文字。x/y 的含义由 align / baseline 决定。
   * @returns 文字宽度（mm）
   */
  text(content: string, x: number, y: number, s: TextStyle = {}): number {
    if (!content) return 0
    const c = this.ctx
    c.font = this.fontString(s)
    c.fillStyle = s.color ?? DEFAULT_COLOR
    c.textAlign = s.align ?? 'left'
    c.textBaseline = s.baseline === 'top' ? 'top' : s.baseline === 'middle' ? 'middle' : s.baseline === 'bottom' ? 'bottom' : 'alphabetic'

    const tracked = (c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing !== undefined
    if (s.tracking && tracked) {
      ;(c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = `${this.px(s.tracking)}px`
    }

    const px = this.px(x)
    const py = this.px(y)
    if (s.maxWidth) {
      c.fillText(content, px, py, Math.max(1, this.px(s.maxWidth)))
    } else {
      c.fillText(content, px, py)
    }
    const width = c.measureText(content).width / this.scale

    if (s.tracking && tracked) {
      ;(c as CanvasRenderingContext2D & { letterSpacing?: string }).letterSpacing = '0px'
    }
    return width
  }

  /** 在盒内绘制多行文本，超出高度自动截断 */
  textLines(lines: string[], b: Box, s: TextStyle = {}, lineHeight = 1.5): void {
    const size = s.size ?? 3
    const lh = size * lineHeight
    let y = b.y
    for (const line of lines) {
      if (y + size > b.y + b.height) break
      this.text(line, b.x, y + size * 0.8, { ...s, baseline: 'alphabetic' })
      y += lh
    }
  }

  /** 保存/恢复上下文，包裹局部绘制 */
  group(fn: () => void): void {
    this.ctx.save()
    try {
      fn()
    } finally {
      this.ctx.restore()
    }
  }

  clip(b: Box, fn: () => void): void {
    const c = this.ctx
    c.save()
    c.beginPath()
    c.rect(this.px(b.x), this.px(b.y), this.px(b.width), this.px(b.height))
    c.clip()
    try {
      fn()
    } finally {
      c.restore()
    }
  }

  /** 淡出遮罩，用于提示非打印区 */
  fade(b: Box, color: string): void {
    this.ctx.save()
    this.ctx.globalAlpha = 0.25
    this.fillRect(b.x, b.y, b.width, b.height, color)
    this.ctx.restore()
  }
}

export const FONT_DISPLAY = DISPLAY
export const FONT_SANS = SANS

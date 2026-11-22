import type { Surface, TextStyle } from '@/core/surface'
import { center, type Box } from '@/core/units'

export interface LineStyle {
  color: string
  width: number
}

/** 画表格：横线满宽，竖线可按需省掉最左/最右两条 */
export function drawTable(
  surface: Surface,
  b: Box,
  cols: number,
  rows: number,
  style: LineStyle,
  sides = true,
  top = true,
): void {
  for (let i = 0; i <= cols; i++) {
    if (!sides && (i === 0 || i === cols)) continue
    const x = b.x + (b.width / cols) * i
    surface.vline(x, b.y, b.y + b.height, style)
  }
  for (let j = 0; j <= rows; j++) {
    if (!top && j === 0) continue
    const y = b.y + (b.height / rows) * j
    surface.hline(y, b.x, b.x + b.width, style)
  }
}

/** 在盒内水平居中绘制文字，返回宽度 */
export function centerText(
  surface: Surface,
  text: string,
  b: Box,
  style: TextStyle,
  baseline: 'top' | 'middle' | 'bottom' = 'middle',
): number {
  const c = center(b)
  return surface.text(text, c.x, b.y + b.height / 2, { ...style, align: 'center', baseline })
}

export interface BadgeStyle {
  color: string
  background: string
  /** 边框色，为空则不画 */
  border?: string
}

/** 小徽标（休 / 班） */
export function drawBadge(
  surface: Surface,
  text: string,
  x: number,
  y: number,
  size: number,
  style: BadgeStyle,
): void {
  const h = size * 1.5
  const w = size * 1.55
  if (style.background && style.background !== 'transparent') {
    surface.fillRect(x, y, w, h, style.background, size * 0.18)
  }
  if (style.border) {
    surface.rect(x, y, w, h, { color: style.border, width: size * 0.06, radius: size * 0.18 })
  }
  surface.text(text, x + w / 2, y + h / 2, {
    size: size * 0.62,
    color: style.color,
    align: 'center',
    baseline: 'middle',
  })
}

export function badgeWidth(size: number): number {
  return size * 1.55
}

export function badgeHeight(size: number): number {
  return size * 1.5
}

/** 超宽时截断并加省略号（按实际测量宽度） */
export function fitText(
  surface: Surface,
  text: string,
  maxWidth: number,
  style: TextStyle,
): string {
  if (maxWidth <= 0) return ''
  if (surface.measure(text, style) <= maxWidth) return text
  let s = text
  while (s.length > 1 && surface.measure(`${s}…`, style) > maxWidth) s = s.slice(0, -1)
  return `${s}…`
}

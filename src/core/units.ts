/**
 * 单位与几何基础。
 *
 * 全项目只有这一处做 mm ↔ px 换算，其它地方一律使用毫米。
 */

export const MM_PER_INCH = 25.4

export interface Size {
  width: number
  height: number
}

export interface Insets {
  top: number
  right: number
  bottom: number
  left: number
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export function mmToPx(mm: number, dpi: number): number {
  return (mm / MM_PER_INCH) * dpi
}

export function pxToMm(px: number, dpi: number): number {
  return (px / dpi) * MM_PER_INCH
}

export function box(x: number, y: number, width: number, height: number): Box {
  return { x, y, width, height }
}

export function right(b: Box): number {
  return b.x + b.width
}

export function bottom(b: Box): number {
  return b.y + b.height
}

export function center(b: Box): { x: number; y: number } {
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
}

/** 向内收缩（支持统一值或四边不同） */
export function inset(b: Box, i: number | Insets): Box {
  const v: Insets = typeof i === 'number' ? { top: i, right: i, bottom: i, left: i } : i
  return {
    x: b.x + v.left,
    y: b.y + v.top,
    width: Math.max(0, b.width - v.left - v.right),
    height: Math.max(0, b.height - v.top - v.bottom),
  }
}

export function unionBox(a: Box, b: Box): Box {
  const x = Math.min(a.x, b.x)
  const y = Math.min(a.y, b.y)
  return {
    x,
    y,
    width: Math.max(right(a), right(b)) - x,
    height: Math.max(bottom(a), bottom(b)) - y,
  }
}

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value
}

export function clampBox(b: Box, minSize = 4): Box {
  return {
    x: b.x,
    y: b.y,
    width: Math.max(minSize, b.width),
    height: Math.max(minSize, b.height),
  }
}

/**
 * 把 design 尺寸的内容等比放进 container。
 * contain：完整可见，可能留白；cover：填满，可能裁切。
 */
export function fitBox(design: Size, container: Box, mode: 'contain' | 'cover' = 'contain'): Box {
  if (design.width <= 0 || design.height <= 0) return container
  const sx = container.width / design.width
  const sy = container.height / design.height
  const s = mode === 'contain' ? Math.min(sx, sy) : Math.max(sx, sy)
  const width = design.width * s
  const height = design.height * s
  return {
    x: container.x + (container.width - width) / 2,
    y: container.y + (container.height - height) / 2,
    width,
    height,
  }
}

/** 数字格式化，去掉多余的 0：148 → "148"，148.5 → "148.5" */
export function fmtNum(v: number, digits = 2): string {
  const s = v.toFixed(digits).replace(/\.?0+$/, '')
  return s === '' ? '0' : s
}

export function fmtSize(s: Size): string {
  return `${fmtNum(s.width)} × ${fmtNum(s.height)} mm`
}

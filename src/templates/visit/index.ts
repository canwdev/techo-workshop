import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type VisitParams = {
  title: string
  font: string
  fontWeight: number | string
  textColor: string
  lineColor: string
  lineWidth: number
  gridColor: string
  gridWidth: number
  gridSpacing: number
}

const HEART_COLOR = '#d99292'

export default {
  id: 'visit',
  name: '探店打卡',
  group: '内页',
  description: '一页一次探店记录：日期、店名、人均、品名、评分、味道与方格笔记区',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 4,
  params: [
    { key: 'title', type: 'text', label: '标题', default: '美食打卡', placeholder: '留空则不画标题' },
    { key: 'font', type: 'font', label: '字体', default: 'display', hint: '标题、标签与文字' },
    {
      key: 'fontWeight',
      type: 'select',
      label: '字重',
      default: 500,
      options: [
        { label: '极细 100', value: 100 },
        { label: '特细 200', value: 200 },
        { label: '细体 300', value: 300 },
        { label: '常规 400', value: 400 },
        { label: '中等 500', value: 500 },
        { label: '半粗 600', value: 600 },
        { label: '粗体 700', value: 700 },
      ],
    },
    { key: 'textColor', type: 'color', label: '文字颜色', default: '#4a4a4a' },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#bdbdbd', hint: '边框、分隔线与填写线' },
    { key: 'lineWidth', type: 'number', label: '线条宽度', default: 0.15, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'gridColor', type: 'color', label: '方格颜色', default: '#dfdcd6' },
    { key: 'gridWidth', type: 'number', label: '方格线宽', default: 0.1, min: 0.06, max: 0.5, step: 0.02, unit: 'mm' },
    {
      key: 'gridSpacing',
      type: 'number',
      label: '目标格距',
      default: 5,
      min: 3,
      max: 12,
      step: 0.5,
      unit: 'mm',
      hint: '自动微调，按可用空间铺成完整正方形网格',
    },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as VisitParams
    const frame = ctx.frame
    const weight = Number(p.fontWeight) || 500
    const ink = p.textColor || '#4a4a4a'
    const line = { color: p.lineColor, width: p.lineWidth }
    const gridStyle = { color: p.gridColor, width: p.gridWidth }

    const W = frame.width
    const H = frame.height
    const left = frame.x
    const top = frame.y
    const right = left + W
    const bottom = top + H

    const titleSize = clamp(Math.min(W * 0.045, H * 0.032), 4, 10)
    const bodySize = clamp(Math.min(W * 0.026, H * 0.019), 2.4, 5.2)

    const textStyle = {
      size: bodySize,
      family: p.font,
      weight,
      color: ink,
      baseline: 'middle' as const,
    }

    // ── 顶部表头：标题 → 两列两行表单 ──
    const titleBandH = H * 0.07
    const formH = H * 0.12
    const formTop = top + titleBandH
    const headerBottom = formTop + formH
    const formRowH = formH / 2

    const title = p.title.trim()
    if (title) {
      surface.text(title, left, top + titleBandH * 0.5, {
        size: titleSize,
        family: p.font,
        weight,
        color: ink,
        baseline: 'middle',
        maxWidth: W,
      })
    }

    // 标题下方实线
    surface.hline(formTop, left, right, line)

    // 表单中线：横向虚线 + 纵向虚线分隔线
    const dividerX = left + W * 0.48
    const rightFieldX = dividerX + W * 0.025
    surface.hline(formTop + formRowH, left, right, line)
    surface.vline(dividerX, formTop, headerBottom, line)
    surface.hline(headerBottom, left, right, line)

    const formRow1Y = formTop + formRowH * 0.5
    const formRow2Y = formTop + formRowH * 1.5

    surface.text('日期：', left, formRow1Y, textStyle)
    surface.text('店名：', rightFieldX, formRow1Y, textStyle)
    surface.text('人均消费：', rightFieldX, formRow2Y, textStyle)

    // 单人 / 多人勾选项
    const cbSize = bodySize * 0.82
    const drawParty = (label: string, x: number, y: number) => {
      surface.rect(x, y - cbSize / 2, cbSize, cbSize, line)
      surface.text(label, x + cbSize + bodySize * 0.28, y, textStyle)
      return cbSize + bodySize * 0.28 + surface.measure(label, textStyle)
    }
    const singleW = drawParty('单人', left, formRow2Y)
    drawParty('多人', left + singleW + bodySize * 1.2, formRow2Y)

    // ── 地址行（原 Impression 位置，通栏无竖线）──
    const addressTop = headerBottom
    const addressH = H * 0.065
    const addressBottom = addressTop + addressH
    surface.text('地址：', left, addressTop + addressH * 0.5, textStyle)
    surface.hline(addressBottom, left, right, line)

    // ── 内容区：左照片框 + 右三行信息 ──
    const contentTop = addressBottom
    const contentH = H * 0.245
    const contentBottom = contentTop + contentH
    const pad = contentH * 0.035
    const boxTop = contentTop + pad
    const boxBottom = contentBottom - pad
    const boxH = boxBottom - boxTop

    const photoW = W * 0.38
    surface.rect(left, boxTop, photoW, boxH, line)

    const gap = W * 0.04
    const fieldX = left + photoW + gap
    const fieldRowH = boxH / 3

    const fields = ['品名：', '评分：', '味道：']
    fields.forEach((label, i) => {
      const rowMid = boxTop + fieldRowH * (i + 0.5)
      const labelW = surface.text(label, fieldX, rowMid, textStyle)
      const lineStart = fieldX + labelW + bodySize * 0.2
      if (right - lineStart > bodySize) {
        surface.hline(rowMid + bodySize * 0.72, lineStart, right, line)
      }
    })

    // 评分行的五颗爱心
    const scoreY = boxTop + fieldRowH * 1.5
    const scoreLabelW = surface.measure('评分：', textStyle)
    const heartSize = clamp(Math.min(fieldRowH * 0.32, bodySize * 1.25), 2.2, 6)
    const heartStep = heartSize * 1.35
    const heartStart = fieldX + scoreLabelW + bodySize * 0.25
    for (let i = 0; i < 5; i++) {
      surface.text('♡', heartStart + i * heartStep, scoreY, {
        size: heartSize,
        family: p.font,
        weight,
        color: HEART_COLOR,
        baseline: 'middle',
      })
    }

    // ── 下方方格笔记区 ──
    const notesTop = contentBottom
    surface.hline(notesTop, left, right, line)
    const target = clamp(Number(p.gridSpacing) || 5, 2, 20)
    const notesH = bottom - notesTop
    // 自动按可用空间计算正方形格宽：横向刚好铺满，纵向取完整行数
    const colsMin = Math.max(1, Math.ceil(W / (target * 1.3)))
    const colsMax = Math.max(colsMin, Math.floor(W / (target * 0.75)))
    let cols = Math.max(1, Math.round(W / target))
    let cell = W / cols
    let rows = Math.max(1, Math.floor(notesH / cell + 1e-6))
    let bestCost = notesH - rows * cell + Math.abs(cell - target) * 0.2
    for (let c = colsMin; c <= colsMax; c++) {
      const size = W / c
      const r = Math.floor(notesH / size + 1e-6)
      if (r < 1) continue
      const cost = notesH - r * size + Math.abs(size - target) * 0.2
      if (cost < bestCost) {
        bestCost = cost
        cols = c
        cell = size
        rows = r
      }
    }
    const gridBottom = Math.min(bottom, notesTop + rows * cell)
    for (let c = 0; c <= cols; c++) {
      const x = c === cols ? right : left + c * cell
      surface.vline(x, notesTop, gridBottom, gridStyle)
    }
    for (let r = 0; r <= rows; r++) {
      const y = r === rows ? gridBottom : notesTop + r * cell
      surface.hline(y, left, right, gridStyle)
    }
    // 底部实线边框落在网格终止处
    surface.hline(gridBottom, left, right, line)
  },
} satisfies TemplateDefinition<VisitParams>

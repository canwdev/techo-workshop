import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type DrinkParams = {
  blocks: number
  font: string
  fontWeight: number | string
  textColor: string
  lineColor: string
  lineWidth: number
}

const DRINKS = ['奶茶', '果茶', '咖啡']

export default {
  id: 'drink',
  name: '饮品打卡',
  group: '内页',
  description: '每页多组饮品记录：日期、花费、本年杯数、类型与评分 + 备注区',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 4,
  params: [
    { key: 'blocks', type: 'number', label: '每页组数', default: 2, min: 1, max: 5, step: 1, unit: '组' },
    { key: 'font', type: 'font', label: '字体', default: 'sans', hint: '标签、类型与记录文字' },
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
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#BDBDBD', hint: '卡片边框、分隔线、勾选框与填写线' },
    { key: 'lineWidth', type: 'number', label: '线条宽度', default: 0.15, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as DrinkParams
    const weight = Number(p.fontWeight) || 500
    const ink = p.textColor || '#4a4a4a'
    const line = { color: p.lineColor, width: p.lineWidth }
    const blocks = clamp(Math.round(Number(p.blocks) || 2), 1, 6)
    const frame = ctx.frame

    const gap = blocks > 1 ? frame.height * 0.055 : 0
    const blockH = (frame.height - gap * (blocks - 1)) / blocks
    const labelH = blockH * 0.1
    const cardH = blockH - labelH

    for (let b = 0; b < blocks; b++) {
      const bx = frame.x
      const by = frame.y + b * (blockH + gap)
      const cardX = bx
      const cardY = by + labelH
      const cardW = frame.width

      const padX = cardW * 0.035
      const innerX = cardX + padX
      const innerRight = cardX + cardW - padX

      // 表头两行整体加高、字号放大，底部留出舒展的书写区
      const row1H = cardH * 0.17
      const row2H = cardH * 0.175
      const headerBottom = cardY + row1H + row2H

      const baseSize = clamp(Math.min(row1H * 0.56, row2H * 0.5, cardW * 0.062), 2.6, 9)
      const textStyle = {
        size: baseSize,
        family: p.font,
        weight,
        color: ink,
      }

      // DATE / COST 标签（卡片上方）
      const labelSize = baseSize * 0.88
      const labelStyle = {
        size: labelSize,
        family: p.font,
        weight,
        color: ink,
        baseline: 'middle' as const,
      }
      const labelY = by + labelH * 0.45
      surface.text('DATE:', cardX + padX, labelY, labelStyle)
      surface.text('COST:', cardX + cardW * 0.56, labelY, labelStyle)

      // 卡片外框
      surface.rect(cardX, cardY, cardW, cardH, line)

      // 第一行：本年第 __ 杯 + 评分
      const row1Mid = cardY + row1H * 0.52
      const blankW = baseSize * 2.1
      const prefix = '本年第'
      const prefixW = surface.text(prefix, innerX, row1Mid, {
        ...textStyle,
        baseline: 'middle',
      })
      const blankX = innerX + prefixW + baseSize * 0.15
      surface.hline(row1Mid + baseSize * 0.46, blankX, blankX + blankW, line)
      surface.text('杯', blankX + blankW + baseSize * 0.15, row1Mid, {
        ...textStyle,
        baseline: 'middle',
      })

      const scoreBlankW = baseSize * 2.2
      const scoreLineEnd = innerRight
      const scoreLineStart = scoreLineEnd - scoreBlankW
      surface.hline(row1Mid + baseSize * 0.46, scoreLineStart, scoreLineEnd, line)
      surface.text('评分：', scoreLineStart - baseSize * 0.15, row1Mid, {
        ...textStyle,
        baseline: 'middle',
        align: 'right',
      })

      // 第二行：勾选项（自动缩放以适配行宽）
      const row2Mid = cardY + row1H + row2H * 0.52
      const itemGapMin = (s: number) => s * 0.5
      const measureRow = (s: number) => {
        const cb = s * 0.82
        const cbGap = s * 0.28
        const widths: number[] = []
        const itemGaps: number[] = []
        for (const name of DRINKS) {
          itemGaps.push(cbGap)
          widths.push(cb + cbGap + surface.measure(name, { ...textStyle, size: s }))
        }
        const parenW = surface.measure('(', { ...textStyle, size: s })
        itemGaps.push(cbGap)
        widths.push(cb + cbGap + parenW + s * 2.3 + parenW)
        return { widths, itemGaps }
      }

      let rowSize = baseSize
      let row = measureRow(rowSize)
      const available = innerRight - innerX
      const widthsCount = DRINKS.length + 1
      const minGaps = (s: number) => itemGapMin(s) * (widthsCount - 1)
      let totalWidth = row.widths.reduce((a, c) => a + c, 0) + minGaps(rowSize)
      if (totalWidth > available) {
        rowSize = rowSize * (available / totalWidth)
        row = measureRow(rowSize)
        totalWidth = row.widths.reduce((a, c) => a + c, 0) + minGaps(rowSize)
      }
      const gapSpace = Math.max(0, (available - (row.widths.reduce((a, c) => a + c, 0))) / (widthsCount - 1))

      const cbSize = rowSize * 0.82
      let cursor = innerX
      DRINKS.forEach((name, i) => {
        const cbY = row2Mid - cbSize / 2
        surface.rect(cursor, cbY, cbSize, cbSize, line)
        surface.text(name, cursor + cbSize + row.itemGaps[i], row2Mid, {
          ...textStyle,
          size: rowSize,
          baseline: 'middle',
        })
        cursor += row.widths[i] + gapSpace
      })

      // 自定义：☐ (   )
      const cbY = row2Mid - cbSize / 2
      surface.rect(cursor, cbY, cbSize, cbSize, line)
      const parenX = cursor + cbSize + row.itemGaps[DRINKS.length]
      const openW = surface.text('(', parenX, row2Mid, {
        ...textStyle,
        size: rowSize,
        baseline: 'middle',
      })
      surface.text(')', parenX + openW + rowSize * 2.3, row2Mid, {
        ...textStyle,
        size: rowSize,
        baseline: 'middle',
      })

      // 表头与备注区之间的虚线分隔
      surface.hline(headerBottom, cardX, cardX + cardW, {
        ...line,
        dash: [0.8, 0.55],
      })
    }
  },
} satisfies TemplateDefinition<DrinkParams>

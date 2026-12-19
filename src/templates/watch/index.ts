import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type WatchParams = {
  lang: string
  blocks: number
  font: string
  fontWeight: number | string
  textColor: string
  lineColor: string
  gridWidth: number
}

const FIELDS = ['Title:', 'Type:', 'Platform:']
const COLS = 10
const ROWS = 4
const CELLS = COLS * ROWS

export default {
  id: 'watch',
  name: '追剧打卡',
  group: '内页',
  description: '每页多组剧集记录：标题、类型、平台、日期 + 01–40 集打卡格',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 4,
  params: [
    {
      key: 'lang',
      type: 'select',
      label: '语言',
      default: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: '中文', value: 'zh' },
      ],
    },
    { key: 'blocks', type: 'number', label: '每页组数', default: 2, min: 1, max: 4, step: 1, unit: '组' },
    { key: 'font', type: 'font', label: '字体', default: 'sans', hint: '标签、集数与标题' },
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
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#BDBDBD', hint: '所有虚线（书写位、网格、右侧方框）' },
    { key: 'gridWidth', type: 'number', label: '网格线宽', default: 0.15, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as WatchParams
    const weight = Number(p.fontWeight) || 500
    const zh = p.lang === 'zh'
    const labels = zh
      ? { fields: ['剧名：', '类型：', '平台：'], date: '日期：', rate: '评分：' }
      : { fields: FIELDS, date: 'Date:', rate: 'Rate:' }
    const ink = p.textColor || '#4a4a4a'
    const blocks = clamp(Math.round(Number(p.blocks) || 2), 1, 6)
    const frame = ctx.frame
    const gap = blocks > 1 ? frame.height * 0.05 : 0
    const blockH = (frame.height - gap * (blocks - 1)) / blocks
    // 每组实际用掉 field 0.42 + 间隔 0.02 + 网格 0.5 = 0.94 blockH，
    // 剩余高度上下均分，让整叠内容相对可绘制区垂直居中
    const usedPerBlock = blockH * 0.94
    const totalUsedH = usedPerBlock * blocks + gap * (blocks - 1)
    const stackTop = frame.y + (frame.height - totalUsedH) / 2

    const fieldLine = { color: p.lineColor, width: p.gridWidth, dash: [0.35, 0.3] }
    const gridLine = { color: p.lineColor, width: p.gridWidth }
    const boxLine = { color: p.lineColor, width: p.gridWidth, dash: [0.3, 0.3] }

    for (let b = 0; b < blocks; b++) {
      const bx = frame.x
      const by = stackTop + b * (usedPerBlock + gap)
      const bw = frame.width

      const fieldsH = blockH * 0.42
      const fieldRowH = fieldsH / (FIELDS.length + 1)
      const gridH = blockH * 0.5
      const gridTop = by + fieldsH + blockH * 0.02
      const cellW = bw / COLS
      const cellH = gridH / ROWS

      // 左侧标签：每行文字在行内垂直居中，虚线作为相邻两行文字的分隔线，落在行间正中
      const labelSize = clamp(Math.min(fieldRowH * 0.46, bw * 0.045), 1.8, 6)
      const lineRight = bx + bw * 0.62
      const textStyle = {
        size: labelSize,
        family: p.font,
        weight,
        baseline: 'middle' as const,
        color: ink,
      }
      labels.fields.forEach((label, i) => {
        surface.text(label, bx, by + (i + 0.5) * fieldRowH, textStyle)
      })
      // 前三行下方的分隔线：位于上下两行中心的正中（行边界）
      for (let i = 1; i < labels.fields.length + 1; i++) {
        const lineY = by + i * fieldRowH
        surface.hline(lineY, bx, lineRight, fieldLine)
      }
      const lastRowY = by + (labels.fields.length + 0.5) * fieldRowH
      surface.text(labels.date, bx, lastRowY, textStyle)
      surface.text(labels.rate, bx + bw * 0.32, lastRowY, textStyle)

      // 右侧直角虚线方框（与网格线同色同样式），比例 42:57，在右侧空白区居中偏右
      const boxH = fieldsH * 0.85
      const boxW = (boxH * 42) / 57
      const boxY = by + (fieldsH - boxH) / 2
      const regionStart = lineRight
      const regionEnd = bx + bw
      const centerX = regionStart + (regionEnd - regionStart) * 0.58
      const boxX = clamp(centerX - boxW / 2, regionStart, Math.max(regionStart, regionEnd - boxW))
      surface.rect(boxX, boxY, boxW, boxH, boxLine)

      // 40 格集数表
      for (let c = 0; c <= COLS; c++) {
        const x = bx + c * cellW
        surface.vline(x, gridTop, gridTop + gridH, gridLine)
      }
      for (let r = 0; r <= ROWS; r++) {
        const y = gridTop + r * cellH
        surface.hline(y, bx, bx + bw, gridLine)
      }

      const numSize = clamp(Math.min(cellW * 0.34, cellH * 0.4), 1.2, 4)
      const numStyle = {
        size: numSize,
        family: p.font,
        weight,
        color: ink,
        align: 'center' as const,
        baseline: 'middle' as const,
      }
      for (let n = 0; n < CELLS; n++) {
        const c = n % COLS
        const r = Math.floor(n / COLS)
        const label = String(n + 1).padStart(2, '0')
        const cx = bx + (c + 0.5) * cellW
        const cy = gridTop + (r + 0.5) * cellH
        surface.text(label, cx, cy, numStyle)
      }
    }
  },
} satisfies TemplateDefinition<WatchParams>

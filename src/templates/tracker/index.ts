import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type TrackerParams = {
  title: string
  font: string
  lineColor: string
  lineWidth: number
  gridColor: string
  gridWidth: number
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = 31

export default {
  id: 'tracker',
  name: '年度追踪',
  group: '内页',
  description: '12 个月 × 31 天的年度打卡表，顶部可写标题',
  layout: 'tile',
  spread: false,
  dateMode: 'none',
  defaultCount: 4,
  params: [
    { key: 'title', type: 'text', label: '标题', default: 'YEARLY TRACKER', placeholder: '留空则不画标题' },
    { key: 'font', type: 'font', label: '字体', default: 'sans', hint: '标题、月份与日期数字' },
    { key: 'lineWidth', type: 'number', label: '边框线宽', default: 0.2, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'lineColor', type: 'color', label: '文字 / 边框颜色', default: '#000000', hint: '标题、月份、日期与外边框一起变色' },
    { key: 'gridWidth', type: 'number', label: '内线线宽', default: 0.15, min: 0.08, max: 0.8, step: 0.02, unit: 'mm' },
    { key: 'gridColor', type: 'color', label: '内线颜色', default: '#BDBDBD' },
  ],
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as TrackerParams
    const frame = ctx.frame

    const gridStyle = { color: p.gridColor, width: p.gridWidth }

    // 顶部标题行
    const title = p.title.trim()
    const titleSize = clamp(frame.width * 0.048, 4, 10)
    const bandH = title ? titleSize * 1.7 : 0

    if (title) {
      const baseline = frame.y + titleSize * 1.05
      surface.text(title, frame.x, baseline, {
        size: titleSize,
        family: p.font,
        weight: 500,
        tracking: titleSize * 0.1,
        color: p.lineColor,
        baseline: 'alphabetic',
      })
      const noteSize = titleSize * 0.55
      const titleW = surface.measureBox(title, {
        size: titleSize,
        family: p.font,
        weight: 500,
        tracking: titleSize * 0.1,
      }).width
      const noteX = Math.max(frame.x + frame.width * 0.68, frame.x + titleW + titleSize * 0.5)
      surface.text('Title:', noteX, baseline, {
        size: noteSize,
        family: p.font,
        weight: 500,
        tracking: noteSize * 0.06,
        color: p.lineColor,
        baseline: 'alphabetic',
      })
    }

    // 表格区域：标签列 + 12 个月列，31 天行 + 月份表头
    const gx = frame.x
    const gy = frame.y + bandH
    const gw = frame.width
    const gh = frame.height - bandH

    const rowH = gh / (DAYS + 1.2)
    const headerH = rowH * 1.2
    const monthW = gw / (12 + 0.65)
    const labelW = monthW * 0.65
    const labelX = gx + labelW
    const tableBottom = gy + gh

    // 内部虚线网格
    for (let r = 1; r < DAYS; r++) {
      const y = gy + headerH + r * rowH
      surface.hline(y, gx, gx + gw, gridStyle)
    }
    for (let m = 1; m < 12; m++) {
      const x = labelX + m * monthW
      surface.vline(x, gy, tableBottom, gridStyle)
    }
    const labelDivider = { color: p.lineColor, width: p.lineWidth * 0.75 }
    surface.vline(labelX, gy, tableBottom, labelDivider)
    surface.hline(gy + headerH, gx, gx + gw, labelDivider)

    // 外边框
    surface.rect(gx, gy, gw, gh, { color: p.lineColor, width: p.lineWidth })

    // 月份表头
    const monthSize = clamp(Math.min(monthW * 0.34, headerH * 0.5), 1.2, 3.8)
    MONTHS.forEach((name, i) => {
      const cx = labelX + (i + 0.5) * monthW
      const cy = gy + headerH * 0.52
      surface.text(name, cx, cy, {
        size: monthSize,
        family: p.font,
        weight: 500,
        align: 'center',
        baseline: 'middle',
        color: p.lineColor,
      })
    })

    // 行号 1–31
    const daySize = clamp(Math.min(rowH * 0.52, labelW * 0.62), 1.2, 3.6)
    for (let d = 1; d <= DAYS; d++) {
      const cy = gy + headerH + (d - 0.5) * rowH
      surface.text(String(d), gx + labelW / 2, cy, {
        size: daySize,
        family: p.font,
        align: 'center',
        baseline: 'middle',
        color: p.lineColor,
      })
    }
  },
} satisfies TemplateDefinition<TrackerParams>

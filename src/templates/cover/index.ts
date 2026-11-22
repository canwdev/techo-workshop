import { yearGanZhi } from '@/core/calendar'
import { clamp } from '@/core/units'
import type { TemplateDefinition } from '../types'

type CoverParams = {
  fontDisplay: string
  fontText: string
  fontScale: number
  subtitle: string
  showLines: boolean
  lineGap: number
  showGanzhi: boolean
  /** 干支自定义文字：空 → 自动生成；全空格 → 隐藏且不占高度 */
  ganzhiText: string
  accent: string
  lineColor: string
  lineWidth: number
}

const INK2 = '#5a5a5a'
const MUTED = '#8a8a8a'

/** 某年的干支文字，如「丁未 · 羊」 */
function ganzhiLine(year: number): string {
  const gz = yearGanZhi(year, 6)
  return `${gz.ganZhi} · ${gz.zodiac}`
}

export default {
  id: 'cover',
  name: '年度封面',
  group: '日历',
  description: '一年一张的封面，年份大字 + 横向书写线',
  layout: 'tile',
  spread: false,
  dateMode: 'year',
  params: [
    {
      key: 'subtitle',
      type: 'text',
      label: '副标题',
      default: 'PLANNER',
      placeholder: 'PLANNER',
      hint: '年份下方的小字，可留空',
    },
    { key: 'showLines', type: 'switch', label: '书写线', default: true, hint: '副标题下方铺横向线条' },
    {
      key: 'lineGap',
      type: 'number',
      label: '行距',
      default: 9,
      min: 4,
      max: 24,
      step: 0.5,
      unit: 'mm',
      hint: '书写线间距；行数按填满下方区域取整',
    },
    { key: 'showGanzhi', type: 'switch', label: '干支', default: true },
    {
      key: 'ganzhiText',
      type: 'text',
      label: '干支文字',
      default: '',
      placeholder: '丙午 · 马',
      hint: '随年份自动生成；删空则不占高度，只填空格会留一行空白',
    },
    {
      key: 'fontDisplay',
      type: 'font',
      label: '数字字体',
      default: 'display',
      hint: '年份数字',
    },
    { key: 'fontText', type: 'font', label: '文字字体', default: 'sans', hint: '干支、副标题' },
    {
      key: 'fontScale',
      type: 'number',
      label: '字号',
      default: 1,
      min: 0.6,
      max: 2,
      step: 0.1,
      unit: '×',
    },
    {
      key: 'lineWidth',
      type: 'number',
      label: '线宽',
      default: 0.22,
      min: 0.08,
      max: 0.8,
      step: 0.02,
      unit: 'mm',
    },
    { key: 'lineColor', type: 'color', label: '线条颜色', default: '#3a3a3a' },
    { key: 'accent', type: 'color', label: '主题色', default: '#b4443a', hint: '用于年份大字' },
  ],
  // 干支文字跟年份走：换年份自动重算，且不写进存档
  autoParams: {
    keys: ['ganzhiText'],
    compute: ({ year }) => ({ ganzhiText: ganzhiLine(year) }),
  },
  draw(ctx) {
    const { surface } = ctx
    const p = ctx.params as CoverParams
    const C = ctx.frame
    const scale = clamp(Number(p.fontScale) || 1, 0.5, 3)
    const year = ctx.meta.year

    let y = C.y

    // 空字符串 = 删掉了，不画也不占高度；只填空格则留一行空白
    const gzText = typeof p.ganzhiText === 'string' ? p.ganzhiText : ''
    if (p.showGanzhi && gzText !== '') {
      const gzSize = C.height * 0.022 * scale
      surface.text(gzText, C.x, y + gzSize * 0.85, {
        size: gzSize,
        family: p.fontText,
        baseline: 'alphabetic',
        color: MUTED,
      })
      y += gzSize * 2.4
    }

    // 年份大字：先按页面比例取字号，再按可用宽度收缩
    let yearSize = Math.min(C.height * 0.26, C.width * 0.62) * scale
    const yearText = String(year)
    const yearW = surface.measure(yearText, { size: yearSize, family: p.fontDisplay })
    const maxW = C.width * 0.94
    if (yearW > maxW) yearSize *= maxW / yearW

    surface.text(yearText, C.x, y + yearSize * 0.74, {
      size: yearSize,
      family: p.fontDisplay,
      baseline: 'alphabetic',
      color: p.accent,
    })
    y += yearSize * 0.96

    if (p.subtitle.trim()) {
      const subSize = C.height * 0.028 * scale
      surface.text(p.subtitle.trim().toUpperCase(), C.x, y + subSize, {
        size: subSize,
        family: p.fontText,
        baseline: 'alphabetic',
        tracking: subSize * 0.32,
        color: INK2,
      })
      y += subSize * 2.1
    }

    if (!p.showLines) return

    // 书写区：等行高的横线，最上面一条同时当作与标题的分隔线
    const startY = y + C.height * 0.06
    const bottom = C.y + C.height
    const available = bottom - startY
    if (available <= C.height * 0.08) return

    const gap = clamp(Number(p.lineGap) || 9, 3, 40)
    const rows = Math.max(3, Math.round(available / gap))
    const step = available / rows
    const style = { color: p.lineColor, width: p.lineWidth }

    // 手动画线：包含顶线，但不画最下面那条，避免把书写区「关死」
    for (let i = 0; i < rows; i++) {
      surface.hline(startY + i * step, C.x, C.x + C.width, style)
    }
  },
} satisfies TemplateDefinition<CoverParams>

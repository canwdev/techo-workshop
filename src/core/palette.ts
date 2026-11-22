/**
 * 可打印配色。
 * 主体是 Material 的 light 色盘，前面补一组灰阶给线条用。
 * 所有默认值都是灰，只有主题色是红。
 */

export interface ColorTheme {
  label: string
  rgb: { light: string; dark: string }
}

export const colorThemeOptions: ColorTheme[] = [
  { label: 'Red', rgb: { light: '229,57,53', dark: '239,83,80' } },
  { label: 'Pink', rgb: { light: '233,30,99', dark: '240,98,146' } },
  { label: 'Purple', rgb: { light: '156,39,176', dark: '206,147,216' } },
  { label: 'Deep Purple', rgb: { light: '103,58,183', dark: '179,157,219' } },
  { label: 'Indigo', rgb: { light: '63,81,181', dark: '159,168,218' } },
  { label: 'Blue', rgb: { light: '25,118,210', dark: '100,181,246' } },
  { label: 'Light Blue', rgb: { light: '3,169,244', dark: '79,195,247' } },
  { label: 'Cyan', rgb: { light: '0,188,212', dark: '77,208,225' } },
  { label: 'Teal', rgb: { light: '0,150,136', dark: '128,203,196' } },
  { label: 'Green', rgb: { light: '67,160,71', dark: '129,199,132' } },
  { label: 'Light Green', rgb: { light: '124,179,66', dark: '174,213,129' } },
  { label: 'Lime', rgb: { light: '192,202,51', dark: '220,231,117' } },
  { label: 'Yellow', rgb: { light: '255,214,0', dark: '255,235,59' } },
  { label: 'Amber', rgb: { light: '255,171,0', dark: '255,193,7' } },
  { label: 'Orange', rgb: { light: '230,81,0', dark: '255,183,77' } },
  { label: 'Deep Orange', rgb: { light: '191,54,12', dark: '255,138,101' } },
  { label: 'Brown', rgb: { light: '121,85,72', dark: '161,136,127' } },
  { label: 'Grey', rgb: { light: '117,117,117', dark: '189,189,189' } },
  { label: 'Blue Grey', rgb: { light: '96,125,139', dark: '144,164,174' } },
]

/** 线条用的中性灰阶，打印不会偏色 */
export const GRAY_SWATCHES = ['#1f1f1f', '#4a4a4a', '#7a7a7a', '#a8a8a8', '#cfcfcf', '#e6e6e6']

function rgbToHex(rgb: string): string {
  const [r, g, b] = rgb.split(',').map((v) => Number(v.trim()))
  const hex = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${hex(r)}${hex(g)}${hex(b)}`
}

export const THEME_SWATCHES = colorThemeOptions.map((t) => rgbToHex(t.rgb.light))

export const COLOR_PRESETS = [...GRAY_SWATCHES, ...THEME_SWATCHES]

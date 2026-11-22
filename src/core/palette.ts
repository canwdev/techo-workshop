/**
 * 可打印配色：灰阶为主，另加一组低饱和的彩虹色。
 * 都是 CMYK 下不易发灰的偏暗色，300dpi 家用打印不会糊成一片。
 */

export const GRAY_SWATCHES = ['#1f1f1f', '#4a4a4a', '#7a7a7a', '#a8a8a8', '#cfcfcf', '#e6e6e6']

export const RAINBOW_SWATCHES = [
  '#b4443a', // 红
  '#c9743a', // 橙
  '#c9a227', // 黄
  '#7a9a4a', // 绿
  '#4f8f8a', // 青
  '#4a6fa5', // 蓝
  '#7a5aa6', // 紫
]

export const COLOR_PRESETS = [...GRAY_SWATCHES, ...RAINBOW_SWATCHES]

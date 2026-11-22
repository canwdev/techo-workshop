import { ref } from 'vue'

export interface FontEntry {
  label: string
  /** 传给 Surface 的字体值：'sans' / 'display' 或系统字体家族名 */
  value: string
}

const BUILTIN: FontEntry[] = [
  { label: '系统黑体', value: 'sans' },
  { label: '系统宋体', value: 'display' },
]

/** 图标字体、符号字体不进列表，选了也没用 */
const SKIP = /^(symbol|wingdings|webdings|marlett|segoe (mdl2|fluent|ui emoji|ui symbol)|hololens|ms outlook|cascadia (code|mono))/i

export const fontOptions = ref<FontEntry[]>([...BUILTIN])
export const systemFontsLoaded = ref(false)

/**
 * 读取本机字体。Chromium 系走 Local Font Access API（会弹一次授权），
 * 其它浏览器静默失败，只保留内置的两项。
 */
export async function loadSystemFonts(): Promise<number> {
  const query = (
    navigator as Navigator & { queryLocalFonts?: () => Promise<Array<{ family?: string }>> }
  ).queryLocalFonts
  if (typeof query !== 'function') return 0

  try {
    const fonts = await query()
    const families = new Set<string>()
    for (const f of fonts) {
      const name = f.family
      if (name && !SKIP.test(name)) families.add(name)
    }
    const list = [...families].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
    fontOptions.value = [...BUILTIN, ...list.map((name) => ({ label: name, value: name }))]
    systemFontsLoaded.value = true
    return list.length
  } catch {
    return 0
  }
}

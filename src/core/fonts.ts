import { ref } from 'vue'

export interface FontEntry {
  label: string
  /** 传给 Surface 的字体值：'sans' / 'display' 或系统字体家族名 */
  value: string
}

export const BUILTIN_FONTS: FontEntry[] = [
  { label: '系统黑体', value: 'sans' },
  { label: '系统宋体', value: 'display' },
]

export const fontOptions = ref<FontEntry[]>([...BUILTIN_FONTS])
export const systemFontsLoaded = ref(false)
export const fontCount = ref(0)

interface LocalFontData {
  family?: string
  fullName?: string
}

/** Local Font Access 挂在 window 上，不是 navigator */
type QueryLocalFonts = (options?: { postscriptNames?: string[] }) => Promise<LocalFontData[]>

function getQuery(): QueryLocalFonts | null {
  const fn = (window as unknown as { queryLocalFonts?: QueryLocalFonts }).queryLocalFonts
  return typeof fn === 'function' ? fn.bind(window) : null
}

export type FontLoadResult =
  | { ok: true; count: number }
  | { ok: false; reason: 'unsupported' | 'denied' | 'error' }

export function fontAccessSupported(): boolean {
  return getQuery() !== null
}

/**
 * 读取全部本机字体。
 * 浏览器会弹一次授权，必须在用户手势里调用，否则直接 NotAllowedError。
 */
export async function loadSystemFonts(): Promise<FontLoadResult> {
  const query = getQuery()
  if (!query) return { ok: false, reason: 'unsupported' }

  try {
    const fonts = await query()
    const families = new Set<string>()
    for (const f of fonts) {
      const name = f.family
      if (name) families.add(name)
    }
    const list = [...families].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
    fontOptions.value = [...BUILTIN_FONTS, ...list.map((name) => ({ label: name, value: name }))]
    fontCount.value = list.length
    systemFontsLoaded.value = true
    return { ok: true, count: list.length }
  } catch (error) {
    const name = (error as DOMException)?.name
    return { ok: false, reason: name === 'NotAllowedError' ? 'denied' : 'error' }
  }
}

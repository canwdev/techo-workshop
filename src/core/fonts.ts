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
const SKIP =
  /^(symbol|wingdings|webdings|marlett|segoe (mdl2|fluent|ui emoji|ui symbol)|hololens|ms outlook|cascadia (code|mono))/i

type LocalFontsNavigator = Navigator & {
  queryLocalFonts?: (options?: { postscriptNames?: string[] }) => Promise<Array<{ family?: string }>>
}

export const fontOptions = ref<FontEntry[]>([...BUILTIN])
export const systemFontsLoaded = ref(false)

/** Local Font Access 只有 Chromium 系支持，且要求安全上下文 */
export function fontAccessSupported(): boolean {
  return (
    typeof (navigator as LocalFontsNavigator).queryLocalFonts === 'function' && window.isSecureContext
  )
}

export type FontLoadResult =
  | { ok: true; count: number }
  | { ok: false; reason: 'unsupported' | 'denied' | 'error' }

async function readFamilies(): Promise<string[]> {
  const query = (navigator as LocalFontsNavigator).queryLocalFonts
  if (!query) throw new Error('unsupported')
  const fonts = await query()
  const families = new Set<string>()
  for (const f of fonts) {
    const name = f.family
    if (name && !SKIP.test(name)) families.add(name)
  }
  return [...families].sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
}

/** 读取本机字体。需在用户手势里调用，浏览器会弹一次授权。 */
export async function loadSystemFonts(): Promise<FontLoadResult> {
  if (!fontAccessSupported()) return { ok: false, reason: 'unsupported' }
  try {
    const list = await readFamilies()
    fontOptions.value = [...BUILTIN, ...list.map((name) => ({ label: name, value: name }))]
    systemFontsLoaded.value = true
    return { ok: true, count: list.length }
  } catch (error) {
    const name = (error as DOMException)?.name
    return { ok: false, reason: name === 'NotAllowedError' ? 'denied' : 'error' }
  }
}

/** 之前已经授权过就直接加载，省一次点击 */
export async function loadFontsIfGranted(): Promise<boolean> {
  if (!fontAccessSupported() || systemFontsLoaded.value) return false
  try {
    type PermissionsWithFonts = Permissions & {
      query: (descriptor: { name: string }) => Promise<PermissionStatus>
    }
    const status = await (navigator.permissions as PermissionsWithFonts).query({
      name: 'local-fonts',
    })
    if (status.state !== 'granted') return false
  } catch {
    return false
  }
  const result = await loadSystemFonts()
  return result.ok
}

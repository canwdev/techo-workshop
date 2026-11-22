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

/**
 * 候选字体表：用字形宽度探测是否已安装，不需要任何权限、不弹窗。
 * 覆盖 macOS / Windows 常见中文字体 + 常用西文衬线、无衬线。
 */
const CANDIDATES = [
  // macOS 中文
  'PingFang SC',
  'Hiragino Sans GB',
  'Songti SC',
  'STSong',
  'Heiti SC',
  'Kaiti SC',
  'STKaiti',
  'STFangsong',
  'Yuanti SC',
  'Lantinghei SC',
  'Hannotate SC',
  'Baoli SC',
  'Weibei SC',
  // Windows 中文
  'Microsoft YaHei',
  'Microsoft YaHei UI',
  'SimSun',
  'NSimSun',
  'SimHei',
  'KaiTi',
  'FangSong',
  'DengXian',
  'Microsoft JhengHei',
  'STZhongsong',
  // 跨平台 / 思源
  'Source Han Sans SC',
  'Source Han Serif SC',
  'Noto Sans SC',
  'Noto Serif SC',
  'FZShuTi',
  'FZYaoti',
  // 西文
  'Georgia',
  'Times New Roman',
  'Helvetica Neue',
  'Arial',
  'Verdana',
  'Optima',
  'Didot',
  'Baskerville',
  'Garamond',
  'Palatino',
  'Futura',
  'Consolas',
  'Menlo',
  'Courier New',
]

type LocalFontsNavigator = Navigator & {
  queryLocalFonts?: (options?: { postscriptNames?: string[] }) => Promise<Array<{ family?: string }>>
}

export const fontOptions = ref<FontEntry[]>([...BUILTIN])
/** 无权限探测到的本机字体数量 */
export const detectedFonts = ref(0)
/** 是否已通过 API 拿到完整列表 */
export const systemFontsLoaded = ref(false)

/** Local Font Access 只有 Chromium 系支持，且要求安全上下文 */
export function fontAccessSupported(): boolean {
  return (
    typeof (navigator as LocalFontsNavigator).queryLocalFonts === 'function' && window.isSecureContext
  )
}

let probe: CanvasRenderingContext2D | null = null

function probeContext(): CanvasRenderingContext2D | null {
  if (probe) return probe
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = 240
  canvas.height = 60
  probe = canvas.getContext('2d')
  return probe
}

const SAMPLE = 'mmmmmmmmmmlliWW中文測試＠'

function measureWith(style: string): number {
  const ctx = probeContext()
  if (!ctx) return 0
  ctx.font = style
  return ctx.measureText(SAMPLE).width
}

/** 与三个通用族分别比较宽度，任一不同即说明这个字体真的装了 */
function isInstalled(family: string): boolean {
  const quoted = `'${family.replace(/["']/g, '')}'`
  for (const base of ['monospace', 'sans-serif', 'serif']) {
    const reference = measureWith(`72px ${base}`)
    const candidate = measureWith(`72px ${quoted}, ${base}`)
    if (reference > 0 && Math.abs(reference - candidate) > 0.5) return true
  }
  return false
}

/** 探测候选表里哪些字体装了，结果并入下拉。无权限、无弹窗。 */
export function detectLocalFonts(): number {
  if (!probeContext()) return 0
  const found = CANDIDATES.filter(isInstalled).sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'))
  detectedFonts.value = found.length
  fontOptions.value = [...BUILTIN, ...found.map((name) => ({ label: name, value: name }))]
  return found.length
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

/** 通过 API 读取完整列表。需在用户手势里调用，浏览器会弹一次授权。 */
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

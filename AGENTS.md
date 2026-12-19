# AGENTS.md

给在本仓库工作的 AI / 开发者看的工程约定。**改动本文管辖的内容前请先读完。**

## 1. 项目概览

`手账工作室 / Techō Workshop` —— 纯前端单页工具：选纸张 + 模版 → 调参数 → 预览多页 → 导出可打印 PDF。

- 技术栈：Vite 8 + Vue 3.5（`<script setup>` + TS）+ VueUse + Element Plus（按需自动导入）+ jsPDF + lunar-javascript。
- 无后端、无远程请求：纸张、模版、节假日数据全部随构建产物打包，离线可用。
- 基调：极简、纸感、浅色、信息密度高，不要装饰性图形。

## 2. 命令

```bash
npm run dev      # 开发
npm run build    # vue-tsc -b && vite build（提交前必须通过）
npm run preview  # 预览产物
```

## 3. 目录

```
src/
  core/
    units.ts      # mm/px 换算、Box 几何工具
    geometry.ts   # buildSheet：单页 / 跨页、页边距、装订线、安全区
    surface.ts    # 以毫米为单位的 Canvas 绘制面（唯一的 px 转换处）
    render.ts     # drawSheet：预览与导出的唯一绘制入口
    pages.ts      # iteratePageImages：分页 + 跨页拆分 + 分辨率封顶（导出三件套共用）
    pdf.ts        # jsPDF 导出
    images.ts     # PNG 打包成 zip（JSZip）
    print.ts      # 浏览器打印：动态 @page + #print-root
    plan.ts       # 需要渲染的纸张列表（张数 / 单月 / 整年）
    calendar.ts   # 日期、农历、节气、节日、周网格
  data/
    papers.json   # 纸张库（改这里即可加纸张）
    papers.ts     # 纸张查询、横竖切换
    holidays/     # 法定节假日（holiday-cn 数据，按年）
  templates/
    types.ts      # 模版契约
    registry.ts   # import.meta.glob 自动注册 ./<id>/index.ts
    shared.ts     # 表格、徽标、文本截断等复用绘制
    lines/ grid/ calendar/
  composables/
    useSettings.ts  # 全局设置 + localStorage 持久化
    useDocument.ts  # 派生状态：模版、参数、纸张、sheets
  components/
    layout/TopBar.vue
    panel/{PaperPanel,TemplatePanel,Inspector,ParamControl}.vue
    preview/{PreviewStage,SheetView}.vue
    ui/SegmentedControl.vue
```

## 4. 数据流

```
useSettings（localStorage：纸张/方向/边距/装订线/dpi/模版/参数）
   │
   ▼  useDocument
paperSize + entries(plan) ──► buildSheet() ──► SheetGeometry
                                                   │
                                        drawSheet(canvas, …)   ← 唯一绘制入口
                                                   │
                             ┌─────────────────────┴─────────────────────┐
                     SheetView（预览，按视口懒渲染）            exportPdf（PNG → jsPDF）
```

**不要为导出另写一套绘制逻辑。** 预览和导出的区别只有 `scale`（px/mm）。

三条输出路径都从 `core/pages.ts` 的 `iteratePageImages()` 取页，一次只持有一张纸的画布：

- `exportPdf()`：逐页 `addImage` 进 jsPDF，按真实 mm 建页。
- `exportImages()`：逐页 `toBlob` 进 JSZip（PNG 已压缩，用 `STORE`）。
- `printDocument()`：每页画成 `<img>` 塞进 `#print-root`，注入 `@page { size: Wmm Hmm; margin: 0 }` 后 `window.print()`，`afterprint` 里清理。打印样式在 `styles/main.css`，`@media print` 下只显示 `#print-root`。

## 5. 单位与坐标

- 纸张、边距、线宽、字号一律用**毫米**。`px = mm × scale`，`scale = dpi / 25.4`，只发生在 `Surface` 内部。
- 坐标原点在**整张纸**左上角，x 向右、y 向下。
- `SheetGeometry.size` 是**整张纸**：跨页时宽度 = 2 × 页面宽。单页尺寸看 `sheet.pages[i].box`。
- 装订线的落位由 `SheetConfig` 决定，单页与跨页各有一套参数：
  - 单页：`bindingSide`（`left` / `right`）指定**首张**装订线在哪侧，`mirrorGutter` 打开时偶数页自动镜像到另一侧。右栏「首张装订侧」改的就是它。
  - 跨页：`spreadBinding` 决定落位——`spine`（默认）在中缝，左页右沿 + 右页左沿，适合折页 / 骑马订；`left` / `right` 落在**整张纸的外沿**（整张装订、不折），此时只有最外那一页收缩，两页内容宽会差一个装订线宽度。右栏「装订位置」改的就是它。
  - 跨页不做偶数页镜像：一叠横版纸的装订边永远在同一物理侧。
- 线宽 0.15–0.3 mm 是常见内页线；小于 0.1 mm 打印会消失。
- 正交线（`hline` / `vline`，以及 `line` 两端对齐的情况）会在 `Surface` 内部**对齐到设备像素中心**：0.2 mm 的线在预览里只有 1 px，落在像素边界会被抗锯齿摊成两条半透明线，肉眼就是「一条粗一条细」。斜线不对齐。改绘制代码时不要自己再做取整。
- 模版内禁止出现 `px`、`devicePixelRatio`、直接操作 canvas。

## 6. 纸张

`data/papers.json`：`{ id, name, group, width, height, note }`，`group` ∈ `手账 | ISO | 国内开本 | 打印纸`。
横竖切换只交换宽高（`resolvePaperSize`），不新增条目。自定义纸张走 `paperId === 'custom'` + 设置里的 `customWidth/Height`。

## 7. 模版

加模版 = 新建 `src/templates/<id>/index.ts` 默认导出对象，`registry.ts` 自动发现，无需改注册表。

```ts
import type { TemplateDefinition } from '../types'

type DotParams = { pitch: number; color: string }

export default {
  id: 'dot',
  name: '点阵',
  group: '内页',
  description: '均匀点阵，适合子弹笔记',
  layout: 'tile',        // tile: 物理尺寸平铺；spread: 整幅跨页布局
  spread: false,         // 是否为「左右两页」模版
  dateMode: 'none',      // 时间粒度：none 按张数 / month / year / week / day
  defaultCount: 8,       // 单页模版的默认张数
  // 随上下文自动重算、且**不写存档**的参数（如封面随年份变化的干支）
  autoParams: { keys: ['ganzhiText'], compute: ({ year }) => ({ ganzhiText: ganzhiLine(year) }) },
  params: [
    { key: 'pitch', type: 'number', label: '点距', default: 5, min: 3, max: 20, step: 0.5, unit: 'mm' },
    { key: 'color', type: 'color', label: '颜色', default: '#b9b4ab' },
  ],
  draw(ctx) {
    const p = ctx.params as DotParams
    for (const frame of ctx.frames) {
      for (let y = frame.y; y <= frame.y + frame.height; y += p.pitch) {
        for (let x = frame.x; x <= frame.x + frame.width; x += p.pitch) {
          ctx.surface.dot(x, y, 0.35, p.color)
        }
      }
    }
  },
} satisfies TemplateDefinition<DotParams>
```

`DrawContext` 提供：

| 字段 | 说明 |
| --- | --- |
| `surface` | 毫米绘制 API：`line / hline / vline / polyline / rect / fillRect / dot / text / measure / clip / group` |
| `params` | 已与默认值合并的参数 |
| `meta` | `{ year, month }` |
| `sheet` | `SheetGeometry`，含 `size`、`pages[]`（`box` / `content` / `gutterSide`） |
| `frames` | `tile`：每页的 `content`；`spread`：整幅 `content` 并集 |
| `frame` | `frames[0]` |
| `pageNumber` / `guides` | 起始页码；预览辅助线开关 |

### 时间粒度（dateMode）

`planSheets` 按 `dateMode` 决定出几张、每张代表哪段时间，右栏也跟着换选择器：

| dateMode | 出图 | 右栏 | meta |
| --- | --- | --- | --- |
| `none` | 按「张数」重复 | 张数 | 锚点日期 |
| `month` | 单月 1 张 / 整年 12 张 | 月份 + 范围 | 该月 1 日 |
| `year` | 1 张 | 年份 | 该年 1 月 1 日 |
| `week` | 连续 N 周 | 起始日期 + 周数 | 该周**周一** |
| `day` | 连续 N 天 | 日期 + 天数 | 当天 |

所有粒度共用同一个锚点 `settings.startDate`（YYYY-MM-DD），月/年选择器只是写回它的前面几位。`meta` 统一是 `{ year, month, day, date }`，模版按需取。

约定：

- 参数一律通过 `params` 声明，右栏由 `ParamControl` 自动生成，**不要手写设置项 UI**。类型：`number | color | select | switch | month | text`。
- 换纸张时的两种正确行为：
  - `tile`：间距/字号是物理尺寸，换纸张只改变行列数量，永远填满 → 用于线条、网格、点阵。
  - `spread`：所有尺寸从页面盒按比例推导，换纸张自动缩放并填满 → 用于日历。
- 跨页模版要用 `sheet.pages[0].content` / `sheet.pages[1].content` 精确分区，避免内容落进中缝。
- 通用绘制放 `templates/shared.ts`（`drawTable`、`drawBadge`、`fitText`），不要复制粘贴。

### 已实现模版

内页（`dateMode: 'none'`，按张数）

- `lines` 普通线条：行距、首行偏移、线宽、颜色。
- `dot` 点阵：点距、点径、颜色；居中取整保证左右留白对称。
- `todo` 待办清单：单/双栏、行距、方框大小、横线开关。
- `day` 日计划（`dateMode: 'day'`）：页眉大日期 + 农历/节气/节日，下方 6–24 点逐小时横线。
- `tracker` 年度追踪：12 个月 × 31 天的年度打卡表，顶部可写标题；外框与表头实线，内部虚线网格。
- `watch` 追剧打卡：每页可排多组（默认 2 组），每组 Title / Type / Platform / Date / Rate 书写线 + 直角虚线方框 + 01–40 集 10×4 打卡格。

日历

- `year` 年度总览（`dateMode: 'year'`）：顶部一行年份大字（主题色），下面 3×4 或 4×3 排下十二个迷你月历；每个月的表头是 `01 January` 这种「月号 + 英文名」**同一行**（列窄时自动退成 `Feb` 三字母，再窄才省略号）。
- `grid` 网格：格边长、线宽、颜色、中线加粗。
- `calendar` 月历：见下。格内为「数字 + 农历/节气/节日」，节日优先于农历，补班用「· 班」。
- `cover` 年度封面（`dateMode: 'year'`）：单页，上部干支 + 年份大字 + 副标题。干支文字是 `autoParams`：默认随年份生成，换年份自动刷新、不写存档；**删空（`''`）不画也不占高度，只填空格则保留空行**，下部按 `lineGap` 等分行高铺书写线（顶线兼作分隔线，**最下面一条不画**，让末行保持开放），不画角线。

### 月历布局约定

- 一周默认从**周一**开始（可切周日）。顶栏星期是「英文缩写 + 汉字」两段文字，**两段都用文字字体**（保持一副字体，不要混排），中间是固定间隙（0.55 em，比空格明显），整组按格子居中；**星期栏自身不画边框**（没有竖分隔线），高度只占 3.8% 左右；下面的日期格是四面封闭的完整表格。
  - 表头字号只按**列宽与页高**推导（`min(列宽×0.22, 页高×0.017)`，上限 3.2 mm），**绝不能跟行高走**：4 周的月份行更高，按行高算会让它的表头比 5 周的月份大一圈。
  - 「Wed 三」这类最宽的一组塞不进格子时，整体按比例缩小，不要让它压到格线。
- 左页 = 标签列 + 3 列；右页 = 4 列。**标签列宽 = 内容宽 / 4**，这样 3 列与 4 列宽度自然相等，跨页看起来是一张表。
- 表格只画**横线 + 内部竖线**，最左最右两边不画边框。
- 行数 = 当月周数（4–6），行高 = 可用高度 / 周数 → 任何纸张都填满。
- 标签列：月份大数字 + 英文月份名（October，超宽自动缩小）+ 年份 + 干支，**四行按同一条中轴居中**，不加分隔线。中轴取「纸张左边缘 → 表格左边界」这段**视觉留白**的中点（`(pageLeft + L.x + labelW) / 2`），不要用内容区中点——页边距也算在留白里，按 labelW 居中会显得偏右。居中用 `surface.inkCenterX()` 按墨迹算，否则「1」这类字符的侧边距会把视觉推偏。下面紧跟上月/下月迷你月历；标签列窄于 22 mm 时**直接不画**（受 `showExtra` 控制），不要退化成别的清单。
- 格内布局：`[公历数字]  [农历 / 节气 / 节日]`，**左对齐、共用同一条基线**。
  - 数字字号约为格宽的 21.5%（行高的 19%），文字约为数字的 45%，都按格子尺寸推导。
  - **整页统一决定"并排还是换行"**：取全月最宽的一条文字，放得进数字右侧就全部并排，否则全部换到数字下方。不要逐格判断，否则同一页会出现两种排法。
  - 数字用**固定基线**（`top + numSize * 0.74`）排，不要按字形包围盒算，否则 1 / 7 / 3 这种字高不同的数字会上下跳。
  - 小字用 `surface.measureBox()` 的真实字形上边界对齐到数字顶部。
- 文字优先级：**节日 > 节气 > 农历日**。有节日时普通农历日不显示，但节气始终保留（跟在节日后的第二行）。
- 补班日在节日后加 ` · 班`；放不下时把 `· 班` 折到第二行，不要截断节日名。
- 颜色只表达"这天是否休息"，**不再画 休 / 班 徽标**：
  - **日期数字**：放假（含普通周末）用主题色，补班日与工作日用墨色。
  - **右侧文字**：一律墨色。不要按节日/节气/放假做特例判断——试过"法定假日才给文字上色"，结果清明红、圣诞不红，自相矛盾。
- 字体分两个角色，都可由用户改：`fontDisplay`（数字与月份名）、`fontText`（农历、星期、年份）。参数类型是 `'font'`，选项来自 `core/fonts.ts`：内置「系统黑体 / 系统宋体」+ 用 Local Font Access 读到的本机字体（`const availableFonts = await window.queryLocalFonts()`）。

  ⚠️ **`queryLocalFonts` 挂在 `window` 上，不是 `navigator`**。写成 `navigator.queryLocalFonts` 会永远 `undefined`，表现为"浏览器不支持"且不弹授权——这是踩过的坑。
  授权只能在用户手势里发起：`ParamControl` 挂载时先试一次（已授权会静默成功），失败就把「读取本机字体」按钮露出来。不要自造候选字体表去猜系统装了什么。
- `fontScale` 是整页字号倍数（0.6–2，步长 0.1），只缩放文字不缩放线条；缩放后若并排放不下，会自动整体转为「数字在上、文字在下」。
- 颜色默认值全部是灰度（`#1f1f1f / #5a5a5a / #8a8a8a`、线条 `#3a3a3a`），只有 `accent` 是红。色板见 `core/palette.ts`：`colorThemeOptions` 是 Material light 色盘（`rgb.light` 转成 hex），前面再拼一组中性灰阶。
- 节日名做过滤：`^(世界|国际|全国)` 开头的主题日和「万圣节」不显示，避免挤占格子。

## 8. 日历数据

- 农历、节气、传统节日：`lunar-javascript`（离线包）。
- 法定节假日与调休：`data/holidays/<year>.json`，字段 `{ name, date, off }`，`off: 1` = 休、`0` = 调休上班。数据源 [holiday-cn](https://github.com/NateScarlet/holiday-cn)。
- 加年份：JSON 放进目录并在 `data/holidays/index.ts` 的 `FILES` 登记。
- 缺年份时**降级**：只显示农历/节气，不显示休班，右栏给出提示。不得发网络请求。

## 9. 持久化

- 单键 `techo-workshop.v1`，VueUse `useLocalStorage`，含 `version`。
- 参数按 `templateId` 分组存 `params`，切模版不丢。
- 升级时写迁移，**不要清空用户数据**。

## 10. 代码与 UI

- 组件一律 `<script setup lang="ts">`；逻辑放 composable，组件只做展示。
- `useDocument()` 是单例，多个组件共享同一份派生状态。
- 自动导入已开启（`vue`、`@vueuse/core`、`el-*`），`src/types/*.d.ts` 由插件生成；`ElMessage` 等 API 需显式 import 并单独引入样式。
- 样式：scoped CSS + `styles/main.css` 的 CSS 变量；颜色用变量，不散落 hex（模版内部的印刷色除外）。
- 视觉：圆角 ≤ 8px、1px 边框、阴影只给纸张、无渐变。
- 预览性能：只渲染视口附近的纸张（IntersectionObserver），离屏后释放画布位图。
- 提交前必须 `npm run build` 通过。

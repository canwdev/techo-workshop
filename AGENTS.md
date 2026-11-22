# AGENTS.md

给在本仓库工作的 AI / 开发者看的工程约定。**改动本文件管辖的内容前请先读完本文。**

## 1. 项目概览

`手账工作室 / Techō Workshop` —— 纯前端单页工具：选择纸张 + 模版 → 调整参数 → 预览多页 → 导出可打印 PDF。

- 技术栈：Vite 8 + Vue 3.5（`<script setup>` + TypeScript）+ VueUse + Element Plus（按需自动导入）+ jsPDF + lunar-javascript。
- 无后端、无远程接口，所有数据（纸张、模版、节假日）随构建产物一起打包，可离线运行。
- 产品基调：**极简**、纸感、浅色、信息密度高、无多余装饰。

## 2. 常用命令

```bash
npm run dev      # 本地开发
npm run build    # 类型检查 + 打包（vue-tsc -b && vite build）
npm run preview  # 预览产物
```

## 3. 目录结构

```
src/
  main.ts               # 入口
  App.vue               # 三栏布局骨架
  styles/main.css       # 设计 token + Element Plus 主题覆盖（唯一的全局样式入口）
  core/                 # 与业务无关的渲染底座
    units.ts            # mm ↔ px、纸张/页面几何
    surfaces.ts         # Canvas 绘制面（mm 坐标 API）
    render.ts           # 单页渲染 & 渲染调度
    pdf.ts              # jsPDF 导出
  data/
    papers.json         # 纸张尺寸库
    holidays/*.json     # 中国法定节假日（holiday-cn 数据，按年）
    festivals.ts        # 农历/公历节日表（非放假类）
  templates/
    types.ts            # 模版契约（TemplateDefinition / ParamField / DrawContext）
    registry.ts         # 用 import.meta.glob 自动注册 ./<id>/index.ts
    lines/              # 模版：普通线条内页
    grid/               # 模版：网格内页
    calendar/           # 模版：双页月历
  composables/
    useSettings.ts      # 全局设置（localStorage 持久化）
    usePreview.ts       # 预览渲染调度
  components/
    layout/             # 顶栏 / 侧栏 / 舞台
    panel/              # 纸张面板、模版面板、参数面板、参数控件
```

## 4. 关键数据流

```
settings（localStorage）
   │  paperId / orientation / customSize / margins / dpi / templateId / paramsByTemplate
   ▼
PageGeometry ──► Sheet（单页或跨页 spread）──► Template.draw(ctx)
                                                    │  只调用 Surface 的 mm API
                                                    ▼
                                          Canvas（预览，按 devicePixelRatio 放大）
                                          Canvas（导出，按 dpi 放大）──► jsPDF（mm）
```

**渲染只有一个真实实现：`core/render.ts`。** 预览和导出共用同一个 `draw` 调用，只是 `scale`（px/mm）不同。不要把预览或导出逻辑写进模版。

## 5. 单位与坐标（最容易踩坑）

- 所有模版、纸张、边距、线宽、字号**一律用毫米（mm）**。
- 坐标系原点在**页面左上角**，x 向右、y 向下，与 canvas 一致。
- 像素换算只在 `Surface` 内部发生：`px = mm * scale`，`scale = dpi / 25.4`。
- 线宽默认 0.2–0.3 mm（约 0.57–0.85 pt）；小于 0.1 mm 打印会消失。
- 字号用 mm 表达（如 3.2 mm ≈ 9 pt），换算 `pt = mm * 2.835`。
- 模版里**禁止**出现 `px` 常量、`devicePixelRatio`、`canvas` 直接操作。

## 6. 纸张（data/papers.json）

```jsonc
{
  "id": "a5",
  "name": "A5",
  "group": "ISO",
  "width": 148,
  "height": 210,
  "note": "最通用的手账内页"
}
```

- 分组：`ISO`（A3–A6、B4–B6）、`CN`（国内开本 16/32/64 开）、`PRINT`（Letter/Legal）、`TECHO`（手账专用：TN 标准/护照、Weeks、B6、A5 slim 等）、`CUSTOM`（用户自定义，运行时生成，不写回文件）。
- `paperId = "custom"` 时读取 `settings.customSize`，宽高限制 40–500 mm。
- 跨页模版的可用区域 = `2 × width`（中间扣掉 `gutter` 装订线）。

## 7. 模版开发指南

新增一个模版 = 建一个目录 + 一个 `index.ts`，`registry.ts` 会自动发现，无需改任何注册表。

```ts
// src/templates/dot/index.ts
import type { TemplateDefinition } from '../types'

export default {
  id: 'dot',                 // 唯一，等于目录名
  name: '点阵内页',
  group: '内页',
  description: '均匀点阵，适合子弹笔记',
  layout: 'tile',            // tile：以物理尺寸平铺填满；fit：整版等比缩放到内容区
  params: [
    { key: 'pitch', type: 'number', label: '点距', unit: 'mm', min: 3, max: 20, step: 0.5, default: 5 },
    { key: 'color', type: 'color', label: '颜色', default: '#b9b4ab' },
  ],
  draw(ctx) {
    // ctx.box 为一个页面的可绘制区（已扣除页边距/装订线），单位 mm
    for (let y = ctx.box.y; y <= ctx.box.bottom; y += ctx.params.pitch) {
      for (let x = ctx.box.x; x <= ctx.box.right; x += ctx.params.pitch) {
        ctx.surface.dot(x, y, 0.3, ctx.params.color)
      }
    }
  },
} satisfies TemplateDefinition
```

约定：

- `layout: 'tile'`：间距、字号等都是**物理尺寸**，换纸张只改变行/列数量，不缩放，永远填满。线条、网格、点阵用这个。
- `layout: 'fit'`：模版声明 `design: { width, height }` 的设计稿尺寸，渲染时等比缩放到内容区（`contain`），并允许上下留白居中；若 `fill: true` 则用 `cover` 裁切填满。日历用这个。
- 跨页：`spread: true`，此时 `ctx.pages` 为 2 个页面盒，`ctx.spread` 为整幅盒；模版自己决定内容怎么跨越订口。
- 参数定义在 `params`，右侧面板由 `ParamField` 自动渲染，**不要手写设置项 UI**。支持的 `type`：`number | color | select | switch | month | text`。
- 通用绘制逻辑（等分列、表格、文本基线、圆角、装订线避让）抽到 `core/` 或模版的 `shared.ts`，不要复制粘贴。

## 8. 节假日与日历

- 农历/节气：`lunar-javascript`（离线包），`Solar.fromYmd(y, m, d).getLunar()`。
- 法定节假日 + 调休：`holiday-cn` 数据格式，按年存放在 `data/holidays/<year>.json`：

```jsonc
{ "year": 2026, "days": [{ "name": "春节", "date": "2026-02-17", "isOffDay": true }] }
```

- 年份无数据时**降级**：只显示农历/节气/传统节日，不显示「休 / 班」角标，并在参数面板提示「该年份调休数据未内置」。不要静默失败，也不要发网络请求。
- 中文习惯：一周默认从**周一**开始（可在参数里切换周日）；节日名用中文；不出现「大安/友引」这类六曜。

## 9. 持久化

- Key：`techo-workshop.v1`，单一 JSON，VueUse `useLocalStorage` 读写。
- 结构含 `version`，升级时写迁移函数，**不要清空用户数据**。
- 模版参数按 `templateId` 分组存储，切换模版不丢参数。

## 10. 代码与 UI 约定

- 组件：`<script setup lang="ts">`；组合式函数返回 `ref`/`computed`。
- 自动导入已开启（`vue`、`@vueuse/core`、`el-*` 组件），不需要手写 import；类型声明在 `src/types/*.d.ts`。
- 样式：scoped CSS + `styles/main.css` 里的 CSS 变量；颜色一律用变量，禁止散落 hex。
- 视觉：圆角 ≤ 8px、边框 1px `--c-border`、阴影只在纸张上使用；不使用渐变/彩色图标。
- 新增依赖前先确认能否用现有栈解决；UI 控件优先 Element Plus，不自造轮子。
- 提交前必须 `npm run build` 通过（含类型检查）。

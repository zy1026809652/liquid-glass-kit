# liquid-glass-kit v7.1.0

> Universal, zero-dependency **Apple iOS 26/27 Pure Liquid Glass** engine across **8 stacks** — Vanilla HTML, React / Next.js, Vue 3, Svelte 4/5, Native Web Components, Tailwind CSS, WebGL2 GPU Liquid Fusion, Native Android 13+ (Skia AGSL / Jetpack Compose), and Flutter 3.24+ (Impeller live `ImageFilter.shader`) — plus a reusable **AI Agent Skill**.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)
[![Presets: 21](https://img.shields.io/badge/presets-21-blueviolet.svg)](#21-built-in-presets--6-monet-palettes)
[![Technical Report v7.1](https://img.shields.io/badge/Technical%20Report-v7.1.0-0ea5e9.svg)](./docs/technical-report-v8.md)

**中文简介**：`liquid-glass-kit` v7.1.0 是一个零依赖、跨 8 栈直接复用的物理折射液态玻璃开源引擎与 AI Agent Skill。核心基于 **Proposition 1（受限 Skia 最近邻置换滤镜下的有限模板 31 波长色度张量重构 + 真正最大余数法单位字节量化）** 与 **频域散射截断启发式（`effBlur >= 3.8 px`）**，在独立 WebGL2 GLSL ES 3.00 跨引擎验证中达成 **11×11 高斯 SSIM `0.9989`、PSNR `43.44 dB`**；在桌面宿主机禁用 VSync 无节流 300 帧统计基准中，`v7-tensor-compact` 将滚动帧时间中位数压缩至 **`5.8 ms`（95% 移动分块 CI `[5.6, 6.2]`，较 v5 提速 `4.74×`，较 v6 提速 `2.04×`）**；内置 **21 种开箱预设**、**6 套静态莫奈氛围色板**、**WebGL2 $C^2$ 液态融合（Metaball）**、**WCAG 2.2 对比度守门** 与 **无条件稳定解析弹簧**。

---

## Live Resources

- **Interactive Consumer Showcase (Apple HIG, GitHub Pages)**: https://zy1026809652.github.io/liquid-glass-kit/ ([`index.html`](./index.html))
- **Developer Optics Lab & 8-Stack Code Generator**: [`demo-v7-phd.html`](./demo-v7-phd.html)
- **Printable Technical Report (HTML)**: [`technical-report.html`](./technical-report.html)
- **Full Technical Report (Chinese Markdown, 16 References with DOIs/URLs)**: [`docs/technical-report-v8.md`](./docs/technical-report-v8.md)
- **3–5 Year Doctoral Research Proposal (Graphics × Systems × HCI)**: [`docs/phd-research-proposal.md`](./docs/phd-research-proposal.md)
- **Quickstart Cheatsheet**: [`QUICKSTART.md`](./QUICKSTART.md)
- **Reusable AI Agent Skill**: [`skills/liquid-glass-kit/SKILL.md`](./skills/liquid-glass-kit/SKILL.md)

---

## Measured v7.1.0 Benchmarks (Windows 11 · i7-12800HX · Headless Microsoft Edge, VSync OFF)

> **Honest Scope Disclosure**: Runtime timings below were collected on a single desktop workstation (`12th Gen Intel Core i7-12800HX`, `--disable-frame-rate-limit --disable-gpu-vsync`, 24-card textured & typographic DOM feed, 5 randomized trials × 60 frames = 300 frames, overlapping Moving-Block Bootstrap 95% CIs). Proxy rows (`low-power`, `android-tbdr`) are labeled **Desktop Proxy Only** and do not represent physical Intel HD 520 or Mali/Adreno silicon. Self-consistency SSIM/PSNR measures agreement against the library's own Float64 analytical optical reference (5 Windows scenes mean `0.9957 / 43.27 dB`; all 6 scenes including `S4` mean `0.9952 / 42.61 dB`).

| Pipeline | Scope | SVG Prims | `feDispMap` | Bake Mean ± SD | **Scroll Pooled P50 [95% MBB CI]** | **Pooled Mean** | P95 / P99 | Win 5-Scene SSIM / PSNR |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | Desktop Host | `0` | `0` | `0.00 ± 0.00 ms` | `0.2 [0.2, 0.3] ms` | `0.25 ms` | `0.4 / 0.5 ms` | — |
| `v4-15bit-cascade` | Desktop Host | `89` | `30` | `40.32 ± 7.35 ms` | `10.7 [10.4, 10.9] ms` | `10.92 ms` | `14.31 / 16.21 ms` | `0.9774 / 37.66 dB` |
| `v5-bilinear-exact` | Desktop Host | `294` | `60` | `127.30 ± 23.53 ms` | `27.5 [24.2, 30.0] ms` | `28.65 ms` | `43.18 / 49.21 ms` | `—` *(runtime-only)* |
| `v6-tensor-bilinear` | Desktop Host | `150` | `27` | `110.54 ± 47.60 ms` | `11.85 [10.8, 12.9] ms` | `12.21 ms` | `17.11 / 19.50 ms` | `0.9957 / 43.26 dB` |
| **`v7-tensor-compact` (Default)** | **Desktop Host** | **`108` (−28%)** | **`19` (−30%)** | **`70.74 ± 24.45 ms`** | **`5.8 [5.6, 6.2] ms` (4.74× vs v5)** | **`6.17 ms`** | **`9.20 / 10.21 ms`** | **`0.9957 / 43.27 dB`** |
| `low-power` profile | *Desktop Proxy Only* | `27` | `3` | `35.62 ± 16.29 ms` | `0.7 [0.6, 0.8] ms` | `0.65 ms` | `1.2 / 1.4 ms` | `0.9709 / 36.80 dB` |
| `android-tbdr` profile | *Desktop Proxy Only* | `27` | `3` | `20.46 ± 8.17 ms` | `0.3 [0.2, 0.3] ms` | `0.26 ms` | `0.5 / 0.7 ms` | `0.9924 / 39.34 dB` (`S4`) |

### Independent Cross-Engine & Numerical Verification (`npm run bench:crossval` + `npm run bench:theorems`)

- **Independent WebGL2 GLSL ES 3.00 Cross-Validation (`S3` rimless unblurred lens)**: **`SSIM = 0.9989`** (11×11 Gaussian), **`PSNR = 43.44 dB`** (`core = 40.76 dB`, `bevel = 40.14 dB`, `rimBoundary = 35.79 dB`, `outside = 99.00 dB`).
- **Largest-Remainder Method (`quantizeLargestRemainder`)**: **`0` sum violations / `0` bound violations** across `10,004` distributions (`maxPerTapErr = 0.0030334 < 1/255`).
- **$C^2$ Monotonic Tone Correction (`evalMonotonicTone`)**: **`0 / 40,008`** inversions, exact analytical $C^1/C^2$ jump `0`, analytical inverse error `4.663e-15`.
- **Quilez $C^2$ Cubic-Smin Metaball Gradient (`sminCubicGrad`)**: max unit normal error vs central finite differences = **`7.15e-11`** (`632` grid points).
- **WCAG 2.2 Contrast Gatekeeper (`ensureWCAGContrast`)**: **`0 / 1,010`** failures (`minContrastRatio = 4.50:1`, max scrim $\alpha = 0.113$).
- **Exact Analytical Spring (`createSpring`)**: 3-regime ($\zeta < 1, \zeta = 1, \zeta > 1$) time-step invariance error **`2.842e-14`**, `dt = 0` strict no-op, large `dt = 10 s` exact settle, `NaN/null` sanitized, `0%` critically-damped overshoot.
- **Official Apple Newsroom WWDC25 iOS 26 Visual Comparison**: Reproduce locally via `node scripts/fetch-ios26-refs.mjs && npm run bench:ios26` (8 official 2× editorial screenshots fetched locally to gitignored `bench-out/ios26-real/`).

---

## 21 Built-In Presets & 6 Monet Palettes

- **8 Core**: `pill`, `clear`, `prism`, `regular`, `dock`, `bar`, `lens`, `card`
- **6 iOS 26/27 Scenes**: `navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet`
- **7 Apple HIG Controls**: `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe`
- **6 Static Monet-Inspired Palettes**: `glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian` (plus `setMonetSeed('#hex')`)

---

## Quickstart (8 Stacks)

### 1. Vanilla HTML / CDN
```html
<link rel="stylesheet" href="./dist/liquid-glass-kit.css" />
<button class="lgk-pill" data-liquid-glass="pill" data-lg-monet="glacial">Explore</button>
<div class="lgk-sheet" data-liquid-glass="sheet">Adaptive Sheet</div>
<script src="./dist/liquid-glass-kit.js"></script>
```

### 2. React 18/19 & Next.js (App Router)
```tsx
'use client';
import 'liquid-glass-kit/css';
import { LiquidGlass } from 'liquid-glass-kit/react';

export const Nav = () => <LiquidGlass as="nav" preset="tabdock">Home · Explore</LiquidGlass>;
```

### 3. Vue 3
```ts
import 'liquid-glass-kit/css';
import { createLiquidGlassPlugin } from 'liquid-glass-kit/vue';
app.use(createLiquidGlassPlugin()); // registers v-liquid-glass & <LiquidGlass />
```

### 4. Svelte 4/5
```svelte
<script>
  import 'liquid-glass-kit/css';
  import { liquidGlass } from 'liquid-glass-kit/svelte';
</script>
<button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
```

### 5. Native Web Component
```html
<script type="module">import 'liquid-glass-kit/web-component';</script>
<liquid-glass preset="music" monet="twilight">Now Playing</liquid-glass>
```

### 6. Tailwind CSS Plugin
```js
// tailwind.config.js
module.exports = { plugins: [require('liquid-glass-kit/tailwind')] };
```

### 7. WebGL2 GPU Liquid Fusion (`GlassEffectContainer` Metaballs)
```js
import { createLiquidGlassGPU } from 'liquid-glass-kit/gpu';
const gpu = createLiquidGlassGPU(canvas);
gpu.setBackdrop(sourceImageOrCanvas);
gpu.render([
  { cx: 360, cy: 140, hw: 84, hh: 36, r: 36 },
  { cx: 490, cy: 140, hw: 84, hh: 36, r: 36 }
], { smoothK: 38, theme: 'dark' });
```

### 8. Flutter 3.24+ Impeller & Native Android 13+ AGSL
- **Flutter**: Register [`dist/flutter/liquid_glass_v7.frag`](./dist/flutter/liquid_glass_v7.frag) and wrap widgets with `LiquidGlassV7` ([`dist/flutter/liquid_glass_v7.dart`](./dist/flutter/liquid_glass_v7.dart)).
- **Android**: Copy [`dist/android/LiquidGlassV7.agsl`](./dist/android/LiquidGlassV7.agsl) & [`dist/android/LiquidGlassV7.kt`](./dist/android/LiquidGlassV7.kt) and apply `Modifier.liquidGlassV7(...)`.

---

## AI Agent Skill Installation

```bash
npx skills add zy1026809652/liquid-glass-kit
```

---

## Local Verification & Reproducible Benchmarks

```bash
npm test                # CJS / ESM / SSR / 21 presets / 6 palettes / Skill / zero-leak check
npm run bench:theorems  # Largest-Remainder, monotonic tone, smin, WCAG 2.2 & analytical spring checks
npm run bench:crossval  # Independent WebGL2 GLSL ES 3.00 vs DOM Skia SVG cross-validation
npm run bench:stats     # Unthrottled VSync-off 5-trial Moving-Block Bootstrap runtime benchmark
npm run bench:external  # Evaluate aligned external device captures (ref.png vs cand.png)
npm run demo            # Local server (http://127.0.0.1:4173/)
```

---

## License

[MIT](./LICENSE)

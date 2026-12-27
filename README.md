# liquid-glass-kit v7.0.0

> Universal, zero-dependency **Apple iOS 26/27 Pure Liquid Glass** engine across **8 stacks** — Vanilla HTML, React / Next.js, Vue 3, Svelte 4/5, Native Web Components, Tailwind CSS, WebGL2 GPU Liquid Fusion, Native Android 13+ (Skia AGSL / Jetpack Compose), and Flutter 3.24+ (Impeller live `ImageFilter.shader`) — plus a reusable **AI Agent Skill**.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)
[![Presets: 21](https://img.shields.io/badge/presets-21-blueviolet.svg)](#21-built-in-presets--6-monet-palettes)
[![Theorems 1-12](https://img.shields.io/badge/Theorems%201--12-PhD%20Verified-0ea5e9.svg)](./docs/dissertation-v7.md)

**中文简介**：`liquid-glass-kit` v7.0.0 是一个零依赖、可跨平台直接复用的苹果级液态玻璃光学引擎与 AI Agent Skill。基于 **Theorems 7–12**，在 Windows Chrome/Edge（Blink + Skia）下实现 **6 场景均值 SSIM `0.9957`、MS-SSIM `0.9971`、PSNR `43.26 dB`**，并将滚动帧时间压缩至 **`6.2 ms`（较 v6.0 提速 2.9×，追平纯 CSS 模糊）**；彻底消除暗色高光反转（`0 / 40,008`），内置 **21 种开箱预设**、**6 套莫奈高级配色**、**WebGL2 $C^2$ 液态融合（Metaball）**、**WCAG 2.2 自动对比度守门** 与 **8 栈框架适配**。

---

## Live Resources

- **Interactive v7.0 PhD Lab (GitHub Pages)**: https://zy1026809652.github.io/liquid-glass-kit/ ([`demo-v7-phd.html`](./demo-v7-phd.html))
- **Printable Academic Thesis (HTML)**: [`thesis-v7.html`](./thesis-v7.html)
- **Full CS PhD Dissertation (Chinese Markdown, 32 References)**: [`docs/dissertation-v7.md`](./docs/dissertation-v7.md)
- **Quickstart Cheatsheet**: [`QUICKSTART.md`](./QUICKSTART.md)
- **Reusable AI Agent Skill**: [`skills/liquid-glass-kit/SKILL.md`](./skills/liquid-glass-kit/SKILL.md)

---

## Measured v7.0.0 Benchmarks (Real Microsoft Edge & Node.js)

| Pipeline | Win SSIM | MS-SSIM | PSNR | `S3` Lens | SVG Prims | `feDispMap` | Scroll `rAF p50` | Scroll `rAF p95` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | — | — | — | — | `0` | `0` | `6.1 ms` | `6.3 ms` |
| `v4-15bit-cascade` | `0.9774` | `0.9853` | `37.66 dB` | `0.9085` | `89` | `30` | `12.1 ms` | `18.4 ms` |
| `v5-bilinear-exact` | `0.9928` | `0.9947` | `39.47 dB` | `0.9963` | `294` | `60` | `30.4 ms` | `54.6 ms` |
| `v6-tensor-bilinear` | `0.9957` | `0.9971` | `43.26 dB` | `0.9981` | `150` | `27` | `18.1 ms` | `24.3 ms` |
| **`v7-tensor-compact` (Default)** | **`0.9957`** | **`0.9971`** | **`43.26 dB`** | **`0.9981`** | **`108` (−28%)** | **`19` (−30%)** | **`6.2 ms` (2.9×)** | **`12.3 ms` (2.0×)** |
| `v7-low-power` (i5-6300U iGPU) | `0.9709` | `0.9820` | `36.80 dB` | `0.8804` | `27` | `3` | `6.1 ms` | `24.1 ms` |
| `android-tbdr` (`412×915@3×`) | `0.9924` | `0.9949` | `39.34 dB` | — | `27` | `3` | `6.1 ms` | `6.3 ms` |

### Formal Theorem Verification (`npm run bench:theorems` + `npm run bench:crossval`)

- **5 / 5 WWDC25 Invariants PASS**: `clarityToneMonotonicity` = **`0` inversions** across `40,008` samples (Theorem 8 $C^2$ rational-tail, analytical inverse error `4.663e-15`).
- **Theorem 10 ($C^2$ Cubic-Smin Metaball Gradient)**: max unit normal error vs finite differences = **`7.15e-11`** (`632` grid points).
- **Theorem 11A (WCAG 2.2 Gatekeeper)**: **`0 / 1,010`** failures (`minContrastRatio = 4.50:1`).
- **Theorem 11B (Interruptible Spring)**: **`0%`** critically-damped overshoot, **`0`** position/velocity jump on mid-flight reversal.
- **Independent WebGL2 GPU Cross-Validation (`S3`)**: `SSIM = 0.9576`, `PSNR = 24.03 dB`.

---

## 21 Built-In Presets & 6 Monet Palettes

- **8 Core**: `pill`, `clear`, `prism`, `regular`, `dock`, `bar`, `lens`, `card`
- **6 iOS 26/27 Scenes**: `navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet`
- **7 Apple HIG Controls**: `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe`
- **6 Monet Perceptual Palettes**: `glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian` (plus `setMonetSeed('#hex')`)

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
gpu.setBackdrop(sourceCanvas);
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

## Local Verification

```bash
npm test              # CJS / ESM / SSR / 21 presets / 6 Monet / Skill / zero-leak check
npm run bench:theorems # Theorem 8, 10, 11 mathematical proofs
npm run demo          # Local interactive v7.0 PhD Lab (http://127.0.0.1:4173/)
```

---

## License

[MIT](./LICENSE)

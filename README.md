# liquid-glass-kit v6.0.0

> Universal, zero-dependency **Apple iOS 26/27 Pure Liquid Glass** engine across **6 stacks** — Vanilla Web, React / Next.js, Vue 3, Svelte 4/5, Native Android 13+ (Skia AGSL / Jetpack Compose), and Flutter 3.24+ (Impeller live `ImageFilter.shader`) — plus a reusable **AI Agent Skill**.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](#)
[![Stacks: 6](https://img.shields.io/badge/stacks-6-blueviolet.svg)](#quickstart-6-stacks)
[![Theorem 7](https://img.shields.io/badge/Theorem%207-0%20LSB%20Error-0ea5e9.svg)](./docs/dissertation-v6.md)

**中文简介**：`liquid-glass-kit` 是一个零依赖、可跨平台直接复用的液态玻璃光学引擎与 AI Agent Skill。基于 **Theorem 7（张量分解双线性光谱重构）**，在 Windows Chrome / Edge（Blink + Skia）下实现 **0 LSB 误差** 的 31 波长 Cauchy 连续色散与边缘折射，较 v5.0 提速 **3.0×**，并同时提供 React、Vue、Svelte、Android AGSL/Compose、Flutter Impeller 原生实现。

---

## Live Resources

- **Interactive Demo Lab**: [`demo-v6-phd.html`](./demo-v6-phd.html) (`npm run demo` → `http://127.0.0.1:4173/`)
- **Printable Academic Thesis (HTML)**: [`thesis-v6.html`](./thesis-v6.html)
- **Full PhD Dissertation (Markdown)**: [`docs/dissertation-v6.md`](./docs/dissertation-v6.md)
- **6-Stack Quickstart**: [`QUICKSTART.md`](./QUICKSTART.md)
- **Copy-Paste Examples**: [`examples/`](./examples/)
- **Reusable Agent Skill**: [`skills/liquid-glass-kit/SKILL.md`](./skills/liquid-glass-kit/SKILL.md)

---

## Key Breakthrough: Theorem 7

Chromium/Skia's `<feDisplacementMap>` uses `SkFilterMode::kNearest` (integer-snapped nearest-neighbor sampling). By proving that `<feBlend mode="multiply">` multiplies R, G, and B channels independently to **0 LSB error**, Theorem 7 analytically integrates all **31 Cauchy wavelengths (400–700 nm)** into **4 (`2×2`) or 9 (`3×3`) RGB weight maps** over **1 shared integer anchor map** (`scaleAnchor <= 220`).

### Measured Benchmarks (Microsoft Edge vs Float64 iOS 26/27 Oracle)

| Metric | Round 0 (`v3.0`) | Round 3 (`v4.0`) | Round 6 (`v5.0`) | **Round 8 (`v6.0.0`)** |
| --- | ---: | ---: | ---: | ---: |
| **Windows Mean SSIM** | `0.9213` | `0.9640` | `0.9928` | **`0.9932`** |
| **MS-SSIM** | — | — | `0.9947` | **`0.9950`** |
| **PSNR** | `27.25 dB` | `29.50 dB` | `39.47 dB` | **`41.23 dB`** |
| **Mean ΔE_OK** | `0.0219` | `0.0150` | `0.0055` | **`0.0046`** |
| **`S3` Convex Lens (31-λ, 9 taps)** | — | — | `0.9963 / 33.77 dB` | **`0.9981 / 42.79 dB`** |
| **Android TBDR (`S4`, `412×915@3×`)** | — | — | — | **`0.9897 / 6.1 ms p50`** |

### Strict Pareto Dominance vs v5.0

| Pipeline | SVG Prims | `feDisplacementMap` | `<feImage>` | Scroll `rAF p50` | Scroll `rAF p95` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `v5-bilinear-exact` | `294` | `60` | `75` | `36.4 ms` | `60.6 ms` |
| **`v6-tensor-bilinear`** | **`125` (−57.5%)** | **`22` (−63.3%)** | **`25` (−66.7%)** | **`12.2 ms` (3.0×)** | **`18.5 ms` (3.3×)** |

### Cross-Validation & Known Honest Limitations

- **Independent WebGL2 GLSL ES 3.00 vs live DOM (`S3`)**: `SSIM = 0.9576`, `PSNR = 24.03 dB`.
- **WWDC25 Invariants**: `discUlRefractionRmsPx = 0.0002 px` (PASS), `specularLobeFwhmDeg = 54.03°` (PASS), `adaptiveShadowRatio = 4.98×` (PASS), `ios27DarkEdgeIndependence = 0.22` (PASS).
- **Known Limitation (`clarityToneMonotonicity`)**: The dark quadratic tone curve (`lift + L*(0.68 - 0.36*L)`) has 2 highlight-rollover inversions above `L = 0.944` (`0.68 < 2×0.36`).

---

## Quickstart (6 Stacks)

Install once published (or clone / copy `dist/`):

```bash
npm install liquid-glass-kit
```

### 1. Vanilla HTML / CDN
```html
<link rel="stylesheet" href="./dist/liquid-glass-kit.css" />
<button class="lgk-pill" data-liquid-glass="pill">Explore</button>
<div class="lgk-card" data-lg="regular">Adaptive Card</div>
<div class="lgk-lens" data-liquid-glass="lens"></div>
<script src="./dist/liquid-glass-kit.js"></script>
```
Full starter: [`examples/vanilla-cdn.html`](./examples/vanilla-cdn.html)

### 2. React 18/19 & Next.js (App Router)
```tsx
'use client';
import 'liquid-glass-kit/css';
import { LiquidGlass } from 'liquid-glass-kit/react';

export const Nav = () => (
  <LiquidGlass as="nav" preset="dock">Home · Explore</LiquidGlass>
);
```
Example: [`examples/react-snippet.tsx`](./examples/react-snippet.tsx)

### 3. Vue 3
```ts
import 'liquid-glass-kit/css';
import { createLiquidGlassPlugin } from 'liquid-glass-kit/vue';

app.use(createLiquidGlassPlugin());
// Provides both `v-liquid-glass` directive and `<LiquidGlass />` component
```
Example: [`examples/vue-snippet.vue`](./examples/vue-snippet.vue)

### 4. Svelte 4/5
```svelte
<script>
  import 'liquid-glass-kit/css';
  import { liquidGlass } from 'liquid-glass-kit/svelte';
</script>
<button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
```
Example: [`examples/svelte-snippet.svelte`](./examples/svelte-snippet.svelte)

### 5. Native Android 13+ (Skia AGSL + Jetpack Compose)
Copy [`dist/android/LiquidGlassV4.agsl`](./dist/android/LiquidGlassV4.agsl) and [`dist/android/LiquidGlassV4.kt`](./dist/android/LiquidGlassV4.kt):
```kotlin
Box(Modifier.liquidGlassV4(agslSource, LiquidGlassV4Config.Dock)) { /* ... */ }
```

### 6. Flutter 3.24+ Impeller (Live `ui.ImageFilter.shader`)
Register [`dist/flutter/liquid_glass_v6.frag`](./dist/flutter/liquid_glass_v6.frag) in `pubspec.yaml` and use `LiquidGlassV6` from [`dist/flutter/liquid_glass_v6.dart`](./dist/flutter/liquid_glass_v6.dart).

---

## AI Agent Skill Installation

This repository ships an Open Agent Skills–compatible skill at [`skills/liquid-glass-kit/`](./skills/liquid-glass-kit/) with progressive-disclosure references:

```bash
# Option A: Skills CLI (after pushing to GitHub)
npx skills add zy1026809652/liquid-glass-kit

# Option B: Manual copy for Antigravity / Claude Code / Cursor / Codex
cp -r skills/liquid-glass-kit ~/.gemini/config/skills/liquid-glass-kit
```

---

## Local Development & Verification

```bash
# Zero-dependency CJS / ESM / SSR / Skill / leak smoke tests
npm test

# Serve interactive demo & starter examples locally
npm run demo

# Optional Playwright benchmarks (requires Playwright + Edge/Chrome)
npm run bench:oracle
npm run bench:ablation
npm run bench:crossval
```

---

## License

[MIT](./LICENSE)

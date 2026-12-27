# liquid-glass-kit v7.1.0 — Universal 8-Stack Quickstart

Highlights (`v7.1.0`):
- **Independent WebGL2 Cross-Validation (`S3` lens):** 11×11 Gaussian SSIM **`0.9989`** · PSNR **`43.44 dB`** (`bevel = 40.14 dB`)
- **Unthrottled Desktop Scroll Benchmark (VSync OFF, 300 frames, MBB 95% CI):** `v7-tensor-compact` pooled P50 **`5.8 [5.6, 6.2] ms`** (**4.74× faster** than `v5` `27.5 ms`, **2.04× faster** than `v6` `11.85 ms`, **−28%** SVG prims)
- **Numerical Checks (`npm run bench:theorems`):** Largest-Remainder **`0 / 10,004`** violations · Monotonic tone **`0 / 40,008`** inversions · Quilez `smin` normal err **`7.15e-11`** · WCAG 2.2 **`0 / 1,010`** failures · Analytical spring 3-regime invariance **`2.842e-14`**
- **21 Built-In Presets** + **6 Static Monet-Inspired Palettes** (`glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian`)

## 1. Vanilla HTML
```html
<link rel="stylesheet" href="dist/liquid-glass-kit.css" />
<button class="lgk-pill" data-liquid-glass="pill" data-lg-monet="glacial">Explore</button>
<div class="lgk-sheet" data-liquid-glass="sheet">Adaptive Sheet</div>
<script src="dist/liquid-glass-kit.js"></script>
```

## 2. React 18/19 & Next.js
```tsx
'use client';
import 'liquid-glass-kit/css';
import { LiquidGlass } from 'liquid-glass-kit/react';
export const Nav = () => <LiquidGlass as="nav" preset="tabdock">Home · Explore</LiquidGlass>;
```

## 3. Vue 3
```ts
import 'liquid-glass-kit/css';
import { createLiquidGlassPlugin } from 'liquid-glass-kit/vue';
app.use(createLiquidGlassPlugin());
```

## 4. Svelte 4/5
```svelte
<script>import { liquidGlass } from 'liquid-glass-kit/svelte';</script>
<button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
```

## 5. Native Web Component
```html
<script type="module">import 'liquid-glass-kit/web-component';</script>
<liquid-glass preset="music" monet="twilight">Now Playing</liquid-glass>
```

## 6. Tailwind CSS Plugin
```js
module.exports = { plugins: [require('liquid-glass-kit/tailwind')] };
```

## 7. WebGL2 GPU Liquid Fusion (`liquid-glass-kit/gpu`)
```js
import { createLiquidGlassGPU } from 'liquid-glass-kit/gpu';
const gpu = createLiquidGlassGPU(canvas);
gpu.setBackdrop(source);
gpu.render(
  [{ cx: 360, cy: 140, hw: 84, hh: 36, r: 36 }, { cx: 490, cy: 140, hw: 84, hh: 36, r: 36 }],
  { smoothK: 38, theme: 'dark' }
);
```

## 8. Flutter 3.24+ Impeller & Android 13+ AGSL
- Flutter: `dist/flutter/liquid_glass_v7.{frag,dart}` (`LiquidGlassV7`)
- Android: `dist/android/LiquidGlassV7.{agsl,kt}` (`Modifier.liquidGlassV7`)

## Chromium Backdrop-Root Rule
- Never nest a second SVG `backdrop-filter` (`data-liquid-glass`) inside another glass container (e.g., icons inside a glass dock); Chromium isolates nested backdrop roots. Use a single glass container on the outer dock and translucent specular styling on inner icons.

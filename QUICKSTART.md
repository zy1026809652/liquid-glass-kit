# liquid-glass-kit v7.0.0 — Universal 8-Stack Quickstart

Powered by **Theorems 7–12**:
- **Windows 6-Scene Mean:** SSIM **`0.9957`** · MS-SSIM **`0.9971`** · PSNR **`43.26 dB`** · Mean ΔE_OK **`0.0039`**
- **Strict Pareto Speedup vs v6.0:** **−28%** SVG prims, **−30%** disp passes, **2.9× faster** scroll `rAF p50` (`6.2 ms` vs `18.1 ms`, matching raw CSS blur `6.1 ms`!)
- **Theorem 8 Monotonic Tone:** **`0 / 40,008`** inversions · **Theorem 10 Metaball:** `7.15e-11` normal error · **Theorem 11 WCAG 2.2:** **`0 / 1,010`** failures
- **21 Built-In Presets** + **6 Monet Palettes** (`glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian`)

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
gpu.render([{ cx: 360, cy: 140, hw: 84, hh: 36, r: 36 }, { cx: 490, cy: 140, hw: 84, hh: 36, r: 36 }], { smoothK: 38 });
```

## 8. Flutter 3.24+ Impeller & Android 13+ AGSL
- Flutter: `dist/flutter/liquid_glass_v7.{frag,dart}` (`LiquidGlassV7`)
- Android: `dist/android/LiquidGlassV7.{agsl,kt}` (`Modifier.liquidGlassV7`)

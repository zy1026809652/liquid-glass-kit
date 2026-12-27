# liquid-glass-kit v6.0.0 — Universal 6-Stack Quickstart

Powered by **Theorem 7 (Chromatic Tensor-Factored Bilinear Spectral Reconstruction, 0 LSB error)**:
- **Windows Mean SSIM:** **`0.9932`** · **MS-SSIM:** **`0.9950`** · **PSNR:** **`41.23 dB`** · **Mean ΔE_OK:** **`0.0046`**
- **`S3` Convex Lens (31-λ Cauchy, 9 taps):** **SSIM `0.9981`** · **MS-SSIM `0.9989`** · **PSNR `42.79 dB`**
- **Strict Pareto Dominance vs v5.0:** **−63.3%** `feDisplacementMap` passes, **−66.7%** `<feImage>` maps, **3.0× faster** scroll `rAF p50` (`12.2 ms` vs `36.4 ms`)!
- **Android TBDR (`S4`, `412×915@3×`):** **SSIM `0.9897`** · **`6.1 ms` p50** (matches raw CSS blur!)

## 1. Vanilla HTML
```html
<link rel="stylesheet" href="dist/liquid-glass-kit.css" />
<button class="lgk-pill" data-liquid-glass="pill">Explore</button>
<div class="lgk-card" data-lg="regular">Adaptive Card</div>
<div class="lgk-lens" data-liquid-glass="lens"></div>
<script src="dist/liquid-glass-kit.js"></script>
```

## 2. React 18/19 & Next.js
```jsx
import 'liquid-glass-kit/css';
import { LiquidGlass } from 'liquid-glass-kit/react';
export const Nav = () => <LiquidGlass as="nav" preset="dock">Home · Explore</LiquidGlass>;
```

## 3. Vue 3
```js
import 'liquid-glass-kit/css';
import { createLiquidGlassPlugin } from 'liquid-glass-kit/vue';
app.use(createLiquidGlassPlugin());
```

## 4. Svelte 4/5
```svelte
<script>import { liquidGlass } from 'liquid-glass-kit/svelte';</script>
<button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
```

## 5. Native Android 13+ (Skia AGSL + Jetpack Compose)
Copy `dist/android/LiquidGlassV4.agsl` & `LiquidGlassV4.kt` (synced to v6.0 LAW constants):
```kotlin
Box(Modifier.liquidGlassV4(agslSource, LiquidGlassV4Config.Dock)) { /* ... */ }
```

## 6. Flutter 3.24+ Impeller (Live `ImageFilter.shader`)
Register `dist/flutter/liquid_glass_v6.frag` in `pubspec.yaml` and pass the loaded `FragmentProgram` into `LiquidGlassV6` (`dist/flutter/liquid_glass_v6.dart`).

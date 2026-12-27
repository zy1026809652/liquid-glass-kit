---
name: liquid-glass-kit
description: >-
  Use this skill when implementing Apple iOS 26/27 Pure Liquid Glass UI, optical refraction,
  Cauchy chromatic dispersion, specular rim highlights, C^2 Metaball liquid fusion, Monet
  perceptual palettes, WCAG 2.2 contrast gatekeeping, or frosted glass across 8 stacks
  (Vanilla Web, React/Next.js, Vue 3, Svelte 4/5, Web Components, Tailwind CSS, WebGL2 GPU,
  Android Chrome TBDR / Native AGSL Compose, and Flutter 3.24+ Impeller) using liquid-glass-kit v7.0.0.
---

# Liquid Glass Kit v7.0.0 (Universal 8-Stack Skill)

Zero-dependency cross-platform Apple iOS 26/27 Pure Liquid Glass engine powered by **Theorems 7–12** (`Win SSIM 0.9957`, `MS-SSIM 0.9971`, `PSNR 43.26 dB`, `rAF p50 = 6.2 ms`, `0 / 40,008` tone inversions, `0 / 1,010` WCAG failures).

Read references on demand:
- [API, 21 Presets & 6 Monet Palettes](./references/api-and-presets.md)
- [Theorems 7–12 Architecture & Measured Benchmarks](./references/theorem7-architecture.md)

## Quick Integration Recipes (8 Stacks)

1. **Vanilla HTML / CDN**
   ```html
   <link rel="stylesheet" href="liquid-glass-kit/dist/liquid-glass-kit.css" />
   <button class="lgk-pill" data-liquid-glass="pill" data-lg-monet="glacial">Explore</button>
   <div class="lgk-sheet" data-liquid-glass="sheet">Adaptive Sheet</div>
   <script src="liquid-glass-kit/dist/liquid-glass-kit.js"></script>
   ```
2. **React 18/19 & Next.js (App Router)**
   ```tsx
   'use client';
   import 'liquid-glass-kit/css';
   import { LiquidGlass } from 'liquid-glass-kit/react';
   export const Nav = () => <LiquidGlass as="nav" preset="tabdock">Home · Explore</LiquidGlass>;
   ```
3. **Vue 3**: `app.use(createLiquidGlassPlugin())` (`v-liquid-glass` + `<LiquidGlass />`).
4. **Svelte 4/5**: `<button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>`.
5. **Native Web Component**: `import 'liquid-glass-kit/web-component';` → `<liquid-glass preset="music" monet="twilight" />`.
6. **Tailwind CSS**: `plugins: [require('liquid-glass-kit/tailwind')]` → `.lg-pill .lg-monet-glacial`.
7. **WebGL2 GPU Liquid Fusion**: `import { createLiquidGlassGPU } from 'liquid-glass-kit/gpu';` for real-time $C^2$ cubic-smin Metaball merging.
8. **Mobile Native**:
   - **Flutter 3.24+ Impeller**: `dist/flutter/liquid_glass_v7.{frag,dart}` (`LiquidGlassV7`).
   - **Android 13+ AGSL Compose**: `dist/android/LiquidGlassV7.{agsl,kt}` (`Modifier.liquidGlassV7`).

## 21 Presets & 6 Monet Palettes

- **Core (8)**: `pill`, `clear`, `prism`, `regular`, `dock`, `bar`, `lens`, `card`
- **iOS 26/27 Scenes (6)**: `navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet`
- **Apple HIG Controls (7)**: `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe`
- **Monet Palettes (6)**: `glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian` (or `setMonetSeed('#hex')`)

## Mandatory Chromium / Skia & Accessibility Invariants

- **Never** set `display: none` on `#lgk-svg-defs`.
- Keep `color-interpolation-filters="sRGB"`, `filterUnits="userSpaceOnUse"`, `primitiveUnits="userSpaceOnUse"`.
- **Flat-bezel vs Convex**: Keep `depthEffect: 0` on planar bezels (`pill`, `regular`, `card`, `bar`, `dock`, etc.); only `convex` lenses (`lens`, `loupe`) use `depthEffect: 0.28`.
- **Frosted surfaces (`effBlur >= 3.8 px`)**: Rely on Theorem 9A (`tensor-compact`, default) — 1-pass exact 1:1 IGN with `mapBlur = 0` and `tirCaustic = 0` (cuts 75% disp passes with 0.0000 SSIM loss!).
- **Zero-blur editor zones**: Exclude code editors via `[data-lg-ignore]`, `.lgk-no-glass`, or `LiquidGlassKit.setExcludeSelector(...)`.
- **WCAG 2.2 Gatekeeping**: Call `LiquidGlassKit.ensureWCAGContrast(bgRgb)` whenever placing text over unpredictable user backgrounds.
- **Windows UTF-8 safety**: Never edit UTF-8 files with PowerShell 5.1 `Get-Content`/`Set-Content`; always use Node `utf8`.

## Automated Verification Checklist

1. Run `npm test` and `npm run bench:theorems` inside `liquid-glass-kit/`.
2. In browser console check `LiquidGlassKit.getStats()`: confirm `version === '7.0.0'`, `precision === 'tensor-compact'`, `mountedCount > 0`, and zero console errors.
3. Confirm low-end iGPU (`windows-low-power`) and Android (`android-tbdr`) keep `rAF p50 <= 6.5 ms`.

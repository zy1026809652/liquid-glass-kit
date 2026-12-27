---
name: liquid-glass-kit
description: >-
  Use this skill when implementing Apple iOS 26/27 Liquid Glass UI, optical refraction,
  Cauchy chromatic dispersion, specular rim highlights, translucent floating docks/toolbars,
  or frosted glass on non-Apple platforms (Windows Chrome/Edge, Android Chrome TBDR,
  Native Android 13+ Skia AGSL / Jetpack Compose, and Flutter 3.24+ Impeller) using liquid-glass-kit v6.0.0.
---

# Liquid Glass Kit v6.0.0 (Universal 6-Stack Skill)

Zero-dependency cross-platform Apple iOS 26/27 Pure Liquid Glass engine powered by **Theorem 7 (Chromatic Tensor-Factored Bilinear Spectral Reconstruction, 0 LSB error)**.

For deep reference details, read:
- [API, Attributes & Presets](./references/api-and-presets.md)
- [Theorem 7 Architecture & Benchmarks](./references/theorem7-architecture.md)

## Quick Integration Recipes (6 Stacks)

1. **Vanilla HTML / CDN**
   ```html
   <link rel="stylesheet" href="liquid-glass-kit/dist/liquid-glass-kit.css" />
   <button class="lgk-pill" data-liquid-glass="pill">Explore</button>
   <div class="lgk-card" data-lg="regular">Adaptive Card</div>
   <div class="lgk-lens" data-liquid-glass="lens"></div>
   <script src="liquid-glass-kit/dist/liquid-glass-kit.js"></script>
   ```
2. **React 18/19 & Next.js (App Router)**
   ```tsx
   'use client';
   import 'liquid-glass-kit/css';
   import { LiquidGlass } from 'liquid-glass-kit/react';
   export const Nav = () => <LiquidGlass as="nav" preset="dock">Home · Explore</LiquidGlass>;
   ```
3. **Vue 3**
   ```ts
   import 'liquid-glass-kit/css';
   import { createLiquidGlassPlugin } from 'liquid-glass-kit/vue';
   app.use(createLiquidGlassPlugin()); // registers v-liquid-glass & <LiquidGlass />
   ```
4. **Svelte 4/5**
   ```svelte
   <script>
     import 'liquid-glass-kit/css';
     import { liquidGlass } from 'liquid-glass-kit/svelte';
   </script>
   <button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
   ```
5. **Native Android 13+ (Skia AGSL + Jetpack Compose)**
   Copy `dist/android/LiquidGlassV4.agsl` & `LiquidGlassV4.kt`, then apply `Modifier.liquidGlassV4(agslSource, LiquidGlassV4Config.Dock)`.
6. **Flutter 3.24+ Impeller (Live `ui.ImageFilter.shader`)**
   Register `dist/flutter/liquid_glass_v6.frag` in `pubspec.yaml` and wrap content with `LiquidGlassV6` from `dist/flutter/liquid_glass_v6.dart`.

## Preset Selection Guide

- **`pill`** — Primary interactive capsule controls (toolbar buttons, chips).
- **`clear`** — High-transparency control pill over vivid imagery/video.
- **`prism`** — Strongest Cauchy chromatic dispersion for hero showcases.
- **`regular`** — Balanced frosted surface for text-bearing overlays and panels.
- **`dock`** — Floating bottom tab bar / navigation dock (`8bit-ign` default for ultra-fast scroll).
- **`bar`** — Top navigation bar or sticky header.
- **`lens`** — Convex magnifying optical lens (`profile: 'convex'`, 31-λ 9-tap folding).
- **`card`** — Large content card with soft frost (`blur: 9.5`) and high readability.

## Mandatory Chromium / Skia Invariants

- **Never** set `display: none` on the host `<svg id="lgk-svg-defs">` (breaks SVG backdrop filter lookup in Chromium).
- Always keep `color-interpolation-filters="sRGB"`, `filterUnits="userSpaceOnUse"`, and `primitiveUnits="userSpaceOnUse"`.
- **Zero-blur editor zones**: Keep code editors and dense focus panels excluded via `[data-lg-ignore]`, `.lgk-no-glass`, or `LiquidGlassKit.setExcludeSelector(...)`.
- **Frosted presets (`regular`, `bar`, `card`, `dock`)**: Do NOT composite a sharp-over-blurred `twoZone` rim; it degrades visual fidelity severely (`S5` jumped `0.9117 → 0.9887` after removing it).
- **Accessibility**: Preserve the built-in `prefers-reduced-transparency`, `prefers-reduced-motion`, `prefers-contrast: more`, and `forced-colors: active` fallbacks.
- **Windows UTF-8 safety**: Never edit UTF-8 files with PowerShell 5.1 `Get-Content`/`Set-Content`; use Node `fs.readFileSync/writeFileSync(..., 'utf8')`.

## Verification Checklist

1. Run `LiquidGlassKit.getStats()` in the browser console:
   - Confirm `version === '6.0.0'`, `supported === true`, `precision === 'tensor-bilinear'`, `mountedCount > 0`.
2. Confirm zero console/page errors.
3. On Android viewports, confirm `platform === 'android-tbdr'` auto-activates.
4. For code-editor apps, confirm editor containers still have computed `backdropFilter === 'none'`.

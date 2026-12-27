---
name: liquid-glass-kit
description: >-
  Use this skill when implementing Apple iOS 26/27 Pure Liquid Glass UI, optical refraction,
  Cauchy chromatic dispersion, specular rim highlights, C^2 Metaball liquid fusion, Monet-inspired
  palettes, WCAG 2.2 contrast gatekeeping, or frosted glass across 8 stacks
  (Vanilla Web, React/Next.js, Vue 3, Svelte 4/5, Web Components, Tailwind CSS, WebGL2 GPU,
  Android Chrome TBDR / Native AGSL Compose, and Flutter 3.24+ Impeller) using liquid-glass-kit v7.1.0.
---

# Liquid Glass Kit v7.1.0 (Universal 8-Stack Skill)

Zero-dependency cross-platform physical refractive Liquid Glass engine based on **Proposition 1** (Finite-Stencil 31-λ Chromatic Tensor Spectral Reconstruction with Largest-Remainder byte partition) and a **Frequency-Domain Scattering Cutoff Heuristic** (`effBlur >= 3.8 px`). Independent WebGL2 cross-validation achieves **11×11 Gaussian SSIM `0.9989` / PSNR `43.44 dB`** (`bevel = 40.14 dB`); unthrottled VSync-off desktop scrolling achieves **`5.8 ms` pooled P50** (`95% MBB CI [5.6, 6.2]`, **4.74× faster** than `v5`, **2.04× faster** than `v6`).

Read references on demand:
- [API, 21 Presets & 6 Monet-Inspired Palettes](./references/api-and-presets.md)
- [Proposition 1 Architecture & Measured v7.1.0 Benchmarks](./references/theorem7-architecture.md)

---

## Step 0: Auto-Detect & Bootstrap `liquid-glass-kit` (Mandatory Before Coding)

**Whenever any AI agent loads this skill, ALWAYS check first whether `liquid-glass-kit` is already present locally or loaded via cloud CDN in the target project. If not found, download or attach it using one of the 5 official methods below before writing UI code — never re-implement the Skia/SVG displacement engine from scratch.**

### 0.1 Quick Detection Checklist
1. Check `package.json` or `node_modules/liquid-glass-kit/dist/liquid-glass-kit.js`.
2. Check local vendor/project folders (`./liquid-glass-kit/dist/`, `./vendor/liquid-glass-kit/dist/`, `./public/liquid-glass-kit/`).
3. For static HTML projects, check whether `<script src="...liquid-glass-kit.js">` or jsDelivr/GitHub Pages CDN is already included.

### 0.2 Five Official Download / Integration Methods (Pick the Best Fit)

1. **Method 1 — npm / pnpm / bun (Recommended for React, Next.js, Vue 3, Svelte, Tailwind, Vite)**
   ```bash
   # Pinned stable v7.1.0 release from GitHub:
   npm install github:zy1026809652/liquid-glass-kit#v7.1.0
   # Or latest main branch:
   npm install github:zy1026809652/liquid-glass-kit
   ```
2. **Method 2 — Zero-Install Cloud CDN via jsDelivr (Fastest for Vanilla HTML / Static Sites)**
   ```html
   <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/zy1026809652/liquid-glass-kit@v7.1.0/dist/liquid-glass-kit.css" />
   <script src="https://cdn.jsdelivr.net/gh/zy1026809652/liquid-glass-kit@v7.1.0/dist/liquid-glass-kit.js"></script>
   <!-- Optional ESM / WebGL2 GPU module CDN:
   import LiquidGlassKit from 'https://cdn.jsdelivr.net/gh/zy1026809652/liquid-glass-kit@v7.1.0/dist/liquid-glass-kit.esm.mjs';
   import { createLiquidGlassGPU } from 'https://cdn.jsdelivr.net/gh/zy1026809652/liquid-glass-kit@v7.1.0/dist/liquid-glass-gpu.mjs'; -->
   ```
3. **Method 3 — Direct GitHub Pages Static Mirror (Fallback Cloud CDN)**
   ```html
   <link rel="stylesheet" href="https://zy1026809652.github.io/liquid-glass-kit/dist/liquid-glass-kit.css" />
   <script src="https://zy1026809652.github.io/liquid-glass-kit/dist/liquid-glass-kit.js"></script>
   ```
4. **Method 4 — Shallow Git Clone (Full Local Copy: All 8 Stacks + Android AGSL + Flutter Impeller + Skill)**
   ```bash
   git clone --depth 1 --branch v7.1.0 https://github.com/zy1026809652/liquid-glass-kit.git vendor/liquid-glass-kit
   ```
5. **Method 5 — Direct Single-File Download or ZIP Archive (Works Without `git` or `npm`)**
   ```bash
   # macOS / Linux / Git Bash:
   mkdir -p vendor/liquid-glass-kit/dist && \
   curl -fsSL https://raw.githubusercontent.com/zy1026809652/liquid-glass-kit/v7.1.0/dist/liquid-glass-kit.css -o vendor/liquid-glass-kit/dist/liquid-glass-kit.css && \
   curl -fsSL https://raw.githubusercontent.com/zy1026809652/liquid-glass-kit/v7.1.0/dist/liquid-glass-kit.js  -o vendor/liquid-glass-kit/dist/liquid-glass-kit.js
   ```
   ```powershell
   # Windows PowerShell:
   New-Item -ItemType Directory -Force vendor\liquid-glass-kit\dist | Out-Null
   Invoke-WebRequest -Uri https://raw.githubusercontent.com/zy1026809652/liquid-glass-kit/v7.1.0/dist/liquid-glass-kit.css -OutFile vendor\liquid-glass-kit\dist\liquid-glass-kit.css
   Invoke-WebRequest -Uri https://raw.githubusercontent.com/zy1026809652/liquid-glass-kit/v7.1.0/dist/liquid-glass-kit.js  -OutFile vendor\liquid-glass-kit\dist\liquid-glass-kit.js
   ```
   - Full release ZIP archive: `https://github.com/zy1026809652/liquid-glass-kit/archive/refs/tags/v7.1.0.zip`
   - Install reusable AI Agent Skill directly: `npx skills add zy1026809652/liquid-glass-kit`

---

## Quick Integration Recipes (8 Stacks)

1. **Vanilla HTML / CDN**
   ```html
   <link rel="stylesheet" href="vendor/liquid-glass-kit/dist/liquid-glass-kit.css" />
   <button class="lgk-pill" data-liquid-glass="pill" data-lg-monet="glacial">Explore</button>
   <div class="lgk-sheet" data-liquid-glass="sheet">Adaptive Sheet</div>
   <script src="vendor/liquid-glass-kit/dist/liquid-glass-kit.js"></script>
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
7. **WebGL2 GPU Liquid Fusion**: `import { createLiquidGlassGPU } from 'liquid-glass-kit/gpu';` — call `gpu.render(shapes, params)` (two arguments, coordinates in canvas pixels) for real-time Quilez $C^2$ cubic-smin Metaball merging.
8. **Mobile Native**:
   - **Flutter 3.24+ Impeller**: `dist/flutter/liquid_glass_v7.{frag,dart}` (`LiquidGlassV7`).
   - **Android 13+ AGSL Compose**: `dist/android/LiquidGlassV7.{agsl,kt}` (`Modifier.liquidGlassV7`).

## 21 Presets & 6 Static Monet-Inspired Palettes

- **Core (8)**: `pill`, `clear`, `prism`, `regular`, `dock`, `bar`, `lens`, `card`
- **iOS 26/27 Scenes (6)**: `navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet`
- **Apple HIG Controls (7)**: `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe`
- **Palettes (6)**: `glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian` (lightweight static sRGB tints; plus `setMonetSeed('#hex')`)

## Mandatory Chromium / Skia & Accessibility Invariants

- **Never** set `display: none` on `#lgk-svg-defs`.
- **Never nest SVG `backdrop-filter` glass elements**: Chromium isolates nested backdrop roots, turning inner icons inside a glass dock into flat opaque grey. Put `data-liquid-glass` on the outer dock container only, and style inner icons with luminous specular gradients/borders.
- Keep `color-interpolation-filters="sRGB"`, `filterUnits="userSpaceOnUse"`, `primitiveUnits="userSpaceOnUse"`.
- **Flat-bezel vs Convex**: Keep `depthEffect: 0` on planar bezels (`pill`, `regular`, `card`, `bar`, `dock`, etc.); only `convex` lenses (`lens`, `loupe`) use `depthEffect: 0.28`.
- **Frosted surfaces (`effBlur >= 3.8 px`)**: Default `tensor-compact` automatically switches frosted surfaces to 1-pass 1:1 IGN dithering with `mapBlur = 0` and `tirCaustic = 0` (cuts 75% disp passes with `0.0000` 5-scene SSIM change).
- **Zero-blur editor zones**: Exclude code editors via `[data-lg-ignore]`, `.lgk-no-glass`, or `LiquidGlassKit.setExcludeSelector(...)`.
- **WCAG 2.2 Gatekeeping**: Call `LiquidGlassKit.ensureWCAGContrast(bgRgb)` whenever placing text over unpredictable user backgrounds (`result.ink` gives the safe text color).
- **Exact Analytical Spring (`createSpring`)**: Closed-form damped harmonic oscillator across all 3 damping regimes (`dt <= 0` is a strict no-op, `maxDt` defaults to `Infinity`, `NaN/null` sanitized).
- **Windows UTF-8 safety**: Never edit UTF-8 files with PowerShell 5.1 `Get-Content`/`Set-Content`; always use Node `utf8`.

## Automated Verification Checklist

1. Run `npm test`, `npm run bench:theorems`, and `npm run bench:crossval` inside `liquid-glass-kit/`.
2. In browser console check `LiquidGlassKit.getStats()`: confirm `version === '7.1.0'`, `precision === 'tensor-compact'`, `mountedCount > 0`, and zero console errors.
3. For external device verification, run `npm run bench:external -- ref.png cand.png` (or `node scripts/fetch-ios26-refs.mjs && npm run bench:ios26` for Apple Newsroom visual plates).

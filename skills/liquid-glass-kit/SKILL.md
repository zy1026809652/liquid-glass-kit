---
name: liquid-glass-kit
description: Build Apple iOS 26/27 Pure Liquid Glass UI, 32 zero-dependency controls, 30 museum-grade Monet/Morandi/Vermeer/Song/Architectural palettes, 24 Nano Banana 2K art plates, 656 procedural assets, deterministic 2K motion-video cinema rendering, or 4-platform isolated builds (windows-local, windows-chromium, android-app, android-chrome) with liquid-glass-kit v8.0.0. Always use for liquid glass UI, frosted/mica/optical surfaces, or cross-platform glass shaders.
---

# liquid-glass-kit v8.0.0 — Autonomous 4-Platform Router & Visual Excellence Protocol

## Step 0: Mandatory Platform Routing (Execute Before Writing Any Code)

1. **Classify** into one or more of the 4 mutually exclusive platforms (`windows-local`, `windows-chromium`, `android-app`, `android-chrome`) plus the orthogonal `cinema` layer.
2. **Isolate Multi-Target Outputs**: Place each target in `targets/<route>/` (`targets/windows-local/`, `targets/windows-chromium/`, `targets/android-app/`, `targets/android-chrome/`, `targets/cinema/`). Never mix bundles or APIs across routes.
3. **Progressive Load**: Read **ONLY** the matched reference(s) below.

| Route ID | Trigger Signals | Mandatory Entrypoints | Strict Cross-Route Prohibitions | Load Reference |
| :--- | :--- | :--- | :--- | :--- |
| **`windows-local`** | Double-click `.html`, `file://`, offline intranet, Electron, Tauri, WebView2, WinUI 3/WPF/C++/Qt | `dist/liquid-glass-kit-local.bundle.{js,css}` + `dist/windows/LiquidGlassV8.hlsl` + `assets/plates-2k/` | NO CDN URLs; NO `<script type="module">` on `file://`; NO external `<use href>` SVG; NO Canvas `getImageData` taint | [platform-windows-local.md](./references/platform-windows-local.md) |
| **`windows-chromium`** | Windows + Chrome/Edge heavy web app, SaaS, Bento, Dashboard, IDE | `dist/liquid-glass-kit.js` + `components` + `desktop` + `motion` + `assets` + `suites.css` + `fx.css` | NO 3D `rotateX/Y` tilt on SVG-refracting glass; NO glass-on-glass double blur; NO ignoring CJK IME `isComposing` | [platform-windows-chromium.md](./references/platform-windows-chromium.md) |
| **`android-app`** | Android Studio, Kotlin, Jetpack Compose, Flutter, camera HUD, telemetry app | `dist/android/LiquidGlassV8.agsl` + `dist/android/LiquidGlassV8.kt` or `dist/flutter/liquid_glass_v8.frag` + `dist/flutter/liquid_glass_v8.dart` + `dist/tokens/aesthetic-tokens-v8.json` | NO HTML/CSS/SVG/JS output; NO dynamic loops in AGSL; NO full AGSL on `LazyColumn` items or camera `SurfaceView` | [platform-android-app.md](./references/platform-android-app.md) |
| **`android-chrome`** | Android phone Chrome, mobile WebView, H5, PWA | `dist/liquid-glass-kit.js` + `dist/liquid-glass-components.js` (`maxRefracting: 4`, `100svh`, OLED `L >= 0.14`) | NO hover specular tracking, magnetic cursor, right-click menu, or `100vh` modal traps | [platform-android-chrome.md](./references/platform-android-chrome.md) |
| **`cinema` (Orthogonal)** | Motion-graphics video, 2K/4K MP4 export, beat-synced promo, kinetic typography | `dist/liquid-glass-cinema.js` + `dist/liquid-glass-assets.js` + `assets/plates-2k/` | NO `Date.now()` / CSS `transition` for video frames; MUST drive frames via `virtualClock.seek(t)` | [cinema-motion-video.md](./references/cinema-motion-video.md) |

- Palettes, 2K plates & taste rules: [aesthetics-and-palettes.md](./references/aesthetics-and-palettes.md)
- 32 controls & 656 procedural assets: [assets-and-components.md](./references/assets-and-components.md)

## Non-Negotiable Red Lines
- **100% Single-Kernel Purity**: Reuse ONLY `LiquidGlassKit.kernel` (`createSpring`, `sminCubic`, `sminCubicGrad`, `oklchToSrgb`, `ensureWCAGContrast`, `refractionNoFold`, `virtualClock`, `createObserverPool`). Never import third-party UI/animation/icon libraries or rewrite parallel math.
- **Restrained Physics & Clarity**: `optical` area `<= 15%`; non-optical text presets `dispersion <= 0.025`; all 60 palette pairs WCAG 2.2 AA `>= 4.5:1`; `dampingRatio >= 0.80`; exit speed `0.75x`; `auditRestraint()` & `getAssetManifest()` / `searchGlassAssets(q)` mandatory.

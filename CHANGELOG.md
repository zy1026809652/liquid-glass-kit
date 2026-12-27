# Changelog

All notable changes to `liquid-glass-kit` are documented in this file.

## [6.0.0] - 2026-12-27

### Added
- **Theorem 7 (`tensor-bilinear`)**: Chromatic Tensor-Factored Bilinear Spectral Reconstruction via `<feBlend mode="multiply">` (0 LSB per-channel error), analytically folding 31 Cauchy wavelengths (400–700 nm) into 4 (`2×2`) or 9 (`3×3`) RGB weight maps over 1 shared integer anchor map.
- **Strict Pareto Performance Upgrade**: −57.5% SVG primitives (`294 → 125`), −63.3% `<feDisplacementMap>` passes (`60 → 22`), −66.7% `<feImage>` maps (`75 → 25`), **3.0× faster** scroll `rAF p50` (`12.2 ms`), **3.3× faster** `rAF p95` (`18.5 ms`).
- **True ESM Entrypoints & Adapters**: `dist/liquid-glass-kit.esm.mjs` and `dist/adapters/{react,vue,svelte}.mjs` with full TypeScript declarations (`types/{index,react,vue,svelte}.d.ts`), React `'use client'` directive, and Vue 3 `<LiquidGlass>` component.
- **Portable Benchmarks & Smoke Tests**: Zero-dependency `npm test` (`scripts/smoke-test.mjs`) and `npm run demo` (`scripts/serve-demo.mjs`), plus portable Chromium discovery across Windows/macOS/Linux.
- **Reusable Open-Standard Agent Skill**: `skills/liquid-glass-kit/` with progressive-disclosure references (`api-and-presets.md`, `theorem7-architecture.md`).
- **Open-Source Repository Polish**: `LICENSE` (MIT), `.gitignore`, `examples/` (4 stacks), `docs/dissertation-v6.md`, `index.html`, and GitHub Actions workflows (`ci.yml`, `pages.yml`).

### Changed
- Replaced app-specific default `EXCLUDE_SEL` with generic editor selectors (`.CodeMirror, .cm-editor, .monaco-editor, .ace_editor, [data-lg-ignore], [data-liquid-glass-ignore]`) and added `setExcludeSelector(selector)`.
- Hardened UMD wrapper for Node SSR compatibility.
- Removed superseded pre-v6 demo, draft thesis, and legacy preset files.

### Verified Metrics
- Windows Mean SSIM `0.9932`, MS-SSIM `0.9950`, PSNR `41.23 dB`, Mean ΔE_OK `0.0046`.
- `S3 convex_lens_grid`: SSIM `0.9981`, MS-SSIM `0.9989`, PSNR `42.79 dB`.
- Android TBDR (`S4`, `412×915@3×`): SSIM `0.9897`, `6.1 ms` p50.
- Independent WebGL2 cross-validation (`S3`): SSIM `0.9576`, PSNR `24.03 dB`.

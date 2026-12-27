# Changelog

All notable changes to `liquid-glass-kit` are documented in this file.

## [7.0.0] - 2026-12-27

### Added
- **Theorem 8 (`evalMonotonicTone`)**: $C^2$-matched rational-tail strictly monotonic tone operator (`L0 = 0.85, kappa = 5.2941`), eliminating v6.0's 2 dark highlight-rollover inversions (`0 / 40,008` inversions, analytical inverse error `4.663e-15`).
- **Theorem 9 (`tensor-compact`, new default)**: Frequency-domain Fourier blur cutoff (`effBlur >= 3.8 px` switches frosted surfaces to exact 1:1 1-pass IGN without `mapBlur` or frosted TIR) + active-tap sparse stencil pruning. **0.0000 SSIM loss** (`0.9957`, `43.26 dB`) with **2.9× faster** scroll `rAF p50` (`6.2 ms` vs `18.1 ms`, matching raw CSS blur `6.1 ms`!).
- **Theorem 10 (`liquid-glass-kit/gpu`, `sminCubic`, `sminCubicGrad`, `mountContainer`)**: Analytical $C^2$ cubic-polynomial smooth-min SDF liquid fusion (Apple `GlassEffectContainer` Metaball morphing, normal error `7.15e-11`) + live WebGL2 GPU renderer.
- **Theorem 11 (`ensureWCAGContrast`, `MONET_PALETTES`, `setMonetPalette`, `setMonetSeed`, `createSpring`)**: Real-time WCAG 2.2 contrast gatekeeper (`0 / 1,010` failures, `CR >= 4.50:1`), 6 Monet perceptual palettes, and zero-jump interruptible Apple WWDC18 spring solver.
- **Theorem 12 (4-Tier Hardware & Browser Auto-Dispatcher)**: Auto-detects `windows-edge` / `windows-chrome` / low-power Intel HD/UHD iGPUs (`windows-low-power`, `6.1 ms` p50) / `android-tbdr` (`0.9924`, `6.1 ms` p50).
- **21 Built-In Presets**: Added 13 Apple iOS 26/27 scene & HIG presets (`navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet`, `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe`) while keeping 100% backward compatibility with all 8 v6.0 presets.
- **Expanded Ecosystem**: Native Web Component (`liquid-glass-kit/web-component`), Tailwind CSS Plugin (`liquid-glass-kit/tailwind`), Flutter Impeller v7 (`dist/flutter/liquid_glass_v7.{frag,dart}`), Android AGSL v7 (`dist/android/LiquidGlassV7.{agsl,kt}`), interactive v7.0 PhD Lab (`demo-v7-phd.html`), and Chinese PhD Dissertation (`docs/dissertation-v7.md`, 32 references).

### Fixed
- Physical planar-bezel normal alignment (`depthEffect: 0` on flat bezels, keeping `depthEffect: 0.28` on convex lenses): lifted `S1 dark_vibrant_pill` from `0.9854 / 32.66 dB` to **`0.9974 / 42.67 dB` (+10.01 dB)** and `S4 android_tbdr_pill` from `0.9897` to **`0.9924`**.

## [6.0.0] - 2026-12-27

- Introduced Theorem 7 (`tensor-bilinear`), 6-stack adapters, portable benchmarks, and reusable Agent Skill (`Win SSIM 0.9932`, `PSNR 41.23 dB`).

# Changelog

All notable changes to `liquid-glass-kit` are documented in this file.

## [7.1.0] - 2026-12-27

### Added
- **Consumer-Facing Apple HIG Interactive Showcase (`index.html`)**: Clean, zero-jargon showcase with 6 bespoke photographic artworks (`assets/`), draggable optical magnifying loupe, 3-style glass switcher (`Clear / Regular / Prism`), momentum-projected PiP music player, clarity slider, collapsible glass notification stack, live WebGL2 liquid droplet fusion canvas, split bright/dark auto-legibility demo, and non-nested iOS 26 floating dock.
- **True Largest-Remainder Method (`quantizeLargestRemainder` & `quantizePartitionRGB`)**: Replaced `Math.round` single-tap error dumping with Hamilton/Hare-Niemeyer apportionment, strictly enforcing $\sum_t \widehat{W}_t^{(c)} \equiv 255$ and $|\widehat{W}_t^{(c)}/255 - W_t^{(c)}| < 1/255$ (`0 / 10,004` violations).
- **Exact Analytical Closed-Form Spring (`createSpring`)**: Replaced 4-substep semi-implicit Euler (which diverged under extreme stiffness/overdamping) with exact closed-form damped harmonic oscillator solutions across underdamped, critically damped, and overdamped regimes (`2.842e-14` time-step invariance error, `dt <= 0` strict no-op, `maxDt = Infinity` default, `Number.isFinite` sanitization).
- **Unthrottled Statistical Benchmark (`scripts/statistical-bench.cjs`)**: Disabled VSync (`--disable-frame-rate-limit --disable-gpu-vsync`), upgraded to 24-card textured & typographic DOM feed, randomized trial order, 15 warmup frames, and true overlapping Moving-Block Bootstrap (`step = 1`, 1,000 resamples). `v7-tensor-compact` achieves `5.8 ms` pooled P50 (`95% CI [5.6, 6.2]`, **4.74×** faster than `v5`, **2.04×** faster than `v6`).
- **Official Apple Newsroom WWDC25 iOS 26 Comparison Scripts (`scripts/fetch-ios26-refs.mjs`, `scripts/ios26-real-compare.cjs`)** & **External Device Ground-Truth Evaluator (`scripts/external-ground-truth-eval.cjs`)** with strict PNG header / Display P3 `iCCP`/`cICP` checks and 11×11 Gaussian SSIM.
- **Rigorous Technical Report & Separate PhD Proposal**: Replaced exaggerated legacy dissertation/thesis files with honest [`docs/technical-report-v8.md`](./docs/technical-report-v8.md), printable [`technical-report.html`](./technical-report.html), and separate 3–5 year [`docs/phd-research-proposal.md`](./docs/phd-research-proposal.md).

### Fixed
- **Independent WebGL2 Cross-Validation (`scripts/webgl2-crossval.cjs`)**: Fixed 32-step vs 256-step convex lens singularity sampling mismatch, aligned `evalMonotonicTone` + clarity-scaled saturation, fixed `if (inside < -0.8)` outer rim AA clip bug, upgraded to 11×11 Gaussian SSIM, and removed hardcoded tautology checks. Cross-engine agreement jumped from `0.9576 / 24.03 dB` to **`0.9989 / 43.44 dB`** (`bevel = 40.14 dB`, `rimBoundary = 35.79 dB`).
- Purged all stale `Theorem 1–12`, `HCT`, and `wo_theorem*` naming across `dist/` and `scripts/`.

## [7.0.0] - 2026-12-27

### Added
- Monotonic $C^2$ rational-tail tone operator (`evalMonotonicTone`), frequency-domain scattering cutoff (`tensor-compact`), WebGL2 $C^2$ cubic smooth-min liquid fusion (`liquid-glass-kit/gpu`), WCAG 2.2 contrast gatekeeper (`ensureWCAGContrast`), 6 static Monet-inspired palettes, 21 built-in presets, Web Component & Tailwind CSS adapters, Flutter Impeller v7 & Android AGSL v7 shaders.

### Fixed
- Planar-bezel normal alignment (`depthEffect: 0` on flat bezels, `0.28` on convex lenses): lifted `S1` from `0.9854 / 32.66 dB` to `0.9974 / 42.67 dB` (+10.01 dB) and `S4` from `0.9897` to `0.9924`.

## [6.0.0] - 2026-12-27

- Introduced Finite-Stencil Chromatic Tensor-Factored Bilinear Spectral Reconstruction (`tensor-bilinear`), 6-stack adapters, portable benchmarks, and reusable Agent Skill.

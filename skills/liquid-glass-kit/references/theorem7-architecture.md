# Proposition 1 Architecture & Measured v7.1.0 Benchmarks

## Core Construct & Engineering Methods

- **Proposition 1 (Finite-Stencil Chromatic Tensor-Factored Bilinear Spectral Reconstruction)**:
  - Exploits verified Chromium Skia behavior: `<feDisplacementMap>` applies `SkFilterMode::kNearest` integer rounding (`S < 255`, engine uses `S <= 220`), while `<feBlend mode="multiply">` in `sRGB` performs 0-LSB independent per-channel multiplication.
  - Folds 31 Cauchy wavelengths (400–700 nm) into 4 (`2×2`) or 9 (`3×3`, $R=1$) RGB weight maps over one shared integer anchor displacement map.
  - Uniform worst-case zero-truncation bound for `3×3` is $\delta_{\max} \le R - 0.5 = 0.5\text{ px}$ (`2×2`: `0.0 px`); steep dispersive rims (`S3` $\approx 2.04\text{ px}$, `prism` $> 3\text{ px}$) run in the boundary-clamped regime (still cross-validated to `40.14 dB` bevel PSNR against WebGL2).
  - Weights are quantized via true Largest-Remainder Method (`quantizeLargestRemainder`: `0 / 10,004` violations, `maxPerTapErr = 0.0030334 < 1/255`).
- **Frequency-Domain Scattering Cutoff Heuristic (`tensor-compact`, default)**: When `effBlur >= 3.8 px`, switches frosted surfaces to 1-pass 1:1 IGN screen-space dithering (`mapBlur = 0`, `tirCaustic = 0`) + active-tap sparse stencil pruning. (Idealized smooth-background motivation; heterodyning can occur on high-frequency backgrounds, evaluated via 6-scene ablation.)
- **Companion Engineering Methods**: $C^2$ rational-tail strictly monotonic tone curve (`0 / 40,008` inversions, inverse err `4.663e-15`), Quilez $C^2$ cubic `smin` two-branch unit normal (`7.15e-11` err), WCAG 2.2 minimum scrim solver (`0 / 1,010` failures, `CR >= 4.5:1`), exact closed-form analytical damped harmonic oscillator (`2.842e-14` 3-regime invariance err), and 4-tier hardware dispatcher.

## Measured v7.1.0 Benchmarks (Windows 11 · i7-12800HX · Headless Edge, VSync OFF)

Source: `bench-out/statistical-runtime-v7.json`, `bench-out/v6-crossval-and-invariants.json`, `bench-out/phd-ablation-v7.json`, `bench-out/rsi-v5/round10-metrics.json`.

| Pipeline | Measurement Scope | Prims | Disp | Bake Mean ± SD | Pooled P50 [95% MBB CI] | Pooled Mean | P95 / P99 | Win 5-Scene SSIM / PSNR |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | Desktop Host | `0` | `0` | `0.00 ± 0.00 ms` | `0.2 [0.2, 0.3] ms` | `0.25 ms` | `0.4 / 0.5 ms` | — |
| `v4-15bit-cascade` | Desktop Host | `89` | `30` | `40.32 ± 7.35 ms` | `10.7 [10.4, 10.9] ms` | `10.92 ms` | `14.31 / 16.21 ms` | `0.9774 / 37.66 dB` |
| `v5-bilinear-exact` | Desktop Host | `294` | `60` | `127.30 ± 23.53 ms` | `27.5 [24.2, 30.0] ms` | `28.65 ms` | `43.18 / 49.21 ms` | `—` *(runtime-only)* |
| `v6-tensor-bilinear` | Desktop Host | `150` | `27` | `110.54 ± 47.60 ms` | `11.85 [10.8, 12.9] ms` | `12.21 ms` | `17.11 / 19.50 ms` | `0.9957 / 43.26 dB` |
| **`v7-tensor-compact`** | **Desktop Host** | **`108`** | **`19`** | **`70.74 ± 24.45 ms`** | **`5.8 [5.6, 6.2] ms`** | **`6.17 ms`** | **`9.20 / 10.21 ms`** | **`0.9957 / 43.27 dB`** |
| `low-power` | *Desktop Proxy Only* | `27` | `3` | `35.62 ± 16.29 ms` | `0.7 [0.6, 0.8] ms` | `0.65 ms` | `1.2 / 1.4 ms` | `0.9709 / 36.80 dB` |
| `android-tbdr` | *Desktop Proxy Only* | `27` | `3` | `20.46 ± 8.17 ms` | `0.3 [0.2, 0.3] ms` | `0.26 ms` | `0.5 / 0.7 ms` | `0.9924 / 39.34 dB` (`S4`) |

## Cross-Engine & Boundary Disclosures

- **Independent WebGL2 GLSL ES 3.00 Cross-Validation (`S3` rimless unblurred lens)**: **`SSIM = 0.9989`**, **`PSNR = 43.44 dB`** (`core = 40.76 dB`, `bevel = 40.14 dB`, `rimBoundary = 35.79 dB`, `outside = 99.00 dB`).
- **5-Scene vs 6-Scene Self-Consistency Mean**: 5 Windows scenes = `0.9957 / 43.27 dB`; all 6 scenes including `S4 android_tbdr_pill` = `0.9952 / 42.61 dB`.
- **`S5 dark_typography_bar` (`0.9893 / 37.48 dB`)**: Static Chromium `.lgk-rim` overlay cannot read per-pixel live text luma beneath the bevel (WebGL2 GPU, Android AGSL, and Flutter Impeller shaders do not have this limitation).
- **Proxy Disclosure**: `low-power` and `android-tbdr` timings above are desktop proxy measurements only — physical Intel HD 520 and physical Mali/Adreno silicon require on-device profiling.

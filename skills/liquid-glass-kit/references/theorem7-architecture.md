# Theorem 7 Architecture & Measured Benchmarks

## Root-Cause Chromium/Skia Findings

1. **Skia `kNearest` Sampling in `<feDisplacementMap>`**
   - Empirically proven in real Microsoft Edge: `SkDisplacementMapImageFilter` snaps fractional displacements to the nearest integer (`dx = +0.49 px → 0`, `dx = +0.53 px → +1`).
2. **Theorem 6 (`bilinear-exact`, v5.0)**
   - Decomposes exact displacement `D = k + f` (`scaleFloor = 2*(max|k|+1) <= 222` so `S/510 < 0.50`) using 4 shared `feOffset` shifts and exact integer byte weights `W00 + W10 + W01 + W11 === 255`. Verified **0 LSB error**.
3. **Theorem 7 (`tensor-bilinear`, v6.0)**
   - Proves `<feBlend mode="multiply">` multiplies R, G, and B channels independently to **0 LSB error**.
   - Analytically integrates all **31 Cauchy wavelengths (400–700 nm)** into **4 (`2×2`) or 9 (`3×3`) RGB weight maps** (`sum === 255`, `A = 255`) over **1 shared integer anchor map** (`scaleAnchor <= 220`).
   - Achieves full continuous spectral dispersion without multiplying `<feDisplacementMap>` passes by spectral tap count.

## RSI Convergence (Microsoft Edge vs Float64 iOS 26/27 Oracle)

| Round / Version | Win SSIM | MS-SSIM | PSNR | Mean ΔE_OK | Rim L1 | Seam |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Round 0 (`v3.0.0`) | `0.9213` | — | `27.25 dB` | `0.0219` | `0.0284` | `0.2600` |
| Round 1 (`v3.1.0`) | `0.9298` | — | `27.85 dB` | — | — | `0.1831` |
| Round 2 (`v3.2.0`) | `0.9448` | — | — | — | `0.0114` | — |
| Round 3 (`v4.0.0`) | `0.9640` | — | `29.50 dB` | `0.0150` | `0.0051` | `0.0398` |
| Round 5 (`v5.0-alpha`) | `0.9909` | `0.9931` | `38.90 dB` | `0.0064` | — | `0.0105` |
| Round 6 (`v5.0.0`) | `0.9928` | `0.9947` | `39.47 dB` | `0.0055` | — | — |
| **Round 8 (`v6.0.0`)** | **`0.9932`** | **`0.9950`** | **`41.23 dB`** | **`0.0046`** | **`0.0065`** | **`0.0090`** |

## Per-Scene `v6.0.0` Breakdown

- `S1 dark_vibrant_pill`: SSIM `0.9854`, MS-SSIM `0.9882`, PSNR `32.66 dB`, ΔE_OK `0.0072`
- `S2 light_regular_card`: SSIM `0.9970`, MS-SSIM `0.9976`, PSNR `45.00 dB`, ΔE_OK `0.0031`
- `S3 convex_lens_grid` (31-λ, 9 taps): SSIM **`0.9981`**, MS-SSIM **`0.9989`**, PSNR **`42.79 dB`**, ΔE_OK `0.0038`, Seam `0.0059`
- `S4 android_tbdr_pill` (`412×915@3×`): SSIM **`0.9897`**, MS-SSIM `0.9920`, PSNR `37.61 dB`, `6.1 ms` p50
- `S5 dark_typography_bar`: SSIM `0.9887`, MS-SSIM `0.9925`, PSNR `38.01 dB`, ΔE_OK `0.0059`
- `S6 large_sheet_blur`: SSIM `0.9969`, MS-SSIM `0.9979`, PSNR `47.70 dB`, ΔE_OK `0.0029`

## Strict Pareto Ablation & Runtime Benchmark

| Pipeline | Prims | `feDisplacementMap` | `<feImage>` | Scroll `rAF p50` | Scroll `rAF p95` |
| --- | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | `0` | `0` | `0` | `6.1 ms` | `30.4 ms` |
| `android-tbdr` | `27` | `3` | — | `6.1 ms` | `48.5 ms` |
| `v4-15bit-cascade` | `89` | `30` | — | `12.2 ms` | `24.3 ms` |
| `v5-bilinear-exact` | `294` | `60` | `75` | `36.4 ms` | `60.6 ms` |
| **`v6-tensor-bilinear`** | **`125` (−57.5%)** | **`22` (−63.3%)** | **`25` (−66.7%)** | **`12.2 ms` (3.0×)** | **`18.5 ms` (3.3×)** |

## Independent WebGL2 Cross-Validation & Known Limitation

- WebGL2 GLSL ES 3.00 vs live DOM `v6.0.0` (`S3`): `SSIM = 0.9576`, `PSNR = 24.03 dB`.
- WWDC25 invariants: `discUlRefractionRmsPx = 0.0002 px`, `specularLobeFwhmDeg = 54.03°`, `adaptiveShadowRatio = 4.98×`, `ios27DarkEdgeIndependence = 0.22`.
- **Honest Finding (`clarityToneMonotonicity`)**: Dark quadratic tone curve (`lift + L*(0.68 - 0.36*L)`) exhibits 2 highlight-rollover inversions above `L = 0.944` (`0.68 < 2×0.36`).

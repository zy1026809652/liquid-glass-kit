# Theorems 7–12 Architecture & Measured Benchmarks (v7.0.0)

## Theorem Summary

- **Theorem 6 (v5.0)**: Exact 0-LSB bilinear reconstruction over Skia `kNearest` (`scaleFloor <= 220`, unit byte partition `sum === 255`).
- **Theorem 7 (v6.0)**: Proved Skia `<feBlend mode="multiply">` is 0-LSB exact per channel; folds 31 Cauchy wavelengths (400–700 nm) into 4 (`2×2`) or 9 (`3×3`) RGB weight maps over 1 shared anchor map.
- **Theorem 8 (v7.0)**: $C^2$-matched rational-tail strictly monotonic tone operator (`L0 = 0.85, kappa = curve / m0`), achieving **`0 / 40,008` inversions**, `C1 jump 7.2e-6`, `C2 jump 1.14e-4`, analytical inverse error `4.663e-15`.
- **Theorem 9 (v7.0)**: Frequency-domain Fourier blur cutoff (`effBlur >= 3.8 px` attenuates `kNearest` Nyquist noise by >38 dB → 1-pass 1:1 IGN with `mapBlur = 0, tirCaustic = 0`) + active-tap sparse stencil pruning. **0.0000 SSIM loss**, **2.9× faster scroll `rAF p50` (`6.2 ms`)**.
- **Theorem 10 (v7.0)**: Analytical $C^2$ cubic-polynomial smooth-min SDF liquid fusion (`maxUnitNormalErrVsFD = 7.15e-11`), implemented in `dist/liquid-glass-gpu.mjs`.
- **Theorem 11 (v7.0)**: WCAG 2.2 minimum scrim solver (`0 / 1,010` failures, `minCR = 4.50:1`), 6 Monet perceptual palettes, and zero-jump interruptible critically-damped spring (`0%` overshoot, `0` reversal jump).
- **Theorem 12 (v7.0)**: 4-tier hardware/browser auto-dispatcher (`windows-ultra`, `windows-balanced`, `windows-low-power`, `android-tbdr`).

## Real Measured Benchmarks (Microsoft Edge, `bench-out/phd-ablation-v7.json` & `round10-metrics.json`)

| Pipeline | Win SSIM | MS-SSIM | PSNR | S3 Lens | Prims | Disp | `rAF p50` | `rAF p95` |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `css-blur-only` | — | — | — | — | `0` | `0` | `6.1 ms` | `6.3 ms` |
| `v4-15bit-cascade` | `0.9774` | `0.9853` | `37.66 dB` | `0.9085` | `89` | `30` | `12.1 ms` | `18.4 ms` |
| `v5-bilinear-exact` | `0.9928` | `0.9947` | `39.47 dB` | `0.9963` | `294` | `60` | `30.4 ms` | `54.6 ms` |
| `v6-tensor-bilinear` | `0.9957` | `0.9971` | `43.26 dB` | `0.9981` | `150` | `27` | `18.1 ms` | `24.3 ms` |
| **`v7-tensor-compact`** | **`0.9957`** | **`0.9971`** | **`43.26 dB`** | **`0.9981`** | **`108`** | **`19`** | **`6.2 ms`** | **`12.3 ms`** |
| `v7-low-power` | `0.9709` | `0.9820` | `36.80 dB` | `0.8804` | `27` | `3` | `6.1 ms` | `24.1 ms` |
| `android-tbdr` | `0.9924` | `0.9949` | `39.34 dB` | — | `27` | `3` | `6.1 ms` | `6.3 ms` |

## Honest Hardware Boundary Notes

- `S5 dark_typography_bar` (`0.9893`): remaining `0.0043` SSIM delta is caused by Apple Metal per-pixel backdrop-modulated rim vs Chromium static `.lgk-rim` PNG overlay (`ΔL ≈ 20 LSB` over bright white text crossing dark bevel); WebGL2 GPU, Android AGSL, and Flutter Impeller shaders do not have this limitation.
- Independent WebGL2 GPU cross-validation (`S3`): `SSIM = 0.9576`, `PSNR = 24.03 dB`; all 5/5 WWDC25 invariants PASS.

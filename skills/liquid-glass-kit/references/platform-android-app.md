# Android Native App Route (`android-app`)

- **Jetpack Compose**: Use `dist/android/LiquidGlassV8.agsl` + `dist/android/LiquidGlassV8.kt` (`Modifier.liquidGlassV8`).
  - API 33+: full static-unrolled 13-tap AGSL with `highp` & IGN dither.
  - API 31–32: `RenderEffect.createBlurEffect`.
  - API 24–30: WCAG 2.2 scrim fallback.
  - **Critical**: Set `useFastListFallback = true` inside `LazyColumn`, and `overSurfaceView = true` over camera `SurfaceView`.
- **Flutter / Impeller**: Use `dist/flutter/liquid_glass_v8.frag` + `liquid_glass_v8.dart` (`fakeGlass: true` for lists).
- **OLED Dark Baseline**: Keep dark surface `OKLCH L >= 0.14` from `aesthetic-tokens-v8.json`.

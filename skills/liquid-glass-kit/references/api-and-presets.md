# API, Attributes & Presets (`liquid-glass-kit` v6.0.0)

## Runtime API (`LiquidGlassKit` / ESM named exports)

| Function | Description |
| --- | --- |
| `mount(el, opts?)` | Mount Liquid Glass on a DOM element using a preset name or options object. |
| `update(el, patch)` | Merge new options into an already mounted element and re-render. |
| `unmount(el)` | Remove observers, filter refs, specular rim, and inline styles. |
| `scan(scope?)` | Auto-mount all `[data-liquid-glass]` and `[data-lg]` elements in scope. |
| `refreshAll(force?)` | Re-render all mounted surfaces (optionally clearing cached signatures). |
| `setEnabled(flag)` | Globally enable or disable optical glass. |
| `setQuality(q)` | `'off' \| 'standard' \| 'high'`. |
| `setTheme(t)` | `'auto' \| 'dark' \| 'light'`. |
| `setClarity(v)` | Continuous clarity slider in `[0, 1]` (default `0.42`). |
| `setPlatformProfile(p)` | `'auto' \| 'windows-ultra' \| 'windows-balanced' \| 'android-tbdr'`. |
| `setSpectralMode(m)` | `'cie3' \| '5band' \| 'naive3' \| 'off'`. |
| `setPrecision(p)` | `'tensor-bilinear' \| 'bilinear-exact' \| '15bit-cascade' \| '8bit-ign' \| '8bit-naive'`. |
| `setTirCaustic(v)` | Live-color TIR rim caustic strength (`0..0.85` or `null` for preset default). |
| `setWideGamutSafe(flag)` | Toggle wide-gamut clamp safety. |
| `setLightAngle(rad)` | Key-light diagonal angle in radians. |
| `setExcludeSelector(sel)` | Override CSS selector for zero-blur exclusion zones. |
| `enableScrollAdapt(flag)` | Toggle `.lgk-scrolled` class on `<html>` for scroll-edge transitions. |
| `mountScrollEdge(opts?)` | Mount progressive-blur scroll edge curtains (`{ top, bottom }`). |
| `runOpticalMetrology()` | Inspect live optical filter diagnostics. |
| `getStats()` | Return `{ version, supported, enabled, quality, clarity, platform, spectralMode, precision, tirCaustic, wideGamutSafe, squircleOK, mountedCount, cachedFilters, cachedRims }`. |
| `destroyAll()` | Unmount everything and remove `#lgk-svg-defs`. |

## Default Exclusion Selector

```text
.CodeMirror, .cm-editor, .monaco-editor, .ace_editor, [data-lg-ignore], [data-liquid-glass-ignore]
```

## Converged v6.0.0 Presets (`dist/presets-v6.json`)

| Preset | Profile | IOR | Bezel | Thickness | Strength | Dispersion | Blur | Saturate | Tone | Precision |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| `pill` | `ios26` | `1.54` | `15` | `1.15` | `1.00` | `0.044` | `1.80` | `1.48` | `0.36` | `tensor-bilinear` |
| `clear` | `ios26` | `1.56` | `17` | `1.22` | `1.05` | `0.048` | `0.60` | `1.52` | `0.18` | `tensor-bilinear` |
| `prism` | `prism` | `1.58` | `12` | `1.20` | `1.05` | `0.072` | `0.40` | `1.56` | `0.14` | `tensor-bilinear` |
| `regular` | `ios26` | `1.50` | `16` | `1.05` | `0.92` | `0.032` | `8.50` | `1.32` | `0.85` | `tensor-bilinear` |
| `dock` | `ios26` | `1.53` | `20` | `1.18` | `1.00` | `0.038` | `6.00` | `1.38` | `0.68` | `8bit-ign` |
| `bar` | `ios26` | `1.48` | `14` | `0.95` | `0.85` | `0.026` | `8.00` | `1.28` | `0.78` | `tensor-bilinear` |
| `lens` | `convex` | `1.56` | `24` | `1.18` | `0.88` | `0.036` | `0.25` | `1.46` | `0.08` | `tensor-bilinear` |
| `card` | `ios26` | `1.49` | `16` | `1.00` | `0.88` | `0.028` | `9.50` | `1.28` | `0.82` | `tensor-bilinear` |

## Optical LAW Constants

- `appleSmoothing`: `0.528665`
- `rimLobeExponent`: `6`
- `rimOpposingArc`: `0.45`
- `rimDarkEdge`: `0.22` (iOS 27 dark edge independence)
- `rimContour`: `0.30`
- `rimWhiteShare`: `0.75`
- `rimStrengthDark`: `0.37`
- `rimStrengthLight`: `0.95`
- `shoulderShade`: `0.019`
- `darkTone`: `{ gamma: 0.80, lift: 0.117647, gain: 0.68, curve: 0.36 }`
- `lightTone`: `{ gamma: 1.40, lift: 0.501961, gain: 0.55, curve: 0.06 }`

## Native Mobile Integration

- **Android 13+ (`dist/android/LiquidGlassV4.{agsl,kt}`)**: Uses `RuntimeShader` + `RenderEffect.createRuntimeShaderEffect`, falling back cleanly to hardware blur on Android 12.
- **Flutter 3.24+ Impeller (`dist/flutter/liquid_glass_v6.{frag,dart}`)**: Uses live `ui.ImageFilter.shader` when `ui.ImageFilter.isShaderFilterSupported` is `true`, falling back to `ui.ImageFilter.blur` on Skia/Web. Includes `IMPELLER_TARGET_OPENGLES` Y-flip guard.

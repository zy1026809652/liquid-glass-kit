# API, 21 Presets & 6 Palettes (`liquid-glass-kit` v7.1.0)

## v7.1.0 Runtime API (`LiquidGlassKit` & ESM Named Exports)

| Function | Description |
| --- | --- |
| `mount(el, opts?)` / `update(el, patch)` / `unmount(el)` | Lifecycle mounting on DOM elements. |
| `scan(scope?)` / `refreshAll(force?)` / `destroyAll()` | Batch scan and global refresh/teardown. |
| `setEnabled(flag)` / `setQuality(q)` / `setTheme(t)` / `setClarity(v)` | Global optics controls. |
| `setPlatformProfile(p)` | `'auto' \| 'windows-ultra' \| 'windows-balanced' \| 'windows-low-power' \| 'android-tbdr'`. |
| `setPrecision(p)` | `'tensor-compact' \| 'tensor-bilinear' \| 'bilinear-exact' \| '15bit-cascade' \| '8bit-ign' \| '8bit-naive'`. |
| `setSpectralMode(m)` / `setTirCaustic(v)` / `setLightAngle(rad)` | Dispersion, TIR, and key-light controls. |
| `setExcludeSelector(sel)` | Customize zero-blur code editor exclusion zones. |
| `setMonetPalette(name)` / `setMonetSeed(hex)` / `deriveMonetFromSeed(hex)` | 6 static sRGB Monet-inspired palettes (`glacial`, `twilight`, `botanical`, `amber`, `sakura`, `obsidian`) or any seed hex. |
| `quantizeLargestRemainder(weights, total?)` | True Largest-Remainder (Hamilton) byte partition (`sum === 255`, per-tap error `< 1/255`). |
| `sminCubic(a, b, k)` / `sminCubicGrad(a, b, k)` | Quilez $C^2$ cubic smooth-min SDF & two-branch normalized analytical unit normal. |
| `srgbLuminance(rgb)` / `wcagContrastRatio(a, b)` / `ensureWCAGContrast(bgRgb, opts?)` | WCAG 2.2 contrast gatekeeper & minimum scrim solver (`CR >= 4.5:1`). |
| `createSpring({ dampingRatio, response, value, target, velocity, maxDt? })` | Exact closed-form analytical WWDC18 damped harmonic oscillator across all 3 regimes. |
| `mountContainer(el, { spacing })` | Apple `GlassEffectContainer` helper. |
| `evalMonotonicTone(x, theme, weight)` / `buildToneTable(theme, weight)` | $C^2$-matched rational-tail strictly monotonic tone operator. |
| `getStats()` | Returns version (`'7.1.0'`), browserEngine, platform, precision, mountedCount, caches. |

## 21 Built-In Presets (`dist/presets-v7.json`)

| Group | Presets |
| --- | --- |
| Core (8) | `pill`, `clear`, `prism`, `regular`, `dock`, `bar`, `lens`, `card` |
| iOS 26/27 Scenes (6) | `navbar`, `tabdock`, `tile`, `music`, `notification`, `sheet` |
| Apple HIG Controls (7) | `toggle`, `slider`, `segmented`, `search`, `popover`, `fab`, `loupe` |

## Subpath Imports (`package.json` `exports`)

- `liquid-glass-kit` — Core CJS/ESM engine
- `liquid-glass-kit/css` — Companion stylesheet (21 preset classes + 6 palette CSS variables + a11y fallbacks)
- `liquid-glass-kit/gpu` — Zero-dependency WebGL2 $C^2$ Metaball Liquid Fusion renderer
- `liquid-glass-kit/react` — React 18/19 & Next.js `'use client'` adapter
- `liquid-glass-kit/vue` — Vue 3 plugin, directive & `<LiquidGlass>` component
- `liquid-glass-kit/svelte` — Svelte 4/5 action
- `liquid-glass-kit/web-component` — Native `<liquid-glass>` Custom Element
- `liquid-glass-kit/tailwind` — Tailwind CSS plugin
- `liquid-glass-kit/presets` — Canonical `presets-v7.json`

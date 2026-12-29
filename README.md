# liquid-glass-kit v8.0.0 旗舰版

单内核、零外部运行时依赖的液态玻璃光学系统，集成 **36 款三阶预设**、**30 套大师调色板（60 组 WCAG 2.2 AA）**、**32 款零依赖组件**、**656 项程序化资产**、**24 张 2K 策展视觉母版清单**、**确定性 `cinema` 影视引擎**与**四端严格隔离路由**。

## 四端入口与产物
- **Windows 纯本地（离线）**：`dist/liquid-glass-kit-local.bundle.{js,css}` + `dist/windows/LiquidGlassV8.hlsl` + `assets/plates-2k/`
- **Windows + Chrome / Edge**：`dist/liquid-glass-kit.js` + `components` + `desktop` + `motion` + `assets` + `suites.css` + `fx.css`
- **安卓 App（Kotlin / Flutter）**：`dist/android/LiquidGlassV8.{agsl,kt}` + `dist/flutter/liquid_glass_v8.{frag,dart}` + `dist/tokens/aesthetic-tokens-v8.json`
- **安卓 + Chrome**：`dist/liquid-glass-kit.js` + `dist/liquid-glass-components.js`（自动 `maxRefracting: 4`、`100svh`、OLED `L >= 0.14`）
- **影视动效正交层**：`dist/liquid-glass-cinema.js`（`virtualClock.seek(t)`、180° 快门、BPM 提前量）

## 门禁与发布
```bash
node scripts/rsi-v8-gate.mjs
node scripts/verify-skill-refs.mjs
bash scripts/push-github-v8.sh
```
详细纯中文使用说明见 [docs/说明书-v8.0.0.md](./docs/说明书-v8.0.0.md)。

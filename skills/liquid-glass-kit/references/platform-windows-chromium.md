# Windows + Chrome / Edge Route (`windows-chromium`)

- Load modular packages: `liquid-glass-kit`, `components`, `desktop`, `motion`, `assets`, `suites.css`.
- **Budget**: `maxRefracting: 12` with P0 (`command`, `modal`, `loupe`, `prism`) never downgraded; P2 spills to `mica`.
- **DPI & Scrollbars**: `--lgk-dpr` aligns 1px hairlines at 125%/150%/200%; `GlassOverlayCore` measures `innerWidth - clientWidth` (17px Chrome, 0px Edge).
- **Edge Efficiency Mode**: `createSpring` clamps `maxDt <= 0.033s`.
- **Backdrop Trap**: Use `LiquidGlassKit.inspectBackdropAncestors(el)` if blur fails due to ancestor `opacity < 1` or `transform`.

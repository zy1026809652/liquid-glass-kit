# Android + Chrome Mobile Web Route (`android-chrome`)

- Runtime auto-detects `android-chrome`: caps `maxRefracting: 4`, disables mouse hover specular & magnetic cursor.
- **Address Bar Jitter Guard**: Use `100svh` for full-height shells; `createObserverPool()` quantizes `ResizeObserver` to 16px height buckets + 80ms debounce.
- **Touch Ergonomics**: `>= 48px` targets, `touch-action: none` + `overscroll-behavior: contain` on sheets/sliders to block pull-to-refresh.
- **Soft Keyboard**: Anchor floating search/chat overlays with `window.visualViewport`.

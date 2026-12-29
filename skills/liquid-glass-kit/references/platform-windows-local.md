# Windows Local Route (`windows-local`)

- **Offline Web (`file://` / Electron / Tauri / WebView2)**: Load `dist/liquid-glass-kit-local.bundle.css` and `dist/liquid-glass-kit-local.bundle.js` via plain `<script>` (NO `type="module"`, NO CDN).
- **2K Plates**: Load from relative `assets/plates-2k/*.jpg` via `<img>`/CSS only (never call `getImageData` on `file://`).
- **Paper-Mica & High Contrast**: Automatically handled by `@media (forced-colors: active)` and `(prefers-reduced-transparency: reduce)`.
- **Native GPU (WinUI 3 / WPF / C++ / Qt)**: Compile `dist/windows/LiquidGlassV8.hlsl` and feed constants from `dist/tokens/aesthetic-tokens-v8.json`.

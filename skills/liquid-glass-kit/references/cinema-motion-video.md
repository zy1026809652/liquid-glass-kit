# Deterministic 2K Cinema Video Mode (`cinema`)

- Load `dist/liquid-glass-cinema.js` alongside core & assets.
- **Frame Determinism**: `createDeterministicTimeline(tracks).seek(frame / fps)` injects `LiquidGlassKit.kernel.virtualClock` with `< 1e-12` repeatability.
- **180° Shutter**: Use `seekShutter180(frameIndex, 60)` for 3-tap motion-blur subframes.
- **Beat Sync**: `createBeatDriver(bpm, offsetSec, 1.5, 60)` applies 1.5-frame visual anticipation so cuts never feel sticky.
- **Stages**: `createCinemaStage({ aspect: '16:9' | '9:16' | '1:1' | '2.39:1', transparentBackdrop: true })`.

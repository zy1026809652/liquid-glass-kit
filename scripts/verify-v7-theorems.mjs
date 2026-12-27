import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import LiquidGlassKit from '../dist/liquid-glass-kit.esm.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_JSON = path.join(ROOT, 'bench-out', 'v7-theorem-proofs.json');

// 1. Theorem 8: C^2-Matched Rational-Tail Strictly Monotonic Tone Operator
function verifyTheorem8() {
  let inversions = 0;
  let minStep = Infinity;
  const N = 5000;
  for (const theme of ['dark', 'light']) {
    for (const w of [0.25, 0.5, 0.75, 1.0]) {
      let prev = -1;
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const y = LiquidGlassKit.evalMonotonicTone(x, theme, w);
        if (i > 0) {
          const dy = y - prev;
          if (dy <= 0) inversions++;
          if (dy < minStep) minStep = dy;
        }
        prev = y;
      }
    }
  }
  // Check C^0, C^1, C^2 continuity at join L0 = 0.85 (x0 = 0.85^(1/0.8) = 0.816176...)
  const eps = 1e-5;
  const evalL = (L) => {
    const x = Math.pow(L, 1 / 0.80);
    return LiquidGlassKit.evalMonotonicTone(x, 'dark', 1.0);
  };
  const L0 = 0.85;
  const yL = evalL(L0 - eps), y0 = evalL(L0), yR = evalL(L0 + eps);
  const d1Left = (y0 - yL) / eps;
  const d1Right = (yR - y0) / eps;
  const d2Left = (evalL(L0) - 2 * evalL(L0 - eps) + evalL(L0 - 2 * eps)) / (eps * eps);
  const d2Right = (evalL(L0 + 2 * eps) - 2 * evalL(L0 + eps) + evalL(L0)) / (eps * eps);

  // Analytical inverse round-trip error on dark w=1.0
  const lift = 30 / 255, gain = 0.68, curve = 0.36;
  const y0Join = lift + L0 * (gain - curve * L0);
  const m0 = gain - 2 * curve * L0;
  const kappa = curve / m0;
  let maxInvErr = 0;
  for (let i = 1; i <= 1000; i++) {
    const x = i / 1000;
    const y = LiquidGlassKit.evalMonotonicTone(x, 'dark', 1.0);
    let Lrec;
    if (y <= y0Join) {
      const a = curve, b = -gain, c = y - lift;
      Lrec = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
    } else {
      const dy = y - y0Join;
      Lrec = L0 + dy / (m0 - kappa * dy);
    }
    const xRec = Math.pow(Math.max(0, Lrec), 1 / 0.80);
    maxInvErr = Math.max(maxInvErr, Math.abs(x - xRec));
  }

  return {
    samplesTested: (N + 1) * 8,
    inversions,
    minStep: +minStep.toExponential(4),
    c1SlopeJumpAtL0: +Math.abs(d1Right - d1Left).toExponential(3),
    c2CurvatureJumpAtL0: +Math.abs(d2Right - d2Left).toExponential(3),
    maxAnalyticalInverseErr: +maxInvErr.toExponential(3),
    pass: inversions === 0 && Math.abs(d1Right - d1Left) < 1e-4 && Math.abs(d2Right - d2Left) < 1e-2 && maxInvErr < 1e-10
  };
}

// 2. Theorem 10: Analytical C^2 Cubic-Polynomial Smooth-Min SDF Gradient Accuracy
function verifyTheorem10() {
  const k = 28.0;
  const eps = 1e-4;
  const sdCircle = (px, py, cx, cy, r) => {
    const dx = px - cx, dy = py - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { d: len - r, nx: dx / len, ny: dy / len };
  };
  let maxGradErr = 0;
  let checked = 0;
  for (let iy = -40; iy <= 40; iy += 4) {
    for (let ix = -60; ix <= 60; ix += 4) {
      const a = sdCircle(ix, iy, -22, 0, 24);
      const b = sdCircle(ix, iy, 22, 0, 24);
      if (Math.abs(a.d) < 0.2 || Math.abs(b.d) < 0.2) continue;
      const g = LiquidGlassKit.sminCubicGrad(a, b, k);
      const gx = (LiquidGlassKit.sminCubic(sdCircle(ix + eps, iy, -22, 0, 24).d, sdCircle(ix + eps, iy, 22, 0, 24).d, k)
                - LiquidGlassKit.sminCubic(sdCircle(ix - eps, iy, -22, 0, 24).d, sdCircle(ix - eps, iy, 22, 0, 24).d, k)) / (2 * eps);
      const gy = (LiquidGlassKit.sminCubic(sdCircle(ix, iy + eps, -22, 0, 24).d, sdCircle(ix, iy + eps, 22, 0, 24).d, k)
                - LiquidGlassKit.sminCubic(sdCircle(ix, iy - eps, -22, 0, 24).d, sdCircle(ix, iy - eps, 22, 0, 24).d, k)) / (2 * eps);
      const glen = Math.hypot(gx, gy);
      if (glen < 0.2) continue; // saddle point where unit normal is undefined
      const err = Math.hypot(g.nx - gx / glen, g.ny - gy / glen);
      if (err > maxGradErr) maxGradErr = err;
      checked++;
    }
  }
  return {
    gridPointsChecked: checked,
    maxUnitNormalErrVsFD: +maxGradErr.toExponential(3),
    pass: maxGradErr < 1e-4 && checked > 500
  };
}

// 3. Theorem 11A: WCAG 2.2 Contrast Gatekeeper (1000 adversarial + grid colors)
function verifyTheorem11WCAG() {
  const samples = [
    [0, 0, 0], [255, 255, 255], [118, 118, 118], [128, 128, 128],
    [255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [0, 255, 255], [255, 0, 255]
  ];
  for (let r = 0; r <= 255; r += 28)
    for (let g = 0; g <= 255; g += 28)
      for (let b = 0; b <= 255; b += 28) samples.push([r, g, b]);

  let minCR = Infinity, failures = 0, maxScrim = 0;
  for (const rgb of samples) {
    const res = LiquidGlassKit.ensureWCAGContrast(rgb, { target: 4.5 });
    if (!res.pass || res.contrastRatio < 4.5) failures++;
    if (res.contrastRatio < minCR) minCR = res.contrastRatio;
    if (res.minScrimAlpha > maxScrim) maxScrim = res.minScrimAlpha;
  }
  return {
    colorsTested: samples.length,
    failures,
    minContrastRatio: +minCR.toFixed(2),
    maxScrimAlphaNeeded: +maxScrim.toFixed(3),
    pass: failures === 0 && minCR >= 4.5
  };
}

// 4. Theorem 11B: Interruptible Apple Spring Solver (0 overshoot at zeta=1, 0 jump on reversal)
function verifyTheorem11Spring() {
  // Critically damped (zeta = 1.0)
  const spCrit = LiquidGlassKit.createSpring({ dampingRatio: 1.0, response: 0.4, value: 0, target: 100 });
  let maxVal = 0;
  for (let i = 0; i < 120; i++) {
    const st = spCrit.step(1 / 60);
    if (st.value > maxVal) maxVal = st.value;
  }
  const overshootPct = Math.max(0, maxVal - 100);

  // Mid-flight interrupt & reversal at frame 7 (~117ms)
  const spInt = LiquidGlassKit.createSpring({ dampingRatio: 0.85, response: 0.35, value: 0, target: 100 });
  let beforeVal = 0, beforeVel = 0;
  for (let i = 0; i < 7; i++) {
    const st = spInt.step(1 / 60);
    beforeVal = st.value; beforeVel = st.velocity;
  }
  spInt.setTarget(0); // interrupt mid-flight without resetting value or velocity
  const immediatelyAfter = spInt.getState();
  const posJump = Math.abs(immediatelyAfter.value - beforeVal);
  const velJump = Math.abs(immediatelyAfter.velocity - beforeVel);
  for (let i = 0; i < 180; i++) spInt.step(1 / 60);
  const finalErr = Math.abs(spInt.getState().value - 0);

  return {
    criticallyDampedOvershootPct: +overshootPct.toFixed(4),
    interruptPositionJump: posJump,
    interruptVelocityJump: velJump,
    finalSettleError: +finalErr.toExponential(3),
    pass: overshootPct < 0.05 && posJump === 0 && velJump === 0 && finalErr < 1e-3
  };
}

const report = {
  version: LiquidGlassKit.version,
  timestamp: new Date().toISOString(),
  theorem8_monotonicTone: verifyTheorem8(),
  theorem10_cubicSminGrad: verifyTheorem10(),
  theorem11a_wcagGatekeeper: verifyTheorem11WCAG(),
  theorem11b_interruptibleSpring: verifyTheorem11Spring()
};

fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

const allPass = Object.values(report).every((v) => typeof v !== 'object' || v === null || v.pass !== false);
assert.ok(allPass, 'One or more v7 theorem proofs failed');

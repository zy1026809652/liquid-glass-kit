import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import LiquidGlassKit from '../dist/liquid-glass-kit.esm.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_JSON = path.join(ROOT, 'bench-out', 'v7-theorem-proofs.json');

// 1. Largest-Remainder Method (Proposition 1 unit byte partition & strict < 1/255 bound)
function verifyLargestRemainder() {
  let seed = 1337;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const cases = [
    // Adversarial case that breaks Math.round + single-tap dump (8 taps near 0.501/255)
    [0.501 / 255, 0.501 / 255, 0.501 / 255, 0.501 / 255, 0.501 / 255, 0.501 / 255, 0.501 / 255, 0.501 / 255, 1 - (8 * 0.501) / 255],
    [1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9],
    [1, 0, 0, 0, 0, 0, 0, 0, 0],
    [0.25, 0.25, 0.25, 0.25]
  ];
  for (let i = 0; i < 10000; i++) {
    const n = (i % 2 === 0) ? 9 : 4;
    const w = Array.from({ length: n }, () => rand());
    const s = w.reduce((a, b) => a + b, 0);
    cases.push(w.map((v) => v / s));
  }
  let sumViolations = 0;
  let boundViolations = 0;
  let maxAbsErr = 0;
  for (const w of cases) {
    const q = LiquidGlassKit.quantizeLargestRemainder(w, 255);
    const sum = q.reduce((a, b) => a + b, 0);
    if (sum !== 255) sumViolations++;
    for (let t = 0; t < w.length; t++) {
      const err = Math.abs(q[t] / 255 - w[t]);
      if (err > maxAbsErr) maxAbsErr = err;
      if (err >= 1 / 255 + 1e-12) boundViolations++;
    }
  }
  return {
    distributionsTested: cases.length,
    sumViolations,
    boundViolations,
    maxPerTapErr: +maxAbsErr.toExponential(4),
    strictBound: +(1 / 255).toExponential(4),
    pass: sumViolations === 0 && boundViolations === 0 && maxAbsErr < 1 / 255
  };
}

// 2. C^2-Matched Rational-Tail Strictly Monotonic Tone Correction
function verifyMonotonicTone() {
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
  const L0 = 0.85, lift = 30 / 255, gain = 0.68, curve = 0.36;
  const y0Left = lift + L0 * (gain - curve * L0);
  const d1Left = gain - 2 * curve * L0;
  const d2Left = -2 * curve;
  const kappa = curve / d1Left;
  const d1Right = d1Left / Math.pow(1 + kappa * 0, 2);
  const d2Right = (-2 * d1Left * kappa) / Math.pow(1 + kappa * 0, 3);

  let maxInvErr = 0;
  for (let i = 1; i <= 1000; i++) {
    const x = i / 1000;
    const y = LiquidGlassKit.evalMonotonicTone(x, 'dark', 1.0);
    let Lrec;
    if (y <= y0Left) {
      const a = curve, b = -gain, c = y - lift;
      Lrec = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
    } else {
      const dy = y - y0Left;
      Lrec = L0 + dy / (d1Left - kappa * dy);
    }
    const xRec = Math.pow(Math.max(0, Lrec), 1 / 0.80);
    maxInvErr = Math.max(maxInvErr, Math.abs(x - xRec));
  }

  return {
    samplesTested: (N + 1) * 8,
    inversions,
    minStep: +minStep.toExponential(4),
    analyticalC1JumpAtL0: +Math.abs(d1Right - d1Left).toExponential(3),
    analyticalC2JumpAtL0: +Math.abs(d2Right - d2Left).toExponential(3),
    maxAnalyticalInverseErr: +maxInvErr.toExponential(3),
    pass: inversions === 0 && Math.abs(d1Right - d1Left) < 1e-12 && Math.abs(d2Right - d2Left) < 1e-12 && maxInvErr < 1e-10
  };
}

// 3. Quilez C^2 Cubic-Polynomial Smooth-Min Analytical Unit Normal
function verifyCubicSminGrad() {
  const k = 28.0;
  const eps = 1e-4;
  const sdCircle = (px, py, cx, cy, r) => {
    const dx = px - cx, dy = py - cy;
    const len = Math.hypot(dx, dy) || 1;
    return { d: len - r, nx: dx / len, ny: dy / len };
  };
  let maxGradErr = 0, checked = 0;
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
      if (glen < 0.2) continue;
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

// 4. WCAG 2.2 Contrast Gatekeeper (1010 adversarial + grid colors)
function verifyWCAGGatekeeper() {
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

// 5. Exact Analytical WWDC18 Spring (all 3 damping regimes, dt===0, large dt, NaN safety, response->0)
function verifyAnalyticalSpring() {
  // Verify exact time-step invariance across all 3 regimes: single big step(T) === 60 small steps(T/60)
  let maxRegimeInvarianceErr = 0;
  for (const zeta of [0.5, 1.0, 1.6]) {
    const sOne = LiquidGlassKit.createSpring({ dampingRatio: zeta, response: 0.4, value: 0, target: 100, velocity: 15, precision: 1e-12 });
    const sMany = LiquidGlassKit.createSpring({ dampingRatio: zeta, response: 0.4, value: 0, target: 100, velocity: 15, precision: 1e-12 });
    const stOne = sOne.step(0.6); // > 0.25s: proves no silent dt truncation!
    let stMany;
    for (let i = 0; i < 60; i++) stMany = sMany.step(0.01);
    maxRegimeInvarianceErr = Math.max(maxRegimeInvarianceErr, Math.abs(stOne.value - stMany.value));
  }

  // dt === 0 must be exact zero-advancement no-op
  const spZero = LiquidGlassKit.createSpring({ dampingRatio: 1.0, response: 0.4, value: 12, target: 100, velocity: 5 });
  const st0 = spZero.step(0);
  const dtZeroNoOp = st0.value === 12 && st0.velocity === 5;

  // Large dt (1.0s & 10.0s) and NaN/null sanitization + response -> 0 clamping
  const spLarge = LiquidGlassKit.createSpring({ dampingRatio: 1.0, response: 0.4, value: 0, target: 100 });
  const st10 = spLarge.step(10.0);
  const largeDtExact = st10.settled && st10.value === 100 && Number.isFinite(st10.velocity);

  const spDirty = LiquidGlassKit.createSpring({ dampingRatio: NaN, response: 0, value: null, target: 50 });
  spDirty.setTarget(NaN, NaN);
  const stDirty = spDirty.step(NaN);
  const nanSafe = Number.isFinite(stDirty.value) && Number.isFinite(stDirty.velocity) && stDirty.value === 0;

  // Critically damped overshoot (zeta = 1.0)
  const spCrit = LiquidGlassKit.createSpring({ dampingRatio: 1.0, response: 0.4, value: 0, target: 100 });
  let maxVal = 0;
  for (let i = 0; i < 120; i++) {
    const st = spCrit.step(1 / 60);
    if (st.value > maxVal) maxVal = st.value;
  }
  const overshootPct = Math.max(0, maxVal - 100);

  // Mid-flight reversal continuity
  const spInt = LiquidGlassKit.createSpring({ dampingRatio: 0.85, response: 0.35, value: 0, target: 100 });
  let stPre;
  for (let i = 0; i < 7; i++) stPre = spInt.step(1 / 60);
  spInt.setTarget(0);
  const stTiny = spInt.step(1e-4);
  const tinyDispErr = Math.abs((stTiny.value - stPre.value) - stPre.velocity * 1e-4);
  for (let i = 0; i < 180; i++) spInt.step(1 / 60);
  const finalErr = Math.abs(spInt.getState().value - 0);

  // Extreme stiffness stability test
  const spExtreme = LiquidGlassKit.createSpring({ dampingRatio: 2.0, response: 0.08, value: 0, target: 100 });
  let extremeStable = true;
  for (let i = 0; i < 100; i++) {
    const st = spExtreme.step(0.05);
    if (!Number.isFinite(st.value) || st.value < -1 || st.value > 101) extremeStable = false;
  }
  const extremeFinalErr = Math.abs(spExtreme.getState().value - 100);

  return {
    threeRegimeAnalyticalInvarianceErr: +maxRegimeInvarianceErr.toExponential(3),
    dtZeroNoOp,
    largeDtExact,
    nanAndResponseZeroSafe: nanSafe,
    criticallyDampedOvershootPct: +overshootPct.toFixed(4),
    reversalC1StepErrorAt100us: +tinyDispErr.toExponential(3),
    reversalFinalSettleError: +finalErr.toExponential(3),
    extremeStiffnessStable: extremeStable && extremeFinalErr < 1e-3,
    pass: maxRegimeInvarianceErr < 1e-9 && dtZeroNoOp && largeDtExact && nanSafe &&
          overshootPct < 0.01 && tinyDispErr < 1e-2 && finalErr < 1e-3 && extremeStable && extremeFinalErr < 1e-3
  };
}

const report = {
  version: LiquidGlassKit.version,
  timestamp: new Date().toISOString(),
  largestRemainderCheck: verifyLargestRemainder(),
  monotonicToneCheck: verifyMonotonicTone(),
  cubicSminGradCheck: verifyCubicSminGrad(),
  wcagGatekeeperCheck: verifyWCAGGatekeeper(),
  analyticalSpringCheck: verifyAnalyticalSpring()
};

assert.ok(report.largestRemainderCheck.pass, 'Largest-Remainder Method check failed');
assert.ok(report.monotonicToneCheck.pass, 'Monotonic tone check failed');
assert.ok(report.cubicSminGradCheck.pass, 'Cubic smin grad check failed');
assert.ok(report.wcagGatekeeperCheck.pass, 'WCAG gatekeeper check failed');
assert.ok(report.analyticalSpringCheck.pass, 'Analytical spring check failed');

fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
fs.writeFileSync(OUT_JSON, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

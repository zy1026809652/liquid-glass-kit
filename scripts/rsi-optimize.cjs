'use strict';
/**
 * rsi-optimize.cjs
 * Automated Coordinate-Descent Inverse-Rendering Optimizer against the iOS 26/27 Oracle.
 * Evaluates candidate parameters in REAL Microsoft Edge via rsi-oracle-eval.cjs.
 * Writes converged parameters to dist/presets-v4.json.
 */

const fs = require('fs');
const path = require('path');
const { evaluate } = require('./rsi-oracle-eval.cjs');

const KIT_DIR = path.resolve(__dirname, '..');
const OUT_PRESETS = path.join(KIT_DIR, 'bench-out', 'presets-optimized.json');
const CONV_JSON = path.join(KIT_DIR, 'bench-out', 'rsi-convergence.json');

function clone(o) { return JSON.parse(JSON.stringify(o)); }

// Loss function combining SSIM, Oklab ΔE_OK, Rim L1, FLIP-edge, and Seam Spike
function lossOf(res) {
  const m = res.windowsMean;
  const s4 = res.scenes.android_tbdr_pill;
  return (1 - m.ssim) * 10
    + m.meanDeltaEOk * 12
    + m.flipEdgeErr * 4
    + m.rimL1 * 6
    + m.seamSpike * 0.6
    + (1 - s4.ssim) * 2.5;
}

const SEARCH_SPACE = [
  // Preset, key, candidate values (targeted around Round 2 measured residuals)
  ['pill', 'tirCaustic', [0.0, 0.08, 0.16]],
  ['pill', 'mapBlur', [0.0, 0.25, 0.55]],
  ['pill', 'blur', [1.4, 1.8, 2.2]],
  ['pill', 'saturate', [1.38, 1.48]],
  ['pill', 'spectralMode', ['cie3', '5band']],
  ['pill', 'rimShineDark', [0.34, 0.37, 0.42]],
  ['pill', 'hairlineDark', [0.18, 0.22, 0.26]],
  ['pill', 'rimWidth', [1.0, 1.15, 1.35]],

  ['regular', 'rimShineLight', [0.75, 0.90, 0.98]],
  ['regular', 'hairlineLight', [0.18, 0.22, 0.28]],
  ['regular', 'rimWidth', [1.0, 1.2, 1.4]],
  ['regular', 'mapBlur', [0.0, 0.4]],
  ['regular', 'blur', [7.8, 8.5, 9.2]],
  ['regular', 'toneStrength', [0.78, 0.85, 0.92]],

  ['lens', 'tirCaustic', [0.0, 0.08, 0.18]],
  ['lens', 'spectralMode', ['cie3', '5band']],
  ['lens', 'dispersion', [0.028, 0.036, 0.044]],
  ['lens', 'blur', [0.25, 0.65, 1.05]],
  ['lens', 'rimShineDark', [0.34, 0.37, 0.44]],
  ['lens', 'hairlineDark', [0.18, 0.22]],
  ['lens', 'rimWidth', [1.0, 1.2]],

  ['dock', 'rimShineDark', [0.34, 0.37, 0.42]],
  ['dock', 'hairlineDark', [0.18, 0.22]],
  ['dock', 'rimWidth', [1.0, 1.15]]
];

async function run() {
  const bestParams = {
    pill: { rimShineDark: 0.37, rimShineLight: 0.95, hairlineDark: 0.22, hairlineLight: 0.22, rimWidth: 1.05, innerShadow: 0.0, tirCaustic: 0.10 },
    regular: { rimShineDark: 0.37, rimShineLight: 0.95, hairlineDark: 0.22, hairlineLight: 0.22, rimWidth: 1.05, innerShadow: 0.0, tirCaustic: 0.08 },
    dock: { rimShineDark: 0.37, rimShineLight: 0.95, hairlineDark: 0.22, hairlineLight: 0.22, rimWidth: 1.05, innerShadow: 0.0, tirCaustic: 0.08 },
    lens: { rimShineDark: 0.37, rimShineLight: 0.95, hairlineDark: 0.22, hairlineLight: 0.22, rimWidth: 1.05, innerShadow: 0.0, tirCaustic: 0.06, spectralMode: '5band' }
  };

  let cur = await evaluate({ round: 3, overridePresets: bestParams, quiet: true, skipTriptych: true });
  let bestLoss = lossOf(cur);
  console.log(`Initial Round 3 seed -> loss=${bestLoss.toFixed(4)} winSSIM=${cur.windowsMean.ssim} s1=${cur.scenes.dark_vibrant_pill.ssim} s2=${cur.scenes.light_regular_card.ssim} s3=${cur.scenes.convex_lens_grid.ssim} s4=${cur.scenes.android_tbdr_pill.ssim}`);

  const trace = [{ step: 0, label: 'seed', loss: +bestLoss.toFixed(4), windowsMean: cur.windowsMean, s4Ssim: cur.scenes.android_tbdr_pill.ssim }];

  for (let idx = 0; idx < SEARCH_SPACE.length; idx++) {
    const [preset, key, vals] = SEARCH_SPACE[idx];
    let stepImproved = false;
    for (const v of vals) {
      if (bestParams[preset][key] === v) continue;
      const cand = clone(bestParams);
      cand[preset][key] = v;
      const res = await evaluate({ round: 3, overridePresets: cand, quiet: true, skipTriptych: true });
      const l = lossOf(res);
      if (l < bestLoss - 0.002) {
        bestLoss = l;
        bestParams[preset][key] = v;
        cur = res;
        stepImproved = true;
        console.log(`  [+] ${preset}.${key}=${v} -> loss=${bestLoss.toFixed(4)} winSSIM=${cur.windowsMean.ssim} s1=${cur.scenes.dark_vibrant_pill.ssim} s2=${cur.scenes.light_regular_card.ssim} s3=${cur.scenes.convex_lens_grid.ssim} s4=${cur.scenes.android_tbdr_pill.ssim}`);
      }
    }
    if (stepImproved) {
      trace.push({ step: idx + 1, label: `${preset}.${key}=${bestParams[preset][key]}`, loss: +bestLoss.toFixed(4), windowsMean: cur.windowsMean, s4Ssim: cur.scenes.android_tbdr_pill.ssim });
    }
  }

  fs.mkdirSync(path.dirname(OUT_PRESETS), { recursive: true });
  fs.writeFileSync(OUT_PRESETS, JSON.stringify(bestParams, null, 2));
  const finalEval = await evaluate({ round: 3, overridePresets: bestParams, quiet: false, skipTriptych: false });

  // Save full RSI convergence history (Rounds 0..3)
  const dir = path.dirname(CONV_JSON);
  fs.mkdirSync(dir, { recursive: true });
  const rounds = [];
  for (let r = 0; r <= 3; r++) {
    const fp = path.join(dir, `round${r}-metrics.json`);
    if (fs.existsSync(fp)) rounds.push(JSON.parse(fs.readFileSync(fp, 'utf8')));
  }
  fs.writeFileSync(CONV_JSON, JSON.stringify({ rounds, coordinateDescentTrace: trace, convergedPresets: bestParams }, null, 2));
  console.log(`\nSaved converged presets -> ${OUT_PRESETS}`);
  console.log(`Saved convergence history -> ${CONV_JSON}`);
  return finalEval;
}

run().catch((e) => { console.error(e); process.exit(1); });

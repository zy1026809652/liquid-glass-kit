'use strict';
/**
 * phd-ablation-bench.cjs
 * Real Microsoft Edge Leave-One-Out Ablation Study on S1, S2, S3, S5, S6 (+ S4 Android proxy).
 * Saves verbatim measured JSON to bench-out/phd-ablation-v7.json.
 * Note: Unthrottled VSync-off runtime benchmarking lives in scripts/statistical-bench.cjs.
 */

const fs = require('fs');
const path = require('path');
const { evaluate } = require('./rsi-oracle-eval.cjs');
const LiquidGlassKit = require('../dist/liquid-glass-kit.js');

const KIT_DIR = path.resolve(__dirname, '..');
const OUT_JSON = path.join(KIT_DIR, 'bench-out', 'phd-ablation-v7.json');

async function run() {
  console.log(`Running Leave-One-Out Ablation Study (v${LiquidGlassKit.version}: S1, S2, S3, S5, S6)...`);
  const ablations = {};
  const configs = [
    ['full_v7_1_compact', null],
    ['v6_tensor_bilinear', {
      pill: { precision: 'tensor-bilinear' },
      regular: { precision: 'tensor-bilinear' },
      lens: { precision: 'tensor-bilinear' },
      bar: { precision: 'tensor-bilinear' },
      card: { precision: 'tensor-bilinear' }
    }],
    ['v7_low_power_igpu', {
      pill: { platform: 'windows-low-power' },
      regular: { platform: 'windows-low-power' },
      lens: { platform: 'windows-low-power' },
      bar: { platform: 'windows-low-power' },
      card: { platform: 'windows-low-power' }
    }],
    ['wo_tensor_cascade15', {
      pill: { precision: '15bit-cascade' },
      regular: { precision: '15bit-cascade' },
      lens: { precision: '15bit-cascade' },
      bar: { precision: '15bit-cascade' },
      card: { precision: '15bit-cascade' }
    }],
    ['wo_tensor_naive8', {
      pill: { precision: '8bit-naive' },
      regular: { precision: '8bit-naive' },
      lens: { precision: '8bit-naive' },
      bar: { precision: '8bit-naive' },
      card: { precision: '8bit-naive' }
    }],
    ['wo_dispersion_monochrome', {
      pill: { spectralMode: 'off' },
      regular: { spectralMode: 'off' },
      lens: { spectralMode: 'off' },
      bar: { spectralMode: 'off' },
      card: { spectralMode: 'off' }
    }],
    ['wo_specular_rim', {
      pill: { rim: false },
      regular: { rim: false },
      lens: { rim: false },
      bar: { rim: false },
      card: { rim: false }
    }]
  ];

  for (const [name, ov] of configs) {
    const r = await evaluate({ round: 99, suite: 'v5', overridePresets: ov, quiet: true, skipTriptych: true });
    ablations[name] = {
      windowsMean: r.windowsMean,
      s1Ssim: r.scenes.dark_vibrant_pill.ssim,
      s2Ssim: r.scenes.light_regular_card.ssim,
      s3Ssim: r.scenes.convex_lens_grid.ssim,
      s3Psnr: r.scenes.convex_lens_grid.psnrDb,
      s3Seam: r.scenes.convex_lens_grid.seamSpike,
      s4AndroidSsim: r.scenes.android_tbdr_pill.ssim
    };
    console.log(`  [${name}] winSSIM=${r.windowsMean.ssim} msSSIM=${r.windowsMean.msSsim} psnr=${r.windowsMean.psnrDb} s3=${r.scenes.convex_lens_grid.ssim}`);
  }

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({
    version: LiquidGlassKit.version,
    timestamp: new Date().toISOString(),
    runtimeNote: 'Unthrottled VSync-off statistical runtime measurements are recorded in bench-out/statistical-runtime-v7.json via scripts/statistical-bench.cjs.',
    ablations
  }, null, 2));
  console.log('\nSaved ->', OUT_JSON);
}

run().catch((e) => { console.error(e); process.exit(1); });

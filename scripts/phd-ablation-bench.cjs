'use strict';
/**
 * phd-ablation-bench.cjs
 * Real Microsoft Edge Leave-One-Out Ablation Study, Fair Baselines & Runtime Microbenchmark.
 * Saves verbatim measured JSON to scratch/rsi-v5/phd-ablation-and-baselines.json.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const { chromium } = require('playwright');
const { evaluate } = require('./rsi-oracle-eval.cjs');

const KIT_DIR = path.resolve(__dirname, '..');
function resolveChromiumLaunch(extraArgs = ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist']) {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  return found ? { executablePath: found, headless: true, args: extraArgs } : { headless: true, args: extraArgs };
}

const OUT_JSON = path.join(KIT_DIR, 'bench-out', 'phd-ablation-v7.json');

async function benchRuntime() {
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/bench.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8">
        <link rel="stylesheet" href="/dist/liquid-glass-kit.css">
        <style>
          body{margin:0;height:3000px;background:linear-gradient(135deg,#0f172a,#1e293b 40%,#334155);}
          .row{position:fixed;top:24px;left:24px;display:flex;gap:14px;z-index:10;}
          .box{width:160px;height:56px;border-radius:28px;}
          .card{width:220px;height:110px;border-radius:24px;}
        </style>
      </head><body>
        <div class="row">
          <div class="box lgk-pill" id="b1"></div>
          <div class="box lgk-lens" id="b2"></div>
          <div class="card lgk-card" id="b3"></div>
        </div>
        <script src="/dist/liquid-glass-kit.js"></script>
      </body></html>`);
      return;
    }
    const fp = path.join(KIT_DIR, u.replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp)); return;
    }
    res.writeHead(404); res.end('404');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}/bench.html`;
  const browser = await chromium.launch(resolveChromiumLaunch());
  const results = {};

  try {
    const configs = [
      { id: 'css-blur-only', setup: () => { ['b1','b2','b3'].forEach(id => { const el = document.getElementById(id); LiquidGlassKit.unmount(el); el.style.backdropFilter = 'blur(14px) saturate(1.4)'; }); } },
      { id: 'android-tbdr', setup: () => { LiquidGlassKit.setPlatformProfile('android-tbdr'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } },
      { id: 'v4-15bit-cascade', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('15bit-cascade'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: '15bit-cascade' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: '15bit-cascade' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: '15bit-cascade' })); } },
      { id: 'v5-bilinear-exact', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('bilinear-exact'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: 'bilinear-exact' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: 'bilinear-exact' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: 'bilinear-exact' })); } },
      { id: 'v6-tensor-bilinear', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('tensor-bilinear'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: 'tensor-bilinear' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: 'tensor-bilinear' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: 'tensor-bilinear' })); } },
      { id: 'v7-tensor-compact', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('tensor-compact'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } },
      { id: 'v7-low-power', setup: () => { LiquidGlassKit.setPlatformProfile('windows-low-power'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } }
    ];

    for (const cfg of configs) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
      const p = await ctx.newPage();
      await p.goto(url, { waitUntil: 'networkidle' });
      const m = await p.evaluate(async (setupSrc) => {
        const fn = new Function('return ' + setupSrc)();
        const t0 = performance.now();
        fn();
        const bakeMs = performance.now() - t0;
        const primCount = document.querySelectorAll('#lgk-svg-defs filter *').length;
        const dispCount = document.querySelectorAll('#lgk-svg-defs feDisplacementMap').length;
        const imgCount = document.querySelectorAll('#lgk-svg-defs feImage').length;
        const deltas = [];
        await new Promise((res) => {
          let last = performance.now(), n = 0;
          function tick(now) {
            window.scrollTo(0, (n * 18) % 1200);
            if (n > 0) deltas.push(now - last);
            last = now; n++;
            if (n >= 61) res(); else requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        });
        deltas.sort((a, b) => a - b);
        const pct = (q) => +deltas[Math.min(deltas.length - 1, Math.floor(deltas.length * q))].toFixed(2);
        return { bakeMs: +bakeMs.toFixed(2), primCount, dispCount, imgCount, rafP50Ms: pct(0.5), rafP95Ms: pct(0.95), rafP99Ms: pct(0.99) };
      }, cfg.setup.toString());
      results[cfg.id] = m;
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  return results;
}

async function run() {
  console.log('Running Leave-One-Out Ablation Study (S1, S2, S3, S5, S6)...');
  const ablations = {};
  const configs = [
    ['full_v7_0_compact', null],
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
    ['wo_theorem6_cascade15', {
      pill: { precision: '15bit-cascade' },
      regular: { precision: '15bit-cascade' },
      lens: { precision: '15bit-cascade' },
      bar: { precision: '15bit-cascade' },
      card: { precision: '15bit-cascade' }
    }],
    ['wo_theorem6_naive8', {
      pill: { precision: '8bit-naive' },
      regular: { precision: '8bit-naive' },
      lens: { precision: '8bit-naive' },
      bar: { precision: '8bit-naive' },
      card: { precision: '8bit-naive' }
    }],
    ['wo_theorem2_monochrome', {
      pill: { spectralMode: 'off' },
      regular: { spectralMode: 'off' },
      lens: { spectralMode: 'off' },
      bar: { spectralMode: 'off' },
      card: { spectralMode: 'off' }
    }],
    ['wo_theorem4_no_rim', {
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

  console.log('\nRunning Real Edge Runtime & Memory Microbenchmarks...');
  const runtime = await benchRuntime();
  console.log(JSON.stringify(runtime, null, 2));

  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify({ timestamp: new Date().toISOString(), ablations, runtime }, null, 2));
  console.log('\nSaved ->', OUT_JSON);
}

run().catch((e) => { console.error(e); process.exit(1); });

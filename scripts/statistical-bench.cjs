'use strict';
/**
 * statistical-bench.cjs
 * Multi-trial (N = 5 independent trials x 60 steady-state scroll frames = 300 frames/config)
 * unthrottled runtime benchmark (--disable-frame-rate-limit --disable-gpu-vsync) over a
 * realistic textured & typographic DOM page.
 *
 * Statistical Design:
 *   - Randomized config order per trial to prevent thermal/JIT ordering bias
 *   - Dedicated warmup pass before timing bakeMs
 *   - Trial-level aggregation (mean ± SD across 5 independent trial medians) AND
 *     block-bootstrap (block size = 10 contiguous frames) 95% CIs to respect autocorrelation
 *
 * IMPORTANT MEASUREMENT DISCLOSURE:
 * All runs execute in desktop headless Chromium/Edge on the host workstation.
 * Reduced-graph profiles ('low-power-profile-desktop-proxy', 'android-tbdr-profile-desktop-proxy')
 * measure desktop compositor proxy cost ONLY, NOT physical Intel HD 520 or mobile Mali/Adreno silicon.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const os = require('os');
const { chromium } = require('playwright');
const LiquidGlassKit = require('../dist/liquid-glass-kit.js');

const KIT_DIR = path.resolve(__dirname, '..');
const OUT_JSON = path.join(KIT_DIR, 'bench-out', 'statistical-runtime-v7.json');
const TRIALS = Number(process.env.BENCH_TRIALS || 5);
const FRAMES_PER_TRIAL = 60;

function resolveChromiumLaunch() {
  const args = [
    '--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist',
    '--disable-frame-rate-limit', '--disable-gpu-vsync'
  ];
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
  return found ? { executablePath: found, headless: true, args } : { headless: true, args };
}

function quantile(sorted, q) {
  const n = sorted.length;
  if (n === 0) return 0;
  const pos = (n - 1) * q;
  const lo = Math.floor(pos), hi = Math.min(n - 1, Math.ceil(pos));
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function summarizeBlockBootstrap(trialArrays, blockSize = 10) {
  const flat = trialArrays.flat();
  const n = flat.length;
  const sorted = [...flat].sort((a, b) => a - b);
  const mean = flat.reduce((a, b) => a + b, 0) / n;
  const trialMedians = trialArrays.map((t) => quantile([...t].sort((a, b) => a - b), 0.5));
  const trialMeans = trialArrays.map((t) => t.reduce((a, b) => a + b, 0) / t.length);
  const tMeanAvg = trialMeans.reduce((a, b) => a + b, 0) / trialMeans.length;
  const tMeanSd = Math.sqrt(trialMeans.reduce((a, b) => a + (b - tMeanAvg) ** 2, 0) / Math.max(1, trialMeans.length - 1));
  const tMedAvg = trialMedians.reduce((a, b) => a + b, 0) / trialMedians.length;
  const tMedSd = Math.sqrt(trialMedians.reduce((a, b) => a + (b - tMedAvg) ** 2, 0) / Math.max(1, trialMedians.length - 1));

  // True Moving-Block Bootstrap (Kunsch 1989): overlapping blocks (step = 1) preserving temporal autocorrelation
  const blocks = [];
  for (const t of trialArrays) {
    for (let i = 0; i + blockSize <= t.length; i += 1) blocks.push(t.slice(i, i + blockSize));
  }
  let seed = 4242;
  const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const nBlocks = Math.max(1, Math.round(n / blockSize));
  const bootMeans = [], bootMedians = [];
  for (let b = 0; b < 1000; b++) {
    const s = [];
    for (let k = 0; k < nBlocks; k++) s.push(...blocks[(rand() * blocks.length) | 0]);
    s.sort((x, y) => x - y);
    bootMeans.push(s.reduce((a, c) => a + c, 0) / s.length);
    bootMedians.push(quantile(s, 0.5));
  }
  bootMeans.sort((a, b) => a - b);
  bootMedians.sort((a, b) => a - b);
  return {
    nFrames: n,
    nTrials: trialArrays.length,
    trialMeanAvg: +tMeanAvg.toFixed(2),
    trialMeanSD: +tMeanSd.toFixed(2),
    trialMedianAvg: +tMedAvg.toFixed(2),
    trialMedianSD: +tMedSd.toFixed(2),
    pooledMean: +mean.toFixed(2),
    blockBootMeanCI95: [+quantile(bootMeans, 0.025).toFixed(2), +quantile(bootMeans, 0.975).toFixed(2)],
    pooledP50: +quantile(sorted, 0.5).toFixed(2),
    blockBootP50CI95: [+quantile(bootMedians, 0.025).toFixed(2), +quantile(bootMedians, 0.975).toFixed(2)],
    pooledP95: +quantile(sorted, 0.95).toFixed(2),
    pooledP99: +quantile(sorted, 0.99).toFixed(2)
  };
}

async function run() {
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };
  // Realistic scrollable content cards + typography + gradients behind fixed glass surfaces
  const feedCards = Array.from({ length: 24 }, (_, i) => `
    <article class="feed-card" style="background:linear-gradient(135deg,hsl(${(i*37)%360} 65% 26%),hsl(${(i*37+55)%360} 58% 18%));">
      <h3>Interactive Article #${i + 1} — Refractive Compositor Stress Row</h3>
      <p>Typography, colored badges, and crisp borders scroll continuously beneath the fixed optical surfaces to exercise real Viz backdrop capture and Skia filter evaluation.</p>
      <div class="tags"><span>Canvas</span><span>Skia</span><span>Cauchy</span><span>SD-${i}</span></div>
    </article>`).join('');

  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/bench.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8">
        <link rel="stylesheet" href="/dist/liquid-glass-kit.css">
        <style>
          body{margin:0;padding:120px 24px 60px;background:#0b1120;color:#f8fafc;font-family:system-ui,sans-serif;}
          .row{position:fixed;top:24px;left:24px;display:flex;gap:14px;z-index:10;}
          .box{width:160px;height:56px;border-radius:28px;}
          .card{width:220px;height:110px;border-radius:24px;}
          .feed{display:grid;grid-template-columns:repeat(2,1fr);gap:16px;max-width:1100px;}
          .feed-card{padding:18px;border-radius:16px;border:1px solid rgba(255,255,255,0.18);}
          .feed-card h3{margin:0 0 8px;font-size:16px;}
          .feed-card p{margin:0 0 10px;font-size:13px;opacity:0.86;line-height:1.5;}
          .tags{display:flex;gap:8px;font-size:11px;}
          .tags span{padding:3px 8px;border-radius:999px;background:rgba(255,255,255,0.18);}
        </style>
      </head><body>
        <div class="row">
          <div class="box lgk-pill" id="b1"></div>
          <div class="box lgk-lens" id="b2"></div>
          <div class="card lgk-card" id="b3"></div>
        </div>
        <div class="feed">${feedCards}</div>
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

  const configs = [
    { id: 'css-blur-only', scope: 'desktop-host', setup: () => { ['b1','b2','b3'].forEach(id => { const el = document.getElementById(id); LiquidGlassKit.unmount(el); el.style.backdropFilter = 'blur(14px) saturate(1.4)'; }); } },
    { id: 'v4-15bit-cascade', scope: 'desktop-host', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('15bit-cascade'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: '15bit-cascade' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: '15bit-cascade' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: '15bit-cascade' })); } },
    { id: 'v5-bilinear-exact', scope: 'desktop-host', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('bilinear-exact'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: 'bilinear-exact' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: 'bilinear-exact' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: 'bilinear-exact' })); } },
    { id: 'v6-tensor-bilinear', scope: 'desktop-host', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('tensor-bilinear'); LiquidGlassKit.mount(document.getElementById('b1'), Object.assign({}, LiquidGlassKit.PRESETS.pill, { precision: 'tensor-bilinear' })); LiquidGlassKit.mount(document.getElementById('b2'), Object.assign({}, LiquidGlassKit.PRESETS.lens, { precision: 'tensor-bilinear' })); LiquidGlassKit.mount(document.getElementById('b3'), Object.assign({}, LiquidGlassKit.PRESETS.card, { precision: 'tensor-bilinear' })); } },
    { id: 'v7-tensor-compact', scope: 'desktop-host', setup: () => { LiquidGlassKit.setPlatformProfile('windows-balanced'); LiquidGlassKit.setPrecision('tensor-compact'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } },
    { id: 'low-power-profile-desktop-proxy', scope: 'desktop-proxy-only', setup: () => { LiquidGlassKit.setPlatformProfile('windows-low-power'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } },
    { id: 'android-tbdr-profile-desktop-proxy', scope: 'desktop-proxy-only', setup: () => { LiquidGlassKit.setPlatformProfile('android-tbdr'); LiquidGlassKit.mount(document.getElementById('b1'), 'pill'); LiquidGlassKit.mount(document.getElementById('b2'), 'lens'); LiquidGlassKit.mount(document.getElementById('b3'), 'card'); } }
  ];

  const collected = Object.fromEntries(configs.map((c) => [c.id, { scope: c.scope, trials: [], bakes: [], counts: null }]));

  try {
    // Deterministic Fisher-Yates shuffle of config order per trial
    let s = 2026;
    const rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    for (let t = 0; t < TRIALS; t++) {
      const order = [...configs];
      for (let i = order.length - 1; i > 0; i--) {
        const j = (rng() * (i + 1)) | 0;
        [order[i], order[j]] = [order[j], order[i]];
      }
      for (const cfg of order) {
        const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
        const p = await ctx.newPage();
        await p.goto(url, { waitUntil: 'networkidle' });
        const m = await p.evaluate(async ({ setupSrc, nFrames }) => {
          const fn = new Function('return ' + setupSrc)();
          // Warmup bake + teardown so JIT is warm before timing bakeMs
          fn();
          LiquidGlassKit.destroyAll();
          const t0 = performance.now();
          fn();
          const bakeMs = performance.now() - t0;
          const primCount = document.querySelectorAll('#lgk-svg-defs filter *').length;
          const dispCount = document.querySelectorAll('#lgk-svg-defs feDisplacementMap').length;
          const imgCount = document.querySelectorAll('#lgk-svg-defs feImage').length;
          await new Promise((res) => {
            let n = 0;
            function warm() { window.scrollTo(0, (n * 22) % 1400); if (++n >= 15) res(); else requestAnimationFrame(warm); }
            requestAnimationFrame(warm);
          });
          const deltas = [];
          await new Promise((res) => {
            let last = performance.now(), n = 0;
            function tick(now) {
              window.scrollTo(0, ((n + 15) * 22) % 1400);
              if (n > 0) deltas.push(now - last);
              last = now; n++;
              if (n > nFrames) res(); else requestAnimationFrame(tick);
            }
            requestAnimationFrame(tick);
          });
          return { bakeMs, primCount, dispCount, imgCount, deltas };
        }, { setupSrc: cfg.setup.toString(), nFrames: FRAMES_PER_TRIAL });
        collected[cfg.id].bakes.push(m.bakeMs);
        collected[cfg.id].trials.push(m.deltas);
        collected[cfg.id].counts = { primCount: m.primCount, dispCount: m.dispCount, imgCount: m.imgCount };
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  const results = {};
  for (const cfg of configs) {
    const c = collected[cfg.id];
    const bMean = c.bakes.reduce((a, b) => a + b, 0) / c.bakes.length;
    const bSd = Math.sqrt(c.bakes.reduce((a, b) => a + (b - bMean) ** 2, 0) / Math.max(1, c.bakes.length - 1));
    results[cfg.id] = {
      measurementScope: c.scope,
      ...c.counts,
      bakeMs: { n: c.bakes.length, mean: +bMean.toFixed(2), std: +bSd.toFixed(2), values: c.bakes.map((x) => +x.toFixed(2)) },
      rafMs: summarizeBlockBootstrap(c.trials, 10)
    };
    const r = results[cfg.id].rafMs;
    console.log(`[${cfg.id}] prims=${c.counts.primCount} disp=${c.counts.dispCount} bake=${results[cfg.id].bakeMs.mean}±${results[cfg.id].bakeMs.std}ms | rAF trialMed=${r.trialMedianAvg}±${r.trialMedianSD}ms pooledP50=${r.pooledP50}ms (block95CI ${r.blockBootP50CI95.join('..')}) mean=${r.pooledMean}ms p95=${r.pooledP95}ms`);
  }

  const out = {
    version: LiquidGlassKit.version,
    timestamp: new Date().toISOString(),
    environment: {
      platform: os.platform(),
      arch: os.arch(),
      cpuModel: os.cpus()[0]?.model || 'unknown',
      cpuCount: os.cpus().length,
      trials: TRIALS,
      framesPerTrial: FRAMES_PER_TRIAL,
      vsyncDisabled: true,
      scene: '24-card textured & typographic DOM feed behind 3 fixed glass surfaces',
      disclosure: 'Measured in headless desktop Microsoft Edge with VSync disabled; proxy profiles do not represent physical mobile Mali/Adreno or Intel HD 520 silicon.'
    },
    results
  };
  fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
  fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2));
  console.log('\nSaved ->', OUT_JSON);
}

run().catch((e) => { console.error(e); process.exit(1); });

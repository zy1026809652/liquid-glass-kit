'use strict';
/**
 * ios26-real-compare.cjs
 * Real External Reference Comparison against Official Apple Newsroom WWDC25 iOS 26 Screenshots.
 *
 * Uses official Apple editorial press images downloaded via `scripts/fetch-ios26-refs.mjs` into
 * `bench-out/ios26-real/` (gitignored to respect Apple editorial copyrights).
 *
 * Compares:
 *   1. Real Apple iOS 26 Light-Mode Floating Tab Dock + Circular Search Button
 *      (`Apple-WWDC25-iOS-26-Apple-Intelligence-Phone-unified-layout-250609_inline.jpg.large_2x.jpg`)
 *   2. Real Apple iOS 26 Clear/Vibrant Home Screen Search Pill & Bottom Dock
 *      (`Apple-WWDC25-iOS-26-Home-Screen-customization-250609_big.jpg.large_2x.jpg`)
 *
 * Outputs:
 *   - `bench-out/ios26-real/ios26-real-comparison.json` (rim & interior optical statistics)
 *   - `bench-out/ios26-real/apple-ios26-vs-lgk-side-by-side.png` (visual side-by-side plate)
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const { chromium } = require('playwright');

const KIT_DIR = path.resolve(__dirname, '..');
const REF_DIR = path.join(KIT_DIR, 'bench-out', 'ios26-real');
const PHONE_IMG = 'Apple-WWDC25-iOS-26-Apple-Intelligence-Phone-unified-layout-250609_inline.jpg.large_2x.jpg';
const HOME_IMG = 'Apple-WWDC25-iOS-26-Home-Screen-customization-250609_big.jpg.large_2x.jpg';

function decodePng(buf) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(sig)) throw new Error('Invalid PNG');
  let pos = 8, width = 0, height = 0, colorType = 6;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') { width = data.readUInt32BE(0); height = data.readUInt32BE(4); colorType = data[9]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c;
    const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
  };
  for (let y = 0; y < height; y++) {
    const ft = raw[y * (stride + 1)];
    const rowOff = y * stride, rawOff = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const x = raw[rawOff + i];
      const a = i >= bpp ? out[rowOff + i - bpp] : 0;
      const b = y > 0 ? out[rowOff - stride + i] : 0;
      const c = (i >= bpp && y > 0) ? out[rowOff - stride + i - bpp] : 0;
      out[rowOff + i] = (ft === 0 ? x : ft === 1 ? x + a : ft === 2 ? x + b : ft === 3 ? x + ((a + b) >> 1) : x + paeth(a, b, c)) & 255;
    }
  }
  return { width, height, bpp, data: out };
}

function samplePngOptics(pngBuf) {
  const { width, height, bpp, data } = decodePng(pngBuf);
  let lSum = 0, lMax = 0, edgeGrad = 0, n = 0;
  const lumas = [];
  const marginX = Math.max(4, Math.round(width * 0.025));
  const marginY = Math.max(4, Math.round(height * 0.06));
  for (let y = marginY; y < height - marginY; y++) {
    for (let x = marginX; x < width - marginX; x++) {
      const p = (y * width + x) * bpp;
      const l = (0.2126 * data[p] + 0.7152 * data[p + 1] + 0.0722 * data[p + 2]) / 255;
      lSum += l; if (l > lMax) lMax = l;
      lumas.push(l);
      const pR = p + bpp;
      const lR = (0.2126 * data[pR] + 0.7152 * data[pR + 1] + 0.0722 * data[pR + 2]) / 255;
      edgeGrad += Math.abs(lR - l);
      n++;
    }
  }
  lumas.sort((a, b) => a - b);
  const p98Luma = lumas[Math.min(lumas.length - 1, Math.floor(lumas.length * 0.98))] || 0;
  return {
    meanLuma: +(lSum / n).toFixed(4),
    p98Luma: +p98Luma.toFixed(4),
    peakLuma: +lMax.toFixed(4),
    meanHorizontalGrad: +(edgeGrad / n).toFixed(4)
  };
}

function resolveChromiumLaunch() {
  const args = ['--no-sandbox', '--enable-webgl', '--ignore-gpu-blocklist'];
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

async function run() {
  if (!fs.existsSync(path.join(REF_DIR, PHONE_IMG)) || !fs.existsSync(path.join(REF_DIR, HOME_IMG))) {
    throw new Error('Missing official Apple iOS 26 images. Run `node scripts/fetch-ios26-refs.mjs` first.');
  }

  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.jpg': 'image/jpeg', '.png': 'image/png' };
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/compare.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8">
        <link rel="stylesheet" href="/dist/liquid-glass-kit.css">
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; padding: 24px; background: #0b1120; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", sans-serif; }
          h2 { margin: 0 0 12px; font-size: 16px; font-weight: 700; }
          .pair { display: grid; grid-template-columns: 440px 440px; gap: 20px; margin-bottom: 24px; }
          .col-lbl { font-size: 12px; font-weight: 700; color: #94a3b8; margin-bottom: 6px; letter-spacing: 0.03em; text-transform: uppercase; }
          .frame { position: relative; width: 440px; height: 150px; border-radius: 18px; overflow: hidden; border: 1px solid rgba(148,163,184,0.3); background: #fff; }
          .apple-crop { width: 100%; height: 100%; display: block; }
          /* Recreated light-mode Phone list background matching Apple official screenshot row */
          .sim-phone-bg {
            position: absolute; inset: 0; background: #ffffff; color: #0f172a;
            padding: 18px 20px; display: flex; flex-direction: column; justify-content: center; gap: 14px;
          }
          .row-item { display: flex; align-items: center; gap: 14px; }
          .avatar { width: 54px; height: 54px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, #f59e0b, #b91c1c 62%, #1e1b4b); flex: 0 0 auto; }
          .row-text { flex: 1; }
          .row-name { font-size: 20px; font-weight: 700; color: #111827; line-height: 1.2; }
          .row-sub { font-size: 15px; color: #6b7280; margin-top: 2px; }
          .row-time { font-size: 15px; color: #6b7280; margin-right: 10px; }
          .call-btn { width: 42px; height: 42px; border-radius: 50%; background: #eef2ff; display: grid; place-items: center; color: #0ea5e9; font-weight: 900; font-size: 20px; }
          .lgk-phone-bar {
            position: absolute; left: 22px; bottom: 20px; width: 318px; height: 64px;
            border-radius: 32px; display: flex; align-items: center; justify-content: space-around;
            padding: 6px 10px; color: #0f172a;
            background: rgba(255, 255, 255, 0.24);
            box-shadow: 0 8px 28px rgba(15, 23, 42, 0.14), 0 1px 4px rgba(15, 23, 42, 0.08);
          }
          .tab-pill { padding: 8px 18px; border-radius: 999px; font-size: 12px; font-weight: 700; text-align: center; }
          .tab-pill.active { background: rgba(15, 23, 42, 0.08); color: #0284c7; }
          .lgk-search-btn {
            position: absolute; right: 20px; bottom: 20px; width: 64px; height: 64px;
            border-radius: 32px; display: grid; place-items: center; color: #0f172a; font-size: 22px; font-weight: 700;
            background: rgba(255, 255, 255, 0.24);
            box-shadow: 0 8px 28px rgba(15, 23, 42, 0.14), 0 1px 4px rgba(15, 23, 42, 0.08);
          }
          /* Scene 2: iOS 26 Clear Home Screen Dock & Search Pill over Cyan/Teal/Blue Wallpaper */
          .sim-home-bg {
            position: absolute; inset: 0;
            background:
              radial-gradient(circle at 18% 36%, #5eead4 0%, transparent 52%),
              radial-gradient(circle at 76% 62%, #2563eb 0%, transparent 58%),
              linear-gradient(135deg, #38bdf8 0%, #1d5ca8 52%, #0e7490 100%);
          }
          .lgk-home-search {
            position: absolute; left: 50%; top: 14px; transform: translateX(-50%);
            width: 112px; height: 32px; border-radius: 16px;
            display: grid; place-items: center; font-size: 12px; font-weight: 600; color: #fff;
            background: rgba(255, 255, 255, 0.14);
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.62), inset 0 -0.5px 0 rgba(255,255,255,0.28), 0 4px 14px rgba(8,24,48,0.18);
          }
          .lgk-home-dock {
            position: absolute; left: 24px; right: 24px; bottom: 16px; height: 78px;
            border-radius: 36px; display: flex; align-items: center; justify-content: space-around; padding: 0 14px;
            background: rgba(255, 255, 255, 0.14);
            box-shadow: inset 0 1px 0 rgba(255,255,255,0.65), inset 0 -1px 0 rgba(255,255,255,0.26), 0 10px 28px rgba(8,24,48,0.22);
          }
          /* Chromium backdrop-root rule: never nest a second SVG backdrop-filter inside a glass container.
             Clear app icons inside the dock use luminous specular glass layering over the refracted dock backdrop. */
          .dock-icon {
            width: 54px; height: 54px; border-radius: 15px; display: grid; place-items: center;
            font-size: 20px; color: #fff;
            background: linear-gradient(145deg, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.14) 55%, rgba(255,255,255,0.22) 100%);
            box-shadow:
              inset 0 1px 0 rgba(255,255,255,0.75),
              inset 1px 0 0 rgba(255,255,255,0.38),
              inset 0 -1px 0 rgba(255,255,255,0.24),
              0 4px 12px rgba(8,24,48,0.18);
          }
        </style>
      </head><body>
        <h2>Real External Visual Comparison: Official Apple iOS 26 Press Screenshots vs liquid-glass-kit v7.1 (Windows Edge)</h2>
        <div class="pair">
          <div>
            <div class="col-lbl">Official Apple iOS 26 (Phone App Tab Bar &amp; Search Pill)</div>
            <div class="frame" id="applePhoneFrame"><canvas id="applePhone" width="440" height="150" class="apple-crop"></canvas></div>
          </div>
          <div>
            <div class="col-lbl">liquid-glass-kit v7.1 in Windows Edge (Light Mode)</div>
            <div class="frame" id="lgkPhoneFrame" data-theme="light">
              <div class="sim-phone-bg">
                <div class="row-item">
                  <div class="avatar"></div>
                  <div class="row-text"><div class="row-name">Sara Murguia</div><div class="row-sub">&#8599; Mobile</div></div>
                  <div class="row-time">Yesterday</div>
                  <div class="call-btn">&#9742;</div>
                </div>
                <div class="row-item" style="opacity:0.7;">
                  <div class="avatar" style="background:linear-gradient(135deg,#0ea5e9,#1e293b);"></div>
                  <div class="row-text"><div class="row-name">Leticia</div><div class="row-sub">Yesterday</div></div>
                </div>
              </div>
              <div class="lgk-phone-bar" data-liquid-glass="tabdock" data-lg-theme="light" data-lg-blur="4.5">
                <div class="tab-pill active">Calls</div>
                <div class="tab-pill">Contacts</div>
                <div class="tab-pill">Keypad</div>
              </div>
              <div class="lgk-search-btn" data-liquid-glass="pill" data-lg-theme="light" data-lg-blur="3.5">&#128269;</div>
            </div>
          </div>
        </div>

        <div class="pair">
          <div>
            <div class="col-lbl">Official Apple iOS 26 (Clear Home Screen Search &amp; Dock)</div>
            <div class="frame" id="appleHomeFrame"><canvas id="appleHome" width="440" height="150" class="apple-crop"></canvas></div>
          </div>
          <div>
            <div class="col-lbl">liquid-glass-kit v7.1 in Windows Edge (Clear Look — Non-Nested)</div>
            <div class="frame" id="lgkHomeFrame" data-theme="light">
              <div class="sim-home-bg"></div>
              <div class="lgk-home-search" data-liquid-glass="clear" data-lg-theme="light" data-lg-blur="2.8">Search</div>
              <div class="lgk-home-dock" data-liquid-glass="clear" data-lg-theme="light" data-lg-blur="4.2">
                <div class="dock-icon">&#9742;</div>
                <div class="dock-icon">&#129517;</div>
                <div class="dock-icon">&#128172;</div>
                <div class="dock-icon">&#9835;</div>
              </div>
            </div>
          </div>
        </div>

        <script src="/dist/liquid-glass-kit.js"></script>
        <script>
          window.__ready = (async () => {
            const loadImg = (src) => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = src; });
            const phoneIm = await loadImg('/ref/${PHONE_IMG}');
            const homeIm  = await loadImg('/ref/${HOME_IMG}');
            // Crop bottom tab bar + search pill from Apple Phone screenshot (centered iPhone)
            const c1 = document.getElementById('applePhone').getContext('2d');
            c1.drawImage(phoneIm, phoneIm.width * 0.22, phoneIm.height * 0.79, phoneIm.width * 0.56, phoneIm.height * 0.145, 0, 0, 440, 150);
            // Crop bottom search pill + clear dock from left iPhone in Apple Home Screen customization screenshot
            const c2 = document.getElementById('appleHome').getContext('2d');
            c2.drawImage(homeIm, homeIm.width * 0.115, homeIm.height * 0.725, homeIm.width * 0.23, homeIm.height * 0.205, 0, 0, 440, 150);

            function sampleOptics(canvas) {
              const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
              let lSum = 0, lMax = 0, edgeGrad = 0, n = 0;
              for (let y = 10; y < canvas.height - 10; y++) {
                for (let x = 10; x < canvas.width - 10; x++) {
                  const p = (y * canvas.width + x) * 4;
                  const l = (0.2126 * d[p] + 0.7152 * d[p+1] + 0.0722 * d[p+2]) / 255;
                  lSum += l; if (l > lMax) lMax = l;
                  const pR = p + 4;
                  const lR = (0.2126 * d[pR] + 0.7152 * d[pR+1] + 0.0722 * d[pR+2]) / 255;
                  edgeGrad += Math.abs(lR - l);
                  n++;
                }
              }
              return { meanLuma: +(lSum / n).toFixed(4), peakLuma: +lMax.toFixed(4), meanHorizontalGrad: +(edgeGrad / n).toFixed(4) };
            }
            return {
              phoneNativeDims: phoneIm.width + 'x' + phoneIm.height,
              homeNativeDims: homeIm.width + 'x' + homeIm.height,
              applePhoneStats: sampleOptics(document.getElementById('applePhone')),
              appleHomeStats: sampleOptics(document.getElementById('appleHome')),
              lgkStats: window.LiquidGlassKit.getStats()
            };
          })();
        </script>
      </body></html>`);
      return;
    }
    if (u.startsWith('/ref/')) {
      const fp = path.join(REF_DIR, u.slice(5));
      if (fs.existsSync(fp)) { res.writeHead(200, { 'Content-Type': 'image/jpeg' }); res.end(fs.readFileSync(fp)); return; }
    }
    const fp = path.join(KIT_DIR, u.replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp)); return;
    }
    res.writeHead(404); res.end('404');
  });

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(resolveChromiumLaunch());
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 460 }, deviceScaleFactor: 2 });
    await page.goto(`http://127.0.0.1:${server.address().port}/compare.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    const metrics = await page.evaluate(() => window.__ready);
    const lgkPhonePng = await page.locator('#lgkPhoneFrame').screenshot();
    const lgkHomePng = await page.locator('#lgkHomeFrame').screenshot();
    const applePhonePng = await page.locator('#applePhoneFrame').screenshot();
    const appleHomePng = await page.locator('#appleHomeFrame').screenshot();
    const outPng = path.join(REF_DIR, 'apple-ios26-vs-lgk-side-by-side.png');
    await page.screenshot({ path: outPng, fullPage: true });
    const fullMetrics = {
      version: '7.1.0',
      timestamp: new Date().toISOString(),
      methodologyNote: 'Editorial press JPEG crops from Apple Newsroom WWDC25 (Display P3 / JPEG 4:2:0) vs live Windows Edge liquid-glass-kit v7.1.0 renders over approximate recreated layouts. Reports distributional luminance and edge-gradient statistics (not pixel-aligned SSIM, which would be invalid across non-identical wallpapers/typography).',
      phoneNativeDims: metrics.phoneNativeDims,
      homeNativeDims: metrics.homeNativeDims,
      phoneLightMode: {
        appleNewsroomCrop: samplePngOptics(applePhonePng),
        liquidGlassKitV71: samplePngOptics(lgkPhonePng)
      },
      homeClearMode: {
        appleNewsroomCrop: samplePngOptics(appleHomePng),
        liquidGlassKitV71: samplePngOptics(lgkHomePng)
      },
      lgkStats: metrics.lgkStats
    };
    const outJson = path.join(REF_DIR, 'ios26-real-comparison.json');
    fs.writeFileSync(outJson, JSON.stringify(fullMetrics, null, 2));
    console.log(JSON.stringify(fullMetrics, null, 2));
    console.log('Saved side-by-side plate ->', outPng);
  } finally {
    await browser.close();
    server.close();
  }
}

run().catch((e) => { console.error(e); process.exit(1); });

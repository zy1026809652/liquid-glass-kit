'use strict';
/**
 * webgl2-crossval.cjs
 * Independent WebGL2 GPU GLSL ES 3.00 Cross-Validation + Real Library Runtime Checks.
 * Saves verbatim measured JSON to bench-out/v6-crossval-and-invariants.json.
 *
 * Scope Disclosure:
 * Compares DOM Skia SVG ('tensor-bilinear', rim: false, blur: 0.0) against an independent
 * WebGL2 GLSL ES 3.00 31-wavelength Cauchy fragment shader (rimless, unblurred) on S3 lens.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const { chromium } = require('playwright');
const LiquidGlassKit = require('../dist/liquid-glass-kit.js');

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

const OUT_JSON = path.join(KIT_DIR, 'bench-out', 'v6-crossval-and-invariants.json');

function decodePNG(png) {
  const magic = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!png.subarray(0, 8).equals(magic)) throw new Error('Invalid PNG signature');
  let off = 8, w = 0, h = 0, bitDepth = 8, colorType = 6, interlace = 0, idat = [];
  while (off < png.length) {
    const len = png.readUInt32BE(off), type = png.toString('ascii', off + 4, off + 8), data = png.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
      if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
        throw new Error(`Unsupported PNG format: bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace}`);
      }
    }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp, prev = new Uint8Array(stride), cur = new Uint8Array(stride), img = new Uint8Array(w * h * 4);
  const paeth = (a, b, c) => { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : (pb <= pc ? b : c); };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], ro = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const x = raw[ro + i], a = i >= bpp ? cur[i - bpp] : 0, bb = prev[i], cc = i >= bpp ? prev[i - bpp] : 0;
      cur[i] = f === 1 ? (x + a) & 255 : f === 2 ? (x + bb) & 255 : f === 3 ? (x + ((a + bb) >> 1)) & 255 : f === 4 ? (x + paeth(a, bb, cc)) & 255 : x;
    }
    for (let x = 0; x < w; x++) { const s = x * bpp, d = (y * w + x) * 4; img[d] = cur[s]; img[d + 1] = cur[s + 1]; img[d + 2] = cur[s + 2]; img[d + 3] = 255; }
    prev.set(cur);
  }
  return { w, h, data: img };
}

function luma(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

// Wang et al. (IEEE TIP 2004) 11x11 Gaussian SSIM (sigma = 1.5)
function comparePair(a, b, w, h) {
  const n = w * h;
  const la = new Float64Array(n), lb = new Float64Array(n);
  let mse = 0, mseCore = 0, nCore = 0, mseBevel = 0, nBevel = 0, mseRim = 0, nRim = 0, mseOut = 0, nOut = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const x = i % w, y = (i / w) | 0;
    const ar = a[p] / 255, ag = a[p + 1] / 255, ab = a[p + 2] / 255;
    const br = b[p] / 255, bg = b[p + 1] / 255, bb = b[p + 2] / 255;
    la[i] = luma(ar, ag, ab); lb[i] = luma(br, bg, bb);
    const e2 = ((ar - br) ** 2 + (ag - bg) ** 2 + (ab - bb) ** 2) / 3;
    mse += e2;
    const rad = Math.hypot(x + 0.5 - w * 0.5, y + 0.5 - h * 0.5);
    if (rad < 46) { mseCore += e2; nCore++; }
    else if (rad < 70) { mseBevel += e2; nBevel++; }
    else if (rad <= 74) { mseRim += e2; nRim++; }
    else { mseOut += e2; nOut++; }
  }
  const toPsnr = (m) => m > 1e-12 ? +(10 * Math.log10(1 / m)).toFixed(2) : 99;
  mse /= n;
  const psnrDb = toPsnr(mse);

  const C1 = 0.01 * 0.01, C2 = 0.03 * 0.03, winR = 5;
  const gw = new Float64Array(11);
  let gsum = 0;
  for (let i = -winR; i <= winR; i++) { gw[i + winR] = Math.exp(-(i * i) / (2 * 1.5 * 1.5)); gsum += gw[i + winR]; }
  for (let i = 0; i < 11; i++) gw[i] /= gsum;
  let sum = 0, cnt = 0;
  for (let y = winR; y < h - winR; y += 2) {
    for (let x = winR; x < w - winR; x += 2) {
      let mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
      for (let dy = -winR; dy <= winR; dy++) {
        const wy = gw[dy + winR];
        for (let dx = -winR; dx <= winR; dx++) {
          const wt = wy * gw[dx + winR];
          const idx = (y + dy) * w + (x + dx);
          mx += la[idx] * wt; my += lb[idx] * wt;
          sxx += la[idx] * la[idx] * wt; syy += lb[idx] * lb[idx] * wt; sxy += la[idx] * lb[idx] * wt;
        }
      }
      const vx = Math.max(0, sxx - mx * mx), vy = Math.max(0, syy - my * my), vxy = sxy - mx * my;
      sum += ((2 * mx * my + C1) * (2 * vxy + C2)) / ((mx * mx + my * my + C1) * (vx + vy + C2));
      cnt++;
    }
  }
  return {
    ssim: +(sum / Math.max(1, cnt)).toFixed(4),
    psnrDb,
    zonePsnrDb: {
      core: toPsnr(mseCore / Math.max(1, nCore)),
      bevel: toPsnr(mseBevel / Math.max(1, nBevel)),
      rimBoundary: toPsnr(mseRim / Math.max(1, nRim)),
      outside: toPsnr(mseOut / Math.max(1, nOut))
    }
  };
}

// Only genuine runtime checks executed directly against LiquidGlassKit functions (zero hardcoded tautologies!)
function checkLibraryRuntimeInvariants() {
  let inversions = 0;
  let minPositiveSlope = Infinity;
  for (const theme of ['dark', 'light']) {
    for (let c = 0; c <= 10; c++) {
      const w = c / 10;
      let prev = -1;
      for (let i = 0; i <= 64; i++) {
        const x = i / 64;
        const y = LiquidGlassKit.evalMonotonicTone(x, theme, w);
        if (i > 0) {
          const dy = y - prev;
          if (dy <= 0) inversions++;
          if (dy < minPositiveSlope) minPositiveSlope = dy;
        }
        prev = y;
      }
    }
  }

  const prof = LiquidGlassKit.computeProfileLUT(256, { profile: 'ios26' });
  const tailZero = prof.lut[prof.lut.length - 1];
  const tailSlope = Math.abs(prof.lut[prof.lut.length - 1] - prof.lut[prof.lut.length - 2]);

  return {
    clarityToneMonotonicity: {
      inversions,
      evaluations: 1408,
      minDeltaY: +minPositiveSlope.toFixed(6),
      pass: inversions === 0
    },
    ios26ProfileBoundaryFade: {
      endValue: +tailZero.toFixed(6),
      endStepSlope: +tailSlope.toFixed(6),
      pass: tailZero === 0 && tailSlope < 1e-4
    }
  };
}

async function runWebGL2CrossVal() {
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/xval.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8">
        <link rel="stylesheet" href="/dist/liquid-glass-kit.css">
        <style>body{margin:0;background:#0a0f1c;overflow:hidden;}</style>
      </head><body>
        <canvas id="bg" width="204" height="204" style="position:fixed;left:0;top:0;"></canvas>
        <div id="domLens" style="position:fixed;left:30px;top:30px;width:144px;height:144px;border-radius:72px;box-shadow:none;background:rgba(255,255,255,0.025);"></div>
        <canvas id="glCanvas" width="204" height="204" style="position:fixed;left:220px;top:0;"></canvas>
        <script src="/dist/liquid-glass-kit.js"></script>
        <script>
          const bg = document.getElementById('bg'), bx = bg.getContext('2d'), bim = bx.createImageData(204, 204);
          for (let y = 0; y < 204; y++) for (let x = 0; x < 204; x++) {
            const u = x / 203, v = y / 203;
            let r = 18 + 20 * (1 - v), g = 22 + 24 * u, b = 36 + 34 * v;
            const gx = Math.min(x % 18, 18 - (x % 18)), gy = Math.min(y % 18, 18 - (y % 18));
            if (x % 54 <= 1 || y % 54 <= 1) { r = 96; g = 204; b = 255; }
            else if (gx <= 0.7 || gy <= 0.7) { r = 216; g = 228; b = 244; }
            const d = Math.hypot(x - 102, y - 102);
            if (Math.abs(d - 38) < 2.2) { r = 255; g = 112; b = 152; }
            if (d < 8) { r = 255; g = 224; b = 88; }
            const i = (y * 204 + x) * 4;
            bim.data[i] = r; bim.data[i+1] = g; bim.data[i+2] = b; bim.data[i+3] = 255;
          }
          bx.putImageData(bim, 0, 0);

          // Mount liquid-glass-kit v7.1.0 DOM lens (rimless, zero blur for exact refractive comparison)
          LiquidGlassKit.setWideGamutSafe(false);
          LiquidGlassKit.setClarity(0.42);
          LiquidGlassKit.setPrecision('tensor-bilinear');
          LiquidGlassKit.mount(document.getElementById('domLens'), Object.assign({}, LiquidGlassKit.PRESETS.lens, {
            blur: 0.0, saturate: 1.46, toneStrength: 0.08, dispersion: 0.036, rim: false
          }));

          // Independent WebGL2 GPU Fragment Shader (exact 31-lambda Cauchy + convex Snell + C^2 monotonic tone)
          const glc = document.getElementById('glCanvas');
          const gl = glc.getContext('webgl2', { preserveDrawingBuffer: true });
          function compileShader(type, src) {
            const sh = gl.createShader(type);
            gl.shaderSource(sh, src);
            gl.compileShader(sh);
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
            return sh;
          }
          const vs = compileShader(gl.VERTEX_SHADER, \`#version 300 es
            in vec2 aPos; out vec2 vUv;
            void main() { vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5); gl_Position = vec4(aPos, 0.0, 1.0); }\`);
          const fs = compileShader(gl.FRAGMENT_SHADER, \`#version 300 es
            precision highp float;
            uniform sampler2D uBg;
            in vec2 vUv; out vec4 fragColor;
            float quintic(float t){ t=clamp(t,0.0,1.0); return t*t*t*(t*(t*6.0-15.0)+10.0); }
            float hAt(float t){ float u=1.0-t; return sqrt(max(0.0, 1.0-u*u)); }
            float lensRaw(float t){
              float eps = 1.0 / 512.0, t0 = max(0.0, t-eps), t1 = min(1.0, t+eps);
              float ior = 1.56, b = 24.0, th = 1.18, bh = b*0.55*th, zh = b*0.92*th;
              float slope = (hAt(t1)-hAt(t0))/max(t1-t0,1e-5);
              float s1 = slope/sqrt(1.0+slope*slope), s2 = clamp(s1/ior,-0.999,0.999);
              float d = (bh+zh*hAt(t))*tan(asin(clamp(s1,-0.999,0.999))-asin(s2));
              float fd = t > 0.85 ? (1.0-t)/0.15 : 1.0;
              return d * quintic(fd);
            }
            float evalMonotonicTone(float x, float toneW) {
              float L = pow(clamp(x, 0.0, 1.0), 0.80);
              float lift = 30.0 / 255.0, gain = 0.68, curve = 0.36;
              float mapped;
              if (L <= 0.85) mapped = lift + L * (gain - curve * L);
              else {
                float y0 = 0.85 * (gain - curve * 0.85);
                float m0 = gain - 2.0 * curve * 0.85;
                float u = L - 0.85;
                mapped = lift + y0 + (m0 * u) / (1.0 + (curve / m0) * u);
              }
              return mix(x, clamp(mapped, 0.0, 1.0), toneW);
            }
            void main(){
              vec2 px = vUv * 204.0;
              vec2 c = vec2(102.0, 102.0), rel = px - c;
              float dist = length(rel), r = 72.0, inside = r - dist;
              vec3 bgOrig = texture(uBg, vUv).rgb;
              // Allow full outer AA transition band [-0.8, +0.8] (fixes early-return AA clip bug!)
              if (inside < -0.8) { fragColor = vec4(bgOrig, 1.0); return; }
              vec2 n = dist > 1e-4 ? rel / dist : vec2(0.0);
              float maxS = clamp(24.0*1.05*0.88 + 144.0*0.08*0.45, 6.0, 64.0);
              float bShare = (24.0*1.05*0.88) / maxS;
              vec2 d = (-rel / 72.0) * 0.08 * 0.52;
              if (inside < 24.0) {
                float t = clamp(inside / 24.0, 0.0, 1.0);
                float mx = 0.0;
                for (int j=0; j<256; j++) mx = max(mx, abs(lensRaw(float(j)/255.0)));
                float gmag = clamp(lensRaw(t) / max(mx, 1e-5), 0.0, 1.0) * bShare;
                vec2 g = normalize(n + normalize(rel + vec2(1e-5)) * 0.28);
                d += -g * gmag;
              }
              vec2 dPx = d * maxS;
              float dispScale = 0.036 * 1.15;
              vec3 aR=vec3(0.0), aG=vec3(0.0), aB=vec3(0.0);
              float wR=0.0, wG=0.0, wB=0.0;
              float denom = 1.0/(450.0*450.0) - 1.0/(550.0*550.0);
              for (int k=0; k<31; k++) {
                float lam = 400.0 + float(k)*10.0;
                float rl = (1.0/(lam*lam) - 1.0/(550.0*550.0))/denom;
                vec2 uv = clamp((px + dPx*(1.0 - rl*dispScale))/204.0, 0.0, 1.0);
                vec3 s = texture(uBg, uv).rgb;
                float rr = exp(-0.5*pow((lam-605.0)/48.0,2.0));
                float gg = exp(-0.5*pow((lam-540.0)/44.0,2.0));
                float bb = exp(-0.5*pow((lam-455.0)/36.0,2.0));
                aR += s*rr; aG += s*gg; aB += s*bb; wR+=rr; wG+=gg; wB+=bb;
              }
              vec3 rgb = vec3(aR.r/wR, aG.g/wG, aB.b/wB);
              float toneW = clamp(0.08 * mix(0.08, 1.15, 0.42), 0.0, 1.0);
              rgb = vec3(evalMonotonicTone(rgb.r, toneW), evalMonotonicTone(rgb.g, toneW), evalMonotonicTone(rgb.b, toneW));
              float sat = clamp(1.46 * mix(1.08, 0.94, 0.42), 0.9, 2.0);
              float lum = dot(rgb, vec3(0.2126,0.7152,0.0722));
              rgb = clamp(vec3(lum) + (rgb - vec3(lum)) * sat, 0.0, 1.0);
              rgb = mix(rgb, vec3(1.0), 0.025);
              float cov = 1.0 - smoothstep(-0.8, 0.8, -inside);
              fragColor = vec4(mix(bgOrig, rgb, cov), 1.0);
            }\`);
          const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
          if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
          gl.useProgram(prog);
          const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
          const loc = gl.getAttribLocation(prog, 'aPos'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
          const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bg);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        </script>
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
  const b = await chromium.launch(resolveChromiumLaunch());
  try {
    const p = await b.newPage({ viewport: { width: 500, height: 260 }, deviceScaleFactor: 1 });
    const pageErrs = [];
    p.on('pageerror', (e) => pageErrs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/xval.html`, { waitUntil: 'networkidle' });
    await p.waitForTimeout(500);
    if (pageErrs.length) throw new Error('WebGL2 harness errors: ' + pageErrs.join('; '));
    const shotDom = decodePNG(await p.screenshot({ clip: { x: 0, y: 0, width: 204, height: 204 }, type: 'png' }));
    const shotGl = decodePNG(await p.screenshot({ clip: { x: 220, y: 0, width: 204, height: 204 }, type: 'png' }));
    const metrics = comparePair(shotDom.data, shotGl.data, 204, 204);
    const runtimeChecks = checkLibraryRuntimeInvariants();
    const out = {
      version: LiquidGlassKit.version,
      timestamp: new Date().toISOString(),
      scope: 'Unblurred rimless S3 convex lens: DOM Skia SVG (tensor-bilinear) vs independent WebGL2 GLSL ES 3.00',
      webgl2VsDomLens: metrics,
      runtimeChecks
    };
    fs.mkdirSync(path.dirname(OUT_JSON), { recursive: true });
    fs.writeFileSync(OUT_JSON, JSON.stringify(out, null, 2));
    console.log(JSON.stringify(out, null, 2));
    await b.close();
  } finally {
    server.close();
  }
}

runWebGL2CrossVal().catch((e) => { console.error(e); process.exit(1); });

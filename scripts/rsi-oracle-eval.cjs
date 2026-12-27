'use strict';
/**
 * rsi-oracle-eval.cjs
 * Calibrated Apple iOS 26/27 Physical Oracle & Real Microsoft Edge Perceptual Evaluator.
 * Zero external deps beyond Playwright + built-in Node zlib/fs/http/path.
 *
 * Metrics (computed over glass bounding box + 4px halo):
 *   - ssim:          Wang et al. (IEEE TIP 2004) 11x11 Gaussian SSIM
 *   - psnrDb:        Peak Signal-to-Noise Ratio (dB)
 *   - meanDeltaEOk:  Mean Oklab ΔE_OK
 *   - p95DeltaEOk:   95th percentile Oklab ΔE_OK
 *   - flipEdgeErr:   Perceptual gradient/edge + chroma error (FLIP-inspired proxy)
 *   - rimL1:         1D radial luminance profile L1 error across outer 12px along key-light diagonal
 *   - seamSpike:     Max |d²L/dr²| across bevel-to-core interior band (detects concentric dark-trench seam)
 */

const fs = require('fs');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const { chromium } = require('playwright');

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

const OUT_DIR_V4 = path.join(KIT_DIR, 'bench-out', 'rsi-v4');
const OUT_DIR_V5 = path.join(KIT_DIR, 'bench-out', 'rsi-v5');

// ---------------------------------------------------------------------------
// Minimal Pure-JS PNG Decoder & Encoder (8-bit RGB/RGBA, non-interlaced)
// ---------------------------------------------------------------------------
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}
function decodePNG(buf) {
  let off = 8;
  let w = 0, h = 0, bitDepth = 0, colorType = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    throw new Error(`Unsupported PNG format: bitDepth=${bitDepth}, colorType=${colorType}`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const stride = w * bpp;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const out = new Uint8Array(w * h * 4);
  const prev = new Uint8Array(stride);
  const cur = new Uint8Array(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const rowOff = y * (stride + 1) + 1;
    for (let i = 0; i < stride; i++) {
      const x = raw[rowOff + i];
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = x;
      if (f === 1) v = (x + a) & 255;
      else if (f === 2) v = (x + b) & 255;
      else if (f === 3) v = (x + ((a + b) >> 1)) & 255;
      else if (f === 4) v = (x + paeth(a, b, c)) & 255;
      cur[i] = v;
    }
    for (let x = 0; x < w; x++) {
      const si = x * bpp, di = (y * w + x) * 4;
      out[di] = cur[si];
      out[di + 1] = cur[si + 1];
      out[di + 2] = cur[si + 2];
      out[di + 3] = bpp === 4 ? cur[si + 3] : 255;
    }
    prev.set(cur);
  }
  return { width: w, height: h, data: out };
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const body = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    const srcOff = y * w * 4;
    for (let i = 0; i < w * 4; i++) raw[y * (w * 4 + 1) + 1 + i] = rgba[srcOff + i];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}
function downsampleBox(img, targetW, targetH) {
  if (img.width === targetW && img.height === targetH) return img;
  const out = new Uint8Array(targetW * targetH * 4);
  const sx = img.width / targetW, sy = img.height / targetH;
  for (let y = 0; y < targetH; y++) {
    const y0 = Math.floor(y * sy), y1 = Math.min(img.height, Math.max(y0 + 1, Math.round((y + 1) * sy)));
    for (let x = 0; x < targetW; x++) {
      const x0 = Math.floor(x * sx), x1 = Math.min(img.width, Math.max(x0 + 1, Math.round((x + 1) * sx)));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) {
        for (let xx = x0; xx < x1; xx++) {
          const p = (yy * img.width + xx) * 4;
          r += img.data[p]; g += img.data[p + 1]; b += img.data[p + 2]; a += img.data[p + 3]; n++;
        }
      }
      const di = (y * targetW + x) * 4;
      out[di] = Math.round(r / n); out[di + 1] = Math.round(g / n); out[di + 2] = Math.round(b / n); out[di + 3] = Math.round(a / n);
    }
  }
  return { width: targetW, height: targetH, data: out };
}

// ---------------------------------------------------------------------------
// Math & Color Space Helpers
// ---------------------------------------------------------------------------
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const quintic = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const luma709 = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function rgbToOklab(r, g, b) {
  const lr = srgbToLin(r), lg = srgbToLin(g), lb = srgbToLin(b);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(Math.max(0, l)), m_ = Math.cbrt(Math.max(0, m)), s_ = Math.cbrt(Math.max(0, s));
  return [
    0.2104542553 * l_ + 0.7936177850 * m_ - 0.0040720468 * s_,
    1.9779984951 * l_ - 2.4285922050 * m_ + 0.4505937099 * s_,
    0.0259040371 * l_ + 0.7827717662 * m_ - 0.8086757660 * s_
  ];
}

// ---------------------------------------------------------------------------
// Standardized Calibration Scenes
// ---------------------------------------------------------------------------
const SCENES = [
  {
    id: 'dark_vibrant_pill',
    label: 'S1 Dark Vibrant Pill',
    platform: 'windows',
    canvasW: 320, canvasH: 120,
    elX: 30, elY: 28, elW: 260, elH: 64, r: 32,
    preset: 'pill', theme: 'dark', clarity: 0.42,
    oracle: { profile: 'ios26', bezel: 15, strength: 1.0, dispersion: 0.044, blur: 1.8, saturate: 1.48, toneStrength: 0.36, dark: true, cornerS: 0.528665, tint: [255, 255, 255, 0.035] }
  },
  {
    id: 'light_regular_card',
    label: 'S2 Light Regular Card',
    platform: 'windows',
    canvasW: 360, canvasH: 176,
    elX: 30, elY: 28, elW: 300, elH: 120, r: 26,
    preset: 'regular', theme: 'light', clarity: 0.42,
    oracle: { profile: 'ios26', bezel: 16, strength: 0.92, dispersion: 0.032, blur: 8.5, saturate: 1.32, toneStrength: 0.85, dark: false, cornerS: 0.528665, tint: [252, 253, 255, 0.28] }
  },
  {
    id: 'convex_lens_grid',
    label: 'S3 Convex 15-Bit Lens (Grid)',
    platform: 'windows',
    canvasW: 204, canvasH: 204,
    elX: 30, elY: 30, elW: 144, elH: 144, r: 72,
    preset: 'lens', theme: 'dark', clarity: 0.42,
    extraAttrs: {},
    oracle: { profile: 'convex', bezel: 24, strength: 0.88, depthEffect: 0.28, magnify: 0.08, ior: 1.56, thickness: 1.18, dispersion: 0.036, blur: 0.25, saturate: 1.46, toneStrength: 0.08, dark: true, cornerS: 0.0, tint: [255, 255, 255, 0.025] }
  },
  {
    id: 'android_tbdr_pill',
    label: 'S4 Android TBDR Dock (412×915@3x)',
    platform: 'android',
    canvasW: 300, canvasH: 112,
    elX: 30, elY: 28, elW: 240, elH: 56, r: 28,
    preset: 'dock', theme: 'dark', clarity: 0.42,
    oracle: { profile: 'ios26', bezel: 20, strength: 1.0, dispersion: 0.0, blur: 6.0, saturate: 1.38, toneStrength: 0.68, dark: true, cornerS: 0.528665, tint: [24, 30, 44, 0.20] }
  },
  {
    id: 'dark_typography_bar',
    label: 'S5 Dark Typography Nav Bar',
    platform: 'windows',
    suite: 'v5',
    canvasW: 380, canvasH: 108,
    elX: 30, elY: 28, elW: 320, elH: 52, r: 26,
    preset: 'bar', theme: 'dark', clarity: 0.42,
    oracle: { profile: 'ios26', bezel: 14, strength: 0.85, dispersion: 0.026, blur: 8.0, saturate: 1.28, toneStrength: 0.78, dark: true, cornerS: 0.528665, tint: [255, 255, 255, 0.035] }
  },
  {
    id: 'large_sheet_blur',
    label: 'S6 Large Light Floating Sheet',
    platform: 'windows',
    suite: 'v5',
    canvasW: 400, canvasH: 216,
    elX: 30, elY: 28, elW: 340, elH: 160, r: 28,
    preset: 'card', theme: 'light', clarity: 0.42,
    oracle: { profile: 'ios26', bezel: 16, strength: 0.88, dispersion: 0.028, blur: 9.5, saturate: 1.28, toneStrength: 0.82, dark: false, cornerS: 0.528665, tint: [252, 253, 255, 0.28] }
  }
];

function evalBgPixel(sceneId, x, y, w, h) {
  const u = x / Math.max(1, w - 1), v = y / Math.max(1, h - 1);
  if (sceneId === 'dark_vibrant_pill') {
    // Rich dark mesh + crisp vertical chroma bars for clear refraction & dispersion readout
    let r = lerp(12, 26, u) + 18 * Math.exp(-((u - 0.22) ** 2 + (v - 0.45) ** 2) / 0.08);
    let g = lerp(16, 22, v) + 28 * Math.exp(-((u - 0.72) ** 2 + (v - 0.52) ** 2) / 0.09);
    let b = lerp(34, 48, 1 - u) + 34 * Math.exp(-((u - 0.48) ** 2 + (v - 0.35) ** 2) / 0.09);
    const bar = Math.floor(x / 28);
    if (x % 28 < 10) {
      const palette = [[255, 88, 118], [58, 198, 255], [255, 206, 68], [92, 240, 168], [186, 118, 255]];
      const c = palette[bar % palette.length];
      r = lerp(r, c[0], 0.85); g = lerp(g, c[1], 0.85); b = lerp(b, c[2], 0.85);
    }
    // Thin bright diagonal horizon line
    if (Math.abs((v - 0.22 - u * 0.58)) < 0.025) {
      r = lerp(r, 255, 0.9); g = lerp(g, 248, 0.9); b = lerp(b, 232, 0.9);
    }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  if (sceneId === 'light_regular_card') {
    // Bright Apple-style light canvas with high-contrast dark typographic bars & soft pastel orb
    let r = lerp(244, 232, v);
    let g = lerp(246, 238, u);
    let b = lerp(252, 248, v);
    const orb1 = Math.exp(-((u - 0.25) ** 2 + (v - 0.38) ** 2) / 0.05);
    const orb2 = Math.exp(-((u - 0.78) ** 2 + (v - 0.62) ** 2) / 0.06);
    r = lerp(r, 255, orb1 * 0.45); g = lerp(g, 190, orb1 * 0.35); b = lerp(b, 210, orb1 * 0.35);
    r = lerp(r, 140, orb2 * 0.35); g = lerp(g, 212, orb2 * 0.38); b = lerp(b, 255, orb2 * 0.48);
    // Simulated crisp text-like horizontal blocks
    if (x > 46 && x < 290 && ((y >= 46 && y <= 58) || (y >= 72 && y <= 82) || (y >= 98 && y <= 108) || (y >= 122 && y <= 130))) {
      const gap = (x - 46) % 44;
      if (gap < 34) {
        r = lerp(r, 28, 0.88); g = lerp(g, 38, 0.88); b = lerp(b, 58, 0.88);
      }
    }
    // Crisp blue accent bar on left
    if (x >= 20 && x <= 38 && y >= 24 && y <= 152) {
      r = 40; g = 112; b = 248;
    }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  if (sceneId === 'convex_lens_grid') {
    // High-contrast WWDC25 disc-ul lattice grid
    let r = 18 + 20 * (1 - v);
    let g = 22 + 24 * u;
    let b = 36 + 34 * v;
    const gx = Math.min(x % 18, 18 - (x % 18));
    const gy = Math.min(y % 18, 18 - (y % 18));
    const major = (x % 54 <= 1 || y % 54 <= 1);
    if (major) {
      r = 96; g = 204; b = 255;
    } else if (gx <= 0.7 || gy <= 0.7) {
      r = 216; g = 228; b = 244;
    }
    // Vivid center marker dot + ring
    const d = Math.hypot(x - w * 0.5, y - h * 0.5);
    if (Math.abs(d - 38) < 2.2) { r = 255; g = 112; b = 152; }
    if (d < 8) { r = 255; g = 224; b = 88; }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  if (sceneId === 'dark_typography_bar') {
    let r = lerp(10, 22, u) + 38 * Math.exp(-((u - 0.18) ** 2 + (v - 0.5) ** 2) / 0.05);
    let g = lerp(14, 28, v) + 30 * Math.exp(-((u - 0.78) ** 2 + (v - 0.45) ** 2) / 0.06);
    let b = lerp(28, 52, 1 - u) + 55 * Math.exp(-((u - 0.48) ** 2 + (v - 0.52) ** 2) / 0.07);
    if (y >= 34 && y <= 72 && x >= 44 && x <= 336) {
      const band = Math.floor((y - 34) / 14);
      const col = Math.floor((x - 44) / 36);
      if ((y - 34) % 14 < 7 && (x - 44) % 36 < 28 && (col + band) % 2 === 0) {
        r = lerp(r, 232, 0.85); g = lerp(g, 240, 0.85); b = lerp(b, 255, 0.85);
      }
    }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  if (sceneId === 'large_sheet_blur') {
    let r = lerp(240, 224, v), g = lerp(245, 232, u), b = lerp(252, 246, v);
    const tileX = Math.floor(x / 68), tileY = Math.floor(y / 54);
    const pal = [[255, 138, 128], [130, 177, 255], [167, 255, 235], [255, 213, 79], [206, 147, 216]];
    const c = pal[(tileX + tileY * 2) % pal.length];
    if (x % 68 > 8 && x % 68 < 60 && y % 54 > 6 && y % 54 < 46) {
      r = lerp(r, c[0], 0.55); g = lerp(g, c[1], 0.55); b = lerp(b, c[2], 0.55);
    }
    if (x > 52 && x < 344 && ((y >= 54 && y <= 62) || (y >= 92 && y <= 100) || (y >= 132 && y <= 140))) {
      r = lerp(r, 34, 0.72); g = lerp(g, 42, 0.72); b = lerp(b, 60, 0.72);
    }
    return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
  }
  // android_tbdr_pill
  let r = lerp(16, 38, u) + 52 * Math.exp(-((u - 0.18) ** 2 + (v - 0.5) ** 2) / 0.05);
  let g = lerp(24, 58, v) + 46 * Math.exp(-((u - 0.52) ** 2 + (v - 0.48) ** 2) / 0.07);
  let b = lerp(46, 86, 1 - v) + 64 * Math.exp(-((u - 0.82) ** 2 + (v - 0.55) ** 2) / 0.06);
  const stripe = Math.floor(x / 32) % 4;
  if (x % 32 < 12) {
    const pal = [[66, 165, 255], [255, 118, 86], [78, 224, 152], [236, 128, 255]];
    r = lerp(r, pal[stripe][0], 0.78);
    g = lerp(g, pal[stripe][1], 0.78);
    b = lerp(b, pal[stripe][2], 0.78);
  }
  return [clamp(r, 0, 255), clamp(g, 0, 255), clamp(b, 0, 255)];
}

function buildSceneBgBuffer(scene) {
  const buf = new Uint8ClampedArray(scene.canvasW * scene.canvasH * 4);
  for (let y = 0; y < scene.canvasH; y++) {
    for (let x = 0; x < scene.canvasW; x++) {
      const [r, g, b] = evalBgPixel(scene.id, x, y, scene.canvasW, scene.canvasH);
      const p = (y * scene.canvasW + x) * 4;
      buf[p] = Math.round(r); buf[p + 1] = Math.round(g); buf[p + 2] = Math.round(b); buf[p + 3] = 255;
    }
  }
  return buf;
}

// ---------------------------------------------------------------------------
// Calibrated iOS 26/27 Float64 Physical Oracle
// ---------------------------------------------------------------------------
const SQUIRCLE_PA = 0.932660263;
const HALF_PI = Math.PI * 0.5;
function cornerTransition(s, psi) {
  if (s < 1e-3) return [1, 0];
  const pa = HALF_PI - 0.7853982 * s;
  if (psi <= pa) return [1, 0];
  const span = HALF_PI + Math.atan(s) - pa;
  const invSpan = 1 / span;
  const root = Math.sqrt(1 + s * s);
  const m1 = s * root * span;
  const s2 = s * s;
  const k1 = s2 * (-0.76417 + s * (0.00658 + s * (1.63745 - 0.77474 * s)));
  const k2 = s2 * (0.29963 + s * (-0.15395 + s * (0.60184 + 0.57503 * s)));
  const u = clamp((psi - pa) * invSpan, 0, 1);
  const u2 = u * u, v = 1 - u, rm1 = root - 1;
  const hermite = 1 + u2 * ((3 - 2 * u) * rm1 + (u - 1) * m1);
  const dHermite = u * (6 * v * rm1 + (3 * u - 2) * m1);
  const bump = u2 * v * v;
  const dBump = 2 * u * v * v - 2 * u2 * v;
  return [hermite + k1 * bump + k2 * bump * u, (dHermite + k1 * dBump + k2 * (dBump * u + bump)) * invSpan];
}

function oracleCornerField(x, y, hw, hh, r, bezel, smoothing) {
  const sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1;
  const ax = Math.abs(x), ay = Math.abs(y);
  const qx = ax - (hw - r), qy = ay - (hh - r);
  const edge = Math.max(qx, qy) - r;
  const s = r < Math.min(hw, hh) * 0.96 ? clamp(smoothing || 0.528665, 0, 0.8125) : 0;
  const span2 = qx * qx + qy * qy;
  if (r > 1e-3 && span2 > 1e-8 && qy >= -s * qx && qx >= -s * qy) {
    const span = Math.sqrt(span2);
    const ux = qx / span, uy = qy / span;
    if (s < 1e-3) return { d: Math.max(span - r, edge), nx: ux * sx, ny: uy * sy };
    const phi = Math.atan2(qy, qx);
    const useTop = phi > Math.PI * 0.25;
    const [val, slope] = cornerTransition(s, useTop ? phi : HALF_PI - phi);
    const rho = r * val;
    const k = (useTop ? slope : -slope) / val;
    const invS = 1 / Math.sqrt(1 + k * k);
    return {
      d: Math.max((span - rho) * invS, edge),
      nx: (ux + k * uy) * invS * sx,
      ny: (uy - k * ux) * invS * sy
    };
  }
  if (Math.max(qx, qy) > 0) {
    return { d: edge, nx: (qx > qy ? 1 : 0) * sx, ny: (qx > qy ? 0 : 1) * sy };
  }
  const diff = Math.abs(qx - qy);
  const sc = Math.max(bezel * 0.35, 1.0);
  if (diff > 18 * sc) {
    return { d: edge, nx: (qx > qy ? 1 : 0) * sx, ny: (qx > qy ? 0 : 1) * sy };
  }
  const e = Math.exp(-diff / sc);
  const invL = 1 / Math.sqrt(1 + e * e);
  return { d: edge, nx: (qx > qy ? 1 : e) * invL * sx, ny: (qx > qy ? e : 1) * invL * sy };
}

function oracleProfileLUT(o) {
  const n = 256;
  const lut = new Float64Array(n);
  if (o.profile === 'ios26') {
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), u = 1 - t;
      const b = 1 - Math.sqrt(Math.max(0, 1 - u * u));
      const fade = t > 0.80 ? (1 - t) / 0.20 : 1;
      lut[i] = clamp(b * quintic(fade), 0, 1);
    }
    return lut;
  }
  const ior = o.ior || 1.56, bezel = o.bezel || 24, th = o.thickness || 1.18;
  const bodyH = bezel * 0.55 * th, bezelH = bezel * 0.92 * th;
  const hAt = (t) => Math.sqrt(Math.max(0, 1 - (1 - t) ** 2));
  const raw = new Float64Array(n);
  let mx = 0;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), eps = 1 / (n * 2);
    const t0 = Math.max(0, t - eps), t1 = Math.min(1, t + eps);
    const slope = (hAt(t1) - hAt(t0)) / Math.max(t1 - t0, 1e-5);
    const sin1 = slope / Math.sqrt(1 + slope * slope);
    const sin2 = clamp(sin1 / ior, -0.999, 0.999);
    const d = (bodyH + bezelH * hAt(t)) * Math.tan(Math.asin(clamp(sin1, -0.999, 0.999)) - Math.asin(sin2));
    const fd = t > 0.85 ? (1 - t) / 0.15 : 1;
    raw[i] = d * quintic(fd);
    if (Math.abs(raw[i]) > mx) mx = Math.abs(raw[i]);
  }
  for (let i = 0; i < n; i++) lut[i] = mx > 1e-6 ? raw[i] / mx : 0;
  return lut;
}

function sampleBilinear(buf, w, h, x, y) {
  const cx = clamp(x, 0, w - 1), cy = clamp(y, 0, h - 1);
  const x0 = Math.floor(cx), y0 = Math.floor(cy);
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const fx = cx - x0, fy = cy - y0;
  const i00 = (y0 * w + x0) * 4, i10 = (y0 * w + x1) * 4, i01 = (y1 * w + x0) * 4, i11 = (y1 * w + x1) * 4;
  const r = lerp(lerp(buf[i00], buf[i10], fx), lerp(buf[i01], buf[i11], fx), fy);
  const g = lerp(lerp(buf[i00 + 1], buf[i10 + 1], fx), lerp(buf[i01 + 1], buf[i11 + 1], fx), fy);
  const b = lerp(lerp(buf[i00 + 2], buf[i10 + 2], fx), lerp(buf[i01 + 2], buf[i11 + 2], fx), fy);
  return [r / 255, g / 255, b / 255];
}

function gaussianBlurFloat(src, w, h, sigma) {
  if (sigma <= 0.15) return new Float64Array(src);
  const rad = Math.max(1, Math.ceil(sigma * 2.5));
  const ker = new Float64Array(rad * 2 + 1);
  let sum = 0;
  for (let i = -rad; i <= rad; i++) { ker[i + rad] = Math.exp(-(i * i) / (2 * sigma * sigma)); sum += ker[i + rad]; }
  for (let i = 0; i < ker.length; i++) ker[i] /= sum;
  const tmp = new Float64Array(w * h * 3);
  const dst = new Float64Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let k = -rad; k <= rad; k++) {
        const xx = clamp(x + k, 0, w - 1), p = (y * w + xx) * 3, wk = ker[k + rad];
        r += src[p] * wk; g += src[p + 1] * wk; b += src[p + 2] * wk;
      }
      const o = (y * w + x) * 3; tmp[o] = r; tmp[o + 1] = g; tmp[o + 2] = b;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0;
      for (let k = -rad; k <= rad; k++) {
        const yy = clamp(y + k, 0, h - 1), p = (yy * w + x) * 3, wk = ker[k + rad];
        r += tmp[p] * wk; g += tmp[p + 1] * wk; b += tmp[p + 2] * wk;
      }
      const o = (y * w + x) * 3; dst[o] = r; dst[o + 1] = g; dst[o + 2] = b;
    }
  }
  return dst;
}

function simpsonRimCoverage(d, width, px = 1.0) {
  const e = 0.8 * px;
  if (d <= -e || d >= width + e) return 0;
  const cov = (dd) => { const t = clamp((dd + e) / (1.6 * px), 0, 1); return 1 - t * t * (3 - 2 * t); };
  const inner = cov(d - width * 0.173);
  const mid = cov(d - width * 0.5);
  const outer = cov(d - width * 0.827);
  return Math.max((7 * (inner + outer) + 16 * mid) / 30 - cov(d), 0);
}

function renderOracleScene(scene, bg) {
  const o = scene.oracle;
  const W = scene.canvasW, H = scene.canvasH;
  const hw = scene.elW * 0.5, hh = scene.elH * 0.5;
  const cx = scene.elX + hw, cy = scene.elY + hh;
  const lut = oracleProfileLUT(o);
  const lx = Math.cos(-Math.PI * 0.25), ly = Math.sin(-Math.PI * 0.25);
  const clarity = scene.clarity;
  const effBlur = o.blur * lerp(0.18, 1.55, clarity);
  const toneW = clamp(o.toneStrength * lerp(0.08, 1.15, clarity), 0, 1);
  const satVal = clamp(o.saturate * lerp(1.08, 0.94, clarity), 0.9, 2.0);
  const magnify = o.magnify || 0, depthEffect = o.depthEffect || 0;
  const maxShift = clamp(o.bezel * 1.05 * o.strength + Math.min(scene.elW, scene.elH) * Math.abs(magnify) * 0.45, 6, Math.min(64, Math.min(scene.elW, scene.elH) * 0.58));
  const bezelShare = maxShift > 1e-4 ? clamp((o.bezel * 1.05 * o.strength) / maxShift, 0, 1) : 1;

  // Step 1: Refracted full buffer with 31-wavelength Cauchy spectral integration
  const refract = new Float64Array(W * H * 3);
  const dispScale = o.dispersion * 1.15;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 3;
      const rx = x + 0.5 - cx, ry = y + 0.5 - cy;
      const f = oracleCornerField(rx, ry, hw, hh, scene.r, o.bezel, o.cornerS);
      const inside = -f.d;
      if (inside < -1.0) {
        refract[p] = bg[(y * W + x) * 4] / 255;
        refract[p + 1] = bg[(y * W + x) * 4 + 1] / 255;
        refract[p + 2] = bg[(y * W + x) * 4 + 2] / 255;
        continue;
      }
      let dx = 0, dy = 0;
      if (magnify !== 0) {
        dx += (-rx / Math.max(hw, 1)) * magnify * 0.52;
        dy += (-ry / Math.max(hh, 1)) * magnify * 0.52;
      }
      if (inside < o.bezel) {
        const t = clamp(inside / o.bezel, 0, 1);
        const idx = t * (lut.length - 1), i0 = idx | 0, i1 = Math.min(lut.length - 1, i0 + 1);
        const mag = (lut[i0] + (lut[i1] - lut[i0]) * (idx - i0)) * bezelShare;
        let gx = f.nx, gy = f.ny;
        if (depthEffect > 0) {
          const cl = Math.hypot(rx, ry) || 1;
          gx += (rx / cl) * depthEffect; gy += (ry / cl) * depthEffect;
          const gl = Math.hypot(gx, gy) || 1; gx /= gl; gy /= gl;
        }
        dx += -gx * mag; dy += -gy * mag;
      }
      const dPx = dx * maxShift, dyPx = dy * maxShift;
      if (dispScale > 0.004) {
        let aR = 0, aG = 0, aB = 0, wR = 0, wG = 0, wB = 0;
        for (let k = 0; k < 31; k++) {
          const lam = 400 + k * 10;
          const rel = (1 / (lam * lam) - 1 / (550 * 550)) / (1 / (450 * 450) - 1 / (550 * 550));
          const mult = 1 - rel * dispScale;
          const s = sampleBilinear(bg, W, H, x + dPx * mult, y + dyPx * mult);
          const wr = Math.exp(-0.5 * ((lam - 605) / 48) ** 2);
          const wg = Math.exp(-0.5 * ((lam - 540) / 44) ** 2);
          const wb = Math.exp(-0.5 * ((lam - 455) / 36) ** 2);
          aR += s[0] * wr; aG += s[1] * wg; aB += s[2] * wb;
          wR += wr; wG += wg; wB += wb;
        }
        refract[p] = aR / wR; refract[p + 1] = aG / wG; refract[p + 2] = aB / wB;
      } else {
        const s = sampleBilinear(bg, W, H, x + dPx, y + dyPx);
        refract[p] = s[0]; refract[p + 1] = s[1]; refract[p + 2] = s[2];
      }
    }
  }

  // Step 2: Uniform continuous frost blur (no concentric dark-trench seam!)
  const blurred = gaussianBlurFloat(refract, W, H, effBlur * 0.5);

  // Step 3: Uniform Apple Quadratic Tone Curve + Vibrancy Saturation + Subtle Rim Specular & Dark Hairline
  const gamma = o.dark ? 0.80 : 1.40;
  const lift = o.dark ? 30 / 255 : 128 / 255;
  const gain = o.dark ? 0.68 : 0.55;
  const curve = o.dark ? 0.36 : 0.06;
  const toneCh = (x) => {
    const L = Math.pow(clamp(x, 0, 1), gamma);
    const mapped = clamp(lift + L * (gain - curve * L), 0, 1);
    return lerp(x, mapped, toneW);
  };
  const out = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p4 = (y * W + x) * 4, p3 = (y * W + x) * 3;
      const rx = x + 0.5 - cx, ry = y + 0.5 - cy;
      const f = oracleCornerField(rx, ry, hw, hh, scene.r, o.bezel, o.cornerS);
      const cov = 1 - smoothstep(-0.8, 0.8, f.d);
      const bgR = bg[p4] / 255, bgG = bg[p4 + 1] / 255, bgB = bg[p4 + 2] / 255;
      if (cov <= 0.001) {
        // Subtle outer iOS 27 hairline AA
        const dark = simpsonRimCoverage(f.d, 0.85, 1.0) * 0.22 * (1 - 0.35 * Math.abs(f.nx * lx + f.ny * ly));
        out[p4] = Math.round(clamp(bgR * (1 - dark), 0, 1) * 255);
        out[p4 + 1] = Math.round(clamp(bgG * (1 - dark), 0, 1) * 255);
        out[p4 + 2] = Math.round(clamp(bgB * (1 - dark), 0, 1) * 255);
        out[p4 + 3] = 255;
        continue;
      }
      let r = blurred[p3], g = blurred[p3 + 1], b = blurred[p3 + 2];
      if (toneW > 0.02) {
        r = toneCh(r); g = toneCh(g); b = toneCh(b);
      }
      if (Math.abs(satVal - 1) > 0.02) {
        const l = luma709(r, g, b);
        r = clamp(l + (r - l) * satVal, 0, 1);
        g = clamp(l + (g - l) * satVal, 0, 1);
        b = clamp(l + (b - l) * satVal, 0, 1);
      }
      // Subtle material tint layer
      const ta = o.tint[3];
      r = lerp(r, o.tint[0] / 255, ta);
      g = lerp(g, o.tint[1] / 255, ta);
      b = lerp(b, o.tint[2] / 255, ta);

      // Ambient-modulated cos^6 dual-arc rim specular + ultra-subtle SHADE=0.019
      const depth = Math.max(-f.d, 0);
      const facing = f.nx * lx + f.ny * ly;
      const front = facing > 0 ? Math.pow(facing, 6) : 0;
      const back = facing < 0 ? Math.pow(-facing, 6) : 0;
      const lobe = front + 0.45 * back;
      const rimStrength = lerp(0.37, 0.95, smoothstep(0.15, 0.45, luma709(bgR, bgG, bgB)));
      const shade = 0.019 * Math.max(facing, 0) * smoothstep(0, 5, depth) * (1 - smoothstep(5, 16, depth));
      r *= 1 - shade; g *= 1 - shade; b *= 1 - shade;

      const rawBevel = simpsonRimCoverage(-f.d, 1.05, 1.0);
      const rimAlpha = clamp(rimStrength * (0.30 + 0.70 * lobe) * rawBevel, 0, 1);
      const hr = lerp(bgR, 1.0, 0.75 + (back > 0.05 ? 0.08 * back : 0));
      const hg = lerp(bgG, 1.0, 0.75);
      const hb = lerp(bgB, 1.0, 0.75 - (back > 0.05 ? 0.08 * back : 0));
      r = lerp(r, hr, rimAlpha); g = lerp(g, hg, rimAlpha); b = lerp(b, hb, rimAlpha);

      // iOS 27 dark edge underneath highlight
      const darkRim = simpsonRimCoverage(f.d, 0.85, 1.0) * 0.22 * (1 - 0.35 * Math.abs(facing));
      r *= 1 - darkRim; g *= 1 - darkRim; b *= 1 - darkRim;

      out[p4] = Math.round(clamp(lerp(bgR, r, cov), 0, 1) * 255);
      out[p4 + 1] = Math.round(clamp(lerp(bgG, g, cov), 0, 1) * 255);
      out[p4 + 2] = Math.round(clamp(lerp(bgB, b, cov), 0, 1) * 255);
      out[p4 + 3] = 255;
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Image-Space Perceptual Metrics
// ---------------------------------------------------------------------------
function computeMetrics(ref, cur, w, h, scene) {
  const x0 = Math.max(0, scene.elX - 4), y0 = Math.max(0, scene.elY - 4);
  const x1 = Math.min(w, scene.elX + scene.elW + 4), y1 = Math.min(h, scene.elY + scene.elH + 4);
  const cw = x1 - x0, ch = y1 - y0;
  const refL = new Float64Array(cw * ch), curL = new Float64Array(cw * ch);
  let mse = 0, dESum = 0;
  const dEs = [];

  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const p = ((y + y0) * w + (x + x0)) * 4;
      const rr = ref[p] / 255, rg = ref[p + 1] / 255, rb = ref[p + 2] / 255;
      const cr = cur[p] / 255, cg = cur[p + 1] / 255, cb = cur[p + 2] / 255;
      refL[y * cw + x] = luma709(rr, rg, rb);
      curL[y * cw + x] = luma709(cr, cg, cb);
      mse += ((rr - cr) ** 2 + (rg - cg) ** 2 + (rb - cb) ** 2) / 3;
      const o1 = rgbToOklab(rr, rg, rb), o2 = rgbToOklab(cr, cg, cb);
      const dE = Math.hypot(o1[0] - o2[0], o1[1] - o2[1], o1[2] - o2[2]);
      dESum += dE; dEs.push(dE);
    }
  }
  const nPix = cw * ch;
  mse /= nPix;
  const psnrDb = mse > 1e-12 ? Math.min(99, 10 * Math.log10(1 / mse)) : 99;
  dEs.sort((a, b) => a - b);
  const meanDeltaEOk = dESum / nPix;
  const p95DeltaEOk = dEs[Math.min(dEs.length - 1, Math.floor(dEs.length * 0.95))];

  // Wang et al. (2004) SSIM over 11x11 Gaussian windows
  const C1 = 0.01 * 0.01, C2 = 0.03 * 0.03;
  const winR = 5;
  const gw = new Float64Array(11);
  let gsum = 0;
  for (let i = -winR; i <= winR; i++) { gw[i + winR] = Math.exp(-(i * i) / (2 * 1.5 * 1.5)); gsum += gw[i + winR]; }
  for (let i = 0; i < 11; i++) gw[i] /= gsum;
  let ssimSum = 0, ssimCnt = 0;
  for (let y = winR; y < ch - winR; y += 2) {
    for (let x = winR; x < cw - winR; x += 2) {
      let mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0;
      for (let dy = -winR; dy <= winR; dy++) {
        const wy = gw[dy + winR];
        for (let dx = -winR; dx <= winR; dx++) {
          const wt = wy * gw[dx + winR];
          const idx = (y + dy) * cw + (x + dx);
          const a = refL[idx], b = curL[idx];
          mx += a * wt; my += b * wt;
          sxx += a * a * wt; syy += b * b * wt; sxy += a * b * wt;
        }
      }
      const vx = Math.max(0, sxx - mx * mx), vy = Math.max(0, syy - my * my), vxy = sxy - mx * my;
      ssimSum += ((2 * mx * my + C1) * (2 * vxy + C2)) / ((mx * mx + my * my + C1) * (vx + vy + C2));
      ssimCnt++;
    }
  }
  const ssim = ssimCnt > 0 ? ssimSum / ssimCnt : 1;

  // 3-Scale MS-SSIM (Wang et al., Asilomar 2003)
  function ds2(src, sw, sh) {
    const nw = Math.max(12, Math.floor(sw / 2)), nh = Math.max(12, Math.floor(sh / 2));
    const dst = new Float64Array(nw * nh);
    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        dst[y * nw + x] = 0.25 * (src[2*y*sw + 2*x] + src[2*y*sw + 2*x+1] + src[(2*y+1)*sw + 2*x] + src[(2*y+1)*sw + 2*x+1]);
      }
    }
    return { arr: dst, w: nw, h: nh };
  }
  function csScale(a, b, sw, sh) {
    const r = 3, step = 2;
    let lSum = 0, csSum = 0, cnt = 0;
    for (let y = r; y < sh - r; y += step) {
      for (let x = r; x < sw - r; x += step) {
        let mx = 0, my = 0, sxx = 0, syy = 0, sxy = 0, n = 0;
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
          const i = (y + dy) * sw + (x + dx);
          mx += a[i]; my += b[i]; sxx += a[i]*a[i]; syy += b[i]*b[i]; sxy += a[i]*b[i]; n++;
        }
        mx /= n; my /= n;
        const vx = Math.max(0, sxx/n - mx*mx), vy = Math.max(0, syy/n - my*my), vxy = sxy/n - mx*my;
        lSum += (2*mx*my + C1) / (mx*mx + my*my + C1);
        csSum += (2*vxy + C2) / (vx + vy + C2);
        cnt++;
      }
    }
    return { l: cnt ? lSum / cnt : 1, cs: cnt ? csSum / cnt : 1 };
  }
  const sc1 = csScale(refL, curL, cw, ch);
  const d2r = ds2(refL, cw, ch), d2c = ds2(curL, cw, ch);
  const sc2 = csScale(d2r.arr, d2c.arr, d2r.w, d2r.h);
  const d3r = ds2(d2r.arr, d2r.w, d2r.h), d3c = ds2(d2c.arr, d2c.w, d2c.h);
  const sc3 = csScale(d3r.arr, d3c.arr, d3r.w, d3r.h);
  const msSsim = Math.pow(Math.max(1e-4, sc1.cs), 0.2856 / 0.6305)
    * Math.pow(Math.max(1e-4, sc2.cs), 0.3001 / 0.6305)
    * Math.pow(Math.max(1e-4, sc3.l * sc3.cs), 0.0448 / 0.6305);

  // FLIP-inspired edge/gradient discrepancy
  let edgeSum = 0, edgeCnt = 0;
  for (let y = 1; y < ch - 1; y++) {
    for (let x = 1; x < cw - 1; x++) {
      const gx1 = refL[y * cw + x + 1] - refL[y * cw + x - 1], gy1 = refL[(y + 1) * cw + x] - refL[(y - 1) * cw + x];
      const gx2 = curL[y * cw + x + 1] - curL[y * cw + x - 1], gy2 = curL[(y + 1) * cw + x] - curL[(y - 1) * cw + x];
      edgeSum += Math.min(1, Math.hypot(gx1 - gx2, gy1 - gy2));
      edgeCnt++;
    }
  }
  const flipEdgeErr = edgeCnt > 0 ? edgeSum / edgeCnt : 0;

  // Rim 1D profile L1 error across outer 12px along key-light direction (top & left edge midpoints)
  let rimSum = 0, rimCnt = 0;
  const midX = Math.floor(scene.elX + scene.elW * 0.5);
  for (let d = 0; d < 12; d++) {
    const yy = scene.elY + d;
    const p = (yy * w + midX) * 4;
    const l1 = luma709(ref[p] / 255, ref[p + 1] / 255, ref[p + 2] / 255);
    const l2 = luma709(cur[p] / 255, cur[p + 1] / 255, cur[p + 2] / 255);
    rimSum += Math.abs(l1 - l2); rimCnt++;
  }
  const rimL1 = rimSum / Math.max(1, rimCnt);

  // Seam Spike: max |d²L/dy²| in the interior bevel-to-core band [4..22px] compared to Oracle
  let seamSpike = 0;
  for (let d = 4; d < Math.min(22, Math.floor(scene.elH * 0.45)); d++) {
    const yy = scene.elY + d;
    const lAt = (buf, ry) => { const p = (ry * w + midX) * 4; return luma709(buf[p] / 255, buf[p + 1] / 255, buf[p + 2] / 255); };
    const d2Cur = Math.abs(lAt(cur, yy + 1) - 2 * lAt(cur, yy) + lAt(cur, yy - 1));
    const d2Ref = Math.abs(lAt(ref, yy + 1) - 2 * lAt(ref, yy) + lAt(ref, yy - 1));
    seamSpike = Math.max(seamSpike, Math.max(0, d2Cur - d2Ref));
  }

  return {
    ssim: +ssim.toFixed(4),
    msSsim: +clamp(msSsim, 0, 1).toFixed(4),
    psnrDb: +psnrDb.toFixed(2),
    meanDeltaEOk: +meanDeltaEOk.toFixed(4),
    p95DeltaEOk: +p95DeltaEOk.toFixed(4),
    flipEdgeErr: +flipEdgeErr.toFixed(4),
    rimL1: +rimL1.toFixed(4),
    seamSpike: +seamSpike.toFixed(4)
  };
}

function makeTriptych(ref, cur, w, h) {
  const tw = w * 3;
  const out = new Uint8Array(tw * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4;
      // Col 0: Oracle
      const d0 = (y * tw + x) * 4;
      out[d0] = ref[si]; out[d0 + 1] = ref[si + 1]; out[d0 + 2] = ref[si + 2]; out[d0 + 3] = 255;
      // Col 1: Live Edge
      const d1 = (y * tw + (x + w)) * 4;
      out[d1] = cur[si]; out[d1 + 1] = cur[si + 1]; out[d1 + 2] = cur[si + 2]; out[d1 + 3] = 255;
      // Col 2: 5x Amplified Residual Error Heatmap (inferno-like)
      const err = Math.min(1, 5 * Math.hypot(ref[si] - cur[si], ref[si + 1] - cur[si + 1], ref[si + 2] - cur[si + 2]) / (255 * Math.sqrt(3)));
      const d2 = (y * tw + (x + w * 2)) * 4;
      out[d2] = Math.round(clamp(err * 2.2, 0, 1) * 255);
      out[d2 + 1] = Math.round(clamp(err < 0.5 ? err * 0.6 : (err - 0.5) * 2.0, 0, 1) * 255);
      out[d2 + 2] = Math.round(clamp(err < 0.35 ? 0.15 + err * 1.8 : 0.78 - (err - 0.35) * 1.2, 0, 1) * 255);
      out[d2 + 3] = 255;
    }
  }
  return encodePNG(tw, h, out);
}

// ---------------------------------------------------------------------------
// Harness Server & Playwright Runner
// ---------------------------------------------------------------------------
function startServer(bgDataUrls, overridePresets, activeScenes) {
  const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json' };
  const server = http.createServer((req, res) => {
    const u = (req.url || '/').split('?')[0];
    if (u === '/harness.html') {
      const blocks = activeScenes.map((s) => {
        const extra = Object.entries(s.extraAttrs || {}).map(([k, v]) => `${k}="${v}"`).join(' ');
        const borderR = s.r;
        const themeCls = s.theme === 'light' ? 'lgk-light' : '';
        const presetCls = s.preset === 'lens' ? 'lgk-lens' : (s.preset === 'regular' ? 'lgk-regular' : (s.preset === 'card' ? 'lgk-card' : (s.preset === 'dock' ? 'lgk-dock' : 'lgk-pill lgk-clear')));
        return `<div class="scene" id="scene-${s.id}" data-theme="${s.theme}" style="width:${s.canvasW}px;height:${s.canvasH}px;background:url('${bgDataUrls[s.id]}') 0 0/100% 100% no-repeat;">
          <div class="glass ${presetCls} ${themeCls}" id="el-${s.id}" data-liquid-glass="${s.preset}" data-lg-theme="${s.theme}" data-lg-interactive="0" ${extra}
               style="position:absolute;left:${s.elX}px;top:${s.elY}px;width:${s.elW}px;height:${s.elH}px;border-radius:${borderR}px;box-shadow:none;margin:0;padding:0;border:0;box-sizing:border-box;"></div>
        </div>`;
      }).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html><head><meta charset="utf-8">
        <link rel="stylesheet" href="/dist/liquid-glass-kit.css">
        <style>html,body{margin:0;padding:0;background:#000;overflow-x:hidden;} .scene{position:relative;overflow:hidden;margin:0 0 12px 0;}</style>
      </head><body>
        ${blocks}
        <script src="/dist/liquid-glass-kit.js"></script>
        <script>
          window.__overridePresets = ${JSON.stringify(overridePresets || null)};
          if (window.__overridePresets && window.LiquidGlassKit) {
            Object.keys(window.__overridePresets).forEach(function (k) {
              if (LiquidGlassKit.PRESETS[k]) Object.assign(LiquidGlassKit.PRESETS[k], window.__overridePresets[k]);
            });
          }
          if (window.LiquidGlassKit) {
            LiquidGlassKit.setClarity(0.42);
            LiquidGlassKit.setQuality('high');
            LiquidGlassKit.setWideGamutSafe(false);
            LiquidGlassKit.refreshAll(true);
          }
        </script>
      </body></html>`);
      return;
    }
    const fp = path.join(KIT_DIR, u.replace(/^\/+/, ''));
    if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
      res.writeHead(200, { 'Content-Type': mime[path.extname(fp)] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp));
      return;
    }
    res.writeHead(404); res.end('Not found');
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port })));
}

async function evaluate({ round = 0, suite = 'v4', overridePresets = null, quiet = false, skipTriptych = false } = {}) {
  const outDir = suite === 'v5' ? OUT_DIR_V5 : OUT_DIR_V4;
  const activeScenes = suite === 'v5' ? SCENES : SCENES.filter((s) => s.suite !== 'v5');
  fs.mkdirSync(outDir, { recursive: true });
  const bgs = {}, bgDataUrls = {}, oracles = {};
  for (const s of activeScenes) {
    bgs[s.id] = buildSceneBgBuffer(s);
    const png = encodePNG(s.canvasW, s.canvasH, bgs[s.id]);
    bgDataUrls[s.id] = 'data:image/png;base64,' + png.toString('base64');
    oracles[s.id] = renderOracleScene(s, bgs[s.id]);
  }

  const { server, port } = await startServer(bgDataUrls, overridePresets, activeScenes);
  const url = `http://127.0.0.1:${port}/harness.html`;
  const browser = await chromium.launch(resolveChromiumLaunch());
  const results = {};
  let version = 'unknown';

  try {
    // Desktop Windows Edge pass
    const ctxWin = await browser.newContext({ viewport: { width: 800, height: 1100 }, deviceScaleFactor: 1 });
    const pageWin = await ctxWin.newPage();
    const errsWin = [];
    pageWin.on('pageerror', (e) => errsWin.push(e.message));
    await pageWin.goto(url, { waitUntil: 'networkidle' });
    await pageWin.waitForTimeout(450);
    await pageWin.evaluate(() => {
      LiquidGlassKit.setPlatformProfile('windows-balanced');
      LiquidGlassKit.refreshAll(true);
    });
    await pageWin.waitForTimeout(250);
    version = await pageWin.evaluate(() => LiquidGlassKit.version);

    for (const s of activeScenes.filter((x) => x.platform === 'windows')) {
      const shotBuf = await pageWin.locator(`#scene-${s.id}`).screenshot({ type: 'png' });
      const liveImg = downsampleBox(decodePNG(shotBuf), s.canvasW, s.canvasH);
      const metrics = computeMetrics(oracles[s.id], liveImg.data, s.canvasW, s.canvasH, s);
      metrics.consoleErrors = errsWin.length;
      results[s.id] = metrics;
      if (!skipTriptych) {
        fs.writeFileSync(path.join(outDir, `round${round}-${s.id}.png`), makeTriptych(oracles[s.id], liveImg.data, s.canvasW, s.canvasH));
      }
    }
    await ctxWin.close();

    // Android TBDR emulation pass (S4: 412x915 @ 3x)
    const ctxAnd = await browser.newContext({
      viewport: { width: 412, height: 915 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36'
    });
    const pageAnd = await ctxAnd.newPage();
    const errsAnd = [];
    pageAnd.on('pageerror', (e) => errsAnd.push(e.message));
    await pageAnd.goto(url, { waitUntil: 'networkidle' });
    await pageAnd.waitForTimeout(450);
    const andStats = await pageAnd.evaluate(() => ({
      stats: LiquidGlassKit.getStats(),
      dispCount: document.querySelectorAll('#lgk-svg-defs feDisplacementMap').length
    }));
    const s4 = activeScenes.find((x) => x.platform === 'android');
    const shotAnd = await pageAnd.locator(`#scene-${s4.id}`).screenshot({ type: 'png' });
    const liveAnd = downsampleBox(decodePNG(shotAnd), s4.canvasW, s4.canvasH);
    const m4 = computeMetrics(oracles[s4.id], liveAnd.data, s4.canvasW, s4.canvasH, s4);
    m4.detectedPlatform = andStats.stats.platform;
    m4.totalDispMaps = andStats.dispCount;
    m4.consoleErrors = errsAnd.length;
    results[s4.id] = m4;
    if (!skipTriptych) {
      fs.writeFileSync(path.join(outDir, `round${round}-${s4.id}.png`), makeTriptych(oracles[s4.id], liveAnd.data, s4.canvasW, s4.canvasH));
    }
    await ctxAnd.close();
  } finally {
    await browser.close();
    server.close();
  }

  const winIds = activeScenes.filter((x) => x.platform === 'windows').map((x) => x.id);
  const avg = (k) => +(winIds.reduce((a, id) => a + results[id][k], 0) / winIds.length).toFixed(4);
  const summary = {
    round,
    suite,
    version,
    timestamp: new Date().toISOString(),
    windowsMean: {
      ssim: avg('ssim'),
      msSsim: avg('msSsim'),
      psnrDb: +(winIds.reduce((a, id) => a + results[id].psnrDb, 0) / winIds.length).toFixed(2),
      meanDeltaEOk: avg('meanDeltaEOk'),
      p95DeltaEOk: avg('p95DeltaEOk'),
      flipEdgeErr: avg('flipEdgeErr'),
      rimL1: avg('rimL1'),
      seamSpike: avg('seamSpike')
    },
    scenes: results
  };
  if (!skipTriptych) {
    fs.writeFileSync(path.join(outDir, `round${round}-metrics.json`), JSON.stringify(summary, null, 2));
  }
  if (!quiet) console.log(JSON.stringify(summary, null, 2));
  return summary;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const ri = args.indexOf('--round');
  const round = ri !== -1 ? parseInt(args[ri + 1], 10) : 0;
  const si = args.indexOf('--suite');
  const suite = si !== -1 ? args[si + 1] : 'v4';
  const pi = args.indexOf('--presets-file');
  const overridePresets = pi !== -1 ? JSON.parse(fs.readFileSync(args[pi + 1], 'utf8')) : null;
  evaluate({ round, suite, overridePresets }).catch((e) => { console.error(e); process.exit(1); });
} else {
  module.exports = { evaluate, SCENES };
}

'use strict';
/**
 * external-ground-truth-eval.cjs
 * Objective External Ground-Truth Image Evaluator (sRGB 8-bit RGB/RGBA non-interlaced PNG).
 *
 * Usage:
 *   node scripts/external-ground-truth-eval.cjs <reference.png> <candidate.png> [out-oklab-triptych.png]
 *
 * Computes Wang et al. (2004) 11x11 Gaussian SSIM, PSNR, Oklab DeltaE_OK (mean & p95),
 * checks PNG color-profile chunks (iCCP / cICP) to warn if Display P3 screenshots require
 * conversion to sRGB before evaluation, and optionally emits a 5x Oklab DeltaE_OK heatmap.
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  CRC_TABLE[i] = c >>> 0;
}
function crc32(buf) { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
function chunk(type, data) {
  const b = Buffer.alloc(12 + data.length);
  b.writeUInt32BE(data.length, 0); b.write(type, 4, 4, 'ascii'); data.copy(b, 8);
  b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
  return b;
}
function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    for (let x = 0; x < w * 4; x++) raw[y * (w * 4 + 1) + 1 + x] = rgba[y * w * 4 + x];
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function decodePNG(png) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (png.length < 24 || !png.subarray(0, 8).equals(sig)) throw new Error('Invalid PNG file signature.');
  let off = 8, w = 0, h = 0, bitDepth = 8, colorType = 6, interlace = 0, idat = [];
  let iccProfileName = null, hasCicp = false;
  while (off + 8 <= png.length) {
    const len = png.readUInt32BE(off), type = png.toString('ascii', off + 4, off + 8), data = png.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      bitDepth = data[8]; colorType = data[9]; interlace = data[12];
      if (bitDepth !== 8 || (colorType !== 2 && colorType !== 6) || interlace !== 0) {
        throw new Error(`Unsupported PNG format (requires 8-bit RGB/RGBA non-interlaced): bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace}`);
      }
    } else if (type === 'iCCP') {
      const nul = data.indexOf(0);
      iccProfileName = data.subarray(0, nul > 0 ? nul : Math.min(32, data.length)).toString('ascii');
    } else if (type === 'cICP') {
      hasCicp = true;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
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
    for (let x = 0; x < w; x++) { const s = x * bpp, d = (y * w + x) * 4; img[d] = cur[s]; img[d+1] = cur[s+1]; img[d+2] = cur[s+2]; img[d+3] = 255; }
    prev.set(cur);
  }
  return { w, h, data: img, iccProfileName, hasCicp };
}

const srgbToLin = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
function rgbToOklab(r, g, b) {
  const lr = srgbToLin(r), lg = srgbToLin(g), lb = srgbToLin(b);
  const l = Math.cbrt(Math.max(0, 0.4122214708*lr + 0.5363325363*lg + 0.0514459929*lb));
  const m = Math.cbrt(Math.max(0, 0.2119034982*lr + 0.6806995451*lg + 0.1073969566*lb));
  const s = Math.cbrt(Math.max(0, 0.0883024619*lr + 0.2817188376*lg + 0.6299787005*lb));
  return [0.2104542553*l + 0.7936177850*m - 0.0040720468*s, 1.9779984951*l - 2.4285922050*m + 0.4505937099*s, 0.0259040371*l + 0.7827717662*m - 0.8086757660*s];
}

function evaluateExternalPair(refPngPath, candPngPath, outHeatmapPath) {
  const a = decodePNG(fs.readFileSync(refPngPath));
  const b = decodePNG(fs.readFileSync(candPngPath));
  if (a.w !== b.w || a.h !== b.h) {
    throw new Error(`Dimension mismatch: ref=${a.w}x${a.h} vs cand=${b.w}x${b.h}. Align both PNGs first.`);
  }
  if (a.w < 11 || a.h < 11) {
    throw new Error(`Image too small for 11x11 Gaussian SSIM: ${a.w}x${a.h} (minimum 11x11).`);
  }
  const warnings = [];
  if ((a.iccProfileName && /p3/i.test(a.iccProfileName)) || a.hasCicp) {
    warnings.push(`Reference PNG carries wide-gamut color profile (${a.iccProfileName || 'cICP'}); convert both inputs to sRGB before interpreting Oklab DeltaE_OK.`);
  }
  if ((b.iccProfileName && /p3/i.test(b.iccProfileName)) || b.hasCicp) {
    warnings.push(`Candidate PNG carries wide-gamut color profile (${b.iccProfileName || 'cICP'}); convert both inputs to sRGB before interpreting Oklab DeltaE_OK.`);
  }

  const w = a.w, h = a.h, n = w * h;
  const la = new Float64Array(n), lb = new Float64Array(n), dEs = new Float64Array(n);
  let mse = 0, dESum = 0;
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const ar = a.data[p]/255, ag = a.data[p+1]/255, ab = a.data[p+2]/255;
    const br = b.data[p]/255, bg = b.data[p+1]/255, bb = b.data[p+2]/255;
    la[i] = luma(ar, ag, ab); lb[i] = luma(br, bg, bb);
    mse += ((ar - br)**2 + (ag - bg)**2 + (ab - bb)**2) / 3;
    const o1 = rgbToOklab(ar, ag, ab), o2 = rgbToOklab(br, bg, bb);
    const de = Math.hypot(o1[0]-o2[0], o1[1]-o2[1], o1[2]-o2[2]);
    dEs[i] = de; dESum += de;
  }
  mse /= n;
  const psnrDb = mse > 1e-12 ? +(10 * Math.log10(1 / mse)).toFixed(2) : 99;
  const sortedDE = Float64Array.from(dEs).sort();

  // True 11x11 Gaussian SSIM (Wang et al., IEEE TIP 2004, sigma = 1.5)
  const C1 = 0.0001, C2 = 0.0009, winR = 5;
  const gw = new Float64Array(11);
  let gsum = 0;
  for (let i = -winR; i <= winR; i++) { gw[i + winR] = Math.exp(-(i * i) / (2 * 1.5 * 1.5)); gsum += gw[i + winR]; }
  for (let i = 0; i < 11; i++) gw[i] /= gsum;
  let ssimSum = 0, cnt = 0;
  for (let y = winR; y < h - winR; y += 2) for (let x = winR; x < w - winR; x += 2) {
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
    ssimSum += ((2*mx*my + C1) * (2*vxy + C2)) / ((mx*mx + my*my + C1) * (vx + vy + C2));
    cnt++;
  }

  if (outHeatmapPath) {
    const out = new Uint8Array(w * 3 * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const idx = y * w + x, si = idx * 4;
      const d0 = (y * w * 3 + x) * 4, d1 = (y * w * 3 + x + w) * 4, d2 = (y * w * 3 + x + w * 2) * 4;
      out[d0]=a.data[si]; out[d0+1]=a.data[si+1]; out[d0+2]=a.data[si+2]; out[d0+3]=255;
      out[d1]=b.data[si]; out[d1+1]=b.data[si+1]; out[d1+2]=b.data[si+2]; out[d1+3]=255;
      // 5x amplified Oklab DeltaE_OK heatmap (saturated at DeltaE_OK = 0.20)
      const err = Math.min(1, dEs[idx] * 5.0);
      out[d2] = Math.round(Math.min(1, err * 2.2) * 255);
      out[d2+1] = Math.round(Math.max(0, Math.min(1, err < 0.5 ? err * 0.6 : (err - 0.5) * 2)) * 255);
      out[d2+2] = Math.round(Math.max(0, Math.min(1, err < 0.35 ? 0.15 + err * 1.8 : 0.78 - (err - 0.35) * 1.2)) * 255);
      out[d2+3] = 255;
    }
    fs.mkdirSync(path.dirname(path.resolve(outHeatmapPath)), { recursive: true });
    fs.writeFileSync(outHeatmapPath, encodePNG(w * 3, h, out));
  }
  return {
    dimensions: `${w}x${h}`,
    ssim: +(ssimSum / Math.max(1, cnt)).toFixed(4),
    psnrDb,
    meanDeltaEOk: +(dESum / n).toFixed(4),
    p95DeltaEOk: +sortedDE[Math.min(n - 1, Math.floor(n * 0.95))].toFixed(4),
    warnings
  };
}

if (require.main === module) {
  const [refPath, candPath, outHeat] = process.argv.slice(2);
  if (!refPath || !candPath) {
    console.error('Usage: node scripts/external-ground-truth-eval.cjs <ref.png> <candidate.png> [out-oklab-triptych.png]');
    process.exit(1);
  }
  console.log(JSON.stringify(evaluateExternalPair(refPath, candPath, outHeat), null, 2));
}

module.exports = { evaluateExternalPair };

/*! liquid-glass-kit v8.0.0 | Single-Kernel Optical Engine | MIT */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.LiquidGlassKit = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const VERSION = '8.0.0';
  const APPLE_SMOOTHING = 0.528665;
  const NEUTRAL_BIAS = 128 / 255;
  const LRU_LIMIT = 64;
  const MAX_DISP_PX = 2048;

  const PALETTES_RAW = {"giverny":["monet",0.13,"#eef4f1","#182b26","#3d6b5e","#1d2624","#e8f1ee","#7fb3a3"],"rouen":["monet",0.12,"#f4efe8","#2b241d","#7c6551","#24211e","#f1ebe3","#bfa38a"],"etretat":["monet",0.12,"#edf2f5","#1c2831","#4b697d","#1e2429","#e7eef2","#88a9bf"],"venice":["monet",0.14,"#eef2f0","#1b2928","#3b6b68","#1f2526","#eaf0ee","#84b5b0"],"argenteuil":["monet",0.13,"#edf3f7","#1a2733","#3e6485","#1d232a","#e8eff5","#7ea8cc"],"poppies":["monet",0.14,"#f5efec","#2e1e1a","#8f4a3c","#261f1d","#f2eae6","#c98577"],"poplars":["monet",0.13,"#f3f0e6","#2b2619","#7a6838","#24221c","#f0ece1","#bfa96b"],"morandi-sage":["morandi",0.08,"#eff1ee","#232924","#5c695e","#222523","#e8ebe7","#95a397"],"morandi-clay":["morandi",0.08,"#f2eeec","#2c2320","#7d645c","#262221","#ede8e6","#b39991"],"morandi-oat":["morandi",0.07,"#f3f1ec","#2a2722","#756d5e","#252420","#eeece6","#aba291"],"morandi-slate":["morandi",0.08,"#eef0f2","#22272c","#586673","#212428","#e8ebee","#909fae"],"vermeer":["classical",0.13,"#edf0f5","#192230","#34507a","#1c212b","#e9edf3","#7d9bc7"],"turner-mist":["classical",0.09,"#f1f2f3","#232629","#5c656e","#222426","#eceeef","#99a3ad"],"hammershoi":["classical",0.06,"#f0f0ee","#252523","#61615c","#232322","#ebebea","#9e9e98"],"celadon":["song-wabi",0.09,"#edf3f2","#1d2b2a","#4e706e","#1e2525","#e7efef","#89adaa"],"sumi":["song-wabi",0.05,"#f2f1ed","#1f1f1d","#52524d","#20201e","#ecebe6","#9c9b94"],"alabaster":["song-wabi",0.06,"#f5f4f0","#262521","#6e6b62","#242320","#f0efe9","#a8a599"],"kintsugi":["song-wabi",0.1,"#f2efe9","#29231a","#7d6435","#22201c","#efeae1","#bfa369"],"fluent":["architectural",0.08,"#eff2f6","#1e252e","#466282","#1f2329","#e9edf2","#84a1c2"],"travertine":["architectural",0.08,"#f3f0ea","#2a251f","#786958","#25221e","#eeebe4","#b0a08d"],"graphite":["architectural",0.05,"#eff0f2","#1e2024","#525863","#1e2024","#eaecf0","#949ba8"],"verdigris":["architectural",0.1,"#ecf3f1","#1a2b27","#3f7065","#1d2624","#e6efed","#7eb0a5"],"champagne":["architectural",0.08,"#f4f1eb","#2b261e","#7a6c56","#25221d","#efeae3","#b5a58d"],"fjord":["nordic-classic",0.11,"#ecf2f3","#1a292b","#3d696e","#1d2526","#e6eeef","#7ea9ad"],"glacial":["nordic-classic",0.1,"#edf3f6","#1a2730","#426a82","#1d2429","#e7eff4","#82abc4"],"twilight":["nordic-classic",0.12,"#f0eef5","#241e30","#5d4d7d","#211e29","#eceaf2","#9e8ec2"],"botanical":["nordic-classic",0.11,"#eef3ee","#1d2b1f","#476e4d","#1e251f","#e8efe8","#85ad8b"],"amber":["nordic-classic",0.12,"#f5f0e8","#2e2318","#855e34","#26211c","#f1ebe2","#c49b6c"],"sakura":["nordic-classic",0.11,"#f5eff1","#2e1f24","#855263","#261f22","#f1e9ec","#c28c9e"],"obsidian":["nordic-classic",0.05,"#eef0f2","#1b1e22","#4c545e","#1c1f24","#e8ebef","#8d96a3"]};
  const PRESETS_RAW = {"pill":["optical","P1",12,0.45,0.02,"circle",999],"clear":["optical","P2",6,0.55,0.025,"erf",20],"prism":["optical","P0",8,0.72,0.08,"circle",22],"lens":["optical","P0",4,0.8,0.06,"circle",999],"loupe":["optical","P0",2,0.88,0.05,"circle",999],"fab":["optical","P1",14,0.5,0.02,"circle",999],"toggle":["optical","P1",6,0.52,0.02,"circle",999],"slider":["optical","P1",6,0.5,0.02,"circle",999],"segmented":["optical","P1",10,0.42,0.018,"erf",14],"badge":["optical","P2",10,0.35,0.015,"erf",999],"tooltip":["optical","P2",12,0.32,0.015,"erf",10],"navbar":["frosted","P1",20,0.28,0.015,"erf",18],"tabdock":["frosted","P1",22,0.3,0.015,"erf",26],"dock":["frosted","P1",22,0.3,0.015,"erf",24],"regular":["frosted","P2",20,0.28,0.015,"erf",18],"music":["frosted","P1",24,0.32,0.018,"erf",24],"notification":["frosted","P2",20,0.26,0.012,"erf",18],"sheet":["frosted","P0",28,0.24,0.012,"erf",28],"popover":["frosted","P0",22,0.28,0.015,"erf",18],"search":["frosted","P0",18,0.26,0.012,"erf",999],"command":["frosted","P0",26,0.22,0.01,"erf",20],"modal":["frosted","P0",30,0.2,0.01,"erf",24],"drawer":["frosted","P0",26,0.22,0.01,"erf",20],"chatbar":["frosted","P1",22,0.24,0.012,"erf",24],"banner":["frosted","P2",18,0.22,0.01,"erf",16],"window":["frosted","P1",26,0.24,0.012,"erf",20],"lower-third":["frosted","P0",18,0.28,0.015,"erf",16],"title-card":["frosted","P0",20,0.34,0.02,"erf",24],"kinetic-badge":["frosted","P0",14,0.36,0.02,"circle",999],"glass-wipe":["frosted","P0",16,0.4,0.022,"erf",0],"mica":["mica","P2",36,0.1,0.005,"erf",18],"sidebar":["mica","P1",32,0.14,0.008,"erf",16],"card":["mica","P2",28,0.16,0.008,"erf",20],"tile":["mica","P2",26,0.16,0.008,"erf",16],"input":["mica","P2",16,0.1,0.005,"erf",12],"tablehead":["mica","P2",20,0.08,0.004,"erf",0]};

  // --- 1. Single-Kernel Mathematical Primitives (LiquidGlassKit.kernel) ---
  let _vClockTime = null;
  const virtualClock = {
    now: () => (_vClockTime !== null ? _vClockTime : (typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000)),
    seek: (t) => { _vClockTime = Number(t); return _vClockTime; },
    release: () => { _vClockTime = null; },
    isDeterministic: () => _vClockTime !== null
  };

  // Exact 3-domain closed-form analytical spring (underdamped / critical / overdamped)
  function createSpring(opts) {
    const o = opts || {};
    const stiffness = o.stiffness != null ? o.stiffness : 320;
    const mass = o.mass != null ? o.mass : 1;
    const zeta = o.dampingRatio != null ? o.dampingRatio : 0.84;
    const omega0 = Math.sqrt(stiffness / mass);
    const maxDt = o.maxDt != null ? o.maxDt : 0.033;
    let x0 = o.from != null ? o.from : 0;
    let target = o.to != null ? o.to : 1;
    let v0 = o.initialVelocity != null ? o.initialVelocity : 0;

    function evaluate(t) {
      const dt = Math.max(0, t);
      const dx = x0 - target;
      if (dt === 0) return { value: x0, velocity: v0, done: false };
      let pos, vel;
      if (zeta < 1 - 1e-6) {
        const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
        const env = Math.exp(-zeta * omega0 * dt);
        const c1 = dx;
        const c2 = (v0 + zeta * omega0 * dx) / omegaD;
        const cos = Math.cos(omegaD * dt);
        const sin = Math.sin(omegaD * dt);
        pos = target + env * (c1 * cos + c2 * sin);
        vel = env * ((-zeta * omega0 * c1 + omegaD * c2) * cos + (-zeta * omega0 * c2 - omegaD * c1) * sin);
      } else if (Math.abs(zeta - 1) <= 1e-6) {
        const env = Math.exp(-omega0 * dt);
        const c1 = dx;
        const c2 = v0 + omega0 * dx;
        pos = target + env * (c1 + c2 * dt);
        vel = env * (c2 - omega0 * (c1 + c2 * dt));
      } else {
        const s = Math.sqrt(zeta * zeta - 1);
        const r1 = -omega0 * (zeta - s);
        const r2 = -omega0 * (zeta + s);
        const c1 = (v0 - r2 * dx) / (r1 - r2);
        const c2 = dx - c1;
        const e1 = Math.exp(r1 * dt);
        const e2 = Math.exp(r2 * dt);
        pos = target + c1 * e1 + c2 * e2;
        vel = c1 * r1 * e1 + c2 * r2 * e2;
      }
      const done = Math.abs(pos - target) < 1e-4 && Math.abs(vel) < 1e-3;
      return { value: done ? target : pos, velocity: done ? 0 : vel, done };
    }

    return {
      evaluate,
      maxDt,
      retarget(newTo, currentVal, currentVel) {
        x0 = currentVal;
        v0 = currentVel || 0;
        target = newTo;
      }
    };
  }

  // C^2 Cubic Polynomial Smooth Minimum (Metaball liquid fusion)
  function sminCubic(a, b, k) {
    if (k <= 0) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * h * k * (1 / 6);
  }

  function sminCubicGrad(a, b, k) {
    if (k <= 0) return a < b ? [1, 0] : [0, 1];
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    const m = 0.5 * h * h;
    return a < b ? [1 - m, m] : [m, 1 - m];
  }

  // Fold-free convex refraction helper
  function refractionNoFold(uv, normal, strength) {
    const s = Math.min(Math.max(strength || 0, 0), 0.92);
    return [uv[0] - normal[0] * s * 0.12, uv[1] - normal[1] * s * 0.12];
  }

  // OKLCH -> sRGB with gamut clamping
  function oklchToSrgb(L, C, hDeg) {
    const hr = (hDeg * Math.PI) / 180;
    const a = C * Math.cos(hr);
    const b = C * Math.sin(hr);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    let r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
    let g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
    let bl = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
    const enc = (c) => {
      const cl = Math.min(1, Math.max(0, c));
      return Math.round((cl <= 0.0031308 ? 12.92 * cl : 1.055 * Math.pow(cl, 1 / 2.4) - 0.055) * 255);
    };
    return [enc(r), enc(g), enc(bl)];
  }

  function _srgbLin(c) {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  }

  function wcagContrastRatio(rgb1, rgb2) {
    const l1 = 0.2126 * _srgbLin(rgb1[0]) + 0.7152 * _srgbLin(rgb1[1]) + 0.0722 * _srgbLin(rgb1[2]);
    const l2 = 0.2126 * _srgbLin(rgb2[0]) + 0.7152 * _srgbLin(rgb2[1]) + 0.0722 * _srgbLin(rgb2[2]);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  }

  function ensureWCAGContrast(fgRgb, bgRgb, minRatio) {
    const target = minRatio || 4.5;
    if (wcagContrastRatio(fgRgb, bgRgb) >= target) return fgRgb.slice();
    const bgL = 0.2126 * _srgbLin(bgRgb[0]) + 0.7152 * _srgbLin(bgRgb[1]) + 0.0722 * _srgbLin(bgRgb[2]);
    const step = bgL > 0.35 ? -4 : 4;
    const cur = fgRgb.slice();
    for (let i = 0; i < 64 && wcagContrastRatio(cur, bgRgb) < target; i++) {
      cur[0] = Math.min(255, Math.max(0, cur[0] + step));
      cur[1] = Math.min(255, Math.max(0, cur[1] + step));
      cur[2] = Math.min(255, Math.max(0, cur[2] + step));
    }
    return cur;
  }

  // Shared Height-Bucketed (16px) + 80ms Trailing Debounce ResizeObserver Pool
  function createObserverPool() {
    const map = new Map();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver((entries) => {
        for (const e of entries) {
          const rec = map.get(e.target);
          if (!rec) continue;
          const hBucket = Math.round(e.contentRect.height / 16) * 16;
          const wBucket = Math.round(e.contentRect.width / 16) * 16;
          if (hBucket === rec.hb && wBucket === rec.wb) continue;
          rec.hb = hBucket; rec.wb = wBucket;
          clearTimeout(rec.timer);
          rec.timer = setTimeout(() => rec.cb(e.contentRect), 80);
        }
      });
    }
    return {
      observe(el, cb) {
        if (!ro || !el) return;
        map.set(el, { cb, hb: -1, wb: -1, timer: null });
        ro.observe(el);
      },
      unobserve(el) {
        const rec = map.get(el);
        if (rec) { clearTimeout(rec.timer); map.delete(el); }
        if (ro && el) ro.unobserve(el);
      }
    };
  }

  const kernel = Object.freeze({
    VERSION,
    APPLE_SMOOTHING,
    NEUTRAL_BIAS,
    createSpring,
    sminCubic,
    sminCubicGrad,
    refractionNoFold,
    oklchToSrgb,
    wcagContrastRatio,
    ensureWCAGContrast,
    virtualClock,
    createObserverPool
  });

  // --- 2. Four-Platform Strict Auto-Router ---
  function detectRuntimeTarget() {
    if (typeof window === 'undefined') return 'windows-chromium';
    const ua = (navigator.userAgent || '').toLowerCase();
    const isAndroid = ua.indexOf('android') !== -1;
    const isFile = window.location && window.location.protocol === 'file:';
    const isDesktopShell = !!(window.__TAURI__ || window.chrome && window.chrome.webview || (typeof process !== 'undefined' && process.versions && process.versions.electron));
    if (isAndroid) return 'android-chrome';
    if (isFile || isDesktopShell) return 'windows-local';
    return 'windows-chromium';
  }

  // --- 3. P0/P1/P2 Priority Budget & LRU-64 Zero-Active-Eviction Filter Cache ---
  const _mounted = new Map();
  const _filterCache = new Map(); // key -> { id, refCount, lastUsed }
  let _refractingCount = 0;
  let _filterSeq = 0;

  function _maxRefracting() {
    return detectRuntimeTarget() === 'android-chrome' ? 4 : 12;
  }

  function _evictLRU() {
    if (_filterCache.size <= LRU_LIMIT) return;
    let oldestKey = null, oldestTime = Infinity;
    for (const [k, v] of _filterCache.entries()) {
      if (v.refCount === 0 && v.lastUsed < oldestTime) {
        oldestTime = v.lastUsed;
        oldestKey = k;
      }
    }
    if (oldestKey !== null) {
      const entry = _filterCache.get(oldestKey);
      if (typeof document !== 'undefined') {
        const node = document.getElementById(entry.id);
        if (node && node.parentNode) node.parentNode.removeChild(node);
      }
      _filterCache.delete(oldestKey);
    }
  }

  function _ensureSvgRoot() {
    if (typeof document === 'undefined') return null;
    let svg = document.getElementById('lgk-v8-svg-defs');
    if (svg && svg.isConnected) return svg;
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'lgk-v8-svg-defs';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:fixed;width:0;height:0;pointer-events:none;overflow:hidden;';
    document.body.appendChild(svg);
    return svg;
  }

  // Generate 2K-aware bevel displacement map with 128/255 neutral bias
  function _buildDisplacementUrl(w, h, profile, strength) {
    if (typeof document === 'undefined') return '';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(32, Math.min(Math.round(w * dpr), MAX_DISP_PX));
    const ch = Math.max(32, Math.min(Math.round(h * dpr), MAX_DISP_PX));
    const scale = Math.min(1, 256 / Math.max(cw, ch)); // fast map generation, crisp bevel
    const rw = Math.max(32, Math.round(cw * scale));
    const rh = Math.max(32, Math.round(ch * scale));
    const canvas = document.createElement('canvas');
    canvas.width = rw; canvas.height = rh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const img = ctx.createImageData(rw, rh);
    const data = img.data;
    const bevel = Math.max(4, Math.min(rw, rh) * 0.16);
    for (let y = 0; y < rh; y++) {
      for (let x = 0; x < rw; x++) {
        const dx = Math.min(x, rw - 1 - x);
        const dy = Math.min(y, rh - 1 - y);
        const d = Math.min(dx, dy);
        let mag = 0;
        if (d < bevel) {
          const u = 1 - d / bevel;
          mag = profile === 'circle' ? Math.sqrt(Math.max(0, 1 - (1 - u) * (1 - u))) : (1 - Math.exp(-3.2 * u * u));
        }
        const nx = x < rw / 2 ? -1 : 1;
        const ny = y < rh / 2 ? -1 : 1;
        const off = (y * rw + x) * 4;
        data[off] = Math.round(128 + nx * mag * strength * 96);
        data[off + 1] = Math.round(128 + ny * mag * strength * 96);
        data[off + 2] = 128;
        data[off + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/png');
  }

  function _getOrCreateFilter(key, w, h, preset) {
    const existing = _filterCache.get(key);
    if (existing && typeof document !== 'undefined') {
      const node = document.getElementById(existing.id);
      if (node && node.isConnected) {
        existing.refCount++;
        existing.lastUsed = Date.now();
        return existing.id;
      }
    }
    const svg = _ensureSvgRoot();
    if (!svg) return null;
    const id = 'lgk-f-' + (++_filterSeq);
    const url = _buildDisplacementUrl(w, h, preset.profile, preset.strength);
    const ns = 'http://www.w3.org/2000/svg';
    const f = document.createElementNS(ns, 'filter');
    f.id = id;
    f.setAttribute('x', '-8%'); f.setAttribute('y', '-8%');
    f.setAttribute('width', '116%'); f.setAttribute('height', '116%');
    f.setAttribute('color-interpolation-filters', 'sRGB');
    const feImg = document.createElementNS(ns, 'feImage');
    feImg.setAttribute('href', url);
    feImg.setAttribute('result', 'disp');
    feImg.setAttribute('preserveAspectRatio', 'none');
    const feDisp = document.createElementNS(ns, 'feDisplacementMap');
    feDisp.setAttribute('in', 'SourceGraphic');
    feDisp.setAttribute('in2', 'disp');
    feDisp.setAttribute('scale', String(Math.round(preset.strength * 24)));
    feDisp.setAttribute('xChannelSelector', 'R');
    feDisp.setAttribute('yChannelSelector', 'G');
    feDisp.setAttribute('edgeMode', 'duplicate');
    f.appendChild(feImg);
    f.appendChild(feDisp);
    svg.appendChild(f);
    _filterCache.set(key, { id, refCount: 1, lastUsed: Date.now() });
    _evictLRU();
    return id;
  }

  function getPreset(name) {
    const p = PRESETS_RAW[name] || PRESETS_RAW.regular;
    return {
      name: PRESETS_RAW[name] ? name : 'regular',
      materialTier: p[0], priority: p[1], blur: p[2],
      strength: p[3], dispersion: p[4], profile: p[5], radius: p[6]
    };
  }

  function _isNestedGlass(el) {
    let p = el && el.parentElement;
    while (p) {
      if (p.hasAttribute('data-lgk-mounted')) return true;
      p = p.parentElement;
    }
    return false;
  }

  function mount(el, presetOrOpts) {
    if (!el) return null;
    const opts = typeof presetOrOpts === 'string' ? { preset: presetOrOpts } : (presetOrOpts || {});
    const preset = getPreset(opts.preset || 'regular');
    const nested = _isNestedGlass(el);
    const allowRefract = !nested && (preset.priority === 'P0' || _refractingCount < _maxRefracting()) && preset.materialTier !== 'mica';

    el.setAttribute('data-lgk-mounted', '1');
    el.setAttribute('data-lgk-tier', nested ? 'nested-specular' : (allowRefract ? preset.materialTier : 'mica'));
    el.setAttribute('data-lgk-preset', preset.name);
    el.style.setProperty('--lgk-blur', preset.blur + 'px');
    el.style.setProperty('--lgk-r-outer', (opts.radius != null ? opts.radius : preset.radius) + 'px');

    let filterKey = null, filterId = null;
    if (allowRefract && typeof document !== 'undefined') {
      const rect = el.getBoundingClientRect ? el.getBoundingClientRect() : { width: 240, height: 64 };
      filterKey = [preset.name, Math.round((rect.width || 240) / 16), Math.round((rect.height || 64) / 16)].join(':');
      filterId = _getOrCreateFilter(filterKey, rect.width || 240, rect.height || 64, preset);
      if (filterId) {
        _refractingCount++;
        el.style.setProperty('--lgk-filter', 'url(#' + filterId + ')');
      }
    }

    const handle = { el, preset, nested, allowRefract, filterKey, filterId };
    _mounted.set(el, handle);
    return handle;
  }

  function unmount(el) {
    const rec = _mounted.get(el);
    if (!rec) return;
    if (rec.filterKey && _filterCache.has(rec.filterKey)) {
      const entry = _filterCache.get(rec.filterKey);
      entry.refCount = Math.max(0, entry.refCount - 1);
      entry.lastUsed = Date.now();
    }
    if (rec.filterId) _refractingCount = Math.max(0, _refractingCount - 1);
    el.removeAttribute('data-lgk-mounted');
    el.removeAttribute('data-lgk-tier');
    el.removeAttribute('data-lgk-preset');
    el.style.removeProperty('--lgk-filter');
    _mounted.delete(el);
  }

  // --- 4. Monet & Master Palettes + Visual Restraint Circuit Breaker ---
  function setMonetPalette(name, mode) {
    const p = PALETTES_RAW[name] || PALETTES_RAW.giverny;
    const isDark = mode === 'dark';
    const surface = isDark ? p[5] : p[2];
    const ink = isDark ? p[6] : p[3];
    const accent = isDark ? p[7] : p[4];
    if (typeof document !== 'undefined' && document.documentElement) {
      const root = document.documentElement.style;
      root.setProperty('--lgk-surface', surface);
      root.setProperty('--lgk-ink', ink);
      root.setProperty('--lgk-accent', accent);
      root.setProperty('--lgk-palette', name);
    }
    return { name, lineage: p[0], maxChromaOKLCH: p[1], surface, ink, accent, mode: isDark ? 'dark' : 'light' };
  }

  function setAestheticAtmosphere(name, mode) {
    const pal = setMonetPalette(name, mode);
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.style.setProperty('--lgk-rim-opacity', pal.lineage === 'morandi' ? '0.28' : '0.42');
    }
    return pal;
  }

  function auditRestraint() {
    if (typeof window === 'undefined') return { opticalRatio: 0, passed: true, mounted: _mounted.size };
    const vpArea = Math.max(1, window.innerWidth * window.innerHeight);
    let opticalArea = 0;
    for (const [el, rec] of _mounted.entries()) {
      if (rec.preset.materialTier === 'optical' && el.getBoundingClientRect) {
        const r = el.getBoundingClientRect();
        opticalArea += r.width * r.height;
      }
    }
    const opticalRatio = opticalArea / vpArea;
    return { opticalRatio, passed: opticalRatio <= 0.15, mounted: _mounted.size, refracting: _refractingCount };
  }

  function inspectBackdropAncestors(el) {
    const issues = [];
    let p = el && el.parentElement;
    while (p && p !== document.body) {
      const cs = getComputedStyle(p);
      if (parseFloat(cs.opacity) < 1) issues.push({ el: p, prop: 'opacity', value: cs.opacity });
      if (cs.transform && cs.transform !== 'none') issues.push({ el: p, prop: 'transform', value: cs.transform });
      p = p.parentElement;
    }
    return issues;
  }

  function bindZeroShaderScroll(el, opts) {
    if (typeof window === 'undefined' || !el) return () => {};
    const maxY = (opts && opts.distance) || 120;
    const smooth = !!(opts && opts.smooth);
    let cur = 0, target = 0, raf = 0;
    const tick = () => {
      cur += (target - cur) * (smooth ? 0.18 : 1);
      el.style.setProperty('--lgk-scroll-p', cur.toFixed(4));
      if (Math.abs(target - cur) > 0.002) raf = requestAnimationFrame(tick);
      else raf = 0;
    };
    const onScroll = () => {
      target = Math.min(1, Math.max(0, window.scrollY / maxY));
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }

  // Sync Windows High-DPI subpixel variable
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const syncDpr = () => document.documentElement.style.setProperty('--lgk-dpr', String(window.devicePixelRatio || 1));
    syncDpr();
    window.addEventListener('resize', syncDpr, { passive: true });
  }

  return {
    VERSION,
    kernel,
    PALETTES: Object.keys(PALETTES_RAW),
    PRESETS: Object.keys(PRESETS_RAW),
    detectRuntimeTarget,
    getPreset,
    mount,
    unmount,
    setMonetPalette,
    setAestheticAtmosphere,
    auditRestraint,
    inspectBackdropAncestors,
    bindZeroShaderScroll
  };
}));

;(function (root) {
  'use strict';
  var memStore = new Map();
  root.LiquidGlassLocal = {
    isFileProtocol: typeof window !== 'undefined' && window.location && window.location.protocol === 'file:',
    storage: {
      get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return memStore.get(k) || null; } },
      set: function (k, v) { try { window.localStorage.setItem(k, String(v)); } catch (e) { memStore.set(k, String(v)); } }
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);

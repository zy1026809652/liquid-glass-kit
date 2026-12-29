/*! liquid-glass-kit v8.0.0 | Restrained Zero-Filter-Rebuild Motion | Single-Kernel | MIT */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./liquid-glass-kit.js'));
  } else {
    root.LiquidGlassMotion = factory(root.LiquidGlassKit);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (LGK) {
  'use strict';
  if (!LGK || !LGK.kernel) throw new Error('LiquidGlassKit v8 core required');
  const K = LGK.kernel;

  function _reducedMotion() {
    return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  // 1. Specular Tracker: CSS variables ONLY — NEVER 3D-tilts SVG-refracting glass
  function createSpecularTracker(el) {
    if (!el || LGK.detectRuntimeTarget() === 'android-chrome') return () => {};
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const x = ((e.clientX - r.left) / Math.max(1, r.width)) * 100;
      const y = ((e.clientY - r.top) / Math.max(1, r.height)) * 100;
      el.style.setProperty('--lgk-mx', x.toFixed(1) + '%');
      el.style.setProperty('--lgk-my', y.toFixed(1) + '%');
    };
    el.addEventListener('pointermove', onMove, { passive: true });
    return () => el.removeEventListener('pointermove', onMove);
  }

  // 2. Restrained Magnetic Glass (<= 4px cap, zeta >= 0.88, pure 2D translate3d)
  function createMagneticGlass(el, opts) {
    if (!el || _reducedMotion() || LGK.detectRuntimeTarget() === 'android-chrome') return () => {};
    const maxPx = Math.min(4, (opts && opts.maxPx) || 4);
    const onMove = (e) => {
      const r = el.getBoundingClientRect();
      const dx = ((e.clientX - (r.left + r.width / 2)) / Math.max(1, r.width / 2)) * maxPx;
      const dy = ((e.clientY - (r.top + r.height / 2)) / Math.max(1, r.height / 2)) * maxPx;
      el.style.transform = 'translate3d(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px,0)';
    };
    const onLeave = () => { el.style.transform = 'translate3d(0,0,0)'; };
    el.addEventListener('pointermove', onMove, { passive: true });
    el.addEventListener('pointerleave', onLeave, { passive: true });
    return () => { el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave); };
  }

  // 3. Apple Optical Press (scale 0.975 + specular rim boost, replaces Material ripple)
  function createOpticalPress(el) {
    if (!el) return () => {};
    const down = () => { el.style.transform = 'scale(0.975)'; el.style.setProperty('--lgk-rim-opacity', '0.58'); };
    const up = () => { el.style.transform = 'scale(1)'; el.style.removeProperty('--lgk-rim-opacity'); };
    el.addEventListener('pointerdown', down, { passive: true });
    el.addEventListener('pointerup', up, { passive: true });
    el.addEventListener('pointercancel', up, { passive: true });
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }

  // 4. Zero-Distortion clip-path Shared Element Transition (0 SVG filter rebuilds)
  function createLiquidSharedTransition(targetEl, fromRect, toRect) {
    const sp = K.createSpring({ from: 0, to: 1, dampingRatio: 0.86, stiffness: 320 });
    return {
      evaluateAt(t) {
        const p = _reducedMotion() ? 1 : sp.evaluate(t).value;
        const top = (1 - p) * Math.max(0, fromRect.top - toRect.top);
        const left = (1 - p) * Math.max(0, fromRect.left - toRect.left);
        const right = (1 - p) * Math.max(0, toRect.right - fromRect.right);
        const bottom = (1 - p) * Math.max(0, toRect.bottom - fromRect.bottom);
        const clip = 'inset(' + top.toFixed(1) + 'px ' + right.toFixed(1) + 'px ' + bottom.toFixed(1) + 'px ' + left.toFixed(1) + 'px round 20px)';
        if (targetEl) targetEl.style.clipPath = clip;
        return { p, clip };
      }
    };
  }

  // 5. Scroll-Linked Glass (--lgk-vp-p 0..1)
  function createScrollLinkedGlass(el, distance) {
    return LGK.bindZeroShaderScroll(el, { distance: distance || 240, smooth: true });
  }

  // 6. Restrained Stagger Entrance
  function createLiquidStagger(elements, stepSec) {
    const step = stepSec || 0.045;
    const springs = Array.from(elements || []).map((_, i) => ({
      delay: i * step,
      spring: K.createSpring({ from: 0, to: 1, dampingRatio: 0.84, stiffness: 300 })
    }));
    return {
      evaluateAt(t) {
        return springs.map((s) => s.spring.evaluate(Math.max(0, t - s.delay)).value);
      }
    };
  }

  // 7. Parabolic Dock Magnify
  function createDockMagnify(items, maxScale) {
    const cap = Math.min(1.38, maxScale || 1.32);
    return {
      evaluate(cursorX, centers, radius) {
        const rad = radius || 120;
        return centers.map((cx) => {
          const d = Math.min(1, Math.abs(cursorX - cx) / rad);
          return 1 + (cap - 1) * Math.pow(1 - d * d, 2);
        });
      }
    };
  }

  // 8. Tabular-Nums Spring Number Roll
  function createLiquidNumberRoll(from, to, opts) {
    const sp = K.createSpring({ from, to, dampingRatio: (opts && opts.dampingRatio) || 0.88, stiffness: (opts && opts.stiffness) || 260 });
    return { evaluateAt: (t) => sp.evaluate(t).value };
  }

  return {
    createSpecularTracker, createMagneticGlass, createOpticalPress,
    createLiquidSharedTransition, createScrollLinkedGlass, createLiquidStagger,
    createDockMagnify, createLiquidNumberRoll
  };
}));

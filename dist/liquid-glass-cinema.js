/*! liquid-glass-kit v8.0.0 | Deterministic 2K Cinema Engine | Single-Kernel | MIT */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./liquid-glass-kit.js'));
  } else {
    root.LiquidGlassCinema = factory(root.LiquidGlassKit);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (LGK) {
  'use strict';
  if (!LGK || !LGK.kernel) throw new Error('LiquidGlassKit v8 core required');
  const K = LGK.kernel;

  function snapPixel(v, dpr) {
    const d = dpr || 1;
    return Math.round(v * d) / d;
  }

  function createDeterministicTimeline(tracks) {
    const compiled = (tracks || []).map((tr) => ({
      id: tr.id,
      start: tr.start || 0,
      spring: K.createSpring({
        from: tr.from != null ? tr.from : 0,
        to: tr.to != null ? tr.to : 1,
        dampingRatio: tr.dampingRatio != null ? tr.dampingRatio : 0.84,
        stiffness: tr.stiffness != null ? tr.stiffness : 320
      })
    }));
    return {
      seek(timeSec) {
        K.virtualClock.seek(timeSec);
        const out = {};
        for (const tr of compiled) {
          const localT = Math.max(0, timeSec - tr.start);
          out[tr.id] = tr.spring.evaluate(localT).value;
        }
        return out;
      },
      // 180-degree shutter 3-tap subframe average
      seekShutter180(frameIndex, fps) {
        const f = fps || 60;
        const dt = 1 / f;
        const t0 = frameIndex * dt;
        const s1 = this.seek(t0 - dt * 0.25);
        const s2 = this.seek(t0);
        const s3 = this.seek(t0 + dt * 0.25);
        const avg = {};
        for (const k of Object.keys(s2)) avg[k] = (s1[k] + s2[k] + s3[k]) / 3;
        return avg;
      },
      release: () => K.virtualClock.release()
    };
  }

  function createBeatDriver(bpm, offsetSec, anticipationFrames, fps) {
    const beatDur = 60 / Math.max(1, bpm || 120);
    const off = offsetSec || 0;
    const antSec = ((anticipationFrames != null ? anticipationFrames : 1.5) / (fps || 60));
    const hitSpring = K.createSpring({ from: 1, to: 0, dampingRatio: 0.82, stiffness: 420 });
    return {
      sample(timeSec) {
        const shifted = Math.max(0, timeSec - off + antSec);
        const beatIndex = Math.floor(shifted / beatDur);
        const phase = (shifted % beatDur) / beatDur;
        const localSec = shifted - beatIndex * beatDur;
        const pulse = hitSpring.evaluate(localSec).value;
        return { beatIndex, phase, pulse };
      }
    };
  }

  function createCinemaStage(opts) {
    const o = opts || {};
    const aspectMap = {
      '16:9': [2560, 1440],
      '9:16': [1440, 2560],
      '1:1': [2048, 2048],
      '2.39:1': [2560, 1072]
    };
    const dims = aspectMap[o.aspect || '16:9'] || aspectMap['16:9'];
    return {
      width: dims[0],
      height: dims[1],
      fps: o.fps || 60,
      transparentBackdrop: !!o.transparentBackdrop,
      titleSafe: { x: Math.round(dims[0] * 0.1), y: Math.round(dims[1] * 0.1), w: Math.round(dims[0] * 0.8), h: Math.round(dims[1] * 0.8) },
      actionSafe: { x: Math.round(dims[0] * 0.05), y: Math.round(dims[1] * 0.05), w: Math.round(dims[0] * 0.9), h: Math.round(dims[1] * 0.9) }
    };
  }

  function createGlassTransitionWipe(progress) {
    const p = Math.min(1, Math.max(0, progress));
    return { clipPath: 'inset(0 ' + ((1 - p) * 100).toFixed(2) + '% 0 0)', bevelStrength: Math.sin(p * Math.PI) * 0.45 };
  }

  function createOpticalKineticType(progress) {
    const p = Math.min(1, Math.max(0, progress));
    return { opacity: p, blurPx: (1 - p) * 8, translateY: (1 - p) * 14 };
  }

  return {
    snapPixel,
    createDeterministicTimeline,
    createBeatDriver,
    createCinemaStage,
    createGlassTransitionWipe,
    createOpticalKineticType
  };
}));

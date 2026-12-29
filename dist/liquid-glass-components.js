/*! liquid-glass-kit v8.0.0 | 14 Universal Base Components | Single-Kernel | MIT */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./liquid-glass-kit.js'));
  } else {
    root.LiquidGlassComponents = factory(root.LiquidGlassKit);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (LGK) {
  'use strict';
  if (!LGK || !LGK.kernel) throw new Error('LiquidGlassKit v8 core required');
  const K = LGK.kernel;

  function _animateSpring(opts, onFrame, onDone) {
    const sp = K.createSpring(opts);
    const t0 = K.virtualClock.now();
    let raf = 0, alive = true;
    const step = () => {
      if (!alive) return;
      const dt = Math.max(0, K.virtualClock.now() - t0);
      const st = sp.evaluate(dt);
      onFrame(st.value, st.velocity);
      if (st.done) { if (onDone) onDone(st.value); return; }
      if (!K.virtualClock.isDeterministic() && typeof requestAnimationFrame !== 'undefined') {
        raf = requestAnimationFrame(step);
      }
    };
    step();
    return {
      spring: sp,
      cancel() { alive = false; if (raf) cancelAnimationFrame(raf); }
    };
  }

  function _isRTL(el) {
    return typeof getComputedStyle !== 'undefined' && el ? getComputedStyle(el).direction === 'rtl' : false;
  }

  function _setupRovingTabindex(container, selector) {
    const items = () => Array.from(container.querySelectorAll(selector));
    const onKey = (e) => {
      const list = items();
      if (!list.length) return;
      const idx = list.indexOf(document.activeElement);
      if (idx === -1) return;
      const dir = _isRTL(container) ? -1 : 1;
      let next = idx;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (idx + dir + list.length) % list.length;
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (idx - dir + list.length) % list.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = list.length - 1;
      else return;
      e.preventDefault();
      list.forEach((n, i) => n.setAttribute('tabindex', i === next ? '0' : '-1'));
      list[next].focus();
    };
    container.addEventListener('keydown', onKey);
    return () => container.removeEventListener('keydown', onKey);
  }

  // 1. LiquidSwitch (Lifted-Lens Optical Tactility + RTL + Touch Lock)
  function LiquidSwitch(el, opts) {
    const o = opts || {};
    let checked = !!o.checked;
    let cur = checked ? 1 : 0, vel = 0, anim = null;
    LGK.mount(el, { preset: 'toggle' });
    el.setAttribute('role', 'switch');
    el.setAttribute('tabindex', '0');
    el.setAttribute('aria-checked', String(checked));
    el.style.touchAction = 'none';
    const setChecked = (val) => {
      checked = !!val;
      el.setAttribute('aria-checked', String(checked));
      if (anim) anim.cancel();
      anim = _animateSpring({ from: cur, to: checked ? 1 : 0, initialVelocity: vel, dampingRatio: 0.82, stiffness: 380 }, (v, vv) => {
        cur = v; vel = vv;
        el.style.setProperty('--lgk-switch-p', v.toFixed(4));
      });
      if (o.onChange) o.onChange(checked);
    };
    const onClick = () => setChecked(!checked);
    const onKey = (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setChecked(!checked); } };
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', onKey);
    return { setChecked, isChecked: () => checked, destroy() { if (anim) anim.cancel(); el.removeEventListener('click', onClick); el.removeEventListener('keydown', onKey); LGK.unmount(el); } };
  }

  // 2. LiquidSlider (setPointerCapture + overscroll-behavior: contain)
  function LiquidSlider(el, opts) {
    const o = opts || {};
    const min = o.min != null ? o.min : 0, max = o.max != null ? o.max : 100;
    let value = o.value != null ? o.value : min;
    LGK.mount(el, { preset: 'slider' });
    el.setAttribute('role', 'slider');
    el.setAttribute('tabindex', '0');
    el.style.touchAction = 'none';
    el.style.overscrollBehavior = 'contain';
    const sync = (v) => {
      value = Math.min(max, Math.max(min, v));
      const p = (value - min) / Math.max(1e-6, max - min);
      el.setAttribute('aria-valuemin', String(min));
      el.setAttribute('aria-valuemax', String(max));
      el.setAttribute('aria-valuenow', String(value));
      el.style.setProperty('--lgk-slider-p', p.toFixed(4));
      if (o.onChange) o.onChange(value);
    };
    const fromEvent = (e) => {
      const r = el.getBoundingClientRect();
      let p = (e.clientX - r.left) / Math.max(1, r.width);
      if (_isRTL(el)) p = 1 - p;
      sync(min + Math.min(1, Math.max(0, p)) * (max - min));
    };
    let dragging = false;
    const onDown = (e) => { dragging = true; if (el.setPointerCapture) el.setPointerCapture(e.pointerId); fromEvent(e); };
    const onMove = (e) => { if (dragging) fromEvent(e); };
    const onUp = () => { dragging = false; };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    sync(value);
    return { setValue: sync, getValue: () => value, destroy() { el.removeEventListener('pointerdown', onDown); el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerup', onUp); LGK.unmount(el); } };
  }

  // 3. LiquidTabBar
  function LiquidTabBar(el, opts) {
    LGK.mount(el, { preset: 'tabdock' });
    el.setAttribute('role', 'tablist');
    const unbind = _setupRovingTabindex(el, '[role="tab"]');
    return { destroy() { unbind(); LGK.unmount(el); } };
  }

  // 4. LiquidSegmented
  function LiquidSegmented(el, opts) {
    const o = opts || {};
    LGK.mount(el, { preset: 'segmented' });
    el.setAttribute('role', 'radiogroup');
    let activeIdx = o.index || 0, cur = activeIdx, vel = 0, anim = null;
    const unbind = _setupRovingTabindex(el, '[role="radio"]');
    const select = (idx) => {
      activeIdx = idx;
      if (anim) anim.cancel();
      anim = _animateSpring({ from: cur, to: idx, initialVelocity: vel, dampingRatio: 0.84, stiffness: 360 }, (v, vv) => {
        cur = v; vel = vv;
        el.style.setProperty('--lgk-seg-idx', v.toFixed(4));
      });
      if (o.onChange) o.onChange(idx);
    };
    return { select, getIndex: () => activeIdx, destroy() { if (anim) anim.cancel(); unbind(); LGK.unmount(el); } };
  }

  // 5. LiquidTabs
  function LiquidTabs(el, opts) {
    LGK.mount(el, { preset: 'segmented' });
    el.setAttribute('role', 'tablist');
    const unbind = _setupRovingTabindex(el, '[role="tab"]');
    return { destroy() { unbind(); LGK.unmount(el); } };
  }

  // 6. LiquidNavBar (Zero-Shader Scroll-Through)
  function LiquidNavBar(el, opts) {
    LGK.mount(el, { preset: 'navbar' });
    const unbindScroll = LGK.bindZeroShaderScroll(el, { distance: (opts && opts.scrollDistance) || 120, smooth: true });
    return { destroy() { unbindScroll(); LGK.unmount(el); } };
  }

  // 7. LiquidSheet (Touch overscroll-behavior: contain + Velocity Handoff)
  function LiquidSheet(el, opts) {
    const o = opts || {};
    LGK.mount(el, { preset: 'sheet' });
    el.style.overscrollBehavior = 'contain';
    el.style.touchAction = 'none';
    let open = false, cur = 0, vel = 0, anim = null;
    const setOpen = (v) => {
      open = !!v;
      if (anim) anim.cancel();
      const mult = open ? 1 : 0.75; // Exit 0.75x crispness
      anim = _animateSpring({ from: cur, to: open ? 1 : 0, initialVelocity: vel, dampingRatio: 0.84, stiffness: Math.round(300 / mult) }, (val, vv) => {
        cur = val; vel = vv;
        el.style.setProperty('--lgk-sheet-p', val.toFixed(4));
      });
      if (o.onToggle) o.onToggle(open);
    };
    return { open: () => setOpen(true), close: () => setOpen(false), isOpen: () => open, destroy() { if (anim) anim.cancel(); LGK.unmount(el); } };
  }

  // 8. LiquidActionMenu
  function LiquidActionMenu(el, opts) {
    LGK.mount(el, { preset: 'popover' });
    el.setAttribute('role', 'menu');
    const unbind = _setupRovingTabindex(el, '[role="menuitem"]');
    return { destroy() { unbind(); LGK.unmount(el); } };
  }

  // 9. LiquidMorph (Expandable Search / Action Pill)
  function LiquidMorph(el, opts) {
    LGK.mount(el, { preset: 'search' });
    let expanded = false, cur = 0, vel = 0, anim = null;
    const toggle = (next) => {
      expanded = next != null ? !!next : !expanded;
      if (anim) anim.cancel();
      anim = _animateSpring({ from: cur, to: expanded ? 1 : 0, initialVelocity: vel, dampingRatio: 0.84, stiffness: 340 }, (v, vv) => {
        cur = v; vel = vv;
        el.style.setProperty('--lgk-morph-p', v.toFixed(4));
      });
    };
    return { toggle, isExpanded: () => expanded, destroy() { if (anim) anim.cancel(); LGK.unmount(el); } };
  }

  // 10. LiquidLoupe (P0 Press Magnifier)
  function LiquidLoupe(el, opts) {
    LGK.mount(el, { preset: 'loupe' });
    el.style.touchAction = 'none';
    return {
      moveTo(x, y) { el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; },
      destroy() { LGK.unmount(el); }
    };
  }

  // 11. LiquidScrollEdgeBlur
  function LiquidScrollEdgeBlur(el, opts) {
    LGK.mount(el, { preset: 'clear' });
    const unbind = LGK.bindZeroShaderScroll(el, { distance: 80, smooth: true });
    return { destroy() { unbind(); LGK.unmount(el); } };
  }

  // 12. LiquidStepper (Tabular-Nums Spring Stepper)
  function LiquidStepper(el, opts) {
    const o = opts || {};
    let val = o.value || 0;
    const min = o.min != null ? o.min : -Infinity, max = o.max != null ? o.max : Infinity, step = o.step || 1;
    LGK.mount(el, { preset: 'pill' });
    el.classList.add('lgk-num');
    const set = (v) => { val = Math.min(max, Math.max(min, v)); el.setAttribute('data-value', String(val)); if (o.onChange) o.onChange(val); };
    return { inc: () => set(val + step), dec: () => set(val - step), getValue: () => val, destroy() { LGK.unmount(el); } };
  }

  // 13. LiquidProgress (Refracting Linear / Ring Progress)
  function LiquidProgress(el, opts) {
    LGK.mount(el, { preset: 'pill' });
    el.setAttribute('role', 'progressbar');
    el.setAttribute('aria-valuemin', '0');
    el.setAttribute('aria-valuemax', '100');
    const setProgress = (pct) => {
      const clamped = Math.min(100, Math.max(0, pct));
      el.setAttribute('aria-valuenow', String(clamped));
      el.style.setProperty('--lgk-progress', (clamped / 100).toFixed(4));
    };
    setProgress((opts && opts.value) || 0);
    return { setProgress, destroy() { LGK.unmount(el); } };
  }

  // 14. LiquidChipGroup (Multi-select Filter Pills)
  function LiquidChipGroup(el, opts) {
    const o = opts || {};
    LGK.mount(el, { preset: 'mica' });
    const selected = new Set(o.initial || []);
    return {
      toggle(id) {
        if (selected.has(id)) selected.delete(id); else selected.add(id);
        if (o.onChange) o.onChange(Array.from(selected));
      },
      getSelected: () => Array.from(selected),
      destroy() { LGK.unmount(el); }
    };
  }

  return {
    COMPONENTS: [
      'LiquidSwitch', 'LiquidSlider', 'LiquidTabBar', 'LiquidSegmented', 'LiquidTabs',
      'LiquidNavBar', 'LiquidSheet', 'LiquidActionMenu', 'LiquidMorph', 'LiquidLoupe',
      'LiquidScrollEdgeBlur', 'LiquidStepper', 'LiquidProgress', 'LiquidChipGroup'
    ],
    LiquidSwitch, LiquidSlider, LiquidTabBar, LiquidSegmented, LiquidTabs,
    LiquidNavBar, LiquidSheet, LiquidActionMenu, LiquidMorph, LiquidLoupe,
    LiquidScrollEdgeBlur, LiquidStepper, LiquidProgress, LiquidChipGroup
  };
}));

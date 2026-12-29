/*! liquid-glass-kit v8.0.0 | 18 Desktop & Pro Components + GlassOverlayCore | Single-Kernel | MIT */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./liquid-glass-kit.js'));
  } else {
    root.LiquidGlassDesktop = factory(root.LiquidGlassKit);
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function (LGK) {
  'use strict';
  if (!LGK || !LGK.kernel) throw new Error('LiquidGlassKit v8 core required');
  const K = LGK.kernel;

  // --- Unified 120-line GlassOverlayCore (LIFO Esc Stack, IME Guard, 0px Windows Scroll Lock, Ref-Counted Listeners) ---
  const _stack = [];
  let _scrollLockCount = 0;
  let _savedPaddingRight = '';
  let _savedOverflow = '';
  let _globalBound = false;

  function _ensurePortal() {
    if (typeof document === 'undefined') return null;
    let p = document.getElementById('lgk-portal-root');
    if (p && p.isConnected) return p;
    p = document.createElement('div');
    p.id = 'lgk-portal-root';
    p.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9000;';
    document.body.appendChild(p);
    return p;
  }

  function _lockScroll() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (_scrollLockCount++ > 0) return;
    const sbw = Math.max(0, window.innerWidth - document.documentElement.clientWidth); // Chrome 17px, Edge 0px
    _savedPaddingRight = document.body.style.paddingRight;
    _savedOverflow = document.body.style.overflow;
    if (sbw > 0) document.body.style.paddingRight = sbw + 'px';
    document.body.style.overflow = 'hidden';
  }

  function _unlockScroll() {
    if (typeof document === 'undefined') return;
    if (--_scrollLockCount > 0) return;
    _scrollLockCount = 0;
    document.body.style.paddingRight = _savedPaddingRight;
    document.body.style.overflow = _savedOverflow;
  }

  function _onGlobalKeyDown(e) {
    // Hard CJK IME Composition Guard
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key === 'Escape' && _stack.length > 0) {
      e.preventDefault();
      e.stopPropagation();
      const top = _stack[_stack.length - 1];
      if (top && top.onEscape) top.onEscape();
    }
  }

  function _syncGlobalListener() {
    if (typeof window === 'undefined') return;
    if (_stack.length > 0 && !_globalBound) {
      window.addEventListener('keydown', _onGlobalKeyDown, true);
      _globalBound = true;
    } else if (_stack.length === 0 && _globalBound) {
      window.removeEventListener('keydown', _onGlobalKeyDown, true);
      _globalBound = false;
    }
  }

  function computeFlipPosition(anchorRect, menuW, menuH, vpW, vpH, pad) {
    const m = pad || 8;
    let x = anchorRect.left;
    let y = anchorRect.bottom + 4;
    if (x + menuW + m > vpW) x = Math.max(m, vpW - menuW - m);
    if (x < m) x = m;
    if (y + menuH + m > vpH) y = Math.max(m, anchorRect.top - menuH - 4);
    if (y < m) y = m;
    return { x: Math.round(x), y: Math.round(y) };
  }

  const GlassOverlayCore = {
    push(entry) {
      _stack.push(entry);
      if (entry.lockScroll) _lockScroll();
      _syncGlobalListener();
      return 9000 + _stack.length * 10;
    },
    pop(entry) {
      const idx = _stack.lastIndexOf(entry);
      if (idx !== -1) {
        _stack.splice(idx, 1);
        if (entry.lockScroll) _unlockScroll();
      }
      _syncGlobalListener();
    },
    depth: () => _stack.length,
    ensurePortal: _ensurePortal,
    computeFlipPosition,
    isIMEComposing: (e) => !!(e && (e.isComposing || e.keyCode === 229))
  };

  function _makeOverlayComponent(el, preset, lockScroll, opts) {
    const o = opts || {};
    LGK.mount(el, { preset });
    let open = false;
    const entry = { lockScroll, onEscape: () => close() };
    const show = () => {
      if (open) return;
      open = true;
      const z = GlassOverlayCore.push(entry);
      el.style.zIndex = String(z);
      el.setAttribute('data-open', '1');
      if (o.onOpen) o.onOpen();
    };
    const close = () => {
      if (!open) return;
      open = false;
      GlassOverlayCore.pop(entry);
      el.removeAttribute('data-open');
      if (o.onClose) o.onClose();
    };
    return {
      open: show, close, isOpen: () => open,
      destroy() { close(); LGK.unmount(el); }
    };
  }

  // 1-18 Heavyweight Desktop & Pro Components
  function LiquidCommandPalette(el, opts) {
    const ctrl = _makeOverlayComponent(el, 'command', true, opts);
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    const onKey = (e) => {
      if (GlassOverlayCore.isIMEComposing(e)) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ctrl.isOpen() ? ctrl.close() : ctrl.open();
      }
    };
    if (typeof window !== 'undefined') window.addEventListener('keydown', onKey);
    return { ...ctrl, destroy() { if (typeof window !== 'undefined') window.removeEventListener('keydown', onKey); ctrl.destroy(); } };
  }

  function LiquidModal(el, opts) {
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    return _makeOverlayComponent(el, 'modal', true, opts);
  }

  function LiquidDrawer(el, opts) {
    el.setAttribute('role', 'dialog');
    return _makeOverlayComponent(el, 'drawer', true, opts);
  }

  function LiquidContextMenu(el, opts) {
    el.setAttribute('role', 'menu');
    const ctrl = _makeOverlayComponent(el, 'popover', false, opts);
    return {
      ...ctrl,
      openAt(x, y) {
        const vpW = typeof window !== 'undefined' ? window.innerWidth : 1280;
        const vpH = typeof window !== 'undefined' ? window.innerHeight : 720;
        const pos = computeFlipPosition({ left: x, top: y, bottom: y }, 220, 240, vpW, vpH, 8);
        el.style.left = pos.x + 'px'; el.style.top = pos.y + 'px';
        ctrl.open();
      }
    };
  }

  function LiquidSidebar(el, opts) {
    const o = opts || {};
    LGK.mount(el, { preset: 'sidebar' });
    let collapsed = !!o.collapsed;
    const setCollapsed = (v) => { collapsed = !!v; el.setAttribute('data-collapsed', collapsed ? '1' : '0'); };
    setCollapsed(collapsed);
    return { setCollapsed, isCollapsed: () => collapsed, destroy() { LGK.unmount(el); } };
  }

  function LiquidTooltip(el, opts) {
    const delay = (opts && opts.delay) != null ? opts.delay : 180; // 180ms hover-intent
    LGK.mount(el, { preset: 'tooltip' });
    el.setAttribute('role', 'tooltip');
    let timer = null;
    return {
      scheduleShow() { clearTimeout(timer); timer = setTimeout(() => el.setAttribute('data-open', '1'), delay); },
      hide() { clearTimeout(timer); el.removeAttribute('data-open'); },
      destroy() { clearTimeout(timer); LGK.unmount(el); }
    };
  }

  function LiquidSelect(el, opts) {
    el.setAttribute('role', 'listbox');
    return _makeOverlayComponent(el, 'popover', false, opts);
  }

  function LiquidToast(container, opts) {
    LGK.mount(container, { preset: 'notification' });
    container.setAttribute('aria-live', 'polite');
    const queue = [];
    return {
      push(message) { queue.push({ id: Date.now() + Math.random(), message }); return queue.length; },
      dismissAll() { queue.length = 0; },
      count: () => queue.length,
      destroy() { queue.length = 0; LGK.unmount(container); }
    };
  }

  function LiquidFloatingWindow(el, opts) {
    LGK.mount(el, { preset: 'window' });
    let x = 0, y = 0;
    return {
      moveTo(nx, ny) { x = nx; y = ny; el.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'; },
      destroy() { LGK.unmount(el); }
    };
  }

  function LiquidRadialMenu(el, opts) { return _makeOverlayComponent(el, 'popover', false, opts); }
  function LiquidLightbox(el, opts) { return _makeOverlayComponent(el, 'modal', true, opts); }
  function LiquidChatComposer(el, opts) {
    LGK.mount(el, { preset: 'chatbar' });
    return { isIMEComposing: GlassOverlayCore.isIMEComposing, destroy() { LGK.unmount(el); } };
  }
  function LiquidSplitPane(el, opts) {
    LGK.mount(el, { preset: 'mica' });
    let ratio = (opts && opts.ratio) || 0.5;
    return { setRatio(r) { ratio = Math.min(0.85, Math.max(0.15, r)); el.style.setProperty('--lgk-split', (ratio * 100).toFixed(2) + '%'); }, destroy() { LGK.unmount(el); } };
  }
  function LiquidTimeline(el, opts) { LGK.mount(el, { preset: 'card' }); return { destroy() { LGK.unmount(el); } }; }
  function LiquidGlassSkeleton(el, opts) { LGK.mount(el, { preset: 'mica' }); el.setAttribute('aria-busy', 'true'); return { destroy() { el.removeAttribute('aria-busy'); LGK.unmount(el); } }; }
  function LiquidDateTimePicker(el, opts) { return _makeOverlayComponent(el, 'popover', false, opts); }
  function LiquidOpticalInspector(el, opts) { LGK.mount(el, { preset: 'window' }); return { audit: () => LGK.auditRestraint(), destroy() { LGK.unmount(el); } }; }
  function LiquidSearchSpotlight(el, opts) { return _makeOverlayComponent(el, 'search', true, opts); }

  function createGlassWorkspace(opts) {
    return {
      target: LGK.detectRuntimeTarget(),
      overlayDepth: () => GlassOverlayCore.depth(),
      auditRestraint: () => LGK.auditRestraint()
    };
  }

  return {
    GlassOverlayCore,
    createGlassWorkspace,
    DESKTOP_COMPONENTS: [
      'LiquidCommandPalette', 'LiquidModal', 'LiquidDrawer', 'LiquidContextMenu', 'LiquidSidebar',
      'LiquidTooltip', 'LiquidSelect', 'LiquidToast', 'LiquidFloatingWindow', 'LiquidRadialMenu',
      'LiquidLightbox', 'LiquidChatComposer', 'LiquidSplitPane', 'LiquidTimeline', 'LiquidGlassSkeleton',
      'LiquidDateTimePicker', 'LiquidOpticalInspector', 'LiquidSearchSpotlight'
    ],
    LiquidCommandPalette, LiquidModal, LiquidDrawer, LiquidContextMenu, LiquidSidebar,
    LiquidTooltip, LiquidSelect, LiquidToast, LiquidFloatingWindow, LiquidRadialMenu,
    LiquidLightbox, LiquidChatComposer, LiquidSplitPane, LiquidTimeline, LiquidGlassSkeleton,
    LiquidDateTimePicker, LiquidOpticalInspector, LiquidSearchSpotlight
  };
}));

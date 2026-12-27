'use client';
/**
 * liquid-glass-kit v7.1.0 — Zero-Dependency React / Next.js Adapter
 * Compatible with React 18 & 19 (client components).
 *
 * Usage:
 *   import { LiquidGlass, useLiquidGlass } from 'liquid-glass-kit/react';
 *   <LiquidGlass preset="pill" className="my-btn">Explore</LiquidGlass>
 */
import React, { useEffect, useRef } from 'react';
import LiquidGlassKit from '../liquid-glass-kit.esm.mjs';

export function useLiquidGlass(options = {}) {
  const ref = useRef(null);
  const optsKey = JSON.stringify(options || {});

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return undefined;
    LiquidGlassKit.mount(el, options);
    return () => {
      LiquidGlassKit.unmount(el);
    };
  }, [optsKey]);

  return ref;
}

const PRESET_CLASSES = {
  pill: 'lgk-pill', clear: 'lgk-clear', prism: 'lgk-pill', regular: 'lgk-regular',
  dock: 'lgk-dock', bar: 'lgk-regular', lens: 'lgk-lens', card: 'lgk-card',
  navbar: 'lgk-navbar', tabdock: 'lgk-tabdock', tile: 'lgk-tile', music: 'lgk-music',
  notification: 'lgk-notification', sheet: 'lgk-sheet', toggle: 'lgk-toggle',
  slider: 'lgk-slider', segmented: 'lgk-segmented', search: 'lgk-search',
  popover: 'lgk-popover', fab: 'lgk-fab', loupe: 'lgk-lens'
};

export function LiquidGlass({
  as: Tag = 'div',
  preset = 'pill',
  options = {},
  className = '',
  children,
  ...rest
}) {
  const ref = useLiquidGlass({ preset, ...options });
  const presetCls = PRESET_CLASSES[preset] || 'lgk-pill';
  const merged = className ? `${presetCls} ${className}` : presetCls;
  return React.createElement(Tag, { ref, className: merged, ...rest }, children);
}

export default LiquidGlass;

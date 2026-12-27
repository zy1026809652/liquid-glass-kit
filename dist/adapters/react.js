'use client';
/**
 * liquid-glass-kit v6.0.0 — Zero-Dependency React / Next.js Adapter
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

export function LiquidGlass({
  as: Tag = 'div',
  preset = 'pill',
  options = {},
  className = '',
  children,
  ...rest
}) {
  const ref = useLiquidGlass({ preset, ...options });
  const presetCls =
    preset === 'lens' ? 'lgk-lens' :
    preset === 'regular' ? 'lgk-regular' :
    preset === 'clear' ? 'lgk-clear' :
    preset === 'dock' ? 'lgk-dock' :
    preset === 'card' ? 'lgk-card' :
    'lgk-pill';
  const merged = className ? `${presetCls} ${className}` : presetCls;
  return React.createElement(Tag, { ref, className: merged, ...rest }, children);
}

export default LiquidGlass;

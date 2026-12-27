'use client';

import 'liquid-glass-kit/css';
import { LiquidGlass, useLiquidGlass } from 'liquid-glass-kit/react';

export function GlassToolbar() {
  const lensRef = useLiquidGlass<HTMLDivElement>({ preset: 'lens', magnify: 0.08 });

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
      <LiquidGlass as="button" preset="pill">
        Explore
      </LiquidGlass>

      <LiquidGlass as="nav" preset="dock" style={{ padding: '8px 16px', display: 'flex', gap: 12 }}>
        <span>Home</span>
        <span>Library</span>
        <span>Search</span>
      </LiquidGlass>

      <div ref={lensRef} className="lgk-lens" style={{ width: 96, height: 96 }} />
    </div>
  );
}

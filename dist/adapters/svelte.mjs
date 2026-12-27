/**
 * liquid-glass-kit v6.0.0 — Zero-Dependency Svelte 4/5 Action Adapter
 * Usage:
 *   import { liquidGlass } from 'liquid-glass-kit/svelte';
 *   <button class="lgk-pill" use:liquidGlass={'pill'}>Explore</button>
 */
import LiquidGlassKit from '../liquid-glass-kit.esm.mjs';

export function liquidGlass(node, options = 'pill') {
  if (typeof window !== 'undefined') {
    LiquidGlassKit.mount(node, options);
  }
  return {
    update(nextOpts) {
      if (typeof window === 'undefined') return;
      if (nextOpts && typeof nextOpts === 'object') LiquidGlassKit.update(node, nextOpts);
      else if (typeof nextOpts === 'string') LiquidGlassKit.mount(node, nextOpts);
    },
    destroy() {
      if (typeof window !== 'undefined') LiquidGlassKit.unmount(node);
    }
  };
}

export default liquidGlass;

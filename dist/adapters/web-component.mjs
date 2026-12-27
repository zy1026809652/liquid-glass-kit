/**
 * liquid-glass-kit v7.0.0 — Native Zero-Dependency Web Component (<liquid-glass>)
 * Usage:
 *   import 'liquid-glass-kit/web-component';
 *   <liquid-glass preset="dock" monet="glacial" theme="auto">Home · Explore</liquid-glass>
 */
import LiquidGlassKit from '../liquid-glass-kit.esm.mjs';

const PRESET_CLASSES = {
  pill: 'lgk-pill', clear: 'lgk-clear', prism: 'lgk-pill', regular: 'lgk-regular',
  dock: 'lgk-dock', bar: 'lgk-regular', lens: 'lgk-lens', card: 'lgk-card',
  navbar: 'lgk-navbar', tabdock: 'lgk-tabdock', tile: 'lgk-tile', music: 'lgk-music',
  notification: 'lgk-notification', sheet: 'lgk-sheet', toggle: 'lgk-toggle',
  slider: 'lgk-slider', segmented: 'lgk-segmented', search: 'lgk-search',
  popover: 'lgk-popover', fab: 'lgk-fab', loupe: 'lgk-lens'
};

export class LiquidGlassElement extends (typeof HTMLElement !== 'undefined' ? HTMLElement : class {}) {
  static get observedAttributes() {
    return ['preset', 'theme', 'clarity', 'precision', 'monet', 'interactive'];
  }

  connectedCallback() {
    if (typeof window === 'undefined') return;
    if (!this.style.display) this.style.display = 'inline-flex';
    this._sync();
  }

  attributeChangedCallback() {
    if (typeof window === 'undefined' || !this.isConnected) return;
    this._sync();
  }

  disconnectedCallback() {
    if (typeof window === 'undefined') return;
    LiquidGlassKit.unmount(this);
  }

  _sync() {
    const preset = this.getAttribute('preset') || 'pill';
    const cls = PRESET_CLASSES[preset] || 'lgk-pill';
    this.classList.add(cls);
    const monet = this.getAttribute('monet');
    if (monet) this.setAttribute('data-lg-monet', monet);
    const opts = { preset };
    const theme = this.getAttribute('theme');
    if (theme === 'dark' || theme === 'light' || theme === 'auto') opts.theme = theme;
    const clarity = this.getAttribute('clarity');
    if (clarity !== null && clarity !== '' && isFinite(Number(clarity))) opts.clarity = Number(clarity);
    const precision = this.getAttribute('precision');
    if (precision) opts.precision = precision;
    const interactive = this.getAttribute('interactive');
    if (interactive === 'false' || interactive === '0') opts.interactive = false;
    else if (interactive === 'true' || interactive === '1') opts.interactive = true;
    LiquidGlassKit.mount(this, opts);
  }
}

export function defineLiquidGlassElement(tagName = 'liquid-glass') {
  if (typeof window !== 'undefined' && window.customElements && !window.customElements.get(tagName)) {
    window.customElements.define(tagName, LiquidGlassElement);
  }
}

defineLiquidGlassElement();

export default { LiquidGlassElement, defineLiquidGlassElement };

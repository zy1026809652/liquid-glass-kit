'use strict';
/**
 * liquid-glass-kit v7.1.0 — Zero-Dependency Tailwind CSS Plugin
 * Usage in tailwind.config.js:
 *   plugins: [require('liquid-glass-kit/tailwind')]
 */
function liquidGlassTailwindPlugin({ addComponents, addUtilities }) {
  addComponents({
    '.lg-pill': {
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
      padding: '12px 26px', borderRadius: '999px', border: '0',
      background: 'var(--lgk-tint-dark-clear, rgba(255,255,255,0.035))',
      boxShadow: 'var(--lgk-shadow-dark, 0 16px 40px -8px rgba(0,0,0,0.5))',
      fontWeight: '600', letterSpacing: '-0.01em'
    },
    '.lg-dock': {
      borderRadius: '999px',
      background: 'var(--lgk-tint-dark, rgba(24,30,44,0.20))',
      boxShadow: 'var(--lgk-shadow-dark, 0 16px 40px -8px rgba(0,0,0,0.5))'
    },
    '.lg-card': {
      borderRadius: '26px',
      background: 'var(--lgk-tint-dark-regular, rgba(18,24,36,0.26))',
      boxShadow: 'var(--lgk-shadow-dark, 0 16px 40px -8px rgba(0,0,0,0.5))'
    },
    '.lg-lens': {
      borderRadius: '999px',
      background: 'rgba(255,255,255,0.025)',
      boxShadow: '0 22px 54px -10px rgba(0,0,0,0.46), 0 4px 14px rgba(0,0,0,0.22)',
      touchAction: 'none'
    },
    '.lg-navbar': {
      borderRadius: '999px', padding: '10px 18px',
      background: 'var(--lgk-tint-dark-regular, rgba(18,24,36,0.26))',
      boxShadow: 'var(--lgk-shadow-dark, 0 16px 40px -8px rgba(0,0,0,0.5))'
    },
    '.lg-sheet': {
      borderRadius: '30px', padding: '24px',
      background: 'var(--lgk-tint-dark-regular, rgba(18,24,36,0.28))',
      boxShadow: '0 24px 64px -12px rgba(0,0,0,0.56)'
    },
    '.lg-no-glass': {
      backdropFilter: 'none !important',
      WebkitBackdropFilter: 'none !important'
    }
  });

  if (addUtilities) {
    addUtilities({
      '.lg-monet-glacial': { '--lgk-tint-dark': 'rgba(14, 34, 58, 0.24)', '--lgk-tint-light': 'rgba(219, 238, 255, 0.28)' },
      '.lg-monet-twilight': { '--lgk-tint-dark': 'rgba(34, 22, 58, 0.26)', '--lgk-tint-light': 'rgba(237, 228, 255, 0.28)' },
      '.lg-monet-botanical': { '--lgk-tint-dark': 'rgba(14, 40, 34, 0.26)', '--lgk-tint-light': 'rgba(216, 245, 232, 0.28)' },
      '.lg-monet-amber': { '--lgk-tint-dark': 'rgba(46, 30, 14, 0.26)', '--lgk-tint-light': 'rgba(255, 240, 214, 0.30)' },
      '.lg-monet-sakura': { '--lgk-tint-dark': 'rgba(48, 20, 36, 0.24)', '--lgk-tint-light': 'rgba(255, 228, 240, 0.28)' },
      '.lg-monet-obsidian': { '--lgk-tint-dark': 'rgba(18, 22, 30, 0.28)', '--lgk-tint-light': 'rgba(244, 246, 250, 0.26)' }
    });
  }
}

module.exports = liquidGlassTailwindPlugin;
module.exports.default = liquidGlassTailwindPlugin;

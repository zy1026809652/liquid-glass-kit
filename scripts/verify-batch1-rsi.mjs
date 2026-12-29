import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const LGK = require('../dist/liquid-glass-kit.js');
const tokens = JSON.parse(fs.readFileSync(new URL('../dist/tokens/aesthetic-tokens-v8.json', import.meta.url), 'utf8'));

const coreSize = fs.statSync(new URL('../dist/liquid-glass-kit.js', import.meta.url)).size;
if (coreSize >= 38 * 1024) throw new Error('Core JS exceeds 38KB: ' + coreSize);
if (LGK.PALETTES.length !== 30) throw new Error('Expected 30 palettes');
if (LGK.PRESETS.length !== 36) throw new Error('Expected 36 presets');

// Verify deterministic spring seek(t)
const sp = LGK.kernel.createSpring({ from: 0, to: 100, dampingRatio: 0.84 });
const a = sp.evaluate(0.25).value;
const b = sp.evaluate(0.25).value;
if (Math.abs(a - b) > 1e-12) throw new Error('Spring non-deterministic');

// Verify local bundle has zero http/https/import/export
const localSrc = fs.readFileSync(new URL('../dist/liquid-glass-kit-local.bundle.js', import.meta.url), 'utf8');
const cleaned = localSrc.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''); if (/https?:\/\/|\bimport\s+|\bexport\s+/.test(cleaned)) throw new Error('Local bundle purity violation');

console.log('Batch 1 RSI Verification PASSED:', { coreSizeBytes: coreSize, palettes: LGK.PALETTES.length, presets: LGK.PRESETS.length, tokensVersion: tokens.version });

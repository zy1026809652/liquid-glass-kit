import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const skillMd = fs.readFileSync(path.join(root, 'skills/liquid-glass-kit/SKILL.md'), 'utf8');
const Ast = require(path.join(root, 'dist/liquid-glass-assets.js'));
const LGK = require(path.join(root, 'dist/liquid-glass-kit.js'));
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'assets/plates-2k/manifest.json'), 'utf8'));

for (const req of ['v8.0.0', 'liquid-glass-kit-local.bundle', 'LiquidGlassV8.hlsl', 'LiquidGlassV8.agsl', 'liquid_glass_v8.frag', 'liquid-glass-cinema.js', '656', '24']) {
  if (!skillMd.includes(req)) throw new Error('SKILL.md missing reference: ' + req);
}
if (Ast.getAssetManifest().total !== 656) throw new Error('Asset count mismatch');
if (LGK.VERSION !== '8.0.0') throw new Error('Core version mismatch');
if (manifest.count !== 24) throw new Error('2K plates manifest count mismatch');
console.log('Skill & Assets Cross-Check PASSED (v8.0.0, 656 assets, 24 2K plates)');

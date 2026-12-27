import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const require = createRequire(import.meta.url);

const EXPECTED_PRESETS = [
  'pill', 'clear', 'prism', 'regular', 'dock', 'bar', 'lens', 'card',
  'navbar', 'tabdock', 'tile', 'music', 'notification', 'sheet',
  'toggle', 'slider', 'segmented', 'search', 'popover', 'fab', 'loupe'
];
const EXPECTED_MONET = ['glacial', 'twilight', 'botanical', 'amber', 'sakura', 'obsidian'];
const PRIVATE_PATTERNS = [/Users[\\/]+10268/i, /WorkBuddy/i, /cqFocus/i, /cpp-quest/i, /129\.204/];

function fail(msg) {
  console.error('FAIL:', msg);
  process.exit(1);
}

async function run() {
  // 1. CJS / SSR safety check
  const cjs = require(path.join(ROOT, 'dist', 'liquid-glass-kit.js'));
  assert.equal(cjs.version, '7.0.0', 'CJS version must be 7.0.0');
  const stats = cjs.getStats();
  assert.equal(stats.supported, false, 'SSR getStats().supported must be false without DOM');
  assert.equal(stats.version, '7.0.0', 'SSR getStats().version must be 7.0.0');
  for (const p of EXPECTED_PRESETS) {
    assert.ok(cjs.PRESETS[p], `Missing preset in CJS: ${p}`);
  }
  for (const m of EXPECTED_MONET) {
    assert.ok(cjs.MONET_PALETTES[m], `Missing Monet palette in CJS: ${m}`);
  }
  assert.equal(typeof cjs.setExcludeSelector, 'function', 'setExcludeSelector must be exported');
  assert.equal(typeof cjs.evalMonotonicTone, 'function', 'evalMonotonicTone must be exported');
  assert.equal(typeof cjs.sminCubicGrad, 'function', 'sminCubicGrad must be exported');
  assert.equal(typeof cjs.ensureWCAGContrast, 'function', 'ensureWCAGContrast must be exported');
  assert.equal(typeof cjs.createSpring, 'function', 'createSpring must be exported');
  console.log('PASS: CJS & SSR safety check (21 presets + 6 Monet palettes + v7 APIs)');

  // 2. ESM import & 100% export parity check
  const esmUrl = pathToFileURL(path.join(ROOT, 'dist', 'liquid-glass-kit.esm.mjs')).href;
  const esm = await import(esmUrl);
  assert.equal(esm.default.version, '7.0.0', 'ESM default version must be 7.0.0');
  assert.equal(esm.version, '7.0.0', 'ESM named version must be 7.0.0');
  for (const key of Object.keys(cjs)) {
    assert.ok(key in esm, `ESM missing named export: ${key}`);
  }
  // Check Tailwind plugin CJS
  const tw = require(path.join(ROOT, 'dist', 'adapters', 'tailwind.cjs'));
  assert.equal(typeof tw, 'function', 'Tailwind plugin must export a function');
  // Check GPU module SSR safety
  const gpuMod = await import(pathToFileURL(path.join(ROOT, 'dist', 'liquid-glass-gpu.mjs')).href);
  assert.equal(gpuMod.createLiquidGlassGPU(null).supported, false, 'GPU module must gracefully handle SSR');
  console.log('PASS: ESM, Tailwind & WebGL2 GPU SSR parity check');

  // 3. package.json exports & files exist on disk
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(pkg.version, '7.0.0', 'package.json version must be 7.0.0');
  for (const [subpath, target] of Object.entries(pkg.exports)) {
    const targets = typeof target === 'string' ? [target] : Object.values(target);
    for (const t of targets) {
      const full = path.join(ROOT, t);
      assert.ok(fs.existsSync(full), `Export "${subpath}" target missing: ${t}`);
    }
  }
  console.log('PASS: package.json exports existence check');

  // 4. presets-v7.json validation
  const presetsJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'dist', 'presets-v7.json'), 'utf8'));
  assert.equal(presetsJson.version, '7.0.0', 'presets-v7.json version must be 7.0.0');
  for (const p of EXPECTED_PRESETS) {
    assert.ok(presetsJson.presets[p], `Missing preset in presets-v7.json: ${p}`);
  }
  console.log('PASS: presets-v7.json validation');

  // 5. Reusable Agent Skill frontmatter & reference link check
  const skillPath = path.join(ROOT, 'skills', 'liquid-glass-kit', 'SKILL.md');
  assert.ok(fs.existsSync(skillPath), 'skills/liquid-glass-kit/SKILL.md must exist');
  const skillText = fs.readFileSync(skillPath, 'utf8');
  assert.match(skillText, /^---\r?\n[\s\S]*?name:\s*liquid-glass-kit[\s\S]*?description:/, 'SKILL.md missing valid YAML frontmatter');
  const refMatches = [...skillText.matchAll(/\]\(\.\/(references\/[^)#]+)\)/g)];
  assert.ok(refMatches.length >= 2, 'SKILL.md should link to at least 2 reference docs');
  for (const m of refMatches) {
    const refFile = path.join(ROOT, 'skills', 'liquid-glass-kit', m[1]);
    assert.ok(fs.existsSync(refFile), `Skill reference missing: ${m[1]}`);
  }
  console.log('PASS: Reusable Agent Skill structure & references check');

  // 6. Zero private/local path leak scan
  const textExts = new Set(['.js', '.mjs', '.cjs', '.css', '.json', '.ts', '.tsx', '.vue', '.svelte', '.kt', '.agsl', '.dart', '.frag', '.html', '.md', '.yml', '.yaml']);
  const leaks = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name === 'node_modules' || entry.name === 'bench-out' || entry.name === '.git') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (textExts.has(path.extname(entry.name).toLowerCase())) {
        if (entry.name === 'smoke-test.mjs') continue;
        const content = fs.readFileSync(full, 'utf8');
        for (const pat of PRIVATE_PATTERNS) {
          if (pat.test(content)) {
            leaks.push(`${path.relative(ROOT, full)} matched ${pat}`);
          }
        }
      }
    }
  }
  walk(ROOT);
  if (leaks.length > 0) {
    fail('Private/local path leaks found:\n  ' + leaks.join('\n  '));
  }
  console.log('PASS: Zero private/local path leak scan');
  console.log('\nALL SMOKE TESTS PASSED (liquid-glass-kit v7.0.0)');
}

run().catch((err) => fail(err.stack || String(err)));

#!/usr/bin/env bash
set -euo pipefail
node scripts/rsi-v8-gate.mjs
node scripts/verify-skill-refs.mjs
git add -A
git commit -m "release(v8.0.0): full flagship bundle, 656 assets, 24 2K plates manifest, skill sync & zh manual"
git tag -f v8.0.0
git push origin HEAD --tags

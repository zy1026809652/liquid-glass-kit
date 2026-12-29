#!/usr/bin/env bash
set -euo pipefail

REMOTE="${1:-origin}"
BRANCH="${2:-main}"
TAG="${3:-v8.0.0}"
REPO_URL="${4:-}"

echo "[1/5] Checking git repository..."
if [ ! -d ".git" ]; then
  if [ -z "$REPO_URL" ]; then
    echo "Error: Not a git repository. Pass repo URL as 4th arg to initialize." >&2
    exit 1
  fi
  git init
  git branch -M "$BRANCH"
  git remote add "$REMOTE" "$REPO_URL"
fi

echo "[2/5] Running RSI v8.0.0 Gate & Skill Cross-Check..."
[ -f "scripts/rsi-v8-gate.mjs" ] && node scripts/rsi-v8-gate.mjs
[ -f "scripts/verify-skill-refs.mjs" ] && node scripts/verify-skill-refs.mjs

echo "[3/5] Staging & committing v8.0.0 release..."
git add -A
if [ -n "$(git status --porcelain)" ]; then
  git commit -m "release(v8.0.0): single-kernel flagship, 4-platform shaders, 656 assets, skill & zh manual"
else
  echo "No working tree changes to commit."
fi

echo "[4/5] Tagging $TAG..."
git tag -f "$TAG"

echo "[5/5] Pushing to $REMOTE/$BRANCH with tags..."
git push -u "$REMOTE" "$BRANCH" --tags
echo "DONE: Pushed $BRANCH and tag $TAG to $REMOTE."

# Contributing & Publishing Guide

Thank you for your interest in contributing to `liquid-glass-kit`!

## Local Verification

Before opening a PR, run the zero-dependency smoke test suite:

```bash
npm test
```

If you modify optical shaders or filter generation, also inspect the live lab in Chrome or Edge:

```bash
npm run demo
```

## Publishing to GitHub (3 Steps)

1. Initialize Git and push to a new public repository:
   ```bash
   git init -b main
   git add .
   git commit -m "feat: release liquid-glass-kit v6.0.0 (Theorem 7 + Agent Skill)"
   git remote add origin https://github.com/zy1026809652/liquid-glass-kit.git
   git push -u origin main
   ```
2. In your GitHub repo settings, enable **Pages → Build and deployment → Source: GitHub Actions**. The included `.github/workflows/pages.yml` automatically deploys the live interactive demo and HTML thesis.
3. Optional npm release:
   ```bash
   npm pack --dry-run   # verify clean package contents
   npm login
   npm publish --access public
   ```

## Safety & Encoding Rules

- Always save files in **UTF-8** (do not use Windows PowerShell 5.1 `Get-Content` / `Set-Content` on files containing Chinese characters or math symbols).
- Never commit hardcoded local user paths or machine-specific secrets.
- Preserve Chromium/Skia invariants: never apply `display: none` to `#lgk-svg-defs`, and always keep `color-interpolation-filters="sRGB"`.

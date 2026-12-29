#Requires -Version 5.1
param(
    [string]$Remote = "origin",
    [string]$Branch = "main",
    [string]$Tag = "v8.0.0",
    [string]$RepoUrl = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

Write-Host "[1/5] Checking git repository..." -ForegroundColor Cyan
if (-not (Test-Path ".git")) {
    if ([string]::IsNullOrWhiteSpace($RepoUrl)) {
        throw "Not a git repository. Pass -RepoUrl 'https://github.com/<owner>/<repo>.git' to initialize."
    }
    git init
    git branch -M $Branch
    git remote add $Remote $RepoUrl
}

Write-Host "[2/5] Running RSI v8.0.0 Gate & Skill Cross-Check..." -ForegroundColor Cyan
if (Test-Path "scripts/rsi-v8-gate.mjs") { node scripts/rsi-v8-gate.mjs }
if (Test-Path "scripts/verify-skill-refs.mjs") { node scripts/verify-skill-refs.mjs }

Write-Host "[3/5] Staging & committing v8.0.0 release..." -ForegroundColor Cyan
git add -A
$status = git status --porcelain
if ($status) {
    git commit -m "release(v8.0.0): single-kernel flagship, 4-platform shaders, 656 assets, skill & zh manual"
} else {
    Write-Host "No working tree changes to commit." -ForegroundColor Yellow
}

Write-Host "[4/5] Tagging $Tag..." -ForegroundColor Cyan
git tag -f $Tag

Write-Host "[5/5] Pushing to $Remote/$Branch with tags..." -ForegroundColor Cyan
git push -u $Remote "$Branch" --tags
Write-Host "DONE: Pushed $Branch and tag $Tag to $Remote." -ForegroundColor Green

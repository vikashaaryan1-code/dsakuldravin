$ErrorActionPreference = "Stop"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  AKUL DRAVIN DIGITAL SERVICES - DEPLOY TO DS.AKULDRAVIN.COM" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host ""

Set-Location "c:\Projects\AD DDIGITAL"

Write-Host "[1/4] Building Production Bundle (tsc && vite build)..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
  Write-Host "ERROR: Build failed. Fix errors above before deploying." -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host ""
Write-Host "[2/4] Staging Modified Files..." -ForegroundColor Yellow
git add .

Write-Host ""
Write-Host "[3/4] Committing Changes (if any)..." -ForegroundColor Yellow
$status = git status --porcelain
if (-not [string]::IsNullOrWhiteSpace($status)) {
  git commit -m "Deploy 3D Glass Pay-First Security, A-to-Z Automation & Daily SEO/AEO to ds.akuldravin.com"
  if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: git commit failed." -ForegroundColor Red
    exit $LASTEXITCODE
  }
} else {
  Write-Host "No new uncommitted changes detected; pushing current HEAD..." -ForegroundColor Gray
}

Write-Host ""
Write-Host "[4/4] Pushing main branch to GitHub (origin)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) {
  Write-Host "ERROR: git push failed." -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host ""
Write-Host "SUCCESS! Code pushed to origin/main." -ForegroundColor Green
Write-Host "Next: Open Coolify -> dsakuldravin -> Redeploy (if auto-webhook is off), then press Ctrl+Shift+R on https://ds.akuldravin.com" -ForegroundColor Cyan

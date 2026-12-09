$ErrorActionPreference = "Stop"

Write-Host "=====================================================" -ForegroundColor Cyan
Write-Host "  AKUL DRAVIN DIGITAL SERVICES • DEPLOY TO DS.AKULDRAVIN.COM" -ForegroundColor Cyan
Write-Host "=====================================================" -ForegroundColor Cyan

Set-Location "c:\Projects\AD DDIGITAL"

Write-Host "`n[1/4] Building Production Bundle (tsc && vite build)..." -ForegroundColor Yellow
npm run build
if ($LASTEXITCODE -ne 0) {
  Write-Host "ERROR: Build failed. Fix TypeScript/Vite errors before pushing." -ForegroundColor Red
  exit 1
}

Write-Host "`n[2/4] Staging Modified Files..." -ForegroundColor Yellow
git add .

Write-Host "`n[3/4] Committing Changes (if any)..." -ForegroundColor Yellow
$status = git status --porcelain
if ($status) {
  git commit -m "Deploy QR se PRINT 3D Glass & A-to-Z Automation to ds.akuldravin.com"
} else {
  Write-Host "Working tree already committed." -ForegroundColor Green
}

Write-Host "`n[4/4] Pushing main branch to GitHub (origin)..." -ForegroundColor Yellow
git push origin main
if ($LASTEXITCODE -ne 0) {
  Write-Host "`nERROR: git push failed! Check GitHub login/token or network access." -ForegroundColor Red
  exit 1
}

Write-Host "`nSUCCESS! Code pushed to origin/main." -ForegroundColor Green
Write-Host "Next: Open Coolify -> dsakuldravin -> Redeploy (if auto-webhook is off), then press Ctrl+Shift+R on https://ds.akuldravin.com" -ForegroundColor Cyan

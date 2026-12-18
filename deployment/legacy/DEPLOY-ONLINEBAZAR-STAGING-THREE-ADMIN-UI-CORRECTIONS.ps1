$ErrorActionPreference = 'Stop'
$ProjectRoot = Join-Path $env:USERPROFILE 'Documents\OnlineBazar-Deploy-Candidate'
if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw "Project folder not found: $ProjectRoot" }
$Candidates = Get-ChildItem -LiteralPath $ProjectRoot -Directory -Filter 'OnlineBazar-Staging-Ready' -Recurse -ErrorAction SilentlyContinue |
  Where-Object { (Test-Path (Join-Path $_.FullName 'staging\admin-dashboard.html')) -and (Test-Path (Join-Path $_.FullName 'backend\OnlineBazar-Worker-Phase3.candidate.js')) -and (Test-Path (Join-Path $_.FullName 'wrangler.toml')) } |
  Sort-Object LastWriteTime -Descending
if (-not $Candidates) { throw 'No extracted OnlineBazar-Staging-Ready candidate was found under Documents\OnlineBazar-Deploy-Candidate. Re-extract the Staging ZIP first.' }
$CandidateRoot = $Candidates[0].FullName
Write-Host "Using latest extracted candidate: $CandidateRoot" -ForegroundColor Cyan
$PagesPath = Join-Path $CandidateRoot 'staging'
$DashboardPath = Join-Path $PagesPath 'admin-dashboard.html'
$WorkerPath = Join-Path $CandidateRoot 'backend\OnlineBazar-Worker-Phase3.candidate.js'
$WranglerPath = Join-Path $CandidateRoot 'wrangler.toml'
$Replacement = Join-Path $PSScriptRoot 'admin-dashboard.html'
foreach ($p in @($PagesPath,$DashboardPath,$WorkerPath,$WranglerPath,$Replacement)) {
  if (-not (Test-Path -LiteralPath $p)) { throw "Required file/folder not found: $p. Nothing deployed." }
}
$wrangler = Get-Content -LiteralPath $WranglerPath -Raw
if ($wrangler -notmatch '(?m)^name\s*=\s*"royal-cloud-1518"\s*$' -or $wrangler -notmatch '(?m)^database_name\s*=\s*"onlinebazar-staging-db"\s*$' -or $wrangler -notmatch '(?m)^APP_ENV\s*=\s*"staging"\s*$') {
  throw 'Staging Worker configuration could not be confirmed. Nothing deployed.'
}
if ($wrangler -match 'onlinebazar-production|crimson-forest') { throw 'Production configuration detected. Nothing deployed.' }

# Replace only the Admin Dashboard HTML. All other files remain untouched.
Copy-Item -LiteralPath $Replacement -Destination $DashboardPath -Force

Push-Location $CandidateRoot
try {
  if (Test-Path '.\scripts\check_dashboard_inline_syntax.mjs') {
    node .\scripts\check_dashboard_inline_syntax.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Dashboard inline JavaScript syntax check failed. Pages not deployed.' }
  } else {
    throw 'Expected dashboard syntax checker is missing. Pages not deployed.'
  }
  Write-Host 'Deploying ONLY Cloudflare Pages project onlinebazar-staging...' -ForegroundColor Cyan
  & npx.cmd wrangler pages deploy $PagesPath --project-name onlinebazar-staging --branch integration/phase3-hardening
  if ($LASTEXITCODE -ne 0) { throw "Pages deployment failed with exit code $LASTEXITCODE" }
} finally { Pop-Location }
Write-Host 'SUCCESS: Three Admin UI corrections deployed to Staging Pages only.' -ForegroundColor Green
Write-Host 'Worker, D1, and Production were not changed.' -ForegroundColor Yellow

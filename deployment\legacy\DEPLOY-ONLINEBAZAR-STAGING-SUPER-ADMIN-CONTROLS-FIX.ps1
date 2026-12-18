$ErrorActionPreference = "Stop"
$ProjectRoot = Join-Path $env:USERPROFILE "Documents\OnlineBazar-Deploy-Candidate"
$ZipPath = Join-Path $ProjectRoot "OnlineBazar-STAGING-SUPER-ADMIN-CONTROLS-FIX.zip"
if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw "Project folder not found: $ProjectRoot" }
if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) { throw "Candidate ZIP not found: $ZipPath" }
$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$WorkRoot = Join-Path $ProjectRoot "OnlineBazar-STAGING-20-PAGE-PERMISSION-FIX-$Stamp"
New-Item -ItemType Directory -Path $WorkRoot -Force | Out-Null
Expand-Archive -LiteralPath $ZipPath -DestinationPath $WorkRoot -Force
$CandidateRoot = Join-Path $WorkRoot "OnlineBazar-Staging-Ready"
$StagingPath = Join-Path $CandidateRoot "staging"
$WorkerPath = Join-Path $CandidateRoot "backend\OnlineBazar-Worker-Phase3.candidate.js"
$WranglerPath = Join-Path $CandidateRoot "wrangler.toml"
foreach ($Path in @($StagingPath,$WorkerPath,$WranglerPath)) { if (-not (Test-Path -LiteralPath $Path)) { throw "Required candidate item missing: $Path" } }
$WranglerText = Get-Content -LiteralPath $WranglerPath -Raw
if ($WranglerText -notmatch '(?m)^name\s*=\s*"royal-cloud-1518"\s*$' -or $WranglerText -notmatch '(?m)^database_name\s*=\s*"onlinebazar-staging-db"\s*$' -or $WranglerText -notmatch '(?m)^APP_ENV\s*=\s*"staging"\s*$' -or $WranglerText -notmatch '(?m)^OTP_MODE\s*=\s*"test"\s*$') { throw "Staging Worker/D1 configuration validation failed. Deployment stopped." }
if ($WranglerText -match 'onlinebazar-production|crimson-forest') { throw "Production configuration detected. Deployment stopped." }
$VersionOutput = (& npx.cmd wrangler --version 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $VersionOutput -notmatch '^\d+\.\d+\.\d+$') { throw "Wrangler CLI check failed. Output: $VersionOutput" }
Push-Location $CandidateRoot
try {
  node --check "$WorkerPath"; if ($LASTEXITCODE -ne 0) { throw "Worker syntax check failed." }
  node scripts\check_dashboard_inline_syntax.mjs; if ($LASTEXITCODE -ne 0) { throw "Admin Dashboard inline JavaScript syntax check failed." }
  node scripts\check_superadmin_department_pages.mjs; if ($LASTEXITCODE -ne 0) { throw "Department/admin policy check failed." }
  node scripts\check_20_admin_page_connections.mjs; if ($LASTEXITCODE -ne 0) { throw "20-page URL/API connection check failed." }
  node scripts\check_three_admin_ui_fixes.mjs; if ($LASTEXITCODE -ne 0) { throw "Previous UI regression check failed." }
  node scripts\check_admin_new_tab_session.mjs; if ($LASTEXITCODE -ne 0) { throw "New-tab session handoff check failed." }
  node scripts\check_additional_admin_page_permissions.mjs; if ($LASTEXITCODE -ne 0) { throw "Additional Admin 20-page permission check failed." }
  node scripts\check_superadmin_control_tabs_and_permissions.mjs; if ($LASTEXITCODE -ne 0) { throw "Super Admin Control tabs / permission checks failed." }
} finally { Pop-Location }
Write-Host "All local checks passed." -ForegroundColor Green
Write-Host "Deploying ONLY the Staging Worker royal-cloud-1518..." -ForegroundColor Cyan
Push-Location $CandidateRoot
try {
  & npx.cmd wrangler deploy --config "$WranglerPath"
  if ($LASTEXITCODE -ne 0) { throw "Staging Worker deployment failed. Pages deployment was not attempted." }
} finally { Pop-Location }
Write-Host "Staging Worker deployed. Deploying ONLY Pages project onlinebazar-staging..." -ForegroundColor Cyan
& npx.cmd wrangler pages deploy "$StagingPath" --project-name onlinebazar-staging --branch integration/phase3-hardening
if ($LASTEXITCODE -ne 0) { throw "Staging Pages deployment failed. Worker was deployed; Pages was not." }
Write-Host "Staging Worker and Staging Pages deployment commands completed. No D1 migration or Production deployment was run." -ForegroundColor Green

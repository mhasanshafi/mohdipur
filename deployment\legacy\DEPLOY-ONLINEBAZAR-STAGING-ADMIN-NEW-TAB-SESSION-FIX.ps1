$ErrorActionPreference = "Stop"

$ProjectRoot = Join-Path $env:USERPROFILE "Documents\OnlineBazar-Deploy-Candidate"
$ZipPath = Join-Path $ProjectRoot "OnlineBazar-STAGING-ADMIN-NEW-TAB-SESSION-FIX.zip"

if (-not (Test-Path -LiteralPath $ProjectRoot -PathType Container)) { throw "Project folder not found: $ProjectRoot" }
if (-not (Test-Path -LiteralPath $ZipPath -PathType Leaf)) { throw "Candidate ZIP not found: $ZipPath" }

$Stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$WorkRoot = Join-Path $ProjectRoot "OnlineBazar-STAGING-ADMIN-NEW-TAB-SESSION-FIX-$Stamp"
New-Item -ItemType Directory -Path $WorkRoot -Force | Out-Null
Expand-Archive -LiteralPath $ZipPath -DestinationPath $WorkRoot -Force

$CandidateRoot = Join-Path $WorkRoot "OnlineBazar-Staging-Ready"
$StagingPath = Join-Path $CandidateRoot "staging"
$WorkerPath = Join-Path $CandidateRoot "backend\OnlineBazar-Worker-Phase3.candidate.js"
$WranglerPath = Join-Path $CandidateRoot "wrangler.toml"
foreach ($Path in @($StagingPath, $WorkerPath, $WranglerPath)) { if (-not (Test-Path -LiteralPath $Path)) { throw "Required candidate item missing: $Path" } }

$WranglerText = Get-Content -LiteralPath $WranglerPath -Raw
if ($WranglerText -notmatch '(?m)^name\s*=\s*"royal-cloud-1518"\s*$' -or
    $WranglerText -notmatch '(?m)^database_name\s*=\s*"onlinebazar-staging-db"\s*$' -or
    $WranglerText -notmatch '(?m)^APP_ENV\s*=\s*"staging"\s*$' -or
    $WranglerText -notmatch '(?m)^OTP_MODE\s*=\s*"test"\s*$') { throw "Staging Worker/D1 configuration validation failed." }

$VersionOutput = (& npx.cmd wrangler --version 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $VersionOutput -notmatch '^\d+\.\d+\.\d+$') { throw "Wrangler CLI check failed. Output: $VersionOutput" }

Push-Location $CandidateRoot
try {
    node --check "$WorkerPath"
    if ($LASTEXITCODE -ne 0) { throw "Worker syntax check failed." }
    node scripts\check_superadmin_department_pages.mjs
    if ($LASTEXITCODE -ne 0) { throw "Existing department/admin policy check failed." }
    node scripts\check_20_admin_page_connections.mjs
    if ($LASTEXITCODE -ne 0) { throw "20-page URL/API connection check failed." }
    node scripts\check_three_admin_ui_fixes.mjs
    if ($LASTEXITCODE -ne 0) { throw "Three admin UI regression checks failed." }
    node scripts\check_admin_new_tab_session.mjs
    if ($LASTEXITCODE -ne 0) { throw "Admin new-tab session handoff check failed." }
}
finally { Pop-Location }

Write-Host ""
Write-Host "All local checks passed. Deploying Pages only to onlinebazar-staging..." -ForegroundColor Green
Write-Host "No Worker deployment and no D1 migration will be run by this script." -ForegroundColor Yellow
& npx.cmd wrangler pages deploy "$StagingPath" --project-name onlinebazar-staging --branch integration/phase3-hardening
if ($LASTEXITCODE -ne 0) { throw "Staging Pages deployment failed. No Worker or D1 deployment was attempted." }
Write-Host "Staging Pages deployment command completed." -ForegroundColor Green

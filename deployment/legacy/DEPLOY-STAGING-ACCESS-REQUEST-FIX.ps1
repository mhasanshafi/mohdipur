$ErrorActionPreference = 'Stop'
$root = Join-Path $HOME 'Documents\OnlineBazar-Deploy-Candidate'
if (!(Test-Path (Join-Path $root 'wrangler.toml'))) { throw "OnlineBazar project root not found: $root" }
$package = $PSScriptRoot
$worker = Join-Path $root 'backend\OnlineBazar-Worker-Phase3.candidate.js'
$dashboard = Join-Path $root 'staging\admin-dashboard.html'
$migration = Join-Path $root 'migrations\staging\0023_admin_access_requests.sql'
foreach ($path in @((Split-Path $worker),(Split-Path $dashboard),(Split-Path $migration))) { New-Item -ItemType Directory -Force -Path $path | Out-Null }
Copy-Item (Join-Path $package 'backend\OnlineBazar-Worker-Phase3.candidate.js') $worker -Force
Copy-Item (Join-Path $package 'staging\admin-dashboard.html') $dashboard -Force
Copy-Item (Join-Path $package 'migrations\staging\0023_admin_access_requests.sql') $migration -Force
Push-Location $root
try {
  Write-Host 'Checking Worker syntax...' -ForegroundColor Cyan
  Get-Content -LiteralPath $worker -Raw | node --check --input-type=module
  if ($LASTEXITCODE -ne 0) { throw 'Worker syntax check failed; no deployment attempted.' }
  Write-Host 'Checking Cloudflare account...' -ForegroundColor Cyan
  npx.cmd wrangler whoami
  if ($LASTEXITCODE -ne 0) { throw 'Wrangler authentication failed; no deployment attempted.' }
  Write-Host 'Applying ONLY Staging D1 migration 0023...' -ForegroundColor Cyan
  npx.cmd wrangler d1 execute onlinebazar-staging-db --remote --yes --file=migrations/staging/0023_admin_access_requests.sql --config wrangler.toml
  if ($LASTEXITCODE -ne 0) { throw 'Staging D1 migration failed; deployment stopped.' }
  Write-Host 'Deploying Staging Worker...' -ForegroundColor Cyan
  npx.cmd wrangler deploy --config wrangler.toml
  if ($LASTEXITCODE -ne 0) { throw 'Staging Worker deploy failed.' }
  Write-Host 'Deploying Staging Pages ONLY...' -ForegroundColor Cyan
  npx.cmd wrangler pages deploy staging --project-name onlinebazar-staging --branch integration/phase3-hardening
  if ($LASTEXITCODE -ne 0) { throw 'Staging Pages deploy failed.' }
  Write-Host 'Staging deploy commands completed. Run browser/API acceptance tests before Production.' -ForegroundColor Green
} finally { Pop-Location }

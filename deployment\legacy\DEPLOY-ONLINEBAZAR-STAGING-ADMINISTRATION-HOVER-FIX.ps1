$ErrorActionPreference = 'Stop'
$Root = Join-Path $HOME 'Documents\OnlineBazar-Deploy-Candidate'
$Zip = Join-Path $Root 'OnlineBazar-STAGING-ADMINISTRATION-HOVER-FIX.zip'
if (!(Test-Path -LiteralPath $Zip)) { throw "ZIP must be saved inside the project root: $Zip" }
$Work = Join-Path $Root ('_staging-admin-hover-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $Work | Out-Null
try {
  Expand-Archive -LiteralPath $Zip -DestinationPath $Work -Force
  $Project = Join-Path $Work 'OnlineBazar-Staging-Ready'
  $Pages = Join-Path $Project 'staging'
  $HtmlFile = Join-Path $Pages 'admin-dashboard.html'
  if (!(Test-Path -LiteralPath $HtmlFile)) { throw 'Expected staging/admin-dashboard.html is missing.' }
  $Html = Get-Content -LiteralPath $HtmlFile -Raw
  if ($Html -notmatch 'প্রশাসনিক বিভাগ / Administration') { throw 'Bilingual Administration heading validation failed.' }
  $LinkCount = [regex]::Matches($Html, '(?is)<a\b(?=[^>]*\bclass\s*=\s*["''][^"'']*\bob-super-department-link\b)[^>]*>').Count
  if ($LinkCount -ne 13) { throw "Expected exactly 13 department links; found $LinkCount." }
  if ($Html -notmatch 'ob-administration-section-hover-only-fix' -or $Html -notmatch 'background:transparent!important' -or $Html -notmatch 'background:#263b5d!important') { throw 'Hover-only CSS validation failed.' }
  $WranglerVersionOutput = (& npx.cmd wrangler --version 2>&1 | Out-String)
  if ($LASTEXITCODE -ne 0 -or $WranglerVersionOutput -notmatch '(?m)^\s*\d+\.\d+\.\d+\s*$') { throw "Wrangler CLI check failed. Output: $WranglerVersionOutput" }
  Write-Host 'Validated: bilingual heading; 13 department links; transparent normal state; hover background.' -ForegroundColor Green
  Write-Host 'Deploying ONLY Staging Pages: onlinebazar-staging. No Worker, D1, or Production changes.' -ForegroundColor Yellow
  Push-Location $Project
  try {
    & npx.cmd wrangler pages deploy $Pages --project-name onlinebazar-staging --branch integration/phase3-hardening
    if ($LASTEXITCODE -ne 0) { throw "Staging Pages deployment failed: exit code $LASTEXITCODE" }
  } finally { Pop-Location }
  Write-Host 'Staging Pages deployment completed. Worker, D1, and Production were not touched.' -ForegroundColor Green
} finally {
  # Preserve the extracted package under the one project root for audit; do not delete user data.
}

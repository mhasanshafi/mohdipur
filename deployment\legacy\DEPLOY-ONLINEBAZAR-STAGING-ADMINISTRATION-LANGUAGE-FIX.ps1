$ErrorActionPreference = 'Stop'
$Root = Join-Path $HOME 'Documents\OnlineBazar-Deploy-Candidate'
$Zip = Join-Path $Root 'OnlineBazar-STAGING-ADMINISTRATION-LANGUAGE-FIX.zip'
if (!(Test-Path -LiteralPath $Zip)) { throw "Save the corrected ZIP inside the project root: $Zip" }
$Work = Join-Path $Root ('_staging-admin-language-fix-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
New-Item -ItemType Directory -Path $Work | Out-Null
Expand-Archive -LiteralPath $Zip -DestinationPath $Work -Force
$Project = Join-Path $Work 'OnlineBazar-Staging-Ready'
$Pages = Join-Path $Project 'staging'
$HtmlFile = Join-Path $Pages 'admin-dashboard.html'
if (!(Test-Path -LiteralPath $HtmlFile)) { throw 'Expected staging/admin-dashboard.html is missing.' }
$Html = Get-Content -LiteralPath $HtmlFile -Raw
if ($Html -notmatch 'id="obAdministrationHeading"' -or $Html -notmatch 'Administration":"প্রশাসনিক বিভাগ"' -or $Html -match 'প্রশাসনিক বিভাগ / Administration') { throw 'Language-specific heading validation failed.' }
$LinkCount = [regex]::Matches($Html, '(?is)<a\b(?=[^>]*\bclass\s*=\s*["''][^"'']*\bob-super-department-link\b)[^>]*>').Count
if ($LinkCount -ne 13) { throw "Expected exactly 13 department links; found $LinkCount." }
if ($Html -notmatch 'ob-administration-section-hover-only-fix' -or $Html -notmatch 'background:transparent!important' -or $Html -notmatch 'background:#263b5d!important') { throw 'Hover-only CSS validation failed.' }
$VersionOutput = (& npx.cmd wrangler --version 2>&1 | Out-String).Trim()
if ($LASTEXITCODE -ne 0 -or $VersionOutput -notmatch '(?m)^\s*\d+\.\d+\.\d+\s*$') { throw "Wrangler CLI check failed. Output: $VersionOutput" }
Write-Host 'Validated: Bengali/English switch, horizontal heading, 13 links, hover-only backgrounds.' -ForegroundColor Green
Write-Host 'Deploying ONLY Staging Pages: onlinebazar-staging. Worker, D1, and Production are untouched.' -ForegroundColor Yellow
Push-Location $Project
try {
  & npx.cmd wrangler pages deploy $Pages --project-name onlinebazar-staging --branch integration/phase3-hardening
  if ($LASTEXITCODE -ne 0) { throw "Staging Pages deployment failed: exit code $LASTEXITCODE" }
} finally { Pop-Location }
Write-Host 'Staging Pages deployment completed. Worker, D1, and Production were not touched.' -ForegroundColor Green

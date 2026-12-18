$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem

# One permanent project root. All ZIP, scripts, and extracted deploy files stay beneath it.
$root = Join-Path $HOME 'Documents\OnlineBazar-Deploy-Candidate'
$zip = Join-Path $root 'OnlineBazar-STAGING-LEFT-5-MENUS-REMOVED-FINAL.zip'
if (!(Test-Path -LiteralPath $zip)) { throw "Required ZIP not found in the project root: $zip. Save the ZIP beside this script." }

$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$work = Join-Path $root ("_staging-deploy-work-" + $stamp)
$project = Join-Path $work 'OnlineBazar-Staging-Ready'
$pages = Join-Path $project 'staging'
$entryName = 'OnlineBazar-Staging-Ready/staging/admin-dashboard.html'
$removed = @('superGroup-riders','superGroup-vendors','superGroup-products','superGroup-buyers','superGroup-orders')

# Validate the ZIP itself before extracting anything.
$archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
try {
  $entry = $archive.GetEntry($entryName)
  if ($null -eq $entry) { throw "ZIP missing expected dashboard: $entryName" }
  $reader = New-Object System.IO.StreamReader($entry.Open())
  try { $html = $reader.ReadToEnd() } finally { $reader.Dispose() }
} finally { $archive.Dispose() }
foreach ($target in $removed) { if ($html.Contains($target)) { throw "Old generated sidebar group remains in ZIP: $target. Deployment stopped." } }
$rightCount = [regex]::Matches($html, '(?is)<a\b(?=[^>]*\bclass\s*=\s*["''][^"'']*\bob-super-rule-right-link\b)[^>]*>').Count
if ($rightCount -ne 7) { throw "Expected exactly 7 right-side links; found $rightCount. Deployment stopped." }
if ($html -notmatch 'superGroup-admin' -or $html -notmatch 'superGroup-staff' -or $html -notmatch 'id="superAdminDepartmentSubmenu"') { throw 'Required Control or Department navigation missing. Deployment stopped.' }

# Extract to a fresh child folder; never delete, rename, or overwrite the existing working project.
New-Item -ItemType Directory -Force -Path $work | Out-Null
Expand-Archive -LiteralPath $zip -DestinationPath $work
$file = Join-Path $pages 'admin-dashboard.html'
if (!(Test-Path -LiteralPath $file)) { throw "Extracted dashboard not found: $file" }
$deployedHtml = Get-Content -LiteralPath $file -Raw
foreach ($target in $removed) { if ($deployedHtml.Contains($target)) { throw "Old generated sidebar group remains after extraction: $target. Deployment stopped." } }
$rightCount = [regex]::Matches($deployedHtml, '(?is)<a\b(?=[^>]*\bclass\s*=\s*["''][^"'']*\bob-super-rule-right-link\b)[^>]*>').Count
if ($rightCount -ne 7) { throw "Extracted dashboard has $rightCount right-side links; expected 7. Deployment stopped." }

Write-Host 'Verified: five old generated sidebar groups removed; exactly seven right-side links retained; Control and Department retained.' -ForegroundColor Green
Write-Host "Using one project root: $root" -ForegroundColor Cyan
Write-Host 'Deploying ONLY Staging Pages. Existing project folder, Worker, and Production are untouched.' -ForegroundColor Cyan
Push-Location $project
try {
  & npx.cmd wrangler pages deploy $pages --project-name onlinebazar-staging --branch integration/phase3-hardening
  if ($LASTEXITCODE -ne 0) { throw "Wrangler deploy failed with exit code $LASTEXITCODE" }
} finally { Pop-Location }
Write-Host 'Staging Pages deployment completed. Production and Worker were not deployed.' -ForegroundColor Green

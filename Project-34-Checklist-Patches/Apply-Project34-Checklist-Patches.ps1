[CmdletBinding()]
param(
    [switch]$Apply,
    [string]$RollbackFrom
)

$ErrorActionPreference = "Stop"
Set-StrictMode -Version Latest

# Run this script from the extracted Project-34 project root.
$ProjectRoot = (Get-Location).Path
$Commit = "ff6777878f8776119bf8cb559b6a694f0cdb86d4"
$Repo = "mhasanshafi/mohdipur"
$PatchRoot = "Project-34-Checklist-Patches"

$Files = @(
    @{ Source = "staging/staff-history.html"; Destination = "staging/staff-history.html" },
    @{ Source = "staging/super-admin-history-center.html"; Destination = "staging/super-admin-history-center.html" },
    @{ Source = "staging/Additional-Admin-Dashboard.html"; Destination = "staging/Additional-Admin-Dashboard.html" },
    @{ Source = "staging/admin-dashboard.html"; Destination = "staging/admin-dashboard.html" },
    @{ Source = "backend/OnlineBazar-Worker-Phase3.candidate.js"; Destination = "backend/OnlineBazar-Worker-Phase3.candidate.js" }
)

if ($RollbackFrom) {
    $backup = (Resolve-Path -LiteralPath $RollbackFrom).Path
    foreach ($item in $Files) {
        $source = Join-Path $backup $item.Destination
        $target = Join-Path $ProjectRoot $item.Destination
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) {
            throw "Backup file missing: $source"
        }
        if (-not (Test-Path -LiteralPath (Split-Path -Parent $target) -PathType Container)) {
            throw "Target folder missing: $(Split-Path -Parent $target)"
        }
    }
    foreach ($item in $Files) {
        Copy-Item -LiteralPath (Join-Path $backup $item.Destination) -Destination (Join-Path $ProjectRoot $item.Destination) -Force
    }
    Write-Host "Rollback completed from: $backup" -ForegroundColor Green
    exit 0
}

foreach ($required in @("wrangler.toml", "staging", "backend")) {
    if (-not (Test-Path -LiteralPath (Join-Path $ProjectRoot $required))) {
        throw "Run from the extracted Project-34 project root. Required item not found: $required"
    }
}
foreach ($item in $Files) {
    $target = Join-Path $ProjectRoot $item.Destination
    if (-not (Test-Path -LiteralPath $target -PathType Leaf)) {
        throw "Expected original project file not found: $($item.Destination)"
    }
}

$tempRoot = Join-Path ([IO.Path]::GetTempPath()) ("OnlineBazar-Project34-Patches-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempRoot | Out-Null
$downloaded = @()
try {
    foreach ($item in $Files) {
        $urlPath = $item.Source.Replace("\", "/")
        $url = "https://raw.githubusercontent.com/$Repo/$Commit/$PatchRoot/$urlPath"
        $tempFile = Join-Path $tempRoot ([IO.Path]::GetFileName($item.Destination))
        Invoke-WebRequest -Uri $url -OutFile $tempFile -UseBasicParsing
        if (-not (Test-Path -LiteralPath $tempFile -PathType Leaf) -or (Get-Item -LiteralPath $tempFile).Length -lt 100) {
            throw "Patch download failed or was unexpectedly small: $($item.Source)"
        }
        $downloaded += @{ Destination = $item.Destination; TempFile = $tempFile; SHA256 = (Get-FileHash -LiteralPath $tempFile -Algorithm SHA256).Hash }
    }

    Write-Host "Project root: $ProjectRoot"
    Write-Host "Pinned patch commit: $Commit"
    Write-Host "Files ready: $($downloaded.Count)"
    foreach ($item in $downloaded) {
        Write-Host ("  {0}  SHA256 {1}" -f $item.Destination, $item.SHA256)
    }

    if (-not $Apply) {
        Write-Host ""
        Write-Host "DRY RUN ONLY. No project files were changed." -ForegroundColor Yellow
        Write-Host "Review the list above, then rerun with: -Apply"
        exit 0
    }

    $backupRoot = Join-Path $ProjectRoot ("backups/Project34-Checklist-" + (Get-Date -Format "yyyyMMdd-HHmmss"))
    New-Item -ItemType Directory -Path $backupRoot -Force | Out-Null
    foreach ($item in $Files) {
        $source = Join-Path $ProjectRoot $item.Destination
        $backupFile = Join-Path $backupRoot $item.Destination
        New-Item -ItemType Directory -Path (Split-Path -Parent $backupFile) -Force | Out-Null
        Copy-Item -LiteralPath $source -Destination $backupFile
    }

    try {
        foreach ($item in $downloaded) {
            Copy-Item -LiteralPath $item.TempFile -Destination (Join-Path $ProjectRoot $item.Destination) -Force
        }
    }
    catch {
        foreach ($item in $Files) {
            $backupFile = Join-Path $backupRoot $item.Destination
            if (Test-Path -LiteralPath $backupFile -PathType Leaf) {
                Copy-Item -LiteralPath $backupFile -Destination (Join-Path $ProjectRoot $item.Destination) -Force
            }
        }
        throw "Patch copy failed. Original files were restored from $backupRoot. Details: $($_.Exception.Message)"
    }

    Write-Host ""
    Write-Host "All five files were replaced. Backup saved at: $backupRoot" -ForegroundColor Green
    Write-Host "No deployment, Worker publish, or database migration was run."
    Write-Host ('Rollback command: .\Apply-Project34-Checklist-Patches.ps1 -RollbackFrom "' + $backupRoot + '"')
}
finally {
    if (Test-Path -LiteralPath $tempRoot) {
        Remove-Item -LiteralPath $tempRoot -Recurse -Force
    }
}

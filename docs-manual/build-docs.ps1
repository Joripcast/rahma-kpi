<#
.SYNOPSIS
  1) Memastikan PATH penting Windows (PowerShell, System32, Node.js, Git) terdaftar di User PATH.
  2) Mengambil 10 screenshot terbaru (jika server http://localhost:3456 aktif) dan merender:
     - docs-manual/User-Manual.pdf
     - docs-manual/rahma-ppt.pdf
#>

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

# 1. Perbaiki User PATH (non-destruktif)
$requiredPaths = @(
  "C:\Windows\System32\WindowsPowerShell\v1.0",
  "C:\Windows\System32",
  "C:\Windows",
  "C:\Program Files\nodejs",
  "C:\Program Files\Git\cmd"
)

$currentUserPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not $currentUserPath) { $currentUserPath = "" }
$existingEntries = $currentUserPath -split ";" | Where-Object { $_ -ne "" }

$added = @()
foreach ($p in $requiredPaths) {
  if ((Test-Path $p) -and ($existingEntries -notcontains $p)) {
    $existingEntries += $p
    $added += $p
  }
}

if ($added.Count -gt 0) {
  $newUserPath = ($existingEntries -join ";")
  [Environment]::SetEnvironmentVariable("Path", $newUserPath, "User")
  Write-Host "[PATH] Ditambahkan ke User PATH: $($added -join ', ')" -ForegroundColor Green
  Write-Host "[PATH] Restart Antigravity IDE / terminal agar PATH baru aktif di semua proses." -ForegroundColor Yellow
} else {
  Write-Host "[PATH] Semua direktori penting sudah terdaftar." -ForegroundColor Cyan
}

# Pastikan sesi ini langsung memiliki PATH lengkap
$env:PATH = (($requiredPaths + ($env:PATH -split ";")) | Select-Object -Unique) -join ";"

# 2. Temukan node.exe
$nodeExe = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $nodeExe) {
  $nodeExe = @(
    "C:\Program Files\nodejs\node.exe",
    "C:\Program Files (x86)\nodejs\node.exe",
    "$env:LOCALAPPDATA\Programs\nodejs\node.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}

if (-not $nodeExe) {
  throw "node.exe tidak ditemukan. Pasang Node.js LTS terlebih dahulu (winget install OpenJS.NodeJS.LTS)."
}

# 3. Cek apakah server RAHMA aktif di http://localhost:3456
$baseUrl = if ($env:RAHMA_URL) { $env:RAHMA_URL } else { "http://localhost:3456" }
$serverUp = $false
try {
  $resp = Invoke-WebRequest -Uri "$baseUrl/" -UseBasicParsing -TimeoutSec 3
  if ($resp.StatusCode -ge 200 -and $resp.StatusCode -lt 500) {
    $serverUp = $true
  }
} catch {
  $serverUp = $false
}

# 4. Generate User-Manual.pdf (+ 10 screenshot jika server aktif)
if ($serverUp) {
  Write-Host "[PDF] Server aktif di $baseUrl -> mengambil 10 screenshot & merender User-Manual.pdf..." -ForegroundColor Cyan
  & $nodeExe "docs-manual/generate-pdf.js"
} else {
  Write-Host "[WARN] Server tidak terdeteksi di $baseUrl -> merender User-Manual.pdf dari screenshot yang ada (--pdf-only)." -ForegroundColor Yellow
  & $nodeExe "docs-manual/generate-pdf.js" "--pdf-only"
}

if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan docs-manual/generate-pdf.js" }

# 5. Generate rahma-ppt.pdf (14 slide 16:9)
Write-Host "[PPT] Merender docs-manual/rahma-ppt.pdf..." -ForegroundColor Cyan
& $nodeExe "docs-manual/generate-presentation-pdf.js"
if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan docs-manual/generate-presentation-pdf.js" }

# 6. Generate RAHMA-Blueprint-BRD-FRD-Flow.pdf (A4 Portrait + Rendered Flow Diagrams)
Write-Host "[BLUEPRINT] Merender docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf..." -ForegroundColor Cyan
& $nodeExe "docs-manual/generate-blueprint-pdf.js"
if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan docs-manual/generate-blueprint-pdf.js" }

# 7. Generate rahma-ppt.pptx (14 slide 16:9 presisi sama dengan rahma-ppt.pdf)
Write-Host "[PPTX] Mengonversi ke docs-manual/rahma-ppt.pptx..." -ForegroundColor Cyan
& $nodeExe "docs-manual/convert-to-pptx.js"
if ($LASTEXITCODE -ne 0) { throw "Gagal menjalankan docs-manual/convert-to-pptx.js" }

Write-Host "`nSelesai! Output:" -ForegroundColor Green
Write-Host " - docs-manual/User-Manual.pdf"
Write-Host " - docs-manual/rahma-ppt.pdf"
Write-Host " - docs-manual/RAHMA-Blueprint-BRD-FRD-Flow.pdf"
Write-Host " - docs-manual/rahma-ppt.pptx"

# Install and optimize the exact 1080p Flow video used in the launch landing.
# Run from truco3d-landing:
# powershell.exe -ExecutionPolicy Bypass -File scripts/install-launch-video.ps1
param([string]$Source = "", [int]$Crf = 27)
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$targetDir = Join-Path $root "apps\web\public\launch"
New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
if ([string]::IsNullOrWhiteSpace($Source)) {
  $downloads = Join-Path $env:USERPROFILE "Downloads"
  $files = @(Get-ChildItem -LiteralPath $downloads -File | Where-Object { $_.Name -like "Anthropomorphic_animals_playing_*1080p*" -and $_.Extension -in @(".mp4", ".webm", ".mov", ".mkv") } | Sort-Object LastWriteTime -Descending)
  if ($files.Count -eq 0) { throw "No encontré un video *1080p* en Descargas. Pasá la ruta completa con -Source." }
  $Source = $files[0].FullName
}
if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) { throw "No existe el video: $Source" }
$ffmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue
if ($ffmpegCmd) {
  $destination = Join-Path $targetDir "hero-pulperia.mp4"
  Write-Host "Optimizando video con FFmpeg..." -ForegroundColor Cyan
  & ffmpeg -y -hide_banner -loglevel error -i $Source -map 0:v:0 -an -vf "scale=1920:-2,fps=30" -c:v libx264 -preset medium -crf $Crf -pix_fmt yuv420p -movflags +faststart $destination
  if ($LASTEXITCODE -ne 0) { throw "Falló la codificación con FFmpeg." }
  $poster = Join-Path $targetDir "hero-pulperia.png"
  & ffmpeg -y -hide_banner -loglevel error -i $Source -frames:v 1 -update 1 $poster
  if ($LASTEXITCODE -ne 0) { Write-Warning "No pude generar el poster; se seguirá usando la imagen ya instalada." }
} else {
  $ext = [System.IO.Path]::GetExtension($Source).ToLowerInvariant()
  if ($ext -notin @(".mp4", ".webm")) { throw "El video no es MP4/WebM. Instalá FFmpeg y ejecutá nuevamente." }
  $destination = Join-Path $targetDir ("hero-pulperia" + $ext)
  Copy-Item -LiteralPath $Source -Destination $destination -Force
  Write-Warning "FFmpeg no disponible: copié el video sin comprimir. Para optimizar: winget install Gyan.FFmpeg"
}
$size = (Get-Item -LiteralPath $destination).Length
Write-Host "Video instalado correctamente:" -ForegroundColor Green
Write-Host $destination
Write-Host ("Tamaño: {0:N2} MB" -f ($size / 1MB))
Write-Host "Fuente: $Source"
Write-Host "Actualizá http://localhost:3000 con Ctrl + Shift + R."

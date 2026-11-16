# Install the original artwork selected by the user as the pre-launch hero.
# Run: powershell.exe -ExecutionPolicy Bypass -File scripts/install-launch-hero.ps1
# The input may have a .gif extension while actually containing a PNG frame.
param([string]$Source = "")
$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$destDir = Join-Path $repoRoot "apps/web/public/launch"
$dest = Join-Path $destDir "hero-pulperia.png"

if ([string]::IsNullOrWhiteSpace($Source)) {
  $downloadFolder = Join-Path $env:USERPROFILE "Downloads"
  $candidates = @(Get-ChildItem -LiteralPath $downloadFolder -File -ErrorAction Stop |
    Where-Object { $_.Name.StartsWith("Anthropomorphic_animals_playing_", [System.StringComparison]::OrdinalIgnoreCase) } |
    Sort-Object LastWriteTime -Descending)
  if ($candidates.Count -eq 0) {
    throw "No encontré el archivo en Descargas. Ejecutá el script con -Source 'C:\Users\bauti\Downloads\archivo.gif'."
  }
  $Source = $candidates[0].FullName
}
if (-not (Test-Path -LiteralPath $Source -PathType Leaf)) {
  throw "El archivo de entrada no existe: $Source"
}
New-Item -ItemType Directory -Path $destDir -Force | Out-Null

$bytes = [System.IO.File]::ReadAllBytes($Source)
if ($bytes.Length -lt 8) { throw "El archivo está vacío o es inválido." }
$isPng = $bytes[0] -eq 137 -and $bytes[1] -eq 80 -and $bytes[2] -eq 78 -and $bytes[3] -eq 71
if ($isPng) {
  [System.IO.File]::WriteAllBytes($dest, $bytes)
} else {
  Add-Type -AssemblyName System.Drawing
  $image = [System.Drawing.Image]::FromFile($Source)
  try {
    # Converts only the first frame if the file really is an animated GIF.
    # For animated playback export a proper MP4/WebM from Google Flow.
    $image.Save($dest, [System.Drawing.Imaging.ImageFormat]::Png)
  } finally {
    $image.Dispose()
  }
}

Write-Host "Portada original instalada:" -ForegroundColor Green
Write-Host $dest
Write-Host "Fuente: $Source"
Write-Host "Ahora reiniciá/actualizá localhost:3000 si el navegador no muestra la imagen."

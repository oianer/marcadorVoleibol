#requires -Version 7.0
# Descarga en `vendor/` la compilación de FFmpeg que usan CI y el ejecutable, y devuelve su carpeta.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"

$version = "8.1.2"
$sha256 = "db580001caa24ac104c8cb856cd113a87b0a443f7bdf47d8c12b1d740584a2ec"
$name = "ffmpeg-$version-essentials_build"
$vendor = Join-Path $PSScriptRoot "vendor"
$zip = Join-Path $vendor "$name.zip"
$folder = Join-Path $vendor $name

New-Item -ItemType Directory -Force $vendor | Out-Null
if (-not (Test-Path $zip) -or (Get-FileHash $zip -Algorithm SHA256).Hash -ne $sha256) {
    Invoke-WebRequest "https://github.com/GyanD/codexffmpeg/releases/download/$version/$name.zip" -OutFile $zip
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $sha256) { throw "La huella de FFmpeg no coincide" }
}
# Siempre desde el ZIP comprobado.
if (Test-Path $folder) { Remove-Item -Recurse -Force $folder }
Expand-Archive $zip -DestinationPath $vendor
$folder

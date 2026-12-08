#requires -Version 7.0
# Genera `dist/VolleyScore Renderer/` y su ZIP para publicar. Necesita Python 3.12 y conexión.
$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $true

$renderer = $PSScriptRoot
$repository = Split-Path $renderer
$build = Join-Path $renderer "build"
$dist = Join-Path $renderer "dist"
$app = Join-Path $dist "VolleyScore Renderer"
$version = [regex]::Match(
    (Get-Content -Raw "$renderer/src/volleyscore_renderer/__init__.py"), '__version__ = "([^"]+)"'
).Groups[1].Value
if (-not $version) { throw "No se encuentra la versión" }

$ffmpeg = & "$renderer/fetch-ffmpeg.ps1"

# Un entorno nuevo, para que no entre en el ejecutable nada más de lo fijado.
$venv = Join-Path $build "venv"
if (Test-Path $build) { Remove-Item -Recurse -Force $build }
if (Test-Path $dist) { Remove-Item -Recurse -Force $dist }
py -3.12 -m venv $venv
$python = Join-Path $venv "Scripts/python.exe"
& $python -m pip install --quiet --disable-pip-version-check -r "$renderer/requirements-build.txt"

& $python -m PyInstaller --noconfirm --onedir --windowed --log-level WARN `
    --name "VolleyScore Renderer" `
    --paths "$renderer/src" `
    --add-data "$repository/fonts;fonts" `
    --distpath $dist --workpath "$build/pyinstaller" --specpath $build `
    "$renderer/src/volleyscore_renderer/__main__.py"

# FFmpeg va junto al programa, que lo busca ahí antes que en el PATH.
Copy-Item "$ffmpeg/bin/ffmpeg.exe", "$ffmpeg/bin/ffprobe.exe" $app
Copy-Item "$renderer/bundle/LEEME.txt" $app

$licenses = New-Item -ItemType Directory "$app/licencias"
Copy-Item "$ffmpeg/LICENSE" "$licenses/FFmpeg-GPL.txt"
Copy-Item "$ffmpeg/README.txt" "$licenses/FFmpeg-compilacion.txt"
$base = & $python -c "import sys; print(sys.base_prefix)"
Copy-Item "$base/LICENSE.txt" "$licenses/Python-Tcl-Tk.txt"
$resvg = & $python -c "from importlib.metadata import distribution; print(distribution('resvg_py').locate_file('resvg_py-0.5.0.dist-info/licenses/LICENSE'))"
Copy-Item $resvg "$licenses/resvg_py.txt"
foreach ($font in Get-ChildItem -Directory "$repository/fonts") {
    Copy-Item "$($font.FullName)/OFL.txt" "$licenses/fuente-$($font.Name)-OFL.txt"
}

$zip = Join-Path $dist "VolleyScore-Renderer-$version-windows-x64.zip"
Compress-Archive -Path $app -DestinationPath $zip
$hash = (Get-FileHash $zip -Algorithm SHA256).Hash.ToLower()
Set-Content "$zip.sha256" "$hash  $(Split-Path $zip -Leaf)"
$zip

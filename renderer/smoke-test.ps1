#requires -Version 7.0
# Genera un vídeo y abre la interfaz con el programa empaquetado, sin Python ni FFmpeg en el PATH y en una ruta con
# espacios, tildes y eñes. Uso: ./smoke-test.ps1 [-App <carpeta del programa>]
param([string]$App = (Join-Path $PSScriptRoot "dist/VolleyScore"))
$ErrorActionPreference = "Stop"
$PSNativeCommandUseErrorActionPreference = $true

$App = (Resolve-Path $App).Path
$work = Join-Path ([IO.Path]::GetTempPath()) "volleyscore-prueba-$PID"
$folder = Join-Path $work "Vídeos/Temporada 26"
New-Item -ItemType Directory -Force $folder | Out-Null
try {
    $package = Join-Path $folder "Partido Peñón.zip"
    Copy-Item "$PSScriptRoot/../fixtures/match.zip" $package
    $video = Join-Path $folder "Peñón.mp4"
    & "$App/ffmpeg.exe" -v error -f lavfi -i "testsrc2=size=640x360:rate=30:duration=60" `
        -f lavfi -i "sine=frequency=440:duration=60" -c:v libx264 -preset ultrafast -pix_fmt yuv420p `
        -c:a aac $video

    $start = [Diagnostics.ProcessStartInfo]::new("$App/VolleyScore.exe")
    foreach ($argument in "--self-test", $package, $video, $folder) { $start.ArgumentList.Add($argument) }
    $start.Environment["PATH"] = "$env:SystemRoot\System32;$env:SystemRoot"
    $start.Environment["LOCALAPPDATA"] = $work
    foreach ($name in "PYTHONHOME", "PYTHONPATH", "TCL_LIBRARY", "TK_LIBRARY") {
        [void]$start.Environment.Remove($name)
    }
    $process = [Diagnostics.Process]::Start($start)
    if (-not $process.WaitForExit(600000)) {
        $process.Kill($true)
        throw "El programa no ha terminado en 10 minutos"
    }

    $log = Join-Path $work "VolleyScore/registro.txt"
    $text = (Test-Path $log) ? (Get-Content -Raw $log) : "(sin registro)"
    if ($process.ExitCode -ne 0) { throw "El programa ha fallado ($($process.ExitCode)):`n$text" }
    $results = Get-ChildItem $folder -File | Where-Object Name -Like "* - marcador.*"
    $kinds = ($results.Extension | Sort-Object) -join " "
    if ($kinds -ne ".mov .mp4") { throw "Se esperaban un MOV y un MP4:`n$text" }
    if (-not $text.Contains("Interface test: passed")) { throw "No se ha probado la interfaz:`n$text" }
    if (-not $text.Contains((Join-Path $App "ffmpeg.exe"))) { throw "No ha usado su propio FFmpeg:`n$text" }
    $results | ForEach-Object { "Generado: $($_.Name) ($($_.Length) bytes)" }
    "Prueba superada: $App"
}
finally {
    Remove-Item -Recurse -Force $work
}

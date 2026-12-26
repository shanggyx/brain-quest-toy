$ErrorActionPreference = "Stop"
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
    node build.cjs
    if ($LASTEXITCODE) { throw "Web build failed" }
    $assets = @("index.html", "runtime/quests.js", "runtime/cpp.js", "runtime/py.js", "runtime/notices.js",
        "runtime/meadow-bgm.mp3", "runtime/clockwork.mp3", "runtime/lantern.mp3", "runtime/library.mp3", "runtime/dash.mp3")
    if (Test-Path -LiteralPath 'runtime/std-pch.js') { $assets += 'runtime/std-pch.js' }
    foreach ($asset in $assets) { if (!(Test-Path -LiteralPath $asset -PathType Leaf)) { throw "Missing $asset" } }
    tar.exe -a -cf brain-quest-toy.zip @assets
    if ($LASTEXITCODE) { throw "ZIP packaging failed" }
    $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    if (!(Test-Path $csc)) { $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe" }
    & $csc /nologo /target:winexe /platform:anycpu /codepage:65001 /optimize+ /r:System.IO.Compression.dll /r:System.Windows.Forms.dll /win32icon:windows\BrainQuest.ico /resource:brain-quest-toy.zip,game.zip /out:BrainQuest.exe windows\BrainQuest.cs
    if ($LASTEXITCODE) { throw "Windows build failed" }
    Get-FileHash -Algorithm SHA256 -Path BrainQuest.exe,brain-quest-toy.zip
} finally { Pop-Location }

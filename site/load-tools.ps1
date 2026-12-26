# Optional, machine-specific executable paths. Explicit environment values win.
$file = Join-Path $PSScriptRoot '.local/tools.json'
if (Test-Path -LiteralPath $file -PathType Leaf) {
    $tools = Get-Content -LiteralPath $file -Raw -Encoding UTF8 | ConvertFrom-Json
    foreach ($name in 'QUEST_MAVEN','QUEST_PYTHON','PW_MODULE','CHROMIUM_PATH') {
        if (![Environment]::GetEnvironmentVariable($name,'Process') -and $tools.$name) {
            [Environment]::SetEnvironmentVariable($name,[string]$tools.$name,'Process')
        }
    }
}

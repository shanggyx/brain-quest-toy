# Run once at site startup, or keep -Watch running in a separate process.
# Prints the path of the latest complete PostgreSQL custom archive on success.
[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z_][A-Za-z0-9_]{0,62}$')][string]$Database = 'quest',
    [ValidateRange(1,65535)][int]$Port = 55440,
    [switch]$Force,
    [switch]$Watch
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$localRoot = Join-Path $PSScriptRoot '.local'
$bin = Join-Path $localRoot 'pgsql\bin'
# Keep disposable integration fixtures and their lock separate from player archives.
$folder = if ($Database -eq 'quest_test') { Join-Path $localRoot 'test-backups' } else { Join-Path $localRoot 'backups' }
$prefix = "$Database-p$Port"

function Save-QuestArchive([bool]$forceNow) {
    [void][IO.Directory]::CreateDirectory($folder)
    # A launcher and the optional monitor may both start at the same time.
    $lockPath = Join-Path $folder "$prefix.lock"
    $lock = [IO.File]::Open($lockPath, 'OpenOrCreate', 'ReadWrite', 'None')
    try {
        $latest = Get-ChildItem -LiteralPath $folder -Filter "$prefix-*.dump" -File |
            Where-Object { $_.Length -gt 0 } |
            Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
        if (!$forceNow -and $latest -and $latest.LastWriteTimeUtc -gt [DateTime]::UtcNow.AddHours(-24)) {
            return $latest.FullName
        }
        $stamp = [DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss-fff')
        $archive = Join-Path $folder "$prefix-$stamp.dump"
        $partial = "$archive.partial"
        $oldPassword = $env:PGPASSWORD
        $oldTimeout = $env:PGCONNECT_TIMEOUT
        try {
            $env:PGPASSWORD = [IO.File]::ReadAllText((Join-Path $localRoot 'pg-password')).TrimEnd([char[]]"`r`n")
            $env:PGCONNECT_TIMEOUT = '5'
            & (Join-Path $bin 'pg_dump.exe') -h 127.0.0.1 -p $Port -U quest_owner -w -Fc -d $Database -f $partial
            if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE." }
            & (Join-Path $bin 'pg_restore.exe') --list $partial | Out-Null
            if ($LASTEXITCODE -ne 0) { throw 'The archive directory is unreadable.' }
            # Interrupted writes never appear as a completed daily backup.
            [IO.File]::Move($partial, $archive)
            return $archive
        } finally {
            $env:PGPASSWORD = $oldPassword
            $env:PGCONNECT_TIMEOUT = $oldTimeout
            if (Test-Path -LiteralPath $partial) { Remove-Item -LiteralPath $partial -Force }
        }
    } finally {
        $lock.Dispose()
    }
}

$forceNow = [bool]$Force
do {
    try {
        Save-QuestArchive $forceNow
        $forceNow = $false
    } catch {
        if (!$Watch) { throw }
        Write-Warning "Backup failed. Retrying in one hour. $($_.Exception.Message)"
    }
    if ($Watch) { Start-Sleep -Seconds 3600 }
} while ($Watch)

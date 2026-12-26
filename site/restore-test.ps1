# Verify the latest archive in an isolated throwaway database. Use -Force to
# take a new snapshot first. No pg_restore command ever targets the source DB.
[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z_][A-Za-z0-9_]{0,62}$')][string]$Database = 'quest',
    [ValidateRange(1,65535)][int]$Port = 55440,
    [switch]$Force
)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$localRoot = Join-Path $PSScriptRoot '.local'
$bin = Join-Path $localRoot 'pgsql\bin'
$archive = & (Join-Path $PSScriptRoot 'backup.ps1') -Database $Database -Port $Port -Force:$Force
$checkDb = 'quest_restore_' + [Guid]::NewGuid().ToString('N')
if ($checkDb -eq $Database) { throw 'Source database name collision.' }
$connection = @('-h', '127.0.0.1', '-p', "$Port", '-U', 'quest_owner', '-w')
$oldPassword = $env:PGPASSWORD
$oldTimeout = $env:PGCONNECT_TIMEOUT
try {
    $env:PGPASSWORD = [IO.File]::ReadAllText((Join-Path $localRoot 'pg-password')).TrimEnd([char[]]"`r`n")
    $env:PGCONNECT_TIMEOUT = '5'
    & (Join-Path $bin 'createdb.exe') @connection --maintenance-db=postgres --template=template0 $checkDb
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the verification database.' }
    try {
        & (Join-Path $bin 'pg_restore.exe') @connection --single-transaction --exit-on-error -d $checkDb $archive
        if ($LASTEXITCODE -ne 0) { throw 'Verification restore failed.' }
        $sql = @'
SELECT json_build_object(
 'users', (SELECT count(*) FROM public.users),
 'saves', (SELECT count(*) FROM public.saves),
 'scores', (SELECT count(*) FROM public.scores),
 'sessions', (SELECT count(*) FROM public.sessions),
 'ranked', to_regclass('public.ranked_jobs') IS NOT NULL,
 'reviews', to_regclass('public.rejected_avatars') IS NOT NULL
);
'@
        $counts = & (Join-Path $bin 'psql.exe') @connection -X -A -t -v ON_ERROR_STOP=1 -d $checkDb -c $sql
        if ($LASTEXITCODE -ne 0 -or !$counts) { throw 'Restored table verification failed.' }
    } finally {
        # Only remove a database we successfully created in this invocation.
        & (Join-Path $bin 'dropdb.exe') @connection --maintenance-db=postgres $checkDb
        if ($LASTEXITCODE -ne 0) { throw "Could not clean up verification database $checkDb." }
    }
    Write-Output "PASS restore and cleanup. Archive $archive"
    Write-Output $counts
} finally {
    $env:PGPASSWORD = $oldPassword
    $env:PGCONNECT_TIMEOUT = $oldTimeout
}

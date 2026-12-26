# All processes started here are children of the same restricted Windows job.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$server=@{Database='quest_bench';Port=18090;PgPort=55441}
if(Test-Path '.local/db-55441/postmaster.pid'){throw 'Stop previous benchmark database first'}
$run=[guid]::NewGuid().ToString()
[IO.File]::WriteAllText("$PSScriptRoot/.local/bench-state",$run)
try {
 & ./local.ps1 @server -NoBackup -JarName $(if($env:BENCH_JAR){$env:BENCH_JAR}else{'quest-site-0.1.0'})
 [IO.File]::WriteAllText("$PSScriptRoot/.local/bench-ready",$run)
 $until=(Get-Date).AddMinutes(30)
 while((Get-Date) -lt $until -and [IO.File]::ReadAllText("$PSScriptRoot/.local/bench-state") -eq $run){Start-Sleep -Seconds 1}
}finally{ & ./local.ps1 @server -Stop }

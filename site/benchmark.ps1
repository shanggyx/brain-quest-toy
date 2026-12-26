# Grabs resources only on the local machine, no remote client or deploy target.
param([string]$Waves='2,4,6,8,24,6',[string]$Python='python.exe',[switch]$Repeat,[string]$OutputFile='bench.json')
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
try {
 if(Test-Path '.local/db-55441/postmaster.pid'){throw 'Benchmark database already running'}
 if(!(Test-Path 'target/quest-site-0.1.0.jar')){throw 'Build the website first using local.ps1 -Build'}
 if(Get-NetTCPConnection -LocalPort 18090,55441 -State Listen -ErrorAction SilentlyContinue){throw 'A benchmark port is in use'}
 $runId=[DateTime]::UtcNow.Ticks
 $shell=(Get-Process -Id $PID).Path
 $hostProcess=Start-Process -FilePath $Python -ArgumentList @('limit.py',('"{0}"' -f $shell),'-NoProfile','-File','bench-host.ps1') -PassThru -WindowStyle Hidden -RedirectStandardOutput ".local/benchmark-$runId.log" -RedirectStandardError ".local/benchmark-$runId.err"
 try{
  $ready=$false
  for($i=0;$i -lt 100;$i++){
   if($hostProcess.HasExited){throw "See .local/benchmark-$runId.err"}
   if(Test-Path '.local/bench-ready'){
    $ready=([IO.File]::ReadAllText("$PSScriptRoot/.local/bench-ready") -eq [IO.File]::ReadAllText("$PSScriptRoot/.local/bench-state")) -and (Get-Item .local/bench-ready).LastWriteTimeUtc.Ticks -ge $runId
    if($ready){break}
   }
   Start-Sleep -Seconds 1
  }
  if(!$ready){throw 'Benchmark startup timeout'}
  $options=@("--waves=$Waves","--output=$OutputFile",'--timeout=250')
  if($Repeat){$options+='--repeat'}
  & node bench.cjs @options
  if($LASTEXITCODE){throw "Some submissions failed. Inspect .local/$OutputFile"}
 }finally{
  if(!$hostProcess.HasExited){
   [IO.File]::WriteAllText("$PSScriptRoot/.local/bench-state",'stop')
   if(!$hostProcess.WaitForExit(40000)){Write-Warning 'Check benchmark shutdown'}
  }
 }
 if($hostProcess.ExitCode -ne 0){throw "See .local/benchmark-$runId.err"}
 Get-Content .local/limit.json
}finally{Pop-Location}

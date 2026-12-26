param([string]$Database='quest',[int]$Port=18088,[int]$PgPort=55440,
 [ValidateRange(0,8)][int]$Nodes=2,[ValidatePattern('^[A-Za-z0-9.-]+$')][string]$JarName='quest-site-0.1.0',
 [switch]$NodesOnly,[switch]$Build,[switch]$DbOnly,[switch]$Stop,[switch]$WebOnly,[switch]$Foreground,[switch]$NoBackup)
$ErrorActionPreference='Stop'
$environmentKeys=@('JAVA_HOME','Path','QUEST_JUDGE_KEY','QUEST_JUDGE_ORIGIN','QUEST_MAVEN','QUEST_PYTHON','PW_MODULE','CHROMIUM_PATH','JWT_SECRET','ADMIN_PASSWORD','PGPASSWORD','SERVER_PORT','DB_URL','DB_USER','SITE_ORIGIN','SPRING_SQL_INIT_MODE')
$prior=@{}
foreach($key in $environmentKeys){$prior[$key]=[Environment]::GetEnvironmentVariable($key,'Process')}
Push-Location $PSScriptRoot
try {
if($Database -notmatch '^[a-z][a-z0-9_]{0,40}$'){throw 'Invalid database name'}
$work=Join-Path $PSScriptRoot '.local'
$bin=Join-Path $work 'pgsql/bin'
$jdk=(Get-ChildItem $work -Filter 'jdk-21*' -Directory | Select-Object -First 1).FullName
if(!$jdk){$jdk=$env:JAVA_HOME}
$env:JAVA_HOME=$jdk
$env:Path="$jdk\bin;$bin;$env:Path"
$data=Join-Path $work "db-$PgPort"
$pidfile=Join-Path $work "site-$Port.pid"
if($Port -eq 18089){$pidfile=Join-Path $work "verify-$Port.pid"}
if($Stop) {
 foreach($file in @((1..8|ForEach-Object{"$pidfile.node$_"}); $pidfile; "$pidfile.backup")){
  if(Test-Path $file){
   $p=Get-Process -Id ([int](Get-Content $file -Raw)) -ErrorAction SilentlyContinue
   if($p -and [Math]::Abs($p.StartTime.ToUniversalTime().Subtract((Get-Item $file).LastWriteTimeUtc).TotalSeconds) -lt 10 -and $p.ProcessName -in @('java','node','python','python3','pwsh','powershell')){
    if($p.ProcessName -in @('node','python','python3')){
     [IO.File]::WriteAllText("$work/stop-$($p.Id)",'')
     $p.WaitForExit(4500) | Out-Null
    }
    if(!$p.HasExited){Stop-Process -Id $p.Id; $p.WaitForExit(8000) | Out-Null}
   }
  }
 }
 if(!$WebOnly -and (Test-Path "$data/postmaster.pid")){& "$bin/pg_ctl.exe" -D $data -m fast -w stop}
 return
}
& ./load-tools.ps1
if(!$NodesOnly -and !(Test-Path -LiteralPath "$bin/pg_ctl.exe")){throw 'Prepare PostgreSQL 17 under site/.local/pgsql. See site/README.md.'}
if(!$NodesOnly -and !$DbOnly -and (!$jdk -or !(Test-Path -LiteralPath "$jdk/bin/java.exe"))){throw 'Set JAVA_HOME to JDK 21 or extract it to site/.local/jdk-21*.'}
function Read-LocalKey([string]$name){
 $file=Join-Path $work $name
 if(!(Test-Path $file)){
  $buf=New-Object byte[] 36
  $rng=[Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($buf);$rng.Dispose()
  [IO.File]::WriteAllText($file,[Convert]::ToBase64String($buf))
 }
 return [IO.File]::ReadAllText($file).Trim()
}
$env:SITE_ORIGIN="http://127.0.0.1:$Port"
$env:QUEST_JUDGE_ORIGIN=$env:SITE_ORIGIN
if(!$NodesOnly){
$env:PGPASSWORD=Read-LocalKey 'pg-password'
$env:JWT_SECRET=if($Database -eq 'quest'){Read-LocalKey 'jwt-secret'}else{Read-LocalKey "jwt-$Database"}
$env:ADMIN_PASSWORD=Read-LocalKey 'admin-password'
$env:SERVER_PORT="$Port"
if(!$DbOnly -and !$Foreground){
 try{$alive=Invoke-RestMethod "http://127.0.0.1:$Port/api/health" -TimeoutSec 1}catch{$alive=$null}
 if($alive.ok){Write-Output "Already running at http://127.0.0.1:$Port";return}
}
$env:DB_URL="jdbc:postgresql://127.0.0.1:$PgPort/$Database"
$env:DB_USER='quest_owner'
$env:SITE_ORIGIN="http://127.0.0.1:$Port"
if(!(Test-Path "$data/PG_VERSION")){
 & "$bin/initdb.exe" -D $data -U quest_owner -A scram-sha-256 "--pwfile=$work/pg-password" --no-locale -E UTF8
 if($LASTEXITCODE){throw 'initdb failed'}
}
& "$bin/pg_isready.exe" -h 127.0.0.1 -U quest_owner -d postgres -p $PgPort *> $null
if($LASTEXITCODE){
 & "$bin/pg_ctl.exe" -D $data -l "$work/postgres-$PgPort.log" -o "-p $PgPort -h 127.0.0.1" -w start
 if($LASTEXITCODE){throw 'pg_ctl failed'}
}
$psql=@('-h','127.0.0.1','-p',"$PgPort",'-U','quest_owner','-d','postgres','-XAt','-v','ON_ERROR_STOP=1')
$exists=& "$bin/psql.exe" @psql -c "SELECT 1 FROM pg_database WHERE datname='$Database'"
if($LASTEXITCODE){throw 'Cannot connect to Postgres'}
if(!$exists){& "$bin/psql.exe" @psql -c "CREATE DATABASE $Database";if($LASTEXITCODE){throw 'Database creation failed'}}
if($DbOnly){return}
# Apply DDL with the bootstrap owner. The Java process gets no DDL or cluster admin rights.
$role="quest_app_$Database"
$pass=Read-LocalKey "dbpass-$Database"
if($pass -notmatch '^[a-zA-Z0-9+/]{48}$'){throw 'Local credential format mismatch'}
$connection=@('-h','127.0.0.1','-p',"$PgPort",'-U','quest_owner','-d',$Database,'-Xq','-v','ON_ERROR_STOP=1')
& "$bin/psql.exe" @connection -f 'src/main/resources/schema.sql'
if($LASTEXITCODE){throw 'Schema failed'}
& "$bin/psql.exe" @connection -f 'ranked.sql'
if($LASTEXITCODE){throw 'Ranked schema failed'}
$found=& "$bin/psql.exe" @connection -At -c "SELECT 1 FROM pg_roles WHERE rolname='$role'"
if(!$found){
 "CREATE ROLE $role LOGIN PASSWORD '$pass';" | & "$bin/psql.exe" @connection -f -
 if($LASTEXITCODE){throw 'Cannot create application role'}
}
& "$bin/psql.exe" @connection -c "GRANT USAGE ON SCHEMA public TO $role; GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO $role; GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO $role"
if($LASTEXITCODE){throw 'Grants failed'}
$env:SPRING_SQL_INIT_MODE='never'
$env:DB_USER=$role
$env:PGPASSWORD=$pass
$env:QUEST_JUDGE_KEY=Read-LocalKey "judge-$Database"
$jar="target/$JarName.jar"
if($Build -or !(Test-Path $jar)){
 $mvn=$env:QUEST_MAVEN
 if(!$mvn){$mvn=(Get-Command mvn.cmd -ErrorAction SilentlyContinue).Source}
 if(!$mvn){$mvn=(Get-ChildItem "$work/apache-maven-*/bin/mvn.cmd" -ErrorAction SilentlyContinue|Select-Object -First 1).FullName}
 if(!$mvn){throw 'Install Maven on PATH or set QUEST_MAVEN to the full path of mvn.cmd.'}
 & $mvn "-Dmaven.repo.local=$work/m2" -ntp "-Djar.name=$JarName" package
 if($LASTEXITCODE){throw 'Maven build failed'}
}
if($Foreground){& "$jdk/bin/java.exe" -Xmx512m -jar $jar;return}
if(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue){throw 'Port in use'}
$stamp=[DateTime]::UtcNow.Ticks
$pr=Start-Process -FilePath "$jdk/bin/java.exe" -ArgumentList @('-Xmx512m','-jar',$jar) -PassThru -WindowStyle Hidden -RedirectStandardOutput "$work/site-$Port-$stamp.log" -RedirectStandardError "$work/error-$Port-$stamp.log"
[IO.File]::WriteAllText($pidfile,"$($pr.Id)")
for($j=0;$j -lt 60;$j++){
 if($pr.HasExited){throw "See .local/site-$Port-$stamp.log or .local/error-$Port-$stamp.log"}
 try{$health=Invoke-RestMethod "$env:SITE_ORIGIN/api/health" -TimeoutSec 2;if($health.ok){break}}catch{}
 Start-Sleep -Seconds 1
}
if(!$health.ok){throw 'Startup timed out'}
if(!$NoBackup){
 $watch=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File','backup.ps1','-Watch','-Database',$Database,'-Port',"$PgPort") -WindowStyle Hidden -PassThru -RedirectStandardOutput "$work/backup-$Port.log" -RedirectStandardError "$work/backup-error-$Port.log"
 [IO.File]::WriteAllText("$pidfile.backup","$($watch.Id)")
}
}else{
 if(!(Invoke-RestMethod "$env:SITE_ORIGIN/api/health" -TimeoutSec 3).ok){throw 'Start the website first'}
 $env:QUEST_JUDGE_KEY=Read-LocalKey "judge-$Database"
}
$env:JWT_SECRET=$null
$env:ADMIN_PASSWORD=$null
$env:PGPASSWORD=$null
$consumers=@()
$python=$env:QUEST_PYTHON
if(!$python -and $Nodes -gt 0){$python=(Get-Command python.exe).Source}
for($n=1;$n -le $Nodes;$n++){
 if(Test-Path "$pidfile.node$n"){
  $prev=Get-Process -Id ([int](Get-Content "$pidfile.node$n" -Raw)) -ErrorAction SilentlyContinue
  if($prev -and $prev.ProcessName -in @('node','python','python3') -and [Math]::Abs($prev.StartTime.ToUniversalTime().Subtract((Get-Item "$pidfile.node$n").LastWriteTimeUtc).TotalSeconds) -lt 10){continue}
 }
 $worker=Start-Process -FilePath $python -ArgumentList @('guarded-node.py','node.exe','worker.cjs',"node-$n","$Port") -WindowStyle Hidden -PassThru -RedirectStandardOutput "$work/node-$Port-$n.log" -RedirectStandardError "$work/node-$Port-$n.err"
 $consumers+=[pscustomobject]@{Process=$worker;Log="$work/node-$Port-$n.log"}
 [IO.File]::WriteAllText("$pidfile.node$n","$($worker.Id)")
}
if($consumers.Count){
 $deadline=(Get-Date).AddSeconds(135)
 do{
  Start-Sleep -Milliseconds 500
  if($consumers | Where-Object {$_.Process.HasExited}){throw "Judge node failed. Check .local/node-$Port-*.err"}
  $warming=@($consumers | Where-Object {!(Select-String -Quiet -Path $_.Log -Pattern ' ready$')})
 }while($warming.Count -and (Get-Date) -lt $deadline)
 if($warming.Count){throw 'Judge warm-up failed'}
}
Write-Output "Ready at $env:SITE_ORIGIN"
} finally {
 Pop-Location
 foreach($key in $environmentKeys){[Environment]::SetEnvironmentVariable($key,$prior[$key],'Process')}
}

# The integration suites create synthetic data only on port 18089.
param([string]$JarName='quest-site-0.1.0')
$ErrorActionPreference='Stop'
Push-Location $PSScriptRoot
$previous=$env:ADMIN_PASSWORD
$previousUrl=$env:SITE_URL
$previousScreens=$env:QUEST_SCREENSHOTS
$env:QUEST_SCREENSHOTS="test-results/run-$([DateTime]::UtcNow.Ticks)"
$previousJudge=$env:QUEST_JUDGE_KEY
$previousTools=@{}
foreach($name in 'PW_MODULE','CHROMIUM_PATH','QUEST_MAVEN','QUEST_PYTHON'){
 $previousTools[$name]=[Environment]::GetEnvironmentVariable($name,'Process')
}
try {
 $env:SITE_URL='http://127.0.0.1:18089'
 & ./load-tools.ps1
 & ./local.ps1 -Database quest_test -Port 18089 -NoBackup -Nodes 0 -JarName $JarName
 $env:QUEST_JUDGE_KEY=[IO.File]::ReadAllText("$PSScriptRoot/.local/judge-quest_test").Trim()
 & node rank-api-test.cjs
 if($LASTEXITCODE){throw 'Judge protocol test failed'}
 $env:QUEST_JUDGE_KEY=$previousJudge
 & ./local.ps1 -Database quest_test -Port 18089 -NodesOnly
 $env:ADMIN_PASSWORD=[IO.File]::ReadAllText((Join-Path $PSScriptRoot '.local/admin-password')).Trim()
 foreach($test in @('api','profile','ranked','verdict','judge-regression','flow','recovery','conflict','journey','cache','traffic')){
   Write-Output "--- $test ---"
   $scriptName=if($test -eq 'judge-regression'){'judge-regression.cjs'}else{"$test-test.cjs"}
   & node $scriptName
   if($LASTEXITCODE){throw "Test failed: $test"}
 }
 & ./restore-test.ps1 -Database quest_test -Force
 Write-Output 'PASS local acceptance'
}finally{
 $env:ADMIN_PASSWORD=$previous
 $env:QUEST_JUDGE_KEY=$previousJudge
 $env:SITE_URL=$previousUrl
 $env:QUEST_SCREENSHOTS=$previousScreens
 foreach($name in $previousTools.Keys){[Environment]::SetEnvironmentVariable($name,$previousTools[$name],'Process')}
 & ./local.ps1 -Database quest_test -Port 18089 -Stop -WebOnly
 Pop-Location
}

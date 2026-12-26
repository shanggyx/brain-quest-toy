@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0local.ps1"
if errorlevel 1 (
  echo See .local\site-18088-*.log, .local\error-18088-*.log and .local\node-18088-*.err
  pause
  exit /b 1
)
echo Open http://127.0.0.1:18088/ in a browser.
pause

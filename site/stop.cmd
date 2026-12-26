@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0local.ps1" -Stop
if errorlevel 1 pause

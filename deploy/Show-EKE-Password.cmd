@echo off
setlocal
set "PSModulePath=%SystemRoot%\System32\WindowsPowerShell\v1.0\Modules"
title EKE - Local administrator password
echo This will show your temporary local EKE password once.
echo Make sure your screen is private and save it before closing this window.
echo.
choice /C YN /M "Show password now"
if errorlevel 2 exit /b
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-local-admin.ps1" -RevealOnce
echo.
echo Press any key to close this window.
pause >nul
cls

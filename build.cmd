@echo off
rem Belok: build APK + EXE. Runs as admin (symlinks for Flutter plugins, C++ build tools install).
net session >nul 2>&1
if errorlevel 1 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
chcp 65001 >nul
:loop
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0build.ps1"
echo.
echo Build finished. Keep this window open: Claude may drop rerun.txt here to rebuild after a fix.
:wait
if exist "%~dp0rerun.txt" (
  del "%~dp0rerun.txt"
  goto loop
)
timeout /t 5 /nobreak >nul
goto wait

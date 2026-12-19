@echo off
cd /d "%~dp0"
set LEVANTADO=%date% %time%
echo Sondeando MCPs en OpenCode y Claude Code (puede tardar ~1 min)...
node scan.js --live --probe
start "" "%~dp0index.html"
echo.
echo *************************************
echo   LEVANTADO: %LEVANTADO%
echo *************************************
echo.
ping -n 4 127.0.0.1 >nul

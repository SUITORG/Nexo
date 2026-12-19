@echo off
cd /d "%~dp0"
set LEVANTADO=%date% %time%
node scan.js --live
start "" "%~dp0index.html"
echo.
echo *************************************
echo   LEVANTADO: %LEVANTADO%
echo *************************************
echo.
ping -n 4 127.0.0.1 >nul

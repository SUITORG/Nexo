@echo off
setlocal
cd /d "%~dp0"
node scripts\backup-datos-locales.js
exit /b %errorlevel%

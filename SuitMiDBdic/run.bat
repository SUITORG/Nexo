@echo off
title MiBDdic - Diccionario EN-ES
color 0A
cls

echo ===================================================
echo   MiBDdic - Diccionario Ingles - Espanol por temas
echo ===================================================
echo.

echo [1/4] Verificando procesos existentes en puerto 3013...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3013 ^| findstr LISTENING') do (
    echo     Matando proceso %%a...
    taskkill /F /PID %%a >nul 2>&1
)
echo     Puerto libre

echo.

echo [2/4] Verificando SuitAI en puerto 3010...
netstat -aon | findstr :3010 | findstr LISTENING >nul
if not errorlevel 1 goto ai_ok
start "SuitAI-server" /min cmd /c "cd /d %~dp0.. && set PORT=3010 && node SuitAI\index.js >> SuitAI\server.log 2>&1"
:ai_ok
echo     SuitAI listo

echo [3/4] Iniciando servidor...
cd /d "%~dp0"
set PORT=3013
if not exist node_modules if not exist "..\node_modules\express" (
    echo     Instalando dependencias...
    call npm install --silent
)
start "MiBDdic-server" /min cmd /c "node index.js > server.log 2>&1"

echo [3/3] Esperando a que el servidor responda...
set INTENTOS=0
:esperar
set /a INTENTOS+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :3013 | findstr LISTENING >nul
if errorlevel 1 (
    if %INTENTOS% lss 10 goto esperar
    echo.
    echo *** ERROR: el servidor no respondio en el puerto 3013 ***
    echo *** Log ^(tambien en server.log^): ***
    echo.
    type server.log 2>nul
    echo.
    pause
    exit /b 1
)

echo.
echo *** SERVIDOR INICIADO EXITOSAMENTE ***
echo *** URL: http://localhost:3013 ***
echo.

set CHROME=%ProgramFiles%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe
if not exist "%CHROME%" set CHROME=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe
if exist "%CHROME%" (
    start "" "%CHROME%" http://localhost:3013
) else (
    echo     Chrome no encontrado, abriendo con el navegador por defecto...
    start http://localhost:3013
)
pause >nul

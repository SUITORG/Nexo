@echo off
title SuitOS Master
cd /d "%~dp0"
set PORT=8137

echo Liberando puerto %PORT%...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :%PORT% ^| findstr LISTENING') do taskkill /F /PID %%a >nul 2>&1

echo Iniciando servidor estatico (solo local)...
start "SuitOS-Master-server" /min cmd /c "python -m http.server %PORT% --bind 127.0.0.1"

set INTENTOS=0
:esperar
set /a INTENTOS+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :%PORT% | findstr LISTENING >nul
if errorlevel 1 (
    if %INTENTOS% lss 10 goto esperar
    echo *** ERROR: el servidor no respondio en el puerto %PORT% ***
    echo *** Verifica que Python este instalado: python --version ***
    pause
    exit /b 1
)

rem Control de servidores (:8140) - panel del MASTER
netstat -aon | findstr :8140 | findstr LISTENING >nul
if not errorlevel 1 goto ctl_listo
echo Iniciando control de servidores (:8140)...
start "SuitOS-Control-server" /min cmd /c "cd /d %~dp0 && set SUIT_CONTROL_PORT=8140 && node server-manager.js >> server-manager.log 2>&1"
set /a CTL_ESPERA=0
:ctl_esperar
set /a CTL_ESPERA+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :8140 | findstr LISTENING >nul
if not errorlevel 1 goto ctl_listo
if %CTL_ESPERA% lss 10 goto ctl_esperar
echo *** Aviso: control de servidores ^(:8140^) no respondio ***
:ctl_listo

rem SuitMarket (sidecar :3020) — solo si NO esta corriendo; nunca lo mata
rem (matarlo perderia las cache del dia y el hilo de alertas post-cierre)
netstat -aon | findstr :3020 | findstr LISTENING >nul
if not errorlevel 1 goto sm_ya
echo Iniciando SuitMarket (sidecar :3020)...
start "SuitMarket-server" /min cmd /c "cd /d %~dp0 && set PORT=3020 && python SuitMarket\api\server.py"
set /a ESP3020=0
:sm_esperar
set /a ESP3020+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :3020 | findstr LISTENING >nul
if not errorlevel 1 goto sm_ok
if %ESP3020% lss 15 goto sm_esperar
echo *** Aviso: SuitMarket (:3020) no respondio - la pestana SuitMarket estara caida ***
goto sm_fin
:sm_ya
echo SuitMarket ya corriendo en :3020
goto sm_fin
:sm_ok
echo SuitMarket listo en :3020
:sm_fin

rem SuitCompromisos - puente local con Google Calendar (:8138)
netstat -aon | findstr :8138 | findstr LISTENING >nul
if not errorlevel 1 goto sc_listo
echo Iniciando SuitCompromisos sync (:8138)...
start "SuitCompromisos-server" /min cmd /c "cd /d %~dp0 && node SuitCompromisos\server.js >> SuitCompromisos\server.log 2>&1"
set /a SC_ESPERA=0
:sc_esperar
set /a SC_ESPERA+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :8138 | findstr LISTENING >nul
if not errorlevel 1 goto sc_listo
if %SC_ESPERA% lss 10 goto sc_esperar
echo *** Aviso: SuitCompromisos (:8138) no respondio ***
:sc_listo

rem SuitIdeasSaaS panel (node :8099) — solo si NO esta corriendo; nunca lo mata
netstat -aon | findstr :8099 | findstr LISTENING >nul
if not errorlevel 1 goto ideas_ya
echo Iniciando SuitIdeasSaaS panel (:8099)...
start "SuitIdeasSaaS-server" /min cmd /c "cd /d %~dp0 && node SuitIdeasSaaS\serve-panel.js"
set /a ESP8099=0
:ideas_esperar
set /a ESP8099+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :8099 | findstr LISTENING >nul
if not errorlevel 1 goto ideas_ok
if %ESP8099% lss 10 goto ideas_esperar
echo *** Aviso: SuitIdeasSaaS (:8099) no respondio - la pestana Ideas SaaS estara caida ***
goto ideas_fin
:ideas_ya
echo SuitIdeasSaaS ya corriendo en :8099
goto ideas_fin
:ideas_ok
echo SuitIdeasSaaS listo en :8099
:ideas_fin

rem SuitGmail (node :3021) — solo si NO esta corriendo; nunca lo mata
netstat -aon | findstr :3021 | findstr LISTENING >nul
if not errorlevel 1 goto gm_ya
echo Iniciando SuitGmail (:3021)...
start "SuitGmail-server" /min cmd /c "cd /d %~dp0 && node SuitGmail\server.js"
set /a ESP3021=0
:gm_esperar
set /a ESP3021+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :3021 | findstr LISTENING >nul
if not errorlevel 1 goto gm_ok
if %ESP3021% lss 10 goto gm_esperar
echo *** Aviso: SuitGmail (:3021) no respondio - la pestana Gmail estara caida ***
goto gm_fin
:gm_ya
echo SuitGmail ya corriendo en :3021
goto gm_fin
:gm_ok
echo SuitGmail listo en :3021
:gm_fin

rem Gastos de herramientas (opencode stats -> SuitMisCtas/gastos.json) — mejor esfuerzo
node scripts\gastos-update.js >nul 2>&1

rem Entretenimiento - cache diario (solo si tiene mas de 24 h)
node SuitEntretenimiento\scripts\refresh.js

rem SuitAI + Diccionario (chips de IA)
netstat -aon | findstr :3010 | findstr LISTENING >nul
if not errorlevel 1 goto ai_listo
echo Iniciando SuitAI (:3010)...
start "SuitAI-server" /min cmd /c "cd /d %~dp0 && set PORT=3010 && node SuitAI\index.js >> SuitAI\server.log 2>&1"
:ai_listo
netstat -aon | findstr :3013 | findstr LISTENING >nul
if not errorlevel 1 goto dict_listo
echo Iniciando Diccionario (:3013)...
start "SuitMiDBdic-server" /min cmd /c "cd /d %~dp0 && set PORT=3013 && node SuitMiDBdic\index.js >> SuitMiDBdic\server.log 2>&1"
set /a DICT_ESPERA=0
:dict_esperar
set /a DICT_ESPERA+=1
timeout /t 1 /nobreak >nul
netstat -aon | findstr :3013 | findstr LISTENING >nul
if not errorlevel 1 goto dict_listo
if %DICT_ESPERA% lss 10 goto dict_esperar
echo *** Aviso: Diccionario ^(:3013^) no respondio - la pestana Diccionario estara caida ***
:dict_listo

rem %RANDOM% rompe la caché del navegador: sin esto Chrome servía un MASTER.html
rem guardado, y al no cargar el nuevo tampoco se aplicaba el cache-busting de los
rem iframes → los módulos (p. ej. SuitMisCtas) se quedaban en una versión vieja.
set STAMP=%RANDOM%%RANDOM%
echo Master listo: http://127.0.0.1:%PORT%/MASTER.html?t=%STAMP%
start "" "http://127.0.0.1:%PORT%/MASTER.html?t=%STAMP%"
echo (Para detenerlos: cierra las ventanas minimizadas "SuitOS-Master-server", "SuitMarket-server", "SuitCompromisos-server" y "SuitIdeasSaaS-server")
timeout /t 3 >nul

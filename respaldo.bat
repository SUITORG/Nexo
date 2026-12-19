@echo off
setlocal enabledelayedexpansion

REM ============================================================
REM  respaldo.bat - Backup ZIP de SuitOrg con 7-Zip
REM  FULL 1x/dia (primera corrida del dia) + INCREMENTAL (solo
REM  cambios desde el ultimo OK) en las corridas siguientes.
REM  Nunca usa pause (corre via schtasks sin consola interactiva).
REM
REM  CONFIGURACION:
REM ============================================================
set "SOURCE=C:\Users\rojo-\Downloads\SuitOrg"
set "DEST=C:\Respaldos"
REM No hay unidad D: en esta maquina. Cuando exista, cambia solo esta linea:
REM     set "DEST=D:\Respaldos"
set "RETENTION_DAYS=7"
set "SEVENZIP=C:\Program Files\7-Zip\7z.exe"
REM ============================================================

if not exist "%SEVENZIP%" (
    echo [X] No se encontro 7-Zip en: %SEVENZIP%
    exit /b 1
)
if not exist "%DEST%" mkdir "%DEST%" >nul 2>&1

for /f %%i in ('powershell -NoProfile -Command "(Get-Date).ToString('yyyyMMdd_HHmmss')"') do set "TS=%%i"
set "TODAY=%TS:~0,8%"
set "LOG=%DEST%\respaldo.log"
set "LASTFULLFILE=%DEST%\last_full_date.txt"
set "LASTOKFILE=%DEST%\last_ok.txt"

REM FULL si es la primera corrida del dia (o nunca hubo una ni un "last_ok").
set "LASTFULLDATE="
if exist "%LASTFULLFILE%" set /p LASTFULLDATE=<"%LASTFULLFILE%"
set "MODE=INC"
if not "%LASTFULLDATE%"=="%TODAY%" set "MODE=FULL"

set "SINCEVAL="
if "!MODE!"=="INC" (
    if exist "%LASTOKFILE%" set /p SINCEVAL=<"%LASTOKFILE%"
    if "!SINCEVAL!"=="" set "MODE=FULL"
)

if "!MODE!"=="FULL" (
    set "ZIPNAME=SuitOrg_%TS%.zip"
) else (
    set "ZIPNAME=SuitOrg_INC_%TS%.zip"
)
set "FINALZIP=%DEST%\!ZIPNAME!"
set "TMPZIP=%DEST%\!ZIPNAME!.part"

if exist "!FINALZIP!" (
    echo %date% %time% ^| SKIP ^| ya existe !FINALZIP! >> "%LOG%"
    goto :fin
)

echo ============================================================
echo   Backup de SuitOrg [!MODE!] -^> %DEST%
echo   Archivo: !ZIPNAME!
echo ============================================================

cd /d "%SOURCE%"

if "!MODE!"=="INC" (
    set "LISTFILE=%DEST%\filelist_%TS%.txt"
    powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0respaldo-list.ps1" -Source "%SOURCE%" -Since "!SINCEVAL!" -Out "!LISTFILE!"
    for %%F in ("!LISTFILE!") do set "LISTSIZE=%%~zF"
    if "!LISTSIZE!"=="0" (
        echo %date% %time% ^| OK ^| !ZIPNAME! ^| sin cambios desde !SINCEVAL! >> "%LOG%"
        del /q "!LISTFILE!" >nul 2>&1
        echo %TS%>"%LASTOKFILE%"
        echo [OK] Sin cambios desde el ultimo respaldo - nada que comprimir.
        goto :retencion
    )
    "%SEVENZIP%" a -tzip -mx=5 -ssw -y "!TMPZIP!" @"!LISTFILE!"
    set "ZIPCODE=!errorlevel!"
    del /q "!LISTFILE!" >nul 2>&1
    goto :verificar
)

:do_full
setlocal disabledelayedexpansion
REM -ssw: comprime archivos abiertos en vez de colgarse. -y: nunca pregunta.
"%SEVENZIP%" a -tzip -mx=5 -ssw -y "%TMPZIP%" . ^
  -xr!node_modules ^
  -xr!.git ^
  -xr!.venv* ^
  -xr!__pycache__ ^
  -xr!.wwebjs_auth ^
  -xr!.wwebjs_cache ^
  -xr!.playwright-mcp ^
  -xr!*.zip ^
  -xr!*.rar ^
  -xr!*.7z ^
  -xr!*.pyc ^
  -xr!*.png ^
  -xr!*.jpg ^
  -xr!*.jpeg ^
  -xr!*.mp4 ^
  -xr!*.pdf ^
  -x!SuitCVLO\data ^
  -x!SuitCVLO\output ^
  -x!SuitCVLO\uploads ^
  -xr!media ^
  -xr!_LEGACY_BACKUPS ^
  -xr!SuitCVLO\dataset_yolo ^
  -xr!out ^
  -xr!dist ^
  -xr!jdk-21.0.2 ^
  -xr!neo4j-community-5.26.0 ^
  -xr!MCP_??_??.md ^
  -xr!*-v33-FINAL-COMPLETA-44-SECCIONES-ENRIQUECIDO-EDGE-OK.html
set "ZIPCODE=%errorlevel%"
setlocal enabledelayedexpansion

:verificar
if !ZIPCODE! geq 2 (
    echo %date% %time% ^| FAIL ^| 7z codigo !ZIPCODE! al comprimir [!MODE!] >> "%LOG%"
    if exist "!TMPZIP!" del /q "!TMPZIP!" >nul 2>&1
    echo [X] Fallo la compresion, revisa %LOG%
    goto :fin
)

echo [*] Verificando integridad del zip...
"%SEVENZIP%" t "!TMPZIP!" -y >nul 2>&1
if errorlevel 1 (
    echo %date% %time% ^| FAIL ^| zip no paso prueba de integridad [!MODE!] >> "%LOG%"
    ren "!TMPZIP!" "!ZIPNAME!.FAILED" >nul 2>&1
    echo [X] El zip no paso la prueba de integridad - no se borran respaldos viejos.
    goto :fin
)

move /y "!TMPZIP!" "!FINALZIP!" >nul
for %%s in ("!FINALZIP!") do set "SIZE=%%~zs"
echo %date% %time% ^| OK [!MODE!] ^| !ZIPNAME! ^| !SIZE! bytes >> "%LOG%"
echo [OK] Backup creado y verificado: !FINALZIP!  (!SIZE! bytes)

echo %TS%>"%LASTOKFILE%"
if "!MODE!"=="FULL" echo %TODAY%>"%LASTFULLFILE%"

:retencion
echo [*] Depurando zips de mas de %RETENTION_DAYS% dias en %DEST%...
forfiles /p "%DEST%" /m "SuitOrg_*.zip" /d -%RETENTION_DAYS% /c "cmd /c del /q @path" 2>nul

:fin
endlocal

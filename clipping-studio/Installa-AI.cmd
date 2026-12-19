@echo off
setlocal
cd /d "%~dp0"
title Installa Whisper locale - Clipping Studio
echo Questo programma crea un ambiente Python separato e scarica faster-whisper da PyPI.
echo Il modello verra scaricato quando userai la trascrizione per la prima volta.
choice /M "Continuare"
if errorlevel 2 exit /b 0
if exist ".venv\Scripts\python.exe" goto install
where py >nul 2>nul
if not errorlevel 1 (
  py -3 -m venv .venv
) else (
  python -m venv .venv
)
if errorlevel 1 goto failed
:install
".venv\Scripts\python.exe" -m pip install -r requirements-ai.txt
if errorlevel 1 goto failed
echo Completato. Chiudi e avvia Start-Clipping.cmd.
pause
exit /b 0
:failed
echo Installazione non completata. Verifica Python, connessione e spazio libero.
pause
exit /b 1

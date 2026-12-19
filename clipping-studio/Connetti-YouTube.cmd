@echo off
setlocal
cd /d "%~dp0"
title Collega YouTube - Assistente Stefano
 echo Questa operazione installa i client ufficiali Google nell'ambiente locale e apre il consenso OAuth.
 echo Serve il JSON client OAuth Desktop scaricato dal tuo progetto Google Cloud con YouTube Data API v3 abilitata.
 echo Le credenziali restano nella tua cartella utente. Non inviarle in chat o su GitHub.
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
".venv\Scripts\python.exe" -m pip install -r requirements-youtube.txt
if errorlevel 1 goto failed
".venv\Scripts\python.exe" connect_youtube.py
if errorlevel 1 goto failed
 echo Riavvia Start-Clipping.cmd se era aperto, poi verifica il canale.
pause
exit /b 0
:failed
 echo Collegamento non completato. Controlla Python, rete e configurazione Google Cloud.
pause
exit /b 1

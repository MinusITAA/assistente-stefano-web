@echo off
setlocal
cd /d "%~dp0"
title Clipping Studio - Assistente Stefano
if exist ".venv\Scripts\python.exe" (
  ".venv\Scripts\python.exe" server.py
  goto end
)
where py >nul 2>nul
if not errorlevel 1 (
  py -3 server.py
  goto end
)
where python >nul 2>nul
if not errorlevel 1 (
  python server.py
  goto end
)
echo Python non trovato. Installa Python 3.10+ da https://www.python.org/downloads/ poi riprova.
:end
pause

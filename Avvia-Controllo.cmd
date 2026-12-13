@echo off
setlocal
title Controllo PC - Assistente Stefano
echo Controllo locale di Windows
if not exist "%~dp0Controllo-Stefano.ps1" (
  echo Script mancante. Estrai tutti i file dello ZIP nella stessa cartella.
  goto failed
)
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -File "%~dp0Controllo-Stefano.ps1" -AvvioGuidato
if errorlevel 1 goto failed
goto finish

:failed
echo.
echo Controllo non completato. Leggi il messaggio qui sopra.
echo Se Windows blocca lo script, lascia attive le protezioni.
echo Puoi copiare il testo dell'errore oscurando nomi e percorsi personali.
echo Premi un tasto per chiudere.
pause >nul
exit /b 1

:finish
echo Premi un tasto per chiudere.
pause >nul
exit /b 0

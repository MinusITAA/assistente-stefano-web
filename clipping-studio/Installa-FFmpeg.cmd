@echo off
setlocal
where ffmpeg >nul 2>nul
if not errorlevel 1 (
  where ffprobe >nul 2>nul
  if not errorlevel 1 (
    echo FFmpeg e FFprobe sono gia disponibili.
    pause
    exit /b 0
  )
)
where winget >nul 2>nul
if errorlevel 1 (
  echo Winget non trovato. Scarica FFmpeg da https://ffmpeg.org/download.html e aggiungi la cartella bin al PATH.
  pause
  exit /b 1
)
echo Questo programma installa FFmpeg tramite Windows Package Manager (Gyan.FFmpeg).
choice /M "Continuare"
if errorlevel 2 exit /b 0
winget install --id Gyan.FFmpeg --exact --source winget
if errorlevel 1 (
  echo Installazione non riuscita. Vedi https://ffmpeg.org/download.html
  pause
  exit /b 1
)
echo Chiudi questa finestra e riavvia Start-Clipping.cmd per aggiornare il PATH.
pause

@echo off
cd /d "%~dp0"
title Lanquiz

rem Hide Node's harmless "experimental" notices so this window stays readable.
set "NODE_OPTIONS=--disable-warning=ExperimentalWarning --disable-warning=UNDICI-EHPA %NODE_OPTIONS%"

if not exist "%~dp0node.exe" (
  echo.
  echo node.exe was not found next to this file.
  echo Please unzip the WHOLE lanquiz-teacher folder first, then open it
  echo and double-click "Start Lanquiz" again.
  echo.
  pause
  exit /b 1
)

cls
echo.
echo  Starting Lanquiz...
echo  A browser window will open in a few seconds.
echo  Keep this window open during the lesson - closing it stops the game.
echo.

"%~dp0node.exe" launcher.mjs

echo.
echo  Lanquiz has stopped.
echo  If you saw an error above, take a photo of this window and ask for help.
echo.
pause

@echo off
title Beetzeit auf dem Handy
if not exist "%~dp0Technik\handy.ps1" (
  echo Bitte entpacke zuerst das ganze ZIP: rechte Maustaste, "Alle extrahieren".
  pause
  exit /b 1
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0Technik\handy.ps1"
pause

@echo off
title NYETIR 3.0 - 3D Realistic Indonesian Driving Simulator
echo ========================================================
echo      NYETIR 3.0 - INDONESIAN DRIVING SIMULATOR
echo ========================================================
echo.
echo Menjalankan Zero-Cache Server di http://localhost:5000 ...
start http://localhost:5000
node "%~dp0server.js" 5000
pause

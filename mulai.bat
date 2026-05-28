@echo off
title Nyetir 3D Driving Simulator
echo ========================================================
echo       MEMULAI GAME SIMULATOR NYETIR MOBIL 3D...
echo ========================================================
echo.
echo Meluncurkan server lokal dengan npx serve...
echo Membuka browser default otomatis ke http://localhost:5000
echo.
echo Silakan tekan tombol 'MULAI MENGEMUDI' di browser untuk
echo mengaktifkan sistem fisika, pencahayaan 3D, dan suara!
echo.
echo ========================================================
start http://localhost:5000
npx -y serve -l 5000 .
pause

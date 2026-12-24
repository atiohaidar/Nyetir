@echo off
title Nyetir
start http://localhost:5000
node "%~dp0server.js" 5000
pause

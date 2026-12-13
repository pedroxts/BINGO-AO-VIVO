@echo off
chcp 65001 >nul
title BINGO AO VIVO - Servidor local
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado.
  echo Instale a versao LTS em https://nodejs.org e abra este arquivo novamente.
  pause
  exit /b 1
)
node server.js
pause

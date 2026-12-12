@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo O Node.js nao esta instalado. Baixe em https://nodejs.org e rode este arquivo de novo.
  pause
  exit /b 1
)
if not exist node_modules\electron (
  echo Instalando o app pela primeira vez, aguarde...
  call npm install --no-audit --no-fund
)
call npm start

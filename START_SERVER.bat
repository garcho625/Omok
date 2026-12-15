@echo off
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if errorlevel 1 (
 echo Install Node.js 22 or newer from https://nodejs.org/
 pause
 exit /b 1
)
if not exist "node_modules\ws\index.js" (
 call npm ci --omit=dev
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
set PORT=3000
node server.mjs
pause

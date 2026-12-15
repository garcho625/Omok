@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
node -e "process.exit(Number(process.versions.node.split('.')[0])>=22?0:1)" >nul 2>&1
if errorlevel 1 (
 echo https://nodejs.org/ 에서 Node.js 22 이상을 설치하세요.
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

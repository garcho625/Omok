@echo off
setlocal
cd /d "%~dp0"
where cloudflared >nul 2>&1
if errorlevel 1 (
 echo Install cloudflared first: winget install --id Cloudflare.cloudflared
 pause
 exit /b 1
)
curl.exe -fsS http://127.0.0.1:3000/ >nul
if errorlevel 1 (
 echo Run START_SERVER.bat first.
 pause
 exit /b 1
)
echo This shares the local game server publicly until you press Ctrl+C.
pause
cloudflared tunnel --url http://127.0.0.1:3000
pause

@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
where cloudflared >nul 2>&1
if errorlevel 1 (
 echo 다음 명령으로 cloudflared를 먼저 설치하세요. winget install --id Cloudflare.cloudflared
 pause
 exit /b 1
)
curl.exe -fsS http://127.0.0.1:3000/ >nul
if errorlevel 1 (
 echo 서버시작.bat을 먼저 실행하세요.
 pause
 exit /b 1
)
echo 계속하면 게임 서버가 인터넷에 공개됩니다. 공유를 끝내려면 Ctrl+C를 누르세요.
pause
cloudflared tunnel --url http://127.0.0.1:3000
pause

@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Для запуска на телефоне нужен установленный Node.js.
  echo Для просмотра на компьютере просто открой quest.html.
  pause
  exit /b 1
)
node server.cjs --open
pause

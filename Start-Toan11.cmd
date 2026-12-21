@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Toan 11 - Vao hoc (Local)

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] Khong tim thay Node.js. Vui long cai dat Node.js truoc khi chay.
  pause
  exit /b 1
)

if not exist ".local-bank\bank-data\manifest.json" (
  if exist "source-materials\Toan11-OnThi-v2.html" (
    echo [1/2] Dang nhap ngan hang de cuc bo tu source-materials...
    call npm.cmd run ingest:bank
    call npm.cmd run verify:bank
  )
)

echo Dang khoi dong Toan 11 - Vao hoc tai http://localhost:5173/ ...
echo (De cua so nay mo khi dang hoc. Nhan Ctrl+C de tat.)
start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173/"
call npm.cmd run dev -- --port 5173

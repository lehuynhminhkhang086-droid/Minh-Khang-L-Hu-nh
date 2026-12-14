@echo off
chcp 65001 >nul
title Tao bo cài dat LumenStudy (.exe)
setlocal

echo ========================================================
echo    LUMENSTUDY - DONG GOI BO CAI WINDOWS (.EXE)
echo ========================================================
echo.

cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
    echo [!] Chua tim thay Node.js. Dang goi trinh cai dat Node.js...
    winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
)

call npm install
if errorlevel 1 (
    echo [Loi] Khong the cai thu vien npm.
    pause
    exit /b 1
)

call npm run build:exe
if errorlevel 1 (
    echo [Loi] Dong goi file .exe that bai.
    pause
    exit /b 1
)

echo.
echo [Hoan tat] Da tao bo cai .exe trong thu muc releases\
explorer "%~dp0releases"
pause

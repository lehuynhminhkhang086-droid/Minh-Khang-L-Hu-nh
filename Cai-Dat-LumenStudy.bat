@echo off
chcp 65001 >nul
title Cai dat tu dong LumenStudy
setlocal

echo ========================================================
echo    LUMENSTUDY - BO CAI DAT TU DONG CHO WINDOWS
echo ========================================================
echo.

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\win-install.ps1" %*
set "EXIT_CODE=%ERRORLEVEL%"

if not "%EXIT_CODE%"=="0" (
    echo.
    echo [Loi] Qua trinh cai dat gap su co (ma loi: %EXIT_CODE%).
    pause
    exit /b %EXIT_CODE%
)

exit /b 0

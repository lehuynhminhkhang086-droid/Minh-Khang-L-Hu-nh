@echo off
chcp 65001 >nul
title Go cai dat Shortcut LumenStudy
setlocal

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\win-uninstall.ps1"
pause

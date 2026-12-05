
@echo off
title Remote Keyboard Server

cd /d "%~dp0"

if exist "runtime\node.exe" (
    set "NODE_EXE=runtime\node.exe"
) else (
    set "NODE_EXE=node"
)

echo.
echo ==================================
echo       REMOTE KEYBOARD SERVER
echo ==================================
echo.

if not exist "vendor\cloudflared\cloudflared.exe" (
    echo Cloudflare Tunnel is missing.
    pause
    exit /b 1
)

%NODE_EXE% setup.js
if errorlevel 1 (
    echo Setup failed.
    pause
    exit /b 1
)

echo.
echo Starting the application...
echo Keep this window open while using it.
echo.

%NODE_EXE% launcher\launcher.js

pause

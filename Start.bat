
@echo off
title Remote Keyboard Server

cd /d "%~dp0"

if exist "runtime\node.exe" (
    runtime\node.exe launcher\launcher.js
) else (
    node launcher\launcher.js
)

pause

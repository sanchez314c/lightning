@echo off
REM Lightning — Run from source (Windows)
REM Usage: run-source-windows.bat [--dev]

cd /d "%~dp0"

set APP_NAME=Lightning
echo [%APP_NAME%] Starting from source...

REM Check Node.js
where node >nul 2>&1
if %ERRORLEVEL% neq 0 (
  echo [%APP_NAME%] ERROR: Node.js not found. Install Node.js 24+ from nodejs.org.
  exit /b 1
)

REM Install dependencies if needed
if not exist "node_modules" (
  echo [%APP_NAME%] Installing dependencies...
  call npm install
)

REM Launch
if "%1"=="--dev" (
  echo [%APP_NAME%] Launching in development mode...
  npx electron . --dev --no-sandbox --remote-debugging-port=58619
) else (
  echo [%APP_NAME%] Launching...
  npx electron . --no-sandbox
)

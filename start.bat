@echo off
cd /d "%~dp0"

:: Add Node.js to PATH
set "PATH=D:\New Folder;%PATH%"

echo ============================================
echo   Clipboard History - Starting...
echo ============================================
echo.

:: Check Node.js
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js not found.
    echo Please install Node.js first.
    pause
    exit /b 1
)

:: Step 1: Build
echo [1/2] Building frontend...
call npm run build
if errorlevel 1 (
    echo [ERROR] Build failed.
    pause
    exit /b 1
)
echo [1/2] Build done.
echo.

:: Step 2: Start server
echo [2/2] Starting server...
start "" /B node server\index.js
timeout /t 3 /nobreak >nul

:: Step 3: Open window
start "" msedge --app=http://localhost:21777 --window-size=400,580 2>nul
if errorlevel 1 (
    start "" chrome --app=http://localhost:21777 --window-size=400,580 2>nul
)

echo.
echo ============================================
echo   Started! You can close this window.
echo ============================================
pause

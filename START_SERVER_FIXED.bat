@echo off
REM ============================================
REM RAJMU INTERIORS - BACKEND SERVER STARTER
REM Fixed version - Window stays open
REM ============================================

title RAJMU INTERIORS - SERVER

:start
cls
echo.
echo ============================================
echo  RAJMU INTERIORS - SERVER STARTUP
echo ============================================
echo.

REM Show current directory
echo Current folder: %cd%
echo.

REM Check if in correct folder
if not exist "server.js" (
    echo.
    echo ERROR: server.js not found!
    echo.
    echo You need to be in the rajmu-backend folder!
    echo.
    echo Correct path:
    echo C:\Users\Muthuraman\Downloads\rajmu_interiors_website\rajmu_website\rajmu-backend
    echo.
    echo HOW TO FIX:
    echo 1. Right-click on rajmu-backend folder
    echo 2. Select "Open in Windows Terminal" or "Open Command Window Here"
    echo 3. Then run: START_SERVER_FIXED.bat
    echo.
    pause
    exit /b 1
)

echo ✓ Correct folder found!
echo.

REM Check Node.js
echo Checking Node.js...
where node >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: Node.js not found!
    echo.
    echo You need to install Node.js first!
    echo.
    echo Download from: https://nodejs.org
    echo Install: LTS version
    echo Then restart this script
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
echo ✓ Node.js found: %NODE_VER%
echo.

REM Check npm
echo Checking npm...
where npm >nul 2>&1
if errorlevel 1 (
    echo.
    echo ERROR: npm not found!
    echo.
    echo Please reinstall Node.js from: https://nodejs.org
    echo.
    pause
    exit /b 1
)

for /f "tokens=*" %%i in ('npm --version') do set NPM_VER=%%i
echo ✓ npm found: %NPM_VER%
echo.

REM Check .env file
echo Checking .env file...
if not exist ".env" (
    echo.
    echo ERROR: .env file not found!
    echo.
    echo Make sure .env exists in:
    echo %cd%
    echo.
    pause
    exit /b 1
)

echo ✓ .env file found
echo.

REM Check if node_modules exists
if not exist "node_modules" (
    echo node_modules not found.
    echo Installing dependencies... (this will take 5-10 minutes)
    echo.
    call npm install
    if errorlevel 1 (
        echo.
        echo ERROR: npm install failed!
        echo.
        echo Try these fixes:
        echo 1. Run Command Prompt as Administrator
        echo 2. Delete node_modules folder (if exists)
        echo 3. Try npm install again
        echo.
        pause
        exit /b 1
    )
)

echo.
echo ============================================
echo ✓ ALL CHECKS PASSED!
echo ============================================
echo.
echo STARTING SERVER...
echo.
echo Server will run on: http://localhost:5000
echo.
echo IMPORTANT:
echo - Keep this window OPEN while testing!
echo - Do NOT close this window!
echo.
echo TO STOP SERVER:
echo - Press Ctrl+C
echo - Type: Y
echo - Press: Enter
echo.
echo ============================================
echo.
timeout /t 3

REM Start the server
npm start

REM If npm start failed
if errorlevel 1 (
    echo.
    echo.
    echo ============================================
    echo ERROR: Server failed to start!
    echo ============================================
    echo.
    echo Error details above. Try:
    echo 1. Close this window
    echo 2. Check if port 5000 is in use
    echo 3. Try: netstat -ano ^| findstr :5000
    echo.
    pause
    exit /b 1
)

pause

@echo off
echo ========================================================
echo   SIGNOVA AI - Starting Exact Preview Web Application
echo   Host: http://localhost:3000
echo ========================================================
if not exist node_modules\.bin\vite.cmd (
    echo Installing Node.js dependencies...
    call npm install
    if errorlevel 1 (
        echo Standard npm install failed. Retrying with --legacy-peer-deps...
        call npm install --legacy-peer-deps
        if errorlevel 1 (
            echo Dependency installation failed. Please check Node.js 20.19+/22.12+ and internet connection.
            pause
            exit /b 1
        )
    )
)
call npm run dev
pause

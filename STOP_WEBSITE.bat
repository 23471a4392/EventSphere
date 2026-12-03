@echo off
echo Stopping EventSphere local servers...

taskkill /FI "WINDOWTITLE eq EventSphere Backend*" /T /F >nul 2>nul
taskkill /FI "WINDOWTITLE eq EventSphere Frontend*" /T /F >nul 2>nul

for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000 " ^| findstr "LISTENING"') do (
  taskkill /PID %%a /F >nul 2>nul
)
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":5173 " ^| findstr "LISTENING"') do (
  taskkill /PID %%a /F >nul 2>nul
)

echo EventSphere servers stopped.

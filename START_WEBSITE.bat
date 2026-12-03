@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo   EventSphere - Every Celebration Deserves Perfection.
echo ============================================================

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python 3.11+ is required but was not found on PATH.
  pause
  exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js 18+ is required but was not found on PATH.
  pause
  exit /b 1
)

if not exist "backend\.venv\Scripts\python.exe" (
  echo [INFO] Creating Python virtual environment...
  python -m venv backend\.venv
)

echo [INFO] Verifying backend dependencies...
"backend\.venv\Scripts\python.exe" -c "import fastapi, sqlalchemy, uvicorn, jwt, bcrypt, PIL" >nul 2>nul
if errorlevel 1 (
  echo [INFO] Installing backend requirements...
  "backend\.venv\Scripts\python.exe" -m pip install -r backend\requirements.txt
)

if not exist "frontend\node_modules" (
  echo [INFO] Installing frontend dependencies...
  pushd frontend
  call npm install
  popd
)

echo [INFO] Initializing SQLite database and sample seed data...
"backend\.venv\Scripts\python.exe" -c "import sys; sys.path.insert(0, 'backend'); from app.core.database import Base, engine, SessionLocal; from app.services.seed import seed_database; Base.metadata.create_all(bind=engine); db = SessionLocal(); seed_database(db); db.close()"

echo [INFO] Starting EventSphere Backend (FastAPI on http://127.0.0.1:8000)...
start "EventSphere Backend" /D "%~dp0backend" cmd /k ".venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo [INFO] Starting EventSphere Frontend (Vite on http://localhost:5173)...
start "EventSphere Frontend" /D "%~dp0frontend" cmd /k "npm run dev -- --port 5173"

timeout /t 3 /nobreak >nul
start "" "http://localhost:5173"

echo [READY] EventSphere is running at http://localhost:5173
echo [TIP]   API docs available at http://127.0.0.1:8000/docs
echo [TIP]   Run STOP_WEBSITE.bat to stop local servers.
endlocal

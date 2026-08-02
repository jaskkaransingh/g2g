@echo off
echo ==============================================
echo Starting Developer Environment...
echo ==============================================

echo [1/5] Starting ATS Service (Port 8000)...
start "ATS Service (Port 8000)" cmd /k "cd ats_service && if exist venv\Scripts\activate (call venv\Scripts\activate) && python main.py"

echo [2/5] Starting Job Scraper (Port 8001)...
start "Job Scraper (Port 8001)" cmd /k "cd job_scraper && if exist venv\Scripts\activate (call venv\Scripts\activate) && python main.py"

echo [3/5] Starting Project Builder (Port 8002)...
start "Project Builder (Port 8002)" cmd /k "cd project_builder && venv\Scripts\python.exe main.py"

echo [4/5] Starting Roadmap Generator (Port 8003)...
start "Roadmap Gen (Port 8003)" cmd /k "cd roadmap_generator && venv\Scripts\python.exe main.py"

echo [5/5] Starting React Frontend (Port 5173)...
start "React Frontend (Port 5173)" cmd /k "cd frontend && npm run dev"

echo.
echo All 5 services launched in separate windows!
echo You can close this launcher window now.

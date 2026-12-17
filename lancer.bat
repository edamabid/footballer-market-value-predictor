@echo off
REM Lance l'API (port 8000) et l'interface (port 5173), puis ouvre le navigateur.
cd /d "%~dp0"
if not exist backend\modele\xgb_valeur.json (
  echo Entrainement du modele...
  python backend\entrainer_modele.py
)
if not exist frontend\node_modules (
  echo Installation des dependances npm...
  pushd frontend & call npm install & popd
)
start "API" cmd /k "cd /d %~dp0backend && python -m uvicorn api:app --port 8000"
start "Interface" cmd /k "cd /d %~dp0frontend && npm run dev -- --port 5173"
timeout /t 4 >nul
start http://localhost:5173

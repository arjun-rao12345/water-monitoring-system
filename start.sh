#!/usr/bin/env bash
set -e

# ==============================================================================
# AquaTrust - Smart Water Quality Monitoring & Contamination Alert System
# 1-Click Launch Script
# ==============================================================================

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "Starting AquaTrust System from: $ROOT_DIR"

# 1. Check Python virtual environment
if [ ! -d "$ROOT_DIR/backend/venv" ]; then
    echo "Creating Python virtual environment..."
    python3 -m venv "$ROOT_DIR/backend/venv"
    "$ROOT_DIR/backend/venv/bin/pip" install -r "$ROOT_DIR/backend/requirements.txt"
fi

# 2. Check Frontend node_modules
if [ ! -d "$ROOT_DIR/frontend/node_modules" ]; then
    echo "Installing frontend dependencies..."
    cd "$ROOT_DIR/frontend" && npm install
    cd "$ROOT_DIR"
fi

# 3. Seed database and ensure ML models are trained
echo "Verifying ML models & seeding baseline data..."
PYTHONPATH="$ROOT_DIR/backend" "$ROOT_DIR/backend/venv/bin/python3" "$ROOT_DIR/backend/seed.py"

# 4. Start Backend Server
echo "Starting FastAPI Backend on http://127.0.0.1:8000 ..."
PYTHONPATH="$ROOT_DIR/backend" "$ROOT_DIR/backend/venv/bin/uvicorn" app.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

# Trap Ctrl+C to cleanly terminate both processes
cleanup() {
    echo ""
    echo "Stopping AquaTrust..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# 5. Start Frontend Dev Server
echo "Starting Frontend on http://localhost:5173 ..."
cd "$ROOT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "================================================================================"
echo "💧 AquaTrust Water Quality Platform is LIVE!"
echo "================================================================================"
echo "Frontend Dashboard: http://localhost:5173"
echo "Backend API & Docs: http://127.0.0.1:8000/docs"
echo ""
echo "Demo Login Accounts:"
echo "  - Administrator: admin / admin123"
echo "  - Field Operator: operator / operator123"
echo "  - Public Viewer: viewer / viewer123"
echo "================================================================================"
echo "Press Ctrl+C to stop all servers."

wait

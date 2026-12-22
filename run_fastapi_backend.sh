#!/usr/bin/env bash
set -e
echo "========================================================"
echo "  SIGNOVA AI - Starting Python FastAPI Inference Server"
echo "  Host: http://localhost:8000 (Swagger UI: /docs)"
echo "========================================================"
python3 -m pip install -r requirements.txt
python3 -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

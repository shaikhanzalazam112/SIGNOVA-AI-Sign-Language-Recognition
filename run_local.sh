#!/usr/bin/env bash
set -e
echo "========================================================"
echo "  SIGNOVA AI - Starting Exact Preview Web Application"
echo "  Host: http://localhost:3000"
echo "========================================================"
if [ ! -x "node_modules/.bin/vite" ]; then
  npm install || npm install --legacy-peer-deps
fi
npm run dev

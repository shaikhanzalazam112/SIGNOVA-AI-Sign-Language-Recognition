# SIGNOVA AI — Exact Preview Localhost Running Guide

**Project**: SIGNOVA AI: Sign Language Recognition with Live Camera Using Artificial Neural Networks  
**Authors**: Anzal Azam Shaikh (24108106) & Khubal Innayat Abbasi (24108116)  
**Department**: Department of Artificial Intelligence, BSAI 5A, SZABIST University, Hyderabad Campus  
**Supervisor**: Ms. Faiza Iqbal  

---

## Run the Exact AI Studio Preview Web Application Locally

This ZIP contains the **complete, exact React 19 + Vite 8 + TypeScript + Tailwind CSS v4 source code** of the AI Studio Preview inside the **`SIGNOVA_EXACT_PREVIEW_PROJECT/`** folder, including all 21 sections (`Home`, `Live Recognition`, `Word Builder`, `ANN Analytics`, `ANN Experiment Lab`, `AI Explainability`, `Performance Monitor`, `Dataset Intelligence`, `Sentence Builder`, `Practice Mode`, `Sign History`, `Reports & Exports`, `Settings`, `About`, `AI Assistant`, `Flashcards`, `3D Learning Avatar`, `Video Learning Sessions`, `Gesture Motion Trail`, `Sign Language World Explorer`, and `SIGNOVA ARCADE`), all trained models (`.keras`, `.joblib`, and browser `.json` bundles), MediaPipe WASM/task files, evaluation reports, extracted Kaggle test/sample images, and the research paper PDF.

### Open in VS Code
1. Extract **`SIGNOVA_EXACT_PREVIEW_PROJECT.zip`**.
2. Open the **`SIGNOVA_EXACT_PREVIEW_PROJECT`** folder in VS Code (do NOT open a parent folder containing older projects).

### Requirements
- **Node.js 20.19+ or 22.12+** (required by Vite 8; tested on Node 22)

### Option A: VS Code Terminal (Windows / macOS / Linux)
```bash
npm install
npm run dev
```
Then open **`http://localhost:3000`** in Chrome or Edge and allow webcam permissions when prompted.

### Option B: Windows One-Click
1. Double-click **`run_local.bat`** inside **`SIGNOVA_EXACT_PREVIEW_PROJECT`**.
2. Open Chrome/Edge to **`http://localhost:3000`**.

---

## Optional: Run the Python FastAPI Inference Backend (`backend/main.py`)

Only required if you want to invoke `public/models/signova_static_ann.keras` and `signova_temporal_ann.keras` over HTTP on port `8000`:

- **Windows**: Double-click `run_fastapi_backend.bat`
- **macOS / Linux**:
  ```bash
  chmod +x run_fastapi_backend.sh
  ./run_fastapi_backend.sh
  ```
- API Docs: **`http://localhost:8000/docs`**

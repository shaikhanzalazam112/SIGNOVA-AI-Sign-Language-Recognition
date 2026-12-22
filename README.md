# SIGNOVA AI — AI-Powered Sign Language Recognition System

American Sign Language (ASL) fingerspelling recognition system (`A–Z`) powered by MediaPipe Hand Landmarker (21 3D landmarks / 63 features), a **Static Alphabet ANN** (`signova_static_ann.keras`), and a **Temporal Movement ANN** (`signova_temporal_ann.keras` for 30-frame movement letters `J` and `Z`), paired with automated Word & Sentence Builders, Practice Mode, AI Assistant, Flashcards, 3D Learning Avatar, and **SIGNOVA – ALPHABET RUNNER**.

---

## Academic Credentials
- **Project**: SIGNOVA AI: Sign Language Recognition with Live Camera Using Artificial Neural Networks
- **Department**: Department of Artificial Intelligence, BSAI 5A
- **University**: SZABIST University, Hyderabad Campus, Pakistan
- **Lead Author**: Anzal Azam Shaikh (24108106)
- **Co-Author**: Khubal Innayat Abbasi (24108116)
- **Supervisor**: Ms. Faiza Iqbal
- **Dataset Source**: Kaggle ASL Alphabet Dataset (`grassknoted/asl-alphabet`, `A–Z` subset — `78,000` original JPG images, `62,417` extracted 63D vectors) + `103` temporal `J`/`Z` sequences
- **Verified Evaluation Metrics**:
  - **Static ANN (`63-256-128-64-26`, 58,522 params)**: **99.26%** held-out test accuracy (`9,363` test samples, loss `0.0321`, 50 epochs)
  - **Temporal ANN (`1890-128-64-32-2`, 252,514 params)**: **94.12%** held-out test accuracy (`17` test sequences, 67 epochs); **98.06%** on all `103` clips (`J: 51/51`, `Z: 50/52`)

---

## Navigation & Core Modules (21 Sections — Exact Match to Preview)
1. **Home**: System overview, model readiness, authors card, and 5-stage processing pipeline.
2. **Live Recognition**: Real-time webcam detection with Start/Stop/Reset controls, Auto (`A–Z` + Temporal `J/Z`), Static-Only, and Movement-Only modes, 3D landmark visualizer, and prediction history.
3. **Word Builder**: Automated sign hold capture (`A–Z`) with stability buffer, cooldown, and persistent saved words.
4. **ANN Analytics**: Dual-model layer specifications, Table 1, Table 2, Figure 11 J/Z diagnostic comparison, Table 3 dataset landmark audit, and 50-epoch training history.
5. **ANN Experiment Lab**: Interactive Kaggle JPG image classifier, full 26×26 confusion matrix PNG (`SIGNOVA AI — ANN Test Confusion Matrix`), scikit-learn classification report, and hyperparameter reference configuration.
6. **AI Explainability**: 5-digit joint angle decomposition and distal landmark salience ranking.
7. **Performance Monitor**: Measured FPS, MediaPipe latency, StandardScaler latency, ANN forward-pass latency, and browser hardware acceleration diagnostics.
8. **Dataset Intelligence**: Verified `78,000` image / `62,417` vector breakdown, directory tree, per-class Kaggle sample gallery (`A–Z`), and custom CSV inspection.
9. **Sentence Builder**: Assemble sentences from saved words captured in Word Builder.
10. **Practice Mode**: Interactive `A–Z` visual practice trainer with anatomical joint feedback.
11. **Sign History**: Timestamped audit log with search, filtering, and CSV/JSON export.
12. **Reports & Exports**: Printable report, CSV/JSON diagnostic exports, research paper PDF download, and exact Preview ZIP export.
13. **Settings**: Camera selection, resolution, confidence threshold, stability hold frames, cooldown, and skeleton styling.
14. **About SIGNOVA AI**: Academic credentials, methodology summary, and architecture limitations.
15. **AI Assistant**: Educational tutor grounded strictly in SIGNOVA's actual models, metrics, and A–Z reference material.
16. **Flashcards**: Interactive A–Z ASL study deck with progress tracking.
17. **3D Learning Avatar**: Interactive Three.js articulated 3D hand demonstrator for A–Z signs.
18. **Video Learning Sessions**: Embedded ASL video player with play/pause/replay, speed control (`0.5x`–`2x`), fullscreen mode, `CC` subtitles, anatomy descriptions, and single-sign repeat loop.
19. **Gesture Motion Trail**: Real-time 21-landmark spatial trajectory visualizer, velocity heatmap, dynamic `J`/`Z` ghost guides, and interactive sketch kinematics.
20. **Sign Language World Explorer**: Interactive global atlas of 12 natural sign languages, linguistic family arcs, one-handed vs. two-handed alphabet filtering, and side-by-side comparison.
21. **SIGNOVA ARCADE**: Standalone **SIGNOVA – ALPHABET RUNNER** 2D endless-running adventure across 4 worlds with missions, skins, leaderboard, keyboard controls, and optional live webcam ASL bonus challenges (`Static ANN` & `Temporal ANN`).

---

## Opening & Running in VS Code (Exact Preview Match)

### 1. Correct Folder to Open
Extract `SIGNOVA_EXACT_PREVIEW_PROJECT.zip` and open the extracted **`SIGNOVA_EXACT_PREVIEW_PROJECT`** folder (the folder containing `package.json`, `index.html`, `src/`, and `public/`) directly in VS Code. *(Do **not** open `extracted_signova/SIGNOVA_AI`, which is an archived Python/Streamlit reference folder unrelated to the React Preview.)*

### 2. Prerequisites
- **Node.js 20.19+ or 22.12+** (required by Vite 8; tested on Node 22 / npm 10)

### 3. Terminal Commands (VS Code Integrated Terminal)
```bash
npm install
npm run dev
```
Then open **`http://localhost:3000`** in Chrome or Edge and allow webcam access when prompted.

### 4. Windows One-Click Launcher
Double-click `run_local.bat` inside the `SIGNOVA_EXACT_PREVIEW_PROJECT` folder.

### 5. Environment Variables, Models & Camera Notes
- **Environment Variables**: No API keys or `.env` configuration are required to run the complete Preview application. `.env.example` is included only as a placeholder reference.
- **Bundled Browser Models & Assets**: All browser-runnable assets (`public/models/static_ann_bundle.json`, `public/models/temporal_ann_bundle.json`, `public/models/hand_landmarker.task`, `public/mediapipe/wasm/*`, `public/dataset/*`, `public/reports/*`) are included directly inside `public/` and load automatically.
- **Webcam Permissions**: Live Recognition, Word Builder, Practice Mode, and optional Arcade ASL webcam features require Chrome/Edge camera permission on `http://localhost:3000` (or `https://`). If a webcam is unavailable, static Kaggle test images (`A_test.jpg`–`Z_test.jpg`) or uploaded hand photos can be tested directly.
- **Optional Python FastAPI Inference Server** (only needed if you separately want to invoke the `.keras` and `.joblib` artifacts over HTTP on port `8000`):
  ```bash
  pip install -r requirements.txt
  python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
  ```

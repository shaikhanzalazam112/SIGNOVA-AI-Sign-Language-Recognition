# SIGNOVA AI — AI-Powered Sign Language Recognition System

<p align="center">
  <strong>Bridging Communication Through Artificial Intelligence</strong>
</p>

<p align="center">
  An AI-powered American Sign Language (ASL) fingerspelling recognition system using MediaPipe, Artificial Neural Networks, and real-time computer vision.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Python-3.11-blue?logo=python" alt="Python">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/AI-ANN%20%2F%20ML-purple" alt="AI ANN">
  <img src="https://img.shields.io/badge/Computer%20Vision-MediaPipe-orange" alt="MediaPipe">
  <img src="https://img.shields.io/badge/Status-Academic%20Project-success" alt="Project status">
</p>

---

## Overview

**SIGNOVA AI** is an intelligent sign language recognition system designed to recognize American Sign Language (ASL) fingerspelling gestures from A to Z using computer vision and Artificial Neural Networks.

The system combines MediaPipe Hand Landmarker technology with two trained neural network models to recognize static alphabet gestures and movement-based letters **J** and **Z**.

SIGNOVA AI also provides an interactive learning environment with word and sentence construction, practice tools, visual learning modules, analytics, and an educational AI assistant.

**Project Objective:** To explore how artificial intelligence and computer vision can support accessible communication and interactive sign language learning.

## Key Highlights

- Real-time hand landmark detection using MediaPipe.
- 21 three-dimensional hand landmarks.
- 63 numerical hand-coordinate features.
- Static ANN for alphabet recognition (A–Z).
- Temporal ANN for movement-based letters (J and Z).
- Automated Word Builder and Sentence Builder.
- Interactive ASL practice and flashcards.
- Three-dimensional hand learning avatar.
- Model analytics and performance monitoring.
- SIGNOVA – ALPHABET RUNNER learning game.

## System Architecture

SIGNOVA AI follows a computer-vision and neural-network-based processing pipeline.

```text
        Webcam / Hand Image
                 |
                 v
       MediaPipe Hand Landmarker
                 |
                 v
        21 Hand Landmarks
                 |
                 v
       63 Coordinate Features
                 |
          +------+------+
          |             |
          v             v
      Static ANN    Temporal ANN
       A–Z            J / Z
          |             |
          +------+------+
                 |
                 v
        Prediction Processing
                 |
                 v
       Word & Sentence Builder
                 |
                 v
        Interactive User Interface
```

## Artificial Neural Network Models

SIGNOVA AI uses two separate ANN models for different gesture-recognition tasks.

### 1. Static Alphabet ANN

The Static ANN recognizes individual alphabet gestures using 63 hand-landmark features extracted through MediaPipe.

| Model Specification | Value |
|---|---:|
| Input features | 63 |
| Architecture | 63–256–128–64–26 |
| Output classes | 26 |
| Trainable parameters | 58,522 |
| Training epochs | 50 |
| Test samples | 9,363 |
| Test accuracy | **99.26%** |
| Test loss | 0.0321 |

### 2. Temporal Movement ANN

The Temporal ANN recognizes movement-based ASL letters J and Z using sequences of hand landmarks across 30 frames.

| Model Specification | Value |
|---|---:|
| Frames per sequence | 30 |
| Features per frame | 63 |
| Total input features | 1,890 |
| Architecture | 1890–128–64–32–2 |
| Output classes | J and Z |
| Trainable parameters | 252,514 |
| Training epochs | 67 |
| Test sequences | 17 |
| Held-out test accuracy | **94.12%** |
| Accuracy across all 103 clips | **98.06%** |

**Evaluation note:** The temporal held-out test set contains only 17 sequences. Its result is preliminary and should be interpreted with this limited sample size in mind. The overall 103-clip result is reported separately and is not a substitute for held-out evaluation.

## Dataset

The project uses the Kaggle ASL Alphabet Dataset:

**Dataset:** `grassknoted/asl-alphabet`

Dataset processing details:

- 78,000 original JPG images.
- A–Z alphabet subset.
- 62,417 extracted 63-dimensional landmark vectors.
- 103 additional temporal J/Z sequences.

The dataset is processed using MediaPipe to extract hand landmark information for neural network training and evaluation.

## Application Modules

SIGNOVA AI includes 21 application sections organized into the following functional areas.

### Recognition and Construction

1. **Home** — System overview, model readiness, and processing pipeline.
2. **Live Recognition** — Real-time webcam recognition with static and movement-based prediction modes.
3. **Word Builder** — Captures stable alphabet predictions and constructs words.
4. **Sentence Builder** — Combines saved words into sentences.
5. **Sign History** — Searchable prediction history with CSV and JSON exports.

### AI Intelligence and Analytics

6. **ANN Analytics** — Model architecture, dataset analysis, training history, and evaluation information.
7. **ANN Experiment Lab** — Image classification experiments, confusion matrix, and classification report.
8. **AI Explainability** — Hand-joint angle analysis and landmark salience information.
9. **Performance Monitor** — FPS and inference performance diagnostics.
10. **Dataset Intelligence** — Dataset exploration, sample gallery, and CSV inspection.
11. **AI Assistant** — Educational assistant based on SIGNOVA's reference material and system information.

### Learning and Practice

12. **Practice Mode** — Interactive alphabet practice.
13. **Flashcards** — A–Z learning cards and progress tracking.
14. **3D Learning Avatar** — Interactive Three.js hand demonstrator.
15. **Video Learning Sessions** — ASL video learning with playback and subtitle controls.
16. **Gesture Motion Trail** — Hand landmark trajectories and movement visualization.
17. **Sign Language World Explorer** — Interactive exploration of sign languages.

### Additional Tools

18. **Reports & Exports** — Printable reports and diagnostic exports.
19. **Settings** — Camera, recognition, and visualization settings.
20. **About SIGNOVA AI** — Academic information, methodology, and project limitations.
21. **SIGNOVA ARCADE** — SIGNOVA – ALPHABET RUNNER, an interactive alphabet-learning game with optional webcam challenges.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React 19, TypeScript |
| Build Tool | Vite |
| Styling and UI | Project frontend components and styles |
| AI and Machine Learning | Artificial Neural Networks |
| Computer Vision | MediaPipe Hand Landmarker |
| Model Framework | TensorFlow / Keras |
| Numerical Processing | NumPy, Pandas |
| Backend | Python, FastAPI |
| API Server | Uvicorn |
| 3D Visualization | Three.js |
| Evaluation | scikit-learn |
| Development | VS Code, Git, GitHub |

## Project Structure

```text
SIGNOVA-AI/
│
├── src/
│   ├── components/
│   ├── pages/
│   ├── modules/
│   └── ...
│
├── public/
│   ├── models/
│   ├── mediapipe/
│   ├── dataset/
│   └── reports/
│
├── backend/
│   └── main.py
│
├── package.json
├── index.html
├── requirements.txt
├── run_local.bat
└── README.md
```

*The structure above is a high-level overview. Refer to the actual repository for the complete directory listing.*

## Installation and Setup

### Prerequisites

- Node.js 20.19+ or 22.12+.
- npm.
- Visual Studio Code (recommended).
- Google Chrome or Microsoft Edge for webcam features.

### 1. Clone the Repository

```bash
git clone https://github.com/shaikhanzalazam112/SIGNOVA-AI-Sign-Language-Recognition.git
```

### 2. Open the Project

```bash
cd SIGNOVA-AI-Sign-Language-Recognition
```

Open the folder containing `package.json` in Visual Studio Code.

### 3. Install Frontend Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local address shown in the terminal. The configured application preview uses:

```text
http://localhost:3000
```

### 5. Windows One-Click Launch

Alternatively, double-click:

```text
run_local.bat
```

### Optional: Python FastAPI Inference Server

The browser-based preview includes its bundled model assets. The separate Python inference server is optional.

To start it:

```bash
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
```

## Screenshots and Demonstration

Screenshots and a demonstration video can be added here to showcase the application's interface and recognition workflow.

**Suggested screenshots:**

- Home Dashboard
- Live Recognition
- ANN Analytics
- ANN Experiment Lab
- Word Builder and Sentence Builder
- Practice Mode
- 3D Learning Avatar
- SIGNOVA ARCADE

> Add actual project screenshots inside a `https://github.com/shaikhanzalazam112/SIGNOVA-AI-Sign-Language-Recognition/tree/main/screenshots` directory 

## Limitations and Scope

SIGNOVA AI is an ASL alphabet and fingerspelling recognition prototype.

- Its recognition scope is A–Z, including dedicated movement recognition for J and Z.
- It is not a complete natural ASL sentence translator.
- It does not interpret the complete facial grammar, body posture, or natural syntax of ASL.
- Temporal model evaluation is preliminary because the held-out test set contains only 17 sequences.
- Recognition performance may vary with camera quality, lighting, hand visibility, and gesture execution.

These limitations define the current scope of the academic prototype and provide opportunities for future improvement.

## Future Development

Potential future improvements include:

- Expanded continuous sign-language recognition.
- Larger and more diverse temporal datasets.
- Improved recognition across different lighting and camera conditions.
- Additional sign-language learning resources.
- Further evaluation with larger independent test datasets.

## Academic Information

**Project Title:** SIGNOVA AI — Sign Language Recognition with Live Camera Using Artificial Neural Networks

**Department:** Department of Artificial Intelligence, BSAI 5A

**Institution:** SZABIST University, Hyderabad Campus, Pakistan

**Project Authors:**
- Anzal Azam Shaikh
- Khubal Innayat Abbasi

**Supervisor:** Ms. Faiza Iqbal

## Acknowledgements

We acknowledge the contributors of the Kaggle ASL Alphabet Dataset and the developers of MediaPipe and the open-source technologies used in this project.

## Project Credits

**SIGNOVA AI — Bridging Communication Through Artificial Intelligence**

Designed and developed as an academic Artificial Intelligence project at SZABIST University, Hyderabad Campus.

---

<p align="center">
  <strong>Making Sign Language Learning More Interactive Through AI.</strong>
</p>

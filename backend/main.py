"""
SIGNOVA AI - FastAPI Inference Backend
Loads the trained Keras (.keras) models, StandardScaler (.joblib), and LabelEncoder (.joblib)
for Static A-Z (63 features) and Temporal J/Z (30 x 63 = 1890 features) ASL recognition.

Run locally with:
    pip install -r requirements.txt
    uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload
"""

from __future__ import annotations

import logging
import time
from pathlib import Path
from typing import Dict, List, Optional

import joblib
import numpy as np
import tensorflow as tf
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("signova-fastapi")

ROOT_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = (
    ROOT_DIR / "public" / "models"
    if (ROOT_DIR / "public" / "models").is_dir()
    else ROOT_DIR / "models"
)


class StaticPredictRequest(BaseModel):
    features: List[float] = Field(
        ..., min_length=63, max_length=63, description="63 raw MediaPipe hand landmark coordinates (21 x [x, y, z])"
    )


class TemporalPredictRequest(BaseModel):
    sequence: List[List[float]] = Field(
        ..., min_length=30, max_length=30, description="30 frames x 63 raw MediaPipe coordinates"
    )
    detected_mask: Optional[List[bool]] = Field(
        default=None, description="Optional 30-element boolean mask indicating frames where hand was detected"
    )


class CombinedPredictRequest(BaseModel):
    sequence: List[List[float]] = Field(
        ..., min_length=30, max_length=30, description="30 frames x 63 raw MediaPipe coordinates"
    )
    temporal_threshold: float = Field(default=0.65, ge=0.0, le=1.0)


class ModelRegistry:
    def __init__(self, models_dir: Path) -> None:
        self.models_dir = models_dir
        self.static_model = None
        self.static_scaler = None
        self.static_encoder = None
        self.temporal_model = None
        self.temporal_scaler = None
        self.temporal_encoder = None
        self.static_error: Optional[str] = None
        self.temporal_error: Optional[str] = None
        self.load()

    def load(self) -> None:
        self.static_error = None
        self.temporal_error = None

        try:
            s_model_path = self.models_dir / "signova_static_ann.keras"
            s_scaler_path = self.models_dir / "scaler.joblib"
            s_enc_path = self.models_dir / "label_encoder.joblib"
            for p in (s_model_path, s_scaler_path, s_enc_path):
                if not p.is_file():
                    raise FileNotFoundError(f"Missing static artifact: {p}")
            self.static_model = tf.keras.models.load_model(s_model_path)
            self.static_scaler = joblib.load(s_scaler_path)
            self.static_encoder = joblib.load(s_enc_path)
            logger.info("Static model loaded: classes=%s", list(self.static_encoder.classes_))
        except Exception as exc:
            self.static_model = None
            self.static_error = str(exc)
            logger.error("Failed to load static model: %s", exc)

        try:
            t_model_path = self.models_dir / "signova_temporal_ann.keras"
            t_scaler_path = self.models_dir / "temporal_scaler.joblib"
            t_enc_path = self.models_dir / "temporal_label_encoder.joblib"
            for p in (t_model_path, t_scaler_path, t_enc_path):
                if not p.is_file():
                    raise FileNotFoundError(f"Missing temporal artifact: {p}")
            self.temporal_model = tf.keras.models.load_model(t_model_path)
            self.temporal_scaler = joblib.load(t_scaler_path)
            self.temporal_encoder = joblib.load(t_enc_path)
            logger.info("Temporal model loaded: classes=%s", list(self.temporal_encoder.classes_))
        except Exception as exc:
            self.temporal_model = None
            self.temporal_error = str(exc)
            logger.error("Failed to load temporal model: %s", exc)

    def predict_static(self, features: List[float]) -> Dict:
        if any(x is None for x in (self.static_model, self.static_scaler, self.static_encoder)):
            raise RuntimeError(self.static_error or "Static model artifacts are unavailable.")

        x = np.asarray(features, dtype=np.float32)
        if x.shape != (63,) or not np.isfinite(x).all():
            raise ValueError("Static input must contain exactly 63 finite landmark values.")

        t0 = time.perf_counter()
        scaled = self.static_scaler.transform(x.reshape(1, -1))
        probs = self.static_model.predict(scaled, verbose=0)[0]
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        classes = [str(c) for c in self.static_encoder.classes_]
        prob_map = {cls: float(probs[i]) for i, cls in enumerate(classes)}
        top_indices = np.argsort(probs)[::-1]
        best_idx = int(top_indices[0])
        top3 = [{"label": classes[int(i)], "confidence": float(probs[int(i)])} for i in top_indices[:3]]

        return {
            "label": classes[best_idx],
            "confidence": float(probs[best_idx]),
            "probabilities": prob_map,
            "top3": top3,
            "inferenceTimeMs": latency_ms,
            "model": "signova_static_ann.keras",
        }

    def predict_temporal(self, sequence: List[List[float]], detected_mask: Optional[List[bool]] = None) -> Dict:
        if any(x is None for x in (self.temporal_model, self.temporal_scaler, self.temporal_encoder)):
            raise RuntimeError(self.temporal_error or "Temporal model artifacts are unavailable.")

        seq = np.asarray(sequence, dtype=np.float32)
        if seq.shape != (30, 63):
            raise ValueError(f"Expected sequence shape (30, 63), received {seq.shape}.")

        if detected_mask is not None:
            if len(detected_mask) != 30:
                raise ValueError("detected_mask must have length 30.")
            mask = np.asarray(detected_mask, dtype=bool)
            detection_rate = float(mask.mean())
            if detection_rate < 0.70:
                raise ValueError(f"Hand detection rate {detection_rate:.1%} is below 70% minimum.")
            if not mask.all():
                valid_indices = np.flatnonzero(mask)
                for feat_idx in range(63):
                    seq[:, feat_idx] = np.interp(np.arange(30), valid_indices, seq[valid_indices, feat_idx])

        if not np.isfinite(seq).all():
            raise ValueError("Temporal sequence contains NaN or Inf values.")

        t0 = time.perf_counter()
        scaled = self.temporal_scaler.transform(seq.reshape(1, -1))
        probs = self.temporal_model.predict(scaled, verbose=0)[0]
        latency_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        classes = [str(c) for c in self.temporal_encoder.classes_]
        prob_map = {cls: float(probs[i]) for i, cls in enumerate(classes)}
        top_indices = np.argsort(probs)[::-1]
        best_idx = int(top_indices[0])
        top3 = [{"label": classes[int(i)], "confidence": float(probs[int(i)])} for i in top_indices]

        return {
            "label": classes[best_idx],
            "confidence": float(probs[best_idx]),
            "probabilities": prob_map,
            "top3": top3,
            "inferenceTimeMs": latency_ms,
            "model": "signova_temporal_ann.keras",
        }


app = FastAPI(
    title="SIGNOVA AI Inference API",
    description="Real-time ASL Alphabet inference service running trained .keras and .joblib models.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

registry = ModelRegistry(MODELS_DIR)


@app.get("/health")
def health() -> Dict:
    return {
        "status": "ok" if registry.static_model is not None and registry.temporal_model is not None else "degraded",
        "models_dir": str(MODELS_DIR),
        "static": {
            "loaded": registry.static_model is not None,
            "input_shape": [None, 63],
            "classes": [str(c) for c in registry.static_encoder.classes_] if registry.static_encoder is not None else [],
            "error": registry.static_error,
        },
        "temporal": {
            "loaded": registry.temporal_model is not None,
            "input_shape": [None, 1890],
            "classes": [str(c) for c in registry.temporal_encoder.classes_] if registry.temporal_encoder is not None else [],
            "error": registry.temporal_error,
        },
    }


@app.post("/reload")
def reload_models() -> Dict:
    registry.load()
    return health()


@app.post("/predict/static")
def predict_static(payload: StaticPredictRequest) -> Dict:
    try:
        return registry.predict_static(payload.features)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/predict/temporal")
def predict_temporal(payload: TemporalPredictRequest) -> Dict:
    try:
        return registry.predict_temporal(payload.sequence, payload.detected_mask)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/predict/combined")
def predict_combined(payload: CombinedPredictRequest) -> Dict:
    try:
        static_res = registry.predict_static(payload.sequence[-1])
        temporal_res = registry.predict_temporal(payload.sequence)
        if static_res["label"] in ("J", "Z") and temporal_res["confidence"] >= payload.temporal_threshold:
            selected_model = "Temporal ANN"
            final_label = temporal_res["label"]
            final_conf = temporal_res["confidence"]
        else:
            selected_model = "Static ANN"
            final_label = static_res["label"]
            final_conf = static_res["confidence"]

        return {
            "letter": final_label,
            "confidence": final_conf,
            "selected_model": selected_model,
            "static": static_res,
            "temporal": temporal_res,
        }
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

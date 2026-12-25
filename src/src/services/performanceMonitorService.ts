/**
 * Real-Time Performance Telemetry Service for SIGNOVA AI
 * Strictly measures genuine browser performance.now() timings across:
 *   1. Webcam Stream FPS (actual delivered camera frames)
 *   2. MediaPipe Hand Landmark Extraction (detectForVideo / legacy Hands)
 *   3. StandardScaler Feature Normalization (63D static / 1890D temporal)
 *   4. ANN Forward-Pass Matrix Computation
 *   5. End-to-End Frame-to-Classification Latency
 *
 * Zero hardcoded, simulated, or fabricated numbers.
 */

export type CameraLifecycleState = 'waiting' | 'running' | 'stopped';
export type MediaPipeDelegateType = 'GPU' | 'CPU' | 'Legacy' | 'Not initialized';

export interface LatencyAggregate {
  avg: number | null;
  min: number | null;
  max: number | null;
  count: number;
}

export interface PerformanceHistoryPoint {
  time: string;
  fps: number;
  mediapipeMs: number;
  scalerMs: number | null;
  annMs: number | null;
  endToEndMs: number | null;
  hasHand: boolean;
}

export interface PerformanceSnapshot {
  lifecycle: CameraLifecycleState;
  hasHand: boolean;
  fps: number | null;
  mediapipeLatencyMs: number | null;
  scalerLatencyMs: number | null;
  annLatencyMs: number | null;
  endToEndLatencyMs: number | null;
  activeModel: 'static' | 'temporal' | null;
  lastPredictedLabel: string | null;
  lastPredictedConfidence: number | null;
  mediapipeDelegate: MediaPipeDelegateType;
  mediapipeEngineName: string;
  annBackend: string;
  totalFramesProcessed: number;
  handDetectedFrames: number;
  inferenceCount: number;
  aggregates: {
    mediapipe: LatencyAggregate;
    scaler: LatencyAggregate;
    ann: LatencyAggregate;
    endToEnd: LatencyAggregate;
  };
  history: PerformanceHistoryPoint[];
}

interface MutableAggregate {
  sum: number;
  min: number;
  max: number;
  count: number;
}

function createMutableAggregate(): MutableAggregate {
  return { sum: 0, min: Infinity, max: -Infinity, count: 0 };
}

function recordAgg(agg: MutableAggregate, value: number) {
  if (!Number.isFinite(value) || value < 0) return;
  agg.sum += value;
  if (value < agg.min) agg.min = value;
  if (value > agg.max) agg.max = value;
  agg.count += 1;
}

function toAggregate(agg: MutableAggregate): LatencyAggregate {
  if (agg.count === 0) {
    return { avg: null, min: null, max: null, count: 0 };
  }
  return {
    avg: agg.sum / agg.count,
    min: agg.min,
    max: agg.max,
    count: agg.count,
  };
}

class PerformanceMonitorService {
  private lifecycle: CameraLifecycleState = 'waiting';
  private hasHand: boolean = false;
  private fps: number | null = null;
  private mediapipeLatencyMs: number | null = null;
  private scalerLatencyMs: number | null = null;
  private annLatencyMs: number | null = null;
  private endToEndLatencyMs: number | null = null;
  private activeModel: 'static' | 'temporal' | null = null;
  private lastPredictedLabel: string | null = null;
  private lastPredictedConfidence: number | null = null;

  private mediapipeDelegate: MediaPipeDelegateType = 'Not initialized';
  private mediapipeEngineName: string = 'MediaPipe Tasks HandLandmarker';
  private readonly annBackend = 'CPU (JavaScript Float32Array Dense Inference)';

  private totalFramesProcessed: number = 0;
  private handDetectedFrames: number = 0;
  private inferenceCount: number = 0;

  private aggMediapipe = createMutableAggregate();
  private aggScaler = createMutableAggregate();
  private aggAnn = createMutableAggregate();
  private aggEndToEnd = createMutableAggregate();

  private history: PerformanceHistoryPoint[] = [];
  private readonly MAX_HISTORY_POINTS = 60;
  private lastHistoryAppendMs: number = 0;
  private readonly HISTORY_MIN_INTERVAL_MS = 250;

  // Frame correlation for exact end-to-end wall-clock measurement
  private activeFrameStartMs: number | null = null;
  private activeFrameId: number = 0;
  private lastHistoryFrameId: number = -1;
  private currentFrameInferenceRecorded: boolean = false;
  private currentFrameScalerSum: number = 0;
  private currentFrameAnnSum: number = 0;
  private currentFrameLastEndToEnd: number = 0;
  private aggEndToEndPrevMin: number = Infinity;

  private listeners: Array<(snapshot: PerformanceSnapshot) => void> = [];
  private lastNotifyMs: number = 0;

  public subscribe(listener: (snapshot: PerformanceSnapshot) => void): () => void {
    this.listeners.push(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify(force: boolean = false) {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (!force && now - this.lastNotifyMs < 120) {
      return;
    }
    this.lastNotifyMs = now;
    const snap = this.getSnapshot();
    this.listeners.forEach((l) => l(snap));
  }

  public setMediaPipeDelegate(delegate: MediaPipeDelegateType, engineName: string) {
    this.mediapipeDelegate = delegate;
    this.mediapipeEngineName = engineName;
    this.notify(true);
  }

  public onCameraStarted() {
    this.lifecycle = 'running';
    this.hasHand = false;
    this.activeFrameStartMs = null;
    this.currentFrameInferenceRecorded = false;
    this.notify(true);
  }

  public onCameraStopped() {
    if (this.lifecycle === 'running') {
      // Explicitly preserve all last measured stats & history, and transition to 'stopped'
      this.lifecycle = 'stopped';
      this.activeFrameStartMs = null;
      this.currentFrameInferenceRecorded = false;
      this.notify(true);
    }
  }

  public resetMetrics() {
    const currentlyRunning = this.lifecycle === 'running';
    this.lifecycle = currentlyRunning ? 'running' : 'waiting';
    this.hasHand = false;
    this.fps = null;
    this.mediapipeLatencyMs = null;
    this.scalerLatencyMs = null;
    this.annLatencyMs = null;
    this.endToEndLatencyMs = null;
    this.activeModel = null;
    this.lastPredictedLabel = null;
    this.lastPredictedConfidence = null;
    this.totalFramesProcessed = 0;
    this.handDetectedFrames = 0;
    this.inferenceCount = 0;
    this.aggMediapipe = createMutableAggregate();
    this.aggScaler = createMutableAggregate();
    this.aggAnn = createMutableAggregate();
    this.aggEndToEnd = createMutableAggregate();
    this.history = [];
    this.lastHistoryAppendMs = 0;
    this.activeFrameStartMs = null;
    this.lastHistoryFrameId = -1;
    this.currentFrameInferenceRecorded = false;
    this.currentFrameScalerSum = 0;
    this.currentFrameAnnSum = 0;
    this.currentFrameLastEndToEnd = 0;
    this.aggEndToEndPrevMin = Infinity;
    this.notify(true);
  }

  /**
   * Called at the exact start of processing a delivered webcam video frame.
   */
  public beginWebcamFrame(startTimeMs: number) {
    if (this.lifecycle !== 'running') return;
    this.activeFrameId += 1;
    this.activeFrameStartMs = startTimeMs;
    this.currentFrameInferenceRecorded = false;
    this.currentFrameScalerSum = 0;
    this.currentFrameAnnSum = 0;
    this.currentFrameLastEndToEnd = 0;
  }

  /**
   * Called immediately after MediaPipe finishes hand landmark detection on the webcam frame.
   */
  public recordMediaPipeFrame(params: {
    fps: number | null;
    mediapipeLatencyMs: number;
    hasHand: boolean;
  }) {
    if (this.lifecycle !== 'running') return;

    this.fps = params.fps;
    this.mediapipeLatencyMs = params.mediapipeLatencyMs;
    this.hasHand = params.hasHand;
    this.totalFramesProcessed += 1;
    if (params.hasHand) {
      this.handDetectedFrames += 1;
    }

    recordAgg(this.aggMediapipe, params.mediapipeLatencyMs);

    if (!params.hasHand) {
      // No hand in this frame: close pending frame without fabricating ANN/Scaler numbers.
      // Append to history cleanly if interval elapsed so FPS & MediaPipe latency plot smoothly.
      this.activeFrameStartMs = null;
      this.maybePushHistoryPoint(false);
      this.notify(false);
    }
  }

  /**
   * Called after StandardScaler + ANN forward pass execute on the active webcam frame.
   * Only records into live telemetry when a live webcam frame is actively open.
   */
  public recordInferenceResult(params: {
    modelUsed: 'static' | 'temporal';
    scalerLatencyMs: number;
    annLatencyMs: number;
    predictedLabel: string;
    confidence: number;
    sourceType?: 'webcam' | 'image';
  }) {
    if (this.lifecycle !== 'running' || params.sourceType === 'image' || this.activeFrameStartMs === null) {
      return;
    }

    const endMs = performance.now();
    const totalEndToEnd = Math.max(0, endMs - this.activeFrameStartMs);

    // If both static & temporal run on the same frame (Auto mode), accumulate scaler/ann work cleanly
    // and update this frame's end-to-end duration in place so avg/min/max/count remain strictly per-frame.
    if (this.currentFrameInferenceRecorded) {
      this.currentFrameScalerSum += params.scalerLatencyMs;
      this.currentFrameAnnSum += params.annLatencyMs;
      this.aggEndToEnd.sum += totalEndToEnd - this.currentFrameLastEndToEnd;
      this.aggEndToEnd.min = Math.min(this.aggEndToEndPrevMin, totalEndToEnd);
      this.aggEndToEnd.max = Math.max(this.aggEndToEnd.max, totalEndToEnd);
      this.currentFrameLastEndToEnd = totalEndToEnd;
    } else {
      this.currentFrameInferenceRecorded = true;
      this.currentFrameScalerSum = params.scalerLatencyMs;
      this.currentFrameAnnSum = params.annLatencyMs;
      this.inferenceCount += 1;
      this.aggEndToEndPrevMin = this.aggEndToEnd.min;
      recordAgg(this.aggEndToEnd, totalEndToEnd);
      this.currentFrameLastEndToEnd = totalEndToEnd;
    }

    this.scalerLatencyMs = this.currentFrameScalerSum;
    this.annLatencyMs = this.currentFrameAnnSum;
    this.endToEndLatencyMs = totalEndToEnd;
    this.activeModel = params.modelUsed;
    this.lastPredictedLabel = params.predictedLabel;
    this.lastPredictedConfidence = params.confidence;

    recordAgg(this.aggScaler, params.scalerLatencyMs);
    recordAgg(this.aggAnn, params.annLatencyMs);

    this.maybePushHistoryPoint(true);
    this.notify(false);
  }

  private maybePushHistoryPoint(hasHand: boolean) {
    if (this.mediapipeLatencyMs === null) return;

    // If a second model executes on the exact same webcam frame that was just plotted,
    // update the latest point's scaler/ann/endToEnd values in place.
    if (this.lastHistoryFrameId === this.activeFrameId && this.history.length > 0 && hasHand) {
      const updated = [...this.history];
      const last = updated[updated.length - 1];
      updated[updated.length - 1] = {
        ...last,
        scalerMs:
          this.scalerLatencyMs !== null ? Number(this.scalerLatencyMs.toFixed(3)) : last.scalerMs,
        annMs: this.annLatencyMs !== null ? Number(this.annLatencyMs.toFixed(3)) : last.annMs,
        endToEndMs:
          this.endToEndLatencyMs !== null
            ? Number(this.endToEndLatencyMs.toFixed(2))
            : last.endToEndMs,
        hasHand: true,
      };
      this.history = updated;
      return;
    }

    const now = performance.now();
    if (now - this.lastHistoryAppendMs < this.HISTORY_MIN_INTERVAL_MS) {
      return;
    }
    this.lastHistoryAppendMs = now;
    this.lastHistoryFrameId = this.activeFrameId;

    const point: PerformanceHistoryPoint = {
      time: new Date().toLocaleTimeString([], {
        hour12: false,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
      fps: this.fps ?? 0,
      mediapipeMs: Number(this.mediapipeLatencyMs.toFixed(2)),
      scalerMs:
        hasHand && this.scalerLatencyMs !== null
          ? Number(this.scalerLatencyMs.toFixed(3))
          : null,
      annMs:
        hasHand && this.annLatencyMs !== null ? Number(this.annLatencyMs.toFixed(3)) : null,
      endToEndMs:
        hasHand && this.endToEndLatencyMs !== null
          ? Number(this.endToEndLatencyMs.toFixed(2))
          : null,
      hasHand,
    };

    this.history = [...this.history.slice(-(this.MAX_HISTORY_POINTS - 1)), point];
  }

  public getSnapshot(): PerformanceSnapshot {
    return {
      lifecycle: this.lifecycle,
      hasHand: this.hasHand,
      fps: this.fps,
      mediapipeLatencyMs: this.mediapipeLatencyMs,
      scalerLatencyMs: this.scalerLatencyMs,
      annLatencyMs: this.annLatencyMs,
      endToEndLatencyMs: this.endToEndLatencyMs,
      activeModel: this.activeModel,
      lastPredictedLabel: this.lastPredictedLabel,
      lastPredictedConfidence: this.lastPredictedConfidence,
      mediapipeDelegate: this.mediapipeDelegate,
      mediapipeEngineName: this.mediapipeEngineName,
      annBackend: this.annBackend,
      totalFramesProcessed: this.totalFramesProcessed,
      handDetectedFrames: this.handDetectedFrames,
      inferenceCount: this.inferenceCount,
      aggregates: {
        mediapipe: toAggregate(this.aggMediapipe),
        scaler: toAggregate(this.aggScaler),
        ann: toAggregate(this.aggAnn),
        endToEnd: toAggregate(this.aggEndToEnd),
      },
      history: [...this.history],
    };
  }
}

export const performanceMonitorService = new PerformanceMonitorService();

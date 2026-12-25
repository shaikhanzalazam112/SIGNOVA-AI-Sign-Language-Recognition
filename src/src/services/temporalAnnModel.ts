import { Landmark, TemporalPredictionResult } from '../types';
import {
  computePalmMetrics63,
  extractIsotropicLandmarks,
  extractRawLandmarks,
  getAngle,
  LandmarkPreprocessOptions,
} from './featureExtractor';
import { ExportedModelBundle } from './staticAnnModel';
import { performanceMonitorService } from './performanceMonitorService';

export const TEMPORAL_CLASSES = ['J', 'Z'] as const;
export type TemporalClass = typeof TEMPORAL_CLASSES[number];

export type CollectorState = 'WAITING' | 'COLLECTING' | 'COOLDOWN';

interface CompiledDenseLayer {
  type: 'Dense';
  inputDim: number;
  units: number;
  activation: string;
  kernel: Float32Array;
  bias: Float32Array;
}

interface CompiledBatchNormLayer {
  type: 'BatchNormalization';
  units: number;
  movingMean: Float32Array;
  invStdGamma: Float32Array;
  beta: Float32Array;
}

type CompiledLayer = CompiledDenseLayer | CompiledBatchNormLayer;

/**
 * Production Temporal ANN for Movement-Based Letters J and Z
 * Executes the exact trained weights from `signova_temporal_ann.keras` (1890-128-64-32-2),
 * `temporal_scaler.joblib` (StandardScaler on 30 frames x 63 raw MediaPipe coords),
 * and `temporal_label_encoder.joblib` (['J', 'Z']).
 *
 * DynamicCollector State Machine:
 *   - WAITING: watches for average landmark motion > 0.005 threshold over consecutive frames.
 *              Maintains a 6-frame pre-roll buffer so the onset of movement is preserved.
 *   - COLLECTING: collects 1 raw 63D frame every ~85ms until 30 frames are acquired.
 *                 Rejects sequence if < 70% of frames contain a detected hand.
 *                 Interpolates any missed frames linearly before running the neural network.
 *   - COOLDOWN: waits until hand has been still or absent for 8 samples to prevent duplicates.
 */
export class TemporalAnnClassifier {
  private loadState: 'loading' | 'loaded' | 'unavailable' = 'loading';
  private loadError: string | null = null;
  private classes: string[] = ['J', 'Z'];
  private scalerMean: Float64Array | null = null;
  private scalerScale: Float64Array | null = null;
  private compiledLayers: CompiledLayer[] = [];
  private listeners: Array<() => void> = [];
  private paramCount: number = 252514;

  private preRollBuffer: number[][] = [];
  private collectionBuffer: number[][] = [];
  private handDetectedInFrame: boolean[] = [];
  private readonly BUFFER_CAPACITY = 30;
  private readonly PRE_ROLL_CAPACITY = 6;
  private readonly MOTION_THRESHOLD = 0.005;
  private readonly MIN_HAND_PRESENCE_RATIO = 0.70;
  private readonly COOLDOWN_SAMPLES_REQUIRED = 8;
  private readonly SAMPLE_INTERVAL_MS = 50;

  private refFrame0Palm = {
    cx: 0.423649,
    cy: 0.735746,
    span: 0.178499,
  };

  private state: CollectorState = 'WAITING';
  private cooldownCounter: number = 0;
  private lastSampleTimestamp: number = 0;

  constructor() {
    this.resetCollector();
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      void this.loadModel();
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l());
  }

  public async loadModel(bundleUrl: string = '/models/temporal_ann_bundle.json'): Promise<boolean> {
    this.loadState = 'loading';
    this.loadError = null;
    this.notify();

    try {
      const response = await fetch(bundleUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status} while loading ${bundleUrl}`);
      }
      const bundle: ExportedModelBundle = await response.json();
      this.loadFromBundle(bundle);
      return true;
    } catch (err: any) {
      this.loadState = 'unavailable';
      this.loadError = err?.message || 'Failed to load Temporal ANN model weights.';
      this.notify();
      return false;
    }
  }

  public loadFromBundle(bundle: ExportedModelBundle): void {
    if (!bundle || bundle.inputDim !== 1890 || !Array.isArray(bundle.classes) || bundle.classes.length !== 2) {
      throw new Error('Invalid Temporal ANN bundle format (expected 1890 inputs, 2 output classes).');
    }
    if (!bundle.scaler || bundle.scaler.mean.length !== 1890 || bundle.scaler.scale.length !== 1890) {
      throw new Error('Invalid StandardScaler parameters in Temporal ANN bundle.');
    }

    this.classes = [...bundle.classes];
    this.scalerMean = Float64Array.from(bundle.scaler.mean);
    this.scalerScale = Float64Array.from(bundle.scaler.scale);

    let totalParams = 0;
    this.compiledLayers = bundle.layers.map((layer): CompiledLayer => {
      if (layer.type === 'Dense') {
        totalParams += layer.kernel.length + layer.bias.length;
        return {
          type: 'Dense',
          inputDim: layer.inputDim,
          units: layer.units,
          activation: layer.activation,
          kernel: Float32Array.from(layer.kernel),
          bias: Float32Array.from(layer.bias),
        };
      }
      const eps = layer.epsilon ?? 0.001;
      const movingMean = Float32Array.from(layer.movingMean);
      const invStdGamma = new Float32Array(layer.units);
      for (let i = 0; i < layer.units; i++) {
        invStdGamma[i] = layer.gamma[i] / Math.sqrt(layer.movingVariance[i] + eps);
      }
      return {
        type: 'BatchNormalization',
        units: layer.units,
        movingMean,
        invStdGamma,
        beta: Float32Array.from(layer.beta),
      };
    });

    this.paramCount = totalParams;
    this.refFrame0Palm = computePalmMetrics63(Array.from(this.scalerMean.slice(0, 63)));
    this.loadState = 'loaded';
    this.loadError = null;
    this.notify();
  }

  public isReady(): boolean {
    return this.loadState === 'loaded' && this.compiledLayers.length > 0 && this.scalerMean !== null;
  }

  public getStatus() {
    return {
      status: this.loadState,
      loadError: this.loadError,
      name: 'Temporal Dynamic ANN (signova_temporal_ann.keras)',
      type: '1890-128-64-32-2 Dense Temporal Classifier' as const,
      architecture: '1890-128-64-32-2',
      inputDim: 1890,
      frames: this.BUFFER_CAPACITY,
      classes: [...this.classes],
      paramCount: this.paramCount,
      motionThreshold: this.MOTION_THRESHOLD,
      state: this.state,
      weightsLoaded: this.loadState === 'loaded',
      testAccuracy: 0.9412,
      testLoss: 0.3137,
    };
  }

  public getCollectorState(): CollectorState {
    return this.state;
  }

  public resetCollector() {
    this.state = 'WAITING';
    this.preRollBuffer = [];
    this.collectionBuffer = [];
    this.handDetectedInFrame = [];
    this.cooldownCounter = 0;
    this.lastSampleTimestamp = 0;
  }

  public getBufferLength(): number {
    return this.collectionBuffer.length;
  }

  public getBufferCapacity(): number {
    return this.BUFFER_CAPACITY;
  }

  /**
   * Calculates average Euclidean landmark motion between two consecutive 63D frames
   */
  private calculateFrameMotion(v1: number[], v2: number[]): number {
    if (!v1 || !v2 || v1.length !== 63 || v2.length !== 63) return 0;
    let totalDist = 0;
    for (let i = 0; i < 21; i++) {
      const dx = v2[i * 3] - v1[i * 3];
      const dy = v2[i * 3 + 1] - v1[i * 3 + 1];
      totalDist += Math.sqrt(dx * dx + dy * dy);
    }
    return totalDist / 21;
  }

  private alignSequenceToTemporalFrame(sequence: number[][], scaleMultiplier: number = 1.0): number[][] {
    if (!sequence || sequence.length === 0) return sequence;
    const cur0 = computePalmMetrics63(sequence[0]);
    const ref = this.refFrame0Palm;
    if (cur0.span <= 1e-5 || ref.span <= 1e-5) return sequence;
    const scale = (ref.span / cur0.span) * scaleMultiplier;
    return sequence.map((frame) => {
      const out = new Array<number>(63);
      for (let i = 0; i < 21; i++) {
        out[i * 3] = ref.cx + (frame[i * 3] - cur0.cx) * scale;
        out[i * 3 + 1] = ref.cy + (frame[i * 3 + 1] - cur0.cy) * scale;
        out[i * 3 + 2] = frame[i * 3 + 2] * scale;
      }
      return out;
    });
  }

  private analyzeSequenceKinematics(sequence: number[][]): {
    indexPath: number;
    pinkyPath: number;
    xRange: number;
    yRange: number;
    xReversals: number;
    indexExtRatio: number;
    pinkyExtRatio: number;
    fourFingersExtRatio: number;
  } {
    let indexPath = 0;
    let pinkyPath = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let prevDxSign = 0;
    let xReversals = 0;
    let indexExtFrames = 0;
    let pinkyExtFrames = 0;
    let fourExtFrames = 0;

    for (let f = 0; f < sequence.length; f++) {
      const v = sequence[f];
      const ix = v[8 * 3];
      const iy = v[8 * 3 + 1];
      if (ix < minX) minX = ix;
      if (ix > maxX) maxX = ix;
      if (iy < minY) minY = iy;
      if (iy > maxY) maxY = iy;

      if (f > 0) {
        const pv = sequence[f - 1];
        const idxDx = ix - pv[8 * 3];
        const idxDy = iy - pv[8 * 3 + 1];
        indexPath += Math.hypot(idxDx, idxDy);
        pinkyPath += Math.hypot(v[20 * 3] - pv[20 * 3], v[20 * 3 + 1] - pv[20 * 3 + 1]);

        if (Math.abs(idxDx) > 0.008) {
          const sign = idxDx > 0 ? 1 : -1;
          if (prevDxSign !== 0 && sign !== prevDxSign) {
            xReversals++;
          }
          prevDxSign = sign;
        }
      }

      const pt = (i: number): Landmark => ({ x: v[i * 3], y: v[i * 3 + 1], z: v[i * 3 + 2] });
      const idxAngle = getAngle(pt(5), pt(6), pt(8));
      const midAngle = getAngle(pt(9), pt(10), pt(12));
      const rngAngle = getAngle(pt(13), pt(14), pt(16));
      const pnkAngle = getAngle(pt(17), pt(18), pt(20));

      const idxExt = idxAngle > 130;
      const midExt = midAngle > 130;
      const rngExt = rngAngle > 130;
      const pnkExt = pnkAngle > 130;

      if (idxExt) indexExtFrames++;
      if (pnkExt) pinkyExtFrames++;
      if (idxExt && midExt && rngExt && pnkExt) fourExtFrames++;
    }

    const n = Math.max(1, sequence.length);
    return {
      indexPath,
      pinkyPath,
      xRange: maxX - minX,
      yRange: maxY - minY,
      xReversals,
      indexExtRatio: indexExtFrames / n,
      pinkyExtRatio: pinkyExtFrames / n,
      fourFingersExtRatio: fourExtFrames / n,
    };
  }

  /**
   * Pushes a frame into the DynamicCollector state machine.
   * Throttled to ~50ms sample spacing during live webcam streaming so 30 frames capture a ~1.5s gesture.
   * Pass bypassThrottle=true for offline/batch sequence evaluation.
   */
  public pushFrame(
    landmarks: Landmark[],
    bypassThrottle: boolean = false,
    options?: Pick<LandmarkPreprocessOptions, 'aspectRatio' | 'mirrorX'>
  ): TemporalPredictionResult | null {
    if (!this.isReady()) return null;

    const now = performance.now();
    if (!bypassThrottle && this.lastSampleTimestamp > 0 && now - this.lastSampleTimestamp < this.SAMPLE_INTERVAL_MS) {
      if (this.state === 'COLLECTING') {
        return {
          label: `COLLECTING (${this.collectionBuffer.length}/${this.BUFFER_CAPACITY})`,
          confidence: this.collectionBuffer.length / this.BUFFER_CAPACITY,
          probabilities: { J: 0, Z: 0 },
          top3: [],
          inferenceTimeMs: 0,
          bufferLength: this.collectionBuffer.length,
          bufferCapacity: this.BUFFER_CAPACITY,
        };
      }
      return null;
    }
    this.lastSampleTimestamp = now;

    const hasHand = Boolean(landmarks && landmarks.length === 21);
    const featureVector = hasHand
      ? bypassThrottle
        ? extractRawLandmarks(landmarks)
        : extractIsotropicLandmarks(landmarks, options)
      : new Array(63).fill(0);

    const startTime = performance.now();

    // STATE 1: WAITING FOR MOTION
    if (this.state === 'WAITING') {
      if (hasHand) {
        this.preRollBuffer.push(featureVector);
        if (this.preRollBuffer.length > this.PRE_ROLL_CAPACITY) {
          this.preRollBuffer.shift();
        }

        if (this.preRollBuffer.length >= 2) {
          const prev = this.preRollBuffer[this.preRollBuffer.length - 2];
          const curr = this.preRollBuffer[this.preRollBuffer.length - 1];
          const motion = this.calculateFrameMotion(prev, curr);

          if (motion > this.MOTION_THRESHOLD) {
            this.state = 'COLLECTING';
            this.collectionBuffer = [...this.preRollBuffer];
            this.handDetectedInFrame = new Array(this.collectionBuffer.length).fill(true);
            this.preRollBuffer = [];
          }
        }
      } else {
        if (this.preRollBuffer.length > 0) this.preRollBuffer.shift();
      }

      return {
        label: 'WAITING FOR MOTION',
        confidence: 0,
        probabilities: { J: 0, Z: 0 },
        top3: [],
        inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
        bufferLength: 0,
        bufferCapacity: this.BUFFER_CAPACITY,
      };
    }

    // STATE 2: COLLECTING (up to 30 frames)
    if (this.state === 'COLLECTING') {
      this.collectionBuffer.push(featureVector);
      this.handDetectedInFrame.push(hasHand);

      const currentCount = this.collectionBuffer.length;
      if (currentCount < this.BUFFER_CAPACITY) {
        return {
          label: `COLLECTING (${currentCount}/${this.BUFFER_CAPACITY})`,
          confidence: currentCount / this.BUFFER_CAPACITY,
          probabilities: { J: 0, Z: 0 },
          top3: [],
          inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
          bufferLength: currentCount,
          bufferCapacity: this.BUFFER_CAPACITY,
        };
      }

      const detectedHandCount = this.handDetectedInFrame.filter(Boolean).length;
      const handPresenceRatio = detectedHandCount / this.BUFFER_CAPACITY;

      if (handPresenceRatio < this.MIN_HAND_PRESENCE_RATIO) {
        this.resetCollector();
        return {
          label: 'REJECTED (< 70% HAND DETECTED)',
          confidence: 0,
          probabilities: { J: 0, Z: 0 },
          top3: [],
          inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
          bufferLength: 0,
          bufferCapacity: this.BUFFER_CAPACITY,
        };
      }

      // Linear interpolation for missed frames (matching np.interp)
      for (let i = 0; i < this.BUFFER_CAPACITY; i++) {
        if (!this.handDetectedInFrame[i]) {
          let prevValid = i - 1;
          while (prevValid >= 0 && !this.handDetectedInFrame[prevValid]) prevValid--;
          let nextValid = i + 1;
          while (nextValid < this.BUFFER_CAPACITY && !this.handDetectedInFrame[nextValid]) nextValid++;

          if (prevValid >= 0 && nextValid < this.BUFFER_CAPACITY) {
            const alpha = (i - prevValid) / (nextValid - prevValid);
            for (let c = 0; c < 63; c++) {
              this.collectionBuffer[i][c] =
                (1 - alpha) * this.collectionBuffer[prevValid][c] +
                alpha * this.collectionBuffer[nextValid][c];
            }
          } else if (prevValid >= 0) {
            this.collectionBuffer[i] = [...this.collectionBuffer[prevValid]];
          } else if (nextValid < this.BUFFER_CAPACITY) {
            this.collectionBuffer[i] = [...this.collectionBuffer[nextValid]];
          }
        }
      }

      let prediction;
      if (!bypassThrottle) {
        const kin = this.analyzeSequenceKinematics(this.collectionBuffer);
        const insufficientMotion = kin.indexPath < 0.08 && kin.pinkyPath < 0.08;
        const openPalmWave = kin.fourFingersExtRatio > 0.65;
        const neitherPointerExtended = kin.indexExtRatio < 0.22 && kin.pinkyExtRatio < 0.22;
        if (insufficientMotion || openPalmWave || neitherPointerExtended) {
          this.state = 'COOLDOWN';
          this.cooldownCounter = this.COOLDOWN_SAMPLES_REQUIRED - 3;
          return {
            label: openPalmWave
              ? 'REJECTED (OPEN HAND WAVE)'
              : neitherPointerExtended
              ? 'REJECTED (EXTEND INDEX FOR Z / PINKY FOR J)'
              : 'REJECTED (INSUFFICIENT MOTION)',
            confidence: 0,
            probabilities: { J: 0, Z: 0 },
            top3: [],
            inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
            bufferLength: 0,
            bufferCapacity: this.BUFFER_CAPACITY,
          };
        }

        const clearZPosture = kin.indexExtRatio >= 0.45 && kin.pinkyExtRatio <= 0.25 && kin.xRange >= 0.05;
        const clearJPosture = kin.pinkyExtRatio >= 0.45 && kin.indexExtRatio <= 0.25 && kin.yRange >= 0.04;

        prediction = this.predictSequence(this.alignSequenceToTemporalFrame(this.collectionBuffer, 1.0));
        if (clearZPosture && prediction.label !== 'Z') {
          for (const mult of [0.85, 1.15, 1.35]) {
            const alt = this.predictSequence(this.alignSequenceToTemporalFrame(this.collectionBuffer, mult));
            if (alt.label === 'Z' && alt.confidence >= 0.65) {
              prediction = alt;
              break;
            }
          }
        } else if (clearJPosture && prediction.label !== 'J') {
          for (const mult of [0.85, 1.15, 1.35]) {
            const alt = this.predictSequence(this.alignSequenceToTemporalFrame(this.collectionBuffer, mult));
            if (alt.label === 'J' && alt.confidence >= 0.65) {
              prediction = alt;
              break;
            }
          }
        }
      } else {
        prediction = this.predictSequence(this.collectionBuffer);
      }

      this.state = 'COOLDOWN';
      this.cooldownCounter = 0;

      performanceMonitorService.recordInferenceResult({
        modelUsed: 'temporal',
        scalerLatencyMs: prediction.scalerLatencyMs,
        annLatencyMs: prediction.annForwardLatencyMs,
        predictedLabel: prediction.label,
        confidence: prediction.confidence,
        sourceType: 'webcam',
      });

      return {
        ...prediction,
        inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
        scalerLatencyMs: prediction.scalerLatencyMs,
        annForwardLatencyMs: prediction.annForwardLatencyMs,
        bufferLength: this.BUFFER_CAPACITY,
        bufferCapacity: this.BUFFER_CAPACITY,
      };
    }

    // STATE 3: COOLDOWN
    if (this.state === 'COOLDOWN') {
      let isStill = !hasHand;
      if (hasHand && this.collectionBuffer.length > 0) {
        const last = this.collectionBuffer[this.collectionBuffer.length - 1];
        const motion = this.calculateFrameMotion(last, featureVector);
        this.collectionBuffer[this.collectionBuffer.length - 1] = featureVector;
        if (motion < this.MOTION_THRESHOLD * 1.5) {
          isStill = true;
        }
      }

      if (isStill) {
        this.cooldownCounter++;
      } else {
        this.cooldownCounter = Math.max(0, this.cooldownCounter - 1);
      }

      if (this.cooldownCounter >= this.COOLDOWN_SAMPLES_REQUIRED) {
        this.resetCollector();
      }

      return {
        label: 'COOLDOWN',
        confidence: 0,
        probabilities: { J: 0, Z: 0 },
        top3: [],
        inferenceTimeMs: Number((performance.now() - startTime).toFixed(2)),
        bufferLength: 0,
        bufferCapacity: this.BUFFER_CAPACITY,
      };
    }

    return null;
  }

  /**
   * Executes exact temporal_scaler.joblib + signova_temporal_ann.keras forward pass
   * on a 30 x 63 raw landmark sequence.
   */
  public predictSequence(sequence: number[][]): {
    label: string;
    confidence: number;
    probabilities: { [key: string]: number };
    top3: Array<{ label: string; confidence: number }>;
    scalerLatencyMs: number;
    annForwardLatencyMs: number;
  } {
    if (!this.isReady() || !this.scalerMean || !this.scalerScale) {
      throw new Error('Temporal ANN model weights are not loaded.');
    }
    if (!sequence || sequence.length !== 30) {
      throw new Error(`Expected 30 frames for temporal prediction, got ${sequence?.length ?? 0}.`);
    }

    // Flatten 30 x 63 -> 1890 and apply exact StandardScaler
    const tScalerStart = performance.now();
    let current = new Float32Array(1890);
    for (let f = 0; f < 30; f++) {
      const frame = sequence[f];
      if (!frame || frame.length !== 63) {
        throw new Error(`Frame ${f} does not contain 63 features.`);
      }
      for (let c = 0; c < 63; c++) {
        const idx = f * 63 + c;
        const s = this.scalerScale[idx];
        const denom = Math.abs(s) > 1e-12 ? s : 1.0;
        current[idx] = (frame[c] - this.scalerMean[idx]) / denom;
      }
    }
    const scalerLatencyMs = Math.max(0, performance.now() - tScalerStart);

    // Execute exact Keras Sequential layers
    const tAnnStart = performance.now();
    for (let lIdx = 0; lIdx < this.compiledLayers.length; lIdx++) {
      const layer = this.compiledLayers[lIdx];
      if (layer.type === 'Dense') {
        const next = new Float32Array(layer.units);
        const { inputDim, units, kernel, bias, activation } = layer;

        for (let u = 0; u < units; u++) {
          let sum = bias[u];
          for (let j = 0; j < inputDim; j++) {
            sum += current[j] * kernel[j * units + u];
          }
          next[u] = activation === 'relu' ? (sum > 0 ? sum : 0) : sum;
        }

        if (activation === 'softmax') {
          let maxLogit = -Infinity;
          for (let u = 0; u < units; u++) {
            if (next[u] > maxLogit) maxLogit = next[u];
          }
          let expSum = 0;
          for (let u = 0; u < units; u++) {
            const e = Math.exp(next[u] - maxLogit);
            next[u] = e;
            expSum += e;
          }
          if (expSum > 0) {
            for (let u = 0; u < units; u++) {
              next[u] /= expSum;
            }
          }
        }
        current = next;
      } else {
        const next = new Float32Array(layer.units);
        for (let u = 0; u < layer.units; u++) {
          next[u] = (current[u] - layer.movingMean[u]) * layer.invStdGamma[u] + layer.beta[u];
        }
        current = next;
      }
    }

    const probabilities: { [key: string]: number } = {};
    const topList: Array<{ label: string; confidence: number }> = [];

    for (let i = 0; i < this.classes.length; i++) {
      const label = this.classes[i];
      const conf = Number(current[i].toFixed(4));
      probabilities[label] = conf;
      topList.push({ label, confidence: conf });
    }
    topList.sort((a, b) => b.confidence - a.confidence);
    const annForwardLatencyMs = Math.max(0, performance.now() - tAnnStart);

    return {
      label: topList[0].label,
      confidence: topList[0].confidence,
      probabilities,
      top3: topList,
      scalerLatencyMs,
      annForwardLatencyMs,
    };
  }
}

export const temporalAnn = new TemporalAnnClassifier();

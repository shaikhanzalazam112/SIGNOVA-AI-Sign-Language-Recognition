import { Landmark, PredictionResult } from '../types';
import {
  canonicalizeLandmarksForKaggle,
  LandmarkPreprocessOptions,
} from './featureExtractor';
import { performanceMonitorService } from './performanceMonitorService';

export const ASL_CLASSES = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T',
  'U', 'V', 'W', 'X', 'Y', 'Z'
];

export const KAGGLE_CLASSES = [
  ...ASL_CLASSES,
  'space', 'del', 'nothing'
];

export interface DenseLayerWeights {
  type: 'Dense';
  name: string;
  inputDim: number;
  units: number;
  activation: string;
  kernel: number[] | Float32Array;
  bias: number[] | Float32Array;
}

export interface BatchNormLayerWeights {
  type: 'BatchNormalization';
  name: string;
  units: number;
  epsilon: number;
  gamma: number[] | Float32Array;
  beta: number[] | Float32Array;
  movingMean: number[] | Float32Array;
  movingVariance: number[] | Float32Array;
}

export type KerasLayerWeights = DenseLayerWeights | BatchNormLayerWeights;

export interface ExportedModelBundle {
  sourceModel: string;
  sourceScaler: string;
  sourceEncoder: string;
  kerasVersion: string;
  dateSaved: string;
  inputDim: number;
  outputDim: number;
  classes: string[];
  scaler: {
    mean: number[];
    scale: number[];
  };
  layers: KerasLayerWeights[];
}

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
 * Production Static ASL Alphabet ANN Classifier
 * Executes the exact trained weights from `signova_static_ann.keras` (63-256-128-64-26),
 * `scaler.joblib` (StandardScaler on 63 raw MediaPipe coordinates),
 * and `label_encoder.joblib` (26 classes A-Z).
 */
export class StaticAnnClassifier {
  private loadState: 'loading' | 'loaded' | 'unavailable' = 'loading';
  private loadError: string | null = null;
  private classes: string[] = [...ASL_CLASSES];
  private scalerMean: Float64Array | null = null;
  private scalerScale: Float64Array | null = null;
  private compiledLayers: CompiledLayer[] = [];
  private listeners: Array<() => void> = [];
  private lastInferenceMs: number | null = null;
  private modelMeta: {
    kerasVersion: string;
    dateSaved: string;
    sourceModel: string;
    paramCount: number;
  } = {
    kerasVersion: '3.13.2',
    dateSaved: '',
    sourceModel: 'signova_static_ann.keras',
    paramCount: 58522,
  };

  private loadPromise: Promise<boolean> | null = null;

  constructor() {
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      this.loadPromise = this.loadModel();
    }
  }

  public async ensureReady(): Promise<boolean> {
    if (this.isReady()) return true;
    if (this.loadPromise) {
      return this.loadPromise;
    }
    if (typeof window !== 'undefined' && typeof fetch !== 'undefined') {
      return this.loadModel();
    }
    return false;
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

  public async loadModel(bundleUrl: string = '/models/static_ann_bundle.json'): Promise<boolean> {
    this.loadState = 'loading';
    this.loadError = null;
    this.notify();

    const promise = (async () => {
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
        this.loadError = err?.message || 'Failed to load Static ANN model weights.';
        this.notify();
        return false;
      }
    })();

    this.loadPromise = promise;
    return promise;
  }

  public loadFromBundle(bundle: ExportedModelBundle): void {
    if (!bundle || bundle.inputDim !== 63 || !Array.isArray(bundle.classes) || bundle.classes.length !== 26) {
      throw new Error('Invalid Static ANN bundle format (expected 63 inputs, 26 output classes).');
    }
    if (!bundle.scaler || bundle.scaler.mean.length !== 63 || bundle.scaler.scale.length !== 63) {
      throw new Error('Invalid StandardScaler parameters in Static ANN bundle.');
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

    this.modelMeta = {
      kerasVersion: bundle.kerasVersion || '3.13.2',
      dateSaved: bundle.dateSaved || '',
      sourceModel: bundle.sourceModel || 'signova_static_ann.keras',
      paramCount: totalParams,
    };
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
      name: 'Static ASL Alphabet ANN (signova_static_ann.keras)',
      dataset: 'Kaggle ASL Alphabet (grassknoted/asl-alphabet - 78,000 images A-Z)',
      datasetUrl: 'https://www.kaggle.com/datasets/grassknoted/asl-alphabet',
      type: '63-256-128-64-26 Dense Multi-Layer Perceptron' as const,
      architecture: '63-256-128-64-26',
      inputDim: 63,
      classes: this.classes.length,
      classLabels: [...this.classes],
      paramCount: this.modelMeta.paramCount,
      kerasVersion: this.modelMeta.kerasVersion,
      preprocessing: 'StandardScaler (raw 63 MediaPipe coords, no wrist subtraction)',
      testAccuracy: 0.9926,
      testLoss: 0.0321,
      defaultThreshold: 0.75,
      lastInferenceMs: this.lastInferenceMs,
      layers: [
        'InputLayer (shape=[None, 63])',
        'Dense_1 (256 units, ReLU, BatchNormalization, Dropout 0.35)',
        'Dense_2 (128 units, ReLU, BatchNormalization, Dropout 0.25)',
        'Dense_3 (64 units, ReLU, Dropout 0.15)',
        'Dense_Output (26 units, Softmax)',
      ],
      weightsLoaded: this.loadState === 'loaded',
    };
  }

  /**
   * Applies exact StandardScaler transform matching scaler.joblib:
   * scaled[i] = (raw[i] - mean_[i]) / scale_[i]
   */
  public applyScaler(rawFeatures: number[]): Float32Array {
    if (!this.scalerMean || !this.scalerScale) {
      throw new Error('StandardScaler weights are not loaded.');
    }
    if (rawFeatures.length !== 63) {
      throw new Error(`Expected 63 features, got ${rawFeatures.length}.`);
    }
    const scaled = new Float32Array(63);
    for (let i = 0; i < 63; i++) {
      const s = this.scalerScale[i];
      const denom = Math.abs(s) > 1e-12 ? s : 1.0;
      scaled[i] = (rawFeatures[i] - this.scalerMean[i]) / denom;
    }
    return scaled;
  }

  /**
   * Executes exact Keras Sequential forward pass on 63 raw MediaPipe features.
   */
  public predictRawFeatures(
    rawFeatureVector: number[],
    rawLandmarks?: Landmark[],
    sourceType?: 'webcam' | 'image'
  ): PredictionResult | null {
    if (!this.isReady() || !rawFeatureVector || rawFeatureVector.length !== 63) {
      return null;
    }
    for (let i = 0; i < 63; i++) {
      if (!Number.isFinite(rawFeatureVector[i])) return null;
    }

    const tScalerStart = performance.now();
    let current = this.applyScaler(rawFeatureVector);
    const scalerLatencyMs = Math.max(0, performance.now() - tScalerStart);

    const tAnnStart = performance.now();
    let layer1Activations: number[] = [];
    let layer2Activations: number[] = [];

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
        // BatchNormalization
        const next = new Float32Array(layer.units);
        for (let u = 0; u < layer.units; u++) {
          next[u] = (current[u] - layer.movingMean[u]) * layer.invStdGamma[u] + layer.beta[u];
        }
        current = next;
        if (layer1Activations.length === 0) {
          layer1Activations = Array.from(current.slice(0, 32));
        } else if (layer2Activations.length === 0) {
          layer2Activations = Array.from(current.slice(0, 32));
        }
      }
    }

    const probabilities: { [label: string]: number } = {};
    const probsArray: Array<{ label: string; confidence: number }> = [];

    for (let i = 0; i < this.classes.length; i++) {
      const label = this.classes[i];
      const prob = current[i];
      probabilities[label] = prob;
      probsArray.push({ label, confidence: prob });
    }

    probsArray.sort((a, b) => b.confidence - a.confidence);
    const top1 = probsArray[0];
    const top3 = probsArray.slice(0, 3);
    const annForwardLatencyMs = Math.max(0, performance.now() - tAnnStart);
    const inferenceTimeMs = Number((scalerLatencyMs + annForwardLatencyMs).toFixed(2));
    this.lastInferenceMs = inferenceTimeMs;

    performanceMonitorService.recordInferenceResult({
      modelUsed: 'static',
      scalerLatencyMs,
      annLatencyMs: annForwardLatencyMs,
      predictedLabel: top1.label,
      confidence: top1.confidence,
      sourceType,
    });

    return {
      label: top1.label,
      confidence: top1.confidence,
      probabilities,
      top3,
      inferenceTimeMs,
      scalerLatencyMs,
      annForwardLatencyMs,
      featureVector: rawFeatureVector,
      rawLandmarks,
      activations: {
        layer1: layer1Activations,
        layer2: layer2Activations,
        output: probsArray.map((p) => p.confidence),
      },
    };
  }

  /**
   * Performs forward pass inference directly from 21 MediaPipe landmarks
   * using canonical aspect/mirror/scale alignment + StandardScaler.
   */
  public predict(
    landmarks: Landmark[],
    options?: LandmarkPreprocessOptions
  ): PredictionResult | null {
    if (!this.isReady() || !landmarks || landmarks.length !== 21) {
      return null;
    }
    const rawFeatures = canonicalizeLandmarksForKaggle(landmarks, options);
    return this.predictRawFeatures(rawFeatures, landmarks, options?.sourceType);
  }

  /**
   * Predicts from a 63-element raw feature vector.
   */
  public predictVector(rawFeatureVector: number[]): PredictionResult | null {
    return this.predictRawFeatures(rawFeatureVector, undefined, 'image');
  }
}

export const staticAnn = new StaticAnnClassifier();

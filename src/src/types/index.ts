/**
 * SIGNOVA AI - Core Type Definitions
 */

export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export interface HandDetectionResult {
  landmarks: Landmark[]; // 21 landmarks
  handedness: 'Left' | 'Right' | 'Unknown';
  score: number;
  sourceType?: 'webcam' | 'image';
  aspectRatio?: number;
  mirrorX?: boolean;
}

export interface PredictionResult {
  label: string;
  confidence: number;
  probabilities: { [label: string]: number };
  top3: Array<{ label: string; confidence: number }>;
  inferenceTimeMs: number;
  scalerLatencyMs?: number;
  annForwardLatencyMs?: number;
  featureVector: number[]; // 63 normalized coordinates
  rawLandmarks?: Landmark[];
  activations?: {
    layer1: number[];
    layer2: number[];
    output: number[];
  };
}

export interface TemporalPredictionResult {
  label: string;
  confidence: number;
  probabilities: { [label: string]: number };
  top3: Array<{ label: string; confidence: number }>;
  inferenceTimeMs: number;
  scalerLatencyMs?: number;
  annForwardLatencyMs?: number;
  bufferLength: number;
  bufferCapacity: number;
}

export interface HistoryItem {
  id: string;
  timestamp: string;
  label: string;
  confidence: number;
  mode: 'static' | 'temporal' | 'word' | 'practice';
  durationHeldMs?: number;
  note?: string;
}

export interface SentenceItem {
  id: string;
  text: string;
  timestamp: string;
  words: string[];
}

export interface ModelMetadata {
  staticModel: {
    status: 'loaded' | 'unavailable' | 'training';
    name: string;
    type: 'ANN (Dense Multi-Layer Perceptron)';
    inputDim: number;
    classes: number;
    paramCount: number;
    layers: string[];
    weightsLoaded: boolean;
  };
  temporalModel: {
    status: 'loaded' | 'unavailable' | 'training';
    name: string;
    type: 'Temporal Sequence Classifier';
    inputDim: [number, number]; // [30, 63]
    classes: number;
    paramCount: number;
    bufferSize: number;
    weightsLoaded: boolean;
  };
  dataset: {
    status: 'loaded' | 'empty';
    name: string;
    totalSamples: number;
    classCount: number;
    featuresPerSample: number;
  };
}

export interface SystemSettings {
  cameraDeviceId: string;
  cameraResolution: '640x480' | '1280x720' | '1920x1080';
  confidenceThreshold: number; // 0.50 to 0.95
  stabilityFrames: number; // frames required for hold (e.g. 10)
  duplicateCooldownMs: number; // ms before same letter can be captured again
  mirrorCamera: boolean;
  showLandmarkOverlay: boolean;
  visualizerTheme: 'neon-blue' | 'cyber-cyan' | 'emerald' | 'amber';
  maxHistoryItems: number;
}

export interface PerformanceStats {
  webcamFps: number;
  mediapipeLatencyMs: number;
  annLatencyMs: number;
  totalPipelineLatencyMs: number;
  frameCount: number;
  droppedFrames: number;
  history: Array<{
    time: string;
    fps: number;
    latency: number;
  }>;
}

export interface ExplainabilityData {
  fingerStates: {
    thumb: { state: 'Extended' | 'Curled' | 'Folded'; angle: number; contribution: number };
    index: { state: 'Extended' | 'Curled' | 'Folded'; angle: number; contribution: number };
    middle: { state: 'Extended' | 'Curled' | 'Folded'; angle: number; contribution: number };
    ring: { state: 'Extended' | 'Curled' | 'Folded'; angle: number; contribution: number };
    pinky: { state: 'Extended' | 'Curled' | 'Folded'; angle: number; contribution: number };
  };
  topContributingLandmarks: Array<{
    id: number;
    name: string;
    importance: number;
  }>;
  confidenceSensitivity: Array<{
    feature: string;
    delta: number;
    impact: number;
  }>;
}

export type NavSection =
  // MAIN
  | 'home'
  | 'live_recognition'
  | 'word_builder'
  | 'ann_analytics'
  | 'ann_experiment_lab'
  // AI INTELLIGENCE
  | 'ai_explainability'
  | 'performance_monitor'
  | 'dataset_intelligence'
  // TOOLS
  | 'sentence_builder'
  | 'practice_mode'
  | 'sign_history'
  | 'reports_exports'
  // SYSTEM
  | 'settings'
  | 'about_signova'
  // LEARNING & INTELLIGENCE
  | 'ai_assistant'
  | 'flashcards'
  | 'learning_avatar_3d'
  | 'video_learning'
  | 'gesture_motion_trail'
  | 'sign_world_explorer'
  // ARCADE
  | 'signova_arcade';

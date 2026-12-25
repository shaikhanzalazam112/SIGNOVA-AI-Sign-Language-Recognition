import React, { useEffect, useRef, useState } from 'react';
import { WebcamCanvas, WebcamCanvasHandle } from '../components/WebcamCanvas';
import { LandmarkVisualizer3D } from '../components/LandmarkVisualizer3D';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { historyService } from '../services/historyService';
import { settingsService } from '../services/settingsService';
import { handDetector } from '../services/handDetector';
import { analyzeFingers } from '../services/featureExtractor';
import {
  HandDetectionResult,
  HistoryItem,
  PredictionResult,
  TemporalPredictionResult,
} from '../types';
import {
  Sparkles,
  Clock,
  ShieldAlert,
  Camera,
  CameraOff,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  History,
  Trash2,
  Activity,
  Cpu,
  RefreshCw,
} from 'lucide-react';

type InferenceMode = 'auto' | 'static' | 'temporal';

export const LiveRecognitionPage: React.FC = () => {
  const webcamRef = useRef<WebcamCanvasHandle | null>(null);
  const [mode, setMode] = useState<InferenceMode>('auto');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [staticResult, setStaticResult] = useState<PredictionResult | null>(null);
  const [temporalResult, setTemporalResult] = useState<TemporalPredictionResult | null>(null);
  const [verifiedTemporal, setVerifiedTemporal] = useState<{
    label: string;
    confidence: number;
    top3: Array<{ label: string; confidence: number }>;
    inferenceTimeMs: number;
    timestamp: number;
  } | null>(null);
  const [mediapipeLatency, setMediapipeLatency] = useState<number>(0);
  const [hasHand, setHasHand] = useState<boolean>(false);
  const [settings, setSettings] = useState(settingsService.getSettings());

  // Model loading status state
  const [staticStatus, setStaticStatus] = useState(staticAnn.getStatus());
  const [temporalStatus, setTemporalStatus] = useState(temporalAnn.getStatus());
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(historyService.getHistory());

  // Debounce history logging so 30fps live feed doesn't spam identical entries
  const lastLoggedRef = useRef<{ label: string; time: number }>({ label: '', time: 0 });

  useEffect(() => {
    const syncStatic = () => setStaticStatus(staticAnn.getStatus());
    const syncTemporal = () => setTemporalStatus(temporalAnn.getStatus());
    const syncHistory = () => setHistoryItems(historyService.getHistory());
    const unsubStatic = staticAnn.subscribe(syncStatic);
    const unsubTemporal = temporalAnn.subscribe(syncTemporal);
    const unsubHistory = historyService.subscribe(syncHistory);
    const unsubSettings = settingsService.subscribe(setSettings);

    return () => {
      unsubStatic();
      unsubTemporal();
      unsubHistory();
      unsubSettings();
    };
  }, []);

  const maybeRecordHistory = (
    label: string,
    confidence: number,
    entryMode: 'static' | 'temporal',
    inferenceMs: number,
    note: string
  ) => {
    const now = Date.now();
    const isSame = lastLoggedRef.current.label === label;
    if (isSame && now - lastLoggedRef.current.time < 1800) {
      return;
    }
    lastLoggedRef.current = { label, time: now };
    historyService.addHistoryItem({
      label,
      confidence,
      mode: entryMode,
      durationHeldMs: Math.round(inferenceMs),
      note,
    });
  };

  const handleDetection = (result: HandDetectionResult | null, latency: number) => {
    setMediapipeLatency(latency);
    setHasHand(!!result);

    if (!result) {
      if (mode === 'temporal' || mode === 'auto') {
        temporalAnn.pushFrame([]);
      }
      return;
    }

    const preprocessOpts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    // 1. Movement-only Mode (J & Z via Temporal ANN)
    if (mode === 'temporal') {
      const tempPred = temporalAnn.pushFrame(result.landmarks, false, preprocessOpts);
      if (tempPred) {
        setTemporalResult(tempPred);
        if (tempPred.label === 'J' || tempPred.label === 'Z') {
          setVerifiedTemporal({
            label: tempPred.label,
            confidence: tempPred.confidence,
            top3: tempPred.top3,
            inferenceTimeMs: tempPred.inferenceTimeMs,
            timestamp: Date.now(),
          });
          if (tempPred.confidence >= 0.65) {
            maybeRecordHistory(
              tempPred.label,
              tempPred.confidence,
              'temporal',
              tempPred.inferenceTimeMs,
              'Temporal ANN 30-Frame Movement (J/Z)'
            );
          }
        }
      }
      return;
    }

    // 2. Static ANN inference (canonical aspect/mirror/scale alignment + scaler.joblib)
    const pred = staticAnn.predict(result.landmarks, preprocessOpts);
    if (pred) {
      setStaticResult(pred);
    }

    // 3. Auto Dual-Model Mode: handle J and Z separately via Temporal ANN!
    if (mode === 'auto') {
      const tempPred = temporalAnn.pushFrame(result.landmarks, false, preprocessOpts);
      if (tempPred) {
        setTemporalResult(tempPred);
        if ((tempPred.label === 'J' || tempPred.label === 'Z') && tempPred.confidence >= 0.65) {
          setVerifiedTemporal({
            label: tempPred.label,
            confidence: tempPred.confidence,
            top3: tempPred.top3,
            inferenceTimeMs: tempPred.inferenceTimeMs,
            timestamp: Date.now(),
          });
          maybeRecordHistory(
            tempPred.label,
            tempPred.confidence,
            'temporal',
            tempPred.inferenceTimeMs,
            'Dual-Model Verified Movement Letter (J/Z)'
          );
          return;
        }
      }

      // Suppress intermediate static history logging while actively collecting a J/Z motion stroke
      const collectorState = temporalAnn.getCollectorState();
      const fingers = analyzeFingers(result.landmarks);
      const isTracingJZPosture =
        collectorState === 'COLLECTING' &&
        ((fingers.index.isExtended && !fingers.middle.isExtended && !fingers.ring.isExtended) ||
          (fingers.pinky.isExtended && !fingers.index.isExtended && !fingers.middle.isExtended));

      // Only log static non-J/Z predictions directly in Auto mode; J/Z wait for Temporal ANN verification
      if (
        !isTracingJZPosture &&
        pred &&
        pred.label !== 'J' &&
        pred.label !== 'Z' &&
        pred.confidence >= settings.confidenceThreshold
      ) {
        maybeRecordHistory(
          pred.label,
          pred.confidence,
          'static',
          pred.inferenceTimeMs,
          'Static ANN 63D (signova_static_ann.keras)'
        );
      }
    } else if (pred && pred.confidence >= settings.confidenceThreshold) {
      // Static-only mode
      maybeRecordHistory(
        pred.label,
        pred.confidence,
        'static',
        pred.inferenceTimeMs,
        'Static ANN 63D (signova_static_ann.keras)'
      );
    }
  };

  const handleReset = () => {
    webcamRef.current?.resetView();
    temporalAnn.resetCollector();
    setStaticResult(null);
    setTemporalResult(null);
    setVerifiedTemporal(null);
    setMediapipeLatency(0);
    setHasHand(false);
    lastLoggedRef.current = { label: '', time: 0 };
  };

  // Determine displayed sign & model source
  const recentTemporalValid =
    verifiedTemporal && Date.now() - verifiedTemporal.timestamp < 3500 ? verifiedTemporal : null;

  const isStaticSuggestingMovement =
    mode === 'auto' &&
    hasHand &&
    staticResult &&
    (staticResult.label === 'J' || staticResult.label === 'Z');

  let activeLabel: string | undefined;
  let activeConfidence: number | undefined;
  let activeTop3: Array<{ label: string; confidence: number }> | undefined;
  let activeAnnLatency = 0;
  let activeModelBadge = 'Static ANN (signova_static_ann.keras)';

  if (mode === 'temporal') {
    if (recentTemporalValid) {
      activeLabel = recentTemporalValid.label;
      activeConfidence = recentTemporalValid.confidence;
      activeTop3 = recentTemporalValid.top3;
      activeAnnLatency = recentTemporalValid.inferenceTimeMs;
      activeModelBadge = 'Temporal ANN (signova_temporal_ann.keras)';
    } else if (temporalResult) {
      activeLabel = temporalResult.label;
      activeConfidence = temporalResult.confidence;
      activeTop3 = temporalResult.top3;
      activeAnnLatency = temporalResult.inferenceTimeMs;
      activeModelBadge = 'Temporal ANN Collector';
    }
  } else if (mode === 'auto' && recentTemporalValid) {
    activeLabel = recentTemporalValid.label;
    activeConfidence = recentTemporalValid.confidence;
    activeTop3 = recentTemporalValid.top3;
    activeAnnLatency = recentTemporalValid.inferenceTimeMs;
    activeModelBadge = 'Temporal ANN Verified (Movement J/Z)';
  } else if (staticResult) {
    activeLabel = staticResult.label;
    activeConfidence = staticResult.confidence;
    activeTop3 = staticResult.top3;
    activeAnnLatency = staticResult.inferenceTimeMs;
    activeModelBadge =
      staticResult.label === 'J' || staticResult.label === 'Z'
        ? mode === 'auto'
          ? 'Static Candidate (Trace Motion to Verify J/Z)'
          : 'Static ANN (Movement J/Z Needs Temporal Mode)'
        : 'Static ANN (signova_static_ann.keras)';
  }

  const modelsReady = staticStatus.weightsLoaded && temporalStatus.weightsLoaded;
  const anyModelError = staticStatus.loadError || temporalStatus.loadError;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Model Loading / Health Status & Error Handling Bar */}
      {(anyModelError || !modelsReady) && (
        <div
          className={`rounded-2xl p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
            anyModelError
              ? 'bg-rose-950/40 border-rose-800 text-rose-200'
              : 'bg-blue-950/40 border-blue-800 text-blue-200'
          }`}
        >
          <div className="flex items-start space-x-2.5">
            {anyModelError ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <RefreshCw className="w-4 h-4 text-cyan-400 animate-spin shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-bold">
                {anyModelError ? 'Model Loading Error' : 'Loading Trained Keras & Joblib Models...'}
              </div>
              <div className="text-slate-300 mt-0.5">
                {anyModelError
                  ? anyModelError
                  : 'Initializing signova_static_ann.keras (63D) and signova_temporal_ann.keras (1890D)...'}
              </div>
            </div>
          </div>

          {anyModelError && (
            <button
              onClick={() => {
                void staticAnn.loadModel();
                void temporalAnn.loadModel();
              }}
              className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-500 text-white px-3.5 py-2 rounded-xl font-bold shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Loading Models</span>
            </button>
          )}
        </div>
      )}

      {/* Top Controls: Mode Switcher + Start Camera / Stop Camera / Reset */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>ASL Alphabet Live Recognition (A–Z Dual-Model System)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Uses trained <span className="font-mono text-cyan-300">signova_static_ann.keras</span> for static letters and{' '}
              <span className="font-mono text-purple-300">signova_temporal_ann.keras</span> for movement-based J &amp; Z.
            </p>
          </div>

          {/* Dedicated Start Camera / Stop Camera / Reset Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => webcamRef.current?.startStream()}
              disabled={cameraActive}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-45 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-md shadow-blue-500/20 active:scale-95"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>Start Camera</span>
            </button>

            <button
              onClick={() => webcamRef.current?.stopStream()}
              disabled={!cameraActive}
              className="flex items-center space-x-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-md shadow-rose-500/20 active:scale-95"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Stop Camera</span>
            </button>

            <button
              onClick={handleReset}
              className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-200 border border-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition active:scale-95"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Mode Selector & Model Verification Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#0B1020] p-1 rounded-xl border border-slate-800 self-start">
            <button
              onClick={() => {
                setMode('auto');
                temporalAnn.resetCollector();
                setVerifiedTemporal(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'auto'
                  ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Auto (A–Z + Movement J &amp; Z)
            </button>
            <button
              onClick={() => {
                setMode('static');
                temporalAnn.resetCollector();
                setVerifiedTemporal(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'static'
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Static Only (A–Z)
            </button>
            <button
              onClick={() => {
                setMode('temporal');
                temporalAnn.resetCollector();
                setVerifiedTemporal(null);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                mode === 'temporal'
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-500/25'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Movement Only (J &amp; Z)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg border ${
                staticStatus.weightsLoaded
                  ? 'bg-emerald-950/50 border-emerald-800 text-emerald-300'
                  : 'bg-rose-950/50 border-rose-800 text-rose-300'
              }`}
            >
              <Cpu className="w-3 h-3" />
              <span>Static: {staticStatus.weightsLoaded ? 'Ready (26 classes)' : staticStatus.status}</span>
            </span>
            <span
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg border ${
                temporalStatus.weightsLoaded
                  ? 'bg-purple-950/50 border-purple-800 text-purple-300'
                  : 'bg-rose-950/50 border-rose-800 text-rose-300'
              }`}
            >
              <Activity className="w-3 h-3" />
              <span>Temporal J/Z: {temporalStatus.weightsLoaded ? 'Ready (30×63)' : temporalStatus.status}</span>
            </span>
            <span
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg border ${
                handDetector.isReady()
                  ? 'bg-cyan-950/50 border-cyan-800 text-cyan-300'
                  : 'bg-amber-950/50 border-amber-800 text-amber-300'
              }`}
            >
              <CheckCircle2 className="w-3 h-3" />
              <span>MediaPipe Hands: {handDetector.isReady() ? 'Ready' : 'Initializing'}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Webcam Canvas & Live Prediction HUD */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Webcam Viewport */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <WebcamCanvas
            ref={webcamRef}
            onDetection={handleDetection}
            onStatusChange={setCameraActive}
            className="w-full aspect-[4/3] min-h-[380px]"
          />

          {/* Temporal Motion Buffer Bar (shown in Auto & Temporal modes) */}
          {(mode === 'temporal' || mode === 'auto') && (
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-300 font-semibold flex items-center space-x-2">
                  <Clock className="w-3.5 h-3.5 text-purple-400" />
                  <span>Movement Sequence Collector (J &amp; Z Trajectory)</span>
                </span>
                <span className="font-mono text-purple-300 font-bold">
                  {temporalAnn.getCollectorState()} · {temporalResult?.bufferLength || 0} / 30 frames
                </span>
              </div>
              <div className="w-full bg-[#0B1020] rounded-full h-2 overflow-hidden border border-slate-800">
                <div
                  className="bg-gradient-to-r from-purple-600 to-cyan-400 h-full transition-all duration-150"
                  style={{
                    width: `${((temporalResult?.bufferLength || 0) / 30) * 100}%`,
                  }}
                />
              </div>
              {isStaticSuggestingMovement && !recentTemporalValid && (
                <div className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-800/60 px-2.5 py-1.5 rounded-lg">
                  Static ANN detected <strong>'{staticResult?.label}'</strong> posture — trace the{' '}
                  {staticResult?.label === 'J' ? 'pinky J-hook' : 'index Z zig-zag'} movement in the air so Temporal ANN can verify it.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Prediction Results HUD */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Main Character / Sign Card */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <div className="absolute top-3 left-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
              Predicted Alphabet
            </div>

            <div className="absolute top-3 right-3 flex items-center space-x-1.5 text-xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  hasHand ? 'bg-emerald-400 animate-ping' : 'bg-slate-600'
                }`}
              />
              <span className="text-slate-400 font-mono text-[11px]">
                {hasHand ? 'Hand Locked' : 'No Hand'}
              </span>
            </div>

            {/* Predicted Character */}
            <div className="my-5">
              {(hasHand || recentTemporalValid) && activeLabel ? (
                <div className="flex flex-col items-center">
                  <span className="text-7xl font-black text-transparent bg-clip-text bg-gradient-to-br from-white via-cyan-200 to-blue-400 drop-shadow-[0_0_25px_rgba(56,189,248,0.4)]">
                    {activeLabel}
                  </span>
                  <span className="mt-2 text-xs font-mono font-bold text-cyan-400 bg-cyan-950/60 border border-cyan-800/80 px-3 py-1 rounded-full">
                    Confidence: {((activeConfidence || 0) * 100).toFixed(1)}%
                  </span>
                  <span className="mt-2 text-[11px] font-mono text-slate-400">
                    {activeModelBadge}
                  </span>
                </div>
              ) : (
                <div className="py-7 text-center text-slate-500">
                  <ShieldAlert className="w-12 h-12 mx-auto mb-2 opacity-30 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-400">Awaiting Hand Landmark Input</p>
                  <p className="text-xs text-slate-500 mt-1">
                    Click <strong className="text-slate-300">Start Camera</strong> or test a Kaggle ASL image
                  </p>
                </div>
              )}
            </div>

            {/* Confidence Progress Bar */}
            <div className="w-full space-y-1 mt-1">
              <div className="flex justify-between text-xs text-slate-400">
                <span>Threshold: {(settings.confidenceThreshold * 100).toFixed(0)}%</span>
                <span className="font-mono text-white">
                  {(hasHand || recentTemporalValid) && activeConfidence
                    ? `${((activeConfidence || 0) * 100).toFixed(1)}%`
                    : '0%'}
                </span>
              </div>
              <div className="w-full bg-[#0B1020] h-2.5 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full transition-all duration-100 ${
                    (activeConfidence || 0) >= settings.confidenceThreshold
                      ? 'bg-gradient-to-r from-blue-500 to-emerald-400'
                      : 'bg-amber-500'
                  }`}
                  style={{
                    width: `${
                      hasHand || recentTemporalValid
                        ? Math.min(100, (activeConfidence || 0) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            {/* Real Pipeline Latency Indicators */}
            <div className="w-full grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-slate-800 text-xs">
              <div className="bg-[#0B1020] rounded-xl p-2.5 border border-slate-800 text-left">
                <span className="text-[10px] text-slate-400 block">MediaPipe Latency</span>
                <span className="font-mono font-bold text-blue-400">
                  {mediapipeLatency > 0 ? `${mediapipeLatency} ms` : 'Not evaluated'}
                </span>
              </div>
              <div className="bg-[#0B1020] rounded-xl p-2.5 border border-slate-800 text-left">
                <span className="text-[10px] text-slate-400 block">ANN Forward Latency</span>
                <span className="font-mono font-bold text-cyan-400">
                  {activeAnnLatency > 0 ? `${activeAnnLatency} ms` : 'Not evaluated'}
                </span>
              </div>
            </div>
          </div>

          {/* Top-3 Candidates Probability Distribution */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-3">
              Top-3 Probability Candidates
            </h3>

            <div className="space-y-2.5">
              {activeTop3 && activeTop3.length > 0 ? (
                activeTop3.map((cand, idx) => (
                  <div key={cand.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-bold text-slate-200 flex items-center space-x-1.5">
                        <span className="text-slate-500 font-mono text-[10px]">#{idx + 1}</span>
                        <span>{cand.label}</span>
                      </span>
                      <span className="font-mono text-cyan-400">
                        {(cand.confidence * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="w-full bg-[#0B1020] h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className="bg-cyan-500 h-full rounded-full transition-all duration-100"
                        style={{ width: `${cand.confidence * 100}%` }}
                      />
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 py-3 text-center">
                  Probabilities will display when a hand sign is classified.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Embedded Live Prediction History & 3D Landmark Visualizer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-3">
            <div className="flex items-center space-x-2">
              <History className="w-4 h-4 text-cyan-400" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Prediction History ({historyItems.length})
              </h3>
            </div>
            <button
              onClick={() => historyService.clearHistory()}
              disabled={historyItems.length === 0}
              className="flex items-center space-x-1 text-[11px] text-slate-400 hover:text-rose-400 disabled:opacity-40 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          </div>

          <div className="flex-1 max-h-[300px] overflow-y-auto space-y-2 pr-1">
            {historyItems.length > 0 ? (
              historyItems.slice(0, 25).map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0B1020] border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center space-x-3">
                    <span className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/40 text-cyan-300 font-mono font-black text-base flex items-center justify-center">
                      {item.label}
                    </span>
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-emerald-400">
                          {(item.confidence * 100).toFixed(1)}%
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                            item.mode === 'temporal'
                              ? 'bg-purple-950/70 text-purple-300 border border-purple-800'
                              : 'bg-blue-950/70 text-blue-300 border border-blue-800'
                          }`}
                        >
                          {item.mode === 'temporal' ? 'Temporal J/Z' : 'Static ANN'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 mt-0.5">{item.timestamp}</div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-10 text-center text-xs text-slate-500">
                No predictions recorded yet. High-confidence recognitions appear here automatically.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          <LandmarkVisualizer3D
            landmarks={staticResult?.rawLandmarks || null}
            featureVector={staticResult?.featureVector}
          />
        </div>
      </div>
    </div>
  );
};

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Gauge,
  Cpu,
  CheckCircle2,
  Monitor,
  ShieldCheck,
  RotateCcw,
  Hand,
  Video,
  Layers,
  Clock,
  TrendingUp,
  Info,
} from 'lucide-react';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import {
  performanceMonitorService,
  PerformanceSnapshot,
} from '../services/performanceMonitorService';
import { HandDetectionResult } from '../types';

interface HardwareEnvironmentInfo {
  browserSummary: string;
  platformSummary: string;
  logicalCores: string;
  deviceMemory: string;
  webglStatus: string;
  webglRenderer: string;
  viewport: string;
}

function detectBrowserName(ua: string): string | null {
  if (!ua) return null;
  if (/Edg\/([\d.]+)/.test(ua)) return `Edge ${RegExp.$1.split('.')[0]}`;
  if (/OPR\/([\d.]+)/.test(ua)) return `Opera ${RegExp.$1.split('.')[0]}`;
  if (/Chrome\/([\d.]+)/.test(ua)) return `Chrome ${RegExp.$1.split('.')[0]}`;
  if (/Firefox\/([\d.]+)/.test(ua)) return `Firefox ${RegExp.$1.split('.')[0]}`;
  if (/Version\/([\d.]+).*Safari/.test(ua)) return `Safari ${RegExp.$1.split('.')[0]}`;
  if (/Safari/.test(ua)) return 'Safari';
  return null;
}

function probeHardwareEnvironment(): HardwareEnvironmentInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      browserSummary: 'Not available',
      platformSummary: 'Not available',
      logicalCores: 'Not available',
      deviceMemory: 'Not available',
      webglStatus: 'Not available',
      webglRenderer: 'Not available',
      viewport: 'Not available',
    };
  }

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    userAgentData?: {
      platform?: string;
      brands?: Array<{ brand: string; version: string }>;
    };
  };

  // Browser & Platform
  const ua = typeof nav.userAgent === 'string' ? nav.userAgent : '';
  const detectedBrowser = detectBrowserName(ua);
  const brandEntry = nav.userAgentData?.brands?.find(
    (b) => !/Not.?A.?Brand/i.test(b.brand)
  );
  const browserSummary =
    detectedBrowser ||
    (brandEntry ? `${brandEntry.brand} ${brandEntry.version}` : 'Not available');

  const rawPlatform =
    nav.userAgentData?.platform ||
    (typeof nav.platform === 'string' && nav.platform.trim() ? nav.platform.trim() : '');
  const platformSummary = rawPlatform || 'Not available';

  // Logical CPU Cores
  const logicalCores =
    typeof nav.hardwareConcurrency === 'number' &&
    Number.isFinite(nav.hardwareConcurrency) &&
    nav.hardwareConcurrency > 0
      ? `${nav.hardwareConcurrency} Threads`
      : 'Not available';

  // Device Memory (Chromium only; unsupported browsers report Not available)
  const deviceMemory =
    typeof nav.deviceMemory === 'number' &&
    Number.isFinite(nav.deviceMemory) &&
    nav.deviceMemory > 0
      ? `~${nav.deviceMemory} GB (Browser Cap)`
      : 'Not available';

  // Safe WebGL & Renderer Detection
  let webglStatus = 'Not available';
  let webglRenderer = 'Not available';

  try {
    const probeCanvas = document.createElement('canvas');
    let gl: WebGL2RenderingContext | WebGLRenderingContext | null =
      probeCanvas.getContext('webgl2');
    let versionLabel = gl ? 'WebGL 2.0 Available' : '';

    if (!gl) {
      gl = probeCanvas.getContext('webgl');
      if (gl) versionLabel = 'WebGL 1.0 Available';
    }

    if (gl) {
      webglStatus = versionLabel;
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      let rendererRaw: unknown = null;
      if (debugExt) {
        rendererRaw = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
      }
      if (!rendererRaw) {
        rendererRaw = gl.getParameter(gl.RENDERER);
      }
      if (typeof rendererRaw === 'string' && rendererRaw.trim().length > 0) {
        webglRenderer = rendererRaw.trim();
      }
      const loseExt = gl.getExtension('WEBGL_lose_context');
      loseExt?.loseContext();
    }
  } catch {
    webglStatus = 'Not available';
    webglRenderer = 'Not available';
  }

  // Viewport
  const viewport =
    typeof window.innerWidth === 'number' &&
    typeof window.innerHeight === 'number' &&
    window.innerWidth > 0 &&
    window.innerHeight > 0
      ? `${window.innerWidth} x ${window.innerHeight}`
      : 'Not available';

  return {
    browserSummary,
    platformSummary,
    logicalCores,
    deviceMemory,
    webglStatus,
    webglRenderer,
    viewport,
  };
}

function formatMs(val: number | null, digits: number = 2): string {
  if (val === null || !Number.isFinite(val)) return '—';
  return `${val.toFixed(digits)} ms`;
}

export const PerformanceMonitorPage: React.FC = () => {
  const [snapshot, setSnapshot] = useState<PerformanceSnapshot>(() =>
    performanceMonitorService.getSnapshot()
  );
  const [pipelineMode, setPipelineMode] = useState<'auto' | 'static' | 'temporal'>('auto');
  const [liveSign, setLiveSign] = useState<{
    label: string;
    confidence: number;
    model: string;
  } | null>(null);
  const [viewportSize, setViewportSize] = useState<string>(() =>
    typeof window !== 'undefined' ? `${window.innerWidth} x ${window.innerHeight}` : 'Not available'
  );
  const [staticReady, setStaticReady] = useState<boolean>(() => staticAnn.isReady());
  const [temporalReady, setTemporalReady] = useState<boolean>(() => temporalAnn.isReady());

  const hardwareEnv = useMemo(() => probeHardwareEnvironment(), []);

  useEffect(() => {
    const unsubscribe = performanceMonitorService.subscribe((next) => {
      setSnapshot(next);
    });
    const unsubStatic = staticAnn.subscribe(() => {
      setStaticReady(staticAnn.isReady());
    });
    const unsubTemporal = temporalAnn.subscribe(() => {
      setTemporalReady(temporalAnn.isReady());
    });
    return () => {
      unsubscribe();
      unsubStatic();
      unsubTemporal();
    };
  }, []);

  useEffect(() => {
    if (!temporalReady && pipelineMode === 'temporal') {
      setPipelineMode('static');
    }
  }, [temporalReady, pipelineMode]);

  useEffect(() => {
    const handleResize = () => {
      setViewportSize(`${window.innerWidth} x ${window.innerHeight}`);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleDetection = useCallback(
    (result: HandDetectionResult | null) => {
      if (!result || !result.landmarks || result.landmarks.length !== 21) {
        if (pipelineMode !== 'static' && temporalAnn.isReady()) {
          temporalAnn.pushFrame([], false);
        }
        return;
      }

      const opts = {
        aspectRatio: result.aspectRatio,
        mirrorX: result.mirrorX,
        sourceType: result.sourceType,
      };

      if (pipelineMode === 'static' || pipelineMode === 'auto') {
        if (staticAnn.isReady()) {
          const pred = staticAnn.predict(result.landmarks, opts);
          if (pred) {
            setLiveSign({
              label: pred.label,
              confidence: pred.confidence,
              model: 'Static ANN (63-256-128-64-26)',
            });
          }
        }
      }

      if (pipelineMode === 'temporal' || pipelineMode === 'auto') {
        if (temporalAnn.isReady()) {
          const tempPred = temporalAnn.pushFrame(result.landmarks, false, opts);
          if (tempPred && (tempPred.label === 'J' || tempPred.label === 'Z')) {
            setLiveSign({
              label: tempPred.label,
              confidence: tempPred.confidence,
              model: 'Temporal ANN (1890-128-64-32-2)',
            });
          }
        }
      }
    },
    [pipelineMode]
  );

  const { lifecycle, hasHand } = snapshot;

  // Derived Status Banner Styling & Copy
  const statusConfig = (() => {
    if (lifecycle === 'waiting') {
      return {
        label: 'Waiting for camera',
        detail: 'Start the live camera below (or in Live Recognition) to measure real timings.',
        badgeClass: 'bg-slate-900 border-slate-700 text-slate-300',
        dotClass: 'bg-slate-400',
      };
    }
    if (lifecycle === 'stopped') {
      return {
        label: 'Camera stopped',
        detail: 'Last measured pipeline statistics are preserved below.',
        badgeClass: 'bg-rose-950/50 border-rose-800/70 text-rose-300',
        dotClass: 'bg-rose-400',
      };
    }
    if (!hasHand) {
      return {
        label: 'No hand detected',
        detail: 'Camera and MediaPipe active; waiting for a hand to trigger StandardScaler + ANN.',
        badgeClass: 'bg-amber-950/50 border-amber-700/70 text-amber-300',
        dotClass: 'bg-amber-400 animate-pulse',
      };
    }
    return {
      label: 'Live Pipeline Measuring',
      detail: 'Camera, MediaPipe HandLandmarker, StandardScaler & ANN executing live.',
      badgeClass: 'bg-emerald-950/50 border-emerald-700/70 text-emerald-300',
      dotClass: 'bg-emerald-400 animate-ping',
    };
  })();

  // Metric card display helpers honoring exact state strings
  const modelsAvailable = staticReady || temporalReady;

  const fpsDisplay = (() => {
    if (lifecycle === 'waiting' || snapshot.fps === null) return 'Waiting for camera';
    return `${snapshot.fps}`;
  })();

  const mediapipeDisplay = (() => {
    if (lifecycle === 'waiting' || snapshot.mediapipeLatencyMs === null) {
      return 'Waiting for camera';
    }
    return `${snapshot.mediapipeLatencyMs.toFixed(2)} ms`;
  })();

  const scalerDisplay = (() => {
    if (!modelsAvailable) return 'Not available';
    if (lifecycle === 'waiting') return 'Waiting for camera';
    if (lifecycle === 'running' && !hasHand) return 'No hand detected';
    if (snapshot.scalerLatencyMs === null) {
      return lifecycle === 'stopped' ? 'Not available' : 'No hand detected';
    }
    return `${snapshot.scalerLatencyMs.toFixed(2)} ms`;
  })();

  const annDisplay = (() => {
    if (!modelsAvailable) return 'Not available';
    if (lifecycle === 'waiting') return 'Waiting for camera';
    if (lifecycle === 'running' && !hasHand) return 'No hand detected';
    if (snapshot.annLatencyMs === null) {
      return lifecycle === 'stopped' ? 'Not available' : 'No hand detected';
    }
    return `${snapshot.annLatencyMs.toFixed(2)} ms`;
  })();

  const endToEndDisplay = (() => {
    if (!modelsAvailable) return 'Not available';
    if (lifecycle === 'waiting') return 'Waiting for camera';
    if (lifecycle === 'running' && !hasHand) return 'No hand detected';
    if (snapshot.endToEndLatencyMs === null) {
      return lifecycle === 'stopped' ? 'Not available' : 'No hand detected';
    }
    return `${snapshot.endToEndLatencyMs.toFixed(2)} ms`;
  })();

  // Dynamic proportional pipeline breakdown from real measured values (zero hardcoded widths)
  const mpVal = snapshot.mediapipeLatencyMs ?? 0;
  const scVal = snapshot.scalerLatencyMs ?? 0;
  const annVal = snapshot.annLatencyMs ?? 0;
  const stageSum = mpVal + scVal + annVal;

  const mpShare = stageSum > 0 && snapshot.mediapipeLatencyMs !== null ? (mpVal / stageSum) * 100 : 0;
  const scShare = stageSum > 0 && snapshot.scalerLatencyMs !== null ? (scVal / stageSum) * 100 : 0;
  const annShare = stageSum > 0 && snapshot.annLatencyMs !== null ? (annVal / stageSum) * 100 : 0;

  // Performance History SVG Calculations
  const history = snapshot.history;
  const maxLatencyY = useMemo(() => {
    if (history.length === 0) return 50;
    let peak = 1;
    for (const pt of history) {
      if (pt.mediapipeMs > peak) peak = pt.mediapipeMs;
      if (pt.endToEndMs !== null && pt.endToEndMs > peak) peak = pt.endToEndMs;
    }
    return Math.max(5, Math.ceil(peak * 1.15));
  }, [history]);

  const maxFpsY = useMemo(() => {
    if (history.length === 0) return 60;
    let peak = 10;
    for (const pt of history) {
      if (pt.fps > peak) peak = pt.fps;
    }
    return Math.max(30, Math.ceil(peak / 10) * 10);
  }, [history]);

  const svgWidth = 680;
  const svgHeight = 190;
  const padL = 42;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const plotW = svgWidth - padL - padR;
  const plotH = svgHeight - padT - padB;

  const buildPolyline = (
    extractor: (pt: PerformanceSnapshot['history'][number]) => number | null,
    yMax: number
  ): string => {
    if (history.length === 0) return '';
    const coords: string[] = [];
    const denom = Math.max(1, history.length - 1);
    history.forEach((pt, idx) => {
      const val = extractor(pt);
      if (val === null || !Number.isFinite(val)) return;
      const x = history.length === 1 ? padL + plotW / 2 : padL + (idx / denom) * plotW;
      const clamped = Math.max(0, Math.min(yMax, val));
      const y = padT + plotH - (clamped / yMax) * plotH;
      coords.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    });
    return coords.join(' ');
  };

  const mpPolyline = buildPolyline((p) => p.mediapipeMs, maxLatencyY);
  const e2ePolyline = buildPolyline((p) => p.endToEndMs, maxLatencyY);
  const annTotalPolyline = buildPolyline(
    (p) => (p.scalerMs !== null && p.annMs !== null ? p.scalerMs + p.annMs : null),
    maxLatencyY
  );
  const fpsPolyline = buildPolyline((p) => p.fps, maxFpsY);

  // Verified MediaPipe Delegate Status Copy
  const verifiedDelegateDisplay = (() => {
    switch (snapshot.mediapipeDelegate) {
      case 'GPU':
        return {
          title: 'GPU Delegate Active',
          sub: `${snapshot.mediapipeEngineName} (WebGL GPU verified)`,
          color: 'text-emerald-400',
        };
      case 'CPU':
        return {
          title: 'CPU (WASM) Delegate Active',
          sub: `${snapshot.mediapipeEngineName} (GPU unavailable/fallback to CPU)`,
          color: 'text-amber-400',
        };
      case 'Legacy':
        return {
          title: 'Legacy Hands JS/WASM',
          sub: snapshot.mediapipeEngineName,
          color: 'text-cyan-400',
        };
      default:
        return {
          title: 'Not initialized',
          sub: 'Delegate will be verified when camera starts',
          color: 'text-slate-400',
        };
    }
  })();

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <Activity className="w-4 h-4 text-cyan-400" />
            <span>Hardware & Pipeline Latency Monitor</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Live <code className="text-cyan-300">performance.now()</code> telemetry across Webcam FPS, MediaPipe landmarks, StandardScaler normalization, and ANN forward pass.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl border text-xs font-semibold ${statusConfig.badgeClass}`}
          >
            <span className={`w-2 h-2 rounded-full ${statusConfig.dotClass}`} />
            <span>{statusConfig.label}</span>
          </div>

          <button
            onClick={() => {
              performanceMonitorService.resetMetrics();
              setLiveSign(null);
            }}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-medium transition"
            title="Clear collected latency counters and history"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Stats</span>
          </button>
        </div>
      </div>

      {/* Status Notice Strip */}
      <div className="bg-[#151E33]/80 border border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <div className="flex items-center space-x-2">
          <Info className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{statusConfig.detail}</span>
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          Frames: <span className="text-white font-semibold">{snapshot.totalFramesProcessed}</span>
          {' · '}
          Hand Frames: <span className="text-cyan-300 font-semibold">{snapshot.handDetectedFrames}</span>
          {' · '}
          ANN Passes: <span className="text-purple-300 font-semibold">{snapshot.inferenceCount}</span>
        </div>
      </div>

      {/* Main 5 Real-Time Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Webcam Stream FPS</span>
            <Gauge className="w-4 h-4 text-emerald-400" />
          </div>
          <div
            className={`font-extrabold mt-2 font-mono ${
              snapshot.fps !== null && lifecycle !== 'waiting'
                ? 'text-3xl text-emerald-400'
                : 'text-base text-slate-300 py-1.5'
            }`}
          >
            {fpsDisplay}
            {snapshot.fps !== null && lifecycle !== 'waiting' && (
              <span className="text-sm font-normal text-slate-400 ml-1">FPS</span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {lifecycle === 'running'
              ? 'Delivered video frames/sec'
              : lifecycle === 'stopped'
              ? 'Camera stopped (last rate saved)'
              : 'Waiting for camera'}
          </p>
        </div>

        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>MediaPipe Latency</span>
            <Hand className="w-4 h-4 text-cyan-400" />
          </div>
          <div
            className={`font-extrabold mt-2 font-mono ${
              snapshot.mediapipeLatencyMs !== null && lifecycle !== 'waiting'
                ? 'text-2xl text-cyan-400'
                : 'text-base text-slate-300 py-1.5'
            }`}
          >
            {mediapipeDisplay}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            21-landmark detector ({snapshot.mediapipeDelegate})
          </p>
        </div>

        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>StandardScaler</span>
            <Layers className="w-4 h-4 text-indigo-400" />
          </div>
          <div
            className={`font-extrabold mt-2 font-mono ${
              lifecycle === 'running' && !hasHand
                ? 'text-base text-amber-300 py-1.5'
                : snapshot.scalerLatencyMs !== null && lifecycle !== 'waiting'
                ? 'text-2xl text-indigo-400'
                : 'text-base text-slate-300 py-1.5'
            }`}
          >
            {scalerDisplay}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {snapshot.activeModel === 'temporal'
              ? '1890D temporal standardization'
              : '63D feature standardization'}
          </p>
        </div>

        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>ANN Forward Pass</span>
            <Cpu className="w-4 h-4 text-blue-400" />
          </div>
          <div
            className={`font-extrabold mt-2 font-mono ${
              lifecycle === 'running' && !hasHand
                ? 'text-base text-amber-300 py-1.5'
                : snapshot.annLatencyMs !== null && lifecycle !== 'waiting'
                ? 'text-2xl text-blue-400'
                : 'text-base text-slate-300 py-1.5'
            }`}
          >
            {annDisplay}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            {snapshot.activeModel === 'temporal'
              ? 'Temporal ANN (1890-128-64-32-2)'
              : 'Static ANN (63-256-128-64-26)'}
          </p>
        </div>

        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>End-to-End Frame</span>
            <CheckCircle2 className="w-4 h-4 text-purple-400" />
          </div>
          <div
            className={`font-extrabold mt-2 font-mono ${
              lifecycle === 'running' && !hasHand
                ? 'text-base text-amber-300 py-1.5'
                : snapshot.endToEndLatencyMs !== null && lifecycle !== 'waiting'
                ? 'text-2xl text-purple-400'
                : 'text-base text-slate-300 py-1.5'
            }`}
          >
            {endToEndDisplay}
          </div>
          <p className="text-[11px] text-slate-500 mt-1">
            Video frame handoff → classification
          </p>
        </div>
      </div>

      {/* Live Camera & Pipeline Verification Feed + Latency Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live Camera Testbed inside Monitor */}
        <div className="lg:col-span-5 bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Video className="w-4 h-4 text-cyan-400" />
              <span>Live Telemetry Camera Feed</span>
            </h3>

            <div className="flex items-center bg-[#0B1020] p-0.5 rounded-lg border border-slate-800 text-[11px]">
              {(['auto', 'static', 'temporal'] as const).map((m) => {
                const isDisabled = m === 'temporal' && !temporalReady;
                return (
                  <button
                    key={m}
                    disabled={isDisabled}
                    onClick={() => setPipelineMode(m)}
                    title={isDisabled ? 'Temporal ANN not loaded' : undefined}
                    className={`px-2 py-1 rounded-md font-medium capitalize transition ${
                      isDisabled
                        ? 'text-slate-600 cursor-not-allowed'
                        : pipelineMode === m
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <WebcamCanvas
            onDetection={handleDetection}
            className="w-full min-h-[260px] aspect-video"
          />

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <span className="text-slate-400">Pipeline Classification:</span>
            {lifecycle === 'waiting' ? (
              <span className="font-mono text-slate-400">Waiting for camera</span>
            ) : lifecycle === 'running' && !hasHand ? (
              <span className="font-mono text-amber-300">No hand detected</span>
            ) : snapshot.lastPredictedLabel ? (
              <span className="font-mono text-emerald-400 font-bold">
                {snapshot.lastPredictedLabel}{' '}
                <span className="text-slate-400 font-normal">
                  ({((snapshot.lastPredictedConfidence ?? 0) * 100).toFixed(1)}%)
                </span>
              </span>
            ) : liveSign ? (
              <span className="font-mono text-cyan-400 font-bold">
                {liveSign.label} ({(liveSign.confidence * 100).toFixed(1)}%)
              </span>
            ) : (
              <span className="font-mono text-slate-400">Not available</span>
            )}
          </div>
        </div>

        {/* Proportional Breakdown + Aggregates */}
        <div className="lg:col-span-7 space-y-6">
          {/* Measured Proportional Pipeline Breakdown */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Proportional Pipeline Execution Breakdown
              </h3>
              <span className="text-[11px] text-slate-400 font-mono">
                {stageSum > 0
                  ? `3-Stage Sum: ${stageSum.toFixed(2)} ms`
                  : lifecycle === 'stopped'
                  ? 'Camera stopped'
                  : 'Waiting for measurement'}
              </span>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">
                    1. MediaPipe Hand Landmark Extraction
                  </span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {snapshot.mediapipeLatencyMs !== null
                      ? `${snapshot.mediapipeLatencyMs.toFixed(2)} ms (${mpShare.toFixed(1)}%)`
                      : 'Waiting for camera'}
                  </span>
                </div>
                <div className="w-full bg-[#0B1020] h-2.5 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="bg-cyan-500 h-full rounded-full transition-all duration-150"
                    style={{ width: `${mpShare.toFixed(1)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">
                    2. StandardScaler Feature Normalization
                  </span>
                  <span className="font-mono text-indigo-400 font-bold">
                    {snapshot.scalerLatencyMs !== null
                      ? `${snapshot.scalerLatencyMs.toFixed(2)} ms (${scShare.toFixed(1)}%)`
                      : lifecycle === 'running' && !hasHand
                      ? 'No hand detected'
                      : 'Waiting for camera'}
                  </span>
                </div>
                <div className="w-full bg-[#0B1020] h-2.5 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="bg-indigo-500 h-full rounded-full transition-all duration-150"
                    style={{ width: `${scShare.toFixed(1)}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">
                    3. ANN Dense Forward Pass & Softmax
                  </span>
                  <span className="font-mono text-purple-400 font-bold">
                    {snapshot.annLatencyMs !== null
                      ? `${snapshot.annLatencyMs.toFixed(2)} ms (${annShare.toFixed(1)}%)`
                      : lifecycle === 'running' && !hasHand
                      ? 'No hand detected'
                      : 'Waiting for camera'}
                  </span>
                </div>
                <div className="w-full bg-[#0B1020] h-2.5 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className="bg-purple-500 h-full rounded-full transition-all duration-150"
                    style={{ width: `${annShare.toFixed(1)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Average / Minimum / Maximum Statistics Table */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Clock className="w-4 h-4 text-purple-400" />
              <span>Measured Latency Statistics (Avg / Min / Max)</span>
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3 font-semibold">Pipeline Stage</th>
                    <th className="py-2 px-3 font-semibold text-right">Latest</th>
                    <th className="py-2 px-3 font-semibold text-right">Average</th>
                    <th className="py-2 px-3 font-semibold text-right">Min</th>
                    <th className="py-2 px-3 font-semibold text-right">Max</th>
                    <th className="py-2 pl-3 font-semibold text-right">Samples</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-cyan-300 font-medium">
                      MediaPipe Landmark Extraction
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatMs(snapshot.mediapipeLatencyMs)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white">
                      {formatMs(snapshot.aggregates.mediapipe.avg)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">
                      {formatMs(snapshot.aggregates.mediapipe.min)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-400">
                      {formatMs(snapshot.aggregates.mediapipe.max)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-400">
                      {snapshot.aggregates.mediapipe.count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-indigo-300 font-medium">
                      StandardScaler Normalization
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatMs(snapshot.scalerLatencyMs, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white">
                      {formatMs(snapshot.aggregates.scaler.avg, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">
                      {formatMs(snapshot.aggregates.scaler.min, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-400">
                      {formatMs(snapshot.aggregates.scaler.max, 3)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-400">
                      {snapshot.aggregates.scaler.count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-blue-300 font-medium">
                      ANN Forward Pass
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatMs(snapshot.annLatencyMs, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white">
                      {formatMs(snapshot.aggregates.ann.avg, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">
                      {formatMs(snapshot.aggregates.ann.min, 3)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-400">
                      {formatMs(snapshot.aggregates.ann.max, 3)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-400">
                      {snapshot.aggregates.ann.count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-sans text-purple-300 font-medium">
                      End-to-End Frame-to-Sign
                    </td>
                    <td className="py-2.5 px-3 text-right text-slate-200">
                      {formatMs(snapshot.endToEndLatencyMs)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-white">
                      {formatMs(snapshot.aggregates.endToEnd.avg)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-emerald-400">
                      {formatMs(snapshot.aggregates.endToEnd.min)}
                    </td>
                    <td className="py-2.5 px-3 text-right text-rose-400">
                      {formatMs(snapshot.aggregates.endToEnd.max)}
                    </td>
                    <td className="py-2.5 pl-3 text-right text-slate-400">
                      {snapshot.aggregates.endToEnd.count}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Performance History Graph */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              <span>Real-Time Performance History Graph</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Rolling time-series log of actual measured latency (ms) and delivered Webcam FPS (last {history.length}/60 samples).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <span className="flex items-center space-x-1.5 text-purple-300">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-400" />
              <span>End-to-End (ms)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-cyan-300">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
              <span>MediaPipe (ms)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-blue-300">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-400" />
              <span>Scaler+ANN (ms)</span>
            </span>
            <span className="flex items-center space-x-1.5 text-emerald-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
              <span>Webcam FPS</span>
            </span>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="bg-[#0B1020] border border-slate-800 rounded-xl py-12 text-center text-xs text-slate-400">
            {lifecycle === 'waiting'
              ? 'Waiting for camera — start the webcam to stream live performance history.'
              : lifecycle === 'stopped'
              ? 'Camera stopped — no samples captured during the previous session.'
              : 'Collecting initial frame samples...'}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Latency Time-Series Chart */}
            <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-1">
                <span>Pipeline Latency (ms)</span>
                <span className="font-mono text-slate-300">Peak: {maxLatencyY} ms</span>
              </div>
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-44 overflow-visible"
              >
                {[0, 0.5, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const val = Math.round(maxLatencyY * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgWidth - padR}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="monospace"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {mpPolyline && (
                  <polyline
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    points={mpPolyline}
                  />
                )}
                {e2ePolyline && (
                  <polyline
                    fill="none"
                    stroke="#A855F7"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    points={e2ePolyline}
                  />
                )}
                {annTotalPolyline && (
                  <polyline
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2"
                    strokeLinejoin="round"
                    points={annTotalPolyline}
                  />
                )}

                <text
                  x={padL}
                  y={svgHeight - 5}
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {history[0]?.time}
                </text>
                <text
                  x={svgWidth - padR}
                  y={svgHeight - 5}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {history[history.length - 1]?.time}
                </text>
              </svg>
            </div>

            {/* FPS Time-Series Chart */}
            <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3">
              <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1 px-1">
                <span>Delivered Webcam FPS</span>
                <span className="font-mono text-emerald-400">
                  Latest: {history[history.length - 1]?.fps ?? 0} FPS
                </span>
              </div>
              <svg
                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                className="w-full h-44 overflow-visible"
              >
                {[0, 0.5, 1].map((frac) => {
                  const y = padT + plotH * (1 - frac);
                  const val = Math.round(maxFpsY * frac);
                  return (
                    <g key={frac}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgWidth - padR}
                        y2={y}
                        stroke="#1E293B"
                        strokeDasharray="3 3"
                      />
                      <text
                        x={padL - 6}
                        y={y + 3}
                        textAnchor="end"
                        fill="#64748B"
                        fontSize="10"
                        fontFamily="monospace"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {fpsPolyline && (
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                    points={fpsPolyline}
                  />
                )}

                <text
                  x={padL}
                  y={svgHeight - 5}
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {history[0]?.time}
                </text>
                <text
                  x={svgWidth - padR}
                  y={svgHeight - 5}
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="monospace"
                >
                  {history[history.length - 1]?.time}
                </text>
              </svg>
            </div>
          </div>
        )}
      </div>

      {/* Hardware & Verified Execution Environment Panel */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white flex items-center space-x-2">
            <Monitor className="w-4 h-4 text-emerald-400" />
            <span>Hardware & Verified Execution Environment</span>
          </h3>
          <span className="inline-flex items-center space-x-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Browser-detected properties & verified model backends only</span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Browser & Platform</span>
            <div className="text-sm font-bold text-white mt-1 truncate">
              {hardwareEnv.browserSummary}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono truncate">
              Platform: {hardwareEnv.platformSummary}
            </p>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Logical CPU Cores</span>
            <div className="text-sm font-bold text-cyan-400 mt-1 font-mono">
              {hardwareEnv.logicalCores}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Reported via <code className="text-slate-400">navigator.hardwareConcurrency</code>
            </p>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Device Memory</span>
            <div className="text-sm font-bold text-indigo-400 mt-1 font-mono">
              {hardwareEnv.deviceMemory}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Reported via <code className="text-slate-400">navigator.deviceMemory</code> (if supported)
            </p>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">WebGL Availability & Renderer</span>
            <div className="text-sm font-bold text-emerald-400 mt-1">
              {hardwareEnv.webglStatus}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 font-mono break-words">
              Renderer: {hardwareEnv.webglRenderer}
            </p>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Verified MediaPipe Delegate</span>
            <div className={`text-sm font-bold mt-1 ${verifiedDelegateDisplay.color}`}>
              {verifiedDelegateDisplay.title}
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {verifiedDelegateDisplay.sub}
            </p>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">ANN Execution Backend & Viewport</span>
            <div className="text-sm font-bold text-purple-400 mt-1">
              {modelsAvailable
                ? 'CPU (Float32Array Dense Inference)'
                : 'Not available'}
            </div>
            <p className="text-[11px] text-slate-500 mt-1 font-mono">
              Static ANN: {staticReady ? 'Loaded (CPU)' : 'Not available'} · Temporal ANN:{' '}
              {temporalReady ? 'Loaded (CPU)' : 'Not available'} · Viewport: {viewportSize}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

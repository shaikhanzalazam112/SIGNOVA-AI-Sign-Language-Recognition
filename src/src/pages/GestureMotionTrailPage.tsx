import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Route,
  Trash2,
  Download,
  Camera,
  Pencil,
  Play,
  Square,
  Pause,
  Activity,
  Compass,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { HandDetectionResult } from '../types';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import {
  GHOST_GUIDE_PATHS,
  GhostGuideType,
  LANDMARK_NAMES,
  LANDMARK_TRACK_OPTIONS,
  TrailColorMode,
  TrailPoint,
  TrackedLandmarkKey,
  computeTrailKinematics,
  extractTrackedPoints,
  sampleGuidePoint,
  speedToTrailColor,
} from '../services/gestureTrailService';

type StudioMode = 'camera' | 'sketch';

const TRAIL_LIMIT_OPTIONS = [
  { label: '45 pts', value: 45 },
  { label: '90 pts', value: 90 },
  { label: '180 pts', value: 180 },
  { label: '400 pts', value: 400 },
] as const;

export const GestureMotionTrailPage: React.FC = () => {
  const [studioMode, setStudioMode] = useState<StudioMode>('camera');
  const [trackedKey, setTrackedKey] = useState<TrackedLandmarkKey>('index_tip');
  const [colorMode, setColorMode] = useState<TrailColorMode>('velocity');
  const [ghostGuide, setGhostGuide] = useState<GhostGuideType>('Z');
  const [maxTrailPoints, setMaxTrailPoints] = useState<number>(120);
  const [isFrozen, setIsFrozen] = useState<boolean>(false);

  // Camera & ANN state (only populated by actual MediaPipe / ANN execution)
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [handDetected, setHandDetected] = useState<boolean>(false);
  const [temporalCollectorLabel, setTemporalCollectorLabel] = useState<string>('Waiting for camera');
  const [temporalResult, setTemporalResult] = useState<{ label: string; confidence: number } | null>(null);
  const [staticSnapshot, setStaticSnapshot] = useState<{ label: string; confidence: number } | null>(null);

  // Guided demo playback in sketch mode
  const [demoPlaying, setDemoPlaying] = useState<'J' | 'Z' | null>(null);

  // Trail storage and tick state for real-time kinematics updates
  const trailsByLandmarkRef = useRef<Map<number, TrailPoint[]>>(new Map());
  const lastPointByLandmarkRef = useRef<Map<number, TrailPoint>>(new Map());
  const isPointerDrawingRef = useRef<boolean>(false);
  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [renderTick, setRenderTick] = useState<number>(0);

  const trackedOption = useMemo(
    () =>
      LANDMARK_TRACK_OPTIONS.find((opt) => opt.key === trackedKey) ||
      LANDMARK_TRACK_OPTIONS[0],
    [trackedKey]
  );

  // When switching between index/pinky guides quickly, auto-suggest matching landmark if helpful
  const handleSelectGhostGuide = (next: GhostGuideType) => {
    setGhostGuide(next);
    if (next === 'J' && trackedKey === 'index_tip') {
      setTrackedKey('pinky_tip');
    } else if (next === 'Z' && trackedKey === 'pinky_tip') {
      setTrackedKey('index_tip');
    }
  };

  const handleClearTrail = useCallback(() => {
    trailsByLandmarkRef.current.clear();
    lastPointByLandmarkRef.current.clear();
    setDemoPlaying(null);
    setTemporalResult(null);
    setStaticSnapshot(null);
    if (cameraActive) {
      temporalAnn.resetCollector();
      setTemporalCollectorLabel('WAITING FOR MOTION');
    }
    setRenderTick((t) => t + 1);
  }, [cameraActive]);

  // Handle live MediaPipe hand detection frames
  const handleDetection = useCallback(
    (result: HandDetectionResult | null) => {
      if (studioMode !== 'camera' || isFrozen) return;

      if (!result || result.landmarks.length !== 21) {
        setHandDetected(false);
        if (cameraActive) {
          const temp = temporalAnn.pushFrame([], false);
          if (temp) {
            setTemporalCollectorLabel(temp.label);
          }
        }
        return;
      }

      setHandDetected(true);
      const now = performance.now();
      const mirrorX = Boolean(result.mirrorX);

      // Extract tracked landmark coordinates
      const newPoints = extractTrackedPoints(
        result.landmarks,
        trackedOption.landmarkIds,
        mirrorX,
        lastPointByLandmarkRef.current,
        now
      );

      for (const pt of newPoints) {
        const list = trailsByLandmarkRef.current.get(pt.landmarkId) || [];
        list.push(pt);
        if (list.length > maxTrailPoints) {
          list.splice(0, list.length - maxTrailPoints);
        }
        trailsByLandmarkRef.current.set(pt.landmarkId, list);
        lastPointByLandmarkRef.current.set(pt.landmarkId, pt);
      }

      // Run real Temporal ANN dynamic sequence state machine
      if (temporalAnn.isReady()) {
        const tempPred = temporalAnn.pushFrame(result.landmarks, false, {
          aspectRatio: result.aspectRatio,
          mirrorX: result.mirrorX,
        });
        if (tempPred) {
          setTemporalCollectorLabel(tempPred.label);
          if (
            (tempPred.label === 'J' || tempPred.label === 'Z') &&
            tempPred.confidence > 0
          ) {
            setTemporalResult({
              label: tempPred.label,
              confidence: tempPred.confidence,
            });
          }
        }
      }

      // Run real Static ANN when hand speed is relatively calm
      const primaryId = trackedOption.landmarkIds[0];
      const latestPt = lastPointByLandmarkRef.current.get(primaryId);
      if (staticAnn.isReady() && (!latestPt || latestPt.speed < 0.45)) {
        const sPred = staticAnn.predict(result.landmarks, {
          sourceType: result.sourceType || 'webcam',
          aspectRatio: result.aspectRatio,
          mirrorX: result.mirrorX,
        });
        if (sPred) {
          setStaticSnapshot({ label: sPred.label, confidence: sPred.confidence });
        }
      }

      setRenderTick((t) => (t + 1) % 100000);
    },
    [cameraActive, isFrozen, maxTrailPoints, studioMode, trackedOption.landmarkIds]
  );

  // Interactive sketch mode: animate canonical ASL J or Z reference trail
  useEffect(() => {
    if (studioMode !== 'sketch' || !demoPlaying) return;

    const targetLandmarkId = demoPlaying === 'J' ? 20 : 8;
    setTrackedKey(demoPlaying === 'J' ? 'pinky_tip' : 'index_tip');
    setGhostGuide(demoPlaying);
    trailsByLandmarkRef.current.clear();
    lastPointByLandmarkRef.current.clear();

    let rafId = 0;
    const durationMs = 1700;
    const startMs = performance.now();

    const step = (now: number) => {
      const elapsed = now - startMs;
      const progress = Math.min(1, elapsed / durationMs);
      const pos = sampleGuidePoint(demoPlaying, progress);

      const prev = lastPointByLandmarkRef.current.get(targetLandmarkId);
      let speed = 0;
      if (prev) {
        const dt = Math.max(0.01, (now - prev.t) / 1000);
        speed = Math.hypot(pos.x - prev.x, pos.y - prev.y) / dt;
      }

      const pt: TrailPoint = {
        x: pos.x,
        y: pos.y,
        t: now,
        speed,
        landmarkId: targetLandmarkId,
      };
      const arr = trailsByLandmarkRef.current.get(targetLandmarkId) || [];
      arr.push(pt);
      trailsByLandmarkRef.current.set(targetLandmarkId, arr);
      lastPointByLandmarkRef.current.set(targetLandmarkId, pt);
      setRenderTick((t) => (t + 1) % 100000);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        setDemoPlaying(null);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [demoPlaying, studioMode]);

  // Draw Motion Trail Canvas
  useEffect(() => {
    const canvas = trailCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;

    // Dark studio canvas background
    ctx.fillStyle = '#050814';
    ctx.fillRect(0, 0, W, H);

    // Subtle spatial calibration grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y <= H; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Center crosshair
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.beginPath();
    ctx.moveTo(W / 2 - 14, H / 2);
    ctx.lineTo(W / 2 + 14, H / 2);
    ctx.moveTo(W / 2, H / 2 - 14);
    ctx.lineTo(W / 2, H / 2 + 14);
    ctx.stroke();

    // Render Target Ghost Guide Overlay if selected
    if (ghostGuide !== 'none') {
      const guide = GHOST_GUIDE_PATHS[ghostGuide];
      const pts = guide.points;
      if (pts.length >= 2) {
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle =
          ghostGuide === 'J' ? 'rgba(192, 132, 252, 0.5)' : 'rgba(56, 189, 248, 0.5)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(pts[0].x * W, pts[0].y * H);
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x * W, pts[i].y * H);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        // Start & End markers
        const s = pts[0];
        const e = pts[pts.length - 1];
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 12px ui-monospace, monospace';
        ctx.fillText('START', s.x * W + 12, s.y * H + 4);

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(e.x * W, e.y * H, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FDE68A';
        ctx.fillText('END', e.x * W + 12, e.y * H + 4);
        ctx.restore();
      }
    }

    // Render live recorded trails per tracked landmark
    const activeIds =
      studioMode === 'sketch'
        ? Array.from(trailsByLandmarkRef.current.keys())
        : trackedOption.landmarkIds;

    let drawnAny = false;
    for (const lmId of activeIds) {
      const pts = trailsByLandmarkRef.current.get(lmId);
      if (!pts || pts.length === 0) continue;
      drawnAny = true;

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const alpha = 0.15 + 0.85 * (i / pts.length);
        const color = speedToTrailColor(p1.speed, colorMode);

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5 + 4.5 * (i / pts.length);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p0.x * W, p0.y * H);
        ctx.lineTo(p1.x * W, p1.y * H);
        ctx.stroke();
        ctx.restore();
      }

      // Draw glowing head bead on latest landmark position
      const head = pts[pts.length - 1];
      const headColor = speedToTrailColor(head.speed, colorMode);
      ctx.save();
      ctx.fillStyle = headColor;
      ctx.shadowColor = headColor;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(head.x * W, head.y * H, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#E2E8F0';
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(LANDMARK_NAMES[lmId] || `#${lmId}`, head.x * W + 12, head.y * H - 6);
      ctx.restore();
    }

    if (!drawnAny) {
      ctx.fillStyle = '#64748B';
      ctx.font = '600 15px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        studioMode === 'camera'
          ? 'Start Live Camera or test a Kaggle hand image to record landmark trails'
          : 'Click & drag inside this canvas or click Play J / Play Z Guide above',
        W / 2,
        H / 2 + 44
      );
      ctx.textAlign = 'left';
    }
  }, [colorMode, ghostGuide, renderTick, studioMode, trackedOption.landmarkIds]);

  // Pointer drawing handlers for Sketch Mode
  const addSketchPointerPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (studioMode !== 'sketch' || isFrozen) return;
    const canvas = trailCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    const lmId = trackedOption.landmarkIds[0];
    const now = performance.now();
    const prev = lastPointByLandmarkRef.current.get(lmId);
    let speed = 0;
    if (prev) {
      const dt = Math.max(0.008, (now - prev.t) / 1000);
      speed = Math.hypot(nx - prev.x, ny - prev.y) / dt;
    }
    const pt: TrailPoint = { x: nx, y: ny, t: now, speed, landmarkId: lmId };
    const arr = trailsByLandmarkRef.current.get(lmId) || [];
    arr.push(pt);
    if (arr.length > maxTrailPoints) {
      arr.splice(0, arr.length - maxTrailPoints);
    }
    trailsByLandmarkRef.current.set(lmId, arr);
    lastPointByLandmarkRef.current.set(lmId, pt);
    setRenderTick((t) => (t + 1) % 100000);
  };

  // Compute live kinematics for primary tracked landmark
  const kinematics = useMemo(() => {
    const primaryId = trackedOption.landmarkIds[0];
    const pts =
      trailsByLandmarkRef.current.get(primaryId) ||
      Array.from(trailsByLandmarkRef.current.values())[0] ||
      [];
    return computeTrailKinematics(pts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderTick, trackedOption.landmarkIds]);

  const handleExportPng = () => {
    const canvas = trailCanvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_motion_trail_${trackedKey}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleExportJson = () => {
    const payload: Record<string, TrailPoint[]> = {};
    trailsByLandmarkRef.current.forEach((pts, id) => {
      payload[`landmark_${id}`] = pts;
    });
    const blob = new Blob([JSON.stringify({ mode: studioMode, kinematics, tracks: payload }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_motion_trail_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shrink-0">
            <Route className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">
              Gesture Motion Trail
            </h2>
            <p className="text-xs text-slate-400">
              Real-time 21-landmark motion path visualizer, velocity heatmap, dynamic J/Z ghost guide, and air-draw kinematics lab
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              setStudioMode('camera');
              setDemoPlaying(null);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
              studioMode === 'camera'
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Camera className="w-4 h-4" />
            <span>Live Camera Trail</span>
          </button>

          <button
            onClick={() => setStudioMode('sketch')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
              studioMode === 'sketch'
                ? 'bg-purple-600/20 border-purple-500/40 text-purple-300'
                : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            <Pencil className="w-4 h-4" />
            <span>Interactive Sketch &amp; J/Z Guide</span>
          </button>
        </div>
      </div>

      {/* Control Toolbar */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Landmark Selector */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-400">
              Tracked Landmark
            </label>
            <select
              value={trackedKey}
              onChange={(e) => setTrackedKey(e.target.value as TrackedLandmarkKey)}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              {LANDMARK_TRACK_OPTIONS.map((opt) => (
                <option key={opt.key} value={opt.key}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Ghost Guide Overlay */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-400">
              Dynamic Ghost Guide
            </label>
            <select
              value={ghostGuide}
              onChange={(e) => handleSelectGhostGuide(e.target.value as GhostGuideType)}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              <option value="none">No Ghost Guide</option>
              <option value="J">ASL Letter J (Pinky Hook)</option>
              <option value="Z">ASL Letter Z (Index Zigzag)</option>
            </select>
          </div>

          {/* Color Palette */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-400">
              Trail Color Mode
            </label>
            <select
              value={colorMode}
              onChange={(e) => setColorMode(e.target.value as TrailColorMode)}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              <option value="velocity">Velocity Heatmap</option>
              <option value="cyan">Cyan Neon</option>
              <option value="purple">Temporal Purple</option>
              <option value="emerald">Emerald Trace</option>
            </select>
          </div>

          {/* Trail Length */}
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-400">
              Trail Persistence
            </label>
            <select
              value={maxTrailPoints}
              onChange={(e) => setMaxTrailPoints(Number(e.target.value))}
              className="bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-1.5 text-xs font-semibold text-white"
            >
              {TRAIL_LIMIT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {studioMode === 'sketch' && (
            <>
              <button
                onClick={() => setDemoPlaying('J')}
                className="px-3 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-semibold flex items-center space-x-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play J Trail</span>
              </button>
              <button
                onClick={() => setDemoPlaying('Z')}
                className="px-3 py-2 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center space-x-1.5"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Z Trail</span>
              </button>
            </>
          )}

          <button
            onClick={() => setIsFrozen((f) => !f)}
            className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-colors ${
              isFrozen
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-[#0B1020] border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            {isFrozen ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            <span>{isFrozen ? 'Resume' : 'Freeze'}</span>
          </button>

          <button
            onClick={handleClearTrail}
            className="px-3 py-2 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span>Clear</span>
          </button>

          <button
            onClick={handleExportPng}
            className="px-3 py-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-semibold flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PNG</span>
          </button>

          <button
            onClick={handleExportJson}
            className="px-3 py-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>JSON</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Webcam Feed (in Camera mode) or Guide Instructions */}
        {studioMode === 'camera' && (
          <div className="xl:col-span-5 space-y-4">
            <WebcamCanvas
              onDetection={handleDetection}
              onStatusChange={(active) => {
                setCameraActive(active);
                if (!active) {
                  setHandDetected(false);
                  setTemporalCollectorLabel('Camera Stopped');
                } else {
                  temporalAnn.resetCollector();
                  setTemporalCollectorLabel('WAITING FOR MOTION');
                }
              }}
              className="aspect-[4/3] w-full"
            />

            {/* Real Pipeline Classification Box */}
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>Live Temporal &amp; Static ANN Status</span>
                </h3>
                <button
                  onClick={() => {
                    temporalAnn.resetCollector();
                    setTemporalResult(null);
                    setTemporalCollectorLabel('WAITING FOR MOTION');
                  }}
                  className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset Collector</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-slate-400">Temporal State (J &amp; Z)</div>
                  <div className="font-mono font-bold text-purple-300 truncate">
                    {temporalCollectorLabel}
                  </div>
                </div>
                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-slate-400">Last Dynamic Prediction</div>
                  <div className="font-mono font-bold text-white">
                    {temporalResult
                      ? `${temporalResult.label} (${(temporalResult.confidence * 100).toFixed(1)}%)`
                      : 'No J/Z sequence yet'}
                  </div>
                </div>
                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-slate-400">Static Pose Snapshot</div>
                  <div className="font-mono font-bold text-cyan-300">
                    {staticSnapshot && handDetected
                      ? `${staticSnapshot.label} (${(staticSnapshot.confidence * 100).toFixed(1)}%)`
                      : handDetected
                      ? 'Moving...'
                      : cameraActive
                      ? 'No hand detected'
                      : 'Waiting for camera'}
                  </div>
                </div>
                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-1">
                  <div className="text-slate-400">Tracked Landmark</div>
                  <div className="font-semibold text-slate-200 truncate">
                    {trackedOption.label}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right / Full: Motion Trail Canvas + Kinematics */}
        <div
          className={`${
            studioMode === 'camera' ? 'xl:col-span-7' : 'xl:col-span-12'
          } space-y-4`}
        >
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <h3 className="text-sm font-bold text-white">
                  2D Spatial Motion Trail Canvas
                </h3>
                <span className="text-xs text-slate-400">
                  · {trackedOption.hint}
                </span>
              </div>

              {colorMode === 'velocity' && (
                <div className="flex items-center space-x-2 text-[11px] font-mono text-slate-400">
                  <span className="text-sky-400">Slow</span>
                  <span>→</span>
                  <span className="text-emerald-400">Medium</span>
                  <span>→</span>
                  <span className="text-purple-400">Fast</span>
                  <span>→</span>
                  <span className="text-amber-400">Peak</span>
                </div>
              )}
            </div>

            <div className="rounded-xl overflow-hidden border border-slate-800 bg-[#050814]">
              <canvas
                ref={trailCanvasRef}
                width={800}
                height={480}
                onPointerDown={(e) => {
                  if (studioMode !== 'sketch') return;
                  isPointerDrawingRef.current = true;
                  setDemoPlaying(null);
                  addSketchPointerPoint(e);
                }}
                onPointerMove={(e) => {
                  if (studioMode !== 'sketch' || !isPointerDrawingRef.current) return;
                  addSketchPointerPoint(e);
                }}
                onPointerUp={() => {
                  isPointerDrawingRef.current = false;
                }}
                onPointerLeave={() => {
                  isPointerDrawingRef.current = false;
                }}
                className={`w-full h-auto block ${
                  studioMode === 'sketch' ? 'cursor-crosshair touch-none' : ''
                }`}
              />
            </div>

            {ghostGuide !== 'none' && (
              <div className="bg-[#0B1020] border border-slate-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center space-x-2">
                  <Compass className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span className="font-semibold text-white">
                    {GHOST_GUIDE_PATHS[ghostGuide].title}:
                  </span>
                  <span className="text-slate-300">
                    {GHOST_GUIDE_PATHS[ghostGuide].trackedLandmarkHint}
                  </span>
                </div>
                {studioMode === 'sketch' && (
                  <button
                    onClick={() => setDemoPlaying(ghostGuide)}
                    className="text-cyan-400 hover:text-cyan-300 font-semibold flex items-center space-x-1"
                  >
                    <Square className="w-3 h-3" />
                    <span>Replay Guide Trace</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Measured Kinematics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">Samples</div>
              <div className="text-lg font-bold font-mono tabular-nums text-white">
                {kinematics.pointCount}
              </div>
            </div>
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">Path Length</div>
              <div className="text-lg font-bold font-mono tabular-nums text-cyan-300">
                {kinematics.totalPathLength.toFixed(2)}
              </div>
            </div>
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">Instant Speed</div>
              <div className="text-lg font-bold font-mono tabular-nums text-emerald-300">
                {kinematics.instantSpeed.toFixed(2)}/s
              </div>
            </div>
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">Peak Speed</div>
              <div className="text-lg font-bold font-mono tabular-nums text-amber-300">
                {kinematics.peakSpeed.toFixed(2)}/s
              </div>
            </div>
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">Span (X × Y)</div>
              <div className="text-lg font-bold font-mono tabular-nums text-white">
                {kinematics.spanX.toFixed(2)} × {kinematics.spanY.toFixed(2)}
              </div>
            </div>
            <div className="bg-[#151E33] border border-slate-800 rounded-xl p-3.5 space-y-1">
              <div className="text-[11px] text-slate-400 font-medium">X / Y Turns</div>
              <div className="text-lg font-bold font-mono tabular-nums text-purple-300">
                {kinematics.xReversals} / {kinematics.yReversals}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Video,
  Sparkles,
  AlertCircle,
  RefreshCw,
  ExternalLink,
  Upload,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { handDetector } from '../services/handDetector';
import { HAND_CONNECTIONS } from '../services/featureExtractor';
import { settingsService } from '../services/settingsService';
import { Landmark, HandDetectionResult } from '../types';

export interface WebcamCanvasHandle {
  startStream: () => Promise<void>;
  stopStream: () => void;
  resetView: () => void;
}

interface WebcamCanvasProps {
  onDetection: (result: HandDetectionResult | null, latencyMs: number) => void;
  onStatusChange?: (active: boolean) => void;
  className?: string;
  showOverlayControls?: boolean;
}

const SAMPLE_TEST_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M',
  'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

export const WebcamCanvas = React.forwardRef<WebcamCanvasHandle, WebcamCanvasProps>(({
  onDetection,
  onStatusChange,
  className = '',
  showOverlayControls = true,
}, ref) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isActive, setIsActive] = useState<boolean>(false);
  const [imageModeActive, setImageModeActive] = useState<boolean>(false);
  const [loadedImageName, setLoadedImageName] = useState<string>('');
  const [isDetectingImage, setIsDetectingImage] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorType, setErrorType] = useState<string | null>(null);
  const [isEmbedded, setIsEmbedded] = useState<boolean>(false);
  const [hasHand, setHasHand] = useState<boolean>(false);
  const [settings, setSettings] = useState(settingsService.getSettings());
  const lastLandmarksRef = useRef<Landmark[] | null>(null);

  const settingsRef = useRef(settings);

  useEffect(() => {
    const unsub = settingsService.subscribe((next) => {
      settingsRef.current = next;
      setSettings(next);
    });
    setIsEmbedded(typeof window !== 'undefined' && window.self !== window.top);
    return () => unsub();
  }, []);

  useEffect(() => {
    onStatusChange?.(isActive);
  }, [isActive, onStatusChange]);

  const startStream = async () => {
    if (!videoRef.current) return;
    setErrorMsg(null);
    setErrorType(null);
    setImageModeActive(false);

    const res = await handDetector.startCamera(
      videoRef.current,
      (result, latency) => {
        setHasHand(!!result);
        lastLandmarksRef.current = result ? result.landmarks : null;
        drawCanvas(result ? result.landmarks : null);
        if (result) {
          onDetection(
            {
              ...result,
              sourceType: 'webcam',
              mirrorX: settingsRef.current.mirrorCamera,
            },
            latency
          );
        } else {
          onDetection(null, latency);
        }
      },
      {
        deviceId: settings.cameraDeviceId,
        resolution: settings.cameraResolution,
      }
    );

    if (res.success) {
      setIsActive(true);
    } else {
      setErrorMsg(res.error || 'Failed to start webcam.');
      setErrorType(res.errorType || 'unknown');
      if (typeof res.isEmbedded === 'boolean') {
        setIsEmbedded(res.isEmbedded);
      }
      setIsActive(false);
    }
  };

  const stopStream = () => {
    handDetector.stopCamera();
    setIsActive(false);
    setImageModeActive(false);
    setHasHand(false);
    lastLandmarksRef.current = null;
    clearCanvas();
    onDetection(null, 0);
  };

  const resetView = () => {
    setErrorMsg(null);
    setErrorType(null);
    if (!isActive) {
      setImageModeActive(false);
      setLoadedImageName('');
      setHasHand(false);
      lastLandmarksRef.current = null;
    }
    clearCanvas();
  };

  useImperativeHandle(ref, () => ({
    startStream,
    stopStream,
    resetView,
  }));

  const clearCanvas = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
  };

  const drawLandmarksOnContext = (
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    landmarks: Landmark[] | null
  ) => {
    if (!landmarks || landmarks.length !== 21 || !settings.showLandmarkOverlay) {
      return;
    }

    let boneColor = '#3B82F6';
    let jointColor = '#60A5FA';
    let tipColor = '#06B6D4';
    if (settings.visualizerTheme === 'cyber-cyan') {
      boneColor = '#06B6D4';
      jointColor = '#22D3EE';
      tipColor = '#67E8F9';
    } else if (settings.visualizerTheme === 'emerald') {
      boneColor = '#10B981';
      jointColor = '#34D399';
      tipColor = '#6EE7B7';
    } else if (settings.visualizerTheme === 'amber') {
      boneColor = '#F59E0B';
      jointColor = '#FBBF24';
      tipColor = '#FDE68A';
    }

    ctx.lineWidth = 3;
    ctx.strokeStyle = boneColor;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (const [startIdx, endIdx] of HAND_CONNECTIONS) {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];
      if (p1 && p2) {
        ctx.beginPath();
        ctx.moveTo(p1.x * w, p1.y * h);
        ctx.lineTo(p2.x * w, p2.y * h);
        ctx.stroke();
      }
    }

    landmarks.forEach((pt, idx) => {
      const px = pt.x * w;
      const py = pt.y * h;
      const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
      const isWrist = idx === 0;

      ctx.beginPath();
      ctx.arc(px, py, isTip ? 6 : isWrist ? 7 : 4, 0, 2 * Math.PI);
      ctx.fillStyle = isTip ? tipColor : isWrist ? '#A855F7' : jointColor;
      ctx.fill();

      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      if (isTip || isWrist) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '10px monospace';
        ctx.fillText(idx.toString(), px + 8, py - 4);
      }
    });

    let minX = 1,
      minY = 1,
      maxX = 0,
      maxY = 0;
    landmarks.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });

    const pad = 18;
    const boxX = Math.max(0, minX * w - pad);
    const boxY = Math.max(0, minY * h - pad);
    const boxW = Math.min(w - boxX, (maxX - minX) * w + pad * 2);
    const boxH = Math.min(h - boxY, (maxY - minY) * h + pad * 2);

    ctx.strokeStyle = 'rgba(59, 130, 246, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
  };

  const drawCanvas = (landmarks: Landmark[] | null) => {
    if (!canvasRef.current || !videoRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (canvas.width !== videoRef.current.videoWidth || canvas.height !== videoRef.current.videoHeight) {
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawLandmarksOnContext(ctx, canvas.width, canvas.height, landmarks);
  };

  const processStaticImage = async (src: string, labelName: string) => {
    handDetector.stopCamera();
    setIsActive(false);
    setErrorMsg(null);
    setImageModeActive(true);
    setLoadedImageName(labelName);
    setIsDetectingImage(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      const start = performance.now();
      const natW = img.naturalWidth || img.width || 480;
      const natH = img.naturalHeight || img.height || 480;
      const detection = await handDetector.detectImage(img);
      const latency = Math.max(1, Math.round(performance.now() - start));

      const canvas = imageCanvasRef.current;
      if (canvas) {
        canvas.width = Math.max(480, natW);
        canvas.height = Math.max(360, Math.round(canvas.width * (natH / Math.max(1, natW))));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          if (detection) {
            drawLandmarksOnContext(ctx, canvas.width, canvas.height, detection.landmarks);
          }
        }
      }

      if (detection) {
        setHasHand(true);
        lastLandmarksRef.current = detection.landmarks;
        onDetection(detection, latency);
      } else {
        setHasHand(false);
        lastLandmarksRef.current = null;
        onDetection(null, latency);
      }
      setIsDetectingImage(false);
    };
    img.onerror = () => {
      setIsDetectingImage(false);
      setErrorMsg(`Failed to load image: ${labelName}`);
    };
    img.src = src;
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        processStaticImage(dataUrl, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    return () => {
      handDetector.stopCamera();
    };
  }, []);

  return (
    <div
      className={`relative rounded-2xl overflow-hidden bg-[#0F172A] border border-slate-800 flex flex-col items-center justify-center ${className}`}
    >
      {/* Video Stream */}
      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full h-full object-cover ${
          settings.mirrorCamera ? 'scale-x-[-1]' : ''
        } ${!isActive ? 'hidden' : 'block'}`}
      />

      {/* MediaPipe Landmark Canvas Overlay */}
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 w-full h-full object-cover pointer-events-none ${
          settings.mirrorCamera ? 'scale-x-[-1]' : ''
        } ${!isActive ? 'hidden' : 'block'}`}
      />

      {/* Static Image / Kaggle Sample Fallback Canvas */}
      <canvas
        ref={imageCanvasRef}
        className={`w-full h-full object-contain bg-[#0B1020] ${
          imageModeActive && !isActive ? 'block' : 'hidden'
        }`}
      />

      {/* Image Mode Top Overlay */}
      {imageModeActive && !isActive && (
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="flex items-center space-x-1.5 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-700 text-[11px] font-mono text-cyan-400">
              <ImageIcon className="w-3.5 h-3.5" />
              <span>IMAGE MODE: {loadedImageName}</span>
            </span>
            <span
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium backdrop-blur-md ${
                isDetectingImage
                  ? 'bg-blue-950/70 border-blue-700 text-blue-300'
                  : hasHand
                  ? 'bg-emerald-950/70 border-emerald-700 text-emerald-300'
                  : 'bg-amber-950/70 border-amber-800 text-amber-300'
              }`}
            >
              {isDetectingImage
                ? 'Running MediaPipe...'
                : hasHand
                ? '21 Landmarks Locked'
                : 'No Hand Detected in Image'}
            </span>
          </div>

          <div className="flex items-center space-x-2">
            <label className="cursor-pointer flex items-center space-x-1 bg-blue-600/90 hover:bg-blue-500 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold transition">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
            <button
              onClick={() => {
                setImageModeActive(false);
                setHasHand(false);
              }}
              className="bg-slate-800/90 hover:bg-slate-700 text-slate-200 p-1 rounded-lg border border-slate-700"
              title="Exit Image Mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Image Mode Quick Sample Strip */}
      {imageModeActive && !isActive && (
        <div className="absolute bottom-2 left-2 right-2 bg-black/75 backdrop-blur-md border border-slate-800 rounded-xl p-2 flex items-center space-x-1.5 overflow-x-auto">
          <span className="text-[10px] font-mono text-slate-400 px-1 shrink-0">
            Kaggle Test:
          </span>
          {SAMPLE_TEST_LETTERS.map((letter) => (
            <button
              key={letter}
              onClick={() =>
                processStaticImage(`/dataset/test/${letter}_test.jpg`, `${letter}_test.jpg`)
              }
              className="px-2 py-1 rounded bg-slate-800 hover:bg-blue-600 text-white font-mono text-[11px] font-bold shrink-0 transition"
            >
              {letter}
            </button>
          ))}
        </div>
      )}

      {/* Camera Inactive Placeholder */}
      {!isActive && !imageModeActive && (
        <div className="py-10 px-6 text-center flex flex-col items-center justify-center space-y-4 w-full max-w-lg">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Video className="w-7 h-7" />
          </div>
          <div>
            <h4 className="text-base font-bold text-white">Webcam Recognition Ready</h4>
            <p className="text-xs text-slate-400 mt-1">
              Start the camera for real-time 21-landmark MediaPipe tracking, or test with an image if camera access is blocked.
            </p>
          </div>

          {errorMsg && (
            <div className="w-full text-left bg-rose-950/40 border border-rose-800/70 p-3.5 rounded-xl space-y-2.5 text-xs">
              <div className="flex items-start space-x-2 text-rose-300 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>{errorMsg}</span>
              </div>

              {errorType === 'permission_denied' && (
                <div className="bg-[#0B1020]/90 border border-slate-800 rounded-lg p-3 space-y-1.5 text-[11px] text-slate-300">
                  <div className="font-bold text-cyan-400">How to fix Camera Access Denied:</div>
                  <ul className="list-disc pl-4 space-y-1 text-slate-400">
                    <li>
                      Click the <strong className="text-white">Lock / Camera icon</strong> in your browser address bar, set <strong className="text-white">Camera → Allow</strong>, then click Retry.
                    </li>
                    {isEmbedded && (
                      <li>
                        Because this preview runs inside an embedded frame, your browser may block camera prompts here. Open the app directly in a <strong className="text-white">New Browser Tab</strong> below.
                      </li>
                    )}
                    <li>
                      On Windows: check <strong className="text-white">Settings → Privacy & Security → Camera</strong> and enable browser camera access.
                    </li>
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1.5 bg-cyan-600 hover:bg-cyan-500 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open App in New Tab</span>
                  </a>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              onClick={startStream}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl font-semibold text-xs transition-all shadow-lg shadow-blue-500/25 active:scale-95"
            >
              {errorMsg ? <RefreshCw className="w-4 h-4" /> : <Camera className="w-4 h-4" />}
              <span>{errorMsg ? 'Retry Live Camera' : 'Start Live Camera'}</span>
            </button>

            <label className="cursor-pointer flex items-center space-x-2 bg-[#151E33] hover:bg-slate-800 text-slate-200 border border-slate-700 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all active:scale-95">
              <Upload className="w-4 h-4 text-cyan-400" />
              <span>Upload Hand Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            <button
              onClick={() => processStaticImage('/dataset/test/A_test.jpg', 'A_test.jpg')}
              className="flex items-center space-x-2 bg-[#151E33] hover:bg-slate-800 text-purple-300 border border-purple-700/60 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all active:scale-95"
            >
              <ImageIcon className="w-4 h-4 text-purple-400" />
              <span>Test Kaggle Image</span>
            </button>
          </div>
        </div>
      )}

      {/* Floating Status Bar Overlay */}
      {isActive && (
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
          <div className="flex items-center space-x-2">
            <span className="flex items-center space-x-1.5 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-lg border border-slate-700/60 text-[11px] font-mono text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>LIVE CAM</span>
            </span>

            <span
              className={`flex items-center space-x-1 px-2.5 py-1 rounded-lg border text-[11px] font-medium backdrop-blur-md ${
                hasHand
                  ? 'bg-blue-950/70 border-blue-700 text-blue-300'
                  : 'bg-amber-950/70 border-amber-800 text-amber-300'
              }`}
            >
              <Sparkles className="w-3 h-3" />
              <span>{hasHand ? '21 Landmarks Locked' : 'Searching for Hand...'}</span>
            </span>
          </div>

          {/* Quick Overlay Controls */}
          {showOverlayControls && (
            <div className="pointer-events-auto flex items-center space-x-2">
              <button
                onClick={() =>
                  settingsService.updateSettings({
                    showLandmarkOverlay: !settings.showLandmarkOverlay,
                  })
                }
                className={`p-1.5 rounded-lg border text-xs backdrop-blur-md transition-colors ${
                  settings.showLandmarkOverlay
                    ? 'bg-blue-600/80 border-blue-500 text-white'
                    : 'bg-black/60 border-slate-700 text-slate-400 hover:text-white'
                }`}
                title="Toggle Landmark Overlay"
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={stopStream}
                className="flex items-center space-x-1.5 bg-rose-600/80 hover:bg-rose-600 text-white px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-rose-500 backdrop-blur-md transition-colors"
                title="Stop Camera"
              >
                <CameraOff className="w-3.5 h-3.5" />
                <span>Stop</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
});

WebcamCanvas.displayName = 'WebcamCanvas';


import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandDetectionResult, Landmark } from '../types';
import {
  MediaPipeDelegateType,
  performanceMonitorService,
} from './performanceMonitorService';

declare global {
  interface Window {
    Hands?: any;
    Camera?: any;
  }
}

export type HandCallback = (result: HandDetectionResult | null, latencyMs: number) => void;

class HandDetectorService {
  // MediaPipe Tasks API (matching training pipeline hand_landmarker.task)
  private handLandmarker: HandLandmarker | null = null;
  private imageHandLandmarker: HandLandmarker | null = null;
  private visionTasksResolver: any = null;
  private imageInitPromise: Promise<void> | null = null;
  private currentRunningMode: 'VIDEO' | 'IMAGE' = 'VIDEO';
  private modeSwitchPromise: Promise<void> = Promise.resolve();
  private initPromise: Promise<void> | null = null;
  private activeDelegate: MediaPipeDelegateType = 'Not initialized';
  private engineName: string = 'MediaPipe Tasks HandLandmarker';

  // Legacy @mediapipe/hands fallback if Tasks WASM cannot initialize
  private legacyHands: any = null;

  private isModelLoaded: boolean = false;
  private isProcessing: boolean = false;
  private videoElement: HTMLVideoElement | null = null;
  private stream: MediaStream | null = null;
  private animFrameId: number | null = null;
  private videoFrameCallbackId: number | null = null;
  private callback: HandCallback | null = null;

  // Real FPS & latency tracking
  private lastFrameTime: number = performance.now();
  private lastVideoTimestamp: number = 0;
  private lastObservedVideoTime: number = -1;
  private videoFrameTimestamps: number[] = [];
  private frameDeltas: number[] = [];
  private currentFps: number = 0;
  private lastLatency: number = 0;
  private legacyFrameStartMs: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      this.initPromise = this.initMediaPipe();
    }
  }

  private async ensureReady(): Promise<void> {
    if (!this.initPromise && typeof window !== 'undefined') {
      this.initPromise = this.initMediaPipe();
    }
    if (this.initPromise) {
      await this.initPromise;
    }
  }

  private async initMediaPipe(): Promise<void> {
    if (typeof window === 'undefined') return;

    // 1. Primary engine: single MediaPipe Tasks HandLandmarker using local /mediapipe/wasm + /models/hand_landmarker.task
    try {
      let vision;
      try {
        vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
      } catch {
        vision = await FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
        );
      }
      this.visionTasksResolver = vision;

      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/hand_landmarker.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.4,
          minHandPresenceConfidence: 0.4,
          minTrackingConfidence: 0.4,
        });
        this.activeDelegate = 'GPU';
        this.engineName = 'MediaPipe Tasks HandLandmarker (GPU Delegate)';
      } catch {
        // Retry with explicit CPU delegate if WebGL/GPU context is unavailable
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/models/hand_landmarker.task',
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.4,
          minHandPresenceConfidence: 0.4,
          minTrackingConfidence: 0.4,
        });
        this.activeDelegate = 'CPU';
        this.engineName = 'MediaPipe Tasks HandLandmarker (CPU Delegate)';
      }

      this.currentRunningMode = 'VIDEO';
      this.isModelLoaded = true;
      performanceMonitorService.setMediaPipeDelegate(this.activeDelegate, this.engineName);
      return;
    } catch (tasksErr) {
      console.warn('MediaPipe Tasks HandLandmarker init failed, falling back to legacy Hands:', tasksErr);
    }

    // 2. Fallback engine: legacy window.Hands from CDN script
    let attempts = 0;
    while (!window.Hands && attempts < 20) {
      await new Promise((r) => setTimeout(r, 200));
      attempts++;
    }

    if (window.Hands) {
      try {
        this.legacyHands = new window.Hands({
          locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        this.legacyHands.setOptions({
          maxNumHands: 1,
          modelComplexity: 1,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        this.legacyHands.onResults((results: any) => {
          const latency = performance.now() - (this.legacyFrameStartMs || this.lastFrameTime);
          this.lastLatency = Math.max(0, Number(latency.toFixed(2)));
          const aspectRatio =
            this.videoElement && this.videoElement.videoHeight > 0
              ? this.videoElement.videoWidth / this.videoElement.videoHeight
              : 4 / 3;

          const hasHand = Boolean(results.multiHandLandmarks && results.multiHandLandmarks.length > 0);
          if (this.isProcessing) {
            performanceMonitorService.recordMediaPipeFrame({
              fps: this.currentFps > 0 ? this.currentFps : null,
              mediapipeLatencyMs: this.lastLatency,
              hasHand,
            });
          }

          if (hasHand) {
            const raw = results.multiHandLandmarks[0];
            const landmarks: Landmark[] = raw.map((pt: any) => ({
              x: pt.x,
              y: pt.y,
              z: pt.z || 0,
            }));

            const handedness =
              results.multiHandedness && results.multiHandedness[0]
                ? results.multiHandedness[0].label
                : 'Right';

            const score =
              results.multiHandedness && results.multiHandedness[0]
                ? results.multiHandedness[0].score
                : 0.95;

            if (this.callback) {
              this.callback(
                { landmarks, handedness, score, sourceType: 'webcam', aspectRatio },
                this.lastLatency
              );
            }
          } else {
            if (this.callback) {
              this.callback(null, this.lastLatency);
            }
          }
        });

        this.activeDelegate = 'Legacy';
        this.engineName = 'Legacy @mediapipe/hands (CDN Fallback)';
        this.isModelLoaded = true;
        performanceMonitorService.setMediaPipeDelegate(this.activeDelegate, this.engineName);
      } catch (err) {
        console.warn('Failed to initialize legacy MediaPipe Hands:', err);
      }
    }
  }

  public async getCameraPermissionState(): Promise<'granted' | 'denied' | 'prompt' | 'unknown'> {
    try {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        const status = await navigator.permissions.query({ name: 'camera' as PermissionName });
        return status.state;
      }
    } catch {
      // Safari / unsupported browsers
    }
    return 'unknown';
  }

  public async startCamera(
    video: HTMLVideoElement,
    callback: HandCallback,
    options?: { deviceId?: string; resolution?: string }
  ): Promise<{
    success: boolean;
    error?: string;
    errorType?: 'permission_denied' | 'no_device' | 'in_use' | 'insecure_context' | 'unknown';
    isEmbedded?: boolean;
  }> {
    this.videoElement = video;
    this.callback = callback;

    const isEmbedded = typeof window !== 'undefined' && window.self !== window.top;

    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return {
        success: false,
        errorType: 'insecure_context',
        isEmbedded,
        error:
          'Camera API is unavailable in this browser context. Ensure you are running on https:// or http://localhost:3000.',
      };
    }

    try {
      if (this.stream) {
        this.stopCamera();
        this.videoElement = video;
        this.callback = callback;
      }

      await this.ensureReady();

      let width = 640;
      let height = 480;
      if (options?.resolution === '1280x720') {
        width = 1280;
        height = 720;
      } else if (options?.resolution === '1920x1080') {
        width = 1920;
        height = 1080;
      }

      const primaryVideoConstraints: MediaTrackConstraints = {
        width: { ideal: width },
        height: { ideal: height },
        facingMode: 'user',
      };
      if (options?.deviceId) {
        primaryVideoConstraints.deviceId = { ideal: options.deviceId };
      }

      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: primaryVideoConstraints,
          audio: false,
        });
      } catch (primaryErr: any) {
        if (
          primaryErr?.name === 'OverconstrainedError' ||
          primaryErr?.name === 'ConstraintNotSatisfiedError' ||
          primaryErr?.name === 'NotFoundError'
        ) {
          this.stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw primaryErr;
        }
      }

      this.videoElement.srcObject = this.stream;
      await this.videoElement.play();

      this.isProcessing = true;
      this.currentFps = 0;
      this.lastLatency = 0;
      this.frameDeltas = [];
      this.videoFrameTimestamps = [];
      this.lastObservedVideoTime = -1;
      this.lastFrameTime = performance.now();
      performanceMonitorService.onCameraStarted();
      this.startVideoFrameRateObserver(this.videoElement);
      this.runDetectionLoop();

      return { success: true };
    } catch (err: any) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        return {
          success: false,
          errorType: 'permission_denied',
          isEmbedded,
          error: isEmbedded
            ? 'Camera access was denied by the browser or embedded preview frame. Allow camera permission in your browser address bar, or open the app in a standalone browser tab.'
            : 'Camera access was denied. Click the camera/lock icon in your browser address bar, set Camera to "Allow", and click Retry.',
        };
      }
      if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        return {
          success: false,
          errorType: 'no_device',
          isEmbedded,
          error: 'No webcam device was detected on this system. Connect a camera or test using an image below.',
        };
      }
      if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') {
        return {
          success: false,
          errorType: 'in_use',
          isEmbedded,
          error: 'Camera is currently in use by another application (e.g., Zoom, Teams, OBS) or blocked by OS privacy settings.',
        };
      }
      if (name === 'SecurityError') {
        return {
          success: false,
          errorType: 'insecure_context',
          isEmbedded,
          error: 'Camera blocked due to browser security/permissions policy. Open this app directly in a new tab over HTTPS or localhost.',
        };
      }
      return {
        success: false,
        errorType: 'unknown',
        isEmbedded,
        error: err?.message || 'Unable to access video device.',
      };
    }
  }

  private startVideoFrameRateObserver(video: HTMLVideoElement) {
    const rVFC = (video as HTMLVideoElement & {
      requestVideoFrameCallback?: (cb: (now: number) => void) => number;
    }).requestVideoFrameCallback;

    if (typeof rVFC !== 'function') return;

    const onFrame = (now: number) => {
      if (!this.isProcessing || this.videoElement !== video) return;
      this.videoFrameTimestamps.push(now);
      if (this.videoFrameTimestamps.length > 24) {
        this.videoFrameTimestamps.shift();
      }
      if (this.videoFrameTimestamps.length >= 2) {
        const span =
          this.videoFrameTimestamps[this.videoFrameTimestamps.length - 1] -
          this.videoFrameTimestamps[0];
        if (span > 0) {
          this.currentFps = Math.round(((this.videoFrameTimestamps.length - 1) * 1000) / span);
        }
      }
      this.videoFrameCallbackId = rVFC.call(video, onFrame);
    };

    this.videoFrameCallbackId = rVFC.call(video, onFrame);
  }

  private runDetectionLoop = async () => {
    if (!this.isProcessing || !this.videoElement) return;

    const hasRvfc =
      typeof (this.videoElement as HTMLVideoElement & { requestVideoFrameCallback?: unknown })
        .requestVideoFrameCallback === 'function';

    if (
      this.videoElement.readyState >= 2 &&
      this.videoElement.videoWidth > 0 &&
      this.videoElement.videoHeight > 0 &&
      !this.videoElement.paused &&
      !this.videoElement.ended
    ) {
      const videoTime = this.videoElement.currentTime;
      const isNewVideoFrame =
        this.lastObservedVideoTime < 0 || videoTime !== this.lastObservedVideoTime;

      if (!hasRvfc && isNewVideoFrame) {
        const now = performance.now();
        const delta = now - this.lastFrameTime;
        this.lastFrameTime = now;
        if (delta > 0 && this.lastObservedVideoTime >= 0) {
          this.frameDeltas.push(1000 / delta);
          if (this.frameDeltas.length > 20) this.frameDeltas.shift();
          const avg = this.frameDeltas.reduce((a, b) => a + b, 0) / this.frameDeltas.length;
          this.currentFps = Math.round(avg);
        }
      }

      if (isNewVideoFrame) {
        this.lastObservedVideoTime = videoTime;
        const aspectRatio = this.videoElement.videoWidth / this.videoElement.videoHeight;

        if (this.handLandmarker) {
          try {
            if (this.currentRunningMode !== 'VIDEO') {
              await this.ensureRunningMode('VIDEO');
            }
            const t0 = performance.now();
            performanceMonitorService.beginWebcamFrame(t0);
            const ts = Math.max(this.lastVideoTimestamp + 1, Math.round(t0));
            this.lastVideoTimestamp = ts;
            const results = this.handLandmarker.detectForVideo(this.videoElement, ts);
            const rawLatency = Math.max(0, Number((performance.now() - t0).toFixed(2)));
            this.lastLatency = rawLatency;

            const hasHand = Boolean(results.landmarks && results.landmarks.length > 0);
            performanceMonitorService.recordMediaPipeFrame({
              fps: this.currentFps > 0 ? this.currentFps : null,
              mediapipeLatencyMs: rawLatency,
              hasHand,
            });

            if (hasHand) {
              const landmarks: Landmark[] = results.landmarks[0].map((pt) => ({
                x: pt.x,
                y: pt.y,
                z: pt.z || 0,
              }));
              const handMeta = results.handednesses?.[0]?.[0];
              const handedness =
                handMeta?.categoryName === 'Left' || handMeta?.categoryName === 'Right'
                  ? handMeta.categoryName
                  : 'Right';
              const score = typeof handMeta?.score === 'number' ? handMeta.score : 0.95;

              this.callback?.(
                { landmarks, handedness, score, sourceType: 'webcam', aspectRatio },
                rawLatency
              );
            } else {
              this.callback?.(null, rawLatency);
            }
          } catch {
            // Frame drop or busy
          }
        } else if (this.legacyHands) {
          try {
            const t0 = performance.now();
            this.legacyFrameStartMs = t0;
            performanceMonitorService.beginWebcamFrame(t0);
            await this.legacyHands.send({ image: this.videoElement });
          } catch {
            // Frame drop or busy
          }
        }
      }
    }

    if (this.isProcessing) {
      this.animFrameId = requestAnimationFrame(this.runDetectionLoop);
    }
  };

  public stopCamera() {
    const wasActive = this.isProcessing || Boolean(this.stream);
    this.isProcessing = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.videoFrameCallbackId !== null && this.videoElement) {
      const cancelVFC = (this.videoElement as HTMLVideoElement & {
        cancelVideoFrameCallback?: (id: number) => void;
      }).cancelVideoFrameCallback;
      if (typeof cancelVFC === 'function') {
        cancelVFC.call(this.videoElement, this.videoFrameCallbackId);
      }
      this.videoFrameCallbackId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.callback = null;
    this.currentFps = 0;
    if (wasActive) {
      performanceMonitorService.onCameraStopped();
    }
  }

  private async ensureRunningMode(mode: 'VIDEO' | 'IMAGE'): Promise<void> {
    if (!this.handLandmarker || this.currentRunningMode === mode) return;
    this.modeSwitchPromise = this.modeSwitchPromise.then(async () => {
      if (!this.handLandmarker || this.currentRunningMode === mode) return;
      await this.handLandmarker.setOptions({
        runningMode: mode,
        minHandDetectionConfidence: mode === 'IMAGE' ? 0.25 : 0.4,
        minHandPresenceConfidence: mode === 'IMAGE' ? 0.25 : 0.4,
        minTrackingConfidence: 0.4,
      });
      this.currentRunningMode = mode;
    });
    await this.modeSwitchPromise;
  }

  private async ensureImageLandmarker(): Promise<HandLandmarker | null> {
    await this.ensureReady();
    if (this.imageHandLandmarker) return this.imageHandLandmarker;
    if (!this.imageInitPromise) {
      this.imageInitPromise = (async () => {
        try {
          let vision = this.visionTasksResolver;
          if (!vision) {
            try {
              vision = await FilesetResolver.forVisionTasks('/mediapipe/wasm');
            } catch {
              vision = await FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm'
              );
            }
            this.visionTasksResolver = vision;
          }
          // Dedicated CPU HandLandmarker for static images: avoids WebGL VIDEO/IMAGE switch bugs
          // and uses low detection threshold (0.12) for dark/backlit 200x200 Kaggle images.
          this.imageHandLandmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: '/models/hand_landmarker.task',
              delegate: 'CPU',
            },
            runningMode: 'IMAGE',
            numHands: 1,
            minHandDetectionConfidence: 0.12,
            minHandPresenceConfidence: 0.12,
            minTrackingConfidence: 0.12,
          });
        } catch (err) {
          console.warn('Dedicated CPU IMAGE HandLandmarker init failed:', err);
          this.imageHandLandmarker = null;
        }
      })();
    }
    await this.imageInitPromise;
    return this.imageHandLandmarker;
  }

  private renderEnhancedCanvas(
    element: HTMLImageElement | HTMLCanvasElement,
    w: number,
    h: number,
    opts?: {
      minSize?: number;
      cropInset?: number;
      padRatio?: number;
      gamma?: number;
    }
  ): {
    canvas: HTMLCanvasElement;
    sx: number;
    sy: number;
    sw: number;
    sh: number;
    dx: number;
    dy: number;
    dw: number;
    dh: number;
  } | null {
    if (typeof document === 'undefined' || w <= 0 || h <= 0) return null;
    const cropInset = opts?.cropInset ?? 0;
    const padRatio = opts?.padRatio ?? 0;
    const minSize = opts?.minSize ?? 480;

    const sx = w * cropInset;
    const sy = h * cropInset;
    const sw = Math.max(1, w * (1 - 2 * cropInset));
    const sh = Math.max(1, h * (1 - 2 * cropInset));

    const scale = Math.max(1, Math.ceil(minSize / Math.min(sw, sh)));
    const dw = Math.round(sw * scale);
    const dh = Math.round(sh * scale);
    const padX = Math.round(dw * padRatio);
    const padY = Math.round(dh * padRatio);

    const canvas = document.createElement('canvas');
    canvas.width = dw + padX * 2;
    canvas.height = dh + padY * 2;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    // Neutral bright backdrop matching backlit Kaggle background when padding
    ctx.fillStyle = '#E5E7EB';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(element, sx, sy, sw, sh, padX, padY, dw, dh);

    if (opts?.gamma && opts.gamma > 0 && opts.gamma !== 1) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imgData.data;
      const lut = new Uint8ClampedArray(256);
      for (let i = 0; i < 256; i++) {
        lut[i] = Math.round(255 * Math.pow(i / 255, opts.gamma));
      }
      for (let i = 0; i < data.length; i += 4) {
        data[i] = lut[data[i]];
        data[i + 1] = lut[data[i + 1]];
        data[i + 2] = lut[data[i + 2]];
      }
      ctx.putImageData(imgData, 0, 0);
    }

    return {
      canvas,
      sx,
      sy,
      sw,
      sh,
      dx: padX,
      dy: padY,
      dw,
      dh,
    };
  }

  public async detectImage(
    element: HTMLImageElement | HTMLCanvasElement
  ): Promise<HandDetectionResult | null> {
    await this.ensureReady();

    const width =
      element instanceof HTMLImageElement
        ? element.naturalWidth || element.width
        : element.width;
    const height =
      element instanceof HTMLImageElement
        ? element.naturalHeight || element.height
        : element.height;
    const aspectRatio = width > 0 && height > 0 ? width / height : 1.0;

    let landmarker = await this.ensureImageLandmarker();
    if (!landmarker && this.handLandmarker) {
      try {
        await this.ensureRunningMode('IMAGE');
        landmarker = this.handLandmarker;
      } catch {
        landmarker = null;
      }
    }

    if (landmarker && width > 0 && height > 0) {
      try {
        let results = landmarker.detect(element);
        let activeTransform: {
          cw: number;
          ch: number;
          sx: number;
          sy: number;
          sw: number;
          sh: number;
          dx: number;
          dy: number;
          dw: number;
          dh: number;
        } | null = null;

        const retryPasses: Array<{
          minSize: number;
          cropInset: number;
          padRatio: number;
          gamma?: number;
        }> = [
          // Pass 2: Clean upscaled 480px canvas
          { minSize: 480, cropInset: 0, padRatio: 0 },
          // Pass 3: Strip 4% blue Kaggle border + shadow-lift gamma LUT (lifts dark fist details)
          { minSize: 480, cropInset: 0.04, padRatio: 0, gamma: 0.42 },
          // Pass 4: Stronger shadow-lift + 14% padding for palm-box wrist margin
          { minSize: 480, cropInset: 0.04, padRatio: 0.14, gamma: 0.30 },
          // Pass 5: Ultra shadow-lift + 22% padding for severely backlit silhouettes
          { minSize: 480, cropInset: 0.04, padRatio: 0.22, gamma: 0.24 },
        ];

        for (const pass of retryPasses) {
          if (results.landmarks && results.landmarks.length > 0) break;
          const rendered = this.renderEnhancedCanvas(element, width, height, pass);
          if (!rendered) continue;
          const nextRes = landmarker.detect(rendered.canvas);
          if (nextRes.landmarks && nextRes.landmarks.length > 0) {
            results = nextRes;
            activeTransform = {
              cw: rendered.canvas.width,
              ch: rendered.canvas.height,
              sx: rendered.sx,
              sy: rendered.sy,
              sw: rendered.sw,
              sh: rendered.sh,
              dx: rendered.dx,
              dy: rendered.dy,
              dw: rendered.dw,
              dh: rendered.dh,
            };
          }
        }

        if (results.landmarks && results.landmarks.length > 0) {
          const landmarks: Landmark[] = results.landmarks[0].map((pt) => {
            if (!activeTransform) {
              return { x: pt.x, y: pt.y, z: pt.z || 0 };
            }
            const { cw, ch, sx, sy, sw, sh, dx, dy, dw, dh } = activeTransform;
            const px = pt.x * cw;
            const py = pt.y * ch;
            const rx = (px - dx) / dw;
            const ry = (py - dy) / dh;
            return {
              x: (sx + rx * sw) / width,
              y: (sy + ry * sh) / height,
              z: (pt.z || 0) * (cw / dw) * (sw / width),
            };
          });
          const handMeta = results.handednesses?.[0]?.[0];
          const handedness =
            handMeta?.categoryName === 'Left' || handMeta?.categoryName === 'Right'
              ? handMeta.categoryName
              : 'Right';
          const score = typeof handMeta?.score === 'number' ? handMeta.score : 0.98;
          return {
            landmarks,
            handedness,
            score,
            sourceType: 'image',
            aspectRatio,
            mirrorX: false,
          };
        }
      } catch (err) {
        console.warn('MediaPipe Tasks detectImage error:', err);
      }
    }

    if (!this.legacyHands) return null;

    return new Promise((resolve) => {
      let resolved = false;

      const singleResultHandler = (results: any) => {
        if (resolved) return;
        resolved = true;

        this.legacyHands.onResults((res: any) => {
          if (this.callback) {
            const latency = performance.now() - this.lastFrameTime;
            this.lastLatency = Math.max(0.1, Number(latency.toFixed(1)));
            const vidAspect =
              this.videoElement && this.videoElement.videoHeight > 0
                ? this.videoElement.videoWidth / this.videoElement.videoHeight
                : 4 / 3;
            if (res.multiHandLandmarks && res.multiHandLandmarks.length > 0) {
              const raw = res.multiHandLandmarks[0];
              const landmarks: Landmark[] = raw.map((pt: any) => ({
                x: pt.x,
                y: pt.y,
                z: pt.z || 0,
              }));
              const handedness =
                res.multiHandedness && res.multiHandedness[0]
                  ? res.multiHandedness[0].label
                  : 'Right';
              const score =
                res.multiHandedness && res.multiHandedness[0]
                  ? res.multiHandedness[0].score
                  : 0.95;
              this.callback(
                { landmarks, handedness, score, sourceType: 'webcam', aspectRatio: vidAspect },
                this.lastLatency
              );
            } else {
              this.callback(null, this.lastLatency);
            }
          }
        });

        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          const raw = results.multiHandLandmarks[0];
          const landmarks: Landmark[] = raw.map((pt: any) => ({
            x: pt.x,
            y: pt.y,
            z: pt.z || 0,
          }));
          const handedness =
            results.multiHandedness && results.multiHandedness[0]
              ? results.multiHandedness[0].label
              : 'Right';
          const score =
            results.multiHandedness && results.multiHandedness[0]
              ? results.multiHandedness[0].score
              : 0.98;
          resolve({
            landmarks,
            handedness,
            score,
            sourceType: 'image',
            aspectRatio,
            mirrorX: false,
          });
        } else {
          resolve(null);
        }
      };

      this.legacyHands.onResults(singleResultHandler);
      this.legacyHands.send({ image: element }).catch(() => {
        if (!resolved) {
          resolved = true;
          resolve(null);
        }
      });

      setTimeout(() => {
        if (!resolved) {
          resolved = true;
          resolve(null);
        }
      }, 3500);
    });
  }

  public getFps(): number {
    return this.currentFps;
  }

  public getLatency(): number {
    return this.lastLatency;
  }

  public getDelegate(): MediaPipeDelegateType {
    return this.activeDelegate;
  }

  public getEngineName(): string {
    return this.engineName;
  }

  public isReady(): boolean {
    return this.isModelLoaded;
  }

  public isCameraActive(): boolean {
    return this.isProcessing && !!this.stream;
  }
}

export const handDetector = new HandDetectorService();

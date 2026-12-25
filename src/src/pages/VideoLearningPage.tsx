import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  SkipBack,
  SkipForward,
  Repeat,
  Maximize2,
  Minimize2,
  Captions,
  Gauge,
  Film,
  Upload,
  BookOpen,
  Hand,
  Sparkles,
  AlertTriangle,
  Clock,
  CheckCircle2,
  PlaySquare,
} from 'lucide-react';
import {
  VIDEO_LEARNING_SESSIONS,
  VideoLearningSession,
  VideoSignSegment,
  formatVideoTime,
} from '../services/videoLearningService';

type PlayerMode = 'guided' | 'local_video';

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2] as const;

export const VideoLearningPage: React.FC = () => {
  const [playerMode, setPlayerMode] = useState<PlayerMode>('guided');
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    VIDEO_LEARNING_SESSIONS[0].id
  );

  // Guided player state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [showSubtitles, setShowSubtitles] = useState<boolean>(true);
  const [repeatLetter, setRepeatLetter] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isTheaterExpanded, setIsTheaterExpanded] = useState<boolean>(false);
  const [fullscreenNotice, setFullscreenNotice] = useState<string | null>(null);

  // Local MP4/WebM mode state
  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [localVideoName, setLocalVideoName] = useState<string>('');
  const [localDurationSec, setLocalDurationSec] = useState<number>(0);
  const [localCurrentSec, setLocalCurrentSec] = useState<number>(0);
  const [localPlaying, setLocalPlaying] = useState<boolean>(false);
  const [localRepeatEnabled, setLocalRepeatEnabled] = useState<boolean>(false);
  const [localLoopStartSec, setLocalLoopStartSec] = useState<number>(0);
  const [localLoopEndSec, setLocalLoopEndSec] = useState<number>(5);
  const [localSubtitleText, setLocalSubtitleText] = useState<string>(
    'Demonstrating target ASL handshape — watch thumb placement and palm orientation.'
  );
  const [localDescriptionText, setLocalDescriptionText] = useState<string>(
    'Upload any ASL tutorial video (.mp4, .webm, .mov) to inspect it frame-by-frame with variable speed, closed captions, fullscreen mode, and custom A-B sign loop points.'
  );

  // Refs
  const playerContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const lastFrameTsRef = useRef<number | null>(null);
  const [, setImageCacheTick] = useState<number>(0);

  const session: VideoLearningSession = useMemo(
    () =>
      VIDEO_LEARNING_SESSIONS.find((s) => s.id === selectedSessionId) ||
      VIDEO_LEARNING_SESSIONS[0],
    [selectedSessionId]
  );

  // Active segment based on currentTimeSec
  const activeSegment: VideoSignSegment = useMemo(() => {
    const found = session.segments.find(
      (seg) => currentTimeSec >= seg.startSec && currentTimeSec < seg.endSec
    );
    return found || session.segments[session.segments.length - 1];
  }, [session.segments, currentTimeSec]);

  // Active subtitle cue inside active segment
  const activeSubtitle = useMemo(() => {
    const cue = activeSegment.subtitles.find(
      (c) => currentTimeSec >= c.startSec && currentTimeSec < c.endSec
    );
    return (
      cue ||
      activeSegment.subtitles[activeSegment.subtitles.length - 1] || {
        startSec: activeSegment.startSec,
        endSec: activeSegment.endSec,
        text: activeSegment.guide.learningTips,
      }
    );
  }, [activeSegment, currentTimeSec]);

  // Preload sign images for smooth zero-flicker playback
  useEffect(() => {
    let cancelled = false;
    session.segments.forEach((seg) => {
      const urls = [seg.guide.sampleImages[0], seg.guide.testImage].filter(Boolean);
      urls.forEach((url) => {
        if (!imageCacheRef.current.has(url)) {
          const img = new Image();
          img.onload = () => {
            if (!cancelled) {
              setImageCacheTick((t) => (t + 1) % 10000);
            }
          };
          img.src = url;
          imageCacheRef.current.set(url, img);
        }
      });
    });
    return () => {
      cancelled = true;
    };
  }, [session]);

  // Cleanup local object URL on unmount / change
  useEffect(() => {
    return () => {
      if (localVideoUrl) {
        URL.revokeObjectURL(localVideoUrl);
      }
    };
  }, [localVideoUrl]);

  // Listen to native fullscreenchange
  useEffect(() => {
    const handleFsChange = () => {
      const fsActive = Boolean(document.fullscreenElement);
      setIsFullscreen(fsActive);
      if (fsActive) {
        setIsTheaterExpanded(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  // Select a new session cleanly
  const handleSelectSession = useCallback((nextSessionId: string) => {
    setSelectedSessionId(nextSessionId);
    setPlayerMode('guided');
    setIsPlaying(false);
    setCurrentTimeSec(0);
    setRepeatLetter(null);
    lastFrameTsRef.current = null;
  }, []);

  // Jump to a specific sign segment
  const jumpToSegment = useCallback(
    (seg: VideoSignSegment, autoPlay = true) => {
      setPlayerMode('guided');
      setCurrentTimeSec(seg.startSec);
      lastFrameTsRef.current = null;
      if (repeatLetter && repeatLetter !== seg.letter) {
        setRepeatLetter(seg.letter);
      }
      if (autoPlay) {
        setIsPlaying(true);
      }
    },
    [repeatLetter]
  );

  // Toggle repeat for a particular sign
  const toggleRepeatSign = useCallback(
    (letter?: string) => {
      const targetLetter = letter || activeSegment.letter;
      const targetSeg =
        session.segments.find((s) => s.letter === targetLetter) || activeSegment;

      if (repeatLetter === targetLetter) {
        setRepeatLetter(null);
      } else {
        setRepeatLetter(targetLetter);
        setCurrentTimeSec(targetSeg.startSec);
        lastFrameTsRef.current = null;
        setIsPlaying(true);
      }
    },
    [activeSegment, repeatLetter, session.segments]
  );

  // Replay session or repeated sign
  const handleReplay = useCallback(() => {
    if (playerMode === 'local_video' && videoRef.current) {
      const startAt = localRepeatEnabled ? localLoopStartSec : 0;
      videoRef.current.currentTime = startAt;
      setLocalCurrentSec(startAt);
      videoRef.current.play().catch(() => {});
      setLocalPlaying(true);
      return;
    }

    if (repeatLetter) {
      const seg = session.segments.find((s) => s.letter === repeatLetter);
      setCurrentTimeSec(seg ? seg.startSec : 0);
    } else {
      setCurrentTimeSec(0);
    }
    lastFrameTsRef.current = null;
    setIsPlaying(true);
  }, [localLoopStartSec, localRepeatEnabled, playerMode, repeatLetter, session.segments]);

  // Play / Pause toggle
  const handleTogglePlay = useCallback(() => {
    if (playerMode === 'local_video' && videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play().catch(() => {});
        setLocalPlaying(true);
      } else {
        videoRef.current.pause();
        setLocalPlaying(false);
      }
      return;
    }

    setIsPlaying((prev) => {
      if (!prev && currentTimeSec >= session.totalDurationSec - 0.05 && !repeatLetter) {
        setCurrentTimeSec(0);
      }
      lastFrameTsRef.current = null;
      return !prev;
    });
  }, [currentTimeSec, playerMode, repeatLetter, session.totalDurationSec]);

  // Previous / Next sign controls
  const handlePrevSign = useCallback(() => {
    const idx = session.segments.findIndex((s) => s.letter === activeSegment.letter);
    const prevIdx = idx > 0 ? idx - 1 : 0;
    jumpToSegment(session.segments[prevIdx], isPlaying);
  }, [activeSegment.letter, isPlaying, jumpToSegment, session.segments]);

  const handleNextSign = useCallback(() => {
    const idx = session.segments.findIndex((s) => s.letter === activeSegment.letter);
    const nextIdx = idx < session.segments.length - 1 ? idx + 1 : session.segments.length - 1;
    jumpToSegment(session.segments[nextIdx], isPlaying);
  }, [activeSegment.letter, isPlaying, jumpToSegment, session.segments]);

  // Fullscreen toggle with safe iFrame fallback
  const handleToggleFullscreen = useCallback(async () => {
    setFullscreenNotice(null);
    const el = playerContainerRef.current;
    if (!el) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (el.requestFullscreen) {
        await el.requestFullscreen();
      } else {
        setIsTheaterExpanded((v) => !v);
      }
    } catch {
      // Embedded iFrame or browser blocked native fullscreen -> toggle expanded theater view cleanly
      setIsTheaterExpanded((v) => !v);
      setFullscreenNotice('Expanded theater view toggled (browser iFrame restricted native fullscreen).');
    }
  }, []);

  // Sync HTML5 video playbackRate
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackSpeed;
    }
  }, [playbackSpeed, localVideoUrl]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowRight' && playerMode === 'guided') {
        e.preventDefault();
        handleNextSign();
      } else if (e.code === 'ArrowLeft' && playerMode === 'guided') {
        e.preventDefault();
        handlePrevSign();
      } else if (e.key.toLowerCase() === 'c') {
        setShowSubtitles((s) => !s);
      } else if (e.key.toLowerCase() === 'r') {
        if (playerMode === 'guided') {
          toggleRepeatSign();
        }
      } else if (e.key.toLowerCase() === 'f') {
        handleToggleFullscreen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleNextSign,
    handlePrevSign,
    handleToggleFullscreen,
    handleTogglePlay,
    playerMode,
    toggleRepeatSign,
  ]);

  // Guided player animation clock (60fps via requestAnimationFrame)
  useEffect(() => {
    if (playerMode !== 'guided' || !isPlaying) {
      lastFrameTsRef.current = null;
      return;
    }

    let rafId = 0;
    const repeatSeg = repeatLetter
      ? session.segments.find((s) => s.letter === repeatLetter) || null
      : null;

    const tick = (now: number) => {
      if (lastFrameTsRef.current === null) {
        lastFrameTsRef.current = now;
      }
      const dtSec = Math.min(0.1, (now - lastFrameTsRef.current) / 1000);
      lastFrameTsRef.current = now;

      setCurrentTimeSec((prev) => {
        const next = prev + dtSec * playbackSpeed;

        if (repeatSeg) {
          if (next >= repeatSeg.endSec) {
            return repeatSeg.startSec;
          }
          if (next < repeatSeg.startSec) {
            return repeatSeg.startSec;
          }
          return next;
        }

        if (next >= session.totalDurationSec) {
          setIsPlaying(false);
          return session.totalDurationSec;
        }
        return next;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed, playerMode, repeatLetter, session.segments, session.totalDurationSec]);

  // Render the Guided HD Video Canvas frame (1280 x 720)
  useEffect(() => {
    if (playerMode !== 'guided') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const seg = activeSegment;
    const segElapsed = Math.max(0, Math.min(seg.durationSec, currentTimeSec - seg.startSec));
    const segProgress = seg.durationSec > 0 ? segElapsed / seg.durationSec : 0;

    // Background gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#050814');
    bgGrad.addColorStop(0.55, '#0B1328');
    bgGrad.addColorStop(1, '#091122');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle studio grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Top studio header inside video frame
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.fillRect(36, 28, W - 72, 54);
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(36, 28, W - 72, 54);

    ctx.fillStyle = '#38BDF8';
    ctx.font = 'bold 16px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText('SIGNOVA VIDEO STUDIO', 56, 61);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    const chapterLabel = `Chapter ${
      session.segments.findIndex((s) => s.letter === seg.letter) + 1
    } of ${session.segments.length}  •  ${session.category}`;
    ctx.fillText(chapterLabel, 290, 61);

    if (repeatLetter === seg.letter) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      ctx.fillRect(W - 265, 39, 210, 32);
      ctx.strokeStyle = '#10B981';
      ctx.strokeRect(W - 265, 39, 210, 32);
      ctx.fillStyle = '#34D399';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText(`LOOPING SIGN '${seg.letter}'`, W - 245, 60);
    }

    // Left Visual Stage Card: Kaggle Sample / Test Photo + Motion Trajectory
    const cardX = 36;
    const cardY = 104;
    const cardW = 540;
    const cardH = 470;

    ctx.fillStyle = '#0F172A';
    ctx.fillRect(cardX, cardY, cardW, cardH);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.3)';
    ctx.lineWidth = 2;
    ctx.strokeRect(cardX, cardY, cardW, cardH);

    // Choose sample photo vs test photo mid-segment so learner sees two real angles
    const primaryUrl = seg.guide.sampleImages[0];
    const secondaryUrl = seg.guide.testImage;
    const activePhotoUrl = segProgress < 0.55 ? primaryUrl : secondaryUrl || primaryUrl;
    const imgObj =
      (activePhotoUrl && imageCacheRef.current.get(activePhotoUrl)) ||
      (primaryUrl && imageCacheRef.current.get(primaryUrl));

    if (imgObj && imgObj.complete && imgObj.naturalWidth > 0) {
      const pad = 18;
      const boxW = cardW - pad * 2;
      const boxH = cardH - pad * 2;
      const scale = Math.min(boxW / imgObj.naturalWidth, boxH / imgObj.naturalHeight);
      const drawW = imgObj.naturalWidth * scale;
      const drawH = imgObj.naturalHeight * scale;
      const drawX = cardX + (cardW - drawW) / 2;
      const drawY = cardY + (cardH - drawH) / 2;
      ctx.drawImage(imgObj, drawX, drawY, drawW, drawH);
    } else {
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 140px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(seg.letter, cardX + cardW / 2, cardY + cardH / 2 + 45);
      ctx.textAlign = 'left';
    }

    // Dynamic motion trajectory overlay for J and Z
    if (seg.letter === 'J' || seg.letter === 'Z') {
      ctx.save();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.fillRect(cardX + 18, cardY + cardH - 130, cardW - 36, 112);
      ctx.strokeStyle = '#A855F7';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(cardX + 18, cardY + cardH - 130, cardW - 36, 112);

      ctx.fillStyle = '#E9D5FF';
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText(
        seg.letter === 'J'
          ? 'TEMPORAL MOTION PATH: PINKY J-HOOK'
          : 'TEMPORAL MOTION PATH: INDEX Z-ZIGZAG',
        cardX + 34,
        cardY + cardH - 104
      );

      const traceT = (segProgress * 2.5) % 1;
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
      ctx.beginPath();

      let dotX = cardX + 110;
      let dotY = cardY + cardH - 76;

      if (seg.letter === 'J') {
        const startX = cardX + 250;
        const startY = cardY + cardH - 86;
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX, startY + 34);
        ctx.arc(startX - 28, startY + 34, 28, 0, Math.PI, false);
        ctx.stroke();

        if (traceT < 0.45) {
          const u = traceT / 0.45;
          dotX = startX;
          dotY = startY + u * 34;
        } else {
          const u = (traceT - 0.45) / 0.55;
          const ang = u * Math.PI;
          dotX = startX - 28 + Math.cos(ang) * 28;
          dotY = startY + 34 + Math.sin(ang) * 28;
        }
      } else {
        const x0 = cardX + 150;
        const x1 = cardX + 310;
        const y0 = cardY + cardH - 82;
        const y1 = cardY + cardH - 36;
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y0);
        ctx.lineTo(x0, y1);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        if (traceT < 0.33) {
          const u = traceT / 0.33;
          dotX = x0 + (x1 - x0) * u;
          dotY = y0;
        } else if (traceT < 0.67) {
          const u = (traceT - 0.33) / 0.34;
          dotX = x1 - (x1 - x0) * u;
          dotY = y0 + (y1 - y0) * u;
        } else {
          const u = (traceT - 0.67) / 0.33;
          dotX = x0 + (x1 - x0) * u;
          dotY = y1;
        }
      }

      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Photo angle tag
    ctx.fillStyle = 'rgba(11, 16, 32, 0.84)';
    ctx.fillRect(cardX + 16, cardY + 16, 175, 30);
    ctx.fillStyle = '#E2E8F0';
    ctx.font = 'bold 12px ui-monospace, monospace';
    ctx.fillText(
      segProgress < 0.55 ? 'DATASET SAMPLE VIEW' : 'TEST REFERENCE VIEW',
      cardX + 28,
      cardY + 36
    );

    // Right Instructional Panel inside video frame
    const infoX = 604;
    const infoY = 104;
    const infoW = W - infoX - 36;
    const infoH = 470;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(infoX, infoY, infoW, infoH);
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(infoX, infoY, infoW, infoH);

    // Huge Letter Badge
    ctx.fillStyle = 'rgba(37, 99, 235, 0.18)';
    ctx.fillRect(infoX + 24, infoY + 24, 112, 112);
    ctx.strokeStyle = '#3B82F6';
    ctx.lineWidth = 2;
    ctx.strokeRect(infoX + 24, infoY + 24, 112, 112);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(seg.letter, infoX + 80, infoY + 104);
    ctx.textAlign = 'left';

    // Letter Metadata
    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(`ASL Letter "${seg.letter}"`, infoX + 156, infoY + 60);

    ctx.fillStyle = seg.guide.signType === 'Static' ? '#38BDF8' : '#C084FC';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(
      `${seg.guide.signType.toUpperCase()}  •  ${seg.guide.modelUsed.toUpperCase()}`,
      infoX + 156,
      infoY + 90
    );

    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`Difficulty: ${seg.guide.difficulty}`, infoX + 156, infoY + 118);

    // 3 Guided Steps Breakdown with Active Highlight
    const stepIndex = segElapsed < 3.2 ? 0 : segElapsed < 6.8 ? 1 : 2;
    const steps = [
      {
        title: 'STEP 1 • PALM & WRIST ORIENTATION',
        body: seg.guide.palmOrientation,
      },
      {
        title: 'STEP 2 • THUMB & FINGER POSITION',
        body: `Thumb: ${seg.guide.fingerPositions.thumb} Index: ${seg.guide.fingerPositions.index}`,
      },
      {
        title: 'STEP 3 • PRECISION LEARNING TIP',
        body: seg.guide.learningTips,
      },
    ];

    const wrapLines = (text: string, maxWidth: number, font: string): string[] => {
      ctx.font = font;
      const words = text.split(' ');
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxWidth && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);
      return lines.slice(0, 3);
    };

    let cursorY = infoY + 162;
    steps.forEach((step, idx) => {
      const isCurrentStep = idx === stepIndex;
      const boxHeight = 86;

      ctx.fillStyle = isCurrentStep
        ? 'rgba(56, 189, 248, 0.14)'
        : 'rgba(15, 23, 42, 0.65)';
      ctx.fillRect(infoX + 24, cursorY, infoW - 48, boxHeight);
      ctx.strokeStyle = isCurrentStep ? '#38BDF8' : 'rgba(51, 65, 85, 0.7)';
      ctx.lineWidth = isCurrentStep ? 2 : 1;
      ctx.strokeRect(infoX + 24, cursorY, infoW - 48, boxHeight);

      ctx.fillStyle = isCurrentStep ? '#38BDF8' : '#64748B';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.fillText(step.title, infoX + 38, cursorY + 23);

      const lines = wrapLines(
        step.body,
        infoW - 76,
        '500 14px system-ui, -apple-system, sans-serif'
      );
      ctx.fillStyle = isCurrentStep ? '#F1F5F9' : '#94A3B8';
      lines.forEach((line, li) => {
        ctx.fillText(line, infoX + 38, cursorY + 46 + li * 18);
      });

      cursorY += boxHeight + 12;
    });

    // Bottom Sign Progress Bar inside video frame
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(36, H - 30, W - 72, 6);
    ctx.fillStyle = repeatLetter === seg.letter ? '#10B981' : '#38BDF8';
    ctx.fillRect(36, H - 30, (W - 72) * segProgress, 6);
  }, [activeSegment, currentTimeSec, playerMode, repeatLetter, session]);

  // Handle local video file upload
  const handleLocalFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localVideoUrl) {
      URL.revokeObjectURL(localVideoUrl);
    }
    const url = URL.createObjectURL(file);
    setLocalVideoUrl(url);
    setLocalVideoName(file.name);
    setLocalCurrentSec(0);
    setLocalLoopStartSec(0);
    setLocalLoopEndSec(5);
    setLocalRepeatEnabled(false);
    setLocalPlaying(false);
    setPlayerMode('local_video');
  };

  // Enforce local video A-B sign loop
  const handleLocalTimeUpdate = () => {
    const v = videoRef.current;
    if (!v) return;
    const t = v.currentTime;
    setLocalCurrentSec(t);
    if (localRepeatEnabled && localLoopEndSec > localLoopStartSec + 0.2) {
      if (t >= localLoopEndSec || t < localLoopStartSec - 0.1) {
        v.currentTime = localLoopStartSec;
      }
    }
  };

  const progressPct =
    session.totalDurationSec > 0
      ? Math.min(100, Math.max(0, (currentTimeSec / session.totalDurationSec) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-[#151E33] border border-slate-800 rounded-2xl p-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <PlaySquare className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight">
                Video Learning Sessions
              </h2>
              <p className="text-xs text-slate-400">
                Embedded ASL Video Player • Play, Pause, Replay, Speed Control, Fullscreen, Captions & Single-Sign Loop
              </p>
            </div>
          </div>
        </div>

        {/* Mode Switcher: Guided Video Lessons vs Local MP4/WebM File */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setPlayerMode('guided')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
              playerMode === 'guided'
                ? 'bg-blue-600/20 border-blue-500/40 text-blue-300'
                : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Film className="w-4 h-4" />
            <span>Guided ASL Video Lessons</span>
          </button>

          <button
            onClick={() => setPlayerMode('local_video')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 border transition-all ${
              playerMode === 'local_video'
                ? 'bg-purple-600/20 border-purple-500/40 text-purple-300'
                : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Local Video (.mp4 / .webm)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime,video/*"
            onChange={handleLocalFileSelected}
            className="hidden"
          />
        </div>
      </div>

      {/* Main Theater Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left / Center Player + Descriptions */}
        <div
          className={`${
            isTheaterExpanded ? 'xl:col-span-12' : 'xl:col-span-8'
          } space-y-5`}
        >
          {/* Embedded Video Player Container (fullscreen target) */}
          <div
            ref={playerContainerRef}
            className={`bg-[#050814] border border-slate-800 rounded-2xl overflow-hidden shadow-2xl flex flex-col ${
              isFullscreen ? 'w-screen h-screen rounded-none border-0' : ''
            }`}
          >
            {/* Video Stage */}
            <div className="relative w-full aspect-video bg-[#050814] flex items-center justify-center overflow-hidden">
              {playerMode === 'guided' ? (
                <>
                  <canvas
                    ref={canvasRef}
                    width={1280}
                    height={720}
                    onClick={handleTogglePlay}
                    className="w-full h-full object-contain cursor-pointer select-none"
                  />

                  {/* Center overlay play prompt when paused at start or end */}
                  {!isPlaying && (
                    <button
                      onClick={handleTogglePlay}
                      aria-label="Play video session"
                      className="absolute inset-0 m-auto w-20 h-20 rounded-full bg-blue-600/90 hover:bg-blue-500 text-white flex items-center justify-center shadow-2xl shadow-blue-600/40 border border-blue-300/40 transition-transform hover:scale-105"
                    >
                      <Play className="w-9 h-9 ml-1 fill-current" />
                    </button>
                  )}

                  {/* Active Repeat Sign Pill Overlay */}
                  {repeatLetter && (
                    <div className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5 backdrop-blur-sm">
                      <Repeat className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '4s' }} />
                      <span>Repeating Sign &apos;{repeatLetter}&apos;</span>
                    </div>
                  )}

                  {/* Synchronized Subtitles Overlay (CC) */}
                  {showSubtitles && (
                    <div className="absolute bottom-4 left-4 right-4 flex justify-center pointer-events-none">
                      <div className="max-w-3xl px-4 py-2 rounded-xl bg-black/80 border border-slate-700/80 text-center shadow-lg backdrop-blur-sm">
                        <p className="text-sm sm:text-base font-medium text-white leading-snug">
                          {activeSubtitle.text}
                        </p>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {localVideoUrl ? (
                    <>
                      <video
                        ref={videoRef}
                        src={localVideoUrl}
                        onClick={handleTogglePlay}
                        onLoadedMetadata={(e) => {
                          const dur = e.currentTarget.duration || 0;
                          setLocalDurationSec(dur);
                          setLocalLoopEndSec(Math.min(dur, 5));
                          e.currentTarget.playbackRate = playbackSpeed;
                        }}
                        onTimeUpdate={handleLocalTimeUpdate}
                        onPlay={() => setLocalPlaying(true)}
                        onPause={() => setLocalPlaying(false)}
                        onEnded={() => setLocalPlaying(false)}
                        className="w-full h-full object-contain cursor-pointer"
                      />

                      {localRepeatEnabled && (
                        <div className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-semibold flex items-center space-x-1.5 backdrop-blur-sm">
                          <Repeat className="w-3.5 h-3.5" />
                          <span>
                            Looping {formatVideoTime(localLoopStartSec)} –{' '}
                            {formatVideoTime(localLoopEndSec)}
                          </span>
                        </div>
                      )}

                      {showSubtitles && localSubtitleText.trim() && (
                        <div className="absolute bottom-4 left-4 right-4 flex justify-center pointer-events-none">
                          <div className="max-w-3xl px-4 py-2 rounded-xl bg-black/80 border border-slate-700/80 text-center backdrop-blur-sm">
                            <p className="text-sm sm:text-base font-medium text-white">
                              {localSubtitleText}
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="text-center p-8 space-y-4 max-w-md">
                      <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400">
                        <Upload className="w-8 h-8" />
                      </div>
                      <h3 className="text-lg font-bold text-white">
                        Load a Local ASL Video File
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        Select any <span className="text-slate-200 font-mono">.mp4</span>,{' '}
                        <span className="text-slate-200 font-mono">.webm</span>, or{' '}
                        <span className="text-slate-200 font-mono">.mov</span> video from your device to play with speed control, fullscreen, closed captions, and custom A–B sign loop points.
                      </p>
                      <button
                        onClick={() => fileInputRef.current?.click()}
                        className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold inline-flex items-center space-x-2 transition-colors"
                      >
                        <Upload className="w-4 h-4" />
                        <span>Choose Video File</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Embedded Video Controls Bar */}
            <div className="bg-[#0B1120] border-t border-slate-800 px-4 py-3 space-y-3">
              {/* Interactive Timeline Scrubber + Chapter Markers */}
              {playerMode === 'guided' ? (
                <div className="space-y-1.5">
                  <div className="relative h-2.5 bg-slate-800 rounded-full overflow-hidden">
                    {/* Highlight repeated segment range */}
                    {repeatLetter &&
                      (() => {
                        const rSeg = session.segments.find((s) => s.letter === repeatLetter);
                        if (!rSeg || session.totalDurationSec <= 0) return null;
                        const leftPct = (rSeg.startSec / session.totalDurationSec) * 100;
                        const widthPct = (rSeg.durationSec / session.totalDurationSec) * 100;
                        return (
                          <div
                            className="absolute top-0 bottom-0 bg-emerald-500/35"
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          />
                        );
                      })()}

                    {/* Playback progress fill */}
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-75"
                      style={{ width: `${progressPct}%` }}
                    />

                    {/* Invisible range slider on top for smooth scrubbing */}
                    <input
                      type="range"
                      min={0}
                      max={session.totalDurationSec}
                      step={0.1}
                      value={currentTimeSec}
                      aria-label="Seek video timeline"
                      onChange={(e) => {
                        const nextTime = parseFloat(e.target.value);
                        setCurrentTimeSec(nextTime);
                        lastFrameTsRef.current = null;
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </div>

                  {/* Clickable Sign Chapter Pills along the bar */}
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {session.segments.map((seg) => {
                      const isCurrent = activeSegment.letter === seg.letter;
                      const isLooped = repeatLetter === seg.letter;
                      return (
                        <button
                          key={seg.letter}
                          onClick={() => jumpToSegment(seg, true)}
                          title={`Jump to Sign '${seg.letter}' (${formatVideoTime(seg.startSec)})`}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold font-mono transition-all border ${
                            isLooped
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                              : isCurrent
                              ? 'bg-blue-600 border-blue-400 text-white'
                              : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600'
                          }`}
                        >
                          {seg.letter}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-3">
                  <span className="text-[11px] font-mono text-slate-400 w-12">
                    {formatVideoTime(localCurrentSec)}
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(1, localDurationSec)}
                    step={0.1}
                    value={localCurrentSec}
                    disabled={!localVideoUrl}
                    aria-label="Seek local video timeline"
                    onChange={(e) => {
                      const nextTime = parseFloat(e.target.value);
                      setLocalCurrentSec(nextTime);
                      if (videoRef.current) {
                        videoRef.current.currentTime = nextTime;
                      }
                    }}
                    className="flex-1 accent-purple-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-mono text-slate-400 w-12 text-right">
                    {formatVideoTime(localDurationSec)}
                  </span>
                </div>
              )}

              {/* Control Buttons Row */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {/* Left transport controls */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleTogglePlay}
                    disabled={playerMode === 'local_video' && !localVideoUrl}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                  >
                    {(playerMode === 'guided' ? isPlaying : localPlaying) ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>Play</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={handleReplay}
                    disabled={playerMode === 'local_video' && !localVideoUrl}
                    title="Replay video"
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Replay</span>
                  </button>

                  {playerMode === 'guided' && (
                    <>
                      <button
                        onClick={handlePrevSign}
                        title="Previous sign (Left Arrow)"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                      >
                        <SkipBack className="w-4 h-4" />
                      </button>

                      <button
                        onClick={handleNextSign}
                        title="Next sign (Right Arrow)"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                      >
                        <SkipForward className="w-4 h-4" />
                      </button>

                      <span className="text-xs font-mono text-slate-300 px-2">
                        {formatVideoTime(currentTimeSec)} /{' '}
                        {formatVideoTime(session.totalDurationSec)}
                      </span>
                    </>
                  )}

                  {playerMode === 'local_video' && (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-purple-600/20 border border-purple-500/40 text-purple-300 hover:bg-purple-600/30 text-xs font-semibold flex items-center space-x-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{localVideoName ? 'Change Video' : 'Load Video'}</span>
                    </button>
                  )}
                </div>

                {/* Right utility controls: Repeat Sign, Speed, Subtitles, Fullscreen */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Repeat Particular Sign Toggle */}
                  {playerMode === 'guided' ? (
                    <button
                      onClick={() => toggleRepeatSign(activeSegment.letter)}
                      title="Loop only the active sign (Shortcut: R)"
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
                        repeatLetter
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>
                        {repeatLetter
                          ? `Looping '${repeatLetter}' (On)`
                          : `Repeat Sign '${activeSegment.letter}'`}
                      </span>
                    </button>
                  ) : (
                    <button
                      onClick={() => setLocalRepeatEnabled((v) => !v)}
                      disabled={!localVideoUrl}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all disabled:opacity-40 ${
                        localRepeatEnabled
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>{localRepeatEnabled ? 'A–B Loop On' : 'Repeat Segment'}</span>
                    </button>
                  )}

                  {/* Playback Speed Control */}
                  <div className="flex items-center space-x-1 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                    <select
                      value={playbackSpeed}
                      onChange={(e) => setPlaybackSpeed(parseFloat(e.target.value))}
                      aria-label="Playback speed"
                      className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
                    >
                      {PLAYBACK_SPEEDS.map((spd) => (
                        <option key={spd} value={spd} className="bg-[#0B1020] text-white">
                          {spd}x Speed
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Subtitles Toggle (CC) */}
                  <button
                    onClick={() => setShowSubtitles((s) => !s)}
                    title="Toggle Subtitles (Shortcut: C)"
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
                      showSubtitles
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                        : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Captions className="w-4 h-4" />
                    <span>CC</span>
                  </button>

                  {/* Fullscreen Viewing */}
                  <button
                    onClick={handleToggleFullscreen}
                    title="Toggle Fullscreen (Shortcut: F)"
                    className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center space-x-1.5 transition-colors"
                  >
                    {isFullscreen || isTheaterExpanded ? (
                      <>
                        <Minimize2 className="w-4 h-4" />
                        <span>Exit Full</span>
                      </>
                    ) : (
                      <>
                        <Maximize2 className="w-4 h-4" />
                        <span>Fullscreen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {fullscreenNotice && (
                <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-lg px-3 py-1.5">
                  {fullscreenNotice}
                </div>
              )}
            </div>
          </div>

          {/* Local Video Custom A-B Loop & Caption Controls (only in local_video mode) */}
          {playerMode === 'local_video' && (
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <Repeat className="w-4 h-4 text-emerald-400" />
                  <span>Repeat Particular Sign Segment & Custom Captions</span>
                </h3>
                {localVideoName && (
                  <span className="text-xs font-mono text-purple-300 bg-purple-500/10 border border-purple-500/30 px-2.5 py-1 rounded-lg">
                    {localVideoName}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Loop Start (sec)</span>
                    <button
                      onClick={() => setLocalLoopStartSec(Number(localCurrentSec.toFixed(1)))}
                      disabled={!localVideoUrl}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold disabled:opacity-40"
                    >
                      Set Current ({formatVideoTime(localCurrentSec)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={localLoopStartSec}
                    onChange={(e) => setLocalLoopStartSec(Math.max(0, Number(e.target.value)))}
                    className="w-full bg-[#151E33] border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white font-mono"
                  />
                </div>

                <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400 font-medium">Loop End (sec)</span>
                    <button
                      onClick={() => setLocalLoopEndSec(Number(localCurrentSec.toFixed(1)))}
                      disabled={!localVideoUrl}
                      className="text-cyan-400 hover:text-cyan-300 font-semibold disabled:opacity-40"
                    >
                      Set Current ({formatVideoTime(localCurrentSec)})
                    </button>
                  </div>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={localLoopEndSec}
                    onChange={(e) => setLocalLoopEndSec(Math.max(0.5, Number(e.target.value)))}
                    className="w-full bg-[#151E33] border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">
                    Video Subtitle Overlay Text
                  </label>
                  <input
                    type="text"
                    value={localSubtitleText}
                    onChange={(e) => setLocalSubtitleText(e.target.value)}
                    className="w-full bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400">
                    Session Description Notes
                  </label>
                  <input
                    type="text"
                    value={localDescriptionText}
                    onChange={(e) => setLocalDescriptionText(e.target.value)}
                    className="w-full bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-100"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Session Description & Active Sign Anatomy Breakdown */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 border-b border-slate-800 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-blue-500/15 text-blue-300 border border-blue-500/30">
                    {session.level}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-300">
                    {session.category}
                  </span>
                  <span className="text-xs text-slate-400 flex items-center space-x-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {formatVideoTime(session.totalDurationSec)} • {session.segments.length}{' '}
                      Signs
                    </span>
                  </span>
                </div>
                <h3 className="text-lg font-bold text-white">{session.title}</h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {playerMode === 'guided' ? session.description : localDescriptionText}
                </p>
              </div>
            </div>

            {/* Active Sign Description Breakdown */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600/30 to-cyan-500/20 border border-blue-500/40 flex items-center justify-center text-2xl font-extrabold text-white">
                    {activeSegment.letter}
                  </div>
                  <div>
                    <h4 className="text-base font-bold text-white flex items-center space-x-2">
                      <span>Now Playing: Sign &ldquo;{activeSegment.letter}&rdquo;</span>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                          activeSegment.guide.signType === 'Static'
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            : 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                        }`}
                      >
                        {activeSegment.guide.signType}
                      </span>
                    </h4>
                    <p className="text-xs text-slate-400">
                      {activeSegment.guide.palmOrientation}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => toggleRepeatSign(activeSegment.letter)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 border transition-all ${
                    repeatLetter === activeSegment.letter
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-[#0B1020] border-slate-700 text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300'
                  }`}
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>
                    {repeatLetter === activeSegment.letter
                      ? `Stop Repeating '${activeSegment.letter}'`
                      : `Repeat Sign '${activeSegment.letter}' Only`}
                  </span>
                </button>
              </div>

              {/* 5-Finger Description Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                {(
                  [
                    ['Thumb', activeSegment.guide.fingerPositions.thumb],
                    ['Index', activeSegment.guide.fingerPositions.index],
                    ['Middle', activeSegment.guide.fingerPositions.middle],
                    ['Ring', activeSegment.guide.fingerPositions.ring],
                    ['Pinky', activeSegment.guide.fingerPositions.pinky],
                  ] as const
                ).map(([finger, desc]) => (
                  <div
                    key={finger}
                    className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 space-y-1"
                  >
                    <div className="text-[11px] font-bold text-cyan-400 uppercase tracking-wider flex items-center space-x-1">
                      <Hand className="w-3 h-3" />
                      <span>{finger}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>

              {/* Learning Tip & Confusable Warning */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="bg-blue-500/10 border border-blue-500/25 rounded-xl p-3.5 space-y-1">
                  <div className="text-xs font-bold text-blue-300 flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Technique Tip</span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {activeSegment.guide.learningTips}
                  </p>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/25 rounded-xl p-3.5 space-y-1">
                  <div className="text-xs font-bold text-amber-300 flex items-center space-x-1.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Watch Out For Similar Signs</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {activeSegment.guide.confusableWith.length > 0 ? (
                      activeSegment.guide.confusableWith.map((other) => (
                        <button
                          key={other}
                          onClick={() => {
                            const match = session.segments.find((s) => s.letter === other);
                            if (match) {
                              jumpToSegment(match, true);
                            } else {
                              handleSelectSession(VIDEO_LEARNING_SESSIONS[0].id);
                            }
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0B1020] border border-amber-500/30 text-amber-200 hover:bg-amber-500/20 text-xs font-bold font-mono transition-colors"
                        >
                          Compare &apos;{other}&apos;
                        </button>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400">
                        Distinct silhouette across A–Z test classes.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Session Library + Sign Chapter Repeat List + Synchronized Transcript */}
        <div
          className={`${
            isTheaterExpanded ? 'xl:col-span-12 grid grid-cols-1 lg:grid-cols-3 gap-6' : 'xl:col-span-4 space-y-5'
          }`}
        >
          {/* 1. Video Sessions Playlist */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <BookOpen className="w-4 h-4 text-blue-400" />
                <span>Video Learning Sessions</span>
              </h3>
              <span className="text-[11px] font-mono text-slate-400">
                {VIDEO_LEARNING_SESSIONS.length} Modules
              </span>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {VIDEO_LEARNING_SESSIONS.map((s) => {
                const isSelected = s.id === session.id;
                return (
                  <button
                    key={s.id}
                    onClick={() => handleSelectSession(s.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-all space-y-1 ${
                      isSelected
                        ? 'bg-blue-600/15 border-blue-500/40'
                        : 'bg-[#0B1020] border-slate-800/90 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-bold truncate ${
                          isSelected ? 'text-blue-300' : 'text-slate-200'
                        }`}
                      >
                        {s.title}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {formatVideoTime(s.totalDurationSec)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{s.level}</span>
                      <span>{s.segments.length} signs</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Repeat a Particular Sign / Chapter List */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Repeat className="w-4 h-4 text-emerald-400" />
                <span>Sign Chapters & Repeat</span>
              </h3>
              {repeatLetter && (
                <button
                  onClick={() => setRepeatLetter(null)}
                  className="text-[11px] font-semibold text-emerald-300 hover:underline"
                >
                  Clear Loop
                </button>
              )}
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {session.segments.map((seg) => {
                const isCurrent = activeSegment.letter === seg.letter;
                const isLooping = repeatLetter === seg.letter;
                return (
                  <div
                    key={seg.letter}
                    className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border transition-all ${
                      isCurrent
                        ? 'bg-blue-600/10 border-blue-500/40'
                        : 'bg-[#0B1020] border-slate-800/80'
                    }`}
                  >
                    <button
                      onClick={() => jumpToSegment(seg, true)}
                      className="flex items-center space-x-3 text-left flex-1 min-w-0"
                    >
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center font-extrabold text-sm shrink-0 ${
                          isCurrent
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-800 text-slate-200'
                        }`}
                      >
                        {seg.letter}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          Sign &ldquo;{seg.letter}&rdquo; ({seg.guide.signType})
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {formatVideoTime(seg.startSec)} – {formatVideoTime(seg.endSec)}
                        </div>
                      </div>
                    </button>

                    <button
                      onClick={() => toggleRepeatSign(seg.letter)}
                      title={`Repeat sign ${seg.letter}`}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center space-x-1 border shrink-0 transition-colors ${
                        isLooping
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'
                      }`}
                    >
                      <Repeat className="w-3 h-3" />
                      <span>{isLooping ? 'Looping' : 'Repeat'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Live Subtitle Script for Active Sign */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Captions className="w-4 h-4 text-cyan-400" />
                <span>Sign &ldquo;{activeSegment.letter}&rdquo; Subtitles & Script</span>
              </h3>
              <span className="text-[10px] font-mono text-cyan-400">
                {showSubtitles ? 'CC ON' : 'CC OFF'}
              </span>
            </div>

            <div className="space-y-2">
              {activeSegment.subtitles.map((cue, idx) => {
                const isCueActive =
                  currentTimeSec >= cue.startSec && currentTimeSec < cue.endSec;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      setPlayerMode('guided');
                      setCurrentTimeSec(cue.startSec);
                      lastFrameTsRef.current = null;
                      setIsPlaying(true);
                    }}
                    className={`w-full text-left p-2.5 rounded-xl border transition-all space-y-1 ${
                      isCueActive
                        ? 'bg-cyan-500/15 border-cyan-500/40'
                        : 'bg-[#0B1020] border-slate-800/80 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className={isCueActive ? 'text-cyan-300' : 'text-slate-500'}>
                        {formatVideoTime(cue.startSec)} → {formatVideoTime(cue.endSec)}
                      </span>
                      {isCueActive && (
                        <span className="flex items-center space-x-1 text-cyan-300">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Active</span>
                        </span>
                      )}
                    </div>
                    <p
                      className={`text-xs leading-relaxed ${
                        isCueActive ? 'text-white font-medium' : 'text-slate-400'
                      }`}
                    >
                      {cue.text}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

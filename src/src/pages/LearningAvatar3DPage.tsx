import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Box,
  RotateCcw,
  Eye,
  Bone,
  Hand,
  RefreshCw,
  FlipHorizontal,
  Camera,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  AvatarViewAngle,
  ThreeArticulatedHand,
} from '../components/ThreeArticulatedHand';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { getAslSignGuide } from '../services/aslCurriculumData';
import { analyzeFingers } from '../services/featureExtractor';
import { handDetector } from '../services/handDetector';
import { ASL_CLASSES, staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { HandDetectionResult, Landmark } from '../types';

interface ExtractedPoseRecord {
  letter: string;
  landmarks: Landmark[];
  sourceImage: string;
  handedness: string;
  detectionScore: number;
  verifiedLabel: string | null;
  verifiedConfidence: number | null;
}

const POSE_CACHE = new Map<string, ExtractedPoseRecord>();

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load ${src}`));
    img.src = src;
  });
}

export const LearningAvatar3DPage: React.FC = () => {
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [sampleChoiceIdx, setSampleChoiceIdx] = useState<number>(0); // 0 = auto best, 1..6 = manual test/samples
  const [activePose, setActivePose] = useState<ExtractedPoseRecord | null>(null);
  const [isExtracting, setIsExtracting] = useState<boolean>(false);
  const [extractionError, setExtractionError] = useState<string | null>(null);

  // 3D Avatar view controls
  const [showSculptedHand, setShowSculptedHand] = useState<boolean>(true);
  const [showLandmarks, setShowLandmarks] = useState<boolean>(false);
  const [showBones, setShowBones] = useState<boolean>(false);
  const [mirrorX, setMirrorX] = useState<boolean>(false);
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const [viewAngle, setViewAngle] = useState<AvatarViewAngle>('front');
  const [resetSignal, setResetSignal] = useState<number>(0);

  // Live "Try It Yourself" webcam comparison
  const [showWebcamTry, setShowWebcamTry] = useState<boolean>(false);
  const [liveLandmarks, setLiveLandmarks] = useState<Landmark[] | null>(null);
  const [livePredLabel, setLivePredLabel] = useState<string | null>(null);
  const [livePredConf, setLivePredConf] = useState<number>(0);

  const guide = getAslSignGuide(selectedLetter);

  const candidatePaths = useMemo(() => {
    return [
      `/dataset/samples/${selectedLetter}/${selectedLetter}1.jpg`,
      `/dataset/samples/${selectedLetter}/${selectedLetter}2.jpg`,
      `/dataset/samples/${selectedLetter}/${selectedLetter}3.jpg`,
      `/dataset/samples/${selectedLetter}/${selectedLetter}4.jpg`,
      `/dataset/samples/${selectedLetter}/${selectedLetter}5.jpg`,
      `/dataset/test/${selectedLetter}_test.jpg`,
    ];
  }, [selectedLetter]);

  const extractPoseForLetter = useCallback(
    async (letter: string, choiceIdx: number, cancelledRef: { cancelled: boolean }) => {
      const cacheKey = `${letter}:${choiceIdx}`;
      const cached = POSE_CACHE.get(cacheKey);
      if (cached) {
        setActivePose(cached);
        setExtractionError(null);
        setIsExtracting(false);
        return;
      }

      setIsExtracting(true);
      setExtractionError(null);

      const candidates =
        choiceIdx === 0
          ? [
              `/dataset/samples/${letter}/${letter}1.jpg`,
              `/dataset/samples/${letter}/${letter}2.jpg`,
              `/dataset/samples/${letter}/${letter}3.jpg`,
              `/dataset/samples/${letter}/${letter}4.jpg`,
              `/dataset/samples/${letter}/${letter}5.jpg`,
              `/dataset/test/${letter}_test.jpg`,
            ]
          : [
              [
                `/dataset/samples/${letter}/${letter}1.jpg`,
                `/dataset/samples/${letter}/${letter}2.jpg`,
                `/dataset/samples/${letter}/${letter}3.jpg`,
                `/dataset/samples/${letter}/${letter}4.jpg`,
                `/dataset/samples/${letter}/${letter}5.jpg`,
                `/dataset/test/${letter}_test.jpg`,
              ][choiceIdx - 1],
            ];

      let bestRecord: ExtractedPoseRecord | null = null;

      for (const path of candidates) {
        if (cancelledRef.cancelled) return;
        try {
          const img = await loadImageElement(path);
          const det = await handDetector.detectImage(img);
          if (det && det.landmarks.length === 21) {
            const pred = staticAnn.isReady()
              ? staticAnn.predict(det.landmarks, {
                  sourceType: 'image',
                  aspectRatio: det.aspectRatio,
                  mirrorX: false,
                })
              : null;

            const record: ExtractedPoseRecord = {
              letter,
              landmarks: det.landmarks,
              sourceImage: path,
              handedness: det.handedness,
              detectionScore: det.score,
              verifiedLabel: pred?.label ?? null,
              verifiedConfidence: pred?.confidence ?? null,
            };

            if (!bestRecord) {
              bestRecord = record;
            }
            // Prefer a sample whose extracted 3D landmarks are verified as the target letter
            if (pred && pred.label === letter && pred.confidence >= 0.65) {
              bestRecord = record;
              break;
            }
          }
        } catch {
          // try next sample
        }
      }

      if (cancelledRef.cancelled) return;

      if (bestRecord) {
        POSE_CACHE.set(cacheKey, bestRecord);
        setActivePose(bestRecord);
        setExtractionError(null);
      } else {
        setActivePose(null);
        setExtractionError(
          `MediaPipe could not extract 21 landmarks from the selected image for '${letter}'. Try another dataset sample or wait a moment for WASM initialization.`
        );
      }
      setIsExtracting(false);
    },
    []
  );

  useEffect(() => {
    const ref = { cancelled: false };
    void extractPoseForLetter(selectedLetter, sampleChoiceIdx, ref);
    return () => {
      ref.cancelled = true;
    };
  }, [selectedLetter, sampleChoiceIdx, extractPoseForLetter]);

  const displayedLandmarks: Landmark[] | null = activePose?.landmarks ?? null;

  const targetAngles = useMemo(
    () => (displayedLandmarks ? analyzeFingers(displayedLandmarks) : null),
    [displayedLandmarks]
  );

  const liveAngles = useMemo(
    () => (liveLandmarks ? analyzeFingers(liveLandmarks) : null),
    [liveLandmarks]
  );

  const handleLiveWebcam = (result: HandDetectionResult | null) => {
    if (!result) {
      setLiveLandmarks(null);
      setLivePredLabel(null);
      setLivePredConf(0);
      temporalAnn.pushFrame([]);
      return;
    }
    setLiveLandmarks(result.landmarks);

    const opts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    if (selectedLetter === 'J' || selectedLetter === 'Z') {
      const tempPred = temporalAnn.pushFrame(result.landmarks, false, opts);
      if (tempPred && tempPred.label === selectedLetter && tempPred.confidence >= 0.65) {
        setLivePredLabel(tempPred.label);
        setLivePredConf(tempPred.confidence);
        return;
      }
    }

    const pred = staticAnn.predict(result.landmarks, opts);
    if (pred) {
      setLivePredLabel(pred.label);
      setLivePredConf(pred.confidence);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <Box className="w-4 h-4 text-cyan-400" />
            <span>3D Articulated ASL Learning Avatar</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Explore an anatomically rigged 3D hand posed strictly from genuine MediaPipe 21-point landmarks extracted from verified Kaggle dataset images.
          </p>
        </div>

        <button
          onClick={() => setShowWebcamTry((v) => !v)}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold border transition shrink-0 ${
            showWebcamTry
              ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
              : 'bg-blue-600 hover:bg-blue-500 border-blue-500 text-white'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>{showWebcamTry ? 'Hide Practice Webcam' : 'Try It Yourself (Webcam)'}</span>
        </button>
      </div>

      {/* A-Z Sign Selector */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-slate-300 font-semibold">Select ASL Alphabet Sign (A–Z):</span>
          <span className="font-mono text-cyan-400">
            Active: '{selectedLetter}' ({guide?.signType})
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {ASL_CLASSES.map((letter) => {
            const isSel = selectedLetter === letter;
            const isDynamic = letter === 'J' || letter === 'Z';
            return (
              <button
                key={letter}
                onClick={() => {
                  setSelectedLetter(letter);
                  setSampleChoiceIdx(0);
                }}
                className={`w-8 h-8 rounded-xl font-mono text-xs font-bold relative transition ${
                  isSel
                    ? 'bg-blue-600 text-white ring-2 ring-white shadow-md shadow-blue-500/25'
                    : 'bg-[#0B1020] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600'
                }`}
              >
                {letter}
                {isDynamic && (
                  <span
                    className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-amber-400"
                    title="Dynamic movement sign"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D Stage + Anatomical Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 3D Avatar Viewport + Controls */}
        <div className="lg:col-span-7 space-y-4">
          {(selectedLetter === 'J' || selectedLetter === 'Z') && (
            <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-700/70 flex items-start space-x-2 text-xs text-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Dynamic Sign '{selectedLetter}':</strong> Displaying verified static starting hand posture. Full '{selectedLetter}' recognition requires an air-drawn motion trajectory evaluated by{' '}
                <code className="text-amber-300">signova_temporal_ann.keras</code>.
              </span>
            </div>
          )}

          {extractionError && (
            <div className="p-3.5 rounded-2xl bg-rose-950/40 border border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-200">
              <div className="flex items-center space-x-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{extractionError}</span>
              </div>
              <button
                onClick={() => {
                  POSE_CACHE.delete(`${selectedLetter}:${sampleChoiceIdx}`);
                  void extractPoseForLetter(selectedLetter, sampleChoiceIdx, { cancelled: false });
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold shrink-0"
              >
                Retry
              </button>
            </div>
          )}

          <div className="h-[460px] w-full">
            <ThreeArticulatedHand
              landmarks={displayedLandmarks}
              showSculptedHand={showSculptedHand}
              showLandmarks={showLandmarks}
              showBones={showBones}
              mirrorX={mirrorX}
              viewAngle={viewAngle}
              resetSignal={resetSignal}
              autoOrbit={autoOrbit}
            />
          </div>

          {/* Interactive 3D Display Controls */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  onClick={() => setShowSculptedHand((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    showSculptedHand
                      ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400'
                  }`}
                >
                  <Hand className="w-3.5 h-3.5" />
                  <span>3D Hand Mesh</span>
                </button>
                <button
                  onClick={() => setShowLandmarks((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    showLandmarks
                      ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>21 Landmarks</span>
                </button>
                <button
                  onClick={() => setShowBones((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    showBones
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400'
                  }`}
                >
                  <Bone className="w-3.5 h-3.5" />
                  <span>Bones</span>
                </button>
                <button
                  onClick={() => setMirrorX((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    mirrorX
                      ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400'
                  }`}
                >
                  <FlipHorizontal className="w-3.5 h-3.5" />
                  <span>{mirrorX ? 'Mirrored Hand' : 'Natural Hand'}</span>
                </button>
                <button
                  onClick={() => setAutoOrbit((v) => !v)}
                  className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    autoOrbit
                      ? 'bg-amber-600/20 border-amber-500 text-amber-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Auto-Orbit</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-slate-400 mr-1">Camera Angle:</span>
                {(
                  [
                    { id: 'front', label: 'Front' },
                    { id: 'angle45', label: '45° View' },
                    { id: 'side', label: 'Side' },
                    { id: 'top', label: 'Top' },
                  ] as Array<{ id: AvatarViewAngle; label: string }>
                ).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setViewAngle(v.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border ${
                      viewAngle === v.id
                        ? 'bg-slate-700 border-slate-500 text-white'
                        : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {v.label}
                  </button>
                ))}
              </div>

              <button
                onClick={() => {
                  setViewAngle('front');
                  setAutoOrbit(false);
                  setResetSignal((s) => s + 1);
                }}
                className="flex items-center space-x-1 px-3 py-1 rounded-lg bg-[#0B1020] border border-slate-700 text-xs text-slate-200 hover:text-white"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset View</span>
              </button>
            </div>
          </div>

          {/* Optional Live Webcam Comparison Stage */}
          {showWebcamTry && (
            <div className="bg-[#151E33] border border-emerald-500/40 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-white flex items-center space-x-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Try It Yourself — Live Camera Comparison vs '{selectedLetter}'</span>
                </h3>
                {livePredLabel && (
                  <span
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-bold border ${
                      livePredLabel === selectedLetter && livePredConf >= 0.72
                        ? 'bg-emerald-950/70 border-emerald-500 text-emerald-300'
                        : 'bg-amber-950/70 border-amber-700 text-amber-300'
                    }`}
                  >
                    Detected: '{livePredLabel}' ({(livePredConf * 100).toFixed(1)}%)
                  </span>
                )}
              </div>

              <WebcamCanvas
                onDetection={handleLiveWebcam}
                className="w-full aspect-[4/3] min-h-[260px]"
              />
            </div>
          )}
        </div>

        {/* Right: Pose Provenance, Reference Photo & Anatomical Breakdown */}
        <div className="lg:col-span-5 space-y-4">
          {/* Verified Pose Source Card */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-white">Verified 3D Pose Extraction Source</h3>
              {isExtracting && (
                <span className="text-[10px] font-mono text-cyan-400">Running MediaPipe...</span>
              )}
            </div>

            <div className="grid grid-cols-12 gap-3 items-center">
              <div className="col-span-4 rounded-xl overflow-hidden bg-[#0B1020] border border-slate-700 aspect-square flex items-center justify-center">
                {activePose ? (
                  <img
                    src={activePose.sourceImage}
                    alt={`Source image for ASL ${selectedLetter}`}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-[10px] font-mono text-slate-500 p-2 text-center">
                    {isExtracting ? 'Loading...' : 'No frame'}
                  </span>
                )}
              </div>

              <div className="col-span-8 space-y-1.5 text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Image File:</span>
                  <span className="font-mono text-cyan-300 truncate max-w-[170px]">
                    {activePose ? activePose.sourceImage.split('/').pop() : '—'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">MediaPipe Hand:</span>
                  <span className="font-mono">
                    {activePose ? `${activePose.handedness} (${(activePose.detectionScore * 100).toFixed(0)}%)` : '—'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span className="text-slate-400">Static ANN Check:</span>
                  <span
                    className={`font-mono font-bold ${
                      activePose?.verifiedLabel === selectedLetter
                        ? 'text-emerald-400'
                        : 'text-amber-300'
                    }`}
                  >
                    {activePose?.verifiedLabel
                      ? `'${activePose.verifiedLabel}' (${((activePose.verifiedConfidence || 0) * 100).toFixed(1)}%)`
                      : 'Pending'}
                  </span>
                </div>
              </div>
            </div>

            {/* Switch Source Sample */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[10px] text-slate-400 font-mono">Inspect Alternate Dataset Sample:</div>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setSampleChoiceIdx(0)}
                  className={`px-2 py-1 rounded-lg text-[10px] font-mono border ${
                    sampleChoiceIdx === 0
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  Auto Verified
                </button>
                {candidatePaths.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSampleChoiceIdx(idx + 1)}
                    className={`px-2 py-1 rounded-lg text-[10px] font-mono border ${
                      sampleChoiceIdx === idx + 1
                        ? 'bg-cyan-600 border-cyan-500 text-white'
                        : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {idx < 5 ? `S${idx + 1}` : 'Test'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Joint Angles: 3D Avatar vs Optional Live Camera */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <h3 className="text-xs font-bold text-white flex items-center justify-between">
              <span>Extracted 3D Finger Joint Angles</span>
              {liveAngles && <span className="text-[10px] font-mono text-emerald-400">Comparing Live Hand</span>}
            </h3>

            {targetAngles ? (
              <div className="space-y-1.5 text-xs">
                {(
                  [
                    ['thumb', targetAngles.thumb, liveAngles?.thumb],
                    ['index', targetAngles.index, liveAngles?.index],
                    ['middle', targetAngles.middle, liveAngles?.middle],
                    ['ring', targetAngles.ring, liveAngles?.ring],
                    ['pinky', targetAngles.pinky, liveAngles?.pinky],
                  ] as const
                ).map(([key, tgt, live]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#0B1020] border border-slate-800"
                  >
                    <span className="text-slate-300 font-medium">{tgt.name}</span>
                    <div className="flex items-center space-x-2 font-mono text-[11px]">
                      <span className="text-cyan-400 font-bold">
                        {tgt.state} ({tgt.angle}°)
                      </span>
                      {live && (
                        <span className="text-emerald-400">
                          · You: {live.angle}°
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#0B1020] border border-slate-800 text-xs text-slate-400">
                Waiting for verified 21-landmark extraction...
              </div>
            )}
          </div>

          {/* Anatomical ASL Pose Instructions */}
          {guide && (
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white">Anatomical Placement — Letter '{guide.letter}'</h3>
                <span className="text-[10px] font-mono text-slate-400">
                  F1: {(guide.metrics.f1 * 100).toFixed(2)}%
                </span>
              </div>
              <p className="text-[11px] text-slate-300">
                <strong className="text-cyan-400">Palm: </strong>
                {guide.palmOrientation}
              </p>
              <ul className="space-y-1 text-[11px] text-slate-300 bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                <li><strong className="text-amber-300">Thumb: </strong>{guide.fingerPositions.thumb}</li>
                <li><strong className="text-cyan-300">Index: </strong>{guide.fingerPositions.index}</li>
                <li><strong className="text-blue-300">Middle: </strong>{guide.fingerPositions.middle}</li>
                <li><strong className="text-violet-300">Ring: </strong>{guide.fingerPositions.ring}</li>
                <li><strong className="text-emerald-300">Pinky: </strong>{guide.fingerPositions.pinky}</li>
              </ul>
              <div className="p-2.5 rounded-xl bg-blue-950/30 border border-blue-800/60 text-[11px] text-blue-200">
                <strong>Guidance: </strong>{guide.learningTips}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { staticAnn, ASL_CLASSES } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { analyzeFingers } from '../services/featureExtractor';
import { historyService } from '../services/historyService';
import { HandDetectionResult, Landmark } from '../types';
import {
  GraduationCap,
  CheckCircle2,
  AlertCircle,
  Trophy,
  ArrowRight,
  Flame,
  ShieldCheck,
  Eye,
} from 'lucide-react';

export const PracticeModePage: React.FC = () => {
  const [targetChar, setTargetChar] = useState<string>('A');
  const [predictedChar, setPredictedChar] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number>(0);
  const [matchCount, setMatchCount] = useState<number>(0);
  const [masteredLetters, setMasteredLetters] = useState<string[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [currentLandmarks, setCurrentLandmarks] = useState<Landmark[] | null>(null);

  const REQUIRED_MATCH_FRAMES = 12;

  const handleDetection = (result: HandDetectionResult | null) => {
    if (!result) {
      setPredictedChar(null);
      setConfidence(0);
      setCurrentLandmarks(null);
      temporalAnn.pushFrame([]);
      if (matchCount > 0) setMatchCount((prev) => Math.max(0, prev - 1));
      return;
    }

    const preprocessOpts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    setCurrentLandmarks(result.landmarks);

    if (targetChar === 'J' || targetChar === 'Z') {
      const tempPred = temporalAnn.pushFrame(result.landmarks, false, preprocessOpts);
      if (tempPred && tempPred.label === targetChar && tempPred.confidence >= 0.65) {
        setPredictedChar(tempPred.label);
        setConfidence(tempPred.confidence);
        setMatchCount(REQUIRED_MATCH_FRAMES);
        if (!masteredLetters.includes(targetChar)) {
          setMasteredLetters((m) => [...m, targetChar]);
        }
        setStreak((s) => s + 1);
        historyService.addHistoryItem({
          label: targetChar,
          confidence: tempPred.confidence,
          mode: 'practice',
          durationHeldMs: 1500,
          note: `Practice mode mastered movement target '${targetChar}'`,
        });
        return;
      }
    }

    const pred = staticAnn.predict(result.landmarks, preprocessOpts);
    if (pred) {
      setPredictedChar(pred.label);
      setConfidence(pred.confidence);

      // Check if matches target with confidence >= 0.70
      if (pred.label === targetChar && pred.confidence >= 0.70) {
        setMatchCount((prev) => {
          const next = prev + 1;
          if (next === REQUIRED_MATCH_FRAMES) {
            // Mastered letter!
            if (!masteredLetters.includes(targetChar)) {
              setMasteredLetters((m) => [...m, targetChar]);
            }
            setStreak((s) => s + 1);

            // Save to practice history
            historyService.addHistoryItem({
              label: targetChar,
              confidence: pred.confidence,
              mode: 'practice',
              durationHeldMs: REQUIRED_MATCH_FRAMES * 33,
              note: `Practice mode mastered target '${targetChar}'`,
            });
          }
          return next;
        });
      } else {
        if (matchCount > 0) {
          setMatchCount((prev) => Math.max(0, prev - 1));
        }
      }
    }
  };

  const isMatched = predictedChar === targetChar && confidence >= 0.70;
  const matchProgress = Math.min(1.0, matchCount / REQUIRED_MATCH_FRAMES);

  const nextTarget = () => {
    const currIdx = ASL_CLASSES.indexOf(targetChar);
    const nextChar = ASL_CLASSES[(currIdx + 1) % ASL_CLASSES.length];
    setTargetChar(nextChar);
    setMatchCount(0);
  };

  // Visual anatomical tips based on finger analysis
  const fingerState = currentLandmarks ? analyzeFingers(currentLandmarks) : null;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <GraduationCap className="w-4 h-4 text-purple-400" />
            <span>Interactive ASL Practice Lab</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Test your sign accuracy against the ANN neural network. Visual feedback only (strict zero audio).
          </p>
        </div>

        {/* Gamified Practice Badges */}
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-amber-950/40 border border-amber-800/60 px-3 py-1.5 rounded-xl text-xs text-amber-300 font-bold">
            <Flame className="w-4 h-4 text-amber-400" />
            <span>Streak: {streak}</span>
          </div>

          <div className="flex items-center space-x-1.5 bg-purple-950/40 border border-purple-800/60 px-3 py-1.5 rounded-xl text-xs text-purple-300 font-bold">
            <Trophy className="w-4 h-4 text-purple-400" />
            <span>Mastered: {masteredLetters.length} / 26</span>
          </div>
        </div>
      </div>

      {/* Target Letter Quick Selector Bar */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between pb-2 mb-2 text-xs text-slate-400">
          <span>Choose Target Sign to Practice:</span>
          <span className="font-mono text-cyan-400 font-bold">Target: Letter '{targetChar}'</span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {ASL_CLASSES.map((char) => {
            const isMastered = masteredLetters.includes(char);
            const isSelected = targetChar === char;
            return (
              <button
                key={char}
                onClick={() => {
                  setTargetChar(char);
                  setMatchCount(0);
                }}
                className={`w-8 h-8 rounded-xl font-mono text-xs font-bold transition-all relative ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25 ring-2 ring-white'
                    : isMastered
                    ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-800'
                    : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {char}
                {isMastered && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Practice Workspace: Webcam vs Target Visual Feedback */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Webcam Viewport */}
        <div className="lg:col-span-7 flex flex-col space-y-4">
          <WebcamCanvas
            onDetection={handleDetection}
            className="w-full aspect-[4/3] min-h-[380px]"
          />
        </div>

        {/* Right: Target HUD & Visual Alignment Feedback */}
        <div className="lg:col-span-5 flex flex-col space-y-4">
          {/* Target Card */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 text-center flex flex-col items-center justify-between relative overflow-hidden">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Target Challenge Sign
            </span>

            {/* Target Big Letter */}
            <div className="my-4">
              <span className="text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-slate-200 to-slate-400 drop-shadow-lg">
                {targetChar}
              </span>
            </div>

            {/* Visual Match Indicator Box (Strictly visual - NO SOUND) */}
            <div className="w-full space-y-3">
              {isMatched ? (
                <div className="bg-emerald-950/60 border border-emerald-600 text-emerald-400 p-3 rounded-xl flex items-center justify-center space-x-2 text-sm font-bold shadow-lg shadow-emerald-500/10 animate-pulse">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    MATCH VERIFIED! Holding... ({(confidence * 100).toFixed(0)}%)
                  </span>
                </div>
              ) : predictedChar ? (
                <div className="bg-amber-950/40 border border-amber-800 text-amber-300 p-3 rounded-xl flex items-center justify-center space-x-2 text-xs font-semibold">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    Detecting: '{predictedChar}' ({(confidence * 100).toFixed(0)}%) · Adjust hand position
                  </span>
                </div>
              ) : (
                <div className="bg-[#0B1020] border border-slate-800 text-slate-500 p-3 rounded-xl text-xs">
                  Place hand in camera frame to test sign '{targetChar}'
                </div>
              )}

              {/* Match Stability Fill Progress Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                  <span>Hold Verification:</span>
                  <span>{Math.round(matchProgress * 100)}%</span>
                </div>
                <div className="w-full bg-[#0B1020] h-3 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-all duration-150 ${
                      matchProgress >= 1.0
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                    }`}
                    style={{ width: `${matchProgress * 100}%` }}
                  />
                </div>
              </div>

              {matchProgress >= 1.0 && (
                <button
                  onClick={nextTarget}
                  className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
                >
                  <span>Challenge Mastered! Advance to Next Sign</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Real-time Anatomical Visual Hints (Visual Feedback Only) */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center space-x-1.5">
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Real-Time Visual Guidance</span>
            </h4>

            {fingerState ? (
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-slate-300 bg-[#0B1020] p-2 rounded-lg border border-slate-800">
                  <span>Thumb Status:</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {fingerState.thumb.state} ({fingerState.thumb.angle}°)
                  </span>
                </div>
                <div className="flex justify-between text-slate-300 bg-[#0B1020] p-2 rounded-lg border border-slate-800">
                  <span>Index Status:</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {fingerState.index.state} ({fingerState.index.angle}°)
                  </span>
                </div>
                <div className="flex justify-between text-slate-300 bg-[#0B1020] p-2 rounded-lg border border-slate-800">
                  <span>Middle Status:</span>
                  <span className="font-mono text-cyan-400 font-bold">
                    {fingerState.middle.state} ({fingerState.middle.angle}°)
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">
                Activate camera to view live anatomical alignment cues.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

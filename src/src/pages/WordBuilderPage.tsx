import React, { useEffect, useState } from 'react';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { wordBuilder, WordBuilderState } from '../services/wordBuilderService';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { settingsService } from '../services/settingsService';
import { historyService } from '../services/historyService';
import { HandDetectionResult } from '../types';
import {
  Type,
  Delete,
  Trash2,
  BookmarkCheck,
  Sparkles,
  Sliders,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

interface WordBuilderPageProps {
  onNavigateToSentenceBuilder?: () => void;
}

export const WordBuilderPage: React.FC<WordBuilderPageProps> = ({
  onNavigateToSentenceBuilder,
}) => {
  const [wbState, setWbState] = useState<WordBuilderState>(wordBuilder.getState());
  const [settings, setSettings] = useState(settingsService.getSettings());
  const [currentPredLetter, setCurrentPredLetter] = useState<string | null>(null);
  const [currentPredConf, setCurrentPredConf] = useState<number>(0);
  const [justCaptured, setJustCaptured] = useState<string | null>(null);

  useEffect(() => {
    const initial = settingsService.getSettings();
    wordBuilder.configure({
      requiredStabilityFrames: initial.stabilityFrames,
      confidenceThreshold: initial.confidenceThreshold,
      cooldownMs: initial.duplicateCooldownMs,
    });

    const unsubWb = wordBuilder.subscribe(setWbState);
    const unsubSet = settingsService.subscribe((s) => {
      setSettings(s);
      wordBuilder.configure({
        requiredStabilityFrames: s.stabilityFrames,
        confidenceThreshold: s.confidenceThreshold,
        cooldownMs: s.duplicateCooldownMs,
      });
    });

    return () => {
      unsubWb();
      unsubSet();
    };
  }, []);

  const handleDetection = (result: HandDetectionResult | null) => {
    if (!result) {
      setCurrentPredLetter(null);
      setCurrentPredConf(0);
      wordBuilder.processPrediction('', 0);
      temporalAnn.pushFrame([]);
      return;
    }

    const preprocessOpts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    const tempPred = temporalAnn.pushFrame(result.landmarks, false, preprocessOpts);
    if (tempPred && (tempPred.label === 'J' || tempPred.label === 'Z') && tempPred.confidence >= 0.65) {
      setCurrentPredLetter(tempPred.label);
      setCurrentPredConf(tempPred.confidence);
      const forced = wordBuilder.forceAddLetter(tempPred.label);
      if (forced) {
        temporalAnn.resetCollector();
        setJustCaptured(tempPred.label);
        setTimeout(() => setJustCaptured(null), 1200);
        historyService.addHistoryItem({
          label: tempPred.label,
          confidence: tempPred.confidence,
          mode: 'word',
          durationHeldMs: 1500,
          note: `Temporal movement capture into word "${wordBuilder.getState().currentWord}"`,
        });
      }
      return;
    }

    const pred = staticAnn.predict(result.landmarks, preprocessOpts);
    if (pred) {
      setCurrentPredLetter(pred.label);
      setCurrentPredConf(pred.confidence);

      const processRes = wordBuilder.processPrediction(pred.label, pred.confidence);
      if (processRes.captured && processRes.capturedLetter) {
        setJustCaptured(processRes.capturedLetter);
        setTimeout(() => setJustCaptured(null), 1200);

        // Record in history
        historyService.addHistoryItem({
          label: processRes.capturedLetter,
          confidence: pred.confidence,
          mode: 'word',
          durationHeldMs: settings.stabilityFrames * 33,
          note: `Auto-captured into word "${wordBuilder.getState().currentWord}"`,
        });
      }
    }
  };

  const handleSaveWord = () => {
    const saved = wordBuilder.saveCurrentWord();
    if (saved) {
      historyService.addHistoryItem({
        label: saved,
        confidence: 0.95,
        mode: 'word',
        durationHeldMs: 1500,
        note: 'Word completed and saved to vocabulary',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Description & AI Integrity Notice */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <Type className="w-4 h-4 text-cyan-400" />
            <span>Automated Word Formation Engine</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Hold your hand sign steadily. When the stability meter fills, the letter is automatically captured into the word. No typing required.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-emerald-950/40 border border-emerald-800/60 px-3 py-1.5 rounded-xl text-xs text-emerald-400 self-start sm:self-auto font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Automated Webcam Stream</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Webcam Input & Live Hold Meter */}
        <div className="lg:col-span-6 flex flex-col space-y-4">
          <WebcamCanvas
            onDetection={handleDetection}
            className="w-full aspect-[4/3] min-h-[360px]"
          />

          {/* Stability Hold Progress Indicator */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-medium flex items-center space-x-1.5">
                <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                <span>Hold Stability Meter:</span>
              </span>
              <span className="font-mono text-cyan-300 font-bold">
                {wbState.stableCandidate
                  ? `Holding '${wbState.stableCandidate}' (${Math.round(wbState.stabilityProgress * 100)}%)`
                  : 'Hold gesture steadily...'}
              </span>
            </div>

            <div className="w-full bg-[#0B1020] h-3 rounded-full overflow-hidden border border-slate-800">
              <div
                className={`h-full transition-all duration-100 ${
                  wbState.stabilityProgress >= 1.0
                    ? 'bg-emerald-400 animate-pulse'
                    : 'bg-gradient-to-r from-blue-600 to-cyan-400'
                }`}
                style={{ width: `${wbState.stabilityProgress * 100}%` }}
              />
            </div>

            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Required: {settings.stabilityFrames} frames</span>
              <span>Min Confidence: {(settings.confidenceThreshold * 100).toFixed(0)}%</span>
            </div>
          </div>
        </div>

        {/* Right: Word Builder Controls & Formed Word Box */}
        <div className="lg:col-span-6 flex flex-col space-y-5">
          {/* Active Word Display Box */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between min-h-[220px] relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
              <span className="uppercase tracking-wider font-semibold text-[11px]">
                Active Word Formation
              </span>
              <span className="font-mono text-slate-400">
                {wbState.currentWord.length} Characters
              </span>
            </div>

            {/* Word Display */}
            <div className="my-auto py-4 text-center">
              {wbState.currentWord.length > 0 ? (
                <div className="flex items-center justify-center flex-wrap gap-1.5">
                  {wbState.currentWord.split('').map((char, i) => (
                    <span
                      key={i}
                      className="inline-block text-3xl sm:text-4xl font-extrabold text-white bg-[#0B1020] border border-slate-700/80 px-3 py-1 rounded-xl shadow-inner shadow-black/40 font-mono"
                    >
                      {char === ' ' ? '␣' : char}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="text-slate-500 italic text-sm">
                  Letters recognized through the webcam will automatically accumulate here...
                </div>
              )}

              {/* Just Captured Flash Badge */}
              {justCaptured && (
                <div className="mt-3 inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-700 text-emerald-400 text-xs font-bold animate-bounce">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Captured letter '{justCaptured}'!</span>
                </div>
              )}
            </div>

            {/* Word Controls (Clear, Backspace, Space, Save) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-4 border-t border-slate-800/80">
              <button
                onClick={() => wordBuilder.backspace()}
                disabled={wbState.currentWord.length === 0}
                className="flex items-center justify-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 disabled:opacity-40 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
                title="Remove last letter"
              >
                <Delete className="w-3.5 h-3.5 text-amber-400" />
                <span>Backspace</span>
              </button>

              <button
                onClick={() => wordBuilder.clearWord()}
                disabled={wbState.currentWord.length === 0}
                className="flex items-center justify-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 disabled:opacity-40 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
                title="Clear current word"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Clear</span>
              </button>

              <button
                onClick={() => wordBuilder.addSpace()}
                className="flex items-center justify-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
                title="Add space between words"
              >
                <span className="font-mono text-cyan-400">␣</span>
                <span>Space</span>
              </button>

              <button
                onClick={handleSaveWord}
                disabled={wbState.currentWord.trim().length === 0}
                className="flex items-center justify-center space-x-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white disabled:opacity-40 px-3 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
                title="Save completed word"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>Save Word</span>
              </button>
            </div>
          </div>

          {/* Saved Words Queue (Ready for Sentence Builder) */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <BookmarkCheck className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                  Saved Words Queue ({wbState.savedWords.length})
                </h3>
              </div>

              {onNavigateToSentenceBuilder && (
                <button
                  onClick={onNavigateToSentenceBuilder}
                  className="flex items-center space-x-1 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
                >
                  <span>Build Sentence</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2 min-h-[48px] items-center">
              {wbState.savedWords.length > 0 ? (
                wbState.savedWords.map((word, idx) => (
                  <div
                    key={idx}
                    className="flex items-center space-x-1.5 bg-[#0B1020] border border-blue-500/30 text-blue-300 text-xs px-3 py-1.5 rounded-xl font-mono font-bold"
                  >
                    <span>{word}</span>
                    <button
                      onClick={() => wordBuilder.removeSavedWord(idx)}
                      className="text-slate-500 hover:text-rose-400 text-xs ml-1"
                      title="Remove word"
                    >
                      ×
                    </button>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500 italic">
                  No saved words yet. Form a word with hand signs and click "Save Word".
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

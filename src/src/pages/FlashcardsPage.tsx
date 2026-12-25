import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Layers,
  Star,
  Flag,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  CheckCircle2,
  XCircle,
  Camera,
  Keyboard,
  RefreshCw,
  BookOpen,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { ASL_CLASSES, staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import {
  ASL_CURRICULUM_GUIDES,
  getAslSignGuide,
} from '../services/aslCurriculumData';
import {
  flashcardProgressService,
  FlashcardProgressState,
} from '../services/flashcardProgressService';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { HandDetectionResult } from '../types';

type StudyMode = 'order' | 'random' | 'difficult' | 'favorites' | 'missed';

export const FlashcardsPage: React.FC = () => {
  const [progress, setProgress] = useState<FlashcardProgressState>(() =>
    flashcardProgressService.getState()
  );
  const [studyMode, setStudyMode] = useState<StudyMode>('order');
  const [randomSeed, setRandomSeed] = useState<number>(1);
  const [deckIndex, setDeckIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [imgFallbackIdx, setImgFallbackIdx] = useState<number>(0);

  // Live webcam practice check state
  const [showPracticeCam, setShowPracticeCam] = useState<boolean>(false);
  const [livePredicted, setLivePredicted] = useState<string | null>(null);
  const [liveConfidence, setLiveConfidence] = useState<number>(0);
  const [holdCount, setHoldCount] = useState<number>(0);
  const [camVerified, setCamVerified] = useState<boolean>(false);

  const REQUIRED_HOLD = 10;

  useEffect(() => {
    const unsub = flashcardProgressService.subscribe(() => {
      setProgress(flashcardProgressService.getState());
    });
    return () => unsub();
  }, []);

  const deck = useMemo(() => {
    let list = [...ASL_CLASSES];
    if (studyMode === 'difficult') {
      const combined = new Set([
        ...progress.difficult,
        ...ASL_CURRICULUM_GUIDES.filter((g) => g.difficulty === 'Advanced').map(
          (g) => g.letter
        ),
      ]);
      list = list.filter((l) => combined.has(l));
    } else if (studyMode === 'favorites') {
      list = list.filter((l) => progress.favorites.includes(l));
    } else if (studyMode === 'missed') {
      list = list.filter((l) => progress.missed.includes(l));
    } else if (studyMode === 'random') {
      // Deterministic Fisher-Yates shuffle keyed by randomSeed
      let seed = randomSeed * 9301 + 49297;
      for (let i = list.length - 1; i > 0; i--) {
        seed = (seed * 9301 + 49297) % 233280;
        const j = Math.floor((seed / 233280) * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    }
    return list;
  }, [studyMode, randomSeed, progress.difficult, progress.favorites, progress.missed]);

  const safeIdx = deck.length > 0 ? Math.min(deckIndex, deck.length - 1) : 0;
  const currentLetter = deck[safeIdx] || '';
  const guide = currentLetter ? getAslSignGuide(currentLetter) : undefined;

  // Reset per-card states when switching card
  useEffect(() => {
    setIsFlipped(false);
    setImgFallbackIdx(0);
    setHoldCount(0);
    setCamVerified(false);
    setLivePredicted(null);
    setLiveConfidence(0);
  }, [currentLetter, studyMode]);

  const goPrev = useCallback(() => {
    if (deck.length === 0) return;
    setDeckIndex((i) => (i - 1 + deck.length) % deck.length);
  }, [deck.length]);

  const goNext = useCallback(() => {
    if (deck.length === 0) return;
    setDeckIndex((i) => (i + 1) % deck.length);
  }, [deck.length]);

  const handleFlip = useCallback(() => {
    if (!currentLetter) return;
    setIsFlipped((f) => {
      const next = !f;
      if (next) {
        flashcardProgressService.markStudied(currentLetter);
      }
      return next;
    });
  }, [currentLetter]);

  // Keyboard shortcuts: Left / Right / Space
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        goNext();
      } else if (e.code === 'Space') {
        e.preventDefault();
        handleFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goPrev, goNext, handleFlip]);

  const handleWebcamCheck = (result: HandDetectionResult | null) => {
    if (!currentLetter) return;
    if (!result) {
      setLivePredicted(null);
      setLiveConfidence(0);
      temporalAnn.pushFrame([]);
      setHoldCount((c) => Math.max(0, c - 1));
      return;
    }

    const opts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    if (currentLetter === 'J' || currentLetter === 'Z') {
      const tempPred = temporalAnn.pushFrame(result.landmarks, false, opts);
      if (tempPred && tempPred.label === currentLetter && tempPred.confidence >= 0.65) {
        setLivePredicted(tempPred.label);
        setLiveConfidence(tempPred.confidence);
        setHoldCount(REQUIRED_HOLD);
        if (!camVerified) {
          setCamVerified(true);
          flashcardProgressService.recordAttempt(currentLetter, true);
        }
        return;
      }
    }

    const pred = staticAnn.predict(result.landmarks, opts);
    if (pred) {
      setLivePredicted(pred.label);
      setLiveConfidence(pred.confidence);
      if (pred.label === currentLetter && pred.confidence >= 0.72) {
        setHoldCount((prev) => {
          const next = Math.min(REQUIRED_HOLD, prev + 1);
          if (next === REQUIRED_HOLD && !camVerified) {
            setCamVerified(true);
            flashcardProgressService.recordAttempt(currentLetter, true);
          }
          return next;
        });
      } else {
        setHoldCount((c) => Math.max(0, c - 1));
      }
    }
  };

  const totalAttempts = progress.correctAttempts + progress.missedAttempts;
  const accuracyPct =
    totalAttempts > 0 ? Math.round((progress.correctAttempts / totalAttempts) * 100) : null;

  const candidateImages = guide ? [guide.testImage, ...guide.sampleImages] : [];
  const activeImgSrc = candidateImages[Math.min(imgFallbackIdx, Math.max(0, candidateImages.length - 1))] || '';

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header & Progress Bar */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <BookOpen className="w-4 h-4 text-cyan-400" />
            <span>ASL Alphabet Learning Flashcards</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Interactive A–Z study deck with verified Kaggle test reference frames, finger placement guides, and optional live webcam self-check.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-[#0B1020] border border-slate-800 font-mono">
            <span className="text-slate-400">Studied: </span>
            <strong className="text-cyan-400">{progress.studiedLetters.length}/26</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0B1020] border border-slate-800 font-mono">
            <span className="text-slate-400">Self-Check Accuracy: </span>
            <strong className="text-emerald-400">
              {accuracyPct !== null ? `${accuracyPct}%` : 'No attempts'}
            </strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-[#0B1020] border border-slate-800 font-mono">
            <span className="text-slate-400">Missed Queue: </span>
            <strong className="text-amber-400">{progress.missed.length}</strong>
          </div>
          <button
            onClick={() => flashcardProgressService.resetProgress()}
            className="flex items-center space-x-1 px-3 py-1.5 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-slate-300 transition"
            title="Reset saved flashcard progress"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Study Mode Selector + Quick A-Z Strip */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'order', label: 'In Order (A–Z)' },
                { id: 'random', label: 'Random' },
                { id: 'difficult', label: `Difficult (${new Set([...progress.difficult, 'J', 'M', 'N', 'Z']).size})` },
                { id: 'favorites', label: `Favorites (${progress.favorites.length})` },
                { id: 'missed', label: `Missed Review (${progress.missed.length})` },
              ] as Array<{ id: StudyMode; label: string }>
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => {
                  setStudyMode(m.id);
                  setDeckIndex(0);
                  if (m.id === 'random') setRandomSeed((s) => s + 1);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                  studyMode === m.id
                    ? 'bg-blue-600 border-blue-500 text-white'
                    : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}

            {studyMode === 'random' && (
              <button
                onClick={() => {
                  setRandomSeed((s) => s + 1);
                  setDeckIndex(0);
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-[#0B1020] border border-slate-700 text-xs text-cyan-400 hover:bg-slate-800"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Reshuffle</span>
              </button>
            )}
          </div>

          <button
            onClick={() => setShowPracticeCam((v) => !v)}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              showPracticeCam
                ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                : 'bg-[#0B1020] border-slate-700 text-slate-200 hover:border-cyan-500'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{showPracticeCam ? 'Hide Live Sign Check' : 'Test Sign with Webcam'}</span>
          </button>
        </div>

        {deck.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-2 border-t border-slate-800">
            {deck.map((l, idx) => {
              const isStudied = progress.studiedLetters.includes(l);
              const isCurrent = idx === safeIdx;
              return (
                <button
                  key={l}
                  onClick={() => setDeckIndex(idx)}
                  className={`w-7 h-7 rounded-lg font-mono text-[11px] font-bold transition ${
                    isCurrent
                      ? 'bg-cyan-500 text-slate-950 ring-2 ring-white'
                      : isStudied
                      ? 'bg-emerald-950/60 border border-emerald-800 text-emerald-300'
                      : 'bg-[#0B1020] border border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {l}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Empty Filter State */}
      {deck.length === 0 || !guide ? (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <Layers className="w-10 h-10 text-slate-500 mx-auto" />
          <h3 className="text-sm font-bold text-white">No Cards in "{studyMode}" Deck</h3>
          <p className="text-xs text-slate-400">
            Star cards to add Favorites, flag Difficult cards, or switch back to "In Order (A–Z)".
          </p>
          <button
            onClick={() => {
              setStudyMode('order');
              setDeckIndex(0);
            }}
            className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
          >
            Return to Full A–Z Deck
          </button>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${showPracticeCam ? 'lg:grid-cols-12' : ''} gap-6`}>
          {/* Flashcard 3D Flip Container */}
          <div className={showPracticeCam ? 'lg:col-span-7 space-y-4' : 'max-w-3xl mx-auto w-full space-y-4'}>
            {/* Perspective Wrapper */}
            <div style={{ perspective: '1200px' }}>
              <div
                onClick={handleFlip}
                style={{
                  transformStyle: 'preserve-3d',
                  transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                  transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
                className="relative w-full min-h-[430px] cursor-pointer"
              >
                {/* FRONT FACE */}
                <div
                  style={{ backfaceVisibility: 'hidden' }}
                  className="absolute inset-0 bg-[#151E33] border border-slate-700/80 rounded-2xl p-6 flex flex-col justify-between shadow-xl"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-mono text-slate-400">
                        Card {safeIdx + 1} / {deck.length}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                          guide.signType === 'Static'
                            ? 'bg-cyan-950/60 border-cyan-700 text-cyan-300'
                            : 'bg-amber-950/60 border-amber-700 text-amber-300'
                        }`}
                      >
                        {guide.signType}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-[#0B1020] border border-slate-700 text-slate-300">
                        {guide.difficulty}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => flashcardProgressService.toggleFavorite(guide.letter)}
                        className={`p-2 rounded-xl border transition ${
                          progress.favorites.includes(guide.letter)
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                        }`}
                        title="Toggle Favorite"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => flashcardProgressService.toggleDifficult(guide.letter)}
                        className={`p-2 rounded-xl border transition ${
                          progress.difficult.includes(guide.letter)
                            ? 'bg-rose-500/20 border-rose-500 text-rose-300'
                            : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                        }`}
                        title="Flag Difficult"
                      >
                        <Flag className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Center Letter Prompt */}
                  <div className="flex flex-col items-center justify-center text-center space-y-3 my-auto">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">
                      Form the ASL Hand Sign For
                    </span>
                    <div className="text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white via-cyan-100 to-blue-400 select-none">
                      {guide.letter}
                    </div>
                    {guide.signType !== 'Static' && (
                      <div className="max-w-md px-3 py-1.5 rounded-xl bg-amber-950/50 border border-amber-800 text-[11px] text-amber-300">
                        Dynamic movement sign: requires continuous air-drawn motion verified by Temporal ANN.
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs text-slate-400">
                    <span className="flex items-center space-x-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Click card or press Space to reveal verified reference & finger guide</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">F1: {(guide.metrics.f1 * 100).toFixed(2)}%</span>
                  </div>
                </div>

                {/* BACK FACE */}
                <div
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)',
                  }}
                  className="absolute inset-0 bg-[#151E33] border border-cyan-500/40 rounded-2xl p-5 flex flex-col justify-between shadow-xl overflow-y-auto"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <div className="flex items-center space-x-2">
                      <span className="w-8 h-8 rounded-lg bg-blue-600 text-white font-mono font-black flex items-center justify-center">
                        {guide.letter}
                      </span>
                      <div>
                        <div className="text-xs font-bold text-white">Verified Sign Reference & Finger Breakdown</div>
                        <div className="text-[10px] text-slate-400 font-mono">{guide.modelUsed}</div>
                      </div>
                    </div>
                    <span className="text-[10px] text-cyan-400 font-mono">Click to flip front</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 my-3 items-start">
                    <div className="sm:col-span-5 space-y-2">
                      <div className="rounded-xl overflow-hidden bg-[#0B1020] border border-slate-700 aspect-square flex items-center justify-center">
                        <img
                          src={activeImgSrc}
                          alt={`ASL Letter ${guide.letter} Kaggle sample`}
                          onError={() => {
                            if (imgFallbackIdx + 1 < candidateImages.length) {
                              setImgFallbackIdx((i) => i + 1);
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono text-center">
                        Kaggle Dataset Sample · Extracted: {guide.metrics.extractedCount.toLocaleString()}/3,000
                      </div>
                    </div>

                    <div className="sm:col-span-7 space-y-2 text-[11px] text-slate-300">
                      <div className="p-2 rounded-lg bg-[#0B1020] border border-slate-800">
                        <strong className="text-cyan-400">Palm: </strong>
                        {guide.palmOrientation}
                      </div>
                      <div className="p-2 rounded-lg bg-[#0B1020] border border-slate-800 space-y-1">
                        <div><strong className="text-amber-300">Thumb: </strong>{guide.fingerPositions.thumb}</div>
                        <div><strong className="text-cyan-300">Index: </strong>{guide.fingerPositions.index}</div>
                        <div><strong className="text-blue-300">Middle: </strong>{guide.fingerPositions.middle}</div>
                        <div><strong className="text-violet-300">Ring: </strong>{guide.fingerPositions.ring}</div>
                        <div><strong className="text-emerald-300">Pinky: </strong>{guide.fingerPositions.pinky}</div>
                      </div>
                      <div className="p-2 rounded-lg bg-blue-950/30 border border-blue-800/60 text-blue-200">
                        <strong>Tip: </strong>{guide.learningTips}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        Confusable with: {guide.confusableWith.join(', ')}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card Navigation & Mastery Controls */}
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2">
                <button
                  onClick={goPrev}
                  className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>
                <button
                  onClick={handleFlip}
                  className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Flip Card</span>
                </button>
                <button
                  onClick={goNext}
                  className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200"
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    flashcardProgressService.recordAttempt(guide.letter, false);
                    goNext();
                  }}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-700 text-xs font-semibold text-rose-200"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Needs Review</span>
                </button>
                <button
                  onClick={() => {
                    flashcardProgressService.recordAttempt(guide.letter, true);
                    goNext();
                  }}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Got It</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2 text-[11px] text-slate-500 font-mono">
              <Keyboard className="w-3.5 h-3.5" />
              <span>Shortcuts: ← Previous · Space Flip · → Next</span>
            </div>
          </div>

          {/* Live Webcam Practice Check Panel */}
          {showPracticeCam && (
            <div className="lg:col-span-5 space-y-4">
              <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-white flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Live Sign Verification: Target '{guide.letter}'</span>
                  </h3>
                  <span className="text-[10px] font-mono text-slate-400">
                    {guide.letter === 'J' || guide.letter === 'Z' ? 'Temporal ANN' : 'Static ANN'}
                  </span>
                </div>

                {(guide.letter === 'J' || guide.letter === 'Z') && (
                  <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-800 text-[11px] text-amber-200 flex items-start space-x-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      '{guide.letter}' is a dynamic movement sign. Draw it cleanly in the air (~1.5s) for Temporal ANN verification; static stills will not validate motion.
                    </span>
                  </div>
                )}

                <WebcamCanvas
                  onDetection={handleWebcamCheck}
                  className="w-full aspect-[4/3] min-h-[260px]"
                />

                <div className="p-3 rounded-xl bg-[#0B1020] border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Model Output:</span>
                    <span
                      className={`font-mono font-bold ${
                        camVerified || (livePredicted === guide.letter && liveConfidence >= 0.72)
                          ? 'text-emerald-400'
                          : 'text-cyan-400'
                      }`}
                    >
                      {livePredicted
                        ? `'${livePredicted}' (${(liveConfidence * 100).toFixed(1)}%)`
                        : 'Waiting for hand...'}
                    </span>
                  </div>

                  <div className="w-full h-2.5 rounded-full bg-slate-900 border border-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        camVerified ? 'bg-emerald-400' : 'bg-blue-500'
                      }`}
                      style={{ width: `${Math.min(100, (holdCount / REQUIRED_HOLD) * 100)}%` }}
                    />
                  </div>

                  {camVerified && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-xs font-bold text-emerald-400 flex items-center space-x-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Sign '{guide.letter}' Verified!</span>
                      </span>
                      <button
                        onClick={goNext}
                        className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold"
                      >
                        Next Card →
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Heart,
  Coins,
  Trophy,
  Camera,
  CameraOff,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  SkipForward,
  Sparkles,
  ChevronRight,
} from 'lucide-react';
import {
  AlphabetMission,
  ArcadeDifficulty,
  ArcadeGameMode,
  LiveHudSnapshot,
  RunnerSkin,
  WorldConfig,
} from '../types/gameTypes';
import {
  AlphabetRunnerEngine,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
} from '../game/runnerEngine';
import {
  GestureCommand,
  useAslGestureControl,
} from '../hooks/useAslGestureControl';
import { WebcamCanvas } from '../../components/WebcamCanvas';

interface GameplayViewProps {
  world: WorldConfig;
  mode: ArcadeGameMode;
  difficulty: ArcadeDifficulty;
  mission: AlphabetMission;
  skin: RunnerSkin;
  highScore: number;
  muted: boolean;
  gestureCooldownMs: number;
  hasNextWorld: boolean;
  onToggleMute: () => void;
  onRunFinished: (result: {
    outcome: 'game_over' | 'level_complete';
    hud: LiveHudSnapshot;
  }) => void;
  onNextWorld: () => void;
  onExitToSelect: () => void;
}

export const GameplayView: React.FC<GameplayViewProps> = ({
  world,
  mode,
  difficulty,
  mission,
  skin,
  highScore,
  muted,
  gestureCooldownMs,
  hasNextWorld,
  onToggleMute,
  onRunFinished,
  onNextWorld,
  onExitToSelect,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<AlphabetRunnerEngine | null>(null);

  const [runKey, setRunKey] = useState<number>(1);
  const [paused, setPaused] = useState<boolean>(false);
  const [outcome, setOutcome] = useState<'game_over' | 'level_complete' | null>(null);
  const [activeChallengeLetter, setActiveChallengeLetter] = useState<string | null>(null);
  const [challengeVerifiedBanner, setChallengeVerifiedBanner] = useState<{
    letter: string;
    confidence: number;
    modelName: string;
  } | null>(null);
  const [webcamControlsEnabled, setWebcamControlsEnabled] = useState<boolean>(false);

  const [hud, setHud] = useState<LiveHudSnapshot>({
    score: 0,
    runCoins: 0,
    distance: 0,
    speedMultiplier: 1,
    lane: 1,
    lives: difficulty === 'easy' ? 4 : difficulty === 'pro' ? 2 : 3,
    hasShield: false,
    magnetRemainingSec: 0,
    boostRemainingSec: 0,
    collisionsCount: 0,
    collectedTokensThisRun: [],
    missionProgress: 0,
    missionTarget: mission.targetCount,
    missionCompleted: false,
    aslChallengesCleared: 0,
    levelTargetDistance: world.targetDistance,
  });

  const finishedRef = useRef(false);
  const pausedRef = useRef(paused);
  const outcomeRef = useRef(outcome);
  const challengeRef = useRef(activeChallengeLetter);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    outcomeRef.current = outcome;
  }, [outcome]);
  useEffect(() => {
    challengeRef.current = activeChallengeLetter;
  }, [activeChallengeLetter]);

  const handleRestart = useCallback(() => {
    finishedRef.current = false;
    setPaused(false);
    setOutcome(null);
    setActiveChallengeLetter(null);
    setChallengeVerifiedBanner(null);
    setRunKey((k) => k + 1);
  }, []);

  // Initialize or reset engine on runKey / world / mode / difficulty / mission change
  useEffect(() => {
    finishedRef.current = false;
    setPaused(false);
    setOutcome(null);
    setActiveChallengeLetter(null);
    setChallengeVerifiedBanner(null);

    engineRef.current = new AlphabetRunnerEngine({
      world,
      mode,
      difficulty,
      mission,
      skin,
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onTriggerAslChallenge: (targetLetter) => {
          setActiveChallengeLetter(targetLetter);
        },
        onLevelComplete: (snap) => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          setHud(snap);
          setOutcome('level_complete');
          onRunFinished({ outcome: 'level_complete', hud: snap });
        },
        onGameOver: (snap) => {
          if (finishedRef.current) return;
          finishedRef.current = true;
          setHud(snap);
          setOutcome('game_over');
          onRunFinished({ outcome: 'game_over', hud: snap });
        },
      },
    });
  }, [runKey, world, mode, difficulty, mission, skin, onRunFinished]);

  // Keep skin synced if changed
  useEffect(() => {
    engineRef.current?.setSkin(skin);
  }, [skin]);

  // 60fps animation loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const engine = engineRef.current;
      const canvas = canvasRef.current;
      if (engine && canvas) {
        if (!pausedRef.current && !outcomeRef.current && !challengeRef.current) {
          engine.update(dt);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          engine.render(ctx);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [runKey]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.code === 'KeyR') {
        e.preventDefault();
        handleRestart();
        return;
      }

      if (e.code === 'KeyP') {
        e.preventDefault();
        if (!outcomeRef.current && !challengeRef.current) {
          setPaused((prev) => !prev);
        }
        return;
      }

      if (pausedRef.current || outcomeRef.current || challengeRef.current) return;

      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        engineRef.current?.jump();
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        engineRef.current?.slide();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        engineRef.current?.shiftLane(-1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        engineRef.current?.shiftLane(1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRestart]);

  // Auto-pause on tab hide
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden && !outcomeRef.current && !challengeRef.current) {
        setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Optional ASL gesture commands + Paused ASL Challenge verification
  const handleGestureCommand = useCallback((cmd: GestureCommand) => {
    if (outcomeRef.current || challengeRef.current) return;
    if (cmd === 'pause') {
      setPaused(true);
      return;
    }
    if (cmd === 'resume') {
      setPaused(false);
      return;
    }
    if (pausedRef.current) return;
    if (cmd === 'jump') engineRef.current?.jump();
    if (cmd === 'slide') engineRef.current?.slide();
  }, []);

  const handleChallengeVerified = useCallback(
    (letter: string, confidence: number, modelName: string) => {
      if (!challengeRef.current || challengeRef.current !== letter) return;
      engineRef.current?.awardAslChallengeSuccess(letter, 250, 25);
      setChallengeVerifiedBanner({ letter, confidence, modelName });
      window.setTimeout(() => {
        setActiveChallengeLetter(null);
        setChallengeVerifiedBanner(null);
      }, 1100);
    },
    []
  );

  const {
    staticReady,
    temporalReady,
    lastLabel,
    lastConfidence,
    lastTriggeredAction,
    handleDetection,
  } = useAslGestureControl({
    enabled: webcamControlsEnabled,
    cooldownMs: gestureCooldownMs,
    challengeTargetLetter: activeChallengeLetter,
    onCommand: handleGestureCommand,
    onChallengeVerified: handleChallengeVerified,
  });

  const showWebcamPanel = webcamControlsEnabled || activeChallengeLetter !== null;
  const challengeRequiresTemporal =
    activeChallengeLetter === 'J' || activeChallengeLetter === 'Z';
  const challengeModelReady = challengeRequiresTemporal ? temporalReady : staticReady;

  const progressPct =
    mode === 'endless'
      ? Math.min(100, Math.round((hud.distance % 500) / 5))
      : Math.min(100, Math.round((hud.distance / Math.max(1, world.targetDistance)) * 100));

  return (
    <div className="arcade-stage-bg rounded-3xl p-4 sm:p-6 border border-slate-700/70 shadow-2xl space-y-4">
      {/* Top Uncluttered Arcade HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950/75 border border-slate-800 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 font-black text-xs">
            W{world.level}: {world.name}
          </span>
          <span className="text-xs font-bold text-cyan-300 uppercase">
            {mode.replace('_', ' ')} • {difficulty}
          </span>

          <div className="flex items-center space-x-1" title="Lives Remaining">
            {Array.from({ length: Math.max(hud.lives, 0) }).map((_, i) => (
              <Heart key={i} className="w-4 h-4 text-rose-500 fill-rose-500" />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-black tabular-nums">
          <div className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-xl text-white">
            SCORE: <span className="text-cyan-300">{hud.score.toLocaleString()}</span>
          </div>
          <div className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-xl text-amber-300 flex items-center space-x-1">
            <Coins className="w-3.5 h-3.5" />
            <span>{hud.runCoins}</span>
          </div>
          <div className="bg-slate-900 border border-slate-700 px-3 py-1.5 rounded-xl text-emerald-300">
            {hud.distance}m {mode !== 'endless' ? `/ ${world.targetDistance}m` : ''}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setWebcamControlsEnabled((v) => !v)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              webcamControlsEnabled
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
            }`}
            title="Toggle Optional ASL Webcam Gesture Controls"
          >
            {webcamControlsEnabled ? (
              <Camera className="w-3.5 h-3.5" />
            ) : (
              <CameraOff className="w-3.5 h-3.5" />
            )}
            <span className="hidden sm:inline">ASL Cam</span>
          </button>

          <button
            onClick={onToggleMute}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition"
            title={muted ? 'Unmute SFX' : 'Mute SFX'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          <button
            onClick={() => !outcome && !activeChallengeLetter && setPaused((p) => !p)}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition"
            title="Pause / Resume (P)"
          >
            {paused ? <Play className="w-4 h-4 text-emerald-400" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            onClick={handleRestart}
            className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 transition"
            title="Restart Run (R)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={onExitToSelect}
            className="p-2 rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-800 text-rose-200 transition"
            title="Exit to Arcade Hub"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Mission & Active Power-Ups Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <div className="flex-1 min-w-[220px] bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 py-2 space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center space-x-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Mission: {mission.title}</span>
            </span>
            <span className="font-black text-cyan-300 tabular-nums">
              {hud.missionCompleted
                ? 'COMPLETE!'
                : `${hud.missionProgress} / ${hud.missionTarget}`}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  Math.round((hud.missionProgress / Math.max(1, hud.missionTarget)) * 100)
                )}%`,
              }}
            />
          </div>
        </div>

        {/* Active Power-Up Chips (only rendered when active) */}
        <div className="flex flex-wrap items-center gap-2">
          {hud.hasShield && (
            <span className="px-2.5 py-1 rounded-xl bg-sky-500/20 border border-sky-400 text-sky-200 text-xs font-black">
              SHIELD ACTIVE
            </span>
          )}
          {hud.magnetRemainingSec > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-pink-500/20 border border-pink-400 text-pink-200 text-xs font-black tabular-nums">
              MAGNET {hud.magnetRemainingSec}s
            </span>
          )}
          {hud.boostRemainingSec > 0 && (
            <span className="px-2.5 py-1 rounded-xl bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-black tabular-nums">
              TURBO {hud.boostRemainingSec}s
            </span>
          )}
          <span className="px-2.5 py-1 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs font-bold tabular-nums">
            Track: {progressPct}%
          </span>
        </div>
      </div>

      {/* Main Play Stage + Optional Webcam Side Dock */}
      <div className={`grid gap-4 items-start ${showWebcamPanel ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'}`}>
        {/* Game Canvas Container */}
        <div className={showWebcamPanel ? 'xl:col-span-8' : 'w-full'}>
          <div className="relative rounded-2xl overflow-hidden border-4 border-slate-800 bg-slate-950 shadow-2xl mx-auto max-w-[960px]">
            <canvas
              ref={canvasRef}
              width={LOGICAL_WIDTH}
              height={LOGICAL_HEIGHT}
              className="w-full h-auto block aspect-[960/500]"
            />

            {/* PAUSED OVERLAY */}
            {paused && !outcome && !activeChallengeLetter && (
              <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="arcade-card rounded-3xl p-6 max-w-sm w-full text-center space-y-4">
                  <h3 className="text-2xl font-black text-slate-900">Game Paused</h3>
                  <p className="text-xs text-slate-600 font-medium">
                    Press <strong>P</strong> or click Resume — or sign ASL <strong>&quot;D&quot;</strong> if webcam controls are enabled.
                  </p>
                  <div className="space-y-2">
                    <button
                      onClick={() => setPaused(false)}
                      className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm shadow"
                    >
                      Resume Run
                    </button>
                    <button
                      onClick={handleRestart}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm"
                    >
                      Restart World
                    </button>
                    <button
                      onClick={onExitToSelect}
                      className="w-full py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
                    >
                      Back to Hub
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ASL GESTURE BONUS CHALLENGE OVERLAY */}
            {activeChallengeLetter && !outcome && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="arcade-card rounded-3xl p-5 sm:p-6 max-w-md w-full space-y-4 text-center">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-cyan-100 text-cyan-800 text-[11px] font-black uppercase">
                      ASL Gesture Bonus Challenge
                    </span>
                    <span className="text-xs font-black text-emerald-700">+250 pts • +25 Coins</span>
                  </div>

                  {challengeVerifiedBanner ? (
                    <div className="py-6 space-y-2">
                      <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto" />
                      <div className="text-xl font-black text-emerald-700">
                        Verified Sign &quot;{challengeVerifiedBanner.letter}&quot;!
                      </div>
                      <p className="text-xs text-slate-600">
                        Model: <strong>{challengeVerifiedBanner.modelName}</strong> (
                        {Math.round(challengeVerifiedBanner.confidence * 100)}%)
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-center gap-4">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white font-black text-5xl flex items-center justify-center shadow-lg">
                          {activeChallengeLetter}
                        </div>
                        <div className="text-left space-y-1">
                          <div className="text-sm font-black text-slate-900">
                            Perform ASL Letter &quot;{activeChallengeLetter}&quot;
                          </div>
                          <p className="text-xs text-slate-600">
                            {challengeRequiresTemporal
                              ? 'Dynamic motion letter (J/Z) — checked via Temporal ANN.'
                              : 'Static handshape — checked via Static ANN in the side camera panel.'}
                          </p>
                          <img
                            src={`/dataset/test/${activeChallengeLetter}_test.jpg`}
                            alt={`ASL ${activeChallengeLetter} reference`}
                            className="w-16 h-16 rounded-xl object-cover border border-slate-300 mt-1"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        </div>
                      </div>

                      {!challengeModelReady ? (
                        <div className="bg-amber-50 border border-amber-300 rounded-xl p-3 text-xs text-amber-900 flex items-start space-x-2 text-left">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          <span>
                            {challengeRequiresTemporal
                              ? 'Temporal Dynamic ANN model is not loaded yet.'
                              : 'Static ASL ANN model is not loaded yet.'}{' '}
                            Webcam verification is unavailable right now — you can skip and keep playing with the keyboard.
                          </span>
                        </div>
                      ) : (
                        <div className="bg-slate-100 rounded-xl px-3 py-2 text-xs text-slate-700">
                          Start the camera or test an image in the side panel. Live detection:{' '}
                          <strong className="text-indigo-700">
                            {lastLabel
                              ? `${lastLabel} (${Math.round(lastConfidence * 100)}%)`
                              : 'Waiting for hand...'}
                          </strong>
                        </div>
                      )}

                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setActiveChallengeLetter(null)}
                          className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-black"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          <span>Skip Challenge & Resume</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* LEVEL COMPLETE OVERLAY */}
            {outcome === 'level_complete' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="arcade-card rounded-3xl p-6 max-w-md w-full text-center space-y-4">
                  <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black">
                    <Trophy className="w-3.5 h-3.5" />
                    <span>WORLD {world.level} CLEARED!</span>
                  </div>
                  <h3 className="text-2xl font-black text-slate-900">{world.name} Complete</h3>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Score</div>
                      <div className="text-base font-black text-indigo-700 tabular-nums">
                        {hud.score.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Coins</div>
                      <div className="text-base font-black text-amber-600 tabular-nums">
                        +{hud.runCoins}
                      </div>
                    </div>
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Letters</div>
                      <div className="text-base font-black text-cyan-700 tabular-nums">
                        {hud.collectedTokensThisRun.length}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {hasNextWorld && (
                      <button
                        onClick={onNextWorld}
                        className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm shadow"
                      >
                        <span>Next World</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      onClick={handleRestart}
                      className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm"
                    >
                      Play Again
                    </button>
                    <button
                      onClick={onExitToSelect}
                      className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
                    >
                      Worlds & Shop
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* GAME OVER OVERLAY */}
            {outcome === 'game_over' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="arcade-card rounded-3xl p-6 max-w-md w-full text-center space-y-4">
                  <h3 className="text-2xl font-black text-rose-600">Game Over!</h3>
                  {hud.score > highScore && (
                    <div className="inline-block px-3 py-1 rounded-full bg-amber-300 text-slate-950 font-black text-xs">
                      NEW PERSONAL BEST!
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Final Score</div>
                      <div className="text-lg font-black text-slate-900 tabular-nums">
                        {hud.score.toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Personal Best</div>
                      <div className="text-lg font-black text-indigo-700 tabular-nums">
                        {Math.max(highScore, hud.score).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Coins Earned</div>
                      <div className="text-lg font-black text-amber-600 tabular-nums">
                        +{hud.runCoins}
                      </div>
                    </div>
                    <div className="bg-slate-100 rounded-xl p-2.5">
                      <div className="text-slate-500 font-bold">Distance</div>
                      <div className="text-lg font-black text-emerald-700 tabular-nums">
                        {hud.distance}m
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      onClick={handleRestart}
                      className="flex items-center space-x-1.5 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-black text-sm shadow"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Restart Run</span>
                    </button>
                    <button
                      onClick={onExitToSelect}
                      className="px-4 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-sm"
                    >
                      Modes & Shop
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Mobile / Click Touch Controls directly below Canvas */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-3">
            <button
              onClick={() => engineRef.current?.shiftLane(-1)}
              className="arcade-btn-press flex items-center space-x-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl text-xs font-bold"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Lane Up</span>
            </button>
            <button
              onClick={() => engineRef.current?.jump()}
              className="arcade-btn-press flex items-center space-x-1 bg-blue-600 hover:bg-blue-500 border-b-4 border-blue-800 text-white px-5 py-2 rounded-xl text-xs font-black"
            >
              <ArrowUp className="w-4 h-4" />
              <span>Jump</span>
            </button>
            <button
              onClick={() => engineRef.current?.slide()}
              className="arcade-btn-press flex items-center space-x-1 bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-slate-950 px-5 py-2 rounded-xl text-xs font-black"
            >
              <ArrowDown className="w-4 h-4" />
              <span>Slide</span>
            </button>
            <button
              onClick={() => engineRef.current?.shiftLane(1)}
              className="arcade-btn-press flex items-center space-x-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white px-4 py-2 rounded-xl text-xs font-bold"
            >
              <span>Lane Down</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Docked Webcam Panel */}
        {showWebcamPanel && (
          <div className="xl:col-span-4 bg-slate-950/85 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-cyan-300">
                SIGNOVA Gesture Feed
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  staticReady
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {staticReady ? 'Static ANN Ready' : 'Model Unavailable'}
              </span>
            </div>

            <WebcamCanvas
              onDetection={handleDetection}
              className="aspect-video w-full"
            />

            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-300">
                <span>Detected Letter:</span>
                <span className="font-black text-cyan-300 tabular-nums">
                  {lastLabel ? `${lastLabel} (${Math.round(lastConfidence * 100)}%)` : '--'}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>Last Gesture Command:</span>
                <span className="font-bold text-emerald-300">
                  {lastTriggeredAction || 'None'}
                </span>
              </div>
              <div className="text-[11px] text-slate-400 pt-1">
                Controls: <strong>A</strong>=Jump • <strong>B</strong>=Slide •{' '}
                <strong>C</strong>=Pause • <strong>D</strong>=Resume (Cooldown {gestureCooldownMs}ms)
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

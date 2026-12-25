import React, { useEffect, useRef } from 'react';
import {
  Play,
  Compass,
  HelpCircle,
  Trophy,
  Coins,
  Sparkles,
  Volume2,
  VolumeX,
  User,
  Award,
  Camera,
} from 'lucide-react';
import {
  AlphabetMission,
  ArcadePersistentData,
  RunnerSkin,
} from '../types/gameTypes';
import { drawCartoonRunner } from '../game/runnerEngine';

interface GameWelcomeScreenProps {
  data: ArcadePersistentData;
  equippedSkin: RunnerSkin;
  dailyMission: AlphabetMission;
  onUpdatePlayerName: (name: string) => void;
  onToggleMute: () => void;
  onQuickPlay: () => void;
  onOpenSelect: () => void;
  onOpenInstructions: () => void;
}

export const GameWelcomeScreen: React.FC<GameWelcomeScreenProps> = ({
  data,
  equippedSkin,
  dailyMission,
  onUpdatePlayerName,
  onToggleMute,
  onQuickPlay,
  onOpenSelect,
  onOpenInstructions,
}) => {
  const mascotCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = mascotCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    let lastTs = performance.now();

    const renderMascot = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      phase += dt * 11;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Sunny sky backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, 145);
      sky.addColorStop(0, '#38bdf8');
      sky.addColorStop(1, '#bae6fd');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, 145);

      // Animated clouds
      const cloudShift = (phase * 14) % (w + 120);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      for (const base of [80, 240]) {
        const cx = ((base - cloudShift + w + 120) % (w + 120)) - 60;
        ctx.beginPath();
        ctx.arc(cx, 44, 18, 0, Math.PI * 2);
        ctx.arc(cx + 18, 39, 22, 0, Math.PI * 2);
        ctx.arc(cx + 38, 45, 16, 0, Math.PI * 2);
        ctx.fill();
      }

      // Grass track
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(0, 142, w, h - 142);
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(0, 140, w, 6);

      // Floating collectible letter tiles
      const letters = ['S', 'I', 'G', 'N'];
      letters.forEach((ltr, idx) => {
        const lx = 55 + idx * 62;
        const ly = 56 + Math.sin(phase * 0.35 + idx) * 6;
        ctx.fillStyle = idx % 2 === 0 ? '#06b6d4' : '#f59e0b';
        ctx.beginPath();
        ctx.roundRect(lx - 14, ly - 14, 28, 28, 7);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ltr, lx, ly + 1);
      });

      drawCartoonRunner(ctx, {
        x: w * 0.5,
        y: 168,
        skin: equippedSkin,
        runPhase: phase,
        isJumping: false,
        isSliding: false,
        hasShield: false,
        hasMagnet: false,
        hasBoost: false,
        invulnBlink: false,
        scale: 1.28,
      });

      rafId = requestAnimationFrame(renderMascot);
    };

    rafId = requestAnimationFrame(renderMascot);
    return () => cancelAnimationFrame(rafId);
  }, [equippedSkin]);

  return (
    <div className="arcade-stage-bg rounded-3xl p-6 sm:p-8 border border-slate-700/70 shadow-2xl space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <span className="px-3 py-1 rounded-full bg-amber-400 text-slate-950 font-black text-xs tracking-wider uppercase shadow">
            SIGNOVA Arcade
          </span>
          <span className="text-xs text-cyan-200 font-semibold flex items-center space-x-1.5">
            <Camera className="w-3.5 h-3.5 text-cyan-300" />
            <span>Keyboard + Optional ASL Gesture Mode</span>
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 bg-slate-900/70 border border-slate-700 rounded-xl px-3 py-1.5">
            <User className="w-4 h-4 text-cyan-400 shrink-0" />
            <input
              type="text"
              maxLength={18}
              value={data.playerName}
              onChange={(e) => onUpdatePlayerName(e.target.value)}
              placeholder="Player Name"
              aria-label="Player Name"
              className="bg-transparent text-white text-xs font-bold focus:outline-none w-28"
            />
          </div>

          <button
            onClick={onToggleMute}
            className="flex items-center space-x-1.5 bg-slate-900/70 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold transition"
            title={data.muted ? 'Unmute Arcade SFX' : 'Mute Arcade SFX'}
          >
            {data.muted ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-400" />
                <span>Muted</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>SFX On</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Hero Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-5">
          <div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white leading-tight">
              SIGNOVA –{' '}
              <span className="bg-gradient-to-r from-amber-300 via-yellow-200 to-cyan-300 bg-clip-text text-transparent">
                ALPHABET RUNNER
              </span>
            </h1>
            <p className="text-sm sm:text-base text-cyan-100/90 mt-2 font-medium max-w-xl">
              Sprint through 4 vibrant alphabet worlds, dodge obstacles across 3 lanes, collect A–Z tokens, and pause for live webcam ASL bonus challenges powered by SIGNOVA.
            </p>
          </div>

          {/* Stat Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-slate-900/75 border border-slate-700/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold uppercase text-amber-300 flex items-center space-x-1">
                <Trophy className="w-3.5 h-3.5" />
                <span>Best Score</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {data.highScore.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-700/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold uppercase text-yellow-300 flex items-center space-x-1">
                <Coins className="w-3.5 h-3.5" />
                <span>Coin Vault</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {data.totalCoins.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-700/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold uppercase text-cyan-300 flex items-center space-x-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tokens A–Z</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {data.collectedLetters.length} / 26
              </div>
            </div>

            <div className="bg-slate-900/75 border border-slate-700/80 rounded-2xl p-3">
              <div className="text-[11px] font-bold uppercase text-emerald-300 flex items-center space-x-1">
                <Award className="w-3.5 h-3.5" />
                <span>Missions Done</span>
              </div>
              <div className="text-xl font-black text-white tabular-nums mt-0.5">
                {data.completedMissionIds.length}
              </div>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              onClick={onQuickPlay}
              className="arcade-btn-press flex items-center space-x-2.5 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 px-7 py-3.5 rounded-2xl font-black text-base shadow-xl shadow-emerald-500/25 border-b-4 border-emerald-700"
            >
              <Play className="w-5 h-5 fill-slate-950" />
              <span>Play Adventure</span>
            </button>

            <button
              onClick={onOpenSelect}
              className="arcade-btn-press flex items-center space-x-2 bg-amber-400 hover:bg-amber-300 text-slate-950 px-5 py-3.5 rounded-2xl font-extrabold text-sm shadow-lg border-b-4 border-amber-600"
            >
              <Compass className="w-4 h-4" />
              <span>Worlds, Missions & Skins</span>
            </button>

            <button
              onClick={onOpenInstructions}
              className="arcade-btn-press flex items-center space-x-2 bg-slate-800/90 hover:bg-slate-700 text-white px-4 py-3.5 rounded-2xl font-bold text-sm border border-slate-600"
            >
              <HelpCircle className="w-4 h-4 text-cyan-300" />
              <span>How to Play</span>
            </button>
          </div>
        </div>

        {/* Animated Runner Mascot Card */}
        <div className="lg:col-span-5">
          <div className="arcade-card rounded-3xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                Active Runner: {equippedSkin.name}
              </span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                Ready to Dash
              </span>
            </div>

            <canvas
              ref={mascotCanvasRef}
              width={320}
              height={195}
              className="w-full h-auto rounded-2xl border-2 border-slate-200 bg-sky-100 block"
            />

            {/* Daily Mission Box */}
            <div className="rounded-2xl bg-gradient-to-r from-indigo-50 to-cyan-50 border border-indigo-200 p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-indigo-900">
                  {dailyMission.title}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    data.dailyMissionCompleted
                      ? 'bg-emerald-500 text-white'
                      : 'bg-amber-200 text-amber-900'
                  }`}
                >
                  {data.dailyMissionCompleted
                    ? 'Claimed!'
                    : `+${dailyMission.rewardCoins} Coins`}
                </span>
              </div>
              <p className="text-xs text-slate-600">{dailyMission.description}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

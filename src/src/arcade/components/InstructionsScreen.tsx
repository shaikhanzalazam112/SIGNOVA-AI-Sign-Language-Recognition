import React from 'react';
import {
  ArrowLeft,
  Keyboard,
  Camera,
  Zap,
  Shield,
  Magnet,
  Play,
  Info,
} from 'lucide-react';

interface InstructionsScreenProps {
  gestureCooldownMs: number;
  onChangeCooldown: (ms: number) => void;
  onBack: () => void;
  onPlayNow: () => void;
}

export const InstructionsScreen: React.FC<InstructionsScreenProps> = ({
  gestureCooldownMs,
  onChangeCooldown,
  onBack,
  onPlayNow,
}) => {
  return (
    <div className="arcade-stage-bg rounded-3xl p-5 sm:p-8 border border-slate-700/70 shadow-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="flex items-center space-x-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              How to Play & ASL Controls
            </h2>
            <p className="text-xs text-cyan-200">
              Master keyboard moves, power-ups, and optional webcam sign recognition
            </p>
          </div>
        </div>

        <button
          onClick={onPlayNow}
          className="arcade-btn-press flex items-center space-x-2 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 px-5 py-2.5 rounded-xl font-black text-sm shadow-lg border-b-4 border-emerald-700"
        >
          <Play className="w-4 h-4 fill-slate-950" />
          <span>Start Running</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Keyboard Controls */}
        <div className="arcade-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center space-x-2 text-indigo-700 font-black text-sm uppercase tracking-wider">
            <Keyboard className="w-4 h-4" />
            <span>Keyboard Controls</span>
          </div>

          <div className="space-y-2.5 text-xs">
            {[
              { key: 'Space / ↑ Arrow', action: 'Jump over ground hurdles & reach high letter tokens' },
              { key: '↓ Arrow', action: 'Slide under overhead DUCK signs (or fast-fall while airborne)' },
              { key: '← / → Arrows', action: 'Switch cleanly between the 3 track lanes' },
              { key: 'P Key', action: 'Pause or resume the current run' },
              { key: 'R Key', action: 'Instant restart in the active world' },
            ].map((row) => (
              <div
                key={row.key}
                className="flex items-center justify-between gap-3 bg-slate-100 border border-slate-200 rounded-xl px-3.5 py-2.5"
              >
                <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-mono font-bold shrink-0">
                  {row.key}
                </span>
                <span className="text-slate-700 font-semibold text-right">{row.action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Optional Webcam Controls */}
        <div className="arcade-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center space-x-2 text-cyan-700 font-black text-sm uppercase tracking-wider">
            <Camera className="w-4 h-4" />
            <span>Optional Webcam ASL Controls</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              { letter: 'A', cmd: 'Jump', desc: 'Closed fist, thumb along side' },
              { letter: 'B', cmd: 'Slide / Duck', desc: 'Flat open palm, fingers together' },
              { letter: 'C', cmd: 'Pause Game', desc: 'Curved C-hand shape' },
              { letter: 'D', cmd: 'Resume Game', desc: 'Index finger pointing up' },
            ].map((item) => (
              <div
                key={item.letter}
                className="bg-cyan-50 border border-cyan-200 rounded-xl p-3 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="w-7 h-7 rounded-lg bg-cyan-600 text-white font-black flex items-center justify-center text-sm">
                    {item.letter}
                  </span>
                  <span className="font-black text-cyan-950">{item.cmd}</span>
                </div>
                <p className="text-[11px] text-slate-600">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="bg-slate-100 border border-slate-200 rounded-xl p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Gesture Trigger Cooldown</span>
              <span className="text-indigo-700 tabular-nums">{gestureCooldownMs} ms</span>
            </div>
            <input
              type="range"
              min={400}
              max={2000}
              step={100}
              value={gestureCooldownMs}
              onChange={(e) => onChangeCooldown(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
            <p className="text-[11px] text-slate-500">
              Prevents accidental repeated jumps/slides while holding a gesture.
            </p>
          </div>
        </div>
      </div>

      {/* Power-Ups & Educational Integrity Note */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 arcade-card rounded-2xl p-5 space-y-3">
          <div className="text-xs font-black uppercase tracking-wider text-amber-700">
            Arcade Power-Ups & Collectibles
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 space-y-1">
              <div className="font-black text-sky-900 flex items-center space-x-1.5">
                <Shield className="w-4 h-4 text-sky-600" />
                <span>Shield Bubble</span>
              </div>
              <p className="text-slate-600">Absorbs one obstacle collision cleanly.</p>
            </div>
            <div className="p-3 rounded-xl bg-pink-50 border border-pink-200 space-y-1">
              <div className="font-black text-pink-900 flex items-center space-x-1.5">
                <Magnet className="w-4 h-4 text-pink-600" />
                <span>Coin Magnet</span>
              </div>
              <p className="text-slate-600">Pulls nearby coins & letters across lanes for 7s.</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
              <div className="font-black text-amber-900 flex items-center space-x-1.5">
                <Zap className="w-4 h-4 text-amber-600" />
                <span>Turbo Boost</span>
              </div>
              <p className="text-slate-600">Invulnerable high-speed sprint with 2x score rate.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 arcade-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center space-x-2 text-emerald-700 font-black text-xs uppercase tracking-wider">
            <Info className="w-4 h-4" />
            <span>ASL Model & Integrity Note</span>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed">
            Picking up floating letter tiles along the track tracks your <strong>Arcade Token Collection</strong>, which is kept separate from actual hand sign recognition.
          </p>
          <p className="text-xs text-slate-700 leading-relaxed">
            Live ASL Gesture Controls and paused ASL Bonus Challenges reuse SIGNOVA&apos;s trained <strong>Static ANN</strong> (<code className="text-indigo-700">signova_static_ann.keras</code>) for static letters and <strong>Temporal ANN</strong> (<code className="text-indigo-700">signova_temporal_ann.keras</code>) for <strong>J</strong> and <strong>Z</strong>. Keyboard play always works even if no camera or model is active.
          </p>
        </div>
      </div>
    </div>
  );
};

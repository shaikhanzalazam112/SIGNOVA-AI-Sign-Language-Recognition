import React, { useState } from 'react';
import {
  ArrowLeft,
  Play,
  Globe,
  Target,
  Sparkles,
  Trophy,
  Coins,
  Check,
  Lock,
  ShoppingBag,
  Gamepad2,
} from 'lucide-react';
import {
  AlphabetMission,
  ArcadeDifficulty,
  ArcadeGameMode,
  ArcadePersistentData,
  WorldId,
} from '../types/gameTypes';
import { ARCADE_WORLDS } from '../game/worlds';
import { ARCADE_MISSIONS } from '../game/missions';
import { RUNNER_SKINS } from '../game/skins';
import { ASL_CLASSES } from '../../services/staticAnnModel';

type SelectTab = 'worlds' | 'missions' | 'skins' | 'leaderboard';

interface ModeWorldSelectScreenProps {
  data: ArcadePersistentData;
  dailyMission: AlphabetMission;
  selectedWorldId: WorldId;
  selectedMode: ArcadeGameMode;
  selectedDifficulty: ArcadeDifficulty;
  selectedMissionId: string;
  onSelectWorld: (id: WorldId) => void;
  onSelectMode: (mode: ArcadeGameMode) => void;
  onSelectDifficulty: (diff: ArcadeDifficulty) => void;
  onSelectMissionId: (id: string) => void;
  onBuyOrEquipSkin: (skinId: string) => void;
  onStartGame: () => void;
  onBack: () => void;
}

export const ModeWorldSelectScreen: React.FC<ModeWorldSelectScreenProps> = ({
  data,
  dailyMission,
  selectedWorldId,
  selectedMode,
  selectedDifficulty,
  selectedMissionId,
  onSelectWorld,
  onSelectMode,
  onSelectDifficulty,
  onSelectMissionId,
  onBuyOrEquipSkin,
  onStartGame,
  onBack,
}) => {
  const [tab, setTab] = useState<SelectTab>('worlds');
  const allMissions = [dailyMission, ...ARCADE_MISSIONS];

  return (
    <div className="arcade-stage-bg rounded-3xl p-5 sm:p-7 border border-slate-700/70 shadow-2xl space-y-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={onBack}
            className="flex items-center space-x-1.5 bg-slate-900/80 hover:bg-slate-800 text-slate-200 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Welcome</span>
          </button>
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              Adventure Setup & Arcade Hub
            </h2>
            <p className="text-xs text-cyan-200">
              Choose your world, mode, mission, or spend coins on runner skins
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1.5 bg-amber-400/20 border border-amber-400/50 text-amber-200 px-3 py-1.5 rounded-xl text-xs font-black tabular-nums">
            <Coins className="w-4 h-4 text-amber-300" />
            <span>{data.totalCoins.toLocaleString()} Coins</span>
          </div>

          <button
            onClick={onStartGame}
            className="arcade-btn-press flex items-center space-x-2 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 text-slate-950 px-5 py-2.5 rounded-xl font-black text-sm shadow-lg border-b-4 border-emerald-700"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Launch Run</span>
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex flex-wrap gap-2 bg-slate-950/60 p-1.5 rounded-2xl border border-slate-800">
        {(
          [
            { id: 'worlds', label: 'Modes & 4 Worlds', icon: Globe },
            { id: 'missions', label: 'Missions & A–Z Trophies', icon: Target },
            { id: 'skins', label: 'Runner Skin Shop', icon: ShoppingBag },
            { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                active
                  ? 'bg-amber-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: MODES, DIFFICULTY, 4 WORLDS */}
      {tab === 'worlds' && (
        <div className="space-y-5">
          {/* Mode & Difficulty Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="arcade-card rounded-2xl p-4 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-indigo-700 flex items-center space-x-1.5">
                <Gamepad2 className="w-4 h-4" />
                <span>Game Mode</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'endless',
                      title: 'Endless Run',
                      desc: 'Speed scales endlessly for high scores',
                    },
                    {
                      id: 'mission',
                      title: 'Mission Run',
                      desc: 'Reach world finish & mission goal',
                    },
                    {
                      id: 'asl_challenge',
                      title: 'ASL Bonus',
                      desc: 'Periodic webcam sign challenges',
                    },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    onClick={() => onSelectMode(m.id)}
                    className={`p-3 rounded-xl text-left border-2 transition ${
                      selectedMode === m.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black text-slate-900">{m.title}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {m.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="arcade-card rounded-2xl p-4 space-y-3">
              <div className="text-xs font-black uppercase tracking-wider text-indigo-700 flex items-center space-x-1.5">
                <Sparkles className="w-4 h-4" />
                <span>Difficulty Progression</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    {
                      id: 'easy',
                      title: 'Easy',
                      desc: '4 Lives • 0.85x speed',
                    },
                    {
                      id: 'normal',
                      title: 'Normal',
                      desc: '3 Lives • 1.0x speed',
                    },
                    {
                      id: 'pro',
                      title: 'Pro',
                      desc: '2 Lives • 1.22x speed',
                    },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => onSelectDifficulty(d.id)}
                    className={`p-3 rounded-xl text-left border-2 transition ${
                      selectedDifficulty === d.id
                        ? 'border-emerald-600 bg-emerald-50'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="text-xs font-black text-slate-900">{d.title}</div>
                    <div className="text-[11px] text-slate-600 mt-0.5">{d.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 4 Worlds Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ARCADE_WORLDS.map((world) => {
              const active = selectedWorldId === world.id;
              return (
                <button
                  key={world.id}
                  onClick={() => onSelectWorld(world.id)}
                  className={`rounded-2xl overflow-hidden text-left border-4 transition-all ${
                    active
                      ? 'border-amber-400 scale-[1.01] shadow-xl shadow-amber-500/20'
                      : 'border-slate-700/80 hover:border-slate-500'
                  } bg-white`}
                >
                  {/* Visual Swatch Banner */}
                  <div
                    className="h-24 p-3 flex flex-col justify-between relative"
                    style={{
                      background: `linear-gradient(180deg, ${world.skyTop} 0%, ${world.skyBottom} 62%, ${world.groundTop} 62%, ${world.groundBottom} 100%)`,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-slate-950/75 text-white">
                        World {world.level}
                      </span>
                      {active && (
                        <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-black text-white drop-shadow">
                      Goal: {world.targetDistance}m
                    </span>
                  </div>

                  <div className="p-3.5 space-y-1">
                    <div className="text-sm font-black text-slate-900">{world.name}</div>
                    <p className="text-xs text-slate-600 leading-snug">{world.subtitle}</p>
                    <div className="pt-1 text-[11px] font-bold text-indigo-700 tabular-nums">
                      Speed: {world.baseSpeed} → {world.maxSpeed}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MISSIONS & A-Z TROPHIES */}
      {tab === 'missions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 arcade-card rounded-2xl p-4 space-y-3">
            <div className="text-xs font-black uppercase tracking-wider text-indigo-700">
              Select Active Run Mission
            </div>
            <div className="space-y-2.5">
              {allMissions.map((m) => {
                const isSelected = selectedMissionId === m.id;
                const isDone =
                  m.id.startsWith('daily-')
                    ? data.dailyMissionCompleted
                    : data.completedMissionIds.includes(m.id);

                return (
                  <button
                    key={m.id}
                    onClick={() => onSelectMissionId(m.id)}
                    className={`w-full text-left p-3.5 rounded-xl border-2 transition flex items-center justify-between gap-3 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center space-x-2">
                        <span className="text-sm font-black text-slate-900">{m.title}</span>
                        {isDone && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                            COMPLETED
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600">{m.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-black text-amber-600 tabular-nums">
                        +{m.rewardCoins} Coins
                      </div>
                      <div className="text-[11px] font-bold text-indigo-600 tabular-nums">
                        +{m.rewardScore} pts
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 arcade-card rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase tracking-wider text-indigo-700">
                Collected Alphabet Tokens (A–Z)
              </span>
              <span className="text-xs font-black text-emerald-700 tabular-nums">
                {data.collectedLetters.length} / 26
              </span>
            </div>
            <p className="text-[11px] text-slate-600">
              Tokens collected on the track unlock this alphabet collection grid. To demonstrate ASL hand gestures, try the ASL Bonus Challenges!
            </p>
            <div className="grid grid-cols-6 sm:grid-cols-7 gap-2">
              {ASL_CLASSES.map((letter) => {
                const earned = data.collectedLetters.includes(letter);
                return (
                  <div
                    key={letter}
                    className={`h-10 rounded-xl flex items-center justify-center font-black text-sm border-2 ${
                      earned
                        ? 'bg-gradient-to-br from-cyan-500 to-blue-600 text-white border-cyan-300 shadow-sm'
                        : 'bg-slate-100 text-slate-400 border-slate-200'
                    }`}
                  >
                    {letter}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SKIN SHOP */}
      {tab === 'skins' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {RUNNER_SKINS.map((skin) => {
            const unlocked = data.unlockedSkins.includes(skin.id);
            const equipped = data.equippedSkinId === skin.id;
            const canAfford = data.totalCoins >= skin.cost;

            return (
              <div
                key={skin.id}
                className={`arcade-card rounded-2xl p-4 flex flex-col justify-between space-y-3 ${
                  equipped ? 'ring-4 ring-amber-400' : ''
                }`}
              >
                <div className="space-y-3">
                  <div
                    className="h-20 rounded-xl flex items-center justify-center border border-slate-200 relative overflow-hidden"
                    style={{
                      background: `linear-gradient(135deg, ${skin.primaryColor}, ${skin.secondaryColor})`,
                    }}
                  >
                    <div
                      className="w-11 h-11 rounded-full border-4 border-white shadow-md flex items-center justify-center font-black text-slate-900"
                      style={{ backgroundColor: skin.visorColor }}
                    >
                      S
                    </div>
                    <span
                      className="absolute bottom-1.5 right-2 w-4 h-4 rounded-full border border-white"
                      style={{ backgroundColor: skin.capeColor }}
                      title="Cape color"
                    />
                  </div>

                  <div>
                    <div className="text-sm font-black text-slate-900">{skin.name}</div>
                    <div className="text-xs font-bold text-amber-600 mt-0.5 tabular-nums">
                      {skin.cost === 0 ? 'Starter Skin (Free)' : `${skin.cost} Coins`}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => onBuyOrEquipSkin(skin.id)}
                  disabled={!unlocked && !canAfford}
                  className={`w-full py-2 rounded-xl text-xs font-black flex items-center justify-center space-x-1.5 transition ${
                    equipped
                      ? 'bg-emerald-500 text-white'
                      : unlocked
                      ? 'bg-blue-600 hover:bg-blue-500 text-white'
                      : canAfford
                      ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  {equipped ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Equipped</span>
                    </>
                  ) : unlocked ? (
                    <span>Equip Skin</span>
                  ) : canAfford ? (
                    <span>Unlock ({skin.cost})</span>
                  ) : (
                    <>
                      <Lock className="w-3.5 h-3.5" />
                      <span>Need {skin.cost - data.totalCoins} More</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: LEADERBOARD */}
      {tab === 'leaderboard' && (
        <div className="arcade-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-wider text-indigo-700">
              Local Player High Scores
            </h3>
            <span className="text-xs font-bold text-slate-500">
              Stored locally in browser
            </span>
          </div>

          {data.leaderboard.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500 font-medium">
              No completed runs recorded yet. Launch a run to set your first personal record!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 uppercase font-bold">
                    <th className="py-2 pr-3">Rank</th>
                    <th className="py-2 pr-3">Player</th>
                    <th className="py-2 pr-3">World</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2 pr-3 text-right">Distance</th>
                    <th className="py-2 pr-3 text-right">Coins</th>
                    <th className="py-2 text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.leaderboard.map((entry, idx) => (
                    <tr key={entry.id} className="font-semibold text-slate-800">
                      <td className="py-2.5 pr-3 font-black text-indigo-600 tabular-nums">
                        #{idx + 1}
                      </td>
                      <td className="py-2.5 pr-3">{entry.playerName}</td>
                      <td className="py-2.5 pr-3">{entry.worldName}</td>
                      <td className="py-2.5 pr-3 uppercase text-[10px] text-slate-500">
                        {entry.mode.replace('_', ' ')}
                      </td>
                      <td className="py-2.5 pr-3 text-right tabular-nums">{entry.distance}m</td>
                      <td className="py-2.5 pr-3 text-right text-amber-600 tabular-nums">
                        +{entry.coins}
                      </td>
                      <td className="py-2.5 text-right font-black text-slate-900 tabular-nums">
                        {entry.score.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

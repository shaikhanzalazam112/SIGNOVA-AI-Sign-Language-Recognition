import { ArcadePersistentData, LeaderboardEntry } from '../types/gameTypes';

const ARCADE_STORAGE_KEY = 'signova_alphabet_runner_v1';

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getDefaultArcadeData(): ArcadePersistentData {
  return {
    playerName: 'Player 1',
    highScore: 0,
    totalCoins: 0,
    unlockedSkins: ['scout'],
    equippedSkinId: 'scout',
    collectedLetters: [],
    completedMissionIds: [],
    dailyMissionDate: getTodayIso(),
    dailyMissionCompleted: false,
    dailyMissionProgress: 0,
    muted: false,
    gestureCooldownMs: 800,
    leaderboard: [],
  };
}

export function loadArcadeData(): ArcadePersistentData {
  const defaults = getDefaultArcadeData();
  try {
    const raw = localStorage.getItem(ARCADE_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const today = getTodayIso();
    const sameDay = parsed.dailyMissionDate === today;

    return {
      ...defaults,
      ...parsed,
      unlockedSkins: Array.isArray(parsed.unlockedSkins) ? parsed.unlockedSkins : ['scout'],
      collectedLetters: Array.isArray(parsed.collectedLetters) ? parsed.collectedLetters : [],
      completedMissionIds: Array.isArray(parsed.completedMissionIds)
        ? parsed.completedMissionIds
        : [],
      leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard : [],
      dailyMissionDate: today,
      dailyMissionCompleted: sameDay ? Boolean(parsed.dailyMissionCompleted) : false,
      dailyMissionProgress: sameDay ? Number(parsed.dailyMissionProgress) || 0 : 0,
    };
  } catch {
    return defaults;
  }
}

export function saveArcadeData(data: ArcadePersistentData): void {
  try {
    localStorage.setItem(ARCADE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export function recordRunResult(
  prev: ArcadePersistentData,
  entry: Omit<LeaderboardEntry, 'id' | 'date'>,
  newlyCollectedLetters: string[]
): ArcadePersistentData {
  const fullEntry: LeaderboardEntry = {
    ...entry,
    id: `run-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toLocaleDateString(),
  };

  const mergedLetters = Array.from(
    new Set([...prev.collectedLetters, ...newlyCollectedLetters])
  ).sort();

  const updatedBoard = [...prev.leaderboard, fullEntry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 15);

  const next: ArcadePersistentData = {
    ...prev,
    highScore: Math.max(prev.highScore, entry.score),
    totalCoins: prev.totalCoins + entry.coins,
    collectedLetters: mergedLetters,
    leaderboard: updatedBoard,
  };
  saveArcadeData(next);
  return next;
}

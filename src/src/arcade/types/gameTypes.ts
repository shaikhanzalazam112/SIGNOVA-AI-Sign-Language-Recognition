export type ArcadeScreen =
  | 'welcome'
  | 'select'
  | 'playing'
  | 'instructions';

export type ArcadeGameMode = 'endless' | 'mission' | 'asl_challenge';

export type ArcadeDifficulty = 'easy' | 'normal' | 'pro';

export type WorldId = 'forest' | 'city' | 'rainbow' | 'neon';

export type PowerUpType = 'shield' | 'magnet' | 'boost';

export interface WorldConfig {
  id: WorldId;
  level: number;
  name: string;
  subtitle: string;
  baseSpeed: number;
  maxSpeed: number;
  targetDistance: number;
  skyTop: string;
  skyBottom: string;
  groundTop: string;
  groundBottom: string;
  trackLineColor: string;
  accentColor: string;
  badgeColor: string;
}

export type MissionType =
  | 'collect_specific_count'
  | 'collect_sequence'
  | 'asl_challenge_count'
  | 'reach_score'
  | 'no_collision_distance';

export interface AlphabetMission {
  id: string;
  title: string;
  description: string;
  type: MissionType;
  targetLetter?: string;
  targetSequence?: string[];
  targetCount: number;
  rewardCoins: number;
  rewardScore: number;
}

export interface RunnerSkin {
  id: string;
  name: string;
  cost: number;
  primaryColor: string;
  secondaryColor: string;
  visorColor: string;
  capeColor: string;
  shoeColor: string;
}

export interface LeaderboardEntry {
  id: string;
  playerName: string;
  score: number;
  coins: number;
  distance: number;
  worldName: string;
  mode: ArcadeGameMode;
  date: string;
}

export interface ArcadePersistentData {
  playerName: string;
  highScore: number;
  totalCoins: number;
  unlockedSkins: string[];
  equippedSkinId: string;
  collectedLetters: string[];
  completedMissionIds: string[];
  dailyMissionDate: string;
  dailyMissionCompleted: boolean;
  dailyMissionProgress: number;
  muted: boolean;
  gestureCooldownMs: number;
  leaderboard: LeaderboardEntry[];
}

export interface LiveHudSnapshot {
  score: number;
  runCoins: number;
  distance: number;
  speedMultiplier: number;
  lane: 0 | 1 | 2;
  lives: number;
  hasShield: boolean;
  magnetRemainingSec: number;
  boostRemainingSec: number;
  collisionsCount: number;
  collectedTokensThisRun: string[];
  missionProgress: number;
  missionTarget: number;
  missionCompleted: boolean;
  aslChallengesCleared: number;
  levelTargetDistance: number;
}

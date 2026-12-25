import { AlphabetMission } from '../types/gameTypes';

export const ARCADE_MISSIONS: AlphabetMission[] = [
  {
    id: 'm-collect-5a',
    title: 'Letter Collector: Five A Tokens',
    description: 'Collect 5 floating letter "A" tokens along the track.',
    type: 'collect_specific_count',
    targetLetter: 'A',
    targetCount: 5,
    rewardCoins: 45,
    rewardScore: 300,
  },
  {
    id: 'm-seq-sig',
    title: 'Word Trail: S → I → G',
    description: 'Collect letters S, I, and G in exact sequence order!',
    type: 'collect_sequence',
    targetSequence: ['S', 'I', 'G'],
    targetCount: 3,
    rewardCoins: 65,
    rewardScore: 450,
  },
  {
    id: 'm-asl-bonus',
    title: 'Sign Master Challenge',
    description: 'Complete 2 live ASL webcam bonus sign challenges during your run.',
    type: 'asl_challenge_count',
    targetCount: 2,
    rewardCoins: 90,
    rewardScore: 600,
  },
  {
    id: 'm-score-1500',
    title: 'High-Speed Dash: 1,500 Score',
    description: 'Reach a single-run score of 1,500 points.',
    type: 'reach_score',
    targetCount: 1500,
    rewardCoins: 60,
    rewardScore: 350,
  },
  {
    id: 'm-clean-run',
    title: 'Flawless Run (500m Zero Collisions)',
    description: 'Cover 500m distance without hitting a single obstacle.',
    type: 'no_collision_distance',
    targetCount: 500,
    rewardCoins: 80,
    rewardScore: 550,
  },
];

const DAILY_LETTERS = ['A', 'B', 'C', 'D', 'L', 'O', 'S', 'V', 'W', 'Y'];

export function getDailyAlphabetMission(): AlphabetMission {
  const dayNum = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  const letter = DAILY_LETTERS[dayNum % DAILY_LETTERS.length];
  return {
    id: `daily-${new Date().toISOString().slice(0, 10)}`,
    title: `Daily Mission: Gather 4 "${letter}" Tokens`,
    description: `Collect 4 letter "${letter}" tokens today to claim your daily coin bonus.`,
    type: 'collect_specific_count',
    targetLetter: letter,
    targetCount: 4,
    rewardCoins: 75,
    rewardScore: 400,
  };
}

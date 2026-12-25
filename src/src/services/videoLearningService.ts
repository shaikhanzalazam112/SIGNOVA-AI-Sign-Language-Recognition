import { ASL_CURRICULUM_GUIDES, AslSignGuide } from './aslCurriculumData';

export interface VideoSubtitleCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface VideoSignSegment {
  letter: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  guide: AslSignGuide;
  subtitles: VideoSubtitleCue[];
}

export interface VideoLearningSession {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'All Levels';
  category: string;
  description: string;
  totalDurationSec: number;
  segments: VideoSignSegment[];
}

const SIGN_DURATION_SEC = 10;

function buildSegments(letters: string[]): VideoSignSegment[] {
  let cursor = 0;
  return letters
    .map((ltr) => {
      const guide = ASL_CURRICULUM_GUIDES.find((g) => g.letter === ltr);
      if (!guide) return null;

      const startSec = cursor;
      const endSec = cursor + SIGN_DURATION_SEC;
      cursor = endSec;

      const subtitles: VideoSubtitleCue[] = [
        {
          startSec,
          endSec: startSec + 3.2,
          text: `Sign '${guide.letter}' (${guide.signType}): ${guide.palmOrientation}`,
        },
        {
          startSec: startSec + 3.2,
          endSec: startSec + 6.8,
          text: `Thumb: ${guide.fingerPositions.thumb} | Index: ${guide.fingerPositions.index}`,
        },
        {
          startSec: startSec + 6.8,
          endSec,
          text: `Key Tip: ${guide.learningTips}`,
        },
      ];

      return {
        letter: guide.letter,
        startSec,
        endSec,
        durationSec: SIGN_DURATION_SEC,
        guide,
        subtitles,
      };
    })
    .filter((s): s is VideoSignSegment => s !== null);
}

const SESSION_SPECS: Array<{
  id: string;
  title: string;
  level: VideoLearningSession['level'];
  category: string;
  description: string;
  letters: string[];
}> = [
  {
    id: 'masterclass_az',
    title: 'Complete ASL Fingerspelling Masterclass (A–Z)',
    level: 'All Levels',
    category: 'Full Curriculum',
    description:
      'Step-by-step guided video walkthrough covering all 26 American Sign Language letters from A to Z, including static handshapes and dynamic movement signs J and Z.',
    letters: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  },
  {
    id: 'foundations_ae',
    title: 'Session 1: Foundations — Fist & Open Palm (A–E)',
    level: 'Beginner',
    category: 'Core Handshapes',
    description:
      'Master the five foundational ASL letters (A, B, C, D, E), focusing on thumb placement beside the fist vs. tucked across the palm and curved silhouette clarity.',
    letters: ['A', 'B', 'C', 'D', 'E'],
  },
  {
    id: 'pinch_pointer_fgkhl',
    title: 'Session 2: Pinches & Horizontal Pointers (F, G, H, I, K, L)',
    level: 'Beginner',
    category: 'Extended Fingers',
    description:
      'Practice crisp pinch-loops (F), horizontal pointers (G, H), upright pinky (I), thumb-wedged V (K), and 90-degree right-angle geometry (L).',
    letters: ['F', 'G', 'H', 'I', 'K', 'L'],
  },
  {
    id: 'tucked_thumb_mnost',
    title: 'Session 3: Tucked-Thumb Family & Confusable Pairs (M, N, O, S, T)',
    level: 'Intermediate',
    category: 'Confusion Reduction',
    description:
      'Targeted video drill separating SIGNOVA’s highest-confusion static group: three-finger drape (M) vs. two-finger drape (N), circular loop (O), front-thumb fist (S), and peek-through thumb (T).',
    letters: ['M', 'N', 'O', 'S', 'T'],
  },
  {
    id: 'inverted_spread_pqruvw',
    title: 'Session 4: Inverted & Spread Signs (P, Q, R, U, V, W)',
    level: 'Intermediate',
    category: 'Wrist Rotation & Spread',
    description:
      'Learn downward wrist rotation (P, Q), crossed index-middle fingers (R), tightly paired two-finger posture (U), V-spread, and three-finger spread (W).',
    letters: ['P', 'Q', 'R', 'U', 'V', 'W'],
  },
  {
    id: 'hook_spread_xy',
    title: 'Session 5: Index Hook & Thumb-Pinky Spread (X, Y)',
    level: 'Intermediate',
    category: 'Articulated Joints',
    description:
      'Focus on isolated PIP/DIP knuckle flexion for letter X and wide outer extension of thumb and pinky for letter Y.',
    letters: ['X', 'Y'],
  },
  {
    id: 'dynamic_jz_temporal',
    title: 'Session 6: Dynamic Movement Letters (J & Z — Temporal ANN)',
    level: 'Advanced',
    category: 'Temporal Motion',
    description:
      'Learn the exact air-drawn motion paths required for SIGNOVA’s 30-frame Temporal ANN: the descending pinky J-hook and crisp index Z-zigzag.',
    letters: ['J', 'Z'],
  },
];

export const VIDEO_LEARNING_SESSIONS: VideoLearningSession[] = SESSION_SPECS.map((spec) => {
  const segments = buildSegments(spec.letters);
  return {
    id: spec.id,
    title: spec.title,
    level: spec.level,
    category: spec.category,
    description: spec.description,
    totalDurationSec: segments.length * SIGN_DURATION_SEC,
    segments,
  };
});

export function formatVideoTime(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

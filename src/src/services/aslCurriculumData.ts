import {
  EXACT_CONFUSION_MATRIX_26X26,
  EXTRACTED_COUNTS_PER_CLASS,
  REAL_KAGGLE_METRICS,
} from './benchmarkDataset';
import { ASL_CLASSES } from './staticAnnModel';

export type SignDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';
export type SignMotionType = 'Static' | 'Dynamic (Movement)';

export interface AslSignGuide {
  letter: string;
  signType: SignMotionType;
  modelUsed: string;
  difficulty: SignDifficulty;
  palmOrientation: string;
  fingerPositions: {
    thumb: string;
    index: string;
    middle: string;
    ring: string;
    pinky: string;
  };
  learningTips: string;
  confusableWith: string[];
  testImage: string;
  sampleImages: string[];
  metrics: {
    precision: number;
    recall: number;
    f1: number;
    support: number;
    extractedCount: number;
  };
  confusionNeighbors: Array<{ predictedAs: string; count: number }>;
}

const RAW_SIGN_GUIDES: Record<
  string,
  {
    difficulty: SignDifficulty;
    palmOrientation: string;
    fingerPositions: {
      thumb: string;
      index: string;
      middle: string;
      ring: string;
      pinky: string;
    };
    learningTips: string;
    confusableWith: string[];
  }
> = {
  A: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward toward camera, closed fist upright.',
    fingerPositions: {
      thumb: 'Straight upright alongside the side of the curled index finger (not tucked across front).',
      index: 'Curled firmly into the palm.',
      middle: 'Curled firmly into the palm.',
      ring: 'Curled firmly into the palm.',
      pinky: 'Curled firmly into the palm.',
    },
    learningTips: 'Keep the thumb resting vertically on the outer edge of the index knuckle so it stays distinct from S, E, and T.',
    confusableWith: ['S', 'E', 'T', 'O'],
  },
  B: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing straight forward, fingers vertical and together.',
    fingerPositions: {
      thumb: 'Tucked horizontally across the lower center of the palm.',
      index: 'Fully extended straight upward, touching middle finger.',
      middle: 'Fully extended straight upward, touching index and ring.',
      ring: 'Fully extended straight upward.',
      pinky: 'Fully extended straight upward.',
    },
    learningTips: 'Keep all four fingers pressed closely together with no gaps and fold the thumb cleanly across the palm.',
    confusableWith: ['C', 'I', '4'],
  },
  C: {
    difficulty: 'Beginner',
    palmOrientation: 'Side/three-quarter angle so the curved C silhouette is visible.',
    fingerPositions: {
      thumb: 'Curved downward/outward forming the lower jaw of the letter C.',
      index: 'Curved forward and slightly down, parallel to other fingers.',
      middle: 'Curved gently together with index.',
      ring: 'Curved gently together with middle.',
      pinky: 'Curved gently together with ring.',
    },
    learningTips: 'Turn your wrist slightly sideways so the rounded gap between thumb and fingertips forms a clear letter C.',
    confusableWith: ['O', 'L'],
  },
  D: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward/slightly inward.',
    fingerPositions: {
      thumb: 'Tip touches tips of curled middle, ring, and pinky fingers to form a loop.',
      index: 'Fully extended straight upward.',
      middle: 'Curled forward until tip meets the thumb tip.',
      ring: 'Curled forward beside middle finger.',
      pinky: 'Curled forward beside ring finger.',
    },
    learningTips: 'Make sure the index finger points clearly upward while the middle-to-thumb circle remains closed.',
    confusableWith: ['F', 'C'],
  },
  E: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward with curled fingertips resting near thumb.',
    fingerPositions: {
      thumb: 'Folded tightly inward across the lower palm beneath the curled fingertips.',
      index: 'Curled tightly so tip hovers over or rests against the thumb.',
      middle: 'Curled tightly beside index.',
      ring: 'Curled tightly beside middle.',
      pinky: 'Curled tightly beside ring.',
    },
    learningTips: 'Unlike S (fist over thumb), keep the four fingers bent like claws resting above the tucked thumb.',
    confusableWith: ['A', 'S', 'I', 'X'],
  },
  F: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward, upper fingers fanned upward.',
    fingerPositions: {
      thumb: 'Pinches tip-to-tip with index tip to form a tight ring.',
      index: 'Bent downward so tip meets the thumb tip.',
      middle: 'Fully extended upward and slightly spread.',
      ring: 'Fully extended upward and slightly spread.',
      pinky: 'Fully extended upward and slightly spread.',
    },
    learningTips: 'Keep middle, ring, and pinky well separated from the thumb-index pinch so it does not look like O or D.',
    confusableWith: ['D', 'O', 'W'],
  },
  G: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing inward/sideways horizontally.',
    fingerPositions: {
      thumb: 'Extended horizontally parallel beneath/behind the index finger.',
      index: 'Extended horizontally pointing sideways across frame.',
      middle: 'Curled into palm.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Point the index finger horizontally across the camera frame rather than straight toward the lens.',
    confusableWith: ['H', 'Q'],
  },
  H: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing inward/sideways horizontally.',
    fingerPositions: {
      thumb: 'Tucked across palm holding ring and pinky.',
      index: 'Extended horizontally sideways.',
      middle: 'Extended horizontally alongside index finger.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Keep index and middle extended horizontally together; extending only one makes G.',
    confusableWith: ['G', 'U'],
  },
  I: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Folded across the front of the curled middle and ring fingers.',
      index: 'Curled firmly into palm.',
      middle: 'Curled firmly into palm.',
      ring: 'Curled firmly into palm.',
      pinky: 'Extended straight upward.',
    },
    learningTips: 'Keep the pinky upright and steady; downward J-hook motion triggers the Temporal ANN for letter J.',
    confusableWith: ['J', 'Y', 'E'],
  },
  J: {
    difficulty: 'Advanced',
    palmOrientation: 'Starts palm forward in I-pose, then sweeps inward/downward.',
    fingerPositions: {
      thumb: 'Folded across the curled middle and ring fingers throughout the arc.',
      index: 'Curled firmly into palm.',
      middle: 'Curled firmly into palm.',
      ring: 'Curled firmly into palm.',
      pinky: 'Extended upright and traces a smooth J-hook downward and inward.',
    },
    learningTips: 'Dynamic movement sign: extend ONLY your pinky and trace a clear descending J-curve (~1.5s) for Temporal ANN recognition.',
    confusableWith: ['I'],
  },
  K: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Placed upward between the base of the extended index and middle fingers.',
      index: 'Extended straight upward.',
      middle: 'Extended upward and angled slightly forward.',
      ring: 'Curled firmly into palm.',
      pinky: 'Curled firmly into palm.',
    },
    learningTips: 'Push the thumb tip clearly against the middle finger knuckle between index and middle to separate K from V.',
    confusableWith: ['V', 'P', 'R'],
  },
  L: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing straight forward.',
    fingerPositions: {
      thumb: 'Extended horizontally outward at ~90° to the index finger.',
      index: 'Extended straight upward vertically.',
      middle: 'Curled into palm.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Form a clean 90-degree right angle between your thumb and index finger.',
    confusableWith: ['C', 'D'],
  },
  M: {
    difficulty: 'Advanced',
    palmOrientation: 'Palm facing forward with fingers draped forward over the thumb.',
    fingerPositions: {
      thumb: 'Tucked underneath index, middle, and ring fingers (emerges between ring and pinky).',
      index: 'Bent downward over the tucked thumb.',
      middle: 'Bent downward over the tucked thumb.',
      ring: 'Bent downward over the tucked thumb.',
      pinky: 'Curled tightly next to the thumb tip.',
    },
    learningTips: 'Three fingers (index, middle, ring) drape over the thumb. M and N are the highest-confusion pair in the verified 26×26 test matrix.',
    confusableWith: ['N', 'S', 'T'],
  },
  N: {
    difficulty: 'Advanced',
    palmOrientation: 'Palm facing forward with two fingers draped forward over the thumb.',
    fingerPositions: {
      thumb: 'Tucked underneath index and middle fingers (emerges between middle and ring).',
      index: 'Bent downward over the tucked thumb.',
      middle: 'Bent downward over the tucked thumb.',
      ring: 'Curled into palm beside thumb.',
      pinky: 'Curled into palm beside ring.',
    },
    learningTips: 'Only TWO fingers (index and middle) cross over the thumb. N has the lowest extracted dataset yield (1,476) and most frequent confusion with M (13/221 test samples).',
    confusableWith: ['M', 'A', 'B'],
  },
  O: {
    difficulty: 'Beginner',
    palmOrientation: 'Side/three-quarter angle so the closed O ring is clearly visible.',
    fingerPositions: {
      thumb: 'Curved forward until tip touches the fingertips.',
      index: 'Curved down to meet thumb tip.',
      middle: 'Curved together with index to meet thumb tip.',
      ring: 'Curved together with middle.',
      pinky: 'Curved together with ring.',
    },
    learningTips: 'Touch all fingertips cleanly to the thumb tip and angle the hand slightly sideways so MediaPipe tracks the circular loop.',
    confusableWith: ['C', 'A', 'Q'],
  },
  P: {
    difficulty: 'Intermediate',
    palmOrientation: 'Wrist rotated downward so fingers point toward the floor/forward.',
    fingerPositions: {
      thumb: 'Rested between index and middle bases (inverted K shape).',
      index: 'Extended forward/downward.',
      middle: 'Extended downward toward the floor.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'P uses the same handshape as K rotated downward toward the camera floor.',
    confusableWith: ['K', 'Q'],
  },
  Q: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm tilted downward, fingers pointing toward floor.',
    fingerPositions: {
      thumb: 'Extended downward parallel beneath the index finger.',
      index: 'Extended downward pointing toward the floor.',
      middle: 'Curled into palm.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Q is the downward-pointing orientation of G; keep thumb and index clearly separated.',
    confusableWith: ['G', 'P', 'O'],
  },
  R: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Folded across palm holding curled ring and pinky.',
      index: 'Extended upward and crossed behind/under middle finger.',
      middle: 'Extended upward and crossed over index finger.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Cross the middle finger distinctly in front of the index finger so it separates cleanly from U and X.',
    confusableWith: ['U', 'V', 'X'],
  },
  S: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward, closed fist upright.',
    fingerPositions: {
      thumb: 'Wrapped horizontally across the FRONT of the curled index and middle fingers.',
      index: 'Curled tightly into palm behind thumb.',
      middle: 'Curled tightly into palm behind thumb.',
      ring: 'Curled tightly into palm.',
      pinky: 'Curled tightly into palm.',
    },
    learningTips: 'Thumb goes directly ACROSS the front of the fingers (whereas A keeps the thumb upright on the side).',
    confusableWith: ['A', 'E', 'M', 'S'],
  },
  T: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward, closed fist.',
    fingerPositions: {
      thumb: 'Tucked upward between the curled index and middle fingers.',
      index: 'Curled forward over the top of the thumb.',
      middle: 'Curled into palm beside thumb.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Make the thumb tip visibly peek out under the index finger knuckle to distinguish T from A and S.',
    confusableWith: ['A', 'M', 'N', 'X'],
  },
  U: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Folded across palm holding curled ring and pinky.',
      index: 'Extended straight upward, pressed tightly against middle finger.',
      middle: 'Extended straight upward, pressed tightly against index finger.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Keep index and middle fingers pressed tightly side-by-side (spreading them forms V; crossing them forms R).',
    confusableWith: ['V', 'R', 'W'],
  },
  V: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Folded across palm holding curled ring and pinky.',
      index: 'Extended upward and spread apart from middle finger.',
      middle: 'Extended upward and spread apart from index finger.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Spread index and middle fingers into a wide V-shape so they do not merge into U.',
    confusableWith: ['U', 'W', 'R'],
  },
  W: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Folded across palm holding the curled pinky tip down.',
      index: 'Extended upward and spread.',
      middle: 'Extended upward and spread.',
      ring: 'Extended upward and spread.',
      pinky: 'Curled into palm held by thumb.',
    },
    learningTips: 'Spread index, middle, and ring evenly into three clear peaks while keeping the pinky tucked.',
    confusableWith: ['V', 'M', 'R'],
  },
  X: {
    difficulty: 'Intermediate',
    palmOrientation: 'Palm facing forward or slightly angled.',
    fingerPositions: {
      thumb: 'Folded over curled middle, ring, and pinky fingers.',
      index: 'Bent at the PIP/DIP joints into a hook shape (extended base, hooked tip).',
      middle: 'Curled tightly into palm.',
      ring: 'Curled tightly into palm.',
      pinky: 'Curled tightly into palm.',
    },
    learningTips: 'Turn your hand slightly if needed so the hook bend of the index finger is clear vs D or R.',
    confusableWith: ['R', 'D', 'T'],
  },
  Y: {
    difficulty: 'Beginner',
    palmOrientation: 'Palm facing forward.',
    fingerPositions: {
      thumb: 'Extended outward to the side.',
      index: 'Curled firmly into palm.',
      middle: 'Curled firmly into palm.',
      ring: 'Curled firmly into palm.',
      pinky: 'Extended outward/upward.',
    },
    learningTips: 'Extend thumb and pinky strongly outward while keeping the middle three fingers tight against the palm.',
    confusableWith: ['I', 'O'],
  },
  Z: {
    difficulty: 'Advanced',
    palmOrientation: 'Palm facing forward/inward, index finger extended.',
    fingerPositions: {
      thumb: 'Folded over curled middle, ring, and pinky.',
      index: 'Extended upright/forward and draws a sharp Z zigzag in the air.',
      middle: 'Curled into palm.',
      ring: 'Curled into palm.',
      pinky: 'Curled into palm.',
    },
    learningTips: 'Dynamic movement sign: extend ONLY your index finger and trace a crisp Z (right -> diagonal down-left -> right) for Temporal ANN recognition.',
    confusableWith: ['D', 'X', 'G'],
  },
};

export const ASL_CURRICULUM_GUIDES: AslSignGuide[] = ASL_CLASSES.map((letter, rowIdx) => {
  const raw = RAW_SIGN_GUIDES[letter];
  const isDynamic = letter === 'J' || letter === 'Z';
  const metric = REAL_KAGGLE_METRICS[letter];
  const row = EXACT_CONFUSION_MATRIX_26X26[rowIdx] || [];
  const confusionNeighbors = row
    .map((count, colIdx) => ({ predictedAs: ASL_CLASSES[colIdx], count }))
    .filter((entry) => entry.predictedAs !== letter && entry.count > 0)
    .sort((a, b) => b.count - a.count);

  return {
    letter,
    signType: isDynamic ? 'Dynamic (Movement)' : 'Static',
    modelUsed: isDynamic
      ? 'signova_temporal_ann.keras (Temporal 1890-128-64-32-2) + Static start frame'
      : 'signova_static_ann.keras (Static 63-256-128-64-26)',
    difficulty: raw.difficulty,
    palmOrientation: raw.palmOrientation,
    fingerPositions: raw.fingerPositions,
    learningTips: raw.learningTips,
    confusableWith: raw.confusableWith,
    testImage: `/dataset/test/${letter}_test.jpg`,
    sampleImages: [1, 2, 3, 4, 5].map((n) => `/dataset/samples/${letter}/${letter}${n}.jpg`),
    metrics: {
      precision: metric.precision,
      recall: metric.recall,
      f1: metric.f1,
      support: metric.support,
      extractedCount: EXTRACTED_COUNTS_PER_CLASS[letter] ?? 0,
    },
    confusionNeighbors,
  };
});

export function getAslSignGuide(letter: string): AslSignGuide | undefined {
  const upper = letter.trim().toUpperCase();
  return ASL_CURRICULUM_GUIDES.find((g) => g.letter === upper);
}

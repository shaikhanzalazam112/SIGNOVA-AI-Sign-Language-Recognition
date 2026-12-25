import { Landmark } from '../types';

export const LANDMARK_NAMES = [
  'WRIST',
  'THUMB_CMC',
  'THUMB_MCP',
  'THUMB_IP',
  'THUMB_TIP',
  'INDEX_FINGER_MCP',
  'INDEX_FINGER_PIP',
  'INDEX_FINGER_DIP',
  'INDEX_FINGER_TIP',
  'MIDDLE_FINGER_MCP',
  'MIDDLE_FINGER_PIP',
  'MIDDLE_FINGER_DIP',
  'MIDDLE_FINGER_TIP',
  'RING_FINGER_MCP',
  'RING_FINGER_PIP',
  'RING_FINGER_DIP',
  'RING_FINGER_TIP',
  'PINKY_MCP',
  'PINKY_PIP',
  'PINKY_DIP',
  'PINKY_TIP',
];

export const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle
  [5, 9], [9, 10], [10, 11], [11, 12],
  // Ring
  [9, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [13, 17], [17, 18], [18, 19], [19, 20],
  // Palm Base
  [0, 17]
];

/**
 * Extracts raw 63-dimensional MediaPipe coordinates [x0, y0, z0, ..., x20, y20, z20]
 * with NO wrist-relative subtraction.
 * Matches training preprocessing for scaler.joblib and temporal_scaler.joblib.
 */
export function extractRawLandmarks(landmarks: Landmark[]): number[] {
  if (!landmarks || landmarks.length !== 21) {
    return new Array(63).fill(0);
  }
  const features: number[] = new Array(63);
  for (let i = 0; i < 21; i++) {
    const pt = landmarks[i];
    features[i * 3] = Number.isFinite(pt.x) ? pt.x : 0;
    features[i * 3 + 1] = Number.isFinite(pt.y) ? pt.y : 0;
    features[i * 3 + 2] = Number.isFinite(pt.z) ? pt.z : 0;
  }
  return features;
}

export interface LandmarkPreprocessOptions {
  sourceType?: 'webcam' | 'image';
  aspectRatio?: number;
  mirrorX?: boolean;
  alignToKaggleFrame?: boolean;
}

// Reference rigid palm centroid and span measured from scaler.joblib (Kaggle 200x200 training set)
export const KAGGLE_REF_PALM = {
  cx: 0.531157,
  cy: 0.562072,
  span: 0.402879,
};

const PALM_ANCHOR_INDICES = [0, 1, 5, 9, 13, 17];

export function computePalmMetrics63(vec: number[]): { cx: number; cy: number; span: number } {
  let cx = 0;
  let cy = 0;
  for (const idx of PALM_ANCHOR_INDICES) {
    cx += vec[idx * 3];
    cy += vec[idx * 3 + 1];
  }
  cx /= PALM_ANCHOR_INDICES.length;
  cy /= PALM_ANCHOR_INDICES.length;

  const d09 = Math.hypot(vec[9 * 3] - vec[0], vec[9 * 3 + 1] - vec[1]);
  const d517 = Math.hypot(vec[17 * 3] - vec[5 * 3], vec[17 * 3 + 1] - vec[5 * 3 + 1]);
  return { cx, cy, span: d09 + d517 };
}

/**
 * Corrects live webcam (or non-square/distant photo) landmarks for mirroring, video aspect ratio,
 * and camera distance/position so they match the 1:1 Kaggle training coordinate frame of scaler.joblib.
 * Square Kaggle test/sample crops are passed cleanly with zero distortion.
 */
export function canonicalizeLandmarksForKaggle(
  landmarks: Landmark[],
  options?: LandmarkPreprocessOptions
): number[] {
  const raw = extractRawLandmarks(landmarks);
  if (!landmarks || landmarks.length !== 21) return raw;

  const mirrorX = Boolean(options?.mirrorX);
  const aspectRatio = options?.aspectRatio && options.aspectRatio > 0 ? options.aspectRatio : 1.0;

  let meanX = 0;
  const pts: number[] = new Array(63);
  for (let i = 0; i < 21; i++) {
    const x = mirrorX ? 1.0 - raw[i * 3] : raw[i * 3];
    pts[i * 3] = x;
    pts[i * 3 + 1] = raw[i * 3 + 1];
    pts[i * 3 + 2] = raw[i * 3 + 2];
    meanX += x;
  }
  meanX /= 21;

  // Convert normalized [0..1] x and z (both normalized by image width in MediaPipe) to isotropic 1:1 scale
  if (Math.abs(aspectRatio - 1.0) > 0.02) {
    for (let i = 0; i < 21; i++) {
      pts[i * 3] = meanX + (pts[i * 3] - meanX) * aspectRatio;
      pts[i * 3 + 2] = pts[i * 3 + 2] * aspectRatio;
    }
  }

  const cur = computePalmMetrics63(pts);
  const isWebcam = options?.sourceType === 'webcam';
  const isOutOfKaggleScale = cur.span > 1e-4 && (cur.span < 0.27 || cur.span > 0.58);
  const isOffCenter = Math.hypot(cur.cx - KAGGLE_REF_PALM.cx, cur.cy - KAGGLE_REF_PALM.cy) > 0.14;
  const shouldAlign =
    options?.alignToKaggleFrame === true ||
    (options?.alignToKaggleFrame !== false && (isWebcam || isOutOfKaggleScale || isOffCenter || Math.abs(aspectRatio - 1.0) > 0.08));

  if (!shouldAlign || cur.span <= 1e-5) {
    return pts;
  }

  const scale = KAGGLE_REF_PALM.span / cur.span;
  const aligned: number[] = new Array(63);
  for (let i = 0; i < 21; i++) {
    aligned[i * 3] = KAGGLE_REF_PALM.cx + (pts[i * 3] - cur.cx) * scale;
    aligned[i * 3 + 1] = KAGGLE_REF_PALM.cy + (pts[i * 3 + 1] - cur.cy) * scale;
    aligned[i * 3 + 2] = pts[i * 3 + 2] * scale;
  }
  return aligned;
}

/**
 * Extracts isotropic, optionally mirrored 63D landmarks for temporal buffering (preserving real motion).
 */
export function extractIsotropicLandmarks(
  landmarks: Landmark[],
  options?: Pick<LandmarkPreprocessOptions, 'aspectRatio' | 'mirrorX'>
): number[] {
  const raw = extractRawLandmarks(landmarks);
  if (!landmarks || landmarks.length !== 21) return raw;
  const mirrorX = Boolean(options?.mirrorX);
  const aspectRatio = options?.aspectRatio && options.aspectRatio > 0 ? options.aspectRatio : 1.0;

  const out: number[] = new Array(63);
  for (let i = 0; i < 21; i++) {
    const x = mirrorX ? 1.0 - raw[i * 3] : raw[i * 3];
    out[i * 3] = 0.5 + (x - 0.5) * aspectRatio;
    out[i * 3 + 1] = raw[i * 3 + 1];
    out[i * 3 + 2] = raw[i * 3 + 2] * aspectRatio;
  }
  return out;
}

/**
 * Normalizes 21 landmarks into a 63-dimensional translation & scale-invariant feature vector
 * for 3D skeleton visualization and anatomical finger geometry.
 */
export function extractAndNormalizeLandmarks(landmarks: Landmark[]): number[] {
  if (!landmarks || landmarks.length !== 21) {
    return new Array(63).fill(0);
  }

  const wrist = landmarks[0];
  const translated: Landmark[] = landmarks.map((pt) => ({
    x: pt.x - wrist.x,
    y: pt.y - wrist.y,
    z: pt.z - wrist.z,
  }));

  // Find max euclidean distance to scale normalize
  let maxDist = 0;
  for (const pt of translated) {
    const d = Math.sqrt(pt.x * pt.x + pt.y * pt.y + pt.z * pt.z);
    if (d > maxDist) {
      maxDist = d;
    }
  }

  // Prevent division by zero
  const scale = maxDist > 0.00001 ? maxDist : 1.0;

  const features: number[] = [];
  for (const pt of translated) {
    features.push(pt.x / scale);
    features.push(pt.y / scale);
    features.push(pt.z / scale);
  }

  return features;
}

/**
 * Calculates Euclidean distance between two landmarks.
 */
export function getDistance(p1: Landmark, p2: Landmark): number {
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = p1.z - p2.z;
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

/**
 * Calculates joint angle in degrees formed by three points (A -> B -> C, angle at B).
 */
export function getAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
  const v2 = { x: c.x - b.x, y: c.y - b.y, z: c.z - b.z };

  const dot = v1.x * v2.x + v1.y * v2.y + v1.z * v2.z;
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y + v1.z * v1.z);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y + v2.z * v2.z);

  if (mag1 === 0 || mag2 === 0) return 0;

  const cosAngle = Math.max(-1, Math.min(1, dot / (mag1 * mag2)));
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

export interface FingerAnalysis {
  name: string;
  isExtended: boolean;
  state: 'Extended' | 'Curled' | 'Folded';
  angle: number;
}

/**
 * Analyzes states of all 5 fingers from 21 landmarks.
 */
export function analyzeFingers(landmarks: Landmark[]): {
  thumb: FingerAnalysis;
  index: FingerAnalysis;
  middle: FingerAnalysis;
  ring: FingerAnalysis;
  pinky: FingerAnalysis;
} {
  if (!landmarks || landmarks.length !== 21) {
    const dummy: FingerAnalysis = { name: '', isExtended: false, state: 'Folded', angle: 0 };
    return { thumb: dummy, index: dummy, middle: dummy, ring: dummy, pinky: dummy };
  }

  const wrist = landmarks[0];

  // Thumb: check angle at IP (joint 3) and distance between tip (4) and MCP (2) relative to wrist
  const thumbAngle = getAngle(landmarks[2], landmarks[3], landmarks[4]);
  const thumbTipToWrist = getDistance(landmarks[4], wrist);
  const thumbMcpToWrist = getDistance(landmarks[2], wrist);
  const thumbExtended = thumbTipToWrist > thumbMcpToWrist * 1.25 && thumbAngle > 140;

  // Index
  const indexAngle = getAngle(landmarks[5], landmarks[6], landmarks[8]);
  const indexTipToWrist = getDistance(landmarks[8], wrist);
  const indexPipToWrist = getDistance(landmarks[6], wrist);
  const indexExtended = indexTipToWrist > indexPipToWrist && indexAngle > 130;

  // Middle
  const middleAngle = getAngle(landmarks[9], landmarks[10], landmarks[12]);
  const middleTipToWrist = getDistance(landmarks[12], wrist);
  const middlePipToWrist = getDistance(landmarks[10], wrist);
  const middleExtended = middleTipToWrist > middlePipToWrist && middleAngle > 130;

  // Ring
  const ringAngle = getAngle(landmarks[13], landmarks[14], landmarks[16]);
  const ringTipToWrist = getDistance(landmarks[16], wrist);
  const ringPipToWrist = getDistance(landmarks[14], wrist);
  const ringExtended = ringTipToWrist > ringPipToWrist && ringAngle > 130;

  // Pinky
  const pinkyAngle = getAngle(landmarks[17], landmarks[18], landmarks[20]);
  const pinkyTipToWrist = getDistance(landmarks[20], wrist);
  const pinkyPipToWrist = getDistance(landmarks[18], wrist);
  const pinkyExtended = pinkyTipToWrist > pinkyPipToWrist && pinkyAngle > 130;

  const getState = (extended: boolean, angle: number): 'Extended' | 'Curled' | 'Folded' => {
    if (extended) return 'Extended';
    if (angle > 85) return 'Curled';
    return 'Folded';
  };

  return {
    thumb: {
      name: 'Thumb',
      isExtended: thumbExtended,
      state: getState(thumbExtended, thumbAngle),
      angle: Math.round(thumbAngle),
    },
    index: {
      name: 'Index Finger',
      isExtended: indexExtended,
      state: getState(indexExtended, indexAngle),
      angle: Math.round(indexAngle),
    },
    middle: {
      name: 'Middle Finger',
      isExtended: middleExtended,
      state: getState(middleExtended, middleAngle),
      angle: Math.round(middleAngle),
    },
    ring: {
      name: 'Ring Finger',
      isExtended: ringExtended,
      state: getState(ringExtended, ringAngle),
      angle: Math.round(ringAngle),
    },
    pinky: {
      name: 'Pinky Finger',
      isExtended: pinkyExtended,
      state: getState(pinkyExtended, pinkyAngle),
      angle: Math.round(pinkyAngle),
    },
  };
}

import { Landmark } from '../types';

export type TrackedLandmarkKey =
  | 'index_tip'
  | 'pinky_tip'
  | 'thumb_tip'
  | 'wrist'
  | 'all_tips';

export type TrailColorMode = 'velocity' | 'cyan' | 'purple' | 'emerald';

export type GhostGuideType = 'none' | 'J' | 'Z';

export interface TrailPoint {
  x: number; // normalized [0, 1]
  y: number; // normalized [0, 1]
  t: number; // ms timestamp
  speed: number; // normalized units per second
  landmarkId: number;
}

export interface TrailKinematics {
  pointCount: number;
  totalPathLength: number;
  instantSpeed: number;
  peakSpeed: number;
  avgSpeed: number;
  spanX: number;
  spanY: number;
  xReversals: number;
  yReversals: number;
  durationSec: number;
}

export const LANDMARK_TRACK_OPTIONS: Array<{
  key: TrackedLandmarkKey;
  label: string;
  landmarkIds: number[];
  hint: string;
}> = [
  {
    key: 'index_tip',
    label: 'Index Tip (#8)',
    landmarkIds: [8],
    hint: 'Primary trajectory landmark for ASL letter Z zigzag motion.',
  },
  {
    key: 'pinky_tip',
    label: 'Pinky Tip (#20)',
    landmarkIds: [20],
    hint: 'Primary trajectory landmark for ASL letter J descending hook.',
  },
  {
    key: 'thumb_tip',
    label: 'Thumb Tip (#4)',
    landmarkIds: [4],
    hint: 'Tracks thumb arc and wrist rotation transitions.',
  },
  {
    key: 'wrist',
    label: 'Wrist Anchor (#0)',
    landmarkIds: [0],
    hint: 'Measures overall hand translation stability across the frame.',
  },
  {
    key: 'all_tips',
    label: 'All 5 Fingertips',
    landmarkIds: [4, 8, 12, 16, 20],
    hint: 'Multi-finger ribbon trail across thumb, index, middle, ring, and pinky tips.',
  },
];

export const LANDMARK_NAMES: Record<number, string> = {
  0: 'Wrist',
  4: 'Thumb Tip',
  8: 'Index Tip',
  12: 'Middle Tip',
  16: 'Ring Tip',
  20: 'Pinky Tip',
};

/**
 * Canonical normalized [0, 1] guide paths for dynamic ASL gestures J and Z.
 */
export const GHOST_GUIDE_PATHS: Record<
  Exclude<GhostGuideType, 'none'>,
  {
    title: string;
    trackedLandmarkHint: string;
    points: Array<{ x: number; y: number }>;
  }
> = {
  J: {
    title: 'ASL Letter "J" — Descending Pinky Hook',
    trackedLandmarkHint: 'Extend pinky (#20), drop straight down, then scoop upward to the left.',
    points: [
      { x: 0.58, y: 0.24 },
      { x: 0.58, y: 0.36 },
      { x: 0.58, y: 0.5 },
      { x: 0.57, y: 0.62 },
      { x: 0.52, y: 0.72 },
      { x: 0.43, y: 0.75 },
      { x: 0.35, y: 0.7 },
      { x: 0.33, y: 0.6 },
    ],
  },
  Z: {
    title: 'ASL Letter "Z" — Three-Stroke Index Zigzag',
    trackedLandmarkHint: 'Point index (#8): swipe right across top, diagonal down-left, then swipe right.',
    points: [
      { x: 0.28, y: 0.26 },
      { x: 0.7, y: 0.26 },
      { x: 0.3, y: 0.72 },
      { x: 0.72, y: 0.72 },
    ],
  },
};

export function sampleGuidePoint(
  guide: Exclude<GhostGuideType, 'none'>,
  progress01: number
): { x: number; y: number } {
  const pts = GHOST_GUIDE_PATHS[guide].points;
  const t = Math.max(0, Math.min(1, progress01));
  if (pts.length < 2) return pts[0] || { x: 0.5, y: 0.5 };

  const segLengths: number[] = [];
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    const len = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    segLengths.push(len);
    total += len;
  }
  if (total <= 1e-6) return pts[0];

  const target = t * total;
  let accum = 0;
  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accum + segLen >= target || i === segLengths.length - 1) {
      const localT = segLen > 1e-6 ? (target - accum) / segLen : 0;
      const a = pts[i];
      const b = pts[i + 1];
      return {
        x: a.x + (b.x - a.x) * localT,
        y: a.y + (b.y - a.y) * localT,
      };
    }
    accum += segLen;
  }
  return pts[pts.length - 1];
}

export function extractTrackedPoints(
  landmarks: Landmark[],
  landmarkIds: number[],
  mirrorX: boolean,
  prevByLandmark: Map<number, TrailPoint>,
  timestampMs: number
): TrailPoint[] {
  const created: TrailPoint[] = [];
  for (const id of landmarkIds) {
    const lm = landmarks[id];
    if (!lm) continue;
    const nx = Math.max(0, Math.min(1, mirrorX ? 1 - lm.x : lm.x));
    const ny = Math.max(0, Math.min(1, lm.y));
    const prev = prevByLandmark.get(id);
    let speed = 0;
    if (prev) {
      const dt = Math.max(0.008, (timestampMs - prev.t) / 1000);
      const dist = Math.hypot(nx - prev.x, ny - prev.y);
      speed = dist / dt;
    }
    created.push({
      x: nx,
      y: ny,
      t: timestampMs,
      speed,
      landmarkId: id,
    });
  }
  return created;
}

export function computeTrailKinematics(points: TrailPoint[]): TrailKinematics {
  if (points.length === 0) {
    return {
      pointCount: 0,
      totalPathLength: 0,
      instantSpeed: 0,
      peakSpeed: 0,
      avgSpeed: 0,
      spanX: 0,
      spanY: 0,
      xReversals: 0,
      yReversals: 0,
      durationSec: 0,
    };
  }

  let totalPathLength = 0;
  let peakSpeed = 0;
  let speedSum = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let prevDxSign = 0;
  let prevDySign = 0;
  let xReversals = 0;
  let yReversals = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.speed > peakSpeed) peakSpeed = p.speed;
    speedSum += p.speed;

    if (i > 0) {
      const prev = points[i - 1];
      const dx = p.x - prev.x;
      const dy = p.y - prev.y;
      totalPathLength += Math.hypot(dx, dy);

      if (Math.abs(dx) > 0.007) {
        const s = dx > 0 ? 1 : -1;
        if (prevDxSign !== 0 && s !== prevDxSign) xReversals++;
        prevDxSign = s;
      }
      if (Math.abs(dy) > 0.007) {
        const s = dy > 0 ? 1 : -1;
        if (prevDySign !== 0 && s !== prevDySign) yReversals++;
        prevDySign = s;
      }
    }
  }

  const last = points[points.length - 1];
  const first = points[0];
  return {
    pointCount: points.length,
    totalPathLength,
    instantSpeed: last.speed,
    peakSpeed,
    avgSpeed: speedSum / points.length,
    spanX: Math.max(0, maxX - minX),
    spanY: Math.max(0, maxY - minY),
    xReversals,
    yReversals,
    durationSec: Math.max(0, (last.t - first.t) / 1000),
  };
}

export function speedToTrailColor(speed: number, mode: TrailColorMode): string {
  if (mode === 'cyan') return '#22D3EE';
  if (mode === 'purple') return '#A855F7';
  if (mode === 'emerald') return '#34D399';

  // Velocity heatmap: slow slate-cyan -> blue -> purple -> amber-rose fast
  const clamped = Math.min(1, speed / 1.8);
  if (clamped < 0.25) return '#38BDF8';
  if (clamped < 0.5) return '#34D399';
  if (clamped < 0.75) return '#A855F7';
  return '#F59E0B';
}

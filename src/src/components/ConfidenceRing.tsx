import React from 'react';
import { motion } from 'motion/react';

interface ConfidenceRingProps {
  confidence: number; // 0..1
  threshold: number;  // 0..1
  active: boolean;
  label?: string;
  size?: number;
}

export const ConfidenceRing: React.FC<ConfidenceRingProps> = ({
  confidence,
  threshold,
  active,
  label,
  size = 152,
}) => {
  const strokeWidth = 9;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = active ? Math.max(0, Math.min(1, confidence)) : 0;
  const dashOffset = circumference * (1 - clamped);
  const meetsThreshold = active && clamped >= threshold;

  const strokeColor = !active
    ? '#334155'
    : meetsThreshold
    ? '#10B981'
    : '#F59E0B';

  return (
    <div
      className="relative inline-flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(30, 41, 59, 0.85)"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          style={{
            filter: active
              ? `drop-shadow(0 0 8px ${meetsThreshold ? 'rgba(16,185,129,0.55)' : 'rgba(245,158,11,0.5)'})`
              : undefined,
          }}
        />
      </svg>

      {/* Center Display */}
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="text-4xl font-black tracking-tight text-white leading-none">
          {active && label ? label : '--'}
        </span>
        <span
          className={`mt-1.5 text-xs font-mono font-bold tabular-nums ${
            !active ? 'text-slate-500' : meetsThreshold ? 'text-emerald-300' : 'text-amber-300'
          }`}
        >
          {active ? `${(clamped * 100).toFixed(1)}%` : '0.0%'}
        </span>
      </div>
    </div>
  );
};

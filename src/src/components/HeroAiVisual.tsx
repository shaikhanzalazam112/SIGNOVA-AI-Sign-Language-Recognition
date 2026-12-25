import React from 'react';
import { motion } from 'motion/react';
import { Cpu, Hand, Sparkles } from 'lucide-react';

// Canonical 21 MediaPipe hand joints positioned nicely inside a 320x320 stage
const HAND_NODES: Array<{ id: number; x: number; y: number; tip?: boolean }> = [
  { id: 0, x: 158, y: 266 }, // wrist
  // Thumb
  { id: 1, x: 118, y: 244 },
  { id: 2, x: 92, y: 214 },
  { id: 3, x: 74, y: 184 },
  { id: 4, x: 60, y: 154, tip: true },
  // Index
  { id: 5, x: 126, y: 174 },
  { id: 6, x: 118, y: 130 },
  { id: 7, x: 112, y: 94 },
  { id: 8, x: 108, y: 62, tip: true },
  // Middle
  { id: 9, x: 156, y: 164 },
  { id: 10, x: 156, y: 114 },
  { id: 11, x: 156, y: 74 },
  { id: 12, x: 156, y: 42, tip: true },
  // Ring
  { id: 13, x: 186, y: 174 },
  { id: 14, x: 196, y: 126 },
  { id: 15, x: 204, y: 90 },
  { id: 16, x: 210, y: 58, tip: true },
  // Pinky
  { id: 17, x: 214, y: 192 },
  { id: 18, x: 230, y: 154 },
  { id: 19, x: 242, y: 126 },
  { id: 20, x: 252, y: 100, tip: true },
];

const HAND_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [0, 9], [9, 10], [10, 11], [11, 12],
  [0, 13], [13, 14], [14, 15], [15, 16],
  [0, 17], [17, 18], [18, 19], [19, 20],
  [5, 9], [9, 13], [13, 17],
];

export const HeroAiVisual: React.FC = () => {
  return (
    <div className="relative w-full max-w-[430px] mx-auto select-none">
      {/* Outer Glow Aura */}
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-cyan-500/20 via-blue-500/15 to-purple-600/25 blur-2xl opacity-75" />

      <div className="relative glass-panel rounded-3xl p-5 overflow-hidden border border-cyan-500/25">
        {/* Top Holographic Header */}
        <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 pb-3 border-b border-slate-800/80">
          <span className="flex items-center space-x-1.5 text-cyan-300 font-semibold">
            <Hand className="w-3.5 h-3.5" />
            <span>21-LANDMARK NEURAL GRAPH</span>
          </span>
          <span className="text-purple-300">63D · 30F</span>
        </div>

        {/* Interactive Animated SVG Topology */}
        <div className="relative my-2 flex items-center justify-center">
          {/* Orbiting Vector Rings */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="absolute w-64 h-64 rounded-full border border-dashed border-cyan-500/20 pointer-events-none"
          />
          <motion.div
            animate={{ rotate: -360 }}
            transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            className="absolute w-48 h-48 rounded-full border border-purple-500/20 pointer-events-none"
          />

          <svg
            viewBox="0 0 320 300"
            className="w-full max-w-[310px] h-auto relative z-10"
            role="img"
            aria-label="Animated 21-Landmark Hand Topology Visualization"
          >
            <defs>
              <linearGradient id="handBoneGrad" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#3B82F6" />
                <stop offset="50%" stopColor="#22D3EE" />
                <stop offset="100%" stopColor="#A855F7" />
              </linearGradient>
            </defs>

            {/* Connecting Skeleton Edges */}
            {HAND_EDGES.map(([a, b], i) => {
              const p1 = HAND_NODES[a];
              const p2 = HAND_NODES[b];
              return (
                <motion.line
                  key={`${a}-${b}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke="url(#handBoneGrad)"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  initial={{ pathLength: 0, opacity: 0.2 }}
                  animate={{ pathLength: 1, opacity: 0.85 }}
                  transition={{
                    duration: 1.1,
                    delay: i * 0.03,
                    ease: 'easeOut',
                  }}
                />
              );
            })}

            {/* Landmark Nodes */}
            {HAND_NODES.map((node, idx) => (
              <g key={node.id}>
                {node.tip && (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={10}
                    fill="none"
                    stroke="#22D3EE"
                    strokeWidth={1.2}
                    initial={{ scale: 0.7, opacity: 0.7 }}
                    animate={{ scale: [0.85, 1.35, 0.85], opacity: [0.65, 0.1, 0.65] }}
                    transition={{
                      duration: 2.6,
                      delay: idx * 0.12,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                )}
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r={node.id === 0 ? 6 : node.tip ? 5 : 3.5}
                  fill={node.id === 0 ? '#A855F7' : node.tip ? '#22D3EE' : '#60A5FA'}
                  stroke="#050814"
                  strokeWidth={1.5}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.25 + idx * 0.025, type: 'spring', stiffness: 260 }}
                />
              </g>
            ))}
          </svg>
        </div>

        {/* Bottom Dual-Model Spec Strip */}
        <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-slate-800/80 text-[11px]">
          <div className="rounded-xl bg-[#070B19]/90 border border-cyan-500/25 p-2.5">
            <div className="flex items-center space-x-1.5 text-cyan-300 font-semibold">
              <Cpu className="w-3.5 h-3.5" />
              <span>Static ANN</span>
            </div>
            <div className="font-mono text-white font-bold mt-0.5 tabular-nums">99.26% Test</div>
          </div>

          <div className="rounded-xl bg-[#070B19]/90 border border-purple-500/25 p-2.5">
            <div className="flex items-center space-x-1.5 text-purple-300 font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Temporal J &amp; Z</span>
            </div>
            <div className="font-mono text-white font-bold mt-0.5 tabular-nums">94.12% Test</div>
          </div>
        </div>
      </div>
    </div>
  );
};

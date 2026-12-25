import React from 'react';

const PARTICLE_SEEDS = [
  { left: '8%', top: '18%', size: 3, delay: '0s', duration: '7s', color: 'bg-cyan-400' },
  { left: '19%', top: '72%', size: 2, delay: '1.2s', duration: '9s', color: 'bg-blue-400' },
  { left: '34%', top: '28%', size: 2.5, delay: '0.6s', duration: '8s', color: 'bg-purple-400' },
  { left: '49%', top: '84%', size: 2, delay: '2.1s', duration: '7.5s', color: 'bg-cyan-300' },
  { left: '62%', top: '16%', size: 3, delay: '0.9s', duration: '10s', color: 'bg-indigo-400' },
  { left: '74%', top: '58%', size: 2, delay: '1.8s', duration: '8.5s', color: 'bg-cyan-400' },
  { left: '86%', top: '24%', size: 3, delay: '0.4s', duration: '9.2s', color: 'bg-purple-400' },
  { left: '92%', top: '78%', size: 2.5, delay: '2.5s', duration: '7.2s', color: 'bg-blue-300' },
  { left: '26%', top: '48%', size: 2, delay: '3.1s', duration: '11s', color: 'bg-emerald-400' },
  { left: '54%', top: '42%', size: 2, delay: '1.5s', duration: '9.5s', color: 'bg-cyan-300' },
];

export const AmbientBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Subtle Architectural Coordinate Grid */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #38BDF8 1px, transparent 1px), linear-gradient(to bottom, #38BDF8 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Animated Aurora Gradient Orbs */}
      <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-blue-600/15 blur-[130px] animate-aurora-slow" />
      <div className="absolute top-1/4 -right-36 w-[500px] h-[500px] rounded-full bg-purple-600/15 blur-[140px] animate-aurora-reverse" />
      <div className="absolute -bottom-44 left-1/3 w-[560px] h-[420px] rounded-full bg-cyan-500/12 blur-[140px] animate-aurora-slow" />

      {/* Floating Glowing Micro-Particles */}
      {PARTICLE_SEEDS.map((p, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full ${p.color} animate-float-particle`}
          style={{
            left: p.left,
            top: p.top,
            width: `${p.size}px`,
            height: `${p.size}px`,
            animationDelay: p.delay,
            animationDuration: p.duration,
            boxShadow: '0 0 12px currentColor',
          }}
        />
      ))}
    </div>
  );
};

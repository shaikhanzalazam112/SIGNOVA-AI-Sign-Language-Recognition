import React, { useState } from 'react';
import { Landmark } from '../types';
import { LANDMARK_NAMES, HAND_CONNECTIONS } from '../services/featureExtractor';
import { Layers, Crosshair } from 'lucide-react';

interface LandmarkVisualizer3DProps {
  landmarks: Landmark[] | null;
  featureVector?: number[];
}

export const LandmarkVisualizer3D: React.FC<LandmarkVisualizer3DProps> = ({
  landmarks,
  featureVector,
}) => {
  const [selectedJoint, setSelectedJoint] = useState<number>(0);
  const [viewAngle, setViewAngle] = useState<{ yaw: number; pitch: number }>({ yaw: 20, pitch: 15 });

  const hasData = landmarks && landmarks.length === 21;

  // Project 3D point (x, y, z) into 2D isometric viewport
  const project3D = (pt: Landmark, w: number, h: number) => {
    const radYaw = (viewAngle.yaw * Math.PI) / 180;
    const radPitch = (viewAngle.pitch * Math.PI) / 180;

    // Center around wrist (0,0,0)
    const wrist = landmarks ? landmarks[0] : { x: 0.5, y: 0.5, z: 0 };
    const cx = pt.x - wrist.x;
    const cy = pt.y - wrist.y;
    const cz = pt.z - wrist.z;

    // Rotation Yaw (Y axis)
    const x1 = cx * Math.cos(radYaw) + cz * Math.sin(radYaw);
    const z1 = -cx * Math.sin(radYaw) + cz * Math.cos(radYaw);

    // Rotation Pitch (X axis)
    const y2 = cy * Math.cos(radPitch) - z1 * Math.sin(radPitch);
    const z2 = cy * Math.sin(radPitch) + z1 * Math.cos(radPitch);

    // Perspective projection
    const scale = 240;
    const px = w / 2 + x1 * scale;
    const py = h / 2 + y2 * scale;
    return { x: px, y: py, depth: z2 };
  };

  return (
    <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-4">
        <div className="flex items-center space-x-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">21-Landmark 3D Spatial Topology</h3>
        </div>
        <span className="text-xs font-mono text-cyan-400 bg-cyan-950/40 border border-cyan-800/60 px-2 py-0.5 rounded">
          63D Normalized Vector
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1">
        {/* 3D Canvas Projection */}
        <div className="relative bg-[#0B1020] rounded-xl border border-slate-800 flex items-center justify-center min-h-[260px] overflow-hidden">
          {hasData ? (
            <svg className="w-full h-full" viewBox="0 0 320 280">
              {/* Depth Grid Lines */}
              <circle cx="160" cy="140" r="110" fill="none" stroke="#1E293B" strokeDasharray="3 3" />
              <line x1="160" y1="20" x2="160" y2="260" stroke="#1E293B" strokeWidth="0.8" />
              <line x1="30" y1="140" x2="290" y2="140" stroke="#1E293B" strokeWidth="0.8" />

              {/* Connections */}
              {HAND_CONNECTIONS.map(([start, end], i) => {
                const p1 = project3D(landmarks![start], 320, 280);
                const p2 = project3D(landmarks![end], 320, 280);
                return (
                  <line
                    key={i}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    opacity={0.85}
                  />
                );
              })}

              {/* Joints */}
              {landmarks!.map((pt, idx) => {
                const p = project3D(pt, 320, 280);
                const isSelected = selectedJoint === idx;
                const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
                return (
                  <g key={idx} onClick={() => setSelectedJoint(idx)} className="cursor-pointer">
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isSelected ? 7 : isTip ? 5.5 : 4}
                      fill={isSelected ? '#38BDF8' : isTip ? '#06B6D4' : '#818CF8'}
                      stroke={isSelected ? '#FFFFFF' : '#1E293B'}
                      strokeWidth={isSelected ? 2 : 1}
                    />
                    {isSelected && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={12}
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.5"
                        strokeDasharray="2 2"
                        className="animate-spin"
                      />
                    )}
                  </g>
                );
              })}
            </svg>
          ) : (
            <div className="text-center p-6 text-slate-500">
              <Crosshair className="w-8 h-8 mx-auto mb-2 opacity-40 text-slate-400" />
              <p className="text-xs">No active hand landmarks to project.</p>
              <p className="text-[11px] text-slate-600 mt-1">Start camera to stream 3D coordinates</p>
            </div>
          )}

          {/* Perspective controls */}
          {hasData && (
            <div className="absolute bottom-2 left-2 flex items-center space-x-1.5 bg-[#151E33]/80 backdrop-blur-md px-2 py-1 rounded-lg border border-slate-700/60 text-[10px] text-slate-400">
              <span>Rotate:</span>
              <button
                onClick={() => setViewAngle((prev) => ({ ...prev, yaw: prev.yaw - 25 }))}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:text-white"
              >
                ◀
              </button>
              <button
                onClick={() => setViewAngle((prev) => ({ ...prev, yaw: prev.yaw + 25 }))}
                className="px-1.5 py-0.5 rounded bg-slate-800 hover:text-white"
              >
                ▶
              </button>
            </div>
          )}
        </div>

        {/* Coordinate Inspection Table */}
        <div className="flex flex-col h-[260px] bg-[#0B1020] rounded-xl border border-slate-800 p-3 overflow-hidden">
          <div className="flex items-center justify-between text-xs text-slate-400 font-semibold mb-2 pb-1.5 border-b border-slate-800">
            <span>Landmark Joint</span>
            <div className="space-x-3 font-mono text-[11px]">
              <span>X (Norm)</span>
              <span>Y (Norm)</span>
              <span>Z (Depth)</span>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto space-y-1 pr-1">
            {LANDMARK_NAMES.map((name, idx) => {
              const pt = landmarks ? landmarks[idx] : null;
              const isSelected = selectedJoint === idx;
              return (
                <div
                  key={idx}
                  onClick={() => setSelectedJoint(idx)}
                  className={`flex items-center justify-between px-2 py-1 rounded text-xs cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-blue-600/20 text-blue-300 font-semibold border border-blue-500/30'
                      : 'hover:bg-slate-800/40 text-slate-400'
                  }`}
                >
                  <span className="truncate max-w-[120px]">
                    <span className="font-mono text-slate-500 mr-1.5">{idx.toString().padStart(2, '0')}:</span>
                    {name}
                  </span>
                  <div className="flex items-center space-x-2 font-mono text-[11px]">
                    <span className="w-12 text-right">
                      {pt ? pt.x.toFixed(3) : '--'}
                    </span>
                    <span className="w-12 text-right">
                      {pt ? pt.y.toFixed(3) : '--'}
                    </span>
                    <span className="w-12 text-right text-cyan-400">
                      {pt ? pt.z.toFixed(3) : '--'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

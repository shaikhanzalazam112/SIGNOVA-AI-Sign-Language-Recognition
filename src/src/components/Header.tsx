import React, { useEffect, useState } from 'react';
import { Download, Cpu, Activity, CheckCircle2, ShieldCheck, Loader2, Database, AlertCircle } from 'lucide-react';
import { NavSection } from '../types';
import { NAV_GROUPS } from './Sidebar';
import { benchmarkDataset } from '../services/benchmarkDataset';
import { staticAnn } from '../services/staticAnnModel';

interface HeaderProps {
  currentSection: NavSection;
  fps: number;
  latencyMs: number;
  cameraActive: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  currentSection,
  fps,
  latencyMs,
  cameraActive,
}) => {
  const [modelStatus, setModelStatus] = useState(staticAnn.getStatus().status);

  useEffect(() => {
    const sync = () => setModelStatus(staticAnn.getStatus().status);
    sync();
    return staticAnn.subscribe(sync);
  }, []);

  // Find section label and category
  let currentGroup = 'MAIN';
  let currentLabel = 'Home';
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => i.id === currentSection);
    if (item) {
      currentGroup = group.name;
      currentLabel = item.label;
      break;
    }
  }

  return (
    <header className="h-16 bg-[#10172A]/90 backdrop-blur-md border-b border-slate-800 sticky top-0 z-30 px-6 flex items-center justify-between">
      {/* Breadcrumb / Title */}
      <div className="flex items-center space-x-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 bg-slate-800/80 px-2.5 py-1 rounded-md border border-slate-700/60">
          {currentGroup}
        </span>
        <span className="text-slate-600">/</span>
        <h2 className="text-base font-bold text-white tracking-tight">{currentLabel}</h2>
      </div>

      {/* Status & Actions */}
      <div className="flex items-center space-x-4">
        {/* Measured Real-Time Performance Ticker */}
        <div className="hidden md:flex items-center space-x-3 bg-[#151E33] border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
          <div className="flex items-center space-x-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                cameraActive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'
              }`}
            />
            <span className="text-slate-400">FPS:</span>
            <span className="font-mono font-bold text-white">{cameraActive ? fps : 0}</span>
          </div>
          <div className="w-px h-3.5 bg-slate-700" />
          <div className="flex items-center space-x-1.5">
            <Activity className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-slate-400">Pipeline:</span>
            <span className="font-mono font-bold text-cyan-300">
              {cameraActive ? `${latencyMs}ms` : '--'}
            </span>
          </div>
        </div>

        {/* AI Integrity Badge */}
        <div className="hidden lg:flex items-center space-x-1.5 bg-emerald-950/40 border border-emerald-800/50 text-emerald-400 rounded-xl px-2.5 py-1.5 text-xs font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span>Real CV/ANN Only</span>
        </div>

        {/* Model Status Pill */}
        <div className="hidden sm:flex items-center space-x-2 bg-[#151E33] border border-slate-800 rounded-xl px-3 py-1.5 text-xs">
          <Cpu className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-slate-300 font-medium">Static ANN</span>
          {modelStatus === 'loaded' ? (
            <span className="text-emerald-400 flex items-center space-x-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Loaded</span>
            </span>
          ) : modelStatus === 'loading' ? (
            <span className="text-cyan-400 flex items-center space-x-1">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Loading</span>
            </span>
          ) : (
            <span className="text-rose-400 flex items-center space-x-1">
              <AlertCircle className="w-3 h-3" />
              <span>Unavailable</span>
            </span>
          )}
        </div>

        {/* Quick Download ASL Classification Report CSV Button */}
        <button
          onClick={() => {
            const csvStr = benchmarkDataset.exportClassificationReportCsv();
            const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'kaggle_asl_classification_report.csv';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
          }}
          className="hidden sm:flex items-center space-x-1.5 bg-[#151E33] hover:bg-slate-800 border border-slate-700/80 text-cyan-300 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all active:scale-95"
          title="Download Kaggle ASL Classification Report CSV"
        >
          <Database className="w-3.5 h-3.5 text-cyan-400" />
          <span>Kaggle Metrics (CSV)</span>
        </button>

        {/* Direct Download Exact Preview Project ZIP Button */}
        <a
          href="/SIGNOVA_EXACT_PREVIEW_PROJECT.zip"
          download="SIGNOVA_EXACT_PREVIEW_PROJECT.zip"
          className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/25 active:scale-95"
          title="Download exact Preview React + Vite source project, models, dataset assets, and optional Python backend"
        >
          <Download className="w-4 h-4 text-white" />
          <span className="hidden sm:inline">Download Exact Project (ZIP)</span>
          <span className="sm:hidden">ZIP</span>
        </a>
      </div>
    </header>
  );
};

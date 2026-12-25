import React, { useState } from 'react';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { benchmarkDataset, REAL_KAGGLE_METRICS, REAL_TRAINING_EPOCHS } from '../services/benchmarkDataset';
import {
  Cpu,
  Layers,
  Activity,
  Database,
  CheckCircle2,
  AlertTriangle,
  Play,
  ShieldCheck,
  TrendingUp,
  FileSpreadsheet,
  BarChart2,
  Table as TableIcon,
  HelpCircle,
  FileText
} from 'lucide-react';

export const AnnAnalyticsPage: React.FC = () => {
  const staticStatus = staticAnn.getStatus();
  const temporalStatus = temporalAnn.getStatus();
  const evalReport = benchmarkDataset.getEvaluationReport();

  const [activeTab, setActiveTab] = useState<'overview' | 'classification_report' | 'temporal_jz' | 'audit' | 'curves'>('overview');

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950/60 border border-cyan-800/80 px-2.5 py-0.5 rounded-full">
              Research Evaluation Results
            </span>
            <span className="text-xs text-slate-400 font-mono">SZABIST University BSAI 5A</span>
          </div>
          <h2 className="text-lg font-bold text-white mt-1 flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <span>SIGNOVA AI — ANN Architecture & Experimental Evaluation</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Verified model parameters, held-out test performance, dynamic J/Z trajectory comparisons, and dataset extraction audit.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-emerald-950/60 border border-emerald-800/80 px-3.5 py-2 rounded-xl text-xs text-emerald-400 font-bold">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Report & Weights Aligned</span>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          Table 2: Dual-Model Comparison
        </button>
        <button
          onClick={() => setActiveTab('classification_report')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'classification_report'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          Table 1: 26-Class Classification Report
        </button>
        <button
          onClick={() => setActiveTab('temporal_jz')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'temporal_jz'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          Figure 11: J & Z Diagnostic Comparison
        </button>
        <button
          onClick={() => setActiveTab('audit')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'audit'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          Table 3: Dataset Landmark Audit
        </button>
        <button
          onClick={() => setActiveTab('curves')}
          className={`px-3.5 py-2 rounded-xl transition ${
            activeTab === 'curves'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
          }`}
        >
          Figures 5 & 6: Training Histories
        </button>
      </div>

      {/* TAB 1: OVERVIEW & TABLE 2 DUAL MODEL COMPARISON */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Dual Architecture Spec Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Static ANN Details */}
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                    <Cpu className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Static Alphabet ANN (Figure 3)</h3>
                    <span className="text-xs text-slate-400 font-mono">63-256-128-64-26 Architecture</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2.5 py-1 rounded-full flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>99.26% Accuracy</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Input Dimensionality</span>
                  <span className="font-mono text-base font-bold text-white mt-1 block">63 Features</span>
                  <span className="text-[10px] text-slate-500">21 points × (x, y, z)</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Total Parameters</span>
                  <span className="font-mono text-base font-bold text-cyan-400 mt-1 block">58,522</span>
                  <span className="text-[10px] text-slate-500">Weights & Biases</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Normalization & Dropout</span>
                  <span className="font-mono text-base font-bold text-purple-400 mt-1 block">BatchNorm + ReLU</span>
                  <span className="text-[10px] text-slate-500">Dropout: 0.35, 0.25, 0.15</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Output Head</span>
                  <span className="font-mono text-base font-bold text-emerald-400 mt-1 block">26 Classes (A–Z)</span>
                  <span className="text-[10px] text-slate-500">Softmax probability distribution</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-bold text-slate-300">Exact Layer Sequence (Section 4.3):</span>
                <div className="space-y-1 text-xs font-mono">
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Input:</span>
                    <span className="text-cyan-400">raw MediaPipe x, y, z per landmark (63)</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 1:</span>
                    <span className="text-cyan-400">256 ReLU + BatchNorm + Dropout 0.35</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 2:</span>
                    <span className="text-cyan-400">128 ReLU + BatchNorm + Dropout 0.25</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 3:</span>
                    <span className="text-cyan-400">64 ReLU + Dropout 0.15</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Output:</span>
                    <span className="text-emerald-400 font-bold">26 Softmax (A to Z)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Temporal ANN Details */}
            <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Temporal Dynamic ANN (Figure 4)</h3>
                    <span className="text-xs text-slate-400 font-mono">1890-128-64-32-2 Architecture</span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-purple-400 bg-purple-950/60 border border-purple-800 px-2.5 py-1 rounded-full flex items-center space-x-1">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>94.12% Accuracy</span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Input Window</span>
                  <span className="font-mono text-base font-bold text-white mt-1 block">1890 Values</span>
                  <span className="text-[10px] text-slate-500">30 frames × 63 coords (~100ms)</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Total Parameters</span>
                  <span className="font-mono text-base font-bold text-purple-400 mt-1 block">252,514</span>
                  <span className="text-[10px] text-slate-500">Dense weights + biases</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Dynamic Collector</span>
                  <span className="font-mono text-base font-bold text-cyan-400 mt-1 block">3 States</span>
                  <span className="text-[10px] text-slate-500">WAITING, COLLECTING, COOLDOWN</span>
                </div>
                <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
                  <span className="text-slate-400 block text-[11px]">Target Movement Letters</span>
                  <span className="font-mono text-base font-bold text-emerald-400 mt-1 block">J and Z (2)</span>
                  <span className="text-[10px] text-slate-500">Hook & Zig-zag paths</span>
                </div>
              </div>

              <div className="space-y-1.5 pt-2">
                <span className="text-xs font-bold text-slate-300">Exact Layer Sequence (Section 4.4):</span>
                <div className="space-y-1 text-xs font-mono">
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Input:</span>
                    <span className="text-purple-400">1890 features (30 frames × 63 values)</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 1:</span>
                    <span className="text-purple-400">128 ReLU + BatchNorm + Dropout 0.40</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 2:</span>
                    <span className="text-purple-400">64 ReLU + BatchNorm + Dropout 0.30</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Dense 3:</span>
                    <span className="text-purple-400">32 ReLU + Dropout 0.20</span>
                  </div>
                  <div className="bg-[#0B1020] px-3 py-1.5 rounded-lg border border-slate-800 flex justify-between text-slate-300">
                    <span className="text-slate-400">Output:</span>
                    <span className="text-emerald-400 font-bold">2 Softmax (J and Z)</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Table 2: Comparative Results Table From Report */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <TableIcon className="w-4 h-4 text-cyan-400" />
                  <span>Table 2: Held-out Results of the Static and Temporal ANNs</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Reproduced directly from Table 2 of the official SIGNOVA AI Project Report.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#0B1020] text-slate-300 font-mono uppercase text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Item</th>
                    <th className="py-3 px-4 text-cyan-400">Static ANN</th>
                    <th className="py-3 px-4 text-purple-400">Temporal ANN</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 font-mono text-slate-300">
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Input features</td>
                    <td className="py-2.5 px-4 font-bold text-white">63</td>
                    <td className="py-2.5 px-4 font-bold text-white">1890 (30 × 63)</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Architecture</td>
                    <td className="py-2.5 px-4 text-cyan-300">63-256-128-64-26</td>
                    <td className="py-2.5 px-4 text-purple-300">1890-128-64-32-2</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Output classes</td>
                    <td className="py-2.5 px-4 text-white">A to Z (26)</td>
                    <td className="py-2.5 px-4 text-white">J, Z (2)</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Training samples</td>
                    <td className="py-2.5 px-4">43,691</td>
                    <td className="py-2.5 px-4">72 sequences</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Validation samples</td>
                    <td className="py-2.5 px-4">9,363</td>
                    <td className="py-2.5 px-4">14 sequences</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Test samples</td>
                    <td className="py-2.5 px-4 text-white font-bold">9,363</td>
                    <td className="py-2.5 px-4 text-white font-bold">17 sequences</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30 bg-emerald-950/20">
                    <td className="py-2.5 px-4 font-sans font-bold text-emerald-400">Test accuracy</td>
                    <td className="py-2.5 px-4 font-bold text-emerald-400 text-sm">99.26%</td>
                    <td className="py-2.5 px-4 font-bold text-emerald-400 text-sm">94.12%</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Test loss</td>
                    <td className="py-2.5 px-4 text-slate-300">0.0321</td>
                    <td className="py-2.5 px-4 text-slate-300">0.3137</td>
                  </tr>
                  <tr className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 font-sans font-semibold text-slate-400">Epochs trained</td>
                    <td className="py-2.5 px-4">50</td>
                    <td className="py-2.5 px-4">67</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-1">
              <span className="font-bold text-slate-300 flex items-center space-x-1.5">
                <HelpCircle className="w-3.5 h-3.5 text-cyan-400" />
                <span>Note on Scientific Reporting (Section 5.4 & 5.8):</span>
              </span>
              <p>
                The temporal test figures come from 17 test sequences (1 misclassified: one Z predicted as J, 16 correct).
                Because 1 sequence = ~5.9 percentage points, temporal metrics are preliminary and demonstrate why J and Z require movement modeling rather than claiming final convergence.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TABLE 1 STATIC CLASSIFICATION REPORT (9,363 SAMPLES) */}
      {activeTab === 'classification_report' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <TableIcon className="w-4 h-4 text-cyan-400" />
                <span>Table 1: Static ANN Classification Report on Held-Out Test Set</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact Scikit-Learn evaluation results across 9,363 samples (26 classes). Lowest F1 scores for N (0.9537) and M (0.9603).
              </p>
            </div>
            <div className="text-xs font-mono text-cyan-400 bg-[#0B1020] px-3 py-1.5 rounded-xl border border-slate-800">
              Test Accuracy: 99.26% (9,294 / 9,363 correct)
            </div>
          </div>

          <div className="overflow-x-auto max-h-[550px] scrollbar-thin">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#0B1020] text-slate-300 font-mono uppercase text-[11px] border-b border-slate-800 sticky top-0">
                <tr>
                  <th className="py-2.5 px-4">Class</th>
                  <th className="py-2.5 px-4">Precision</th>
                  <th className="py-2.5 px-4">Recall</th>
                  <th className="py-2.5 px-4">F1-Score</th>
                  <th className="py-2.5 px-4">Support</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 font-mono text-slate-300">
                {Object.entries(REAL_KAGGLE_METRICS).map(([letter, m]) => {
                  const isLowest = letter === 'N' || letter === 'M';
                  return (
                    <tr
                      key={letter}
                      className={`hover:bg-slate-800/40 transition ${
                        isLowest ? 'bg-amber-950/20 text-amber-300' : ''
                      }`}
                    >
                      <td className="py-2 px-4 font-bold text-white">{letter}</td>
                      <td className="py-2 px-4">{m.precision.toFixed(4)}</td>
                      <td className="py-2 px-4">{m.recall.toFixed(4)}</td>
                      <td className={`py-2 px-4 font-bold ${isLowest ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {m.f1.toFixed(4)}
                      </td>
                      <td className="py-2 px-4 text-slate-400">{m.support}</td>
                      <td className="py-2 px-4">
                        {isLowest ? (
                          <span className="text-[10px] bg-amber-950/80 text-amber-400 border border-amber-800 px-2 py-0.5 rounded">
                            Lowest F1 (Confused with {letter === 'N' ? 'M' : 'N'})
                          </span>
                        ) : m.f1 === 1.0 ? (
                          <span className="text-[10px] bg-emerald-950/80 text-emerald-400 border border-emerald-800 px-2 py-0.5 rounded">
                            100% Perfect
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400">&gt; 98.4%</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-[#0B1020] font-mono font-bold text-xs border-t border-slate-700">
                <tr>
                  <td className="py-2.5 px-4 text-white">Accuracy</td>
                  <td colSpan={2}></td>
                  <td className="py-2.5 px-4 text-emerald-400 text-sm">0.9926</td>
                  <td className="py-2.5 px-4 text-white">9,363</td>
                  <td></td>
                </tr>
                <tr>
                  <td className="py-2 px-4 text-slate-400">Macro avg</td>
                  <td className="py-2 px-4 text-slate-300">0.9919</td>
                  <td className="py-2 px-4 text-slate-300">0.9916</td>
                  <td className="py-2 px-4 text-cyan-400">0.9917</td>
                  <td className="py-2 px-4 text-slate-400">9,363</td>
                  <td></td>
                </tr>
                <tr>
                  <td className="py-2 px-4 text-slate-400">Weighted avg</td>
                  <td className="py-2 px-4 text-slate-300">0.9927</td>
                  <td className="py-2 px-4 text-slate-300">0.9926</td>
                  <td className="py-2 px-4 text-emerald-400">0.9926</td>
                  <td className="py-2 px-4 text-slate-400">9,363</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Section 5.3 Confusion Explanation */}
          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 text-xs text-slate-400 space-y-2">
            <span className="font-bold text-white flex items-center space-x-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Section 5.3 Analysis: The M and N Confusion Pattern</span>
            </span>
            <p>
              In the confusion matrix (Figure 8), out of 69 total misclassified test samples across all 26 classes,
              the largest single off-diagonal count is <strong>N predicted as M (13 samples)</strong> and <strong>M predicted as N (4 samples)</strong>.
              This accounts for 17 of the total 69 errors. These letters also suffered from the lowest landmark extraction coverage in the dataset audit (N: 49.2%, M: 63.0%).
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: FIGURE 11 J/Z DIAGNOSTIC COMPARISON */}
      {activeTab === 'temporal_jz' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <BarChart2 className="w-4 h-4 text-purple-400" />
                <span>Figure 11: Diagnostic Comparison of Static and Temporal ANNs on J & Z</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Evaluated on all 103 accepted temporal clips (51 J clips, 52 Z clips). Proves why single-frame models fail on motion gestures.
              </p>
            </div>
            <span className="text-xs font-mono text-purple-400 bg-purple-950/60 border border-purple-800 px-3 py-1 rounded-xl">
              From JZ_model_comparison.csv
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* J Letter Comparison Card */}
            <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="font-bold text-white text-sm">Movement Letter J (51 Total Clips)</h4>
                <span className="text-xs font-mono text-cyan-400">Hook Path Trajectory</span>
              </div>

              {/* Static ANN bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Static ANN (Single Frame):</span>
                  <span className="text-rose-400 font-bold">2.0% Correct (1 of 51)</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden">
                  <div className="bg-rose-500 h-full rounded-full" style={{ width: '2.0%' }}></div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Static predictions for J clips: 25 predicted as I, 13 as D, 9 as P. (Single frame resembles static letter I).
                </p>
              </div>

              {/* Temporal ANN bar */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-purple-400 font-semibold">Temporal ANN (30-Frame Sequence):</span>
                  <span className="text-emerald-400 font-bold">100.0% Correct (51 of 51)</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: '100%' }}></div>
                </div>
                <p className="text-[11px] text-emerald-400/80">
                  Perfect 51/51 classification when 30-frame temporal hook trajectory is evaluated!
                </p>
              </div>
            </div>

            {/* Z Letter Comparison Card */}
            <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <h4 className="font-bold text-white text-sm">Movement Letter Z (52 Total Clips)</h4>
                <span className="text-xs font-mono text-cyan-400">Zig-Zag Path Trajectory</span>
              </div>

              {/* Static ANN bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Static ANN (Single Frame):</span>
                  <span className="text-amber-400 font-bold">50.0% Correct (26 of 52)</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden">
                  <div className="bg-amber-500 h-full rounded-full" style={{ width: '50.0%' }}></div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Static predictions for Z clips: 26 misclassified (frequently confused with L, D, T due to index finger posture).
                </p>
              </div>

              {/* Temporal ANN bar */}
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-purple-400 font-semibold">Temporal ANN (30-Frame Sequence):</span>
                  <span className="text-emerald-400 font-bold">96.2% Correct (50 of 52)</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden">
                  <div className="bg-emerald-500 h-full rounded-full" style={{ width: '96.2%' }}></div>
                </div>
                <p className="text-[11px] text-emerald-400/80">
                  50 of 52 correct clips. Overall full-set temporal accuracy is 98.06% (101/103).
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1">
            <span className="font-bold text-cyan-400">Theoretical Conclusion (Section 5.7):</span>
            <p>
              "The result is consistent with the expectation that a single frame cannot distinguish a movement-defined letter from a static one, and it supports the two-model design."
              Mean landmark motion per step is higher for J (mean 0.0119, median 0.0073) than for Z (mean 0.0076, median 0.0053).
            </p>
          </div>
        </div>
      )}

      {/* TAB 4: TABLE 3 LANDMARK EXTRACTION AUDIT */}
      {activeTab === 'audit' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Database className="w-4 h-4 text-cyan-400" />
                <span>Table 3: Landmark Extraction Audit for Static Dataset</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact verification metrics from `dataset_info.json` auditing MediaPipe detection across all 78,000 images.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Original Alphabet Images</span>
              <span className="font-mono text-2xl font-bold text-white mt-1 block">78,000</span>
              <span className="text-[11px] text-slate-500">26 letters × 3,000</span>
            </div>
            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Successfully Extracted</span>
              <span className="font-mono text-2xl font-bold text-emerald-400 mt-1 block">62,417</span>
              <span className="text-[11px] text-slate-500">80.02% Coverage</span>
            </div>
            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Images Without Hand</span>
              <span className="font-mono text-2xl font-bold text-amber-400 mt-1 block">15,583</span>
              <span className="text-[11px] text-slate-500">19.98% Failed Detection</span>
            </div>
            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
              <span className="text-slate-400 text-xs block">Unaccounted Images</span>
              <span className="font-mono text-2xl font-bold text-cyan-400 mt-1 block">0</span>
              <span className="text-[11px] text-slate-500">100% Audit Reconciliation</span>
            </div>
          </div>

          {/* Figure 10: Extraction Coverage Per Letter */}
          <div className="space-y-2 pt-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-white">Figure 10: Extraction Coverage Per Letter (out of 3,000 per class):</span>
              <span className="text-amber-400 font-mono text-[11px]">Letters below 70% highlighted</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs font-mono">
              {[
                { letter: 'A', count: 2280, pct: 76.0 },
                { letter: 'B', count: 2244, pct: 74.8 },
                { letter: 'C', count: 2065, pct: 68.8, low: true },
                { letter: 'D', count: 2569, pct: 85.6 },
                { letter: 'E', count: 2343, pct: 78.1 },
                { letter: 'F', count: 2898, pct: 96.6, high: true },
                { letter: 'G', count: 2548, pct: 84.9 },
                { letter: 'H', count: 2450, pct: 81.7 },
                { letter: 'I', count: 2470, pct: 82.3 },
                { letter: 'J', count: 2640, pct: 88.0 },
                { letter: 'K', count: 2742, pct: 91.4, high: true },
                { letter: 'L', count: 2595, pct: 86.5 },
                { letter: 'M', count: 1891, pct: 63.0, low: true },
                { letter: 'N', count: 1476, pct: 49.2, low: true },
                { letter: 'O', count: 2336, pct: 77.9 },
                { letter: 'P', count: 2113, pct: 70.4 },
                { letter: 'Q', count: 2215, pct: 73.8 },
                { letter: 'R', count: 2607, pct: 86.9 },
                { letter: 'S', count: 2627, pct: 87.6 },
                { letter: 'T', count: 2398, pct: 79.9 },
                { letter: 'U', count: 2551, pct: 85.0 },
                { letter: 'V', count: 2594, pct: 86.5 },
                { letter: 'W', count: 2501, pct: 83.4 },
                { letter: 'X', count: 2233, pct: 74.4 },
                { letter: 'Y', count: 2626, pct: 87.5 },
                { letter: 'Z', count: 2418, pct: 80.6 }
              ].map((item) => (
                <div
                  key={item.letter}
                  className={`p-2 rounded-lg border flex justify-between items-center ${
                    item.low
                      ? 'bg-amber-950/30 border-amber-800 text-amber-300'
                      : item.high
                      ? 'bg-emerald-950/20 border-emerald-800 text-emerald-300'
                      : 'bg-[#0B1020] border-slate-800 text-slate-300'
                  }`}
                >
                  <span className="font-bold">{item.letter}:</span>
                  <span className="text-[11px]">{item.pct.toFixed(1)}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: FIGURES 5 & 6 TRAINING HISTORIES */}
      {activeTab === 'curves' && (
        <div className="space-y-6">
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                  <TrendingUp className="w-4 h-4 text-cyan-400" />
                  <span>Figure 5: Static ANN 50-Epoch Training & Validation Progression</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Trained for 50 epochs on 43,691 training samples, validated on 9,363 samples. Learning rate stepped down to 6.25e-5.
                </p>
              </div>
              <span className="text-xs font-mono text-cyan-400 bg-[#0B1020] px-3 py-1 rounded-xl border border-slate-800">
                Final Val Acc: 99.17% · Val Loss: 0.0349
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono text-left">
                <thead className="bg-[#0B1020] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Epoch</th>
                    <th className="py-2 px-3">Train Acc</th>
                    <th className="py-2 px-3">Val Acc</th>
                    <th className="py-2 px-3">Train Loss</th>
                    <th className="py-2 px-3">Val Loss</th>
                    <th className="py-2 px-3">Learning Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {REAL_TRAINING_EPOCHS.map((r) => (
                    <tr key={r.epoch} className="hover:bg-slate-800/30">
                      <td className="py-1.5 px-3 font-bold text-white">{r.epoch}</td>
                      <td className="py-1.5 px-3 text-cyan-400">{(r.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-1.5 px-3 text-emerald-400 font-semibold">{(r.val_accuracy * 100).toFixed(2)}%</td>
                      <td className="py-1.5 px-3 text-slate-400">{r.loss.toFixed(4)}</td>
                      <td className="py-1.5 px-3 text-slate-400">{r.val_loss.toFixed(4)}</td>
                      <td className="py-1.5 px-3 text-purple-400">{r.learning_rate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

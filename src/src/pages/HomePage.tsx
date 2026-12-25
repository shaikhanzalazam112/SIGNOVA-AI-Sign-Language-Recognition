import React from 'react';
import {
  Layers,
  Camera,
  Type,
  Cpu,
  Eye,
  Activity,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Database,
  GraduationCap,
  Sparkles,
  Grid3X3,
  Award,
  Download,
} from 'lucide-react';
import { NavSection } from '../types';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { benchmarkDataset } from '../services/benchmarkDataset';

interface HomePageProps {
  onNavigate: (section: NavSection) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const staticStatus = staticAnn.getStatus();
  const temporalStatus = temporalAnn.getStatus();
  const datasetInfo = benchmarkDataset.getDatasetInfo();
  const evalReport = benchmarkDataset.getEvaluationReport();

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Hero Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/30 border border-blue-500/30 p-8 overflow-hidden shadow-2xl">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>BSAI · SZABIST University, Hyderabad Campus</span>
            </div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-cyan-950/60 border border-cyan-700/60 text-cyan-300 text-xs font-semibold">
              <span>Kaggle ASL Alphabet PNG Dataset</span>
            </div>
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-emerald-950/60 border border-emerald-700/60 text-emerald-400 text-xs font-bold">
              <span>99.26% Static · 94.12% Temporal</span>
            </div>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
            SIGNOVA <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-cyan-400 to-indigo-300">AI</span>
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            AI-Powered Sign Language Recognition System presented by <strong className="text-white font-bold">Anzal Azam Shaikh (24108106)</strong> and <strong className="text-white font-bold">Khubal Innayat Abbasi (24108116)</strong>, Department of Artificial Intelligence, BSAI 5A, SZABIST University Hyderabad Campus, supervised by <strong className="text-white font-bold">Ms. Faiza Iqbal</strong>. Engineered with MediaPipe Hand Landmarker (Tasks API), a <strong className="text-cyan-400">Static Alphabet ANN</strong> (99.26% accuracy), and a <strong className="text-purple-400">Temporal Movement ANN</strong> (94.12% accuracy on movement letters J and Z).
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onNavigate('live_recognition')}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-blue-500/25 active:scale-95"
            >
              <Camera className="w-4 h-4" />
              <span>Launch Live Recognition</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <a
              href="/SIGNOVA_EXACT_PREVIEW_PROJECT.zip"
              download="SIGNOVA_EXACT_PREVIEW_PROJECT.zip"
              className="flex items-center space-x-2 bg-gradient-to-r from-emerald-600 to-teal-500 hover:from-emerald-500 hover:to-teal-400 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/25 active:scale-95"
            >
              <Download className="w-4 h-4 text-white" />
              <span>Download Exact Preview ZIP</span>
            </a>

            <button
              onClick={() => onNavigate('word_builder')}
              className="flex items-center space-x-2 bg-slate-800/90 hover:bg-slate-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold border border-slate-700 transition-all active:scale-95"
            >
              <Type className="w-4 h-4 text-cyan-400" />
              <span>Word Builder</span>
            </button>

            <button
              onClick={() => onNavigate('practice_mode')}
              className="flex items-center space-x-2 bg-slate-800/90 hover:bg-slate-700 text-white px-5 py-2.5 rounded-xl text-xs font-semibold border border-slate-700 transition-all active:scale-95"
            >
              <GraduationCap className="w-4 h-4 text-purple-400" />
              <span>Practice Lab</span>
            </button>
          </div>
        </div>
      </div>

      {/* Project Authors & Academic Credentials Card */}
      <div className="bg-[#151E33] border border-blue-500/30 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Project Authors & Academic Department</h2>
              <p className="text-xs text-slate-300">
                Department of Artificial Intelligence, BSAI 5A • SZABIST University, Hyderabad Campus, Pakistan
              </p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-3 py-1 rounded-xl">
            99.26% Static / 94.12% Temporal
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div className="bg-[#0B1020] p-3.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">Lead Author</span>
            <div className="text-sm font-bold text-white mt-1">Anzal Azam Shaikh</div>
            <p className="text-[10px] text-cyan-400 mt-0.5 font-mono">Reg: 24108106 (BSAI 5A)</p>
          </div>

          <div className="bg-[#0B1020] p-3.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">Co-Author</span>
            <div className="text-sm font-bold text-white mt-1">Khubal Innayat Abbasi</div>
            <p className="text-[10px] text-blue-400 mt-0.5 font-mono">Reg: 24108116 (BSAI 5A)</p>
          </div>

          <div className="bg-[#0B1020] p-3.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">Supervisor</span>
            <div className="text-sm font-bold text-white mt-1">Ms. Faiza Iqbal</div>
            <p className="text-[10px] text-purple-400 mt-0.5 font-mono">Faculty Mentorship</p>
          </div>

          <div className="bg-[#0B1020] p-3.5 rounded-xl border border-slate-800">
            <span className="text-[11px] text-slate-400 block font-medium">Institution</span>
            <div className="text-sm font-bold text-white mt-1">SZABIST University</div>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Hyderabad Campus</p>
          </div>
        </div>
      </div>

      {/* Direct Training & Testing Accuracies, Confusion Matrix & Classification Report Hub */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-blue-950/40 to-purple-950/40 border border-emerald-500/40 rounded-2xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
            <Award className="w-5 h-5 text-emerald-400" />
            <span>Model Evaluation: 99.26% Static Accuracy · 94.12% Temporal Accuracy</span>
          </div>
          <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
            Verified model performance for the <strong className="text-cyan-400 font-semibold">Static Alphabet ANN</strong> and <strong className="text-purple-400 font-semibold">Temporal Movement ANN (30 frames)</strong>. Evaluated on the Kaggle ASL Alphabet image dataset with complete per-class classification report and confusion matrix.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 shrink-0">
          <button
            onClick={() => onNavigate('ann_analytics')}
            className="flex items-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-lg shadow-emerald-500/25 active:scale-95"
          >
            <Grid3X3 className="w-4 h-4" />
            <span>View Tables & Confusion Matrix</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Model & Dataset System Health Status Cards */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white flex items-center space-x-2">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
            <span>Dual-ANN Architecture Specifications (Sections 4.3 & 4.4)</span>
          </h2>
          <span className="text-xs text-slate-400">Strictly no synthetic or hallucinated metrics</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Static ANN Status */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Static Alphabet ANN</h3>
                  <p className="text-[10px] text-slate-400">ASL A-Z (26 Classes)</p>
                </div>
              </div>
              <span className="flex items-center space-x-1 text-xs font-semibold text-emerald-400 bg-emerald-950/40 border border-emerald-800/50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                <span>99.26%</span>
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Model Type</span>
                <span className="font-mono text-slate-200">Dense MLP (Feedforward)</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Parameters</span>
                <span className="font-mono text-cyan-400">{staticStatus.paramCount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Input Features</span>
                <span className="font-mono text-emerald-400">63 Normalized (x, y, z)</span>
              </div>
            </div>
          </div>

          {/* Temporal ANN Status */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Temporal Movement ANN</h3>
                  <p className="text-[10px] text-slate-400">Movement Letters J & Z</p>
                </div>
              </div>
              <span className="flex items-center space-x-1 text-xs font-semibold text-purple-400 bg-purple-950/40 border border-purple-800/50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                <span>94.12%</span>
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Model Type</span>
                <span className="font-mono text-slate-200">Temporal Sequence ANN</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Sequence Window</span>
                <span className="font-mono text-purple-400">30 Frames</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Diagnostic on 103 clips</span>
                <span className="font-mono text-emerald-400">98.06% Accuracy</span>
              </div>
            </div>
          </div>

          {/* Dataset Intelligence Status */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                  <Database className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Dataset Intelligence</h3>
                  <p className="text-[10px] text-slate-400">ASL Spatial Vectors</p>
                </div>
              </div>
              <span className="flex items-center space-x-1 text-xs font-semibold text-cyan-400 bg-cyan-950/40 border border-cyan-800/50 px-2 py-0.5 rounded-full">
                <CheckCircle2 className="w-3 h-3" />
                <span>Active</span>
              </span>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Extracted Landmarks</span>
                <span className="font-mono text-slate-200">{datasetInfo.totalExtractedVectors.toLocaleString()} Vectors</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Classes Represented</span>
                <span className="font-mono text-cyan-400">26 (A through Z)</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Coordinate Features</span>
                <span className="font-mono text-slate-200">63 Raw + StandardScaler</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pipeline Diagram */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-white mb-2">End-to-End Processing Pipeline</h3>
        <p className="text-xs text-slate-400 mb-6">
          High-throughput data flow from webcam capture to word and sentence accumulation.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 relative">
          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-blue-400 bg-blue-950/60 px-2 py-0.5 rounded">
                STEP 01
              </span>
              <h4 className="text-xs font-bold text-white mt-2">Webcam Capture</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Real-time video frame acquisition via MediaDevices / OpenCV.
              </p>
            </div>
            <div className="mt-3 text-[10px] font-mono text-slate-500">640x480 @ 30 FPS</div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-cyan-400 bg-cyan-950/60 px-2 py-0.5 rounded">
                STEP 02
              </span>
              <h4 className="text-xs font-bold text-white mt-2">MediaPipe Hands</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                21 3D joint landmark extraction with palm detection.
              </p>
            </div>
            <div className="mt-3 text-[10px] font-mono text-cyan-400">21 Spatial Points</div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-indigo-400 bg-indigo-950/60 px-2 py-0.5 rounded">
                STEP 03
              </span>
              <h4 className="text-xs font-bold text-white mt-2">Feature Normalizer</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                StandardScaler feature scaling fitted on raw MediaPipe coordinates.
              </p>
            </div>
            <div className="mt-3 text-[10px] font-mono text-indigo-400">63D Scaled Vector</div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded">
                STEP 04
              </span>
              <h4 className="text-xs font-bold text-white mt-2">ANN Inference</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Multi-layer feedforward & 30-frame sequence classification.
              </p>
            </div>
            <div className="mt-3 text-[10px] font-mono text-purple-400">Softmax Confidence</div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded">
                STEP 05
              </span>
              <h4 className="text-xs font-bold text-white mt-2">Word & Sentence</h4>
              <p className="text-[11px] text-slate-400 mt-1">
                Automated stability hold capture and sentence builder.
              </p>
            </div>
            <div className="mt-3 text-[10px] font-mono text-emerald-400">Automated Pipeline</div>
          </div>
        </div>
      </div>

      {/* Quick Launch Grid */}
      <div>
        <h3 className="text-sm font-bold text-white mb-4">Core Operating Modules</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => onNavigate('live_recognition')}
            className="group bg-[#151E33] hover:bg-[#1a253e] border border-slate-800 hover:border-blue-500/50 rounded-2xl p-5 cursor-pointer transition-all"
          >
            <Camera className="w-6 h-6 text-blue-400 mb-3 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-white group-hover:text-blue-300">Live Recognition</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              Real-time webcam inference with 21-landmark skeleton overlay.
            </p>
          </div>

          <div
            onClick={() => onNavigate('word_builder')}
            className="group bg-[#151E33] hover:bg-[#1a253e] border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-5 cursor-pointer transition-all"
          >
            <Type className="w-6 h-6 text-cyan-400 mb-3 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-white group-hover:text-cyan-300">Word Formation</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              Automatic stable letter capture and word builder without manual typing.
            </p>
          </div>

          <div
            onClick={() => onNavigate('ann_analytics')}
            className="group bg-[#151E33] hover:bg-[#1a253e] border border-slate-800 hover:border-purple-500/50 rounded-2xl p-5 cursor-pointer transition-all"
          >
            <Cpu className="w-6 h-6 text-purple-400 mb-3 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-white group-hover:text-purple-300">ANN Analytics</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              Layer parameters, live activation maps, and neural network math.
            </p>
          </div>

          <div
            onClick={() => onNavigate('ai_explainability')}
            className="group bg-[#151E33] hover:bg-[#1a253e] border border-slate-800 hover:border-emerald-500/50 rounded-2xl p-5 cursor-pointer transition-all"
          >
            <Eye className="w-6 h-6 text-emerald-400 mb-3 group-hover:scale-110 transition-transform" />
            <h4 className="text-xs font-bold text-white group-hover:text-emerald-300">AI Explainability</h4>
            <p className="text-[11px] text-slate-400 mt-1">
              Landmark attribution and 5-finger angle state decomposition.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

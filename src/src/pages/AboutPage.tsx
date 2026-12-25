import React, { useEffect, useState } from 'react';
import { projectInfoService, ProjectInfo } from '../services/projectInfoService';
import {
  Info,
  Edit3,
  Save,
  CheckCircle2,
  Cpu,
  Layers,
  GraduationCap,
  Users,
  Award,
  ShieldCheck,
  FileText,
  Code
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  const [info, setInfo] = useState<ProjectInfo>(projectInfoService.getInfo());
  const [isEditing, setIsEditing] = useState<boolean>(false);
  const [savedFlash, setSavedFlash] = useState<boolean>(false);

  useEffect(() => {
    const unsub = projectInfoService.subscribe(() => {
      setInfo(projectInfoService.getInfo());
    });
    return () => unsub();
  }, []);

  const handleSave = () => {
    projectInfoService.updateInfo(info);
    setIsEditing(false);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span className="text-xs font-mono uppercase tracking-wider text-cyan-400 bg-cyan-950/60 border border-cyan-800/80 px-2.5 py-0.5 rounded-full">
              Academic Research Project
            </span>
            <span className="text-xs text-slate-400 font-mono">BSAI 5A · SZABIST University</span>
          </div>
          <h2 className="text-base font-bold text-white mt-1 flex items-center space-x-2">
            <Info className="w-4 h-4 text-cyan-400" />
            <span>About SIGNOVA AI Project & Research Report</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Academic specifications, author credentials, and dual-ANN methodology.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {savedFlash && (
            <span className="text-xs text-emerald-400 font-semibold flex items-center space-x-1 animate-pulse">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Records Updated</span>
            </span>
          )}

          {isEditing ? (
            <>
              <button
                onClick={handleSave}
                className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="bg-[#0B1020] text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-800"
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </button>
          )}
        </div>
      </div>

      {/* Official Research Paper Credentials Card */}
      <div className="bg-[#151E33] border border-slate-800 rounded-3xl p-7 space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">SZABIST University, Hyderabad Campus</h3>
              <p className="text-xs text-slate-400">Department of Artificial Intelligence, BSAI 5A</p>
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-emerald-950/60 border border-emerald-800/80 px-3 py-1 rounded-xl text-xs text-emerald-400 font-bold">
            <Award className="w-4 h-4 text-emerald-400" />
            <span>99.26% Static / 94.12% Temporal</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Project Title */}
          <div className="space-y-1 md:col-span-2">
            <label className="text-slate-400 font-semibold block">Official Paper Title</label>
            {isEditing ? (
              <input
                type="text"
                value={info.title}
                onChange={(e) => setInfo({ ...info, title: e.target.value })}
                className="w-full bg-[#0B1020] border border-slate-700 text-white p-2.5 rounded-xl text-xs font-bold"
              />
            ) : (
              <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 font-bold text-white text-sm">
                {info.title}
              </div>
            )}
          </div>

          {/* Authors */}
          <div className="space-y-1">
            <label className="text-slate-400 font-semibold block flex items-center space-x-1.5">
              <Users className="w-3.5 h-3.5 text-cyan-400" />
              <span>Lead Author & Student ID</span>
            </label>
            {isEditing ? (
              <input
                type="text"
                value={info.leadAuthor}
                onChange={(e) => setInfo({ ...info, leadAuthor: e.target.value })}
                className="w-full bg-[#0B1020] border border-slate-700 text-white p-2.5 rounded-xl text-xs font-bold text-cyan-300"
              />
            ) : (
              <div className="bg-[#0B1020] p-3 rounded-xl border border-cyan-500/30 font-bold text-cyan-300">
                {info.leadAuthor}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 font-semibold block flex items-center space-x-1.5">
              <Users className="w-3.5 h-3.5 text-blue-400" />
              <span>Co-Author & Student ID</span>
            </label>
            {isEditing ? (
              <input
                type="text"
                value={info.projectPartner}
                onChange={(e) => setInfo({ ...info, projectPartner: e.target.value })}
                className="w-full bg-[#0B1020] border border-slate-700 text-white p-2.5 rounded-xl text-xs font-bold text-blue-300"
              />
            ) : (
              <div className="bg-[#0B1020] p-3 rounded-xl border border-blue-500/30 font-bold text-blue-300">
                {info.projectPartner}
              </div>
            )}
          </div>

          {/* Supervisor & University */}
          <div className="space-y-1">
            <label className="text-slate-400 font-semibold block flex items-center space-x-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-purple-400" />
              <span>Project Supervisor</span>
            </label>
            {isEditing ? (
              <input
                type="text"
                value={info.instructor}
                onChange={(e) => setInfo({ ...info, instructor: e.target.value })}
                className="w-full bg-[#0B1020] border border-slate-700 text-white p-2.5 rounded-xl text-xs font-bold text-purple-300"
              />
            ) : (
              <div className="bg-[#0B1020] p-3 rounded-xl border border-purple-500/30 font-bold text-purple-300">
                {info.instructor}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <label className="text-slate-400 font-semibold block flex items-center space-x-1.5">
              <Layers className="w-3.5 h-3.5 text-emerald-400" />
              <span>Primary Dataset Source</span>
            </label>
            {isEditing ? (
              <input
                type="text"
                value={info.datasetSource}
                onChange={(e) => setInfo({ ...info, datasetSource: e.target.value })}
                className="w-full bg-[#0B1020] border border-slate-700 text-white p-2.5 rounded-xl text-xs font-semibold text-emerald-300"
              />
            ) : (
              <div className="bg-[#0B1020] p-3 rounded-xl border border-emerald-500/30 font-semibold text-emerald-300 truncate" title={info.datasetSource}>
                {info.datasetSource}
              </div>
            )}
          </div>

          {/* Tech Stack */}
          <div className="space-y-1 md:col-span-2">
            <label className="text-slate-400 font-semibold block flex items-center space-x-1.5">
              <Code className="w-3.5 h-3.5 text-cyan-400" />
              <span>Software & Hardware Implementation (Section 4.6)</span>
            </label>
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-300">
              {info.techStack}
            </div>
          </div>
        </div>

        {/* Paper Abstract Summary */}
        <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-2 text-xs">
          <span className="font-bold text-white flex items-center space-x-1.5">
            <FileText className="w-4 h-4 text-cyan-400" />
            <span>Abstract & Scope (Section 1)</span>
          </span>
          <p className="text-slate-300 leading-relaxed">
            Automated sign language recognition reduces communication barriers between deaf and hearing communities.
            SIGNOVA AI implements a local web application recognizing isolated American Sign Language (ASL) fingerspelling letters A to Z from a live webcam.
            MediaPipe Hand Landmarker extracts 21 3D landmarks per frame (63 coordinates). A static ANN with dense architecture
            <strong> 63-256-128-64-26</strong> classifies still handshapes (99.26% test accuracy on 9,363 samples), while a temporal ANN with dense architecture
            <strong> 1890-128-64-32-2</strong> classifies movement-based letters J and Z from 30-frame sequences (94.12% accuracy on 17 test sequences).
          </p>
        </div>

        {/* Core Contributions */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block">
            Core Contributions (Section 2):
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="font-bold text-cyan-400">1. Two-Model Landmark Architecture</span>
              <p className="text-slate-400 text-[11px]">
                Separate static (A-Z) and temporal (J, Z) neural models, eliminating the need for heavy recurrent models on still letters.
              </p>
            </div>
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="font-bold text-purple-400">2. DynamicCollector State Machine</span>
              <p className="text-slate-400 text-[11px]">
                3-state collector (WAITING, COLLECTING, COOLDOWN) with 0.005 motion threshold and 6-frame pre-roll.
              </p>
            </div>
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="font-bold text-emerald-400">3. J/Z Diagnostic Proof</span>
              <p className="text-slate-400 text-[11px]">
                Diagnostic validation on 103 clips proving static models fail on J (2.0%) whereas temporal achieves 98.06%.
              </p>
            </div>
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 space-y-1">
              <span className="font-bold text-amber-400">4. Transparent Dataset Audit</span>
              <p className="text-slate-400 text-[11px]">
                Full audit of 78,000 images, accounting for 62,417 extracted landmarks (80.02%) and uneven coverage on M/N.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

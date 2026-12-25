import React, { useEffect, useState } from 'react';
import { settingsService } from '../services/settingsService';
import { SystemSettings } from '../types';
import {
  Settings,
  Camera,
  Sliders,
  Sparkles,
  RotateCcw,
  CheckCircle2,
  Monitor,
  Palette,
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<SystemSettings>(settingsService.getSettings());
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [savedFlash, setSavedFlash] = useState<boolean>(false);

  useEffect(() => {
    const unsub = settingsService.subscribe(setSettings);

    // Enumerate video devices
    if (typeof navigator !== 'undefined' && navigator.mediaDevices?.enumerateDevices) {
      navigator.mediaDevices.enumerateDevices().then((devices) => {
        const cams = devices.filter((d) => d.kind === 'videoinput');
        setVideoDevices(cams);
      }).catch(() => {});
    }

    return () => unsub();
  }, []);

  const handleChange = (partial: Partial<SystemSettings>) => {
    settingsService.updateSettings(partial);
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  };

  const handleReset = () => {
    settingsService.resetDefaults();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <Settings className="w-4 h-4 text-cyan-400" />
            <span>System & Vision Engine Settings</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure camera devices, ANN confidence thresholds, stability hold durations, and visual styles.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {savedFlash && (
            <span className="text-xs text-emerald-400 flex items-center space-x-1 font-semibold animate-pulse">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Settings Saved</span>
            </span>
          )}
          <button
            onClick={handleReset}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-400 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Defaults</span>
          </button>
        </div>
      </div>

      {/* Camera Configuration */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2 pb-3 border-b border-slate-800">
          <Camera className="w-4 h-4 text-blue-400" />
          <span>Camera & Stream Configuration</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {/* Device Selection */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold block">Select Camera Hardware</label>
            <select
              value={settings.cameraDeviceId}
              onChange={(e) => handleChange({ cameraDeviceId: e.target.value })}
              className="w-full bg-[#0B1020] border border-slate-700 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500"
            >
              <option value="">Default System Camera</option>
              {videoDevices.map((dev, i) => (
                <option key={dev.deviceId || i} value={dev.deviceId}>
                  {dev.label || `Camera ${i + 1}`}
                </option>
              ))}
            </select>
          </div>

          {/* Resolution Selector */}
          <div className="space-y-1.5">
            <label className="text-slate-300 font-semibold block">Capture Resolution</label>
            <select
              value={settings.cameraResolution}
              onChange={(e) =>
                handleChange({
                  cameraResolution: e.target.value as '640x480' | '1280x720' | '1920x1080',
                })
              }
              className="w-full bg-[#0B1020] border border-slate-700 text-white rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 font-mono"
            >
              <option value="640x480">640 × 480 (Recommended for 30+ FPS)</option>
              <option value="1280x720">1280 × 720 (High Definition)</option>
              <option value="1920x1080">1920 × 1080 (Full HD)</option>
            </select>
          </div>
        </div>

        {/* Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B1020] border border-slate-800 cursor-pointer">
            <span className="text-xs text-slate-300 font-medium">Mirror Video Feed (Selfie Flip)</span>
            <input
              type="checkbox"
              checked={settings.mirrorCamera}
              onChange={(e) => handleChange({ mirrorCamera: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-0 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[#0B1020] border border-slate-800 cursor-pointer">
            <span className="text-xs text-slate-300 font-medium">Show 21-Landmark Skeleton Overlay</span>
            <input
              type="checkbox"
              checked={settings.showLandmarkOverlay}
              onChange={(e) => handleChange({ showLandmarkOverlay: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 bg-slate-900 border-slate-700 focus:ring-0 cursor-pointer"
            />
          </label>
        </div>
      </div>

      {/* Neural Network & Prediction Thresholds */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-5">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2 pb-3 border-b border-slate-800">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>ANN Stability & Confidence Thresholds</span>
        </h3>

        {/* Confidence Threshold */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 font-semibold">Minimum Confidence Threshold</span>
            <span className="font-mono font-bold text-cyan-400">
              {(settings.confidenceThreshold * 100).toFixed(0)}%
            </span>
          </div>
          <input
            type="range"
            min="0.50"
            max="0.95"
            step="0.05"
            value={settings.confidenceThreshold}
            onChange={(e) => handleChange({ confidenceThreshold: parseFloat(e.target.value) })}
            className="w-full accent-cyan-500 cursor-pointer"
          />
          <p className="text-[11px] text-slate-500">
            Signs below this probability will not be captured into Word Builder.
          </p>
        </div>

        {/* Stability Hold Duration */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 font-semibold">Stability Hold Frame Count</span>
            <span className="font-mono font-bold text-emerald-400">
              {settings.stabilityFrames} Frames (~{Math.round(settings.stabilityFrames * 33)}ms)
            </span>
          </div>
          <input
            type="range"
            min="5"
            max="30"
            step="1"
            value={settings.stabilityFrames}
            onChange={(e) => handleChange({ stabilityFrames: parseInt(e.target.value) })}
            className="w-full accent-emerald-500 cursor-pointer"
          />
          <p className="text-[11px] text-slate-500">
            Number of consecutive frames a gesture must be held steadily to automatically capture.
          </p>
        </div>

        {/* Duplicate Cooldown */}
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-300 font-semibold">Accidental Duplicate Letter Cooldown</span>
            <span className="font-mono font-bold text-purple-400">
              {settings.duplicateCooldownMs} ms
            </span>
          </div>
          <input
            type="range"
            min="300"
            max="2500"
            step="100"
            value={settings.duplicateCooldownMs}
            onChange={(e) => handleChange({ duplicateCooldownMs: parseInt(e.target.value) })}
            className="w-full accent-purple-500 cursor-pointer"
          />
          <p className="text-[11px] text-slate-500">
            Prevents rapid accidental repetition of the same character in Word Builder.
          </p>
        </div>
      </div>

      {/* Visualizer Theme & Aesthetics */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2 pb-3 border-b border-slate-800">
          <Palette className="w-4 h-4 text-purple-400" />
          <span>Visualizer Landmark Color Theme</span>
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { id: 'neon-blue', label: 'Neon Blue', color: 'from-blue-600 to-indigo-500' },
            { id: 'cyber-cyan', label: 'Cyber Cyan', color: 'from-cyan-500 to-teal-400' },
            { id: 'emerald', label: 'Emerald Green', color: 'from-emerald-500 to-green-400' },
            { id: 'amber', label: 'Amber Cyber', color: 'from-amber-500 to-orange-400' },
          ].map((theme) => (
            <button
              key={theme.id}
              onClick={() => handleChange({ visualizerTheme: theme.id as any })}
              className={`p-3 rounded-xl border text-xs font-semibold text-center flex flex-col items-center space-y-2 transition-all ${
                settings.visualizerTheme === theme.id
                  ? 'bg-blue-600/20 border-blue-500 text-white'
                  : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              <div className={`w-8 h-8 rounded-full bg-gradient-to-tr ${theme.color} shadow-sm`} />
              <span>{theme.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { analyzeFingers, LANDMARK_NAMES } from '../services/featureExtractor';
import { staticAnn, ASL_CLASSES } from '../services/staticAnnModel';
import { handDetector } from '../services/handDetector';
import { HandDetectionResult, Landmark } from '../types';
import { Eye, ShieldCheck, AlertCircle, RefreshCw } from 'lucide-react';

export const AiExplainabilityPage: React.FC = () => {
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [activeImageSrc, setActiveImageSrc] = useState<string>('/dataset/test/A_test.jpg');
  const [activeImageLabel, setActiveImageLabel] = useState<string>('A_test.jpg');
  const [liveDetection, setLiveDetection] = useState<HandDetectionResult | null>(null);
  const [sampleLandmarks, setSampleLandmarks] = useState<Landmark[] | null>(null);
  const [sampleStatus, setSampleStatus] = useState<string>('Loading Kaggle sample...');
  const [useLiveCam, setUseLiveCam] = useState<boolean>(false);
  const [modelReady, setModelReady] = useState<boolean>(staticAnn.isReady());

  useEffect(() => {
    setModelReady(staticAnn.isReady());
    return staticAnn.subscribe(() => {
      setModelReady(staticAnn.isReady());
    });
  }, []);

  useEffect(() => {
    if (useLiveCam) return;
    let active = true;
    const candidates = [
      { src: `/dataset/test/${selectedLetter}_test.jpg`, name: `${selectedLetter}_test.jpg` },
      { src: `/dataset/samples/${selectedLetter}/${selectedLetter}1.jpg`, name: `${selectedLetter}1.jpg` },
      { src: `/dataset/samples/${selectedLetter}/${selectedLetter}2.jpg`, name: `${selectedLetter}2.jpg` },
      { src: `/dataset/samples/${selectedLetter}/${selectedLetter}3.jpg`, name: `${selectedLetter}3.jpg` },
    ];

    const loadImageElement = (src: string): Promise<HTMLImageElement> =>
      new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load ${src}`));
        img.src = src;
      });

    const extractFromCandidates = async () => {
      setSampleLandmarks(null);
      setActiveImageSrc(candidates[0].src);
      setActiveImageLabel(candidates[0].name);
      setSampleStatus(`Extracting MediaPipe landmarks from ${candidates[0].name}...`);

      for (const candidate of candidates) {
        if (!active) return;
        try {
          const img = await loadImageElement(candidate.src);
          const det = await handDetector.detectImage(img);
          if (!active) return;
          if (det && det.landmarks.length === 21) {
            setActiveImageSrc(candidate.src);
            setActiveImageLabel(candidate.name);
            setSampleLandmarks(det.landmarks);
            setSampleStatus(`21 landmarks extracted from ${candidate.name}`);
            return;
          }
        } catch {
          // Try next candidate
        }
      }

      if (active) {
        setSampleLandmarks(null);
        setSampleStatus(`MediaPipe did not detect a hand in ${selectedLetter} sample images.`);
      }
    };

    void extractFromCandidates();
    return () => {
      active = false;
    };
  }, [selectedLetter, useLiveCam]);

  const currentLandmarks = useLiveCam ? liveDetection?.landmarks || null : sampleLandmarks;
  const fingerAnalysis = currentLandmarks ? analyzeFingers(currentLandmarks) : null;
  const prediction =
    modelReady && currentLandmarks
      ? staticAnn.predict(
          currentLandmarks,
          useLiveCam && liveDetection
            ? {
                sourceType: liveDetection.sourceType,
                aspectRatio: liveDetection.aspectRatio,
                mirrorX: liveDetection.mirrorX,
              }
            : { sourceType: 'image', aspectRatio: 1.0, mirrorX: false }
        )
      : null;

  const landmarkImportance = currentLandmarks
    ? LANDMARK_NAMES.map((name, idx) => {
        const pt = currentLandmarks[idx];
        const wrist = currentLandmarks[0];
        const dist = pt
          ? Math.sqrt((pt.x - wrist.x) ** 2 + (pt.y - wrist.y) ** 2 + (pt.z - wrist.z) ** 2)
          : 0;
        return { id: idx, name, distance: Number(dist.toFixed(3)) };
      }).sort((a, b) => b.distance - a.distance)
    : [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <Eye className="w-4 h-4 text-emerald-400" />
            <span>AI Explainability &amp; Landmark Attribution</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real mathematical feature attribution, joint angle calculations, and anatomical finger state decomposition from live MediaPipe landmarks.
          </p>
        </div>

        <div className="flex items-center space-x-2 bg-emerald-950/40 border border-emerald-800/60 px-3 py-1.5 rounded-xl text-xs text-emerald-400 font-medium">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Real MediaPipe + Keras Evidence</span>
        </div>
      </div>

      {/* Input Source Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-[#151E33] border border-slate-800 rounded-2xl p-4 gap-3">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setUseLiveCam(false)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              !useLiveCam
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-400 hover:text-white bg-[#0B1020]'
            }`}
          >
            Kaggle Test Image
          </button>
          <button
            onClick={() => setUseLiveCam(true)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              useLiveCam
                ? 'bg-cyan-600 text-white shadow-md shadow-cyan-500/20'
                : 'text-slate-400 hover:text-white bg-[#0B1020]'
            }`}
          >
            Live Webcam Hand Stream
          </button>
        </div>

        {!useLiveCam && (
          <div className="flex items-center space-x-3">
            <span className="text-[11px] font-mono text-slate-400">{sampleStatus}</span>
            <select
              value={selectedLetter}
              onChange={(e) => setSelectedLetter(e.target.value)}
              className="bg-[#0B1020] border border-slate-700 text-white text-xs font-mono font-bold rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
            >
              {ASL_CLASSES.map((c) => (
                <option key={c} value={c}>
                  {c}_test.jpg
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Live Webcam or Selected Kaggle Test Image */}
      {useLiveCam ? (
        <div className="max-w-lg mx-auto">
          <WebcamCanvas
            onDetection={(res) => setLiveDetection(res)}
            className="w-full aspect-[4/3] rounded-2xl"
          />
        </div>
      ) : (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 flex items-center space-x-4">
          <img
            src={activeImageSrc}
            alt={`Kaggle ${selectedLetter}`}
            className="w-20 h-20 rounded-xl object-cover border border-slate-700 bg-black shrink-0"
          />
          <div className="text-xs space-y-1">
            <div className="font-bold text-white">
              Inspecting Real Kaggle Test Sample: <span className="font-mono text-cyan-400">{activeImageLabel}</span>
            </div>
            <div className="text-slate-400">{sampleStatus}</div>
            {prediction && (
              <div className="text-emerald-400 font-mono font-bold">
                Keras Static ANN Prediction: '{prediction.label}' ({(prediction.confidence * 100).toFixed(1)}%)
              </div>
            )}
          </div>
        </div>
      )}

      {/* Finger State Decomposition */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white">5-Digit Anatomical State Decomposition</h3>
            <p className="text-xs text-slate-400">
              Computed via 3D joint angle dot products and distal-to-proximal Euclidean ratios.
            </p>
          </div>
          <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 border border-cyan-800 px-2.5 py-1 rounded-lg">
            Active Classified: '{prediction?.label || '--'}'
          </span>
        </div>

        {fingerAnalysis ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {Object.entries(fingerAnalysis).map(([key, f]) => {
              let statusColor = 'text-slate-400 border-slate-800';
              let badgeBg = 'bg-slate-800 text-slate-400';
              if (f.state === 'Extended') {
                statusColor = 'text-emerald-400 border-emerald-800/40';
                badgeBg = 'bg-emerald-950/60 text-emerald-400 border-emerald-800';
              } else if (f.state === 'Curled') {
                statusColor = 'text-amber-400 border-amber-800/40';
                badgeBg = 'bg-amber-950/60 text-amber-400 border-amber-800';
              } else {
                statusColor = 'text-blue-400 border-blue-800/40';
                badgeBg = 'bg-blue-950/60 text-blue-400 border-blue-800';
              }

              return (
                <div key={key} className={`bg-[#0B1020] border ${statusColor} rounded-xl p-4 space-y-3`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase">{f.name}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${badgeBg}`}>
                      {f.state}
                    </span>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex justify-between text-slate-400">
                      <span>Joint Angle</span>
                      <span className="font-mono text-white font-bold">{f.angle}°</span>
                    </div>
                    <div className="flex justify-between text-slate-400">
                      <span>Extension</span>
                      <span className="font-mono text-cyan-400">
                        {f.isExtended ? 'Positive' : 'Negative'}
                      </span>
                    </div>
                  </div>

                  <div className="w-full bg-[#151E33] h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${
                        f.state === 'Extended'
                          ? 'bg-emerald-400'
                          : f.state === 'Curled'
                          ? 'bg-amber-400'
                          : 'bg-blue-400'
                      }`}
                      style={{ width: `${Math.min(100, (f.angle / 180) * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-8 text-center text-xs text-amber-300 flex flex-col items-center space-y-2">
            {sampleStatus.startsWith('Extracting') ? (
              <RefreshCw className="w-5 h-5 animate-spin text-cyan-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-400" />
            )}
            <span>{useLiveCam ? 'Show a hand in the webcam frame to inspect joint angles.' : sampleStatus}</span>
          </div>
        )}
      </div>

      {/* Top Contributing Spatial Landmarks Ranking */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white">
          Spatial Landmark Salience Ranking (Distal Variance from Wrist)
        </h3>
        <p className="text-xs text-slate-400">
          Identifies the specific joints that deviate most significantly from the reference root (Landmark 0: Wrist).
        </p>

        {landmarkImportance.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {landmarkImportance.slice(0, 8).map((item, rank) => (
              <div
                key={item.id}
                className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div className="flex items-center space-x-2.5">
                  <span className="w-6 h-6 rounded-lg bg-blue-950/60 text-blue-400 border border-blue-800 flex items-center justify-center font-mono font-bold text-[10px]">
                    #{rank + 1}
                  </span>
                  <div>
                    <div className="font-bold text-white">
                      <span className="text-slate-500 font-mono mr-1">ID {item.id}:</span>
                      {item.name}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <span className="text-[10px] text-slate-500 block">Relative Distance</span>
                    <span className="font-mono font-bold text-cyan-400">{item.distance}</span>
                  </div>
                  <div className="w-16 bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-cyan-500 h-full rounded-full"
                      style={{ width: `${Math.min(100, item.distance * 100)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-xs text-slate-500 py-4 text-center">
            No active hand landmarks available to rank.
          </div>
        )}
      </div>
    </div>
  );
};

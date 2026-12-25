import React, { useState } from 'react';
import { benchmarkDataset, KaggleClassInfo } from '../services/benchmarkDataset';
import { staticAnn } from '../services/staticAnnModel';
import { handDetector } from '../services/handDetector';
import {
  Database,
  CheckCircle2,
  FolderTree,
  Image as ImageIcon,
  Play,
  Sliders,
  Eye,
  FileSpreadsheet,
  FileJson,
  Upload,
  Sparkles,
  AlertCircle,
} from 'lucide-react';

export const DatasetIntelligencePage: React.FC = () => {
  const datasetInfo = benchmarkDataset.getDatasetInfo();
  const classesList = benchmarkDataset.getKaggleClassesList();

  const [selectedClass, setSelectedClass] = useState<string>('A');
  const [testImageMode, setTestImageMode] = useState<'sample' | 'test_set' | 'custom'>('test_set');
  const [selectedTestImage, setSelectedTestImage] = useState<string>('/dataset/test/A_test.jpg');
  const [activeTestLabel, setActiveTestLabel] = useState<string>('A');
  const [customImageSrc, setCustomImageSrc] = useState<string | null>(null);
  const [imagePrediction, setImagePrediction] = useState<any>(null);
  const [imageDetectError, setImageDetectError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  const currentClassInfo: KaggleClassInfo =
    classesList.find((c) => c.name === selectedClass) || classesList[0];

  const runPredictionOnImage = (imageSrc: string, groundTruth: string) => {
    setIsProcessing(true);
    setImageDetectError(null);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      const det = await handDetector.detectImage(img);
      if (!det || det.landmarks.length !== 21) {
        setImagePrediction(null);
        setImageDetectError(
          `MediaPipe Hand Landmarker did not detect 21 hand landmarks in "${groundTruth}" image.`
        );
        setIsProcessing(false);
        return;
      }

      const res = staticAnn.predict(det.landmarks, {
        sourceType: det.sourceType,
        aspectRatio: det.aspectRatio,
        mirrorX: det.mirrorX,
      });
      if (res) {
        setImagePrediction({
          ...res,
          groundTruth,
          isCorrect: res.label === groundTruth,
          imageSrc,
        });
      } else {
        setImageDetectError('Static ANN model weights are not loaded yet.');
      }
      setIsProcessing(false);
    };
    img.onerror = () => {
      setIsProcessing(false);
      setImageDetectError(`Failed to load image: ${imageSrc}`);
    };
    img.src = imageSrc;
  };

  const handleSelectTestImage = (letter: string, imgSrc: string) => {
    setActiveTestLabel(letter);
    setSelectedTestImage(imgSrc);
    runPredictionOnImage(imgSrc, letter);
  };

  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;
      setCustomImageSrc(src);
      setTestImageMode('custom');
      runPredictionOnImage(src, 'Custom Upload');
    };
    reader.readAsDataURL(file);
  };

  const downloadFile = (content: string, filename: string, type: string) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadSuccess(`Downloaded ${filename}`);
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center space-x-2">
                <span>Kaggle ASL Alphabet Image Dataset</span>
                <span className="text-xs bg-emerald-950/80 text-emerald-400 border border-emerald-800 px-2.5 py-0.5 rounded-full font-mono">
                  Verified Local Archive
                </span>
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Primary training dataset: 78,000 original 200×200 RGB images across 26 classes (A–Z), yielding 62,417 MediaPipe vectors + 103 temporal J/Z clips.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => downloadFile(benchmarkDataset.exportClassificationReportCsv(), 'kaggle_asl_classification_report.csv', 'text/csv')}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#0B1020] hover:bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-cyan-400" />
            <span>Metrics CSV</span>
          </button>
          <button
            onClick={() => downloadFile(benchmarkDataset.exportEvaluationJson(), 'kaggle_asl_evaluation.json', 'application/json')}
            className="flex items-center space-x-1.5 px-3 py-1.5 bg-[#0B1020] hover:bg-slate-800 border border-slate-700 rounded-xl text-xs text-slate-300 transition"
          >
            <FileJson className="w-3.5 h-3.5 text-purple-400" />
            <span>Evaluation JSON</span>
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="bg-emerald-950/60 border border-emerald-800 text-emerald-300 px-4 py-2.5 rounded-xl text-xs flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{downloadSuccess}</span>
        </div>
      )}

      {/* Verified Dataset Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4">
          <span className="text-slate-400 text-xs block">Alphabet Source Images (A–Z)</span>
          <span className="font-mono text-2xl font-bold text-cyan-400 mt-1 block">
            {datasetInfo.totalTrainImages.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500">62,417 extracted vectors (80.02%)</span>
        </div>
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4">
          <span className="text-slate-400 text-xs block">Trained Model Classes</span>
          <span className="font-mono text-2xl font-bold text-white mt-1 block">
            {datasetInfo.classCount} Classes
          </span>
          <span className="text-[11px] text-slate-500">A–Z (label_encoder.joblib)</span>
        </div>
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4">
          <span className="text-slate-400 text-xs block">Images Per Class</span>
          <span className="font-mono text-2xl font-bold text-purple-400 mt-1 block">
            {datasetInfo.imagesPerClass.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500">3,000 raw JPGs / letter</span>
        </div>
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4">
          <span className="text-slate-400 text-xs block">Test Accuracy</span>
          <span className="font-mono text-2xl font-bold text-emerald-400 mt-1 block">
            {(datasetInfo.testAccuracy * 100).toFixed(2)}%
          </span>
          <span className="text-[11px] text-slate-500">On 9,363 test split</span>
        </div>
      </div>

      {/* Directory Hierarchy Tree & Preprocessing */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Detected Folder Structure */}
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center space-x-2 text-white font-bold text-xs uppercase tracking-wider">
            <FolderTree className="w-4 h-4 text-cyan-400" />
            <span>Detected Kaggle Dataset Folder Hierarchy</span>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-4 border border-slate-800 font-mono text-xs text-slate-300 space-y-1 overflow-x-auto">
            <div className="text-slate-400 flex items-center space-x-1.5">
              <span>📁</span>
              <span className="text-cyan-300 font-semibold">{datasetInfo.archiveName}</span>
              <span className="text-[10px] text-slate-500">({datasetInfo.archiveSizeMb.toFixed(1)} MB)</span>
            </div>
            <div className="pl-4 border-l border-slate-800 space-y-1">
              <div className="text-white flex items-center space-x-1.5">
                <span>└── 📁</span>
                <span className="text-purple-300 font-semibold">asl_alphabet_train/asl_alphabet_train/</span>
                <span className="text-[10px] text-slate-500">(78,000 A–Z files → 62,417 extracted)</span>
              </div>
              <div className="pl-8 border-l border-slate-800 text-slate-400 space-y-0.5 text-[11px]">
                <div>├── 📁 A/ <span className="text-slate-500">(3,000 raw · 2,280 extracted vectors)</span></div>
                <div>├── 📁 B/ <span className="text-slate-500">(3,000 raw · 2,244 extracted vectors)</span></div>
                <div>├── 📁 C/ ... 📁 Y/ <span className="text-slate-500">(3,000 raw JPGs per letter)</span></div>
                <div>├── 📁 Z/ <span className="text-slate-500">(3,000 raw · 2,418 extracted vectors)</span></div>
                <div className="text-amber-400/80">└── ℹ️ Non-letter folders excluded from A–Z static encoder</div>
              </div>

              <div className="text-white flex items-center space-x-1.5 pt-1">
                <span>└── 📁</span>
                <span className="text-emerald-300 font-semibold">asl_alphabet_test/asl_alphabet_test/</span>
                <span className="text-[10px] text-slate-500">(26 A–Z test images extracted)</span>
              </div>
              <div className="pl-8 border-l border-slate-800 text-slate-400 text-[11px]">
                └── 📄 A_test.jpg .. Z_test.jpg (and 103 temporal J/Z clips for movement ANN)
              </div>
            </div>
          </div>
        </div>

        {/* Preprocessing & Feature Extraction Pipeline */}
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-center space-x-2 text-white font-bold text-xs uppercase tracking-wider">
            <Sliders className="w-4 h-4 text-purple-400" />
            <span>Image Preprocessing & Normalization Pipeline</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 flex items-start space-x-3">
              <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-[10px] mt-0.5">
                1
              </span>
              <div>
                <span className="text-white font-semibold">Image Loading & Formatting:</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  Raw images loaded at 200×200 resolution with 3 RGB color channels. Pixel intensity normalized to [0, 1].
                </p>
              </div>
            </div>

            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 flex items-start space-x-3">
              <span className="w-5 h-5 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-[10px] mt-0.5">
                2
              </span>
              <div>
                <span className="text-white font-semibold">MediaPipe Hand Landmark Extraction:</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  MediaPipe Hand Landmarker tracks 21 skeletal joints (wrist, thumb, index, middle, ring, pinky). Yields 63 raw spatial coordinates $(x_i, y_i, z_i)$.
                </p>
              </div>
            </div>

            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 flex items-start space-x-3">
              <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-[10px] mt-0.5">
                3
              </span>
              <div>
                <span className="text-white font-semibold">StandardScaler Feature Standardization (63D):</span>
                <p className="text-slate-400 text-[11px] mt-0.5 font-mono">
                  z_i = (x_i - μ_i) / σ_i &nbsp;(loaded from scaler.joblib)
                </p>
                <p className="text-slate-400 text-[10px] mt-0.5">
                  Scales all 63 raw MediaPipe (x, y, z) landmark coordinates using the exact training-split mean and standard deviation saved in scaler.joblib before entering signova_static_ann.keras.
                </p>
              </div>
            </div>

            <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800 flex items-start space-x-3">
              <span className="w-5 h-5 rounded-full bg-blue-500/20 text-blue-400 flex items-center justify-center font-bold text-[10px] mt-0.5">
                4
              </span>
              <div>
                <span className="text-white font-semibold">Stratified Split for Model Training:</span>
                <p className="text-slate-400 text-[11px] mt-0.5">
                  70% Train (43,691 samples) · 15% Validation (9,363 samples) · 15% Test (9,363 samples).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real Image Classification Tester & Playground */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Eye className="w-4 h-4 text-cyan-400" />
              <span>Real Kaggle Image Classification Tester</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Select any real Kaggle ASL test image or sample image to run the actual feature extraction and ANN prediction pipeline.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setTestImageMode('test_set')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                testImageMode === 'test_set'
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Kaggle Test Set (26 A–Z)
            </button>
            <button
              onClick={() => setTestImageMode('sample')}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition ${
                testImageMode === 'sample'
                  ? 'bg-blue-600 text-white'
                  : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              Class Samples ({selectedClass})
            </button>
            <label className="cursor-pointer px-3 py-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 border border-slate-700 rounded-xl text-xs font-medium flex items-center space-x-1.5 transition">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>Upload Custom JPG</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={handleCustomImageUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Test Image Selector Strip */}
        {testImageMode === 'test_set' && (
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Click any Kaggle Test Image to classify:
            </span>
            <div className="flex space-x-2 overflow-x-auto pb-2 scrollbar-thin">
              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z'].map((letter) => {
                const imgPath = `/dataset/test/${letter}_test.jpg`;
                const isSelected = selectedTestImage === imgPath;
                return (
                  <button
                    key={letter}
                    onClick={() => handleSelectTestImage(letter, imgPath)}
                    className={`flex-shrink-0 flex flex-col items-center p-1.5 rounded-xl border transition ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-950/40 text-cyan-400'
                        : 'border-slate-800 bg-[#0B1020] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <img
                      src={imgPath}
                      alt={`Test ${letter}`}
                      className="w-14 h-14 object-cover rounded-lg bg-black"
                      loading="lazy"
                    />
                    <span className="font-bold text-xs mt-1">{letter}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {testImageMode === 'sample' && (
          <div className="space-y-2">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
              Real Sample Images for Class {selectedClass}:
            </span>
            <div className="flex space-x-3 overflow-x-auto pb-2">
              {currentClassInfo.sampleImages.map((imgPath, idx) => {
                const isSelected = selectedTestImage === imgPath;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSelectTestImage(selectedClass, imgPath)}
                    className={`flex-shrink-0 flex flex-col items-center p-2 rounded-xl border transition ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-950/40 text-cyan-400'
                        : 'border-slate-800 bg-[#0B1020] text-slate-400 hover:border-slate-700'
                    }`}
                  >
                    <img
                      src={imgPath}
                      alt={`Sample ${selectedClass} ${idx + 1}`}
                      className="w-16 h-16 object-cover rounded-lg bg-black"
                    />
                    <span className="font-mono text-[11px] mt-1 text-slate-300">
                      {selectedClass}#{idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Prediction Results Box */}
        <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-center gap-6">
          {/* Real Image Preview */}
          <div className="relative w-44 h-44 rounded-xl overflow-hidden border border-slate-700 bg-black flex-shrink-0 flex items-center justify-center">
            <img
              src={imagePrediction?.imageSrc || (testImageMode === 'custom' && customImageSrc ? customImageSrc : selectedTestImage)}
              alt="Tested Hand Gesture"
              className="w-full h-full object-cover"
            />
            <div className="absolute top-2 left-2 bg-black/75 px-2 py-0.5 rounded text-[10px] text-cyan-400 font-mono">
              200×200 JPG
            </div>
          </div>

          {/* Inference Output Breakdown */}
          <div className="flex-1 w-full space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">Ground Truth Class:</span>
                <span className="font-mono text-base font-bold text-white ml-2">
                  {imagePrediction?.groundTruth || activeTestLabel}
                </span>
              </div>
              {imagePrediction && (
                <div
                  className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                    imagePrediction.isCorrect
                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                      : 'bg-rose-950/80 text-rose-400 border border-rose-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{imagePrediction.isCorrect ? 'Correct Classification' : 'Mismatch'}</span>
                </div>
              )}
            </div>

            {isProcessing ? (
              <div className="py-6 text-center text-xs text-cyan-400 flex items-center justify-center space-x-2">
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Running MediaPipe + Keras forward pass...</span>
              </div>
            ) : imageDetectError ? (
              <div className="py-6 text-center text-xs text-amber-300 flex flex-col items-center space-y-2">
                <AlertCircle className="w-6 h-6 text-amber-400" />
                <span>{imageDetectError}</span>
              </div>
            ) : imagePrediction ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#151E33] p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Predicted Class</span>
                  <span className="font-mono text-2xl font-bold text-cyan-400 mt-0.5 block">
                    {imagePrediction.label}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Softmax top probability
                  </span>
                </div>
                <div className="bg-[#151E33] p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Confidence</span>
                  <span className="font-mono text-2xl font-bold text-emerald-400 mt-0.5 block">
                    {(imagePrediction.confidence * 100).toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    Calibrated probability
                  </span>
                </div>
                <div className="bg-[#151E33] p-3 rounded-xl border border-slate-800">
                  <span className="text-[11px] text-slate-400 block">Top 3 Candidates</span>
                  <div className="space-y-0.5 mt-1 font-mono text-xs">
                    {imagePrediction.top3.map((cand: any, i: number) => (
                      <div key={i} className="flex justify-between text-slate-300">
                        <span className="font-bold">{cand.label}:</span>
                        <span className="text-cyan-400">{(cand.confidence * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-4 text-center">
                <button
                  onClick={() => runPredictionOnImage(selectedTestImage, activeTestLabel)}
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold rounded-xl text-xs flex items-center space-x-2 mx-auto transition"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Run Forward Pass on {activeTestLabel}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Class Selector & Real Kaggle Image Gallery */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <ImageIcon className="w-4 h-4 text-purple-400" />
              <span>Real Kaggle Dataset Image Gallery (All 26 Trained A–Z Classes)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any alphabet letter to inspect authentic Kaggle sample images and verified raw vs. extracted counts.
            </p>
          </div>

          <div className="text-xs text-slate-400 font-mono bg-[#0B1020] px-3 py-1.5 rounded-xl border border-slate-800">
            Class <span className="text-cyan-400 font-bold">{selectedClass}</span>: {currentClassInfo.trainCount.toLocaleString()} raw · <span className="text-emerald-400 font-bold">{currentClassInfo.extractedCount.toLocaleString()}</span> extracted
          </div>
        </div>

        {/* Alphabet & Extra Class Selector Tabs */}
        <div className="flex flex-wrap gap-1.5">
          {classesList.map((c) => (
            <button
              key={c.name}
              onClick={() => {
                setSelectedClass(c.name);
                if (testImageMode === 'sample') {
                  handleSelectTestImage(c.name, c.sampleImages[0]);
                }
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition ${
                selectedClass === c.name
                  ? 'bg-cyan-500 text-black shadow-lg shadow-cyan-500/20'
                  : 'bg-[#0B1020] text-slate-300 hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>

        {/* Real JPG Images for Selected Class */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 pt-2">
          {currentClassInfo.sampleImages.map((imgUrl, i) => (
            <div
              key={i}
              className="bg-[#0B1020] border border-slate-800 rounded-xl p-2.5 space-y-2 group hover:border-cyan-500/50 transition cursor-pointer"
              onClick={() => handleSelectTestImage(selectedClass, imgUrl)}
            >
              <div className="relative aspect-square rounded-lg overflow-hidden bg-black border border-slate-800">
                <img
                  src={imgUrl}
                  alt={`${selectedClass} sample ${i + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                  loading="lazy"
                />
                <span className="absolute bottom-1 right-1 bg-black/80 px-1.5 py-0.5 rounded text-[9px] font-mono text-cyan-400">
                  {selectedClass}#{i + 1}
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                <span>200×200</span>
                <span className="text-emerald-400">Class {selectedClass}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

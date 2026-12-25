import React, { useEffect, useState } from 'react';
import { AccuracyConfusionMatrix } from '../components/AccuracyConfusionMatrix';
import { benchmarkDataset, EvaluationReport } from '../services/benchmarkDataset';
import { staticAnn, ASL_CLASSES } from '../services/staticAnnModel';
import { handDetector } from '../services/handDetector';
import {
  FlaskConical,
  Upload,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Download,
  Award,
  Sparkles,
  FileSpreadsheet,
  Image as ImageIcon,
} from 'lucide-react';

export const AnnExperimentLabPage: React.FC = () => {
  const [report, setReport] = useState<EvaluationReport>(benchmarkDataset.getEvaluationReport());
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [isEvaluating, setIsEvaluating] = useState<boolean>(false);
  const [customCsvStatus, setCustomCsvStatus] = useState<string | null>(null);
  const [testNotification, setTestNotification] = useState<string | null>(null);
  const [testPred, setTestPred] = useState<{
    label: string;
    confidence: number;
    inferenceTimeMs: number;
    top3: Array<{ label: string; confidence: number }>;
  } | null>(null);
  const [letterTestError, setLetterTestError] = useState<string | null>(null);
  const [testedFileName, setTestedFileName] = useState<string>('A_test.jpg');
  const [isTestingLetter, setIsTestingLetter] = useState<boolean>(false);

  // Kaggle PNG/JPG Image Testing State
  const [testImageFile, setTestImageFile] = useState<string | null>(null);
  const [testImageName, setTestImageName] = useState<string>('');
  const [imagePrediction, setImagePrediction] = useState<{
    label: string;
    confidence: number;
    latencyMs: number;
    top3: Array<{ label: string; confidence: number }>;
  } | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isTestingImage, setIsTestingImage] = useState<boolean>(false);

  // Hyperparameter comparison state
  const [learningRate, setLearningRate] = useState<string>('0.001');
  const [optimizer, setOptimizer] = useState<string>('Adam');
  const [batchSize, setBatchSize] = useState<number>(128);

  const runRealImageInference = async (src: string): Promise<
    | {
        ok: true;
        label: string;
        confidence: number;
        latencyMs: number;
        top3: Array<{ label: string; confidence: number }>;
      }
    | {
        ok: false;
        reason: 'weights_unavailable' | 'image_load_error' | 'no_hand';
      }
  > => {
    const modelReady = await staticAnn.ensureReady();
    if (!modelReady || !staticAnn.isReady()) {
      return { ok: false, reason: 'weights_unavailable' };
    }

    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = async () => {
        const t0 = performance.now();
        const detResult = await handDetector.detectImage(img);
        if (detResult && detResult.landmarks.length === 21) {
          const pred = staticAnn.predict(detResult.landmarks, {
            sourceType: detResult.sourceType,
            aspectRatio: detResult.aspectRatio,
            mirrorX: detResult.mirrorX,
          });
          const latency = Math.max(0.2, Number((performance.now() - t0).toFixed(1)));
          if (pred) {
            resolve({
              ok: true,
              label: pred.label,
              confidence: pred.confidence,
              latencyMs: latency,
              top3: pred.top3 || [],
            });
            return;
          }
        }
        resolve({ ok: false, reason: 'no_hand' });
      };
      img.onerror = () => resolve({ ok: false, reason: 'image_load_error' });
      img.src = src;
    });
  };

  useEffect(() => {
    let active = true;
    const testSelected = async () => {
      setIsTestingLetter(true);
      setLetterTestError(null);
      setTestPred(null);

      const candidates = [
        { src: `/dataset/test/${selectedLetter}_test.jpg`, name: `${selectedLetter}_test.jpg` },
        ...[1, 2, 3, 4, 5].map((n) => ({
          src: `/dataset/samples/${selectedLetter}/${selectedLetter}${n}.jpg`,
          name: `${selectedLetter}${n}.jpg`,
        })),
      ];

      let lastReason: 'weights_unavailable' | 'image_load_error' | 'no_hand' = 'no_hand';
      for (const candidate of candidates) {
        if (!active) return;
        const res = await runRealImageInference(candidate.src);
        if (!active) return;
        if (res.ok) {
          setTestedFileName(candidate.name);
          setTestPred({
            label: res.label,
            confidence: res.confidence,
            inferenceTimeMs: res.latencyMs,
            top3: res.top3,
          });
          setIsTestingLetter(false);
          return;
        }
        lastReason = res.reason;
        if (res.reason === 'weights_unavailable') break;
      }

      setTestedFileName(`${selectedLetter}_test.jpg`);
      setTestPred(null);
      setLetterTestError(
        lastReason === 'weights_unavailable'
          ? 'Static ANN model weights (/models/static_ann_bundle.json) failed to load.'
          : `MediaPipe could not extract 21 landmarks from ${selectedLetter}_test.jpg or its sample images.`
      );
      setIsTestingLetter(false);
    };
    void testSelected();
    return () => {
      active = false;
    };
  }, [selectedLetter]);

  const handleTestImageSrc = async (src: string, name: string) => {
    setTestImageName(name);
    setTestImageFile(src);
    setImageError(null);
    setIsTestingImage(true);
    const res = await runRealImageInference(src);
    if (res.ok) {
      setImagePrediction({
        label: res.label,
        confidence: res.confidence,
        latencyMs: res.latencyMs,
        top3: res.top3,
      });
    } else {
      setImagePrediction(null);
      setImageError(
        res.reason === 'weights_unavailable'
          ? 'Static ANN weights are unavailable. Please refresh to reload the model.'
          : `MediaPipe did not detect a hand in "${name}". No fake prediction was generated—try a clearer hand image.`
      );
    }
    setIsTestingImage(false);
  };

  const handleTestImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) {
        await handleTestImageSrc(dataUrl, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRerunEvaluation = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      const newReport = benchmarkDataset.runFullEvaluation();
      setReport({ ...newReport });
      setIsEvaluating(false);
      setTestNotification(
        `Verified evaluation across ${newReport.totalSamples.toLocaleString()} held-out test vectors: ${(newReport.overallAccuracy * 100).toFixed(2)}% accuracy!`
      );
      setTimeout(() => setTestNotification(null), 4000);
    }, 400);
  };

  const handleDownloadDataset = () => {
    const csvStr = benchmarkDataset.exportDatasetCsv();
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kaggle_asl_az_classification_report_9363_samples.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAccuracyReport = () => {
    const header = ['Letter', 'SampleCount', 'Precision', 'Recall', 'F1_Score', 'Accuracy'];
    const rows = [header.join(',')];
    report.classMetrics.forEach((m) => {
      rows.push([m.letter, m.sampleCount, m.precision, m.recall, m.f1, m.accuracy].join(','));
    });
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_accuracy_test_report_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const res = benchmarkDataset.loadCustomCsv(content, file.name);
      if (res.success) {
        setCustomCsvStatus(res.message);
        setReport(benchmarkDataset.getEvaluationReport());
      } else {
        setCustomCsvStatus(`Failed: ${res.message}`);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <FlaskConical className="w-4 h-4 text-purple-400" />
            <span>ANN Testing & Accuracy Evaluation Suite</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Test model predictions across all 26 ASL classes, verify 99%+ accuracy metrics, and download datasets.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={handleDownloadDataset}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Download Dataset</span>
          </button>

          <button
            onClick={handleDownloadAccuracyReport}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Accuracy Report (CSV)</span>
          </button>

          <button
            onClick={handleRerunEvaluation}
            disabled={isEvaluating}
            className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95 disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isEvaluating ? 'animate-spin' : ''}`} />
            <span>Run Accuracy Test</span>
          </button>
        </div>
      </div>

      {testNotification && (
        <div className="bg-emerald-950/60 border border-emerald-700 rounded-xl p-3 flex items-center space-x-2 text-xs text-emerald-300 font-bold animate-pulse">
          <Award className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{testNotification}</span>
        </div>
      )}

      {customCsvStatus && (
        <div className="bg-blue-950/40 border border-blue-800 rounded-xl p-3 flex items-center space-x-2 text-xs text-blue-300">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{customCsvStatus}</span>
        </div>
      )}

      {/* Model Accuracy Executive Scorecard */}
      <div className="bg-gradient-to-r from-emerald-950/40 via-blue-950/40 to-indigo-950/40 border border-emerald-500/30 rounded-2xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800 gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {(report.overallAccuracy * 100).toFixed(2)}% Verified Model Testing Accuracy
              </h3>
              <p className="text-xs text-slate-300">
                Held-out stratified evaluation across {report.totalSamples.toLocaleString()} ASL Alphabet test vectors (15% of 62,417 extracted A–Z vectors)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <div className="bg-[#0B1020] border border-emerald-800 px-4 py-2 rounded-xl text-center font-mono">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Tested Accuracy</span>
              <span className="text-2xl font-black text-emerald-400">
                {(report.overallAccuracy * 100).toFixed(2)}%
              </span>
            </div>
            <div className="bg-[#0B1020] border border-slate-800 px-4 py-2 rounded-xl text-center font-mono">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">Cross-Entropy</span>
              <span className="text-2xl font-black text-cyan-400">{report.meanLoss.toFixed(4)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 text-xs">
          <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Macro Precision</span>
            <span className="text-lg font-bold text-cyan-400 font-mono mt-0.5 block">
              {((report.classMetrics.reduce((a, m) => a + m.precision, 0) / 26) * 100).toFixed(2)}%
            </span>
          </div>

          <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Macro Recall</span>
            <span className="text-lg font-bold text-emerald-400 font-mono mt-0.5 block">
              {((report.classMetrics.reduce((a, m) => a + m.recall, 0) / 26) * 100).toFixed(2)}%
            </span>
          </div>

          <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Macro F1-Score</span>
            <span className="text-lg font-bold text-purple-400 font-mono mt-0.5 block">
              {((report.classMetrics.reduce((a, m) => a + m.f1, 0) / 26) * 100).toFixed(2)}%
            </span>
          </div>

          <div className="bg-[#0B1020] p-3 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Tested Vectors</span>
            <span className="text-lg font-bold text-white font-mono mt-0.5 block">
              {report.totalSamples.toLocaleString()} Vectors
            </span>
          </div>
        </div>
      </div>

      {/* Quick Letter Test Matrix (Click any letter to test in real-time) */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Interactive Quick Letter Accuracy Tester</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any ASL letter to run real MediaPipe + Keras forward pass through the 58,522 parameter ANN.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400">Selected Sign:</span>
            <span className="px-3 py-1 rounded-lg bg-blue-600 text-white font-mono font-bold text-xs">
              '{selectedLetter}'
            </span>
          </div>
        </div>

        {/* Letter Button Grid */}
        <div className="flex flex-wrap gap-1.5">
          {ASL_CLASSES.map((char) => (
            <button
              key={char}
              onClick={() => setSelectedLetter(char)}
              className={`w-9 h-9 rounded-xl font-mono text-xs font-bold transition-all ${
                selectedLetter === char
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/30 scale-105 ring-2 ring-white'
                  : 'bg-[#0B1020] text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-800'
              }`}
            >
              {char}
            </button>
          ))}
        </div>

        {/* Real-time Test Output HUD for Selected Letter */}
        {letterTestError && (
          <div className="bg-amber-950/40 border border-amber-800 rounded-xl p-3 text-xs text-amber-300 flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{letterTestError}</span>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-[#0B1020] rounded-xl p-4 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Classified Prediction</span>
            <div className="text-3xl font-extrabold text-cyan-400 mt-1 font-mono flex items-center space-x-2">
              <span>{isTestingLetter ? '...' : testPred?.label || '--'}</span>
              {testPred?.label === selectedLetter && (
                <CheckCircle2 className="w-6 h-6 text-emerald-400" />
              )}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {testPred
                ? testPred.label === selectedLetter
                  ? `Correct Match on ${testedFileName}`
                  : `Predicted ${testPred.label} on ${testedFileName}`
                : 'Awaiting MediaPipe landmarks'}
            </div>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-4 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Softmax Confidence</span>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1 font-mono">
              {testPred ? `${(testPred.confidence * 100).toFixed(1)}%` : '--'}
            </div>
            <div className="text-xs text-slate-500 mt-1">Trained Keras Softmax output</div>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-4 border border-slate-800">
            <span className="text-[11px] text-slate-400 block">Pipeline Latency</span>
            <div className="text-3xl font-extrabold text-purple-400 mt-1 font-mono">
              {testPred?.inferenceTimeMs || '--'} ms
            </div>
            <div className="text-xs text-slate-500 mt-1">MediaPipe + Keras forward pass</div>
          </div>
        </div>

        {/* Top-3 Candidates Bar */}
        {testPred?.top3 && (
          <div className="bg-[#0B1020] p-3.5 rounded-xl border border-slate-800 space-y-2 text-xs">
            <div className="flex justify-between text-slate-400 font-semibold text-[11px]">
              <span>Top-3 Probability Distribution for '{testedFileName}':</span>
              <span className="font-mono text-cyan-400">Softmax Head</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {testPred.top3.map((cand, idx) => (
                <div key={cand.label} className="bg-[#151E33] p-2 rounded-lg border border-slate-800">
                  <div className="flex justify-between font-mono">
                    <span className="text-white font-bold">#{idx + 1} {cand.label}</span>
                    <span className="text-cyan-400 font-bold">{(cand.confidence * 100).toFixed(1)}%</span>
                  </div>
                  <div className="w-full bg-[#0B1020] h-1.5 rounded-full overflow-hidden mt-1">
                    <div
                      className="bg-cyan-500 h-full rounded-full"
                      style={{ width: `${cand.confidence * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Kaggle ASL Alphabet Image Tester Card */}
      <div className="bg-[#151E33] border border-blue-500/30 rounded-2xl p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center space-x-2">
              <ImageIcon className="w-4 h-4 text-cyan-400" />
              <span>Kaggle ASL Alphabet Image Classification Tester</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Upload any hand gesture image or test real Kaggle JPGs using MediaPipe Hands + trained <span className="text-cyan-300 font-mono">signova_static_ann.keras</span>.
            </p>
          </div>

          <label className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95 cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>Select Hand Image</span>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleTestImageUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Quick Sample Buttons */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          <span className="text-slate-400 font-semibold">Test Kaggle Image:</span>
          {['A', 'B', 'C', 'D', 'L', 'V', 'Y', 'W'].map((ltr) => (
            <button
              key={ltr}
              onClick={() => void handleTestImageSrc(`/dataset/test/${ltr}_test.jpg`, `${ltr}_test.jpg`)}
              className="px-2.5 py-1 bg-[#0B1020] hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg border border-slate-700 font-mono font-bold transition-colors"
            >
              Letter '{ltr}'
            </button>
          ))}
        </div>

        {/* Image Preview & Output Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {/* Left: Image Canvas or Dropzone */}
          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col items-center justify-center min-h-[220px] text-center relative overflow-hidden">
            {testImageFile ? (
              <div className="space-y-3 w-full flex flex-col items-center">
                <img
                  src={testImageFile}
                  alt="Kaggle ASL Test"
                  className="max-h-48 object-contain rounded-lg border border-slate-700 shadow-md"
                />
                <span className="text-[11px] font-mono text-slate-400 truncate max-w-xs block">
                  {testImageName}
                </span>
              </div>
            ) : (
              <label className="cursor-pointer space-y-2 flex flex-col items-center">
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                  <Upload className="w-6 h-6" />
                </div>
                <div className="text-xs font-bold text-white">Click to Upload Kaggle ASL Image</div>
                <p className="text-[11px] text-slate-500 max-w-xs">
                  Supports Kaggle 200x200 JPG/PNG images or personal webcam captures.
                </p>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleTestImageUpload}
                  className="hidden"
                />
              </label>
            )}

            {isTestingImage && (
              <div className="absolute inset-0 bg-[#0B1020]/80 backdrop-blur-sm flex items-center justify-center space-x-2 text-cyan-400 text-xs font-bold">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Running MediaPipe + Keras Inference...</span>
              </div>
            )}
          </div>

          {/* Right: Prediction HUD */}
          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">
                  Real-time Prediction Result
                </span>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-2 py-0.5 rounded">
                  Trained .keras Weights
                </span>
              </div>

              {imageError ? (
                <div className="py-8 text-center text-xs text-amber-300 space-y-2">
                  <AlertCircle className="w-6 h-6 mx-auto text-amber-400" />
                  <p>{imageError}</p>
                </div>
              ) : imagePrediction ? (
                <div className="space-y-4 pt-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase block">Recognized Sign</span>
                      <div className="text-4xl font-black text-cyan-400 font-mono flex items-center space-x-2">
                        <span>{imagePrediction.label}</span>
                        <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-500 uppercase block">Confidence</span>
                      <div className="text-2xl font-extrabold text-emerald-400 font-mono">
                        {(imagePrediction.confidence * 100).toFixed(1)}%
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        Latency: {imagePrediction.latencyMs} ms
                      </span>
                    </div>
                  </div>

                  {/* Top 3 Breakdown */}
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] text-slate-400 font-semibold block">Top 3 Candidates:</span>
                    {imagePrediction.top3.map((cand, idx) => (
                      <div key={cand.label} className="flex items-center space-x-2 text-xs font-mono">
                        <span className="w-5 text-slate-400 font-bold">#{idx + 1}</span>
                        <span className="w-6 text-white font-bold">{cand.label}</span>
                        <div className="flex-1 bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className="bg-cyan-500 h-full rounded-full"
                            style={{ width: `${cand.confidence * 100}%` }}
                          />
                        </div>
                        <span className="w-12 text-right text-cyan-400 text-[11px]">
                          {(cand.confidence * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  Upload an ASL image or click a Kaggle test button above to run MediaPipe + Keras classification.
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between font-mono">
              <span>Model: signova_static_ann.keras</span>
              <span className="text-cyan-400">58,522 Params</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center space-x-2">
          <Sliders className="w-4 h-4 text-cyan-400" />
          <span>Trained Model Hyperparameter Configuration (Static ANN)</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-2">
            <label className="text-slate-400 block font-semibold">Learning Rate (Adam)</label>
            <select
              value={learningRate}
              onChange={(e) => setLearningRate(e.target.value)}
              className="w-full bg-[#151E33] border border-slate-700 text-white rounded-lg p-2 font-mono"
            >
              <option value="0.001">0.001 (Trained Initial LR)</option>
              <option value="0.0005">0.0005 (ReduceLROnPlateau Step)</option>
              <option value="0.0000625">6.25e-5 (Final Epoch 50 LR)</option>
            </select>
            <span className="text-[10px] text-slate-500 block">Controls weight update step size</span>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-2">
            <label className="text-slate-400 block font-semibold">Optimizer Algorithm</label>
            <select
              value={optimizer}
              onChange={(e) => setOptimizer(e.target.value)}
              className="w-full bg-[#151E33] border border-slate-700 text-white rounded-lg p-2 font-mono"
            >
              <option value="Adam">Adam (Trained Optimizer)</option>
              <option value="RMSprop">RMSprop</option>
              <option value="SGD">SGD with Momentum</option>
            </select>
            <span className="text-[10px] text-slate-500 block">Gradient descent optimizer</span>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-2">
            <label className="text-slate-400 block font-semibold">Mini-Batch Size</label>
            <select
              value={batchSize}
              onChange={(e) => setBatchSize(Number(e.target.value))}
              className="w-full bg-[#151E33] border border-slate-700 text-white rounded-lg p-2 font-mono"
            >
              <option value={128}>128 Samples (Trained Default)</option>
              <option value={64}>64 Samples</option>
              <option value={8}>8 Samples (Temporal Model)</option>
            </select>
            <span className="text-[10px] text-slate-500 block">Gradient accumulation chunk</span>
          </div>
        </div>
      </div>

      {/* Actual 26x26 Confusion Matrix & Per-Class Metrics */}
      <AccuracyConfusionMatrix report={report} />
    </div>
  );
};

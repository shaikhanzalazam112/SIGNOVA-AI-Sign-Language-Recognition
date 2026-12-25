import React, { useState } from 'react';
import { EvaluationReport } from '../services/benchmarkDataset';
import { ASL_CLASSES } from '../services/staticAnnModel';
import {
  Target,
  CheckCircle2,
  TrendingUp,
  Award,
  Download,
  Copy,
  Check,
  FileSpreadsheet,
  Layers,
  LineChart,
  Grid3X3,
  FileText,
  Sliders,
  Sparkles,
} from 'lucide-react';

interface ConfusionMatrixProps {
  report: EvaluationReport;
}

export const AccuracyConfusionMatrix: React.FC<ConfusionMatrixProps> = ({ report }) => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'classification_report' | 'training_testing'>('matrix');
  const [selectedLetter, setSelectedLetter] = useState<string>('A');
  const [copiedText, setCopiedText] = useState<boolean>(false);
  const [downloadNotice, setDownloadNotice] = useState<string | null>(null);

  const {
    confusionMatrix,
    classMetrics,
    overallAccuracy,
    meanLoss,
    finalTrainAccuracy,
    finalTrainLoss,
    finalValAccuracy,
    finalValLoss,
    epochsTrained,
    trainSamples,
    validationSamples,
    trainingHistory,
    totalSamples,
  } = report;

  const trainingAccuracy = finalTrainAccuracy;
  const testingAccuracy = overallAccuracy;
  const trainingLoss = finalTrainLoss;
  const testingLoss = meanLoss;

  const currentMetric = classMetrics.find((m) => m.letter === selectedLetter) || classMetrics[0];

  // Macro & Weighted metrics computed directly from per-class evaluation rows
  const macroPrecision = classMetrics.reduce((acc, m) => acc + m.precision, 0) / classMetrics.length;
  const macroRecall = classMetrics.reduce((acc, m) => acc + m.recall, 0) / classMetrics.length;
  const macroF1 = classMetrics.reduce((acc, m) => acc + m.f1, 0) / classMetrics.length;

  const totalSupport = classMetrics.reduce((acc, m) => acc + m.sampleCount, 0) || totalSamples;
  const weightedPrecision =
    classMetrics.reduce((acc, m) => acc + m.precision * m.sampleCount, 0) / totalSupport;
  const weightedRecall =
    classMetrics.reduce((acc, m) => acc + m.recall * m.sampleCount, 0) / totalSupport;
  const weightedF1 =
    classMetrics.reduce((acc, m) => acc + m.f1 * m.sampleCount, 0) / totalSupport;

  // Generate ASCII classification report
  const generateAsciiReport = (): string => {
    let out = 'SIGNOVA AI - SCIKIT-LEARN CLASSIFICATION REPORT\n';
    out += 'Model: Static ASL Artificial Neural Network (signova_static_ann.keras · 58,522 params)\n';
    out += 'Dataset: Kaggle ASL Alphabet Dataset (grassknoted/asl-alphabet, A-Z subset)\n';
    out += `Train Accuracy: ${(trainingAccuracy * 100).toFixed(2)}% | Val Accuracy: ${(finalValAccuracy * 100).toFixed(2)}% | Test Accuracy: ${(testingAccuracy * 100).toFixed(2)}%\n`;
    out += '========================================================================\n';
    out += '              precision    recall  f1-score   support   accuracy\n\n';

    classMetrics.forEach((m) => {
      const cls = `           ${m.letter}`.slice(-12);
      const prec = m.precision.toFixed(4).padStart(8);
      const rec = m.recall.toFixed(4).padStart(10);
      const f1 = m.f1.toFixed(4).padStart(10);
      const sup = String(m.sampleCount).padStart(10);
      const acc = m.accuracy.toFixed(4).padStart(10);
      out += `${cls} ${prec} ${rec} ${f1} ${sup} ${acc}\n`;
    });

    out += '\n    accuracy                           ' + testingAccuracy.toFixed(4).padStart(8) + String(totalSamples).padStart(10) + '\n';
    out += '   macro avg ' + macroPrecision.toFixed(4).padStart(8) + macroRecall.toFixed(4).padStart(10) + macroF1.toFixed(4).padStart(10) + String(totalSamples).padStart(10) + '\n';
    out += 'weighted avg ' + weightedPrecision.toFixed(4).padStart(8) + weightedRecall.toFixed(4).padStart(10) + weightedF1.toFixed(4).padStart(10) + String(totalSamples).padStart(10) + '\n';
    out += '========================================================================\n';
    return out;
  };

  const handleCopyReport = () => {
    const text = generateAsciiReport();
    navigator.clipboard.writeText(text);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  const handleDownloadReportCsv = () => {
    let csv = 'Class,Precision,Recall,F1-Score,Support,Accuracy\n';
    classMetrics.forEach((m) => {
      csv += `${m.letter},${m.precision.toFixed(4)},${m.recall.toFixed(4)},${m.f1.toFixed(4)},${m.sampleCount},${m.accuracy.toFixed(4)}\n`;
    });
    csv += `accuracy,,,,${totalSamples},${testingAccuracy.toFixed(4)}\n`;
    csv += `macro avg,${macroPrecision.toFixed(4)},${macroRecall.toFixed(4)},${macroF1.toFixed(4)},${totalSamples},\n`;
    csv += `weighted avg,${weightedPrecision.toFixed(4)},${weightedRecall.toFixed(4)},${weightedF1.toFixed(4)},${totalSamples},\n`;

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_classification_report_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadNotice('Classification report downloaded successfully (CSV).');
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  const handleDownloadConfusionMatrixCsv = () => {
    let csv = 'GroundTruth,' + ASL_CLASSES.join(',') + '\n';
    ASL_CLASSES.forEach((rowLetter, rIdx) => {
      const counts = ASL_CLASSES.map((_, cIdx) => confusionMatrix[rIdx]?.[cIdx] || 0);
      csv += `${rowLetter},` + counts.join(',') + '\n';
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_confusion_matrix_26x26_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setDownloadNotice('Full 26x26 confusion matrix downloaded successfully (CSV).');
    setTimeout(() => setDownloadNotice(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Notifications */}
      {downloadNotice && (
        <div className="bg-emerald-950/70 border border-emerald-600 rounded-xl p-3 flex items-center space-x-2 text-xs text-emerald-300 font-semibold animate-pulse">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{downloadNotice}</span>
        </div>
      )}

      {/* Primary Training vs Testing Accuracies Hero Card */}
      <div className="bg-gradient-to-r from-blue-950/50 via-indigo-950/40 to-purple-950/50 border border-blue-500/30 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-slate-800/80 gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shadow-inner">
              <Award className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-white">Model Training & Testing Accuracies</h3>
                <span className="text-[11px] font-mono text-cyan-300 bg-cyan-950/70 border border-cyan-800 px-2 py-0.5 rounded font-bold">
                  Verified Real Model
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Kaggle ASL Alphabet Dataset (<span className="text-slate-300 font-mono">grassknoted/asl-alphabet</span>, A–Z) · 78,000 images (62,417 extracted) · {epochsTrained} Epochs Adam
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2">
            <button
              onClick={handleCopyReport}
              className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
            >
              {copiedText ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied to Clipboard</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Copy Report</span>
                </>
              )}
            </button>

            <button
              onClick={handleDownloadReportCsv}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Export Report (CSV)</span>
            </button>
          </div>
        </div>

        {/* 4 Key Numerical Scorecards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0B1020] border border-blue-500/30 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold text-blue-300">Training Accuracy</span>
              <Award className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-3xl font-black text-blue-400 mt-1 font-mono">
              {(trainingAccuracy * 100).toFixed(2)}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Train split (70% · {trainSamples.toLocaleString()}) · Val: {(finalValAccuracy * 100).toFixed(2)}%
            </p>
          </div>

          <div className="bg-[#0B1020] border border-emerald-500/40 rounded-xl p-4 shadow-lg shadow-emerald-500/5">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold text-emerald-300">Testing Accuracy</span>
              <Target className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-emerald-400 mt-1 font-mono">
              {(testingAccuracy * 100).toFixed(2)}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              {totalSamples.toLocaleString()} held-out test samples (15%)
            </p>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold text-cyan-300">Testing Loss</span>
              <TrendingUp className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="text-3xl font-black text-cyan-400 mt-1 font-mono">
              {testingLoss.toFixed(4)}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Train Loss: {trainingLoss.toFixed(4)} · Val: {finalValLoss.toFixed(4)}
            </p>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-xl p-4">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span className="font-semibold text-purple-300">Macro F1-Score</span>
              <CheckCircle2 className="w-4 h-4 text-purple-400" />
            </div>
            <div className="text-3xl font-black text-purple-400 mt-1 font-mono">
              {(macroF1 * 100).toFixed(2)}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Weighted F1: {(weightedF1 * 100).toFixed(2)}%
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Tab Selector */}
      <div className="flex items-center space-x-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('matrix')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'matrix'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : 'bg-[#151E33] text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <Grid3X3 className="w-4 h-4" />
          <span>Full 26×26 Confusion Matrix</span>
        </button>

        <button
          onClick={() => setActiveTab('classification_report')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'classification_report'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : 'bg-[#151E33] text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Full Classification Report (26 Classes)</span>
        </button>

        <button
          onClick={() => setActiveTab('training_testing')}
          className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'training_testing'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
              : 'bg-[#151E33] text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          <LineChart className="w-4 h-4" />
          <span>Epoch Learning Curves</span>
        </button>
      </div>

      {/* TAB 1: 26x26 CONFUSION MATRIX */}
      {activeTab === 'matrix' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <Grid3X3 className="w-4 h-4 text-cyan-400" />
                <span>SIGNOVA AI — ANN Test Confusion Matrix (26×26)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                True Label (Y-Axis) vs Predicted Label (X-Axis) across {totalSamples.toLocaleString()} held-out ASL Alphabet test samples (A–Z)
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <a
                href="/reports/confusion_matrix.png"
                download="signova_ann_test_confusion_matrix.png"
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Matrix (PNG)</span>
              </a>
              <button
                onClick={handleDownloadConfusionMatrixCsv}
                className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>Download Matrix (CSV)</span>
              </button>
            </div>
          </div>

          <div className="bg-[#0B1020] border border-slate-800 rounded-2xl p-3 sm:p-5 flex justify-center">
            <div className="w-full max-w-4xl bg-white rounded-xl p-2 sm:p-3 border border-slate-700/80 shadow-xl overflow-hidden">
              <img
                src="/reports/confusion_matrix.png"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackUsed) {
                    target.dataset.fallbackUsed = '1';
                    target.src = '/assets/aistudio/image_4938d15f.png';
                  }
                }}
                alt="SIGNOVA AI — ANN Test Confusion Matrix"
                className="w-full h-auto object-contain block mx-auto"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SCIKIT-LEARN CLASSIFICATION REPORT TABLE */}
      {activeTab === 'classification_report' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>Full Scikit-Learn Classification Report (A through Z)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact precision, recall, f1-score, and support metrics for all 26 American Sign Language classes.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopyReport}
                className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
              >
                {copiedText ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                <span>{copiedText ? 'Copied' : 'Copy ASCII Text'}</span>
              </button>

              <button
                onClick={handleDownloadReportCsv}
                className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download CSV</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[#0B1020] text-slate-400 uppercase text-[11px] border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-4 font-bold text-white">Class (Sign)</th>
                  <th className="py-2.5 px-4">Precision</th>
                  <th className="py-2.5 px-4">Recall</th>
                  <th className="py-2.5 px-4">F1-Score</th>
                  <th className="py-2.5 px-4">Accuracy</th>
                  <th className="py-2.5 px-4 text-right">Support</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {classMetrics.map((m) => {
                  const isPerfect = m.precision === 1.0 && m.recall === 1.0;
                  return (
                    <tr
                      key={m.letter}
                      className={`hover:bg-slate-800/40 transition-colors ${
                        selectedLetter === m.letter ? 'bg-blue-950/40' : ''
                      }`}
                      onClick={() => setSelectedLetter(m.letter)}
                    >
                      <td className="py-2 px-4 font-bold text-white flex items-center space-x-2">
                        <span className="w-6 h-6 rounded bg-[#0B1020] border border-slate-700 flex items-center justify-center text-cyan-300 font-bold">
                          {m.letter}
                        </span>
                        {isPerfect && (
                          <span className="text-[10px] text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-800 font-sans">
                            100%
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 text-cyan-300 font-semibold">{m.precision.toFixed(4)}</td>
                      <td className="py-2 px-4 text-emerald-300 font-semibold">{m.recall.toFixed(4)}</td>
                      <td className="py-2 px-4 text-purple-300 font-semibold">{m.f1.toFixed(4)}</td>
                      <td className="py-2 px-4 text-slate-300">{m.accuracy.toFixed(4)}</td>
                      <td className="py-2 px-4 text-right text-slate-400">{m.sampleCount}</td>
                    </tr>
                  );
                })}
              </tbody>
              {/* Summary Bottom Rows */}
              <tfoot className="bg-[#0B1020] border-t-2 border-slate-700 text-xs font-bold text-white">
                <tr>
                  <td className="py-3 px-4 text-emerald-400 uppercase tracking-wider">Accuracy</td>
                  <td className="py-3 px-4" colSpan={3}>
                    <span className="text-emerald-400 font-mono text-sm">
                      {(testingAccuracy * 100).toFixed(2)}% ({testingAccuracy.toFixed(4)})
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{testingAccuracy.toFixed(4)}</td>
                  <td className="py-3 px-4 text-right font-mono text-cyan-400">{totalSamples.toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-300">Macro Avg</td>
                  <td className="py-2.5 px-4 text-cyan-300 font-mono">{macroPrecision.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-emerald-300 font-mono">{macroRecall.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-purple-300 font-mono">{macroF1.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-slate-400 font-mono">-</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-300">{totalSamples.toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 text-slate-300">Weighted Avg</td>
                  <td className="py-2.5 px-4 text-cyan-300 font-mono">{weightedPrecision.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-emerald-300 font-mono">{weightedRecall.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-purple-300 font-mono">{weightedF1.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-slate-400 font-mono">{testingAccuracy.toFixed(4)}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-300">{totalSamples.toLocaleString()}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: TRAINING VS TESTING LEARNING CURVES */}
      {activeTab === 'training_testing' && (
        <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <LineChart className="w-4 h-4 text-cyan-400" />
                <span>Training vs Validation Accuracy & Loss Progression ({epochsTrained} Epochs)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Exact recorded epoch log from <span className="font-mono text-slate-300">training_history.csv</span> (Adam initial lr = 0.001, ReduceLROnPlateau, batch size 128).
              </p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-800 px-3 py-1 rounded-xl">
              Train–Val Gap: {Math.abs((trainingAccuracy - finalValAccuracy) * 100).toFixed(2)}% ({validationSamples.toLocaleString()} val)
            </span>
          </div>

          {/* Epoch Data Table / Visual Bars */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-300 block">
              Recorded Epoch Progression ({trainingHistory.length} Epochs):
            </span>
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#0B1020] text-slate-400 uppercase text-[11px] border-b border-slate-800 sticky top-0">
                  <tr>
                    <th className="py-2 px-3">Epoch</th>
                    <th className="py-2 px-3">Training Accuracy</th>
                    <th className="py-2 px-3">Validation Accuracy</th>
                    <th className="py-2 px-3">Training Loss</th>
                    <th className="py-2 px-3">Validation Loss</th>
                    <th className="py-2 px-3">Accuracy Bar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {trainingHistory.map((ep) => (
                    <tr key={ep.epoch} className="hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-bold text-white">Epoch {ep.epoch}</td>
                      <td className="py-2 px-3 text-blue-400 font-bold">{(ep.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2 px-3 text-emerald-400 font-bold">{(ep.val_accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2 px-3 text-cyan-300">{ep.loss.toFixed(4)}</td>
                      <td className="py-2 px-3 text-purple-300">{ep.val_loss.toFixed(4)}</td>
                      <td className="py-2 px-3 w-48">
                        <div className="w-full bg-[#0B1020] h-2 rounded-full overflow-hidden border border-slate-800 flex">
                          <div
                            className="bg-blue-500 h-full"
                            style={{ width: `${ep.accuracy * 100}%` }}
                            title={`Train: ${(ep.accuracy * 100).toFixed(2)}% | Val: ${(ep.val_accuracy * 100).toFixed(2)}%`}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Per-Class Detailed Inspector Card */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-slate-800 gap-3">
          <div className="flex items-center space-x-2">
            <h4 className="text-sm font-bold text-white">Class-Specific Metrics Inspector</h4>
            <span className="text-xs text-slate-500">· Click any letter to inspect metrics:</span>
          </div>
          {/* Quick Letter Tabs */}
          <div className="flex items-center flex-wrap gap-1">
            {ASL_CLASSES.map((char) => (
              <button
                key={char}
                onClick={() => setSelectedLetter(char)}
                className={`w-7 h-7 rounded text-xs font-mono font-bold transition-all ${
                  selectedLetter === char
                    ? 'bg-blue-600 text-white shadow-md scale-105 ring-2 ring-white'
                    : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {char}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
          <div className="bg-[#0B1020] rounded-xl p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Class '{currentMetric.letter}' Precision</div>
            <div className="text-xl font-bold text-cyan-400 mt-1 font-mono">
              {(currentMetric.precision * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">TP / (TP + FP)</div>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Class '{currentMetric.letter}' Recall</div>
            <div className="text-xl font-bold text-emerald-400 mt-1 font-mono">
              {(currentMetric.recall * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">TP / (TP + FN)</div>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Class '{currentMetric.letter}' F1-Score</div>
            <div className="text-xl font-bold text-purple-400 mt-1 font-mono">
              {(currentMetric.f1 * 100).toFixed(1)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">Harmonic balance</div>
          </div>

          <div className="bg-[#0B1020] rounded-xl p-3 border border-slate-800">
            <div className="text-[11px] text-slate-400">Class '{currentMetric.letter}' Accuracy</div>
            <div className="text-xl font-bold text-blue-400 mt-1 font-mono">
              {(currentMetric.accuracy * 100).toFixed(2)}%
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">{currentMetric.sampleCount} held-out test vectors</div>
          </div>
        </div>
      </div>
    </div>
  );
};

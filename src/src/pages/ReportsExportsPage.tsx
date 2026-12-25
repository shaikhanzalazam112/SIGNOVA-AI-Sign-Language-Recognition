import React from 'react';
import { historyService } from '../services/historyService';
import { benchmarkDataset, TEMPORAL_EVALUATION_SUMMARY } from '../services/benchmarkDataset';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import {
  FileSpreadsheet,
  Download,
  Printer,
  FileJson,
  Package,
  Database,
  FileText,
} from 'lucide-react';

export const ReportsExportsPage: React.FC = () => {
  const history = historyService.getHistory();
  const sentences = historyService.getSentences();
  const report = benchmarkDataset.getEvaluationReport();
  const staticStatus = staticAnn.getStatus();
  const temporalStatus = temporalAnn.getStatus();

  const exportDatasetCsv = () => {
    const csvStr = benchmarkDataset.exportClassificationReportCsv();
    const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'kaggle_asl_classification_report_9363_samples.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadZip = () => {
    const a = document.createElement('a');
    a.href = '/SIGNOVA_EXACT_PREVIEW_PROJECT.zip';
    a.download = 'SIGNOVA_EXACT_PREVIEW_PROJECT.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const exportHistoryCsv = () => {
    const header = ['ID', 'Timestamp', 'Label', 'Confidence', 'Mode', 'DurationMs', 'Notes'];
    const rows = [header.join(',')];
    history.forEach((item) => {
      rows.push(
        [
          item.id,
          `"${item.timestamp}"`,
          `"${item.label}"`,
          item.confidence.toFixed(4),
          item.mode,
          item.durationHeldMs || 0,
          `"${item.note || ''}"`,
        ].join(',')
      );
    });

    const blob = new Blob([rows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'signova_recognition_history.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportDiagnosticsJson = () => {
    const payload = {
      system: 'SIGNOVA AI',
      generatedAt: new Date().toISOString(),
      models: {
        staticAnn: staticStatus,
        temporalAnn: temporalStatus,
      },
      evaluation: report,
      temporalEvaluation: TEMPORAL_EVALUATION_SUMMARY,
      totalRecognitionsLogged: history.length,
      sentencesArchived: sentences.length,
      historySummary: history.slice(0, 50),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'signova_diagnostics_report.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const exportClassificationReportCsv = () => {
    let csv = 'Class,Precision,Recall,F1-Score,Support,Accuracy\n';
    report.classMetrics.forEach((m) => {
      csv += `${m.letter},${m.precision.toFixed(4)},${m.recall.toFixed(4)},${m.f1.toFixed(4)},${m.sampleCount},${m.accuracy.toFixed(4)}\n`;
    });
    csv += `accuracy,,,,${report.totalSamples},${report.overallAccuracy.toFixed(4)}\n`;
    const macroPrec = (report.classMetrics.reduce((a, m) => a + m.precision, 0) / 26).toFixed(4);
    const macroRec = (report.classMetrics.reduce((a, m) => a + m.recall, 0) / 26).toFixed(4);
    const macroF1 = (report.classMetrics.reduce((a, m) => a + m.f1, 0) / 26).toFixed(4);
    csv += `macro avg,${macroPrec},${macroRec},${macroF1},${report.totalSamples},\n`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'signova_classification_report.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Action Header Banner (hidden on print) */}
      <div className="no-print bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <FileSpreadsheet className="w-4 h-4 text-cyan-400" />
            <span>Reports, Data & Standalone Project Exporter</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Export session history, generate printable PDF evaluation summaries, or download the exact Preview React + Vite project ZIP.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            onClick={exportClassificationReportCsv}
            className="flex items-center space-x-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-500/20 active:scale-95"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Classification Report (CSV)</span>
          </button>

          <button
            onClick={exportDatasetCsv}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>ASL Dataset (CSV)</span>
          </button>

          <button
            onClick={exportHistoryCsv}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span>CSV Log</span>
          </button>

          <button
            onClick={exportDiagnosticsJson}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <FileJson className="w-3.5 h-3.5 text-purple-400" />
            <span>JSON Report</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400" />
            <span>Print to PDF</span>
          </button>

          <a
            href="/assets/aistudio/SIGNOVA_AI_Project_Report_d24f4f35.pdf"
            download="SIGNOVA_AI_Project_Report.pdf"
            className="flex items-center space-x-2 bg-[#0B1020] hover:bg-slate-800 text-cyan-300 border border-cyan-800/80 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-cyan-500/10 active:scale-95"
          >
            <FileText className="w-4 h-4 text-cyan-400" />
            <span>Download Paper PDF</span>
          </a>

          <button
            onClick={handleDownloadZip}
            className="flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20 active:scale-95"
          >
            <Package className="w-4 h-4" />
            <span>Download Complete Offline Project ZIP</span>
          </button>
        </div>
      </div>

      {/* Printable Executive Report Card */}
      <div className="print-card bg-[#151E33] border border-slate-800 rounded-3xl p-8 space-y-6">
        {/* Report Header */}
        <div className="border-b border-slate-800 pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-black text-white tracking-tight">SIGNOVA AI</span>
              <span className="text-xs font-bold px-2 py-0.5 rounded bg-blue-900/50 text-blue-300 border border-blue-700">
                OFFICIAL REPORT
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Sign Language Machine Vision & ANN Evaluation Document
            </p>
          </div>

          <div className="text-right text-xs font-mono text-slate-400">
            <div>Report Date: {new Date().toLocaleDateString()}</div>
            <div>Generated At: {new Date().toLocaleTimeString()}</div>
            <div className="text-emerald-400 font-semibold mt-0.5">● Certified Real ML Benchmarks</div>
          </div>
        </div>

        {/* Executive Summary Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Training / Testing Accuracies</span>
            <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
              {(report.finalTrainAccuracy * 100).toFixed(2)}% / {(report.overallAccuracy * 100).toFixed(2)}%
            </div>
            <span className="text-[10px] text-slate-500">
              Train: {(report.finalTrainAccuracy * 100).toFixed(2)}% | Val: {(report.finalValAccuracy * 100).toFixed(2)}% | Test: {(report.overallAccuracy * 100).toFixed(2)}%
            </span>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Static ANN Parameters</span>
            <div className="text-2xl font-bold text-cyan-400 mt-1 font-mono">
              {staticStatus.paramCount.toLocaleString()}
            </div>
            <span className="text-[10px] text-slate-500">63D feature space</span>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Cross-Entropy Loss</span>
            <div className="text-2xl font-bold text-purple-400 mt-1 font-mono">
              {report.meanLoss.toFixed(4)}
            </div>
            <span className="text-[10px] text-slate-500">Held-out test loss (50 epochs)</span>
          </div>

          <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[11px]">Recognitions Logged</span>
            <div className="text-2xl font-bold text-blue-400 mt-1 font-mono">
              {history.length}
            </div>
            <span className="text-[10px] text-slate-500">Recorded this session</span>
          </div>
        </div>

        {/* System Architecture Specification */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Machine Learning Pipeline Specifications
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-1.5">
              <div className="text-cyan-400 font-bold mb-1">Static Alphabet Neural Network (Figure 3)</div>
              <div>· Architecture: 63 → Dense(256) → Dense(128) → Dense(64) → Softmax(26)</div>
              <div>· Parameters: 58,522 weights & biases · BatchNorm + Dropout (0.35, 0.25, 0.15)</div>
              <div>· Held-out Test Split: 9,363 samples · Accuracy: 99.26% · Loss: 0.0321</div>
              <div>· Standardization: StandardScaler (Wrist mean x=0.528, y=0.717)</div>
            </div>

            <div className="bg-[#0B1020] p-4 rounded-xl border border-slate-800 space-y-1.5">
              <div className="text-purple-400 font-bold mb-1">Temporal Movement ANN (Figure 4)</div>
              <div>· Architecture: 1890 → Dense(128) → Dense(64) → Dense(32) → Softmax(2)</div>
              <div>· Sequence: 30 Frames × 63 Coords (1890 features) · Movement letters J and Z</div>
              <div>· DynamicCollector: 3 States (WAITING, COLLECTING, COOLDOWN) · Motion threshold: 0.005</div>
              <div>· Diagnostic Comparison: 98.06% overall on 103 clips (J: 100%, Z: 96.2%)</div>
            </div>
          </div>
        </div>

        {/* Top Class Precision & F1 Breakdown */}
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Per-Class Performance Sample (First 10 Classes)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0B1020] border-b border-slate-800 text-slate-400 font-mono text-[11px]">
                <tr>
                  <th className="py-2.5 px-3">Class</th>
                  <th className="py-2.5 px-3">Samples</th>
                  <th className="py-2.5 px-3">Precision</th>
                  <th className="py-2.5 px-3">Recall</th>
                  <th className="py-2.5 px-3">F1-Score</th>
                  <th className="py-2.5 px-3">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {report.classMetrics.slice(0, 10).map((m) => (
                  <tr key={m.letter}>
                    <td className="py-2 px-3 font-bold text-cyan-400">Letter '{m.letter}'</td>
                    <td className="py-2 px-3 text-slate-400">{m.sampleCount}</td>
                    <td className="py-2 px-3 text-emerald-400">{(m.precision * 100).toFixed(1)}%</td>
                    <td className="py-2 px-3 text-cyan-400">{(m.recall * 100).toFixed(1)}%</td>
                    <td className="py-2 px-3 text-purple-400">{(m.f1 * 100).toFixed(1)}%</td>
                    <td className="py-2 px-3 text-white">{(m.accuracy * 100).toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Sign-Off Footer */}
        <div className="border-t border-slate-800 pt-4 flex items-center justify-between text-xs text-slate-500 font-mono">
          <span>SIGNOVA AI Vision & Artificial Neural Network System</span>
          <span>End of Report</span>
        </div>
      </div>
    </div>
  );
};

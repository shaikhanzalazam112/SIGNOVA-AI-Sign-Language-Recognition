import React, { useEffect, useState } from 'react';
import { historyService } from '../services/historyService';
import { HistoryItem } from '../types';
import {
  History,
  Trash2,
  Download,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Layers,
} from 'lucide-react';

export const SignHistoryPage: React.FC = () => {
  const [history, setHistory] = useState<HistoryItem[]>(historyService.getHistory());
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterMode, setFilterMode] = useState<string>('all');
  const [minConfidence, setMinConfidence] = useState<number>(0);

  useEffect(() => {
    const unsub = historyService.subscribe(() => {
      setHistory(historyService.getHistory());
    });
    return () => unsub();
  }, []);

  const filtered = history.filter((item) => {
    const matchesSearch = item.label.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMode = filterMode === 'all' || item.mode === filterMode;
    const matchesConf = item.confidence >= minConfidence;
    return matchesSearch && matchesMode && matchesConf;
  });

  const handleExportCsv = () => {
    const header = ['ID', 'Timestamp', 'Label', 'Confidence', 'Mode', 'DurationMs', 'Notes'];
    const rows = [header.join(',')];
    filtered.forEach((item) => {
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
    a.download = `signova_recognition_history_${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(filtered, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `signova_recognition_history_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <History className="w-4 h-4 text-cyan-400" />
            <span>Sign Recognition Audit Log</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Timestamped history of all classified letters, dynamic gestures, formed words, and practice scores.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 disabled:opacity-40 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-cyan-400" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportJson}
            disabled={filtered.length === 0}
            className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 disabled:opacity-40 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-800 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span>Export JSON</span>
          </button>

          {history.length > 0 && (
            <button
              onClick={() => historyService.clearHistory()}
              className="flex items-center space-x-1.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/80 text-rose-300 px-3 py-2 rounded-xl text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Log</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sign, gesture, or note..."
            className="w-full bg-[#0B1020] border border-slate-700/80 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Filter Dropdowns */}
        <div className="flex items-center space-x-3 text-xs">
          <div className="flex items-center space-x-1.5">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value)}
              className="bg-[#0B1020] border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none"
            >
              <option value="all">All Modes</option>
              <option value="static">Static Alphabet</option>
              <option value="temporal">Temporal Gesture</option>
              <option value="word">Word Builder</option>
              <option value="practice">Practice Mode</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-slate-400">Min Conf:</span>
            <select
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="bg-[#0B1020] border border-slate-700 text-white rounded-lg px-2.5 py-1.5 focus:outline-none font-mono"
            >
              <option value={0}>0%</option>
              <option value={0.7}>70%</option>
              <option value={0.85}>85%</option>
              <option value={0.92}>92%</option>
            </select>
          </div>
        </div>
      </div>

      {/* History Table */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1020] border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Sign / Classification</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4">Duration Held</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Notes</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length > 0 ? (
                filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-[#1a253e] transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-white text-base">
                      <span className="px-2.5 py-1 rounded-lg bg-[#0B1020] border border-slate-700 text-cyan-400">
                        {item.label}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono font-bold text-emerald-400">
                          {(item.confidence * 100).toFixed(1)}%
                        </span>
                        <div className="w-12 bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div
                            className="bg-emerald-400 h-full rounded-full"
                            style={{ width: `${item.confidence * 100}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                          item.mode === 'static'
                            ? 'bg-blue-950/60 text-blue-300 border-blue-800'
                            : item.mode === 'temporal'
                            ? 'bg-purple-950/60 text-purple-300 border-purple-800'
                            : item.mode === 'word'
                            ? 'bg-cyan-950/60 text-cyan-300 border-cyan-800'
                            : 'bg-emerald-950/60 text-emerald-300 border-emerald-800'
                        }`}
                      >
                        {item.mode.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {item.durationHeldMs ? `${item.durationHeldMs} ms` : '--'}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">{item.timestamp}</td>
                    <td className="py-3 px-4 text-slate-400 truncate max-w-xs">{item.note || '--'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => historyService.deleteItem(item.id)}
                        className="text-slate-500 hover:text-rose-400 p-1"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-500 italic">
                    No sign recognition records match the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

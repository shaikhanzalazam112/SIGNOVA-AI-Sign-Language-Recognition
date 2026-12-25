import React, { useEffect, useState } from 'react';
import { wordBuilder, WordBuilderState } from '../services/wordBuilderService';
import { historyService } from '../services/historyService';
import { staticAnn } from '../services/staticAnnModel';
import { temporalAnn } from '../services/temporalAnnModel';
import { WebcamCanvas } from '../components/WebcamCanvas';
import { HandDetectionResult, SentenceItem } from '../types';
import {
  AlignLeft,
  Plus,
  Trash2,
  Copy,
  Check,
  BookmarkCheck,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Camera,
  Type,
  CheckCircle2,
  Delete,
} from 'lucide-react';

interface SentenceBuilderPageProps {
  onNavigateToWordBuilder?: () => void;
}

export const SentenceBuilderPage: React.FC<SentenceBuilderPageProps> = ({
  onNavigateToWordBuilder,
}) => {
  const [wbState, setWbState] = useState<WordBuilderState>(wordBuilder.getState());
  const [currentSentenceWords, setCurrentSentenceWords] = useState<string[]>([]);
  const [punctuation, setPunctuation] = useState<string>('.');
  const [copied, setCopied] = useState<boolean>(false);
  const [justSaved, setJustSaved] = useState<boolean>(false);
  const [manualWordInput, setManualWordInput] = useState<string>('');
  const [showQuickCam, setShowQuickCam] = useState<boolean>(false);
  const [savedSentences, setSavedSentences] = useState<SentenceItem[]>(historyService.getSentences());

  useEffect(() => {
    const unsubWb = wordBuilder.subscribe(setWbState);
    const unsubHist = historyService.subscribe(() => {
      setSavedSentences(historyService.getSentences());
    });
    return () => {
      unsubWb();
      unsubHist();
    };
  }, []);

  const addWordToSentence = (word: string) => {
    setCurrentSentenceWords((prev) => [...prev, word]);
  };

  const removeWordFromSentence = (index: number) => {
    setCurrentSentenceWords((prev) => prev.filter((_, i) => i !== index));
  };

  const moveWord = (index: number, direction: 'left' | 'right') => {
    if (direction === 'left' && index > 0) {
      setCurrentSentenceWords((prev) => {
        const copy = [...prev];
        const temp = copy[index - 1];
        copy[index - 1] = copy[index];
        copy[index] = temp;
        return copy;
      });
    } else if (direction === 'right' && index < currentSentenceWords.length - 1) {
      setCurrentSentenceWords((prev) => {
        const copy = [...prev];
        const temp = copy[index + 1];
        copy[index + 1] = copy[index];
        copy[index] = temp;
        return copy;
      });
    }
  };

  const fullSentenceText =
    currentSentenceWords.length > 0 ? currentSentenceWords.join(' ') + punctuation : '';

  const handleCopy = async () => {
    if (!fullSentenceText) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullSentenceText);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = fullSentenceText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        // ignore copy errors in restricted contexts
      }
    }
  };

  const handleSaveSentence = () => {
    if (!fullSentenceText) return;
    historyService.saveSentence(fullSentenceText, currentSentenceWords);
    historyService.addHistoryItem({
      label: fullSentenceText,
      confidence: 1.0,
      mode: 'word',
      durationHeldMs: 0,
      note: `Sentence assembled from recognized words: "${fullSentenceText}"`,
    });
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 2500);
  };

  const handleAddManualWord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualWordInput.trim()) return;
    const added = wordBuilder.addSavedWord(manualWordInput);
    if (added) {
      setManualWordInput('');
    }
  };

  const handleQuickCamDetection = (result: HandDetectionResult | null) => {
    if (!result) {
      wordBuilder.processPrediction('', 0);
      temporalAnn.pushFrame([]);
      return;
    }

    const opts = {
      sourceType: result.sourceType,
      aspectRatio: result.aspectRatio,
      mirrorX: result.mirrorX,
    };

    const tempPred = temporalAnn.pushFrame(result.landmarks, false, opts);
    if (tempPred && (tempPred.label === 'J' || tempPred.label === 'Z') && tempPred.confidence >= 0.65) {
      const forced = wordBuilder.forceAddLetter(tempPred.label);
      if (forced) {
        temporalAnn.resetCollector();
      }
      return;
    }

    const pred = staticAnn.predict(result.landmarks, opts);
    if (pred) {
      wordBuilder.processPrediction(pred.label, pred.confidence);
    }
  };

  const handleSaveQuickCamWord = () => {
    const saved = wordBuilder.saveCurrentWord();
    if (saved) {
      historyService.addHistoryItem({
        label: saved,
        confidence: 0.95,
        mode: 'word',
        durationHeldMs: 1500,
        note: 'Word completed and saved to vocabulary',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center space-x-2">
            <AlignLeft className="w-4 h-4 text-cyan-400" />
            <span>Sentence Builder Workspace</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Construct complete grammatically structured sentences using recognized words from Word Builder, live camera signing, or direct word entry.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400 bg-[#0B1020] px-3 py-1.5 rounded-xl border border-slate-800">
            Available Words in Bank:{' '}
            <span className="font-bold text-cyan-400">{wbState.savedWords.length}</span>
          </span>
          <button
            onClick={() => setShowQuickCam((v) => !v)}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              showQuickCam
                ? 'bg-emerald-600/20 border-emerald-500 text-emerald-300'
                : 'bg-blue-600 hover:bg-blue-500 border-blue-500 text-white'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>{showQuickCam ? 'Hide Sign Capture' : 'Sign Words Live'}</span>
          </button>
        </div>
      </div>

      {/* Optional Quick Webcam Sign-to-Word Drawer */}
      {showQuickCam && (
        <div className="bg-[#151E33] border border-blue-500/40 rounded-2xl p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6">
            <WebcamCanvas
              onDetection={handleQuickCamDetection}
              className="w-full aspect-[4/3] min-h-[280px]"
            />
          </div>
          <div className="lg:col-span-6 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">
                Quick Sign-to-Word Capture
              </h3>
              <div className="p-4 rounded-xl bg-[#0B1020] border border-slate-800 min-h-[84px] flex items-center justify-center text-center">
                {wbState.currentWord ? (
                  <span className="text-2xl font-mono font-extrabold tracking-widest text-white">
                    {wbState.currentWord}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500 italic">
                    Hold ASL letters in camera to spell a word, then click Save Word to Bank...
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] font-mono text-slate-400">
                  <span>
                    {wbState.stableCandidate
                      ? `Holding '${wbState.stableCandidate}'`
                      : 'Waiting for steady sign'}
                  </span>
                  <span>{Math.round(wbState.stabilityProgress * 100)}%</span>
                </div>
                <div className="w-full h-2.5 bg-[#0B1020] rounded-full border border-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all"
                    style={{ width: `${wbState.stabilityProgress * 100}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => wordBuilder.backspace()}
                disabled={!wbState.currentWord}
                className="flex items-center justify-center space-x-1 bg-[#0B1020] hover:bg-slate-800 disabled:opacity-40 text-slate-300 py-2 rounded-xl text-xs font-semibold border border-slate-700"
              >
                <Delete className="w-3.5 h-3.5 text-amber-400" />
                <span>Backspace</span>
              </button>
              <button
                onClick={() => wordBuilder.clearWord()}
                disabled={!wbState.currentWord}
                className="flex items-center justify-center space-x-1 bg-[#0B1020] hover:bg-slate-800 disabled:opacity-40 text-slate-300 py-2 rounded-xl text-xs font-semibold border border-slate-700"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>Clear</span>
              </button>
              <button
                onClick={handleSaveQuickCamWord}
                disabled={!wbState.currentWord.trim()}
                className="flex items-center justify-center space-x-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white py-2 rounded-xl text-xs font-bold"
              >
                <BookmarkCheck className="w-3.5 h-3.5" />
                <span>Save to Bank</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Available Recognized Words Bank */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Recognized Words Bank (Click a Word to Add)
            </h3>
          </div>
          <div className="flex items-center space-x-2">
            {onNavigateToWordBuilder && (
              <button
                onClick={onNavigateToWordBuilder}
                className="flex items-center space-x-1 text-xs text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
              >
                <Type className="w-3.5 h-3.5" />
                <span>Open Word Builder</span>
              </button>
            )}
            {wbState.savedWords.length > 0 && (
              <button
                onClick={() => wordBuilder.clearSavedWords()}
                className="text-xs text-rose-400 hover:underline ml-2"
              >
                Clear Bank
              </button>
            )}
          </div>
        </div>

        {/* Add Word Form */}
        <form onSubmit={handleAddManualWord} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={manualWordInput}
            onChange={(e) => setManualWordInput(e.target.value)}
            placeholder="Add word(s) to bank (e.g. HELLO WORLD)..."
            className="flex-1 bg-[#0B1020] border border-slate-700 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!manualWordInput.trim()}
            className="flex items-center justify-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 disabled:opacity-40 text-cyan-300 border border-slate-700 px-4 py-2 rounded-xl text-xs font-semibold transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add to Bank</span>
          </button>
        </form>

        <div className="flex flex-wrap gap-2.5">
          {wbState.savedWords.length > 0 ? (
            wbState.savedWords.map((word, idx) => (
              <div
                key={`${word}-${idx}`}
                className="flex items-center bg-[#0B1020] border border-slate-700/80 hover:border-blue-500/50 rounded-xl overflow-hidden shadow-sm"
              >
                <button
                  onClick={() => addWordToSentence(word)}
                  className="group flex items-center space-x-2 hover:bg-blue-600/20 text-white px-3.5 py-2 text-xs font-mono font-bold transition-all"
                  title="Add word to sentence"
                >
                  <span>{word}</span>
                  <Plus className="w-3.5 h-3.5 text-cyan-400 group-hover:scale-125 transition-transform" />
                </button>
                <button
                  onClick={() => wordBuilder.removeSavedWord(idx)}
                  className="px-2 py-2 text-slate-500 hover:text-rose-400 border-l border-slate-800 text-xs"
                  title="Remove from bank"
                >
                  ×
                </button>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500 italic py-2">
              No words in the bank yet. Capture signs via "Sign Words Live", capture in Word Builder, or add words above.
            </div>
          )}
        </div>
      </div>

      {/* Sentence Construction Line */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Sentence Construction Line
          </h3>
          <span className="text-xs text-slate-400 font-mono">
            {currentSentenceWords.length} Words
          </span>
        </div>

        {/* Word Chips in Sentence */}
        <div className="min-h-[90px] bg-[#0B1020] rounded-xl border border-slate-800 p-4 flex flex-wrap items-center gap-2">
          {currentSentenceWords.length > 0 ? (
            currentSentenceWords.map((word, idx) => (
              <div
                key={idx}
                className="flex items-center space-x-2 bg-[#151E33] border border-cyan-500/40 text-cyan-300 px-3 py-1.5 rounded-xl text-sm font-mono font-bold shadow-sm"
              >
                {idx > 0 && (
                  <button
                    onClick={() => moveWord(idx, 'left')}
                    className="text-slate-500 hover:text-white text-xs"
                    title="Move word left"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                )}

                <span>{word}</span>

                {idx < currentSentenceWords.length - 1 && (
                  <button
                    onClick={() => moveWord(idx, 'right')}
                    className="text-slate-500 hover:text-white text-xs"
                    title="Move word right"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                )}

                <button
                  onClick={() => removeWordFromSentence(idx)}
                  className="text-slate-500 hover:text-rose-400 text-xs ml-1"
                  title="Remove word"
                >
                  ×
                </button>
              </div>
            ))
          ) : (
            <div className="text-slate-500 text-xs italic">
              Click words from the bank above to construct your sentence.
            </div>
          )}
        </div>

        {/* Full Assembled Text Display */}
        {fullSentenceText && (
          <div className="bg-blue-950/20 border border-blue-900/50 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider block">
                Completed Assembled Output
              </span>
              <p className="text-lg font-bold text-white mt-0.5">{fullSentenceText}</p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={handleCopy}
                className="flex items-center space-x-1.5 bg-[#0B1020] hover:bg-slate-800 text-slate-300 px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-700 transition-colors"
                title="Copy to clipboard"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>

              <button
                onClick={handleSaveSentence}
                className="flex items-center space-x-1.5 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-500/20"
                title="Save sentence"
              >
                {justSaved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <BookmarkCheck className="w-3.5 h-3.5" />}
                <span>{justSaved ? 'Saved to Log!' : 'Save Sentence'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Punctuation & Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800">
          <div className="flex items-center space-x-2">
            <span className="text-xs text-slate-400">Punctuation:</span>
            {['.', '!', '?', ','].map((punct) => (
              <button
                key={punct}
                onClick={() => setPunctuation(punct)}
                className={`w-7 h-7 rounded-lg text-xs font-bold transition-colors ${
                  punctuation === punct
                    ? 'bg-blue-600 text-white'
                    : 'bg-[#0B1020] text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {punct}
              </button>
            ))}
          </div>

          <button
            onClick={() => setCurrentSentenceWords([])}
            disabled={currentSentenceWords.length === 0}
            className="flex items-center space-x-1 text-xs text-rose-400 hover:text-rose-300 disabled:opacity-40"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Sentence</span>
          </button>
        </div>
      </div>

      {/* Saved Sentences Archive */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h3 className="text-xs font-bold text-white uppercase tracking-wider">
            Saved Sentences Log ({savedSentences.length})
          </h3>
          {savedSentences.length > 0 && (
            <button
              onClick={() => historyService.clearSentences()}
              className="text-xs text-rose-400 hover:underline"
            >
              Clear Log
            </button>
          )}
        </div>

        <div className="space-y-2">
          {savedSentences.length > 0 ? (
            savedSentences.map((s) => (
              <div
                key={s.id}
                className="bg-[#0B1020] border border-slate-800 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-white text-sm">{s.text}</p>
                  <span className="text-[10px] text-slate-500 font-mono mt-0.5 block">
                    {s.timestamp} · {s.words.length} words
                  </span>
                </div>
                <button
                  onClick={() => historyService.deleteSentence(s.id)}
                  className="text-slate-500 hover:text-rose-400 p-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500 italic py-2">
              No saved sentences yet. Build a sentence and click "Save Sentence".
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

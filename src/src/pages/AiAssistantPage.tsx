import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Send,
  Trash2,
  Copy,
  Check,
  Sparkles,
  BookOpen,
  History,
  HelpCircle,
  GraduationCap,
  Cpu,
  ShieldCheck,
  User,
} from 'lucide-react';
import {
  aiAssistantService,
  AssistantMessage,
  AssistantQuizQuestion,
  LearningLevel,
} from '../services/aiAssistantService';
import { historyService } from '../services/historyService';
import { ASL_CLASSES } from '../services/staticAnnModel';
import { HistoryItem } from '../types';

const SUGGESTED_PROMPTS = [
  'Explain Static vs Temporal ANN architecture',
  'Why do M and N get confused in testing?',
  'Show Kaggle ASL dataset & extraction stats',
  'Explain letter Z dynamic movement sign',
  'Give me an interactive ASL quiz',
  'Who built SIGNOVA AI and what stack does it use?',
];

function renderFormattedText(content: string) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-200">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} className="h-1" />;

        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-sm font-bold text-cyan-300 pt-1">
              {trimmed.slice(4)}
            </h3>
          );
        }
        if (trimmed.startsWith('#### ')) {
          return (
            <h4 key={idx} className="text-xs font-bold uppercase tracking-wider text-blue-300 pt-1.5">
              {trimmed.slice(5)}
            </h4>
          );
        }

        const formatInline = (text: string) => {
          const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
          return parts.map((part, pIdx) => {
            if (part.startsWith('**') && part.endsWith('**')) {
              return (
                <strong key={pIdx} className="font-semibold text-white">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith('`') && part.endsWith('`')) {
              return (
                <code
                  key={pIdx}
                  className="px-1.5 py-0.5 rounded bg-[#0B1020] border border-slate-700 text-cyan-300 font-mono text-[11px]"
                >
                  {part.slice(1, -1)}
                </code>
              );
            }
            if (part.startsWith('*') && part.endsWith('*')) {
              return (
                <em key={pIdx} className="italic text-slate-300">
                  {part.slice(1, -1)}
                </em>
              );
            }
            return <React.Fragment key={pIdx}>{part}</React.Fragment>;
          });
        };

        if (trimmed.startsWith('- ')) {
          return (
            <div key={idx} className="flex items-start space-x-2 pl-1">
              <span className="text-cyan-400 mt-0.5">•</span>
              <span className="flex-1">{formatInline(trimmed.slice(2))}</span>
            </div>
          );
        }

        return <p key={idx}>{formatInline(trimmed)}</p>;
      })}
    </div>
  );
}

const QuizBlock: React.FC<{
  quiz: AssistantQuizQuestion;
}> = ({ quiz }) => {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const answered = selectedIdx !== null;
  const isCorrect = selectedIdx === quiz.correctIndex;

  return (
    <div className="mt-3 p-3.5 rounded-xl bg-[#0B1020] border border-slate-700 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-purple-950/60 border border-purple-700 text-purple-300">
          Quiz · {quiz.topic}
        </span>
        {answered && (
          <span
            className={`text-[11px] font-bold ${
              isCorrect ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            {isCorrect ? 'Correct!' : 'Review Explanation'}
          </span>
        )}
      </div>

      <p className="text-xs font-semibold text-white">{quiz.question}</p>

      <div className="space-y-1.5">
        {quiz.options.map((opt, idx) => {
          const isThisCorrect = idx === quiz.correctIndex;
          const isThisSelected = idx === selectedIdx;
          let style =
            'bg-[#151E33] border-slate-700 text-slate-300 hover:border-blue-500 hover:text-white';
          if (answered) {
            if (isThisCorrect) {
              style = 'bg-emerald-950/60 border-emerald-500 text-emerald-200';
            } else if (isThisSelected) {
              style = 'bg-rose-950/60 border-rose-500 text-rose-200';
            } else {
              style = 'bg-[#10172A] border-slate-800 text-slate-500';
            }
          }

          return (
            <button
              key={idx}
              disabled={answered}
              onClick={() => setSelectedIdx(idx)}
              className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-all ${style}`}
            >
              <span className="font-mono font-bold mr-2">
                {String.fromCharCode(65 + idx)}.
              </span>
              {opt}
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="p-2.5 rounded-lg bg-[#151E33] border border-slate-800 text-[11px] text-slate-300 leading-relaxed">
          <strong className="text-cyan-400">Verified Explanation: </strong>
          {quiz.explanation}
        </div>
      )}
    </div>
  );
};

export const AiAssistantPage: React.FC = () => {
  const [messages, setMessages] = useState<AssistantMessage[]>(() =>
    aiAssistantService.loadSavedMessages()
  );
  const [input, setInput] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<HistoryItem[]>(() =>
    historyService.getHistory()
  );
  const [selectedHistoryId, setSelectedHistoryId] = useState<string>('');
  const [selectedLevel, setSelectedLevel] = useState<LearningLevel>('Beginner');
  const [selectedLetter, setSelectedLetter] = useState<string>('A');

  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const unsub = historyService.subscribe(() => {
      const next = historyService.getHistory();
      setHistoryItems(next);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (historyItems.length > 0 && !selectedHistoryId) {
      setSelectedHistoryId(historyItems[0].id);
    }
  }, [historyItems, selectedHistoryId]);

  useEffect(() => {
    aiAssistantService.saveMessages(messages);
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const appendExchange = (userText: string, responseBuilder: () => AssistantMessage) => {
    const userMsg: AssistantMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: userText,
      timestamp: new Date().toLocaleTimeString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsTyping(true);

    window.setTimeout(() => {
      const reply = responseBuilder();
      setMessages((prev) => [...prev, reply]);
      setIsTyping(false);
    }, 220);
  };

  const handleSend = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isTyping) return;
    setInput('');
    appendExchange(trimmed, () => aiAssistantService.answerQuestion(trimmed));
  };

  const handleExplainSavedResult = () => {
    const target = historyItems.find((h) => h.id === selectedHistoryId);
    if (!target || isTyping) return;
    appendExchange(
      `Explain my saved recognition result: '${target.label}' (${(target.confidence * 100).toFixed(1)}% in ${target.mode} mode)`,
      () => aiAssistantService.explainSavedHistoryItem(target)
    );
  };

  const handlePracticeRecommendation = () => {
    if (isTyping) return;
    appendExchange(
      `Recommend ASL practice exercises for ${selectedLevel} level`,
      () => aiAssistantService.getPracticeRecommendation(selectedLevel)
    );
  };

  const handleStartQuiz = (topic?: AssistantQuizQuestion['topic']) => {
    if (isTyping) return;
    const label = topic ? `Generate a ${topic} quiz question` : 'Generate an ASL & ANN quiz question';
    appendExchange(label, () => {
      const quiz = aiAssistantService.createQuizQuestion(topic);
      return {
        id: `ast-${Date.now()}`,
        role: 'assistant',
        content: `Here is a verified **${quiz.topic}** learning check:`,
        quiz,
        timestamp: new Date().toLocaleTimeString(),
        sourceNote: 'Verified SIGNOVA Knowledge Check',
      };
    });
  };

  const handleExplainLetter = (letter: string) => {
    if (isTyping) return;
    setSelectedLetter(letter);
    appendExchange(`Explain ASL letter ${letter}`, () =>
      aiAssistantService.answerQuestion(`Explain letter ${letter}`)
    );
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    aiAssistantService.clearSavedMessages();
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Educational Assistant Header */}
      <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-cyan-500/20 shrink-0">
            <Bot className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-white">SIGNOVA AI Educational Assistant</h2>
              <span className="px-2 py-0.5 rounded-md bg-emerald-950/60 border border-emerald-700 text-[10px] font-mono text-emerald-300 flex items-center space-x-1">
                <ShieldCheck className="w-3 h-3" />
                <span>Verified Local Knowledge Engine</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Grounded in SIGNOVA's actual trained models (Static 63→26 & Temporal 1890→2), Kaggle evaluation metrics, and saved recognition history.
            </p>
          </div>
        </div>

        <button
          onClick={handleClearChat}
          disabled={messages.length === 0}
          className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-[#0B1020] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-semibold text-slate-300 transition shrink-0"
        >
          <Trash2 className="w-3.5 h-3.5 text-rose-400" />
          <span>Clear Chat</span>
        </button>
      </div>

      {/* Main Split Layout: Study Tools + Chat Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Study Tools Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* 1. Saved Recognition Result Explainer */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-white">
              <History className="w-4 h-4 text-cyan-400" />
              <span>Explain Saved Recognition Result</span>
            </div>

            {historyItems.length > 0 ? (
              <div className="space-y-2.5">
                <select
                  value={selectedHistoryId}
                  onChange={(e) => setSelectedHistoryId(e.target.value)}
                  className="w-full bg-[#0B1020] border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {historyItems.slice(0, 30).map((item) => (
                    <option key={item.id} value={item.id}>
                      '{item.label}' · {(item.confidence * 100).toFixed(1)}% · {item.mode} ({item.timestamp})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleExplainSavedResult}
                  disabled={isTyping}
                  className="w-full flex items-center justify-center space-x-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white py-2 rounded-xl text-xs font-semibold transition"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Explain Selected Result</span>
                </button>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-[#0B1020] border border-slate-800 text-[11px] text-slate-400 leading-relaxed">
                No saved recognition results found yet. Perform a recognition in <strong className="text-slate-200">Live Recognition</strong>, <strong className="text-slate-200">Word Builder</strong>, or <strong className="text-slate-200">Practice Mode</strong> to analyze real saved results here.
              </div>
            )}
          </div>

          {/* 2. ASL A-Z Reference Lookup */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 text-xs font-bold text-white">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>ASL Alphabet Sign Explainer</span>
              </div>
              <span className="text-[10px] font-mono text-slate-400">A–Z</span>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {ASL_CLASSES.map((letter) => (
                <button
                  key={letter}
                  onClick={() => handleExplainLetter(letter)}
                  disabled={isTyping}
                  className={`py-1.5 rounded-lg font-mono text-xs font-bold transition ${
                    selectedLetter === letter
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#0B1020] text-slate-300 hover:bg-slate-800 border border-slate-800'
                  }`}
                >
                  {letter}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Practice Level Assistant */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center space-x-2 text-xs font-bold text-white">
              <GraduationCap className="w-4 h-4 text-purple-400" />
              <span>Practice Exercise Recommender</span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(['Beginner', 'Intermediate', 'Advanced'] as LearningLevel[]).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setSelectedLevel(lvl)}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition ${
                    selectedLevel === lvl
                      ? 'bg-purple-600/30 border-purple-500 text-purple-200'
                      : 'bg-[#0B1020] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <button
              onClick={handlePracticeRecommendation}
              disabled={isTyping}
              className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-xs font-semibold transition"
            >
              Get {selectedLevel} Plan
            </button>
          </div>

          {/* 4. Interactive Quiz & Architecture Shortcuts */}
          <div className="bg-[#151E33] border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center space-x-2 text-xs font-bold text-white">
              <HelpCircle className="w-4 h-4 text-amber-400" />
              <span>Interactive Learning Quiz</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => handleStartQuiz('ASL Sign')}
                disabled={isTyping}
                className="py-2 px-2.5 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 font-medium transition"
              >
                ASL Sign Quiz
              </button>
              <button
                onClick={() => handleStartQuiz('ANN Architecture')}
                disabled={isTyping}
                className="py-2 px-2.5 rounded-xl bg-[#0B1020] hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 font-medium transition"
              >
                ANN Tutor Quiz
              </button>
            </div>
            <div className="p-2.5 rounded-xl bg-[#0B1020] border border-slate-800 text-[11px] text-slate-400 leading-relaxed flex items-start space-x-2">
              <Cpu className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-0.5" />
              <span>
                Runs deterministically offline on verified project models and metrics (no external LLM API connection claimed). Optional external AI requires a dedicated server proxy route.
              </span>
            </div>
          </div>
        </div>

        {/* Right Chat Interface */}
        <div className="lg:col-span-8 bg-[#151E33] border border-slate-800 rounded-2xl flex flex-col h-[700px] overflow-hidden">
          {/* Chat Messages Viewport */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-xl mx-auto space-y-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600/30 to-cyan-500/20 border border-blue-500/30 flex items-center justify-center">
                  <Bot className="w-8 h-8 text-cyan-400" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-base font-bold text-white">Ask SIGNOVA AI Assistant</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Inspect ASL alphabet finger positions, understand why signs confuse in the 26×26 test matrix, study Static & Temporal ANN layers, or explain your saved detections.
                  </p>
                </div>

                <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {SUGGESTED_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      onClick={() =>
                        appendExchange(prompt, () => aiAssistantService.answerQuestion(prompt))
                      }
                      className="text-left p-3 rounded-xl bg-[#0B1020] hover:bg-slate-800/80 border border-slate-800 hover:border-blue-500/40 text-xs text-slate-300 hover:text-white transition"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-3 ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      msg.role === 'user'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gradient-to-tr from-blue-600 via-cyan-500 to-emerald-400 text-white'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="w-4 h-4" />
                    ) : (
                      <Bot className="w-4 h-4" />
                    )}
                  </div>

                  <div
                    className={`max-w-[85%] rounded-2xl p-4 border ${
                      msg.role === 'user'
                        ? 'bg-blue-600/20 border-blue-500/40 text-slate-100'
                        : 'bg-[#0F172A] border-slate-800 text-slate-200'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="text-xs sm:text-[13px]">{msg.content}</p>
                    ) : (
                      <>
                        {renderFormattedText(msg.content)}
                        {msg.quiz && <QuizBlock quiz={msg.quiz} />}
                      </>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-slate-800/80 flex items-center justify-between gap-4 text-[10px] text-slate-500 font-mono">
                      <span>
                        {msg.timestamp}
                        {msg.sourceNote ? ` · ${msg.sourceNote}` : ''}
                      </span>
                      {msg.role === 'assistant' && (
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="flex items-center space-x-1 text-slate-400 hover:text-cyan-400 transition"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}

            {isTyping && (
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 via-cyan-500 to-emerald-400 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="px-4 py-2.5 rounded-2xl bg-[#0F172A] border border-slate-800 text-xs text-slate-400 font-mono">
                  Querying verified SIGNOVA knowledge base...
                </div>
              </div>
            )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={handleSend}
            className="p-4 border-t border-slate-800 bg-[#0F172A] flex items-center gap-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about any ASL letter (A–Z), Static vs Temporal ANN, metrics, or quiz..."
              className="flex-1 bg-[#0B1020] border border-slate-700 focus:border-blue-500 rounded-xl px-4 py-2.5 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || isTyping}
              className="flex items-center space-x-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition shrink-0"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

import { HistoryItem, SentenceItem } from '../types';

const HISTORY_STORAGE_KEY = 'signova_recognition_history';
const SENTENCE_STORAGE_KEY = 'signova_sentences_history';

class HistoryService {
  private history: HistoryItem[] = [];
  private sentences: SentenceItem[] = [];
  private listeners: Array<() => void> = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      const histRaw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (histRaw) {
        this.history = JSON.parse(histRaw);
      }
      const sentRaw = localStorage.getItem(SENTENCE_STORAGE_KEY);
      if (sentRaw) {
        this.sentences = JSON.parse(sentRaw);
      }
    } catch {
      // localStorage may fail in restricted sandboxes
    }
  }

  private save() {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(this.history));
      localStorage.setItem(SENTENCE_STORAGE_KEY, JSON.stringify(this.sentences));
    } catch {
      // ignore quota errors
    }
    this.notify();
  }

  public subscribe(fn: () => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }

  private notify() {
    this.listeners.forEach((fn) => fn());
  }

  public getHistory(): HistoryItem[] {
    return [...this.history];
  }

  public addHistoryItem(item: Omit<HistoryItem, 'id' | 'timestamp'>) {
    const newItem: HistoryItem = {
      id: 'hist-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      timestamp: new Date().toLocaleString(),
      ...item,
    };
    this.history.unshift(newItem);
    // Limit to max 500 items
    if (this.history.length > 500) {
      this.history = this.history.slice(0, 500);
    }
    this.save();
  }

  public deleteItem(id: string) {
    this.history = this.history.filter((item) => item.id !== id);
    this.save();
  }

  public clearHistory() {
    this.history = [];
    this.save();
  }

  // Sentences
  public getSentences(): SentenceItem[] {
    return [...this.sentences];
  }

  public saveSentence(text: string, words: string[]) {
    const newSent: SentenceItem = {
      id: 'sent-' + Date.now(),
      text,
      timestamp: new Date().toLocaleString(),
      words,
    };
    this.sentences.unshift(newSent);
    this.save();
  }

  public deleteSentence(id: string) {
    this.sentences = this.sentences.filter((s) => s.id !== id);
    this.save();
  }

  public clearSentences() {
    this.sentences = [];
    this.save();
  }
}

export const historyService = new HistoryService();

import { settingsService } from './settingsService';
import { historyService } from './historyService';

const WORD_BUILDER_STORAGE_KEY = 'signova_word_builder_v1';

export interface WordBuilderState {
  currentWord: string;
  stableCandidate: string | null;
  stabilityProgress: number; // 0.0 to 1.0
  lastCapturedLetter: string | null;
  savedWords: string[];
}

export class WordBuilderService {
  private currentWord: string = '';
  private stableCandidate: string | null = null;
  private stableFramesCount: number = 0;
  private requiredStabilityFrames: number = 10;
  private confidenceThreshold: number = 0.75;
  private lastCapturedLetter: string | null = null;
  private lastCapturedTimestamp: number = 0;
  private cooldownMs: number = 1000;
  private savedWords: string[] = [];

  private listeners: Array<(state: WordBuilderState) => void> = [];

  constructor() {
    const settings = settingsService.getSettings();
    this.requiredStabilityFrames = Math.max(3, settings.stabilityFrames);
    this.confidenceThreshold = Math.max(0.4, Math.min(0.98, settings.confidenceThreshold));
    this.cooldownMs = Math.max(200, settings.duplicateCooldownMs);

    this.load();
  }

  private load() {
    try {
      const raw = localStorage.getItem(WORD_BUILDER_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (typeof parsed.currentWord === 'string') {
          this.currentWord = parsed.currentWord;
        }
        if (Array.isArray(parsed.savedWords)) {
          this.savedWords = parsed.savedWords.filter(
            (w: unknown): w is string => typeof w === 'string' && w.trim().length > 0
          );
        }
      }
    } catch {
      // ignore localStorage failure
    }

    // Hydrate saved vocabulary words from existing History if bank is still empty
    if (this.savedWords.length === 0) {
      const vocabEntries = historyService
        .getHistory()
        .filter(
          (item) =>
            item.mode === 'word' &&
            item.note === 'Word completed and saved to vocabulary' &&
            item.label.trim().length > 0
        )
        .map((item) => item.label.trim());
      if (vocabEntries.length > 0) {
        this.savedWords = Array.from(new Set(vocabEntries));
      }
    }
  }

  private persist() {
    try {
      localStorage.setItem(
        WORD_BUILDER_STORAGE_KEY,
        JSON.stringify({
          currentWord: this.currentWord,
          savedWords: this.savedWords,
        })
      );
    } catch {
      // ignore quota failure
    }
  }

  public subscribe(listener: (state: WordBuilderState) => void): () => void {
    this.listeners.push(listener);
    listener(this.getState());
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private notify() {
    this.persist();
    const state = this.getState();
    this.listeners.forEach((fn) => fn(state));
  }

  public getState(): WordBuilderState {
    const progress = Math.min(1.0, this.stableFramesCount / this.requiredStabilityFrames);
    return {
      currentWord: this.currentWord,
      stableCandidate: this.stableCandidate,
      stabilityProgress: progress,
      lastCapturedLetter: this.lastCapturedLetter,
      savedWords: [...this.savedWords],
    };
  }

  public configure(config: {
    requiredStabilityFrames?: number;
    confidenceThreshold?: number;
    cooldownMs?: number;
  }) {
    if (config.requiredStabilityFrames !== undefined) {
      this.requiredStabilityFrames = Math.max(3, config.requiredStabilityFrames);
    }
    if (config.confidenceThreshold !== undefined) {
      this.confidenceThreshold = Math.max(0.4, Math.min(0.98, config.confidenceThreshold));
    }
    if (config.cooldownMs !== undefined) {
      this.cooldownMs = Math.max(200, config.cooldownMs);
    }
  }

  /**
   * Processes a real-time prediction from the webcam.
   * Automatically captures stable signs without requiring manual typing.
   */
  public processPrediction(letter: string, confidence: number): {
    captured: boolean;
    capturedLetter?: string;
    progress: number;
  } {
    const now = Date.now();

    if (confidence >= this.confidenceThreshold && letter && letter.length === 1) {
      if (letter === this.stableCandidate) {
        this.stableFramesCount++;

        if (this.stableFramesCount >= this.requiredStabilityFrames) {
          const isSameAsLast = letter === this.lastCapturedLetter;
          const timeSinceLast = now - this.lastCapturedTimestamp;

          if (!isSameAsLast || timeSinceLast > this.cooldownMs) {
            this.currentWord += letter;
            this.lastCapturedLetter = letter;
            this.lastCapturedTimestamp = now;
            this.stableFramesCount = 0;
            this.stableCandidate = null;
            this.notify();

            return {
              captured: true,
              capturedLetter: letter,
              progress: 1.0,
            };
          }
        }
      } else {
        this.stableCandidate = letter;
        this.stableFramesCount = 1;
      }
    } else {
      if (this.stableFramesCount > 0) {
        this.stableFramesCount--;
        if (this.stableFramesCount === 0) {
          this.stableCandidate = null;
        }
      }
    }

    this.notify();
    const progress = Math.min(1.0, this.stableFramesCount / this.requiredStabilityFrames);
    return { captured: false, progress };
  }

  /**
   * Adds a verified movement-based letter (e.g., J or Z from Temporal ANN) immediately,
   * while still respecting the duplicate letter cooldown.
   */
  public forceAddLetter(letter: string): boolean {
    if (!letter || letter.length !== 1) return false;
    const now = Date.now();
    const isSameAsLast = letter === this.lastCapturedLetter;
    const timeSinceLast = now - this.lastCapturedTimestamp;

    if (!isSameAsLast || timeSinceLast > this.cooldownMs) {
      this.currentWord += letter;
      this.lastCapturedLetter = letter;
      this.lastCapturedTimestamp = now;
      this.stableFramesCount = 0;
      this.stableCandidate = null;
      this.notify();
      return true;
    }

    return false;
  }

  public backspace() {
    if (this.currentWord.length > 0) {
      this.currentWord = this.currentWord.slice(0, -1);
      this.notify();
    }
  }

  public clearWord() {
    this.currentWord = '';
    this.stableCandidate = null;
    this.stableFramesCount = 0;
    this.notify();
  }

  public addSpace() {
    if (this.currentWord.length > 0 && !this.currentWord.endsWith(' ')) {
      this.currentWord += ' ';
      this.notify();
    }
  }

  public saveCurrentWord(): string | null {
    const trimmed = this.currentWord.trim();
    if (trimmed.length > 0) {
      const tokens = trimmed.split(/\s+/).filter(Boolean);
      tokens.forEach((tok) => this.savedWords.push(tok));
      this.currentWord = '';
      this.stableCandidate = null;
      this.stableFramesCount = 0;
      this.notify();
      return trimmed;
    }
    return null;
  }

  public addSavedWord(word: string): boolean {
    const cleaned = word.trim().toUpperCase();
    if (!cleaned) return false;
    const tokens = cleaned.split(/\s+/).filter(Boolean);
    tokens.forEach((tok) => this.savedWords.push(tok));
    this.notify();
    return true;
  }

  public removeSavedWord(index: number) {
    if (index >= 0 && index < this.savedWords.length) {
      this.savedWords.splice(index, 1);
      this.notify();
    }
  }

  public clearSavedWords() {
    this.savedWords = [];
    this.notify();
  }
}

export const wordBuilder = new WordBuilderService();

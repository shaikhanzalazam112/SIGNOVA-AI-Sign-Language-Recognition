const FLASHCARD_STORAGE_KEY = 'signova_flashcard_progress_v1';

export interface FlashcardProgressState {
  studiedLetters: string[];
  favorites: string[];
  difficult: string[];
  missed: string[];
  correctAttempts: number;
  missedAttempts: number;
  lastStudiedLetter: string | null;
  updatedAt: string;
}

const DEFAULT_PROGRESS: FlashcardProgressState = {
  studiedLetters: [],
  favorites: [],
  difficult: ['M', 'N', 'J', 'Z'],
  missed: [],
  correctAttempts: 0,
  missedAttempts: 0,
  lastStudiedLetter: null,
  updatedAt: '',
};

class FlashcardProgressService {
  private state: FlashcardProgressState = { ...DEFAULT_PROGRESS };
  private listeners: Array<() => void> = [];

  constructor() {
    this.load();
  }

  private load() {
    try {
      const raw = localStorage.getItem(FLASHCARD_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        this.state = {
          ...DEFAULT_PROGRESS,
          ...parsed,
          studiedLetters: Array.isArray(parsed.studiedLetters) ? parsed.studiedLetters : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
          difficult: Array.isArray(parsed.difficult) ? parsed.difficult : DEFAULT_PROGRESS.difficult,
          missed: Array.isArray(parsed.missed) ? parsed.missed : [],
        };
      }
    } catch {
      this.state = { ...DEFAULT_PROGRESS };
    }
  }

  private save() {
    this.state.updatedAt = new Date().toLocaleString();
    try {
      localStorage.setItem(FLASHCARD_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn());
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): FlashcardProgressState {
    return {
      ...this.state,
      studiedLetters: [...this.state.studiedLetters],
      favorites: [...this.state.favorites],
      difficult: [...this.state.difficult],
      missed: [...this.state.missed],
    };
  }

  public markStudied(letter: string) {
    const upper = letter.toUpperCase();
    if (!this.state.studiedLetters.includes(upper)) {
      this.state.studiedLetters.push(upper);
    }
    this.state.lastStudiedLetter = upper;
    this.save();
  }

  public toggleFavorite(letter: string) {
    const upper = letter.toUpperCase();
    if (this.state.favorites.includes(upper)) {
      this.state.favorites = this.state.favorites.filter((l) => l !== upper);
    } else {
      this.state.favorites.push(upper);
    }
    this.save();
  }

  public toggleDifficult(letter: string) {
    const upper = letter.toUpperCase();
    if (this.state.difficult.includes(upper)) {
      this.state.difficult = this.state.difficult.filter((l) => l !== upper);
    } else {
      this.state.difficult.push(upper);
    }
    this.save();
  }

  public recordAttempt(letter: string, correct: boolean) {
    const upper = letter.toUpperCase();
    if (!this.state.studiedLetters.includes(upper)) {
      this.state.studiedLetters.push(upper);
    }
    this.state.lastStudiedLetter = upper;
    if (correct) {
      this.state.correctAttempts += 1;
      this.state.missed = this.state.missed.filter((l) => l !== upper);
    } else {
      this.state.missedAttempts += 1;
      if (!this.state.missed.includes(upper)) {
        this.state.missed.push(upper);
      }
    }
    this.save();
  }

  public resetProgress() {
    this.state = { ...DEFAULT_PROGRESS };
    this.save();
  }
}

export const flashcardProgressService = new FlashcardProgressService();

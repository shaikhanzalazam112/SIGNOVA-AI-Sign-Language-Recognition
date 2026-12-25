import { SystemSettings } from '../types';

const SETTINGS_STORAGE_KEY = 'signova_system_settings';

const DEFAULT_SETTINGS: SystemSettings = {
  cameraDeviceId: '',
  cameraResolution: '640x480',
  confidenceThreshold: 0.75,
  stabilityFrames: 10,
  duplicateCooldownMs: 1000,
  mirrorCamera: true,
  showLandmarkOverlay: true,
  visualizerTheme: 'neon-blue',
  maxHistoryItems: 200,
};

class SettingsService {
  private settings: SystemSettings;
  private listeners: Array<(s: SystemSettings) => void> = [];

  constructor() {
    this.settings = { ...DEFAULT_SETTINGS };
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        this.settings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
  }

  public getSettings(): SystemSettings {
    return { ...this.settings };
  }

  public updateSettings(partial: Partial<SystemSettings>) {
    this.settings = { ...this.settings, ...partial };
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn(this.getSettings()));
  }

  public resetDefaults() {
    this.settings = { ...DEFAULT_SETTINGS };
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // ignore
    }
    this.listeners.forEach((fn) => fn(this.getSettings()));
  }

  public subscribe(fn: (s: SystemSettings) => void): () => void {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== fn);
    };
  }
}

export const settingsService = new SettingsService();

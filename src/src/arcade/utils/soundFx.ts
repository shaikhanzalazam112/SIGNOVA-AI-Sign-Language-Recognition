/**
 * Procedural Web Audio API sound effects for SIGNOVA Alphabet Runner.
 * Strictly oscillator tones only (zero speech synthesis / TTS).
 */
class ArcadeSoundFx {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(mute: boolean) {
    this.muted = mute;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType = 'triangle',
    gainPeak: number = 0.14
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // ignore blocked audio context
    }
  }

  public jump() {
    this.playTone(280, 620, 0.14, 'sine', 0.13);
  }

  public slide() {
    this.playTone(340, 140, 0.12, 'triangle', 0.11);
  }

  public laneSwitch() {
    this.playTone(420, 520, 0.06, 'sine', 0.07);
  }

  public coin() {
    this.playTone(880, 1320, 0.11, 'sine', 0.11);
  }

  public letter() {
    this.playTone(523, 784, 0.12, 'triangle', 0.14);
    window.setTimeout(() => this.playTone(784, 1046, 0.13, 'triangle', 0.12), 70);
  }

  public powerUp() {
    this.playTone(440, 880, 0.18, 'square', 0.08);
    window.setTimeout(() => this.playTone(660, 1320, 0.2, 'triangle', 0.1), 90);
  }

  public hit() {
    this.playTone(180, 65, 0.22, 'sawtooth', 0.16);
  }

  public shieldSave() {
    this.playTone(620, 310, 0.18, 'triangle', 0.14);
  }

  public levelComplete() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, n * 1.03, 0.18, 'triangle', 0.13), idx * 95);
    });
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}

export const arcadeSoundFx = new ArcadeSoundFx();

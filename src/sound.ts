// Subtle Web Audio API winter chime & ambient music-box synthesizer (zero external audio files needed)

class AtelierSound {
  private ctx: AudioContext | null = null;
  private enabled = false;
  private timer: number | null = null;
  private step = 0;

  // Warm pentatonic winter celesta notes (Hz)
  private readonly notes = [523.25, 659.25, 783.99, 987.77, 880.0, 659.25, 587.33, 783.99];

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggle(): boolean {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      this.playChime(783.99, 0.08);
      this.startAmbient();
    } else {
      this.stopAmbient();
    }
    return this.enabled;
  }

  public playChime(freq = 880, gainPeak = 0.06): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.85);
    overtone.stop(now + 1.85);
  }

  public playPhotoHang(): void {
    if (!this.enabled) return;
    this.playChime(659.25, 0.06);
    window.setTimeout(() => this.playChime(987.77, 0.05), 110);
  }

  public playGiftPlace(): void {
    if (!this.enabled) return;
    this.playChime(523.25, 0.06);
    window.setTimeout(() => this.playChime(659.25, 0.055), 95);
    window.setTimeout(() => this.playChime(783.99, 0.05), 190);
  }

  private startAmbient(): void {
    this.stopAmbient();
    this.timer = window.setInterval(() => {
      if (!this.enabled) return;
      const freq = this.notes[this.step % this.notes.length];
      this.step += 1;
      this.playChime(freq, 0.028);
    }, 2400);
  }

  private stopAmbient(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }
}

export const sound = new AtelierSound();

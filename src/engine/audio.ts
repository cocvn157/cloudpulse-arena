/**
 * Synthesized Web Audio API SFX engine.
 * Gracefully degrades to a silent no-op in headless/jsdom environments.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    gainPeak: number,
    freqEnd?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playIntercept(combo: number, perfect: boolean): void {
    const base = perfect ? 560 : 420;
    const pitch = base + Math.min(8, combo) * 44;
    this.tone(pitch, perfect ? 0.14 : 0.1, 'triangle', 0.12, pitch * 1.25);
  }

  public playDash(): void {
    this.tone(310, 0.12, 'sawtooth', 0.07, 680);
  }

  public playOverdrive(): void {
    this.tone(240, 0.34, 'triangle', 0.14, 720);
  }

  public playShieldHit(): void {
    this.tone(180, 0.22, 'sawtooth', 0.11, 75);
  }

  public playAimHit(streak: number): void {
    const freq = 500 + Math.min(10, streak) * 35;
    this.tone(freq, 0.09, 'sine', 0.11, freq * 1.18);
  }

  public playAimMiss(): void {
    this.tone(150, 0.1, 'square', 0.05, 110);
  }

  public playMatchEnd(): void {
    this.tone(523.25, 0.18, 'triangle', 0.12, 659.25);
  }
}

export const soundEngine = new SoundEngine();

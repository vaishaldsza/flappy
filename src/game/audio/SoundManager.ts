export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private volume = 1;

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): boolean {
    this.muted = muted;
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  getVolume(): number {
    return this.volume;
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    baseVolume = 0.14
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const vol = Math.max(0.001, baseVolume * this.volume);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playFlap(startFreq = 340, endFreq = 560, wave: OscillatorType = "sine"): void {
    this.playTone(wave, startFreq, endFreq, 0.1, 0.13);
  }

  playAbilityActivate(abilityId: string): void {
    const freqMap: Record<string, [number, number]> = {
      "thunder-shield": [520, 920],
      "fire-dash": [220, 640],
      "air-boost": [620, 340],
      "wind-control": [440, 880],
      "phase-through": [380, 740],
      "dragon-surge": [280, 980],
    };
    const [start, end] = freqMap[abilityId] ?? [440, 880];
    this.playTone("triangle", start, end, 0.22, 0.16);
  }

  playAbilityEnd(): void {
    this.playTone("sine", 460, 260, 0.14, 0.1);
  }

  playScore(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(660, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(Math.max(0.001, 0.14 * this.volume), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playPowerUp(): void {
    this.playTone("sine", 520, 1040, 0.18, 0.16);
  }

  playShieldBreak(): void {
    this.playTone("triangle", 480, 140, 0.2, 0.18);
  }

  playHit(): void {
    this.playTone("sawtooth", 200, 55, 0.24, 0.2);
  }

  playDialogueAdvance(): void {
    this.playTone("triangle", 520, 660, 0.06, 0.08);
  }

  playSelect(): void {
    this.playTone("sine", 460, 700, 0.09, 0.11);
  }

  playMenuTransition(): void {
    this.playTone("triangle", 340, 540, 0.16, 0.09);
  }

  playStarterReveal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [392, 493.88, 587.33, 783.99];
    const now = ctx.currentTime;
    const base = Math.max(0.001, 0.11 * this.volume);
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(base, now + i * 0.07 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.26);
    });
  }

  playStarterConfirm(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    const base = Math.max(0.001, 0.13 * this.volume);
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.001, now + i * 0.09);
      gain.gain.linearRampToValueAtTime(base, now + i * 0.09 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + i * 0.09 + 0.36);
    });
  }

  private introTimer: number | null = null;
  private introStep = 0;

  startIntroMusic(): void {
    if (this.introTimer !== null || typeof window === "undefined") return;
    const melody = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
    const playStep = () => {
      if (this.muted || this.volume <= 0) return;
      const freq = melody[this.introStep % melody.length]!;
      this.introStep += 1;
      this.playTone("sine", freq, freq * 1.005, 0.52, 0.032);
    };
    playStep();
    this.introTimer = window.setInterval(playStep, 560);
  }

  stopIntroMusic(): void {
    if (this.introTimer !== null && typeof window !== "undefined") {
      window.clearInterval(this.introTimer);
      this.introTimer = null;
    }
  }
}

export const soundManager = new SoundManager();

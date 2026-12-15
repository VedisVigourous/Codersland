// Browser Web Audio API sound generator for Borderland immersive feedback
class BorderlandAudio {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private enabled = false;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (this.output) this.output.gain.value = enabled ? 1 : 0;
  }

  unlock() {
    this.getContext();
  }

  private getContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.output = this.ctx.createGain();
        this.output.gain.value = this.enabled ? 1 : 0;
        this.output.connect(this.ctx.destination);
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  // Card slide / deal swoosh
  playCardSwoosh() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    const output = this.output;
    if (!ctx || !output) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "sine";
    osc.frequency.setValueAtTime(340, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.18);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(800, ctx.currentTime);
    filter.frequency.linearRampToValueAtTime(200, ctx.currentTime + 0.18);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(output);

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  }

  // Card selection click / focus snap
  playCardClick() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    const output = this.output;
    if (!ctx || !output) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(580, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(output);

    osc.start();
    osc.stop(ctx.currentTime + 0.09);
  }

  // Borderland Red Laser zap
  playLaserZap() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    const output = this.output;
    if (!ctx || !output) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);

    osc.connect(gain);
    gain.connect(output);

    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  }

  // Alice in Borderland Visa Stamp of Approval
  playVisaGranted() {
    if (!this.enabled) return;
    const ctx = this.getContext();
    const output = this.output;
    if (!ctx || !output) return;

    // Heavy stamp thud + sinister atmospheric chime
    const now = ctx.currentTime;

    // Sub bass thud
    const subOsc = ctx.createOscillator();
    const subGain = ctx.createGain();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(160, now);
    subOsc.frequency.exponentialRampToValueAtTime(35, now + 0.4);
    subGain.gain.setValueAtTime(0.4, now);
    subGain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
    subOsc.connect(subGain);
    subGain.connect(output);
    subOsc.start(now);
    subOsc.stop(now + 0.45);

    // Eerie harmonic chime
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const chimeOsc = ctx.createOscillator();
      const chimeGain = ctx.createGain();
      chimeOsc.type = "sine";
      chimeOsc.frequency.setValueAtTime(freq, now + 0.1 + i * 0.08);
      chimeGain.gain.setValueAtTime(0.12, now + 0.1 + i * 0.08);
      chimeGain.gain.exponentialRampToValueAtTime(0.001, now + 0.8 + i * 0.08);
      chimeOsc.connect(chimeGain);
      chimeGain.connect(output);
      chimeOsc.start(now + 0.1 + i * 0.08);
      chimeOsc.stop(now + 0.9 + i * 0.08);
    });
  }

  // Short harmonic bell chime for Pitch Timer stop / completion (always audible)
  playTimerChime() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [880, 1108.73, 1318.51].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.09);
      gain.gain.setValueAtTime(0.22, now + i * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75 + i * 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.09);
      osc.stop(now + 0.8 + i * 0.09);
    });
  }
}

export const sounds = new BorderlandAudio();

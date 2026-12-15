// Browser Web Audio API sound generator for Borderland immersive feedback
class BorderlandAudio {
  private ctx: AudioContext | null = null;
  private output: GainNode | null = null;
  private enabled = false;
  private timerOscillators: OscillatorNode[] = [];
  private timerMasterGain: GainNode | null = null;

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

  stopTimerChime() {
    this.timerOscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.timerOscillators = [];
    if (this.timerMasterGain) {
      try {
        this.timerMasterGain.disconnect();
      } catch {
        // Ignore
      }
      this.timerMasterGain = null;
    }
  }

  // Distinct ~5-second dramatic "Time's Up" theme at 100% volume (separate from site music)
  playTimerChime() {
    const ctx = this.getContext();
    if (!ctx) return;
    this.stopTimerChime();

    const now = ctx.currentTime;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, now);
    compressor.ratio.setValueAtTime(6, now);

    const master = ctx.createGain();
    master.gain.setValueAtTime(1.0, now);
    master.connect(compressor);
    compressor.connect(ctx.destination);
    this.timerMasterGain = master;

    const track = (osc: OscillatorNode) => {
      this.timerOscillators.push(osc);
      return osc;
    };

    // 1. Three sharp Borderland attention pulses (0.0s, 0.55s, 1.1s)
    [0, 0.55, 1.1].forEach((offset) => {
      const osc = track(ctx.createOscillator());
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1046.5, now + offset); // C6
      osc.frequency.exponentialRampToValueAtTime(783.99, now + offset + 0.18); // G5
      gain.gain.setValueAtTime(0.85, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.45);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.48);
    });

    // 2. Deep resonant arena gong + dramatic final chord (1.6s -> 5.0s)
    const sub = track(ctx.createOscillator());
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(146.83, now + 1.6); // D3
    sub.frequency.exponentialRampToValueAtTime(55, now + 4.95);
    subGain.gain.setValueAtTime(0.95, now + 1.6);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 5.0);
    sub.connect(subGain);
    subGain.connect(master);
    sub.start(now + 1.6);
    sub.stop(now + 5.05);

    // 3. Tension minor-9th / bell fanfare swell (1.65s -> 5.0s)
    [
      { freq: 440, start: 1.65, end: 4.95, type: "sawtooth" as OscillatorType, peak: 0.28 },
      { freq: 523.25, start: 1.85, end: 4.95, type: "triangle" as OscillatorType, peak: 0.45 },
      { freq: 659.25, start: 2.05, end: 4.95, type: "triangle" as OscillatorType, peak: 0.45 },
      { freq: 880, start: 2.25, end: 5.0, type: "sine" as OscillatorType, peak: 0.55 },
    ].forEach(({ freq, start, end, type, peak }) => {
      const osc = track(ctx.createOscillator());
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + start);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2600, now + start);
      filter.frequency.exponentialRampToValueAtTime(700, now + end);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.linearRampToValueAtTime(peak, now + start + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + end);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now + start);
      osc.stop(now + end + 0.05);
    });
  }
}

export const sounds = new BorderlandAudio();

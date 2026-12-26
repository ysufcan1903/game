export class FrostcrestAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private lastScrapeTime = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  unlock() {
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        this.ctx = new Ctor();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  updateEngine(active: boolean, speedFrac: number, turbo: boolean, isHeavyDiesel: boolean) {
    if (this.muted || !this.ctx || !active) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.engineOsc || !this.engineGain || !this.engineFilter) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = isHeavyDiesel ? 'sawtooth' : 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 340;
      gain.gain.value = 0;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.engineOsc = osc;
      this.engineFilter = filter;
      this.engineGain = gain;
    }

    const now = this.ctx.currentTime;
    const baseFreq = isHeavyDiesel ? 42 : 56;
    const targetFreq = baseFreq + speedFrac * (isHeavyDiesel ? 68 : 95) + (turbo ? 32 : 0);
    this.engineOsc.type = isHeavyDiesel ? 'sawtooth' : 'triangle';
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.07);
    this.engineFilter.frequency.setTargetAtTime(240 + speedFrac * 620 + (turbo ? 300 : 0), now, 0.08);
    this.engineGain.gain.setTargetAtTime(0.032 + speedFrac * 0.035 + (turbo ? 0.02 : 0), now, 0.08);
  }

  playClearPop(pitchMult = 1.0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScrapeTime < 0.055) return;
    this.lastScrapeTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(620 * pitchMult, now + 0.06);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playCoin() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [880, 1175].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.075, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.055 + 0.14);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.15);
    });
  }

  playHorn() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [220, 277.18].forEach((freq) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.26);
    });
  }

  playWaveComplete() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.08, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.26);
    });
  }

  dispose() {
    try {
      this.engineOsc?.stop();
    } catch {
      // Ignore
    }
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

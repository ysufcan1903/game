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

  updateEngine(active: boolean, speedFrac: number, turbo: boolean, isHeavyDiesel: boolean, hyperTurbo = false) {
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
    const hyperBoost = hyperTurbo ? 75 : turbo ? 32 : 0;
    const targetFreq = baseFreq + speedFrac * (isHeavyDiesel ? 68 : 95) + hyperBoost;
    this.engineOsc.type = hyperTurbo ? 'sawtooth' : isHeavyDiesel ? 'sawtooth' : 'triangle';
    this.engineOsc.frequency.setTargetAtTime(targetFreq, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(
      240 + speedFrac * 620 + (hyperTurbo ? 680 : turbo ? 300 : 0),
      now,
      0.07
    );
    this.engineGain.gain.setTargetAtTime(
      0.032 + speedFrac * 0.035 + (hyperTurbo ? 0.035 : turbo ? 0.02 : 0),
      now,
      0.07
    );
  }

  playClearPop(pitchMult = 1.0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (now - this.lastScrapeTime < 0.055) return;
    this.lastScrapeTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 * pitchMult, now);
    osc.frequency.exponentialRampToValueAtTime(590 * pitchMult, now + 0.055);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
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

  playMegaExplosion() {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Punchy low impact boom
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.34);
    subGain.gain.setValueAtTime(0.18, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    sub.connect(subGain);
    subGain.connect(this.ctx.destination);
    sub.start(now);
    sub.stop(now + 0.38);

    // Rising hyper-turbine warp chime
    [440, 659.25, 880, 1318.5].forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, now + idx * 0.045);

      osc.frequency.setValueAtTime(freq * 0.85, now + idx * 0.045);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.35, now + idx * 0.045 + 0.22);
      gain.gain.setValueAtTime(0.055, now + idx * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.045 + 0.24);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.26);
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

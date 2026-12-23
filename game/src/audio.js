// DRIFT BANK GP — tiny WebAudio synth: engine hum, drift squeal, bank chime.
// No audio files, no network. Everything starts on the first user gesture.

export class KartAudio {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (this.ctx || typeof AudioContext === "undefined") return;
    try {
      this.ctx = new AudioContext();
      this.engine = this.ctx.createOscillator();
      this.engine.type = "sawtooth";
      this.engineGain = this.ctx.createGain(); this.engineGain.gain.value = 0;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass"; filter.frequency.value = 700;
      this.engine.connect(filter).connect(this.engineGain).connect(this.ctx.destination);
      this.engine.start();
    } catch { this.ctx = null; }
  }
  setEngine(speedKmh, drifting) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.engine.frequency.setTargetAtTime(55 + speedKmh * 1.15 + (drifting ? 38 : 0), t, 0.06);
    this.engineGain.gain.setTargetAtTime(0.028, t, 0.1);
  }
  silence() {
    if (!this.ctx) return;
    this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
  }
  blip(freq, dur = 0.12, type = "square", gain = 0.05) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  bankChime(amount) { this.blip(620 + amount * 26, 0.16, "triangle", 0.07); this.blip(930 + amount * 26, 0.2, "triangle", 0.05); }
  itemPickup() { this.blip(880, 0.09); this.blip(1320, 0.12); }
  spin() { this.blip(320, 0.3, "sawtooth", 0.06); }
  count(final) { this.blip(final ? 1046 : 523, final ? 0.35 : 0.14, "square", 0.06); }
  fanfare() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.blip(f, 0.22, "triangle", 0.07), i * 130)); }
}

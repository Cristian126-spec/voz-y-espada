export class SoundEngine {
  constructor() { this.ctx = null; this.enabled = true; }
  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  tone(freq, dur = 0.12, type = 'triangle', gainVal = 0.08, delay = 0) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }
  playClick() { this.tone(520, 0.06, 'sine', 0.05); }
  playBuild() { this.tone(220, 0.12, 'triangle', 0.1, 0); this.tone(330, 0.15, 'triangle', 0.08, 0.07); }
  playCoin() { this.tone(880, 0.08, 'sine', 0.06, 0); this.tone(1174, 0.14, 'sine', 0.06, 0.06); }
  playHit() { this.tone(140, 0.12, 'sawtooth', 0.09, 0); this.tone(95, 0.14, 'square', 0.06, 0.04); }
  playFaith() { this.tone(523, 0.2, 'sine', 0.07, 0); this.tone(659, 0.22, 'sine', 0.07, 0.08); this.tone(784, 0.3, 'sine', 0.08, 0.16); }
  playLevelUp() { [440, 554, 659, 880].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.08, i * 0.09)); }
}

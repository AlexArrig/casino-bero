const MUTE_KEY = 'casino_bero_muted_v1';

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = this._loadMuted();
    this._unlockHandler = this._unlock.bind(this);
  }

  _loadMuted() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  init() {
    window.addEventListener('pointerdown', this._unlockHandler, { passive: true });
    window.addEventListener('keydown', this._unlockHandler, { passive: true });
  }

  _unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignora errori storage
    }
    if (!this.muted) {
      this._unlock();
      this.playClick();
    }
    return this.muted;
  }

  _ready() {
    if (this.muted) return false;
    this._unlock();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  _tone(freq, startOffset, duration, type = 'sine', gainPeak = 0.14) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(620, 0, 0.06, 'triangle', 0.08);
  }

  playAlarm() {
    // Classica sveglia digitale fastidiosa delle 07:30
    for (let i = 0; i < 4; i += 1) {
      this._tone(1040, i * 0.14, 0.08, 'square', 0.07);
    }
  }

  playWhatsApp() {
    this._tone(784, 0, 0.09, 'sine', 0.12);
    this._tone(1046, 0.09, 0.14, 'sine', 0.14);
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => this._tone(n, idx * 0.08, 0.22, 'triangle', 0.13));
  }

  playJackpot() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((n, idx) => this._tone(n, idx * 0.07, 0.3, 'sawtooth', 0.09));
  }

  playLoss() {
    // Effetto trombone triste "wah-wah"
    this._tone(311, 0, 0.18, 'sawtooth', 0.08);
    this._tone(277, 0.18, 0.2, 'sawtooth', 0.08);
    this._tone(233, 0.38, 0.32, 'sawtooth', 0.09);
  }

  playAlert() {
    // Sirena Visita Fiscale INPS
    for (let i = 0; i < 3; i += 1) {
      this._tone(880, i * 0.28, 0.13, 'sawtooth', 0.1);
      this._tone(660, i * 0.28 + 0.13, 0.13, 'sawtooth', 0.1);
    }
  }

  playSizzle() {
    // Sfrigolio breve della padella della Friggitora (rumore bianco filtrato)
    if (!this._ready()) return;
    const duration = 0.42;
    const sampleRate = this.ctx.sampleRate;
    const buffer = this.ctx.createBuffer(1, Math.floor(sampleRate * duration), sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 3200;
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.1;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start();
  }

  dispose() {
    window.removeEventListener('pointerdown', this._unlockHandler);
    window.removeEventListener('keydown', this._unlockHandler);
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
  }
}

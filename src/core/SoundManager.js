const MUTE_KEY = 'casino_bero_muted_v1';
const BGM_KEY = 'casino_bero_bgm_v1';

// Note MIDI -> Hz
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Melodia originale allegra in stile marcetta & canzone leggera italiana anni '30 (64 crome = 16 battute in 2/4)
// 0 = pausa
const MELODY_STEPS = [
  // Sezione A: Marcetta allegra di varietà (Do Maggiore)
  67, 0, 72, 74, 76, 0, 72, 0,
  74, 76, 77, 74, 72, 0, 67, 0,
  69, 0, 72, 76, 79, 0, 76, 74,
  72, 0, 74, 0, 71, 0, 67, 0,
  // Sezione B: Ritornello leggero da radio anni '30 (Fa - Do - Sol7 - Do)
  77, 0, 77, 76, 74, 0, 72, 0,
  76, 0, 76, 74, 72, 0, 69, 0,
  74, 76, 77, 74, 71, 74, 79, 76,
  72, 0, 76, 0, 72, 0, 0, 0,
];

// Basso "um-pa" leggero sul battere (ogni 4 crome = 1 battuta in 2/4)
const BASS_BARS = [
  [48, 43], [50, 43], [48, 43], [47, 43],
  [45, 48], [48, 43], [47, 43], [48, 43],
  [41, 45], [41, 45], [48, 43], [45, 48],
  [43, 47], [43, 47], [48, 43], [48, 43],
];

// Accordi leggeri sul levare (2 note calde stile chitarra/fisarmonica)
const CHORD_BARS = [
  [60, 64], [59, 62], [60, 64], [59, 62],
  [57, 60], [60, 64], [59, 62], [60, 64],
  [57, 60], [57, 60], [60, 64], [57, 60],
  [59, 62], [59, 65], [60, 64], [60, 64],
];

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = this._loadFlag(MUTE_KEY, false);
    this.musicEnabled = this._loadFlag(BGM_KEY, true);
    this._unlockHandler = this._unlock.bind(this);
    this._visHandler = this._onVisibilityChange.bind(this);

    this._bgmBus = null;
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._noiseBuffer = null;
  }

  _loadFlag(key, defaultVal) {
    try {
      const v = window.localStorage.getItem(key);
      if (v === null) return defaultVal;
      return v === '1';
    } catch {
      return defaultVal;
    }
  }

  init() {
    window.addEventListener('pointerdown', this._unlockHandler, { passive: true });
    window.addEventListener('keydown', this._unlockHandler, { passive: true });
    document.addEventListener('visibilitychange', this._visHandler);
  }

  _onVisibilityChange() {
    if (document.hidden) {
      this._stopBgmLoop();
    } else if (!this.muted && this.musicEnabled && this.ctx?.state === 'running') {
      this._startBgmLoop();
    }
  }

  _ensureBgmBus() {
    if (!this.ctx || this._bgmBus) return;
    // Filtro caldo tipo radio italiana anni '30, volume morbido e non invasivo
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 115;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1700;
    lp.Q.value = 0.7;

    const master = this.ctx.createGain();
    master.gain.value = 0.16;

    hp.connect(lp);
    lp.connect(master);
    master.connect(this.ctx.destination);
    this._bgmBus = hp;

    // Piccolo buffer di rumore per spazzole/rullante leggero da marcetta
    const len = Math.floor(this.ctx.sampleRate * 0.08);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    this._noiseBuffer = buf;
  }

  _unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        if (!this.muted && this.musicEnabled && !document.hidden) {
          this._startBgmLoop();
        }
      }).catch(() => {});
    } else if (this.ctx && this.ctx.state === 'running') {
      if (!this.muted && this.musicEnabled && !document.hidden && !this._bgmTimer) {
        this._startBgmLoop();
      }
    }
  }

  _startBgmLoop() {
    if (this._bgmTimer || this.muted || !this.musicEnabled || !this.ctx) return;
    this._ensureBgmBus();
    const stepMs = 262; // ~114 BPM allegro leggero da marcetta / varietà
    this._bgmTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || document.hidden || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      this._playBgmStep(this._bgmStep);
      this._bgmStep = (this._bgmStep + 1) % MELODY_STEPS.length;
    }, stepMs);
  }

  _stopBgmLoop() {
    if (this._bgmTimer) {
      clearInterval(this._bgmTimer);
      this._bgmTimer = null;
    }
  }

  _bgmNote(freq, duration, type, peakGain, offset = 0) {
    if (!this.ctx || !this._bgmBus) return;
    const now = this.ctx.currentTime + offset;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this._bgmBus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _bgmBrush(peakGain, offset = 0) {
    if (!this.ctx || !this._bgmBus || !this._noiseBuffer) return;
    const now = this.ctx.currentTime + offset;
    const src = this.ctx.createBufferSource();
    src.buffer = this._noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peakGain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    src.connect(bp);
    bp.connect(g);
    g.connect(this._bgmBus);
    src.start(now);
  }

  _playBgmStep(step) {
    const bar = Math.floor(step / 4);
    const beatInBar = step % 4; // 0 = battere 1, 1 = levare 1, 2 = battere 2, 3 = levare 2

    // 1. Melodia leggera stile varietà / marcetta anni '30
    const melMidi = MELODY_STEPS[step];
    if (melMidi > 0) {
      const freq = midiToHz(melMidi);
      this._bgmNote(freq, 0.22, 'triangle', 0.12);
      this._bgmNote(freq * 1.002, 0.2, 'sine', 0.05);
    }

    // 2. Basso "um-pa" morbido sui tempi forti (0 e 2)
    const bassPair = BASS_BARS[bar];
    if (beatInBar === 0) {
      this._bgmNote(midiToHz(bassPair[0]), 0.19, 'sine', 0.16);
    } else if (beatInBar === 2) {
      this._bgmNote(midiToHz(bassPair[1]), 0.19, 'sine', 0.13);
    }

    // 3. Accordi morbidi sul levare (1 e 3) + spazzolina leggera da marcetta
    if (beatInBar === 1 || beatInBar === 3) {
      const chord = CHORD_BARS[bar];
      this._bgmNote(midiToHz(chord[0]), 0.11, 'triangle', 0.055);
      this._bgmNote(midiToHz(chord[1]), 0.11, 'triangle', 0.045);
      this._bgmBrush(0.045);
    }

    // 4. Piccola rullata delicata da marcetta alla fine di ogni 4 battute
    if ((bar === 3 || bar === 7 || bar === 11 || bar === 15) && beatInBar === 3) {
      this._bgmBrush(0.038, 0.08);
      this._bgmBrush(0.048, 0.16);
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      // Ignora errori storage
    }
    if (this.muted) {
      this._stopBgmLoop();
    } else {
      this._unlock();
      if (this.musicEnabled) this._startBgmLoop();
      this.playClick();
    }
    return this.muted;
  }

  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    try {
      window.localStorage.setItem(BGM_KEY, this.musicEnabled ? '1' : '0');
    } catch {
      // Ignora errori storage
    }
    if (!this.musicEnabled) {
      this._stopBgmLoop();
    } else if (!this.muted) {
      this._unlock();
      this._startBgmLoop();
    }
    this.playClick();
    return this.musicEnabled;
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
    this._tone(311, 0, 0.18, 'sawtooth', 0.08);
    this._tone(277, 0.18, 0.2, 'sawtooth', 0.08);
    this._tone(233, 0.38, 0.32, 'sawtooth', 0.09);
  }

  playAlert() {
    for (let i = 0; i < 3; i += 1) {
      this._tone(880, i * 0.28, 0.13, 'sawtooth', 0.1);
      this._tone(660, i * 0.28 + 0.13, 0.13, 'sawtooth', 0.1);
    }
  }

  playSizzle() {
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
    this._stopBgmLoop();
    window.removeEventListener('pointerdown', this._unlockHandler);
    window.removeEventListener('keydown', this._unlockHandler);
    document.removeEventListener('visibilitychange', this._visHandler);
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this._bgmBus = null;
  }
}

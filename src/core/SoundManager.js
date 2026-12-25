const MUTE_KEY = 'casino_bero_muted_v1';
const BGM_KEY = 'casino_bero_bgm_v1';

// Note MIDI -> Hz
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// === BRANO PRINCIPALE IN LA MAGGIORE / FA# MINORE (Fa#, Do#, Sol# alterati) ===
// Mappa ottave: Mi=64, Fa#=66, Sol#=68, La=69, Si=71, Do#'=73, Re'=74, Mi'=76, Sol#'=80, Re"=86
const SONG_A_MELODY = [
  // Strofa - Prima frase: La La La Sol# | Fa# · Mi · | Re' Re' Re' Do#' | Si · La ·
  69, 69, 69, 68,
  66, 0, 64, 0,
  74, 74, 74, 73,
  71, 0, 69, 0,
  // Strofa - Seconda frase: Mi' Mi' Mi' Mi' | Do#' Do#' La La | Si La Sol# Fa# | Mi · · ·
  76, 76, 76, 76,
  73, 73, 69, 69,
  71, 69, 68, 66,
  64, 0, 0, 0,
  // Ritornello - Prima frase: Mi · Sol# Si | Re' · Re' · | Mi' · Re' Do#' | Si · · ·
  64, 0, 68, 71,
  74, 0, 74, 0,
  76, 0, 74, 73,
  71, 0, 0, 0,
  // Ritornello - Seconda frase: Mi Sol#' Si Re' | Si · Do#' Re" | Mi' Re" Do#' Si | La · · ·
  64, 80, 71, 74,
  71, 0, 73, 86,
  76, 86, 73, 71,
  69, 0, 0, 0,
];

// Basso "um-pa" in La Maggiore / Fa# Minore (16 battute in 2/4)
const SONG_A_BASS = [
  [45, 52], [42, 49], [50, 45], [45, 52],
  [45, 52], [42, 49], [40, 47], [40, 47],
  [40, 47], [40, 47], [40, 47], [40, 47],
  [40, 47], [45, 52], [40, 47], [45, 52],
];

// Accordi leggeri sul levare in La Maggiore / Fa# Minore (Do#, Fa#, Sol#!)
const SONG_A_CHORDS = [
  [57, 61], [54, 57], [57, 62], [57, 61],
  [57, 61], [54, 57], [56, 59], [56, 59],
  [56, 62], [56, 62], [56, 59], [56, 59],
  [56, 62], [57, 61], [56, 62], [57, 61],
];

// Seconda voce morbida (usata nella variazione orchestrale per non risultare ripetitiva)
const SONG_A_HARMONY = [
  61, 0, 61, 0,
  57, 0, 56, 0,
  66, 0, 66, 0,
  64, 0, 61, 0,
  69, 0, 69, 0,
  66, 0, 61, 0,
  64, 0, 59, 0,
  56, 0, 0, 0,
  59, 0, 62, 0,
  68, 0, 68, 0,
  68, 0, 64, 0,
  64, 0, 0, 0,
  59, 0, 64, 0,
  64, 0, 69, 0,
  68, 0, 64, 0,
  61, 0, 0, 0,
];

// === INTERMEZZO VARIETÀ ANNI '30 IN DO MAGGIORE (per variare il giro radiofonico) ===
const INTERMEZZO_MELODY = [
  67, 0, 72, 74, 76, 0, 72, 0,
  74, 76, 77, 74, 72, 0, 67, 0,
  69, 0, 72, 76, 79, 0, 76, 74,
  72, 0, 74, 0, 71, 0, 67, 0,
  77, 0, 77, 76, 74, 0, 72, 0,
  76, 0, 76, 74, 72, 0, 69, 0,
  74, 76, 77, 74, 71, 74, 79, 76,
  72, 0, 76, 0, 72, 0, 0, 0,
];

const INTERMEZZO_BASS = [
  [48, 43], [50, 43], [48, 43], [47, 43],
  [45, 48], [48, 43], [47, 43], [48, 43],
  [41, 45], [41, 45], [48, 43], [45, 48],
  [43, 47], [43, 47], [48, 43], [48, 43],
];

const INTERMEZZO_CHORDS = [
  [60, 64], [59, 62], [60, 64], [59, 62],
  [57, 60], [60, 64], [59, 62], [60, 64],
  [57, 60], [57, 60], [60, 64], [57, 60],
  [59, 62], [59, 65], [60, 64], [60, 64],
];

// Suite radiofonica completa (3 sezioni x 64 step = 192 step, ~50s di varietà prima di ricominciare!)
// 0: Brano A (Strofa + Ritornello classico)
// 1: Brano A (Variazione morbida con armonia)
// 2: Intermezzo Varietà Anni '30
const TOTAL_SUITE_STEPS = 192;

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
    hp.frequency.value = 110;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2100;
    lp.Q.value = 0.65;

    const master = this.ctx.createGain();
    master.gain.value = 0.15;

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
    const stepMs = 258; // ~116 BPM brillante ma leggero
    this._bgmTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || document.hidden || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      this._playBgmStep(this._bgmStep);
      this._bgmStep = (this._bgmStep + 1) % TOTAL_SUITE_STEPS;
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
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.016);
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
    bp.frequency.value = 1850;
    bp.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(peakGain, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    src.connect(bp);
    bp.connect(g);
    g.connect(this._bgmBus);
    src.start(now);
  }

  _playBgmStep(suiteStep) {
    const section = Math.floor(suiteStep / 64); // 0 = Canzone A, 1 = Canzone A + Armonia, 2 = Varietà Anni '30
    const step = suiteStep % 64;
    const bar = Math.floor(step / 4);
    const beatInBar = step % 4;

    const isIntermezzo = section === 2;
    const melodyArr = isIntermezzo ? INTERMEZZO_MELODY : SONG_A_MELODY;
    const bassArr = isIntermezzo ? INTERMEZZO_BASS : SONG_A_BASS;
    const chordsArr = isIntermezzo ? INTERMEZZO_CHORDS : SONG_A_CHORDS;

    // 1. Melodia principale (ammorbidita sulle note molto acute come Re" = 86)
    const melMidi = melodyArr[step];
    if (melMidi > 0) {
      const freq = midiToHz(melMidi);
      const isVeryHigh = melMidi >= 80;
      const isLong = melodyArr[(step + 1) % 64] === 0;
      const dur = isLong ? 0.38 : 0.21;
      const mainGain = isVeryHigh ? 0.075 : 0.115;
      const mainType = section === 1 ? 'sine' : 'triangle';
      this._bgmNote(freq, dur, mainType, mainGain);
      this._bgmNote(freq * 1.0025, dur * 0.9, 'sine', mainGain * 0.42);
    }

    // 1b. Seconda voce di armonia nella sezione 1 per arricchire la canzone
    if (section === 1) {
      const harmMidi = SONG_A_HARMONY[step];
      if (harmMidi > 0) {
        this._bgmNote(midiToHz(harmMidi), 0.3, 'triangle', 0.055);
      }
    }

    // 2. Basso "um-pa" leggero sui tempi forti (0 e 2)
    const bassPair = bassArr[bar];
    if (beatInBar === 0) {
      this._bgmNote(midiToHz(bassPair[0]), 0.19, 'sine', 0.15);
    } else if (beatInBar === 2) {
      this._bgmNote(midiToHz(bassPair[1]), 0.19, 'sine', 0.12);
    }

    // 3. Accordi sul levare (1 e 3) + spazzolina leggera da marcetta
    if (beatInBar === 1 || beatInBar === 3) {
      const chord = chordsArr[bar];
      this._bgmNote(midiToHz(chord[0]), 0.11, 'triangle', 0.05);
      this._bgmNote(midiToHz(chord[1]), 0.11, 'triangle', 0.042);
      this._bgmBrush(section === 1 ? 0.032 : 0.044);
    }

    // 4. Rullatina delicata di chiusura ogni 4 battute
    if ((bar === 3 || bar === 7 || bar === 11 || bar === 15) && beatInBar === 3) {
      this._bgmBrush(0.036, 0.08);
      this._bgmBrush(0.046, 0.16);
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

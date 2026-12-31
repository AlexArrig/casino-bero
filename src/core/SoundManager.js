import {
  DEFAULT_RADIO_STATION_ID,
  getRadioStationById,
  getRadioTracks,
  RADIO_STATIONS,
} from '../game/RadioCatalog.js';

const MUTE_KEY = 'casino_bero_muted_v1';
const BGM_KEY = 'casino_bero_bgm_v1';
const BGM_VOL_KEY = 'casino_bero_bgm_vol_v1';
const OTHERS_VOL_KEY = 'casino_bero_others_vol_v1';
const RADIO_STATION_KEY = 'casino_bero_radio_station_v1';
const RADIO_SHUFFLE_KEY = 'casino_bero_radio_shuffle_v1';
const RADIO_REPEAT_KEY = 'casino_bero_radio_repeat_v1';
const RADIO_BG_KEY = 'casino_bero_radio_bg_v1';
// v5.106.1: punto della canzone salvato prima di ricaricare la pagina (aggiornamento mentre dormi).
const RADIO_RESUME_KEY = 'casino_bero_radio_resume_v1';
const RADIO_RESUME_MAX_AGE_MS = 15 * 60 * 1000;
const BGM_MAX_GAIN = 0.15;
const RADIO_MAX_VOLUME = 0.85;
// Voci registrate (v5.45.6): misurate in dB RMS (parti non silenziose) e portate al livello delle
// canzoni della Radio (−18,3 dB in media) più VOICE_HEADROOM_DB, così si sentono sopra la musica
// abbassata senza staccare troppo. Il volume segue la barra della musica come la Radio.
const RADIO_SONGS_RMS_DB = -18.3;
const VOICE_HEADROOM_DB = 2;
const VOICE_CLIPS = {
  inps: { url: '/audio/voci/inps.mp3', rmsDb: -9.8 },
};

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ============================================================================
// SUITE RADIOFONICA ANNI '30 DA 5 MINUTI (18 movimenti x 64 step x 260ms = 299.5s)
// Si riaggancia senza stacchi dal Movimento 18 (La Magg.) al Movimento 1 (La Magg.)
// ============================================================================

const THEMES = {
  // 1) Brano principale in La Maggiore / Fa# Minore (Fa#, Do#, Sol# alterati)
  mainA: {
    melody: [
      // Strofa 1: La La La Sol# | Fa# · Mi · | Re' Re' Re' Do#' | Si · La ·
      69, 69, 69, 68, 66, 0, 64, 0, 74, 74, 74, 73, 71, 0, 69, 0,
      // Strofa 2: Mi' Mi' Mi' Mi' | Do#' Do#' La La | Si La Sol# Fa# | Mi · · ·
      76, 76, 76, 76, 73, 73, 69, 69, 71, 69, 68, 66, 64, 0, 0, 0,
      // Ritornello 1: Mi · Sol# Si | Re' · Re' · | Mi' · Re' Do#' | Si · · ·
      64, 0, 68, 71, 74, 0, 74, 0, 76, 0, 74, 73, 71, 0, 0, 0,
      // Ritornello 2: Mi Sol#' Si Re' | Si · Do#' Re" | Mi' Re" Do#' Si | La · · ·
      64, 80, 71, 74, 71, 0, 73, 86, 76, 86, 73, 71, 69, 0, 0, 0,
    ],
    harmony: [
      61, 0, 61, 0, 57, 0, 56, 0, 66, 0, 66, 0, 64, 0, 61, 0,
      69, 0, 69, 0, 66, 0, 61, 0, 64, 0, 59, 0, 56, 0, 0, 0,
      59, 0, 62, 0, 68, 0, 68, 0, 68, 0, 64, 0, 64, 0, 0, 0,
      59, 0, 64, 0, 64, 0, 69, 0, 68, 0, 64, 0, 61, 0, 0, 0,
    ],
    bass: [
      [45, 52], [42, 49], [50, 45], [45, 52],
      [45, 52], [42, 49], [40, 47], [40, 47],
      [40, 47], [40, 47], [40, 47], [40, 47],
      [40, 47], [45, 52], [40, 47], [45, 52],
    ],
    chords: [
      [57, 61], [54, 57], [57, 62], [57, 61],
      [57, 61], [54, 57], [56, 59], [56, 59],
      [56, 62], [56, 62], [56, 59], [56, 59],
      [56, 62], [57, 61], [56, 62], [57, 61],
    ],
  },

  // 2) Controcanto brillante in La Maggiore (variazione da fisarmonica)
  varA: {
    melody: [
      73, 0, 76, 73, 74, 0, 71, 0, 73, 71, 69, 68, 69, 0, 64, 0,
      74, 0, 78, 74, 76, 0, 73, 0, 71, 73, 74, 76, 71, 0, 0, 0,
      76, 0, 73, 69, 74, 0, 71, 68, 73, 74, 76, 78, 76, 0, 73, 0,
      74, 73, 71, 69, 68, 71, 76, 74, 73, 0, 71, 0, 69, 0, 0, 0,
    ],
    harmony: [
      69, 0, 69, 0, 68, 0, 64, 0, 69, 0, 64, 0, 61, 0, 0, 0,
      66, 0, 69, 0, 69, 0, 64, 0, 64, 0, 68, 0, 64, 0, 0, 0,
      69, 0, 64, 0, 66, 0, 64, 0, 69, 0, 73, 0, 69, 0, 64, 0,
      66, 0, 64, 0, 59, 0, 68, 0, 64, 0, 64, 0, 61, 0, 0, 0,
    ],
    bass: [
      [45, 52], [40, 47], [45, 52], [45, 52],
      [50, 45], [45, 52], [47, 40], [40, 47],
      [45, 52], [50, 45], [45, 52], [42, 49],
      [50, 45], [40, 47], [40, 47], [45, 52],
    ],
    chords: [
      [57, 61], [56, 59], [57, 61], [57, 61],
      [57, 62], [57, 61], [59, 62], [56, 59],
      [57, 61], [57, 62], [57, 61], [54, 57],
      [57, 62], [56, 62], [56, 59], [57, 61],
    ],
  },

  // 3) Trio da marcetta classica in Re Maggiore (modulazione alla sottodominante)
  trioD: {
    melody: [
      66, 0, 69, 74, 73, 0, 71, 69, 71, 0, 74, 71, 69, 0, 66, 0,
      67, 0, 71, 74, 76, 0, 74, 73, 71, 73, 74, 71, 69, 0, 0, 0,
      74, 0, 78, 74, 76, 0, 73, 69, 71, 0, 74, 71, 69, 0, 66, 0,
      67, 69, 71, 74, 73, 76, 74, 73, 74, 0, 69, 0, 74, 0, 0, 0,
    ],
    harmony: [
      62, 0, 66, 0, 64, 0, 61, 0, 62, 0, 66, 0, 62, 0, 0, 0,
      59, 0, 62, 0, 64, 0, 61, 0, 62, 0, 66, 0, 61, 0, 0, 0,
      66, 0, 69, 0, 69, 0, 64, 0, 62, 0, 66, 0, 62, 0, 0, 0,
      59, 0, 62, 0, 64, 0, 64, 0, 66, 0, 62, 0, 66, 0, 0, 0,
    ],
    bass: [
      [50, 45], [45, 52], [47, 42], [50, 45],
      [43, 50], [45, 52], [43, 50], [45, 52],
      [50, 45], [45, 52], [47, 42], [50, 45],
      [43, 50], [45, 52], [50, 45], [50, 45],
    ],
    chords: [
      [57, 62], [57, 61], [59, 62], [57, 62],
      [59, 62], [57, 61], [59, 62], [57, 61],
      [57, 62], [57, 61], [59, 62], [57, 62],
      [59, 62], [57, 61], [57, 62], [57, 62],
    ],
  },

  // 4) Serenata leggera anni '30 in Fa# Minore (relativa minore)
  serenadeFsm: {
    melody: [
      73, 0, 0, 71, 69, 0, 66, 0, 68, 69, 71, 68, 66, 0, 0, 0,
      74, 0, 0, 73, 71, 0, 69, 0, 68, 0, 71, 73, 68, 0, 0, 0,
      73, 0, 76, 73, 74, 0, 71, 0, 71, 73, 74, 71, 73, 0, 69, 0,
      66, 69, 73, 71, 69, 68, 66, 68, 66, 0, 0, 0, 0, 0, 0, 0,
    ],
    harmony: [
      66, 0, 0, 64, 61, 0, 57, 0, 59, 0, 61, 0, 57, 0, 0, 0,
      66, 0, 0, 64, 62, 0, 61, 0, 59, 0, 62, 0, 59, 0, 0, 0,
      66, 0, 69, 0, 66, 0, 62, 0, 64, 0, 68, 0, 66, 0, 61, 0,
      57, 0, 66, 0, 61, 0, 59, 0, 57, 0, 0, 0, 0, 0, 0, 0,
    ],
    bass: [
      [42, 49], [42, 49], [37, 44], [42, 49],
      [50, 45], [47, 42], [37, 44], [37, 44],
      [42, 49], [47, 42], [40, 47], [45, 52],
      [50, 45], [37, 44], [42, 49], [42, 49],
    ],
    chords: [
      [54, 57], [54, 57], [56, 59], [54, 57],
      [57, 62], [54, 59], [56, 61], [56, 59],
      [54, 57], [54, 59], [56, 59], [57, 61],
      [57, 62], [56, 61], [54, 57], [54, 57],
    ],
  },

  // 5) Canzone leggera di varietà in Do Maggiore
  varietyC: {
    melody: [
      67, 0, 72, 74, 76, 0, 72, 0, 74, 76, 77, 74, 72, 0, 67, 0,
      69, 0, 72, 76, 79, 0, 76, 74, 72, 0, 74, 0, 71, 0, 67, 0,
      77, 0, 77, 76, 74, 0, 72, 0, 76, 0, 76, 74, 72, 0, 69, 0,
      74, 76, 77, 74, 71, 74, 79, 76, 72, 0, 76, 0, 72, 0, 0, 0,
    ],
    harmony: [
      64, 0, 67, 0, 72, 0, 67, 0, 67, 0, 71, 0, 67, 0, 64, 0,
      64, 0, 69, 0, 72, 0, 69, 0, 67, 0, 67, 0, 62, 0, 0, 0,
      69, 0, 69, 0, 65, 0, 64, 0, 72, 0, 67, 0, 64, 0, 60, 0,
      65, 0, 69, 0, 62, 0, 71, 0, 67, 0, 64, 0, 64, 0, 0, 0,
    ],
    bass: [
      [48, 43], [50, 43], [48, 43], [47, 43],
      [45, 48], [48, 43], [47, 43], [48, 43],
      [41, 45], [41, 45], [48, 43], [45, 48],
      [43, 47], [43, 47], [48, 43], [48, 43],
    ],
    chords: [
      [60, 64], [59, 62], [60, 64], [59, 62],
      [57, 60], [60, 64], [59, 62], [60, 64],
      [57, 60], [57, 60], [60, 64], [57, 60],
      [59, 62], [59, 65], [60, 64], [60, 64],
    ],
  },

  // 6) Foxtrot allegro da caffè-concerto in Sol Maggiore
  swingG: {
    melody: [
      71, 0, 74, 71, 76, 0, 74, 0, 71, 74, 79, 76, 74, 0, 71, 0,
      72, 0, 76, 72, 74, 0, 71, 67, 69, 71, 72, 69, 74, 0, 0, 0,
      79, 0, 78, 76, 74, 0, 71, 0, 76, 0, 74, 72, 71, 0, 67, 0,
      69, 71, 72, 76, 74, 71, 69, 66, 67, 0, 71, 0, 67, 0, 0, 0,
    ],
    harmony: [
      67, 0, 67, 0, 71, 0, 67, 0, 67, 0, 71, 0, 67, 0, 0, 0,
      64, 0, 67, 0, 67, 0, 62, 0, 60, 0, 64, 0, 66, 0, 0, 0,
      71, 0, 69, 0, 67, 0, 62, 0, 67, 0, 64, 0, 62, 0, 0, 0,
      60, 0, 64, 0, 62, 0, 60, 0, 59, 0, 62, 0, 59, 0, 0, 0,
    ],
    bass: [
      [43, 50], [43, 50], [43, 50], [47, 43],
      [48, 43], [43, 50], [45, 50], [50, 45],
      [43, 50], [47, 43], [48, 43], [43, 50],
      [48, 43], [50, 45], [43, 50], [43, 50],
    ],
    chords: [
      [59, 62], [59, 62], [59, 62], [59, 62],
      [60, 64], [59, 62], [57, 60], [57, 62],
      [59, 62], [59, 62], [60, 64], [59, 62],
      [60, 64], [57, 62], [59, 62], [59, 62],
    ],
  },

  // 7) Passeggiata sul lungomare in Re Maggiore (melodia cantabile ampia)
  promenadeD: {
    melody: [
      74, 0, 0, 73, 71, 0, 69, 0, 67, 69, 71, 74, 73, 0, 69, 0,
      71, 0, 0, 74, 76, 0, 74, 73, 71, 0, 69, 67, 66, 0, 0, 0,
      69, 0, 74, 78, 76, 0, 74, 71, 73, 0, 76, 73, 74, 0, 69, 0,
      67, 71, 74, 76, 78, 76, 74, 73, 74, 0, 0, 0, 0, 0, 0, 0,
    ],
    harmony: [
      66, 0, 0, 64, 62, 0, 61, 0, 59, 0, 62, 0, 61, 0, 0, 0,
      62, 0, 0, 66, 67, 0, 64, 0, 62, 0, 61, 0, 57, 0, 0, 0,
      62, 0, 66, 0, 64, 0, 62, 0, 64, 0, 67, 0, 66, 0, 62, 0,
      59, 0, 62, 0, 69, 0, 64, 0, 66, 0, 0, 0, 0, 0, 0, 0,
    ],
    bass: [
      [50, 45], [47, 42], [43, 50], [45, 52],
      [43, 50], [45, 52], [47, 42], [50, 45],
      [50, 45], [43, 50], [45, 52], [50, 45],
      [43, 50], [45, 52], [50, 45], [50, 45],
    ],
    chords: [
      [57, 62], [59, 62], [59, 62], [57, 61],
      [59, 62], [57, 61], [59, 62], [57, 62],
      [57, 62], [59, 62], [57, 61], [57, 62],
      [59, 62], [57, 61], [57, 62], [57, 62],
    ],
  },

  // 8) Marcia brillante alla dominante in Mi Maggiore (prepara il ritorno a La!)
  marchE: {
    melody: [
      76, 0, 75, 76, 71, 0, 68, 0, 69, 71, 73, 71, 68, 0, 64, 0,
      71, 71, 73, 75, 76, 0, 73, 0, 71, 69, 68, 66, 71, 0, 0, 0,
      76, 0, 78, 76, 75, 0, 71, 0, 73, 75, 76, 73, 71, 0, 68, 0,
      69, 71, 73, 75, 76, 75, 73, 71, 76, 0, 71, 0, 64, 0, 0, 0,
    ],
    harmony: [
      68, 0, 66, 0, 64, 0, 59, 0, 61, 0, 64, 0, 59, 0, 0, 0,
      64, 0, 66, 0, 68, 0, 64, 0, 64, 0, 59, 0, 63, 0, 0, 0,
      68, 0, 71, 0, 66, 0, 63, 0, 64, 0, 68, 0, 64, 0, 59, 0,
      61, 0, 64, 0, 68, 0, 64, 0, 68, 0, 64, 0, 59, 0, 0, 0,
    ],
    bass: [
      [40, 47], [40, 47], [45, 40], [40, 47],
      [47, 42], [40, 47], [42, 47], [47, 42],
      [40, 47], [47, 42], [45, 40], [40, 47],
      [45, 40], [47, 42], [40, 47], [40, 47],
    ],
    chords: [
      [56, 59], [56, 59], [57, 61], [56, 59],
      [59, 63], [56, 59], [59, 63], [59, 63],
      [56, 59], [59, 63], [57, 61], [56, 59],
      [57, 61], [59, 63], [56, 59], [56, 59],
    ],
  },

  // 9) Ponte festoso in La Maggiore (arpeggi ascendenti verso il Gran Finale)
  bridgeA: {
    melody: [
      69, 73, 76, 73, 74, 71, 68, 71, 69, 73, 76, 78, 76, 0, 73, 0,
      74, 78, 76, 74, 73, 76, 74, 73, 71, 74, 73, 71, 68, 0, 64, 0,
      69, 0, 73, 76, 78, 0, 74, 0, 76, 0, 73, 69, 71, 0, 68, 0,
      69, 71, 73, 74, 76, 74, 73, 71, 69, 0, 73, 0, 76, 0, 0, 0,
    ],
    harmony: [
      61, 0, 69, 0, 66, 0, 64, 0, 61, 0, 69, 0, 69, 0, 64, 0,
      66, 0, 69, 0, 64, 0, 69, 0, 64, 0, 68, 0, 59, 0, 0, 0,
      61, 0, 64, 0, 66, 0, 62, 0, 69, 0, 64, 0, 64, 0, 59, 0,
      61, 0, 64, 0, 68, 0, 64, 0, 61, 0, 64, 0, 69, 0, 0, 0,
    ],
    bass: [
      [45, 52], [40, 47], [45, 52], [45, 52],
      [50, 45], [45, 52], [40, 47], [40, 47],
      [45, 52], [50, 45], [45, 52], [40, 47],
      [45, 52], [40, 47], [45, 52], [40, 47],
    ],
    chords: [
      [57, 61], [56, 59], [57, 61], [57, 61],
      [57, 62], [57, 61], [56, 62], [56, 59],
      [57, 61], [57, 62], [57, 61], [56, 59],
      [57, 61], [56, 62], [57, 61], [56, 59],
    ],
  },
};

// 18 movimenti unici (~5 minuti esatti!) con timbri, armonie e dinamiche differenti
const SUITE_PROGRAM = [
  { theme: 'mainA', wave: 'triangle', harm: false, brush: 0.042, staccato: false, bassGain: 0.15 },
  { theme: 'varA', wave: 'triangle', harm: true, brush: 0.036, staccato: true, bassGain: 0.14 },
  { theme: 'trioD', wave: 'sine', harm: false, brush: 0.03, staccato: false, bassGain: 0.14 },
  { theme: 'serenadeFsm', wave: 'sine', harm: true, brush: 0.018, staccato: false, bassGain: 0.12 },
  { theme: 'mainA', wave: 'sine', harm: true, brush: 0.034, staccato: false, bassGain: 0.15 },
  { theme: 'varietyC', wave: 'triangle', harm: false, brush: 0.044, staccato: true, bassGain: 0.15 },
  { theme: 'swingG', wave: 'triangle', harm: true, brush: 0.046, staccato: true, bassGain: 0.14 },
  { theme: 'promenadeD', wave: 'sine', harm: true, brush: 0.025, staccato: false, bassGain: 0.13 },
  { theme: 'marchE', wave: 'triangle', harm: true, brush: 0.05, staccato: true, bassGain: 0.16 },
  { theme: 'mainA', wave: 'triangle', harm: true, brush: 0.045, staccato: true, bassGain: 0.15 },
  { theme: 'serenadeFsm', wave: 'sine', harm: false, brush: 0.015, staccato: false, bassGain: 0.11 },
  { theme: 'trioD', wave: 'triangle', harm: true, brush: 0.038, staccato: false, bassGain: 0.14 },
  { theme: 'swingG', wave: 'sine', harm: false, brush: 0.04, staccato: true, bassGain: 0.14 },
  { theme: 'varietyC', wave: 'sine', harm: true, brush: 0.035, staccato: false, bassGain: 0.14 },
  { theme: 'promenadeD', wave: 'triangle', harm: false, brush: 0.022, staccato: false, bassGain: 0.13 },
  { theme: 'marchE', wave: 'triangle', harm: false, brush: 0.048, staccato: true, bassGain: 0.15 },
  { theme: 'bridgeA', wave: 'triangle', harm: true, brush: 0.042, staccato: true, bassGain: 0.15 },
  { theme: 'mainA', wave: 'triangle', harm: true, brush: 0.05, staccato: false, bassGain: 0.16 },
];

const STEPS_PER_MOVEMENT = 64;
const TOTAL_SUITE_STEPS = SUITE_PROGRAM.length * STEPS_PER_MOVEMENT; // 1152 step (~5 minuti!)

/** v5.90.0: canzoni scaricate tenute in memoria (la finale di Saraberò ne prepara 7 insieme). */
const TRACK_BLOB_CACHE_MAX = 9;

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = this._loadFlag(MUTE_KEY, false);
    this.musicEnabled = this._loadFlag(BGM_KEY, true);
    this.musicVolume = this._loadVolume(BGM_VOL_KEY, 0.7);
    // Suoni che arrivano dagli altri giocatori (vincite, colpacci): più bassi dei propri.
    this.othersVolume = this._loadVolume(OTHERS_VOL_KEY, 0.3);
    this._toneScale = 1;
    this._unlockHandler = this._unlock.bind(this);
    this._visHandler = this._onVisibilityChange.bind(this);

    this._bgmBus = null;
    this._bgmMasterGain = null;
    this._bgmTimer = null;
    this._bgmStep = 0;
    this._noiseBuffer = null;

    // Motore Radio Hi-Fi del Berò (MP3 ufficiali, stazioni online pubbliche)
    this.radioUnlocked = false;
    this.radioStationId = this._loadString(RADIO_STATION_KEY, DEFAULT_RADIO_STATION_ID);
    if (this.radioStationId === 'custom_local') this.radioStationId = DEFAULT_RADIO_STATION_ID;
    this.radioShuffle = this._loadFlag(RADIO_SHUFFLE_KEY, false);
    this.radioRepeatMode = this._loadString(RADIO_REPEAT_KEY, 'playlist') === 'one' ? 'one' : 'playlist';
    this.radioBackground = this._loadFlag(RADIO_BG_KEY, false);
    this.radioStatus = 'idle'; // 'idle' | 'loading' | 'playing' | 'paused' | 'error'
    this.radioError = '';
    this._radioAudio = null;
    this._radioSrcLoaded = '';
    this._radioLoadSeq = 0;
    this._pendingSeek = null;
    // v5.115.0: Karaoke di gruppo. Con _syncLock il brano lo decide chi ha aperto la stanza (KaraokeSync):
    // niente autoplay a fine brano né loop, e un comando dell'utente chiama onUserRadioAction (= esce dalla stanza).
    this._syncLock = false;
    this._syncApplying = false;
    this._syncSrc = null;
    this.onUserRadioAction = null;
    this.karaokeGroupLabel = '';
    this._trackBlobCache = new Map();
    this._trackBlobPending = new Map(); // v5.108.1: un solo download per canzone alla volta
    this._radioLoadingSrc = ''; // v5.108.1: brano che si sta scaricando (i clic non lo fanno ripartire)
    this._resumePoint = this._readRadioResume(); // v5.108.1: punto della canzone dopo l'aggiornamento, tenuto finché non è applicato
    this._radioDuckScale = 1;
    this._radioDuckTimer = null;
    this._radioHistory = [];
    this.blockedRadioTracks = new Set();
    this.extendedRadioTracks = new Set();
    this._radioListeners = new Set();
    this._radioTimeListeners = new Set();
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

  _loadString(key, defaultVal) {
    try {
      const v = window.localStorage.getItem(key);
      return v && v.trim() ? v.trim() : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  _loadVolume(key, defaultVal) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return defaultVal;
      const n = Number.parseFloat(raw);
      return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : defaultVal;
    } catch {
      return defaultVal;
    }
  }

  _emitRadioChange() {
    const info = this.getRadioInfo();
    for (const cb of this._radioListeners) {
      try {
        cb(info);
      } catch {
        // ignore listener errors
      }
    }
  }

  onRadioChange(cb) {
    this._radioListeners.add(cb);
    return () => this._radioListeners.delete(cb);
  }

  onRadioTime(cb) {
    this._radioTimeListeners.add(cb);
    return () => this._radioTimeListeners.delete(cb);
  }

  _emitRadioTime() {
    if (!this._radioAudio || this._radioTimeListeners.size === 0) return;
    const currentTime = Number.isFinite(this._radioAudio.currentTime) ? this._radioAudio.currentTime : 0;
    const duration = Number.isFinite(this._radioAudio.duration) ? this._radioAudio.duration : 0;
    for (const cb of this._radioTimeListeners) {
      try {
        cb({ currentTime, duration });
      } catch {
        // ignore
      }
    }
  }

  _getEffectiveStationId() {
    if (!this.radioUnlocked) return DEFAULT_RADIO_STATION_ID;
    const found = getRadioStationById(this.radioStationId);
    return found ? found.id : DEFAULT_RADIO_STATION_ID;
  }

  _isExternalRadioActive() {
    return this._getEffectiveStationId() !== DEFAULT_RADIO_STATION_ID;
  }

  /**
   * v5.104.0: per la TV del Karaoke in Cucina. Brano della Soundtrack in corso (file vero, anche Extended Cut)
   * e punto del brano letto dal lettore della Radio: pausa e salti compresi, niente secondo audio.
   */
  getKaraokeState() {
    const station = getRadioStationById(this._getEffectiveStationId());
    const audio = this._radioAudio;
    const isTrack = station?.type === 'track' && Boolean(audio) && Boolean(this._radioSrcLoaded);
    const musicOff = this.muted || !this.musicEnabled;
    return {
      unlocked: this.radioUnlocked,
      status: isTrack ? (musicOff && this.radioStatus === 'playing' ? 'paused' : this.radioStatus) : 'idle',
      track: isTrack ? { id: station.id, name: station.name, icon: station.icon, src: this._radioSrcLoaded } : null,
      time: isTrack && Number.isFinite(audio.currentTime) ? audio.currentTime : 0,
      duration: isTrack && Number.isFinite(audio.duration) ? audio.duration : 0,
      group: this.karaokeGroupLabel || '',
    };
  }

  getRadioInfo() {
    const effectiveId = this._getEffectiveStationId();
    const station = getRadioStationById(effectiveId);

    const isRetroPlaying = effectiveId === DEFAULT_RADIO_STATION_ID && Boolean(this._bgmTimer);
    const status =
      effectiveId === DEFAULT_RADIO_STATION_ID
        ? this.muted || !this.musicEnabled
          ? 'paused'
          : isRetroPlaying
            ? 'playing'
            : 'idle'
        : this.radioStatus;

    const isSeekableType = station?.type === 'track';
    const currentTime =
      isSeekableType && this._radioAudio && Number.isFinite(this._radioAudio.currentTime)
        ? this._radioAudio.currentTime
        : 0;
    const duration =
      isSeekableType && this._radioAudio && Number.isFinite(this._radioAudio.duration)
        ? this._radioAudio.duration
        : 0;

    return {
      unlocked: this.radioUnlocked,
      stationId: this.radioStationId,
      effectiveStationId: effectiveId,
      station,
      status,
      error: this.radioError,
      musicEnabled: this.musicEnabled,
      muted: this.muted,
      musicVolume: this.musicVolume,
      shuffle: this.radioShuffle,
      repeatMode: this.radioRepeatMode,
      radioBackground: this.radioBackground,
      blockedTracks: [...this.blockedRadioTracks],
      extendedTracks: [...this.extendedRadioTracks],
      canSeek: isSeekableType,
      currentTime,
      duration,
    };
  }

  _shouldPauseForHidden() {
    return document.hidden && !this.radioBackground;
  }

  setRadioUnlocked(unlocked) {
    const next = Boolean(unlocked);
    if (next === this.radioUnlocked) return;
    this.radioUnlocked = next;
    if (!next) {
      this._stopRadioAudio(true);
      if (!this.muted && this.musicEnabled && !this._shouldPauseForHidden() && this.ctx?.state === 'running') {
        this._startBgmLoop();
      }
    } else if (!this.muted && this.musicEnabled && !this._shouldPauseForHidden() && this.ctx?.state === 'running') {
      this._startMusicPlayback(false);
    }
    this._emitRadioChange();
  }

  _ensureRadioAudio() {
    if (this._radioAudio || typeof Audio === 'undefined') return this._radioAudio;
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, this.musicVolume * RADIO_MAX_VOLUME * this._radioDuckScale));

    audio.addEventListener('playing', () => {
      this.radioStatus = 'playing';
      this.radioError = '';
      this._emitRadioChange();
    });
    audio.addEventListener('waiting', () => {
      if (!audio.paused) {
        this.radioStatus = 'loading';
        this._emitRadioChange();
      }
    });
    audio.addEventListener('pause', () => {
      if (this.radioStatus !== 'error') {
        this.radioStatus = 'paused';
        this._emitRadioChange();
      }
    });
    audio.addEventListener('error', () => {
      if (!this._isExternalRadioActive()) return;
      this.radioStatus = 'error';
      this.radioError = 'Stazione non raggiungibile o bloccata dal browser. Prova un’altra stazione!';
      this._emitRadioChange();
    });
    audio.addEventListener('timeupdate', () => {
      this._emitRadioTime();
    });
    audio.addEventListener('seeked', () => {
      this._emitRadioTime();
    });
    audio.addEventListener('loadedmetadata', () => {
      if (this._pendingSeek !== null && Number.isFinite(audio.duration) && audio.duration > 0) {
        const target = Math.max(0, Math.min(audio.duration - 0.1, this._pendingSeek));
        this._pendingSeek = null;
        if (this._resumePoint && this._resumePoint.src === this._radioSrcLoaded) this._resumePoint = null; // ripresa fatta
        try {
          audio.currentTime = target;
        } catch {
          // ignore
        }
      }
      this._emitRadioTime();
      this._emitRadioChange();
    });
    audio.addEventListener('ended', () => {
      if (!this._isExternalRadioActive()) return;
      if (this._syncLock) return; // karaoke di gruppo: la canzone dopo la sceglie chi ha la stanza
      if (this.radioRepeatMode === 'one') {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      this.nextRadioTrack(true);
    });

    this._radioAudio = audio;
    return audio;
  }

  /** Scarica la traccia in un Blob URL locale: garantisce seek istantaneo anche senza HTTP 206 Range. */
  _resolveTrackBlobUrl(src) {
    if (this._trackBlobCache.has(src)) {
      const hit = this._trackBlobCache.get(src);
      this._trackBlobCache.delete(src);
      this._trackBlobCache.set(src, hit); // in fondo = usata da poco
      return Promise.resolve(hit);
    }
    // v5.108.1: se la stessa canzone si sta già scaricando, aspetta quel download (prima ogni clic ne partiva un altro)
    if (this._trackBlobPending.has(src)) return this._trackBlobPending.get(src);
    const p = this._downloadTrackBlob(src).finally(() => this._trackBlobPending.delete(src));
    this._trackBlobPending.set(src, p);
    return p;
  }

  async _downloadTrackBlob(src) {
    const res = await fetch(src, { credentials: 'same-origin' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    if (this._trackBlobCache.has(src)) return this._trackBlobCache.get(src);
    const url = URL.createObjectURL(blob);
    this._trackBlobCache.set(src, url);
    this._trimTrackBlobCache();
    return url;
  }

  /** v5.90.0: tiene in memoria al massimo TRACK_BLOB_CACHE_MAX canzoni (mai quelle che stanno suonando). */
  _trimTrackBlobCache() {
    if (this._trackBlobCache.size <= TRACK_BLOB_CACHE_MAX) return;
    const inUse = new Set([this._radioAudio?.src, this._quizAudio?.src].filter(Boolean));
    for (const [src, url] of this._trackBlobCache) {
      if (this._trackBlobCache.size <= TRACK_BLOB_CACHE_MAX) break;
      if (inUse.has(url)) continue;
      this._trackBlobCache.delete(src);
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
  }

  _syncRadioVolume() {
    if (!this._radioAudio) return;
    if (this.muted || !this.musicEnabled) {
      this._radioAudio.volume = 0;
    } else {
      this._radioAudio.volume = Math.max(
        0,
        Math.min(1, this.musicVolume * RADIO_MAX_VOLUME * this._radioDuckScale)
      );
    }
  }

  _stopRadioAudio(resetSrc = false) {
    this._radioLoadingSrc = ''; // un nuovo avvio può ripartire
    if (!this._radioAudio) return;
    try {
      this._radioAudio.pause();
      if (resetSrc) {
        this._radioAudio.removeAttribute('src');
        this._radioAudio.load();
        this._radioSrcLoaded = '';
      }
    } catch {
      // ignore
    }
    if (this.radioStatus !== 'error') {
      this.radioStatus = 'paused';
    }
  }

  /** v5.106.1: salva brano e secondo prima di ricaricare la pagina, così la canzone riprende da lì. */
  saveRadioResumePoint() {
    try {
      const audio = this._radioAudio;
      const st = getRadioStationById(this._getEffectiveStationId());
      if (!audio || st?.type !== 'track' || !this._radioSrcLoaded) return false;
      const time = Number(audio.currentTime);
      if (!Number.isFinite(time) || time < 1) return false;
      window.sessionStorage.setItem(RADIO_RESUME_KEY, JSON.stringify({ src: this._radioSrcLoaded, time, at: Date.now() }));
      return true;
    } catch {
      return false;
    }
  }

  /** v5.108.1: legge (e toglie da sessionStorage) il punto salvato prima del ricaricamento. */
  _readRadioResume() {
    try {
      const raw = window.sessionStorage.getItem(RADIO_RESUME_KEY);
      if (!raw) return null;
      window.sessionStorage.removeItem(RADIO_RESUME_KEY);
      const r = JSON.parse(raw);
      const time = Number(r?.time);
      if (Date.now() - (Number(r?.at) || 0) > RADIO_RESUME_MAX_AGE_MS) return null;
      return r?.src && Number.isFinite(time) && time > 0 ? { src: r.src, time } : null;
    } catch {
      return null;
    }
  }

  /** Secondo da cui riprendere targetSrc, o null. Resta valido finché la ripresa non è applicata (loadedmetadata). */
  _takeRadioResume(targetSrc) {
    const r = this._resumePoint;
    return r && r.src === targetSrc ? r.time : null;
  }

  _resolveStationSrc(st) {
    if (!st) return '';
    if (this._syncSrc && this._syncSrc.id === st.id) return this._syncSrc.src; // stesso file di chi ha la stanza
    if (st.extendedSrc && this.extendedRadioTracks.has(st.id)) return st.extendedSrc;
    return st.src || '';
  }

  _startRadioAudio(forceReload = false) {
    if (this.muted || !this.musicEnabled || this._shouldPauseForHidden() || !this._isExternalRadioActive()) {
      return;
    }
    const audio = this._ensureRadioAudio();
    if (!audio) return;

    const effectiveId = this._getEffectiveStationId();
    const st = getRadioStationById(effectiveId);
    const targetSrc = this._resolveStationSrc(st);
    const shouldLoop = st?.type === 'track' && this.radioRepeatMode === 'one' && !this._syncLock;

    if (!targetSrc) return;

    this.radioError = '';
    audio.loop = shouldLoop;
    this._syncRadioVolume();

    const playNow = () => {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (this.radioStatus === 'loading') {
            this.radioStatus = 'paused';
            this._emitRadioChange();
          }
        });
      }
    };

    // Ripresa da pausa sulla stessa traccia/stazione già caricata: non riparte da 0!
    if (!forceReload && this._radioSrcLoaded === targetSrc && audio.src) {
      playNow();
      return;
    }

    // v5.108.1: lo stesso brano si sta già scaricando (es. clic durante il caricamento): non ripartire da capo
    if (!forceReload && this._radioLoadingSrc === targetSrc) return;
    const seq = ++this._radioLoadSeq;
    this._radioLoadingSrc = '';
    this._pendingSeek = this._takeRadioResume(targetSrc);
    this.radioStatus = 'loading';
    this._emitRadioChange();

    if (st?.type === 'track') {
      const cached = this._trackBlobCache.get(targetSrc);
      if (cached) {
        this._radioSrcLoaded = targetSrc;
        audio.src = cached;
        audio.load();
        playNow();
        return;
      }
      // Metti in pausa l'eventuale brano precedente mentre scarichiamo il Blob locale
      try {
        audio.pause();
      } catch {
        // ignore
      }
      this._radioLoadingSrc = targetSrc;
      this._resolveTrackBlobUrl(targetSrc)
        .catch(() => targetSrc)
        .then((playableUrl) => {
          if (seq !== this._radioLoadSeq) return;
          this._radioLoadingSrc = '';
          if (this.muted || !this.musicEnabled || this._shouldPauseForHidden() || !this._isExternalRadioActive()) {
            this.radioStatus = 'paused';
            this._emitRadioChange();
            return;
          }
          this._radioSrcLoaded = targetSrc;
          audio.src = playableUrl;
          audio.load();
          playNow();
        });
      return;
    }

    this._radioSrcLoaded = targetSrc;
    audio.src = targetSrc;
    audio.load();
    playNow();
  }

  _startMusicPlayback(forceReload = false) {
    if (this.muted || !this.musicEnabled || this._shouldPauseForHidden()) {
      this._stopBgmLoop();
      this._stopRadioAudio(false);
      this._emitRadioChange();
      return;
    }
    if (this._isExternalRadioActive()) {
      this._stopBgmLoop();
      this._startRadioAudio(forceReload);
    } else {
      this._stopRadioAudio(true);
      this._startBgmLoop();
      this._emitRadioChange();
    }
  }

  selectRadioStation(stationId, { pushHistory = true, force = false } = {}) {
    this._userRadioAction();
    if (!force && !this.radioUnlocked && stationId !== DEFAULT_RADIO_STATION_ID) {
      return { ok: false, error: 'Compra prima la Radio Hi-Fi del Berò in Negozio!' };
    }
    const prevId = this._getEffectiveStationId();
    const st = getRadioStationById(stationId);
    const nextId = st ? st.id : DEFAULT_RADIO_STATION_ID;
    const isSameTrack = prevId === nextId && Boolean(this._radioSrcLoaded) && this._radioSrcLoaded === this._resolveStationSrc(st);

    if (pushHistory && prevId && prevId !== nextId) {
      this._radioHistory.push(prevId);
      if (this._radioHistory.length > 25) this._radioHistory.shift();
    }
    this.radioStationId = nextId;
    try {
      window.localStorage.setItem(RADIO_STATION_KEY, this.radioStationId);
    } catch {
      // ignore
    }

    this.radioError = '';
    if (this.muted) {
      this.muted = false;
      try {
        window.localStorage.setItem(MUTE_KEY, '0');
      } catch {
        // ignore
      }
    }
    if (!this.musicEnabled) {
      this.musicEnabled = true;
      try {
        window.localStorage.setItem(BGM_KEY, '1');
      } catch {
        // ignore
      }
    }

    this._unlock();
    this._startMusicPlayback(!isSameTrack);
    this._emitRadioChange();
    return { ok: true };
  }

  _getCurrentCycleList(forceTracks = false) {
    const tracks = getRadioTracks();
    if (forceTracks) return tracks;
    const curId = this._getEffectiveStationId();
    const cur = getRadioStationById(curId);
    if (cur?.category === 'online') {
      return RADIO_STATIONS.filter((s) => s.category === 'online');
    }
    return tracks;
  }

  replayRadioTrack() {
    this._userRadioAction();
    if (!this.radioUnlocked) return { ok: false };
    const effectiveId = this._getEffectiveStationId();
    if (this.muted) {
      this.muted = false;
      try {
        window.localStorage.setItem(MUTE_KEY, '0');
      } catch {
        // ignore
      }
    }
    if (!this.musicEnabled) {
      this.musicEnabled = true;
      try {
        window.localStorage.setItem(BGM_KEY, '1');
      } catch {
        // ignore
      }
    }
    if (effectiveId === DEFAULT_RADIO_STATION_ID) {
      this._bgmStep = 0;
      this._unlock();
      this._startMusicPlayback(false);
      this._emitRadioChange();
      return { ok: true };
    }
    const audio = this._ensureRadioAudio();
    const st = getRadioStationById(effectiveId);
    if (audio && st?.type === 'track' && this._radioSrcLoaded) {
      try {
        audio.currentTime = 0;
      } catch {
        // ignore
      }
      this._syncRadioVolume();
      this._emitRadioTime();
      audio.play().catch(() => {});
      this._emitRadioChange();
      return { ok: true };
    }
    this._startMusicPlayback(true);
    this._emitRadioChange();
    return { ok: true };
  }

  setBlockedRadioTracks(ids = []) {
    const next = new Set(Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : []);
    if (next.size === this.blockedRadioTracks.size && [...next].every((x) => this.blockedRadioTracks.has(x))) {
      return;
    }
    this.blockedRadioTracks = next;
    this._emitRadioChange();
  }

  isRadioTrackBlocked(id) {
    return Boolean(id && this.blockedRadioTracks.has(id));
  }

  setExtendedRadioTracks(ids = []) {
    const next = new Set(Array.isArray(ids) ? ids.filter((x) => typeof x === 'string') : []);
    if (next.size === this.extendedRadioTracks.size && [...next].every((x) => this.extendedRadioTracks.has(x))) {
      return;
    }
    this.extendedRadioTracks = next;
    // Se sta suonando proprio una traccia di cui è cambiata la versione (Normale <-> Extended Cut), ricaricala!
    const curSt = getRadioStationById(this._getEffectiveStationId());
    if (curSt?.extendedSrc && this._radioSrcLoaded && this._radioSrcLoaded !== this._resolveStationSrc(curSt)) {
      if (!this.muted && this.musicEnabled && !this._shouldPauseForHidden() && this.radioUnlocked) {
        this._startRadioAudio(true);
      } else {
        this._radioSrcLoaded = '';
      }
    }
    this._emitRadioChange();
  }

  nextRadioTrack(fromAutoEnd = false) {
    if (!fromAutoEnd) this._userRadioAction();
    if (!this.radioUnlocked) return { ok: false };
    const list = this._getCurrentCycleList(fromAutoEnd);
    if (list.length === 0) return { ok: false };
    const curId = this._getEffectiveStationId();
    const curIdx = list.findIndex((s) => s.id === curId);

    const isAllowed = (s) => s.category !== 'tracks' || !this.blockedRadioTracks.has(s.id);
    const allowed = list.filter(isAllowed);
    if (allowed.length === 0) {
      if (fromAutoEnd && this.musicEnabled) {
        this.toggleMusic();
      }
      return { ok: false, allBlocked: true };
    }

    let nextItem = null;
    if (this.radioShuffle) {
      const pool = allowed.filter((s) => s.id !== curId);
      nextItem = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : allowed[0];
    } else {
      for (let step = 1; step <= list.length; step += 1) {
        const candidate = list[(Math.max(0, curIdx) + step) % list.length];
        if (isAllowed(candidate)) {
          nextItem = candidate;
          break;
        }
      }
      if (!nextItem) nextItem = allowed[0];
    }
    return this.selectRadioStation(nextItem.id, { pushHistory: true });
  }

  prevRadioTrack() {
    this._userRadioAction();
    if (!this.radioUnlocked) return { ok: false };
    const curId = this._getEffectiveStationId();
    const st = getRadioStationById(curId);

    // Comportamento standard player: se il brano è oltre i 3 secondi, torna a 0:00
    if (
      this._radioAudio &&
      st?.type === 'track' &&
      Number.isFinite(this._radioAudio.currentTime) &&
      this._radioAudio.currentTime > 3.2
    ) {
      return this.replayRadioTrack();
    }

    const isAllowed = (s) => s.category !== 'tracks' || !this.blockedRadioTracks.has(s.id);

    // Se in modalità Shuffle c'è cronologia, torna al brano precedente ascoltato (saltando quelli bloccati)
    if (this.radioShuffle && this._radioHistory.length > 0) {
      while (this._radioHistory.length > 0) {
        const prevId = this._radioHistory.pop();
        const prevSt = getRadioStationById(prevId);
        if (prevId && prevId !== curId && prevSt && isAllowed(prevSt)) {
          return this.selectRadioStation(prevId, { pushHistory: false });
        }
      }
    }

    const list = this._getCurrentCycleList(false);
    if (list.length === 0) return { ok: false };
    const curIdx = list.findIndex((s) => s.id === curId);
    for (let step = 1; step <= list.length; step += 1) {
      const candidate = list[(Math.max(0, curIdx) - step + list.length) % list.length];
      if (isAllowed(candidate)) {
        return this.selectRadioStation(candidate.id, { pushHistory: false });
      }
    }
    return { ok: false, allBlocked: true };
  }

  toggleRadioShuffle() {
    this.radioShuffle = !this.radioShuffle;
    try {
      window.localStorage.setItem(RADIO_SHUFFLE_KEY, this.radioShuffle ? '1' : '0');
    } catch {
      // ignore
    }
    this._emitRadioChange();
    return this.radioShuffle;
  }

  toggleRadioBackground() {
    this.radioBackground = !this.radioBackground;
    try {
      window.localStorage.setItem(RADIO_BG_KEY, this.radioBackground ? '1' : '0');
    } catch {
      // ignore
    }
    this._emitRadioChange();
    return this.radioBackground;
  }

  toggleRadioRepeatMode() {
    this.radioRepeatMode = this.radioRepeatMode === 'one' ? 'playlist' : 'one';
    try {
      window.localStorage.setItem(RADIO_REPEAT_KEY, this.radioRepeatMode);
    } catch {
      // ignore
    }
    if (this._radioAudio) {
      const curId = this._getEffectiveStationId();
      const st = getRadioStationById(curId);
      this._radioAudio.loop = st?.type === 'track' && this.radioRepeatMode === 'one';
    }
    this._emitRadioChange();
    return this.radioRepeatMode;
  }

  seekRadioTrack(seconds) {
    this._userRadioAction();
    const req = Math.max(0, Number(seconds) || 0);
    if (!this._radioAudio) {
      this._pendingSeek = req;
      return;
    }
    const dur = this._radioAudio.duration;
    if (!Number.isFinite(dur) || dur <= 0) {
      this._pendingSeek = req;
      return;
    }
    const target = Math.max(0, Math.min(dur - 0.1, req));
    this._pendingSeek = null;
    try {
      this._radioAudio.currentTime = target;
    } catch {
      // ignore
    }
    this._emitRadioTime();
  }

  _userRadioAction() {
    if (this._syncLock && !this._syncApplying) this.onUserRadioAction?.();
  }

  /** v5.115.0: entra o esce dal karaoke di un altro giocatore. */
  setKaraokeLock(on) {
    this._syncLock = Boolean(on);
    if (!this._syncLock) {
      this._syncSrc = null;
      this.karaokeGroupLabel = '';
    }
    if (this._radioAudio) {
      this._radioAudio.playbackRate = 1;
      if (this._syncLock) this._radioAudio.loop = false;
    }
  }

  /** Brano di chi ha la stanza (stesso file, anche Extended Cut) dal secondo time. */
  playSyncedTrack(stationId, src, time) {
    this._syncApplying = true;
    try {
      const wasLoaded = this._radioSrcLoaded === src && Boolean(this._radioAudio?.src);
      this._syncSrc = { id: stationId, src };
      const res = this.selectRadioStation(stationId, { pushHistory: false });
      if (res?.ok !== false && !wasLoaded) this._pendingSeek = Math.max(0, time);
      return res;
    } finally {
      this._syncApplying = false;
    }
  }

  /** Lettore e file caricato, per correggere lo scarto. null se il brano non è pronto. */
  getSyncAudio() {
    const audio = this._radioAudio;
    if (!audio || !this._radioSrcLoaded || this._radioLoadingSrc) return null;
    return { audio, src: this._radioSrcLoaded, ready: audio.readyState >= 2 && Number.isFinite(audio.duration) };
  }

  /** Pausa e ripresa decise da chi ha la stanza (non toccano la preferenza Musica accesa/spenta). */
  setSyncPaused(paused) {
    const audio = this._radioAudio;
    if (!audio) return;
    if (paused) {
      if (!audio.paused) audio.pause();
      return;
    }
    if (audio.paused && !this.muted && this.musicEnabled && !this._shouldPauseForHidden()) {
      audio.play().catch(() => {});
    }
  }

  setOthersVolume(vol) {
    this.othersVolume = Math.max(0, Math.min(1, Number(vol) || 0));
    try {
      window.localStorage.setItem(OTHERS_VOL_KEY, this.othersVolume.toFixed(2));
    } catch {
      // ignore
    }
  }

  /** Suona un effetto degli altri giocatori al volume scelto per loro. */
  playFromOthers(play) {
    if (this.othersVolume <= 0.001) return;
    this._toneScale = this.othersVolume;
    try {
      play();
    } finally {
      this._toneScale = 1;
    }
  }

  setMusicVolume(vol, { silent = false } = {}) {
    const v = Math.max(0, Math.min(1, Math.round((Number(vol) || 0) * 100) / 100));
    this.musicVolume = v;
    try {
      window.localStorage.setItem(BGM_VOL_KEY, v.toFixed(2));
    } catch {
      // ignore
    }
    if (this._bgmMasterGain && this.ctx) {
      this._bgmMasterGain.gain.setTargetAtTime(BGM_MAX_GAIN * v, this.ctx.currentTime, 0.025);
    }
    this._syncRadioVolume();
    if (!silent) this._emitRadioChange();
  }

  init() {
    window.addEventListener('pointerdown', this._unlockHandler, { passive: true });
    window.addEventListener('keydown', this._unlockHandler, { passive: true });
    document.addEventListener('visibilitychange', this._visHandler);
  }

  _onVisibilityChange() {
    if (document.hidden) {
      if (this.radioBackground) return;
      this._stopBgmLoop();
      this._stopRadioAudio(false);
    } else if (!this.muted && this.musicEnabled) {
      if (this._isExternalRadioActive()) {
        if (!this._radioAudio || this._radioAudio.paused) {
          this._startRadioAudio(false);
        }
      } else if (this.ctx?.state === 'running' && !this._bgmTimer) {
        this._startBgmLoop();
      }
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
    master.gain.value = BGM_MAX_GAIN * this.musicVolume;

    hp.connect(lp);
    lp.connect(master);
    master.connect(this.ctx.destination);
    this._bgmBus = hp;
    this._bgmMasterGain = master;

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
    const ensureMusicStarted = () => {
      if (this.muted || !this.musicEnabled || this._shouldPauseForHidden()) return;
      if (this._isExternalRadioActive()) {
        if (!this._radioAudio || this._radioAudio.paused) {
          this._startRadioAudio(false);
        }
      } else if (!this._bgmTimer) {
        this._startBgmLoop();
      }
    };
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().then(ensureMusicStarted).catch(() => {});
    } else if (this.ctx && this.ctx.state === 'running') {
      ensureMusicStarted();
    } else if (this._isExternalRadioActive()) {
      ensureMusicStarted();
    }
  }

  _startBgmLoop() {
    if (this._bgmTimer || this.muted || !this.musicEnabled || !this.ctx) return;
    this._ensureBgmBus();
    const stepMs = 260; // 1152 step * 260ms = 299.5 secondi (5 minuti precisi!)
    this._bgmTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || this._shouldPauseForHidden() || !this.ctx || this.ctx.state !== 'running') {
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
    const movIdx = Math.floor(suiteStep / STEPS_PER_MOVEMENT);
    const mov = SUITE_PROGRAM[movIdx] || SUITE_PROGRAM[0];
    const theme = THEMES[mov.theme];
    const step = suiteStep % STEPS_PER_MOVEMENT;
    const bar = Math.floor(step / 4);
    const beatInBar = step % 4;

    // 1. Melodia principale con articolazione (legato / staccato da varietà)
    const melMidi = theme.melody[step];
    if (melMidi > 0) {
      const freq = midiToHz(melMidi);
      const isVeryHigh = melMidi >= 80;
      const isLong = theme.melody[(step + 1) % STEPS_PER_MOVEMENT] === 0;
      const dur = mov.staccato ? (isLong ? 0.24 : 0.14) : isLong ? 0.4 : 0.22;
      const mainGain = isVeryHigh ? 0.072 : 0.112;
      this._bgmNote(freq, dur, mov.wave, mainGain);
      this._bgmNote(freq * 1.0025, dur * 0.9, 'sine', mainGain * 0.4);
    }

    // 1b. Seconda voce di armonia nei movimenti orchestrati
    if (mov.harm && theme.harmony) {
      const harmMidi = theme.harmony[step];
      if (harmMidi > 0) {
        this._bgmNote(midiToHz(harmMidi), 0.3, 'triangle', 0.052);
      }
    }

    // 2. Basso "um-pa" morbido sui tempi forti (0 e 2)
    const bassPair = theme.bass[bar];
    if (beatInBar === 0) {
      this._bgmNote(midiToHz(bassPair[0]), 0.19, 'sine', mov.bassGain);
    } else if (beatInBar === 2) {
      this._bgmNote(midiToHz(bassPair[1]), 0.19, 'sine', mov.bassGain * 0.8);
    }

    // 3. Accordi sul levare (1 e 3) + spazzolina da marcetta
    if (beatInBar === 1 || beatInBar === 3) {
      const chord = theme.chords[bar];
      this._bgmNote(midiToHz(chord[0]), 0.11, 'triangle', 0.048);
      this._bgmNote(midiToHz(chord[1]), 0.11, 'triangle', 0.04);
      if (mov.brush > 0) {
        this._bgmBrush(mov.brush);
      }
    }

    // 4. Rullatina delicata di raccordo ogni 4 battute
    if ((bar === 3 || bar === 7 || bar === 11 || bar === 15) && beatInBar === 3 && mov.brush >= 0.03) {
      this._bgmBrush(mov.brush * 0.85, 0.08);
      this._bgmBrush(mov.brush * 1.05, 0.16);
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
      this._stopRadioAudio(false);
    } else {
      this._unlock();
      if (this.musicEnabled) this._startMusicPlayback(false);
      this.playClick();
    }
    this._syncRadioVolume();
    this._emitRadioChange();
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
      this._stopRadioAudio(false);
    } else if (!this.muted) {
      this._unlock();
      this._startMusicPlayback(false);
    }
    this._syncRadioVolume();
    this._emitRadioChange();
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
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak * this._toneScale), now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this._tone(620, 0, 0.06, 'triangle', 0.08);
  }

  // === Commando Versilia (v5.60.0): colpi fatti di rumore filtrato, niente file audio ===
  _noise(duration, cutoff, gainPeak, startOffset = 0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + startOffset;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0002, gainPeak * this._toneScale), now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /** Sparo: heavy = fucile a pompa / precisione (più basso e lungo). */
  playGunshot(heavy = false) {
    this._noise(heavy ? 0.32 : 0.14, heavy ? 1400 : 2600, heavy ? 0.5 : 0.32);
    this._tone(heavy ? 70 : 120, 0, heavy ? 0.2 : 0.09, 'sine', heavy ? 0.22 : 0.12);
  }

  playHitMarker() {
    this._tone(1900, 0, 0.04, 'square', 0.05);
  }

  playHurt() {
    this._noise(0.18, 500, 0.3);
    this._tone(160, 0, 0.16, 'sawtooth', 0.06);
  }

  playReload() {
    this._tone(900, 0, 0.04, 'square', 0.05);
    this._tone(600, 0.22, 0.05, 'square', 0.06);
  }

  playPickup() {
    this._tone(880, 0, 0.08, 'triangle', 0.1);
    this._tone(1320, 0.08, 0.12, 'triangle', 0.1);
  }

  playRouletteTick() {
    // Breve ticchettio secco stile pallina d'avorio sui divisori della roulette
    this._tone(1480 + Math.random() * 240, 0, 0.028, 'triangle', 0.055);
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

  // === Vincite a livelli (v5.63.0): strati che si aggiungono al suono di vincita del gioco ===
  /** Monete che tintinnano: note alte brevi a caso. */
  _coinShimmer(start, count, gain = 0.05) {
    for (let i = 0; i < count; i += 1) {
      const f = 1800 + Math.random() * 1600;
      this._tone(f, start + i * 0.045 + Math.random() * 0.02, 0.09, 'triangle', gain);
    }
  }

  /** Colpo di basso che scende. */
  _bassHit(start, gain = 0.22) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime + start;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.35);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * this._toneScale), now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  /** Accordo tenuto (più note insieme). */
  _chord(freqs, start, duration, type = 'triangle', gain = 0.06) {
    freqs.forEach((f) => this._tone(f, start, duration, type, gain));
  }

  playWinTier(tier) {
    if (tier === 'big') {
      this._chord([659.25, 830.61, 987.77], 0, 0.42, 'triangle', 0.07);
      this._coinShimmer(0.08, 7, 0.045);
    } else if (tier === 'huge') {
      this._bassHit(0, 0.24);
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => this._tone(n, 0.05 + i * 0.06, 0.32, 'square', 0.045));
      this._chord([523.25, 659.25, 783.99, 1046.5], 0.38, 0.8, 'triangle', 0.06);
      this._coinShimmer(0.2, 14, 0.045);
    } else if (tier === 'legend') {
      this._bassHit(0, 0.28);
      this._bassHit(0.62, 0.22);
      const fan = [
        [[392.0, 493.88, 587.33], 0.0, 0.3],
        [[392.0, 493.88, 587.33], 0.3, 0.16],
        [[523.25, 659.25, 783.99], 0.48, 0.5],
        [[587.33, 739.99, 880.0], 1.0, 0.3],
        [[783.99, 987.77, 1174.66, 1567.98], 1.32, 1.1],
      ];
      fan.forEach(([fs, t, d]) => this._chord(fs, t, d, 'sawtooth', 0.035));
      fan.forEach(([fs, t, d]) => this._chord(fs, t, d, 'triangle', 0.05));
      this._coinShimmer(0.5, 26, 0.04);
    }
  }

  /** Serie 🔥 che cresce di gradino. */
  playStreakUp(level) {
    const base = [0, 880, 988, 1175, 1397][Math.max(0, Math.min(4, level))] || 880;
    this._tone(base, 0, 0.12, 'triangle', 0.06);
    this._tone(base * 1.5, 0.07, 0.16, 'triangle', 0.05);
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

  playMissionPassed() {
    // Jingle caldo ascendente stile "Mission Passed! Respect +"
    const seq = [
      [392.0, 0.0, 0.16],
      [493.88, 0.14, 0.16],
      [587.33, 0.28, 0.18],
      [783.99, 0.44, 0.45],
      [987.77, 0.44, 0.45],
    ];
    for (const [f, off, dur] of seq) {
      this._tone(f, off, dur, 'triangle', 0.12);
    }
  }

  playHonk() {
    // Doppio clacson auto/scooter (bip-bip!)
    this._tone(420, 0, 0.13, 'sawtooth', 0.08);
    this._tone(525, 0, 0.13, 'sawtooth', 0.07);
    this._tone(420, 0.18, 0.2, 'sawtooth', 0.08);
    this._tone(525, 0.18, 0.2, 'sawtooth', 0.07);
  }

  playWhistle() {
    // Fischio d'arbitro vibrante per calcio d'inizio / fine partita Juventus
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2750, now);
    lfo.frequency.setValueAtTime(36, now);
    lfoGain.gain.setValueAtTime(95, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.setValueAtTime(0.085, now + 0.34);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.48);
    lfo.stop(now + 0.48);
  }

  playRankUp() {
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((n, idx) => this._tone(n, idx * 0.065, 0.24, 'triangle', 0.12));
  }

  playRankDown() {
    this._tone(349.23, 0, 0.15, 'sawtooth', 0.075);
    this._tone(311.13, 0.15, 0.16, 'sawtooth', 0.075);
    this._tone(261.63, 0.31, 0.3, 'sawtooth', 0.085);
  }

  /**
   * Fanfara corale-sinfonica "THE CHAMPIOOONS!"
   * Ispirata a Zadok the Priest (Handel 1727) / UEFA Champions League Anthem (Tony Britten 1992)
   * in Re Maggiore con arpeggio d'archi barocco, coro a 4 voci, ottoni e timpani.
   */
  /**
   * Voce registrata (v5.45.4): suona un MP3 una volta e intanto abbassa musica e radio. Segue il
   * muto del gioco e, dalla v5.45.6, la barra della musica, allineata in dB alle canzoni.
   */
  playVoiceClip(url, { rmsDb = RADIO_SONGS_RMS_DB } = {}) {
    if (this.muted || typeof Audio === 'undefined') return;
    const matchGain = Math.pow(10, (RADIO_SONGS_RMS_DB + VOICE_HEADROOM_DB - rmsDb) / 20);
    const volume = this.musicVolume * RADIO_MAX_VOLUME * matchGain;
    if (volume <= 0.001) return;
    try {
      this._voiceAudio?.pause();
      const audio = new Audio(url);
      audio.volume = Math.max(0, Math.min(1, volume));
      this._voiceAudio = audio;
      const restore = () => {
        if (this._voiceAudio !== audio) return;
        this._voiceAudio = null;
        if (this._bgmMasterGain && this.ctx) {
          const now = this.ctx.currentTime;
          const targetVol = this.musicEnabled ? BGM_MAX_GAIN * this.musicVolume : 0.0001;
          this._bgmMasterGain.gain.cancelScheduledValues(now);
          this._bgmMasterGain.gain.setValueAtTime(this._bgmMasterGain.gain.value, now);
          this._bgmMasterGain.gain.linearRampToValueAtTime(targetVol, now + 0.5);
        }
        if (this._radioDuckScale !== 1) {
          this._radioDuckScale = 1;
          this._syncRadioVolume();
        }
      };
      audio.addEventListener('ended', restore);
      audio.addEventListener('error', restore);
      if (this._bgmMasterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this._bgmMasterGain.gain.cancelScheduledValues(now);
        this._bgmMasterGain.gain.setValueAtTime(this._bgmMasterGain.gain.value, now);
        this._bgmMasterGain.gain.linearRampToValueAtTime(0.012, now + 0.25);
      }
      if (this._radioAudio && !this._radioAudio.paused) {
        this._radioDuckScale = 0.2;
        this._syncRadioVolume();
      }
      audio.play()?.catch?.(restore);
    } catch {
      /* niente audio: pazienza */
    }
  }

  // ===== v5.88.0: spezzoni delle canzoni per Saraberò =====
  /** Abbassa musica e Radio mentre il quiz è aperto (on) e le rimette (off). */
  setQuizDuck(on) {
    this._quizDuck = Boolean(on);
    if (this._bgmMasterGain && this.ctx) {
      const now = this.ctx.currentTime;
      const target = on ? 0.0001 : this.musicEnabled ? BGM_MAX_GAIN * this.musicVolume : 0.0001;
      this._bgmMasterGain.gain.cancelScheduledValues(now);
      this._bgmMasterGain.gain.setValueAtTime(this._bgmMasterGain.gain.value, now);
      this._bgmMasterGain.gain.linearRampToValueAtTime(target, now + 0.3);
    }
    this._radioDuckScale = on ? 0 : 1;
    this._syncRadioVolume();
    if (!on) this.stopQuizClip();
  }

  isAudioMuted() {
    return Boolean(this.muted);
  }

  /** Scarica (in cache) la canzone: serve per partire da un punto a metà. */
  prepareQuizTrack(src) {
    return this._resolveTrackBlobUrl(src).catch(() => src);
  }

  /**
   * Suona un pezzo di canzone: start = frazione (0–1) della durata, seconds = quanto dura (0 = finché non lo fermi).
   * Restituisce una Promise che si risolve quando il pezzo parte (true) o non può partire (false).
   */
  /** Secondo in cui la canzone comincia davvero a suonare (salta il silenzio iniziale). */
  async findQuizSoundStart(src) {
    if (!this._quizLeadCache) this._quizLeadCache = new Map();
    if (this._quizLeadCache.has(src)) return this._quizLeadCache.get(src);
    let lead = 0;
    try {
      const url = await this.prepareQuizTrack(src);
      // v5.90.0: basta l’inizio della canzone (decodificarla tutta occupava ~100 MB di RAM)
      const blob = await (await fetch(url)).blob();
      const head = new Uint8Array(await blob.slice(0, 10).arrayBuffer());
      const tag = head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33 ? 10 + ((head[6] << 21) | (head[7] << 14) | (head[8] << 7) | head[9]) : 0;
      const data = await blob.slice(0, tag + 700_000).arrayBuffer();
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!this._decodeCtx && Ctx) this._decodeCtx = new Ctx();
      const buf = await new Promise((res, rej) => this._decodeCtx.decodeAudioData(data, res, rej));
      const ch = buf.getChannelData(0);
      const limit = Math.min(ch.length, buf.sampleRate * 20);
      for (let i = 0; i < limit; i += 32) {
        if (Math.abs(ch[i]) > 0.04) {
          lead = Math.max(0, i / buf.sampleRate - 0.02);
          break;
        }
      }
    } catch {
      lead = 0;
    }
    this._quizLeadCache.set(src, lead);
    return lead;
  }

  async playQuizClip(src, { start = 0, startSec = 0, seconds = 0 } = {}) {
    this.stopQuizClip();
    const token = (this._quizToken = (this._quizToken || 0) + 1);
    if (this.muted || typeof Audio === 'undefined') return false;
    const url = start > 0 || startSec > 0 ? await this.prepareQuizTrack(src) : this._trackBlobCache.get(src) || src;
    if (token !== this._quizToken) return false;
    const audio = new Audio(url);
    audio.preload = 'auto';
    audio.volume = Math.max(0, Math.min(1, Math.max(0.3, this.musicVolume) * RADIO_MAX_VOLUME));
    this._quizAudio = audio;
    if (start > 0 || startSec > 0) {
      await new Promise((res) => {
        if (audio.readyState >= 1) return res();
        audio.addEventListener('loadedmetadata', res, { once: true });
        audio.addEventListener('error', res, { once: true });
        setTimeout(res, 4000);
      });
      if (token !== this._quizToken) return false;
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (startSec > 0) audio.currentTime = startSec;
      else if (dur > 0) audio.currentTime = Math.max(0, Math.min(dur - 2, dur * start));
    }
    try {
      await audio.play();
    } catch {
      return false;
    }
    if (token !== this._quizToken) {
      audio.pause();
      return false;
    }
    if (seconds > 0) {
      this._quizTimer = setTimeout(() => {
        if (this._quizAudio === audio) this.stopQuizClip();
      }, seconds * 1000);
    }
    return true;
  }

  stopQuizClip() {
    this._quizToken = (this._quizToken || 0) + 1;
    clearTimeout(this._quizTimer);
    if (this._quizAudio) {
      try {
        this._quizAudio.pause();
      } catch {
        /* niente */
      }
      this._quizAudio = null;
    }
  }

  /** Il Berò e il suo abbonamento all'INPS: all'inizio di malattia e infortunio. */
  playInpsVoice() {
    this.playVoiceClip(VOICE_CLIPS.inps.url, { rmsDb: VOICE_CLIPS.inps.rmsDb });
  }

  playChampionsAnthem() {
    if (!this._ready()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime + 0.04;

    // Abbassa temporaneamente la BGM / Radio per far risaltare l'inno da stadio
    if (this._bgmMasterGain) {
      const targetVol = this.musicEnabled ? BGM_MAX_GAIN * this.musicVolume : 0.0001;
      this._bgmMasterGain.gain.cancelScheduledValues(now);
      this._bgmMasterGain.gain.setValueAtTime(this._bgmMasterGain.gain.value, now);
      this._bgmMasterGain.gain.linearRampToValueAtTime(0.012, now + 0.18);
      this._bgmMasterGain.gain.setValueAtTime(0.012, now + 5.7);
      this._bgmMasterGain.gain.linearRampToValueAtTime(targetVol, now + 6.4);
    }
    if (this._radioAudio && !this._radioAudio.paused) {
      if (this._radioDuckTimer) clearTimeout(this._radioDuckTimer);
      this._radioDuckScale = 0.12;
      this._syncRadioVolume();
      this._radioDuckTimer = window.setTimeout(() => {
        this._radioDuckScale = 1;
        this._syncRadioVolume();
        this._radioDuckTimer = null;
      }, 6200);
    }

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, now);
    master.connect(ctx.destination);

    // 1) Preludio barocco d'archi in Re Maggiore (Zadok the Priest)
    const arpeggio = [
      62, 66, 69, 74, 66, 69, 74, 78,
      69, 74, 78, 81, 74, 78, 81, 86,
    ];
    arpeggio.forEach((midi, idx) => {
      const t = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToHz(midi), t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600 + idx * 90, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032 + idx * 0.0025, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(filter);
      filter.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.26);
    });

    // Helper per accordi corali + ottoni ("THE CHAMPIOOONS!")
    const playChoirChord = (midis, startOff, dur, peak = 0.095, bright = 1450) => {
      const t0 = now + startOff;
      const chordBus = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      const formant = ctx.createBiquadFilter();

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(bright, t0);
      lp.frequency.linearRampToValueAtTime(bright * 1.25, t0 + dur * 0.6);
      lp.Q.value = 1.2;

      // Formante vocale stile coro ("AAAH / OOOH")
      formant.type = 'peaking';
      formant.frequency.setValueAtTime(860, t0);
      formant.Q.value = 2.4;
      formant.gain.value = 5.5;

      chordBus.gain.setValueAtTime(0.0001, t0);
      chordBus.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.11, dur * 0.25));
      chordBus.gain.setValueAtTime(peak * 0.92, t0 + dur * 0.78);
      chordBus.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      chordBus.connect(lp);
      lp.connect(formant);
      formant.connect(master);

      midis.forEach((m, i) => {
        const baseFreq = midiToHz(m);
        // Due voci leggermente detunate per effetto coro sinfonico
        for (const detune of [-5, 5]) {
          const osc = ctx.createOscillator();
          osc.type = i === 0 ? 'triangle' : 'sawtooth';
          osc.frequency.setValueAtTime(baseFreq, t0);
          osc.detune.setValueAtTime(detune, t0);
          osc.connect(chordBus);
          osc.start(t0);
          osc.stop(t0 + dur + 0.04);
        }
      });
    };

    // Helper timpani orchestrali
    const playTimpani = (midi, startOff, dur = 0.45, vol = 0.22) => {
      const t0 = now + startOff;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const f = midiToHz(midi);
      osc.frequency.setValueAtTime(f * 1.18, t0);
      osc.frequency.exponentialRampToValueAtTime(f, t0 + 0.06);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    };

    // 2) Climax corale "Die Meister... Die Besten... THE CHAMPIOOONS!"
    // "THE..." (A4 -> B4 -> C#5)
    playChoirChord([45, 57, 64, 69], 1.42, 0.34, 0.075, 1300); // A major
    playTimpani(45, 1.42, 0.28, 0.16);
    playChoirChord([47, 59, 66, 71], 1.76, 0.34, 0.082, 1450); // B minor
    playChoirChord([45, 57, 64, 73], 2.1, 0.36, 0.09, 1600);   // A/C#

    // "CHAM-" (D5 pieno maestoso!)
    playChoirChord([38, 50, 57, 62, 66, 74], 2.48, 0.72, 0.11, 1850); // D major
    playTimpani(38, 2.48, 0.5, 0.24);

    // "-PI-" (E5 -> F#5)
    playChoirChord([45, 57, 64, 69, 76], 3.22, 0.44, 0.105, 1950); // A major
    playChoirChord([47, 54, 62, 66, 78], 3.68, 0.46, 0.11, 2100);  // Bm / D

    // "-OOO-" (G5 trionfale)
    playChoirChord([43, 55, 59, 67, 71, 79], 4.16, 0.56, 0.115, 2200); // G major
    playTimpani(43, 4.16, 0.45, 0.22);

    // "-OOONS!!!" (A5 -> D major finale con ottoni e timpani!)
    playChoirChord([38, 50, 57, 62, 66, 69, 74, 81], 4.74, 1.45, 0.125, 2600);
    playTimpani(38, 4.74, 0.7, 0.28);
    playTimpani(45, 5.12, 0.35, 0.18);
    playTimpani(38, 5.45, 0.85, 0.26);
  }

  playAchievementUnlock() {
    if (!this._ready()) return;
    // Chime delicato e morbido stile Steam Achievement Unlock (volume basso e mai invasivo)
    const now = this.ctx.currentTime;
    const notes = [
      { freq: 587.33, t: 0.0, dur: 0.2, gain: 0.042 },   // D5
      { freq: 880.0, t: 0.08, dur: 0.25, gain: 0.048 },  // A5
      { freq: 1174.66, t: 0.16, dur: 0.45, gain: 0.052 }, // D6
      { freq: 1479.98, t: 0.23, dur: 0.42, gain: 0.03 }, // F#6 shimmer
    ];
    for (const n of notes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.t);
      g.gain.setValueAtTime(0.0001, now + n.t);
      g.gain.exponentialRampToValueAtTime(n.gain, now + n.t + 0.022);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.dur);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now + n.t);
      osc.stop(now + n.t + n.dur + 0.04);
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
    this._stopRadioAudio(true);
    if (this._radioDuckTimer) {
      clearTimeout(this._radioDuckTimer);
      this._radioDuckTimer = null;
    }
    for (const url of this._trackBlobCache.values()) {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // ignore
      }
    }
    this._trackBlobCache.clear();
    this._radioListeners.clear();
    this._radioTimeListeners.clear();
    this._radioHistory.length = 0;
    window.removeEventListener('pointerdown', this._unlockHandler);
    window.removeEventListener('keydown', this._unlockHandler);
    document.removeEventListener('visibilitychange', this._visHandler);
    if (this.ctx && typeof this.ctx.close === 'function') {
      this.ctx.close().catch(() => {});
    }
    this.ctx = null;
    this._bgmBus = null;
    this._bgmMasterGain = null;
  }
}

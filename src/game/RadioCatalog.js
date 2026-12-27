import SOUNDTRACK_TRACKS from './data/soundtrack.json';

export const RADIO_ITEM = {
  id: 'radio_hi_fi',
  name: 'Radio Hi-Fi del Berò',
  icon: '📻',
  price: 450,
  bonusPct: 3,
  description:
    `Radio 3D in Camera + App Radio sullo Smartphone: Soundtrack Casinò Berò (${SOUNDTRACK_TRACKS.length} brani) con Replay, Skip, Next & Shuffle, 6 stazioni online live o MP3 dal tuo dispositivo! +3% vincite menù.`,
};

export const DEFAULT_RADIO_STATION_ID = 'retro30';

/**
 * Catalogo stazioni e tracce della Radio del Berò.
 * Le canzoni della Soundtrack stanno in `src/game/data/soundtrack.json`: per aggiungerne
 * di nuove metti gli MP3 in `canzoni-nuove/` e lancia `tools\pubblica-canzoni.ps1`.
 */
export const RADIO_STATIONS = [
  // === 1. SOUNDTRACK CASINÒ BERÒ (da src/game/data/soundtrack.json) ===
  ...SOUNDTRACK_TRACKS.map((t) => ({ ...t, category: 'tracks', type: 'track' })),

  // === 2. STAZIONI RADIO ONLINE PUBBLICHE (LIVE STREAM HTTPS) ===
  {
    id: 'somafm_illstreet',
    category: 'online',
    type: 'stream',
    icon: '🍸',
    name: 'SomaFM · Illinois Street Lounge',
    subtitle: 'Lounge, Swing & Retro Bar (Live Online)',
    src: 'https://ice1.somafm.com/illstreet-128-mp3',
  },
  {
    id: 'somafm_groovesalad',
    category: 'online',
    type: 'stream',
    icon: '🌿',
    name: 'SomaFM · Groove Salad',
    subtitle: 'Chillout & Ambient Relax (Live Online)',
    src: 'https://ice1.somafm.com/groovesalad-128-mp3',
  },
  {
    id: 'somafm_defcon',
    category: 'online',
    type: 'stream',
    icon: '💻',
    name: 'SomaFM · DEF CON Radio',
    subtitle: 'Electro & Synth da Gaming (Live Online)',
    src: 'https://ice1.somafm.com/defcon-128-mp3',
  },
  {
    id: 'somafm_lush',
    category: 'online',
    type: 'stream',
    icon: '🌙',
    name: 'SomaFM · Lush',
    subtitle: 'Soft Electronic & Vocal Chill (Live Online)',
    src: 'https://ice1.somafm.com/lush-128-mp3',
  },
  {
    id: 'radioparadise_main',
    category: 'online',
    type: 'stream',
    icon: '🌎',
    name: 'Radio Paradise · Main Mix',
    subtitle: 'Rock, Indie & Classici (Live Online)',
    src: 'https://stream.radioparadise.com/mp3-128',
  },
  {
    id: 'nightride_fm',
    category: 'online',
    type: 'stream',
    icon: '🌆',
    name: 'Nightride FM',
    subtitle: 'Synthwave & Outrun 80s (Live Online)',
    src: 'https://stream.nightride.fm/nightride.mp3',
  },

  // === 3. MUSICA DI SERIE ===
  {
    id: 'retro30',
    category: 'builtin',
    type: 'synth',
    icon: '🎷',
    name: "Radio Anni '30 (Di Serie)",
    subtitle: 'Suite originale Marcetta & Varietà 5 min',
  },
];

export function getRadioTracks() {
  return RADIO_STATIONS.filter((s) => s.category === 'tracks');
}

export function getRadioStationById(id) {
  return (
    RADIO_STATIONS.find((s) => s.id === id) ||
    RADIO_STATIONS.find((s) => s.id === DEFAULT_RADIO_STATION_ID)
  );
}

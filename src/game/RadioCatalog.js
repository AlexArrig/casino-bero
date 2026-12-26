export const RADIO_ITEM = {
  id: 'radio_hi_fi',
  name: 'Radio Hi-Fi del Berò',
  icon: '📻',
  price: 450,
  bonusPct: 3,
  description:
    'Radio 3D in Camera + App Radio sullo Smartphone: cambia la musica del gioco con le canzoni del Berò ("Berò il Campione"), stazioni radio online pubbliche o MP3 dal tuo dispositivo! +3% vincite menù.',
};

export const DEFAULT_RADIO_STATION_ID = 'retro30';

/**
 * Catalogo stazioni e tracce della Radio del Berò.
 * Per aggiungere nuove canzoni ufficiali in futuro, basta copiare l'MP3 in
 * `public/audio/` e aggiungere una riga nella sezione `category: 'tracks'`.
 */
export const RADIO_STATIONS = [
  // === 1. CANZONI CARICATE (PLAYLIST UFFICIALE DEL BERÒ) ===
  {
    id: 'bero_campione',
    category: 'tracks',
    type: 'track',
    icon: '👑',
    name: 'Berò il Campione',
    subtitle: 'Inno Ufficiale del Berò · MP3 in loop',
    src: './audio/bero-il-campione.mp3',
  },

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

export function getRadioStationById(id) {
  return RADIO_STATIONS.find((s) => s.id === id) || RADIO_STATIONS.find((s) => s.id === DEFAULT_RADIO_STATION_ID);
}

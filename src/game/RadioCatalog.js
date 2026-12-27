export const RADIO_ITEM = {
  id: 'radio_hi_fi',
  name: 'Radio Hi-Fi del Berò',
  icon: '📻',
  price: 450,
  bonusPct: 3,
  description:
    'Radio 3D in Camera + App Radio sullo Smartphone: Soundtrack Casinò Berò (8 brani) con Replay, Skip, Next & Shuffle, 6 stazioni online live o MP3 dal tuo dispositivo! +3% vincite menù.',
};

export const DEFAULT_RADIO_STATION_ID = 'retro30';

/**
 * Catalogo stazioni e tracce della Radio del Berò.
 * Per aggiungere nuovi brani alla Soundtrack Casinò Berò in futuro, basta copiare
 * l'MP3 in `public/audio/` e aggiungere una riga nella sezione `category: 'tracks'`.
 */
export const RADIO_STATIONS = [
  // === 1. SOUNDTRACK CASINÒ BERÒ ===
  {
    id: 'bero_campione',
    category: 'tracks',
    type: 'track',
    icon: '👑',
    name: 'Berò il Campione',
    subtitle: 'Inno Ufficiale · Soundtrack Casinò Berò',
    src: './audio/bero-il-campione.mp3',
  },
  {
    id: 'amore_ottani',
    category: 'tracks',
    type: 'track',
    icon: '⛽',
    name: 'Amore e Ottani',
    subtitle: 'Merendina all’IP & cuore in riserva · Soundtrack Casinò Berò',
    src: './audio/amore-e-ottani.mp3?v=2',
  },
  {
    id: 'maffucci_aspettare',
    category: 'tracks',
    type: 'track',
    icon: '🐆',
    name: 'Il Maffucci può aspettare',
    subtitle: 'INPS & Mossa del Giaguaro · Soundtrack Casinò Berò',
    src: './audio/il-maffucci-puo-aspettare.mp3',
  },
  {
    id: 'la_friggitora',
    category: 'tracks',
    type: 'track',
    icon: '🍳',
    name: 'La Friggitora',
    subtitle: 'Piuma, Fero & Coscettini · Soundtrack Casinò Berò',
    src: './audio/la-friggitora.mp3',
  },
  {
    id: 'posizione_combattente',
    category: 'tracks',
    type: 'track',
    icon: '🚴',
    name: 'Posizione da combattente',
    subtitle: 'Spicchiurito SSL Rocket League · Soundtrack Casinò Berò',
    src: './audio/posizione-da-combattente.mp3',
  },
  {
    id: 'pec_del_peccato',
    category: 'tracks',
    type: 'track',
    icon: '📩',
    name: 'PEC del peccato',
    subtitle: 'Preventivo certificato & listino VIP · Soundtrack Casinò Berò',
    src: './audio/pec-del-peccato.mp3',
  },
  {
    id: 'alto_rischio',
    category: 'tracks',
    type: 'track',
    icon: '🚙',
    name: 'Alto Rischio',
    subtitle: 'Profilo finanziario & Jeep Avenger · Soundtrack Casinò Berò',
    src: './audio/alto-rischio.mp3',
  },
  {
    id: 'trenta_gradi',
    category: 'tracks',
    type: 'track',
    icon: '🌡️',
    name: 'Trenta Gradi',
    subtitle: 'Il bunker tropicale a 32° · Soundtrack Casinò Berò',
    src: './audio/trenta-gradi.mp3',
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

export function getRadioTracks() {
  return RADIO_STATIONS.filter((s) => s.category === 'tracks');
}

export function getRadioStationById(id) {
  return (
    RADIO_STATIONS.find((s) => s.id === id) ||
    RADIO_STATIONS.find((s) => s.id === DEFAULT_RADIO_STATION_ID)
  );
}

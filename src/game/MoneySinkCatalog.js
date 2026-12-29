import { CALENDAR_TITLES } from './CalendarCatalog.js';
export const JEEP_PREMIUM_PAINTS = [
  { id: 'gold24k', name: 'Oro 24K', hex: '#f5b82e', price: 2500, metalness: 0.9, roughness: 0.16 },
  { id: 'chrome', name: 'Cromata Specchio', hex: '#d8e4f0', price: 3500, metalness: 0.96, roughness: 0.08 },
  { id: 'chameleon', name: 'Camaleonte Neon', hex: '#a855f7', price: 5000, metalness: 0.85, roughness: 0.18 },
  {
    id: 'sabbia_diamante',
    name: 'Sabbia Diamante ⭐2',
    hex: '#e4d6c1',
    price: 0,
    requiresPrestige: 2,
    metalness: 0.92,
    roughness: 0.11,
  },
  {
    id: 'oro_massiccio_patron',
    name: 'Oro Massiccio 24K 🔱 I',
    hex: '#ffd23f',
    price: 0,
    requiresAscension: 1,
    metalness: 0.96,
    roughness: 0.1,
  },
  {
    id: 'diamante_olo_patron',
    name: 'Diamante Olografico 🔱 II',
    hex: '#7dd3fc',
    price: 0,
    requiresAscension: 2,
    metalness: 0.98,
    roughness: 0.06,
  },
  // Calendario (v5.64.0): 9° giorno.
  {
    id: 'cal_neon',
    name: 'Neon Versilia 📅',
    hex: '#a21caf',
    price: 0,
    requiresCalendar: 'paint_neon',
    metalness: 0.7,
    roughness: 0.18,
  },
  // Capo della Serra (v5.56.0): premio dell'Estate.
  {
    id: 'verde_serra',
    name: 'Verde Serra 👑',
    hex: '#166534',
    price: 0,
    requiresCapoSeason: 2,
    metalness: 0.78,
    roughness: 0.22,
  },
];

export const JEEP_TUNING_PARTS = [
  {
    id: 'mirror_tanga',
    name: 'Mutande allo Specchietto',
    icon: '👙',
    price: 1200,
    description: 'Tanga da donna portafortuna appeso allo specchietto lato guidatore della Jeep Avenger 3D!',
  },
  {
    id: 'spoiler',
    name: 'Spoiler Carbonio Sport',
    icon: '🏎️',
    price: 2000,
    description: 'Alettone posteriore sportivo in fibra di carbonio visibile in 3D nel Garage.',
  },
  {
    id: 'wheels_gold',
    name: 'Cerchi in Lega Oro 20"',
    icon: '🛞',
    price: 3000,
    description: 'Cerchi dorati lucidi su tutte e 4 le ruote della Jeep Avenger 3D.',
  },
  {
    id: 'neon_under',
    name: 'Neon Sottoscocca RGB',
    icon: '🌈',
    price: 4000,
    description: 'Illuminazione LED RGB animata sotto la scocca visibile in 3D nel Garage.',
  },
  {
    id: 'audio_rally',
    name: 'Impianto Audio da Raduno',
    icon: '🔊',
    price: 6000,
    description: 'Maxi casse cromate da raduno sul tetto della Jeep con LED pulsanti!',
  },
];

export const ENDGAME_UPGRADES = [
  {
    id: 'pc_rtx6090',
    name: 'RTX 6090 Liquid Cooled',
    icon: '🧊',
    price: 4500,
    bonusPct: 5,
    room3d: true,
    description: 'Dissipatore a liquido custom oro/viola sul PC da gaming 3D (+15 € extra quando nerdi!).',
  },
  {
    id: 'pc_screen4',
    name: '4° Monitor Olografico',
    icon: '🖥️',
    price: 7500,
    bonusPct: 6,
    room3d: true,
    description: 'Schermo verticale olografico extra accanto al setup a 3 schermi in Camera!',
  },
  {
    id: 'pc_chair_massage',
    name: 'Poltrona Massaggiante VIP',
    icon: '👑',
    price: 12000,
    bonusPct: 8,
    room3d: true,
    description: 'Trasforma la sedia ergonomica in pelle oro massaggiante (+20 € extra quando nerdi!).',
  },
  {
    id: 'gold_statue',
    name: "Statua d'Oro del Berò",
    icon: '🗿',
    price: 55000,
    bonusPct: 12,
    room3d: false,
    description: 'Il traguardo supremo: statua monumentale in oro massiccio rotante nella Cucina!',
  },
];

export const GOURMET_TIERS = [
  {
    id: 'evo',
    name: 'Olio EVO DOP del Frantoio',
    icon: '🫒',
    price: 200,
    bonusMult: 1.15,
    description: 'Finanzi la spesa della Friggitora oggi: +15% extra (oltre il cap!) sulle vincite del menù.',
  },
  {
    id: 'stellato',
    name: 'Cesta Finocchini & Patate IGP',
    icon: '🌟',
    price: 450,
    bonusMult: 1.3,
    description: 'Ingredienti top dal mercato oggi: +30% extra (oltre il cap!) sulle vincite del menù.',
  },
];

export const VACATIONS = [
  {
    id: 'ibiza',
    name: 'Weekend a Ibiza',
    icon: '🌴',
    price: 3500,
    daysSkipped: 2,
    souvenir: 'Palma Neon 3D in Camera',
    description: '2 giorni di tramonti, musica e relax totale! Sblocca la Palma Neon 3D sulla mensola in Camera.',
  },
  {
    id: 'giappone',
    name: 'Tour Tokyo & Akihabara',
    icon: '🏮',
    price: 8000,
    daysSkipped: 2,
    souvenir: 'Lanterna Tokyo 3D in Camera',
    description: '2 giorni tra sale giochi, ramen e negozi retro! Sblocca la Lanterna Rossa 3D in Camera.',
  },
  {
    id: 'maldive',
    name: 'Maldive All-Inclusive',
    icon: '🏝️',
    price: 18000,
    daysSkipped: 3,
    souvenir: "Globo Isola d'Oro 3D in Camera",
    description: '3 giorni su palafitta vista oceano! Sblocca il Globo d’Oro 3D sulla mensola in Camera.',
  },
];

/** Gite in giornata in Toscana (v5.21.0): sempre possibili, anche in malattia o infortunio. */
export const DAY_TRIPS = [
  { id: 'lucca', place: 'Lucca', name: 'Lucca: le Mura in bicicletta', icon: '🚲', price: 250, hours: 6, bonusPct: 6, description: 'Giro delle Mura in bici, buccellato e due passi in Piazza dell’Anfiteatro.' },
  { id: 'pisa', place: 'Pisa', name: 'Pisa & Piazza dei Miracoli', icon: '🗼', price: 300, hours: 6, bonusPct: 6, description: 'La foto che regge la Torre è obbligatoria. Cecina al volo sul Lungarno.' },
  { id: 'sangimignano', place: 'San Gimignano', name: 'San Gimignano & le Torri', icon: '🏘️', price: 450, hours: 7, bonusPct: 8, description: 'Tra le torri medievali e il gelato più famoso della Toscana.' },
  { id: 'siena', place: 'Siena', name: 'Siena & Piazza del Campo', icon: '🏰', price: 500, hours: 8, bonusPct: 8, description: 'Sdraiato in Piazza del Campo a sognare il Palio, ricciarelli per il ritorno.' },
  { id: 'firenze', place: 'Firenze', name: 'Firenze: Ponte Vecchio & lampredotto', icon: '🌉', price: 600, hours: 8, bonusPct: 10, description: 'Panino col lampredotto, Ponte Vecchio e tramonto da Piazzale Michelangelo.' },
  { id: 'saturnia', place: 'Saturnia', name: 'Terme di Saturnia', icon: '♨️', price: 800, hours: 9, bonusPct: 12, description: 'A mollo nelle cascate calde del Mulino: si torna nuovi (forse).' },
];
/** Una gita in malattia/infortunio può costare una multa INPS (base, scalata col Prestigio). */
export const DAY_TRIP_INPS_FINE = 600;
export const DAY_TRIP_INPS_CHANCE = 0.35;
export const DAY_TRIP_LAST_DEPARTURE_MIN = 17 * 60;

export function getDayTripById(id) {
  return DAY_TRIPS.find((t) => t.id === id) || null;
}

export const VIP_TITLES = [
  { id: 're_finocchini', label: '🥬 Re dei Finocchini', price: 2000 },
  { id: 'sceicco_divano', label: '🛋️ Sceicco del Divano', price: 5000 },
  { id: 'patrono_friggitora', label: '🍳 Patrono della Friggitora', price: 12000 },
  { id: 'leggenda_bero', label: '👑 Leggenda del Sogno', price: 25000 },
];

export const ROUND_FOR_FRIENDS_PRICE = 2500;
/** Giro al gruppo (Sala VIP, v5.18.0): vincite dei piatti ×2 a chi è in Casa fino a quando dorme. */
export const GROUP_ROUND_DISH_MULT = 2;
export const JEEP_CARWASH_PRICE = 150;

export const PEC_NIGHT_TIERS = [
  {
    id: 'lounge',
    icon: '🥂',
    name: 'Serata Lounge & Donnine (Standard)',
    price: 350,
    bonusPct: 10,
    minutes: 90,
    bonusPowerUp: false,
    description: 'Tavolo prenotato con apericena e compagnia brillante: +10% bonus menù oggi (+1h30m).',
  },
  {
    id: 'prive',
    icon: '🍾',
    name: 'Tavolo Privé VIP con Bottiglia',
    price: 900,
    bonusPct: 18,
    minutes: 120,
    bonusPowerUp: true,
    description: 'Privé riservato, brindisi e morale alle stelle: +18% oggi + 1 Power-Up omaggio (+2h).',
  },
  {
    id: 'limo',
    icon: '👑',
    name: 'Notte da Sceicco All-Inclusive',
    price: 2200,
    bonusPct: 30,
    minutes: 150,
    bonusPowerUp: true,
    description: 'Il top del listino PEC: trattamento da re, +30% morale oggi + 2 Power-Up omaggio (+2h30m)!',
  },
];

export const CARD_RARITIES = {
  common: { label: 'Comune', color: '#94a3b8', duplicateRefund: 25 },
  rare: { label: 'Rara', color: '#38bdf8', duplicateRefund: 65 },
  epic: { label: 'Epica', color: '#c084fc', duplicateRefund: 160 },
  holo: { label: 'Olografica', color: '#f4c44e', duplicateRefund: 420 },
};

export const CARD_PACKS = [
  {
    id: 'standard',
    name: 'Bustina del Bar',
    icon: '🃏',
    price: 250,
    cardsCount: 3,
    guaranteedEpicOrBetter: false,
    description: '3 carte collezionabili del mondo del Berò. Doppioni rimborsati subito!',
  },
  {
    id: 'vip',
    name: 'Pacchetto VIP Oro',
    icon: '✨',
    price: 1000,
    cardsCount: 3,
    guaranteedEpicOrBetter: true,
    description: '3 carte con almeno 1 Epica o Olografica garantita! Perfetto per completare l’album.',
  },
];

export const BERO_CARDS = [
  // Comuni (6)
  { id: 'c_sveglia', icon: '⏰', name: 'Settima Sveglia Ignorata', rarity: 'common', quote: 'Ancora 5 minuti...' },
  { id: 'c_muletto', icon: '🚜', name: 'Muletto della Serra', rarity: 'common', quote: 'Retromarcia tra i gerani.' },
  { id: 'c_pesto', icon: '🍝', name: 'Pasta al Pesto Espresso', rarity: 'common', quote: 'Pronta in 9 minuti netti.' },
  { id: 'c_schiacciata', icon: '🥪', name: 'Schiacciata Calda', rarity: 'common', quote: 'Merenda sacra delle 17.' },
  { id: 'c_ciabatte', icon: '🥿', name: 'Ciabatte da Casa', rarity: 'common', quote: 'Grip certificato su parquet.' },
  { id: 'c_discord', icon: '💬', name: 'Vocale su Discord', rarity: 'common', quote: 'Raga ma che si mangia?' },
  // Rare (4)
  { id: 'r_patate', icon: '🥔', name: 'Patate Novelle Croccanti', rarity: 'rare', quote: 'Rosmarino e forno ventilato.' },
  { id: 'r_giaguaro', icon: '🐆', name: 'Mossa del Giaguaro', rarity: 'rare', quote: 'Silenzioso, letale, sotto le coperte.' },
  { id: 'r_triplo', icon: '🖥️', name: 'Setup Triplo Monitor', rarity: 'rare', quote: '240 FPS e Discord sempre aperto.' },
  { id: 'r_inps', icon: '🛏️', name: 'Scatto Anti-INPS', rarity: 'rare', quote: 'Da cucina a letto in 4.2 secondi.' },
  // Epiche (4)
  { id: 'e_jeep', icon: '🚙', name: 'Jeep Avenger Giallo Sun', rarity: 'epic', quote: 'Parcheggio VIP assicurato.' },
  { id: 'e_poker', icon: '♠️', name: 'All-In al Tavolo 6-Max', rarity: 'epic', quote: 'Scala reale contro la Mamma.' },
  { id: 'e_pollo', icon: '🍗', name: 'Pollo & Patate Novelle EX', rarity: 'epic', quote: 'Il classico che non delude mai.' },
  { id: 'e_padella', icon: '🍳', name: 'Padella Ruggente', rarity: 'epic', quote: 'Olio a 180°C perfetti.' },
  // Olografiche (2)
  { id: 'h_finocchino', icon: '🥬', name: 'Finocchino Gratinato Shiny', rarity: 'holo', quote: 'Besciamella dorata leggendaria!' },
  { id: 'h_polpo', icon: '🐙', name: "Il Polpo d'Oro Full-Art", rarity: 'holo', quote: 'Otto tentacoli, zero bluff.' },
];

export const POLPO_NEWS = {
  pump: [
    '🐙 Il Polpo twitta da 3 tentacoli contemporaneamente: FOMO totale!',
    '🥬 Partnership ufficiale PolpoCoin × Finocchini Gratinati!',
    '🚙 Un magnate accetta PolpoCoin per i cerchi della Jeep Avenger!',
    '🍳 La Friggitora sbaglia tasto e compra 10.000 PolpoCoin!',
  ],
  dump: [
    '🐙 Il Polpo ha venduto mezzo wallet per pagare la frittura mista!',
    '📉 Panico al bar: qualcuno ha detto che PolpoCoin scade a mezzanotte!',
    '🚜 Un muletto ha tranciato il cavo del server di PolpoCoin!',
    '💸 Il Polpo è andato All-In al Poker usando la liquidità della coin!',
  ],
  flat: [
    '🐙 Mercato calmo: il Polpo sta facendo un pisolino sul divano.',
    '📊 Scambi laterali tra una merenda e l’altra.',
  ],
};

export function getEndgameUpgradeById(id) {
  return ENDGAME_UPGRADES.find((u) => u.id === id) || null;
}

export function getJeepTuningById(id) {
  return JEEP_TUNING_PARTS.find((p) => p.id === id) || null;
}

export function getJeepPremiumPaintById(id) {
  return JEEP_PREMIUM_PAINTS.find((p) => p.id === id) || null;
}

export function getVacationById(id) {
  return VACATIONS.find((v) => v.id === id) || null;
}

export function getVipTitleById(id) {
  return VIP_TITLES.find((t) => t.id === id) || CALENDAR_TITLES.find((t) => t.id === id) || null;
}

export function getGourmetTierById(id) {
  return GOURMET_TIERS.find((g) => g.id === id) || null;
}

export function getPecNightTierById(id) {
  return PEC_NIGHT_TIERS.find((t) => t.id === id) || null;
}

import { CALENDAR_TITLES } from './CalendarCatalog.js';
import { RANKED_GAMES } from './GameBalance.js';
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
  // Epoche (v5.96.0)
  {
    id: 'oro_serra',
    name: 'Oro della Serra 🔱 VII',
    hex: '#9acd32',
    price: 0,
    requiresAscension: 7,
    metalness: 0.9,
    roughness: 0.14,
  },
  {
    id: 'viola_polpo',
    name: 'Viola del Polpo 🔱 IX',
    hex: '#7e22ce',
    price: 0,
    requiresAscension: 9,
    metalness: 0.85,
    roughness: 0.12,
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

// v5.87.0: Liberty 150S tunabile (prezzi base, scalati con getTechPrice)
export const LIBERTY_PAINTS = [
  { id: 'grigio', name: 'Grigio Sport', hex: '#454c59', price: 0 },
  { id: 'rosso', name: 'Rosso Corsa', hex: '#b91c1c', price: 600 },
  { id: 'nero', name: 'Nero Opaco', hex: '#111318', price: 600 },
  { id: 'bianco', name: 'Bianco Perla', hex: '#e5e7eb', price: 600 },
  { id: 'giallo', name: 'Giallo Moto GP', hex: '#facc15', price: 800 },
  { id: 'azzurro', name: 'Azzurro Versilia', hex: '#0ea5e9', price: 800 },
  { id: 'verde', name: 'Verde Acido', hex: '#65a30d', price: 900 },
];

export const LIBERTY_TUNING_PARTS = [
  { id: 'sc_topcase', name: 'Bauletto Posteriore', icon: '📦', price: 700, description: 'Bauletto nero dietro la sella: ci sta il casco e pure la cena da asporto.' },
  { id: 'sc_windshield', name: 'Parabrezza Fumé', icon: '🪟', price: 900, description: 'Cupolino alto fumé sopra il manubrio, stile corriere di Viareggio.' },
  { id: 'sc_exhaust', name: 'Marmitta Racing', icon: '🔥', price: 1500, description: 'Terminale cromato che fa svegliare tutto il quartiere alle 7 di mattina.' },
  { id: 'sc_neon', name: 'Neon Sottopedana RGB', icon: '🌈', price: 2200, description: 'Luci RGB sotto la pedana che cambiano colore: il Liberty più tamarro della Versilia.' },
];

// Gomme Slick: si montano e si smontano quando vuoi (dopo averle comprate).
// Col Liberty in serra paga doppia (arrivi prima), ma il rischio di incidente sale.
export const LIBERTY_SLICK = {
  id: 'sc_slick',
  name: 'Gomme Slick',
  icon: '🏁',
  price: 1200,
  crashChance: 0.18,
  baseCrashChance: 0.05,
  workBonusMult: 2,
  description: 'Gomme da pista lisce, mescola soft con la riga rossa: arrivi in serra in un attimo e il bonus del Liberty in busta paga raddoppia… ma sull’asfalto bagnato è un attimo finire per terra.',
};

export const ENDGAME_UPGRADES = [
  {
    id: 'pc_rtx6090',
    name: 'RTX 6090 Liquid Cooled',
    icon: '🧊',
    price: 4500,
    bonusPct: 5,
    room3d: true,
    description: 'Dissipatore a liquido custom oro/viola sul PC da gaming 3D (più soldi quando nerdi!).',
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
    description: 'Trasforma la sedia ergonomica in pelle oro massaggiante (ancora più soldi quando nerdi!).',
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
  // v5.116.0: una vacanza per durata (2, 3, 4 e 5 giorni) e Las Vegas nuova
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
    daysSkipped: 3,
    souvenir: 'Lanterna Tokyo 3D in Camera',
    description: '3 giorni tra sale giochi, ramen e negozi retro! Sblocca la Lanterna Rossa 3D in Camera.',
  },
  {
    id: 'maldive',
    name: 'Maldive All-Inclusive',
    icon: '🏝️',
    price: 18000,
    daysSkipped: 4,
    souvenir: "Globo Isola d'Oro 3D in Camera",
    description: '4 giorni su palafitta vista oceano! Sblocca il Globo d’Oro 3D sulla mensola in Camera.',
  },
  {
    id: 'vegas',
    name: 'Las Vegas: la Strip',
    icon: '🎰',
    price: 32000,
    daysSkipped: 5,
    souvenir: 'Insegna Vegas 3D in Camera',
    description: '5 giorni tra i casinò più grandi del mondo, luci al neon e buffet senza fine! Sblocca l’Insegna di Las Vegas 3D sulla mensola in Camera.',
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

// Carte collezionabili: spostate in CardCatalog.js (v5.70.0)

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
  // v5.98.0: titoli Gran Maestro (gm_<gioco>), dati dal rank 15 del gioco.
  if (typeof id === 'string' && id.startsWith('gm_')) {
    const g = RANKED_GAMES.find((x) => x.key === id.slice(3));
    return g ? { id, label: `🎖️ Gran Maestro ${g.icon} ${g.name}`, price: 0 } : null;
  }
  // v5.122.0: titolo del finale dell'Impero del Maffucci
  if (id === 'empire_dream') return { id, label: '🌅 Il Berò dei Sogni', price: 0 };
  // v5.127.0: titolo del finale della Ribellione dei Dudu
  if (id === 'dudu_coop') return { id, label: '🌿 Socio della Cooperativa', price: 0 };
  // v6.3.0: titolo del finale di Maffucci S.p.A.
  if (id === 'spa_president') return { id, label: '🏙️ Presidente di Maffucci S.p.A.', price: 0 };
  // v6.6.0: il 1° posto della classifica dei più ricchi
  if (id === 'rich_first') return { id, label: '🥇 L’uomo più ricco del mondo', price: 0 };
  // v6.8.0: finale di Maffucci Lunare
  // v6.9.0: Il Risveglio
  if (id === 'dream_lucid') return { id, label: '✨ Il Berò Lucido', price: 0 };
  if (id === 'dream_awake') return { id, label: '🌅 Il Berò che si è svegliato', price: 0 };
  if (id === 'moon_bero') return { id, label: '🌕 Il Berò della Luna', price: 0 };
  return VIP_TITLES.find((t) => t.id === id) || CALENDAR_TITLES.find((t) => t.id === id) || null;
}

export function getGourmetTierById(id) {
  return GOURMET_TIERS.find((g) => g.id === id) || null;
}

export function getPecNightTierById(id) {
  return PEC_NIGHT_TIERS.find((t) => t.id === id) || null;
}

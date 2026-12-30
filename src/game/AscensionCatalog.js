// Catalogo Ascensione del Patron (v5.0.0) — Sbloccabile dal Prestigio 5 (v5.38.0: 5 gradi).

import { getEpochFor } from './EpochCatalog.js';

export const ASCENSION_MIN_PRESTIGE = 5;

/**
 * Dalla v5.38.0 ogni grado vale due dei vecchi: il grado k corrisponde al vecchio 2k − 1
 * (I = I, II = III, III = V, IV = VII, V = IX). Serve alle formule tarate sui vecchi gradi.
 */
export function legacyAscension(level = 0) {
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  return lv <= 0 ? 0 : lv * 2 - 1;
}

export function toRoman(num) {
  const n = Math.max(0, Math.floor(Number(num) || 0));
  if (n <= 0) return '';
  const map = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [v, sym] of map) {
    while (rem >= v) {
      out += sym;
      rem -= v;
    }
  }
  return out;
}

export const ASCENSION_RANKS = [
  // v5.95.0: le cifre raddoppiano a ogni grado (prima ×6–15: al grado X si arrivava ai Bilioni).
  { level: 1, title: 'Patron di Camaiore', icon: '🔱', econMult: 10 },
  { level: 2, title: 'Imperatore della Versilia', icon: '👑', econMult: 20 },
  { level: 3, title: 'Divinità della Padella', icon: '🔥', econMult: 40 },
  { level: 4, title: 'Oracolo della Friggitora', icon: '🔮', econMult: 80 },
  { level: 5, title: 'Leggenda Infinita del Berò', icon: '♾️', econMult: 160 },
];

export function getAscensionRank(level = 0) {
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  if (lv <= 0) return null;
  const exact = ASCENSION_RANKS.find((r) => r.level === lv);
  if (exact) return exact;
  const last = ASCENSION_RANKS[ASCENSION_RANKS.length - 1];
  const epoch = getEpochFor(lv); // Epoche (v5.96.0): nome e icona del grado
  return {
    level: lv,
    title: epoch ? epoch.name : `${last.title} ${toRoman(lv)}`,
    icon: epoch ? epoch.icon : last.icon,
    // Oltre il V: ×2 a grado (v5.95.0).
    econMult: Math.round(last.econMult * Math.pow(ASCENSION_ECON_STEP, lv - last.level)),
  };
}

/** v5.95.0: quanto crescono le cifre a ogni grado di Ascensione. */
export const ASCENSION_ECON_STEP = 2;

/**
 * Moltiplicatore dell'economia (prezzi, premi, puntate). Grado 0: ×2 a stella (1, 2, 4, 6, 8, 10).
 * Dal grado I: grado × (1 + 0,2 a stella), così il Prestigio 5 di un grado vale il grado dopo.
 */
export function economyMultiplier(ascension = 0, stars = 0) {
  const p = Math.max(0, Math.floor(Number(stars) || 0));
  const a = Math.max(0, Math.floor(Number(ascension) || 0));
  if (a <= 0) return p <= 0 ? 1 : p * 2;
  return getAscensionEconomyMultiplier(a) * (1 + ((ASCENSION_ECON_STEP - 1) / 5) * p);
}

/** Curva fino alla v5.94: serve solo per convertire i salvataggi vecchi. */
export function legacyEconomyMultiplier(ascension = 0, stars = 0) {
  const p = Math.max(0, Math.floor(Number(stars) || 0));
  const a = Math.max(0, Math.floor(Number(ascension) || 0));
  const OLD = [1, 10, 150, 1200, 7500, 46875];
  const asc = a <= 5 ? OLD[a] : 46875 * Math.pow(6.25, a - 5);
  return (p <= 0 ? 1 : p * 2) * asc;
}

export function getAscensionEconomyMultiplier(level = 0) {
  const rank = getAscensionRank(level);
  return rank ? rank.econMult : 1;
}

export const PATRON_TALENT_BRANCHES = [
  { id: 'friggitora', label: '🍳 Ramo Friggitora', color: '#f4a236' },
  { id: 'casino', label: '🎰 Ramo Sala Giochi', color: '#e84365' },
  { id: 'impero', label: '👑 Ramo Vita da Re', color: '#38e8ff' },
];

export const PATRON_TALENTS = [
  // === RAMO FRIGGITORA ===
  {
    id: 'double_palate',
    branch: 'friggitora',
    icon: '🍽️',
    name: 'Doppio Palato',
    cost: 1,
    description: 'Puoi selezionare fino a 2 piatti sullo stesso pasto (Pranzo, Merenda o Cena): usando 2 scelte la vincita si dimezza!',
  },
  {
    id: 'starred_chef',
    branch: 'friggitora',
    icon: '⭐',
    name: 'Chef Stellato',
    cost: 1,
    description: 'Le verdure della Friggitora ti danno +5% morale invece di -5% e la Pizza a sorpresa capita più spesso!',
  },
  {
    id: 'legendary_triplete',
    branch: 'friggitora',
    icon: '🔥',
    name: 'Triplete Leggendario',
    cost: 2,
    description: 'Il premio Triplete della Mamma è triplicato (×3) e aggiunge +25% morale per il resto della giornata!',
  },

  // === RAMO SALA GIOCHI ===
  {
    id: 'patron_crit',
    branch: 'casino',
    icon: '⚡',
    name: 'Colpo del Patron',
    cost: 1,
    description: 'Ogni vincita ai giochi, slot, tavoli o piatti può scattare in CRITICO ×2 ("Colpo del Patron!")!',
  },
  {
    id: 'highroller_shield',
    branch: 'casino',
    icon: '🛡️',
    name: 'Assicurazione High-Roller',
    cost: 1,
    description: '1 volta al giorno, quando perdi una scommessa ai giochi o sui piatti, recuperi subito il 50% della puntata!',
  },
  {
    id: 'hot_hand',
    branch: 'casino',
    icon: '🃏',
    name: 'Mano Calda VIP',
    cost: 2,
    description: 'Blackjack 21 paga 3x (invece di 2.5x) e ottieni +20% extra su tutte le vincite di Slot e Sala Giochi!',
  },

  // === RAMO VITA DA RE ===
  {
    id: 'versilia_partner',
    branch: 'impero',
    icon: '🏦',
    name: 'Socio IP & Polpo',
    cost: 1,
    description: 'Ogni mattina incassi automaticamente una rendita passiva dalla Stazione IP e dal Casinò del Polpo!',
  },
  {
    id: 'dilated_time',
    branch: 'impero',
    icon: '⏳',
    name: 'Tempo Dilatato',
    cost: 2,
    description: 'Tutte le attività della giornata consumano metà dei minuti: giornate lunghissime da vero Patron!',
  },
  {
    id: 'tax_exempt',
    branch: 'impero',
    icon: '📜',
    name: 'Esenzione Totale',
    cost: 1,
    description: 'Le bollette settimanali di Gaming, Condizionatore e Jeep scendono a 0 € per sempre!',
  },
];

export function getPatronTalentById(id) {
  return PATRON_TALENTS.find((t) => t.id === id) || null;
}

/** v5.81.0: Pozzo infinito per i Punti Patron (🪙) — bonus permanente fuori dal tetto + XP Rank. */
/**
 * Costellazione del Patron (v5.98.0, dal grado VI): 4 coppie di stelle che si escludono.
 * Accendere una coppia costa i suoi 🪙 una volta sola; il lato si sceglie e si può cambiare
 * gratis una volta a grado (a ogni Ascensione). Gli effetti hanno gli stessi tipi della Leggenda.
 */
export const CONSTELLATION_MIN_ASCENSION = 6;
export const CONSTELLATION = [
  {
    id: 'c_table', cost: 3,
    sides: [
      { id: 'tavola', icon: '🍽️', name: 'Stella della Tavola', effects: { dish: 25 } },
      { id: 'sala', icon: '🕹️', name: 'Stella della Sala Giochi', effects: { rankXp: 40 } },
    ],
  },
  {
    id: 'c_serra', cost: 4,
    sides: [
      { id: 'serra', icon: '🌿', name: 'Stella della Serra', effects: { dudu: 15, bossCalm: 15 } },
      { id: 'amici', icon: '🤝', name: 'Stella degli Amici', effects: { npcXp: 40, morale: 8 } },
    ],
  },
  {
    id: 'c_story', cost: 5,
    sides: [
      { id: 'storia', icon: '📖', name: 'Stella della Storia', effects: { chapter: 60 } },
      { id: 'fortuna', icon: '🎡', name: 'Stella della Fortuna', effects: { crazy: 2, juve: 40 } },
    ],
  },
  {
    id: 'c_time', cost: 6,
    sides: [
      { id: 'tempo', icon: '⏳', name: 'Stella del Tempo', effects: { storyDays: -12 } },
      { id: 'tesoro', icon: '💰', name: 'Stella del Tesoro', effects: { startCash: 150, passiveCap: 20 } },
    ],
  },
];

export function getConstellationPair(id) {
  return CONSTELLATION.find((p) => p.id === id) || null;
}

export const PATRON_BLESSING = {
  icon: '✨',
  name: 'Benedizione del Patron',
  passivePerLevel: 5,
  rankXpPerLevel: 5,
  costForLevel(level = 0) {
    const lv = Math.max(0, Math.floor(Number(level) || 0));
    return 2 + Math.floor(lv / 5);
  },
};

export const POLPO_PACTS = [
  {
    id: 'dad_fury',
    icon: '👨',
    name: 'Il Babbo Furia',
    winBonusPct: 50,
    extraPatronPoints: 1,
    description: 'Il Babbo torna agguerrito (anche dopo P5) e corre più veloce, ma +50% sulle vincite (un quinto nei minigiochi) & +2 🪙 alla prossima Ascensione!',
  },
  {
    id: 'secret_menu',
    icon: '🍲',
    name: 'Menù Segreto',
    winBonusPct: 0,
    dishOddsBonusMult: 1.4,
    extraPatronPoints: 1,
    description: '+1 piatto candidato extra in ogni pasto, ma quote dei piatti +40% & +2 🪙 alla prossima Ascensione!',
  },
  {
    id: 'wild_market',
    icon: '📉',
    name: 'Mercato Folle',
    winBonusPct: 50,
    extraPatronPoints: 1,
    description: 'PolpoCoin ultra-volatile e spese di casa raddoppiate (se non esente), ma +50% sulle vincite (un quinto nei minigiochi) & +2 🪙 alla prossima Ascensione!',
  },
];

export function getPolpoPactById(id) {
  return POLPO_PACTS.find((p) => p.id === id) || null;
}

export const HOUSE_THEMES = [
  {
    id: 'classic',
    name: 'Classico Casinò Berò',
    icon: '🏛️',
    minAscension: 0,
    description: 'Moquette bordeaux calda in Cucina e blu-viola in Sala Giochi.',
  },
  {
    id: 'gold_marble',
    name: 'Marmo & Oro VIP',
    icon: '👑',
    minAscension: 1,
    description: 'Pavimenti in ossidiana e oro, pareti royal gold e luci calde da palazzo del Patron (Ascensione 🔱 I).',
  },
  {
    id: 'cyber_versilia',
    name: 'Cyber-Versilia Neon',
    icon: '⚡',
    minAscension: 2,
    description: 'Estetica futuristica con luci neon ciano e fucsia in tutta la casa (Ascensione 🔱 II).',
  },
  // Epoche (v5.96.0)
  {
    id: 'darsena',
    name: 'Darsena di Viareggio',
    icon: '🌊',
    minAscension: 6,
    description: 'Legno di barca, blu del porto e luci color mare in tutta la casa (L’Epoca del Mare, 🔱 VI).',
  },
  {
    id: 'trattoria',
    name: 'Trattoria Stellata',
    icon: '🍳',
    minAscension: 8,
    description: 'Cotto toscano, tovaglie rosse e luci calde da cucina stellata (L’Epoca della Friggitora, 🔱 VIII).',
  },
  {
    id: 'reggia_avorio',
    name: 'Reggia d’Avorio',
    icon: '👑',
    minAscension: 10,
    description: 'Marmo avorio, tappeti porpora e fregi d’oro acceso (L’Epoca del Re, 🔱 X).',
  },
];

export function getHouseThemeById(id) {
  return HOUSE_THEMES.find((t) => t.id === id) || HOUSE_THEMES[0];
}

export const PATRON_MEGA_ITEMS = [
  {
    id: 'viareggio_yacht',
    icon: '🛥️',
    name: 'Yacht attraccato a Viareggio',
    price: 1000000,
    bonusPct: 20,
    description: 'Panfilo di lusso al porto di Viareggio: +20% nell’Ascensione e ogni Prestigio riparte con Liberty e Jeep già pagata!',
  },
  {
    id: 'friggitora_michelin',
    icon: '🍽️',
    name: 'Ristorante Stellato "Da La Friggitora"',
    price: 2500000,
    bonusPct: 25,
    description: '3 Stelle Michelin a Camaiore per finocchini e patate novelle: +25% e vincite sui piatti ×1,25!',
  },
  {
    id: 'juve_shares',
    icon: '⚫⚪',
    name: 'Quota Societaria della Juventus',
    price: 5000000,
    bonusPct: 30,
    description: 'Posto fisso in tribuna autorità allo Stadium: +30% e scommesse Juve e Schedina pagate il doppio!',
  },
  {
    id: 'versilia_keys',
    icon: '👑',
    name: 'Chiavi della Versilia',
    price: 10000000,
    bonusPct: 40,
    description: 'Il traguardo assoluto del Berò: +40%, Atti della storia con il 30% di giorni in meno e premi dei capitoli ×2!',
  },
];

/** Mega-Acquisti di secondo livello (v5.97.0, dal grado VI): chiudono le Prove a rotazione. */
export const PATRON_MEGA_ITEMS_LV2 = [
  {
    id: 'viareggio_fleet',
    icon: '🚢',
    name: 'Flotta di Viareggio',
    price: 2000000,
    bonusPct: 30,
    description: 'Tre panfili al porto: come lo Yacht, e in più Vacanze e gite a metà prezzo.',
  },
  {
    id: 'friggitora_chain',
    icon: '🍝',
    name: 'Catena "Da La Friggitora"',
    price: 5000000,
    bonusPct: 35,
    description: 'Trattorie della Friggitora in tutta la Versilia: vincite sui piatti ×1,4.',
  },
  {
    id: 'juve_curva',
    icon: '🏟️',
    name: 'Curva Sud del Berò',
    price: 10000000,
    bonusPct: 40,
    description: 'Un settore dello Stadium col tuo nome: Juve e Schedina pagano ×2,5.',
  },
  {
    id: 'versilia_crown',
    icon: '👑',
    name: 'Corona della Versilia',
    price: 20000000,
    bonusPct: 50,
    description: 'Più delle Chiavi: Atti con il 40% di giorni in meno e premi dei capitoli ×2,5.',
  },
];

export function getPatronMegaItemById(id) {
  return PATRON_MEGA_ITEMS.find((m) => m.id === id) || PATRON_MEGA_ITEMS_LV2.find((m) => m.id === id) || null;
}

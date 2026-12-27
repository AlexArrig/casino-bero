// =============================================================================
// BILANCIAMENTO MINIGIOCHI — fonte unica di tempi e quote
// =============================================================================
// Ogni gioco del casinò e del bar legge da qui i minuti di gioco che consuma e le
// sue tabelle di vincita. Il simulatore `node tools/balance-sim.mjs` importa lo
// stesso file: dopo ogni ritocco va rilanciato per controllare i ritorni.
//
// Modello: un gioco che "porta via" più tempo deve rendere di più.
//   ritorno atteso (RTP) = RTP_MODEL.base + RTP_MODEL.perMinute × minuti di gioco
// Con base 0,98 e +1% al minuto: un giro rapido da 3 minuti torna circa pari
// (101%), una Briscola da 30 minuti rende il 128%. Per minuto di gioco i giochi
// lunghi rendono un po' di più dei rapidi, così non conviene solo spammare.
// Le quote qui sotto sono a Prestigio 0, senza Mercoldì né talenti.

export const RTP_MODEL = { base: 0.98, perMinute: 0.01 };

export function targetRtp(minutes) {
  return RTP_MODEL.base + RTP_MODEL.perMinute * minutes;
}

// Minuti di gioco consumati da una giocata (proporzionali alla durata reale).
export const GAME_MINUTES = {
  plinko: 2, // a patata, anche in raffica
  slots: 3,
  roulette: 3,
  dice: 3,
  race: 4,
  mines: 8,
  blackjack: 8,
  briscolaClassic: 30,
  briscolaFast: 15,
  foosball: 10, // partita a 3 gol: ~30 s reali
  darts: 6, // 3 freccette: ~10-15 s reali
  aviator: 5, // un volo: ~5-8 s reali
  poker: 8, // una mano: ~15-20 s reali
  // Uscite in Versilia (1 al giorno / 1 a settimana): il tempo comprende il viaggio.
  ipScratch: 15,
  vipWheel: 20,
  vipHighRoller: 25,
};

// -----------------------------------------------------------------------------
// Bonus di progressione nei minigiochi
// -----------------------------------------------------------------------------
// GameState.getEffortMultiplier() (Prestigio, Ascensione, Patti, Flow) moltiplica
// le vincite. Applicato pieno ai minigiochi faceva rendere ogni gioco dal 400% in
// su ad alti livelli. Nei minigiochi vale solo una quota del bonus, con un tetto.
// Le puntate crescono già con il moltiplicatore economico di Prestigio/Ascensione.
// I malus (es. pigrizia) restano pieni.
export const MINIGAME_BONUS = { share: 0.2, cap: 0.3 };

export function minigameWinMultiplier(effortMult) {
  const m = Number(effortMult) || 1;
  if (m <= 1) return m;
  return 1 + Math.min(MINIGAME_BONUS.cap, (m - 1) * MINIGAME_BONUS.share);
}

// -----------------------------------------------------------------------------
// Plinko delle Patate Novelle — 8 file di pioli, 9 tasche (rimbalzi 50/50)
// -----------------------------------------------------------------------------
export const PLINKO_ROWS = 8;
export const PLINKO_MODES = {
  low: { label: 'Tranquillo', slots: [4.0, 2.0, 1.2, 0.9, 0.7, 0.9, 1.2, 2.0, 4.0] },
  med: { label: 'Caldo', slots: [15.0, 3.0, 1.4, 0.6, 0.45, 0.6, 1.4, 3.0, 15.0] },
  high: { label: 'Follia', slots: [40.0, 4.0, 1.15, 0.3, 0.2, 0.3, 1.15, 4.0, 40.0] },
};

// -----------------------------------------------------------------------------
// Slot Friggitora — vincite medie frequenti + jackpot raro e alto
// -----------------------------------------------------------------------------
export const SLOT_SYMBOLS = [
  { id: 'PAN', label: '🍳', name: 'Padella d’Oro', payout3: 100, weight: 4 },
  { id: 'CHICKEN', label: '🍗', name: 'Pollo & Patate', payout3: 25, weight: 10 },
  { id: 'TORTELLI', label: '🥟', name: 'Tordelli', payout3: 12, weight: 16 },
  { id: 'SOFA', label: '🛋️', name: 'Divano VIP', payout3: 8, weight: 20 },
  { id: 'SANDWICH', label: '🥪', name: 'Schiacciatina', payout3: 5, weight: 25 },
  { id: 'WINE', label: '🍷', name: 'Vino Bono', payout3: 3, weight: 25 },
];
export const SLOT_RULES = {
  trisChance: 0.06,
  pairChance: 0.25,
  pairMult: 1.2,
  // Raffreddamento: dopo 4 vincite di fila (o 3, con questa probabilità) perde per forza.
  cooldownAfter: 4,
  cooldownChanceAt3: 0.45,
};

// -----------------------------------------------------------------------------
// Roulette del Berò — 25 tasche: 6 per tipo di piatto + 1 Sogno del Berò
// -----------------------------------------------------------------------------
export const ROULETTE_MULTS = {
  caldi: 2.0,
  classici: 2.0,
  primo: 4.2,
  secondo: 4.2,
  fritto: 4.2,
  forno: 4.2,
  bero: 25,
};
// La vincita garantita dopo una serie di sconfitte vale solo sulle puntate a 2x:
// sulle puntate secche e sul Sogno del Berò era una vincita sicura da sfruttare.
export const ROULETTE_PITY = { streak: 5, bets: ['caldi', 'classici'] };

// -----------------------------------------------------------------------------
// Dadi da Bancone e Corsa dei Mezzi
// -----------------------------------------------------------------------------
export const DICE_MULTS = { under7: 2.4, over7: 2.4, exact7: 6.0, double: 6.0 };

export const RACE_ODDS = {
  jeep: { mult: 2.5, weight: 40 },
  liberty: { mult: 3.6, weight: 28 },
  muletto: { mult: 5.4, weight: 19 },
  bici: { mult: 7.8, weight: 13 },
};

// -----------------------------------------------------------------------------
// Padella Bomba — moltiplicatore = fattore / probabilità di sopravvivere
// -----------------------------------------------------------------------------
export const MINES_RULES = { fairFactor: 1.06, maxMult: 35 };

export function computeMinesMultiplier(bombs, safeHits) {
  if (safeHits <= 0) return 1.0;
  let prob = 1;
  for (let i = 0; i < safeHits; i += 1) {
    prob *= (25 - bombs - i) / (25 - i);
  }
  const raw = MINES_RULES.fairFactor / Math.max(0.001, prob);
  return Math.min(MINES_RULES.maxMult, Math.round(raw * 100) / 100);
}

// -----------------------------------------------------------------------------
// Blackjack vs La Friggitora — "aiutini" al giocatore
// -----------------------------------------------------------------------------
export const BLACKJACK_RULES = {
  naturalMult: 2.5,
  naturalMultHotHand: 3.0,
  // Mano iniziale 12-15: probabilità di sostituire la seconda carta con una alta
  playerInitBoost: 0.1,
  // Carta chiesta su 12-16: probabilità che sia "sicura"
  playerHitHelp: 0.1,
  // 21 secco del banco: probabilità di trasformarlo in una mano normale
  dealerNaturalDodge: 0.65,
  // Banco su 12-17: probabilità di pescare una carta che lo fa sballare
  dealerBustBoost: 0.12,
  dealerStandAt: 17,
  // Friggitora distratta (evento del giorno): banco più debole
  debuff: { dealerBustBoost: 0.15, dealerStandAt: 17 },
};

// -----------------------------------------------------------------------------
// Briscola, Calcio Balilla e Freccette
// -----------------------------------------------------------------------------
export const BRISCOLA_MULTS = { classic: 2.6, fast: 2.25 };
export const FOOSBALL_MULT = 2.45;
// Velocità delle stecche dell'avversario (campo al secondo): più bassa = avversario più battibile.
export const FOOSBALL_RULES = { aiSpeed: 0.58 };
export const DARTS_TIERS = [
  { minScore: 150, mult: 13 },
  { minScore: 115, mult: 5.5 },
  { minScore: 80, mult: 2.7 },
  { minScore: 45, mult: 1.6 },
];

// -----------------------------------------------------------------------------
// Aviator (Steam Deck) — "crash" a ritorno costante
// -----------------------------------------------------------------------------
// Con probabilità instantCrashChance l'aereo esplode subito (1.00x). Altrimenti il
// punto di crash segue P(crash ≥ x) = k / x: qualunque moltiplicatore incassi
// (sopra la soglia minima k) il ritorno atteso è lo stesso, targetRtp(minuti).
export const AVIATOR_RULES = { instantCrashChance: 0.06, maxMult: 50 };

export function aviatorCrashPoint(random = Math.random) {
  if (random() < AVIATOR_RULES.instantCrashChance) return 1.0;
  const k = targetRtp(GAME_MINUTES.aviator) / (1 - AVIATOR_RULES.instantCrashChance);
  const u = random();
  return Math.min(AVIATOR_RULES.maxMult, Math.round((k / Math.max(1e-9, 1 - u)) * 100) / 100);
}

// Velocità di salita del moltiplicatore (x al secondo): 1x → 2x in ~4,5 s, poi accelera.
export function aviatorClimbSpeed(mult) {
  return 0.14 + Math.pow(Math.max(0, mult - 1), 1.05) * 0.26;
}

// -----------------------------------------------------------------------------
// BeròStars Poker — tavoli legati alle 3 puntate unificate
// -----------------------------------------------------------------------------
// Buy-in = puntata × buyInPerStake, bui grande = buy-in / bigBlindsPerBuyIn.
// Il Poker non applica moltiplicatori alle vincite: si vincono le fiches dei bot.
// Obiettivo per il giocatore "medio": guadagno a mano = (targetRtp(minuti) − 1) ×
// puntata del tavolo. Si regola con la "larghezza" dei bot nel vedere le puntate.
export const POKER_RULES = {
  buyInPerStake: 2,
  bigBlindsPerBuyIn: 20,
  botTightnessShift: -0.08,
  botRefillMaxBuyIns: 1.3,
};
const POKER_TABLE_NAMES = [
  { id: 'amici', name: 'Tavolo Amici' },
  { id: 'serra', name: 'Tavolo della Serra' },
  { id: 'vip', name: 'Tavolo VIP Friggitora' },
];

export function pokerTables(stakes) {
  return POKER_TABLE_NAMES.map((t, i) => {
    const stake = Math.max(10, Math.round(stakes[i] ?? stakes[stakes.length - 1] ?? 50));
    const buyIn = stake * POKER_RULES.buyInPerStake;
    const bb = Math.max(2, Math.round(buyIn / POKER_RULES.bigBlindsPerBuyIn));
    return { ...t, stake, buyIn, bb, sb: Math.max(1, Math.floor(bb / 2)) };
  });
}

// -----------------------------------------------------------------------------
// Versilia: Gratta e Vinci d’Oro IP, Ruota VIP e Tavolo High-Roller
// -----------------------------------------------------------------------------
// Costi in euro "base" (Prestigio 0): crescono con getScaledPrice come le puntate.
// I premi sono multipli del costo; le probabilità sono cumulative nell'ordine.
export const IP_SCRATCH = {
  baseCost: 100,
  marikaLv3Cost: 80, // sconto di Marika (Lv.3)
  marikaLv5LuckBoost: 0.01, // fortuna di Marika (Lv.5): +1 punto sul jackpot
  prizes: [
    { id: 'finocchini', mult: 15, chance: 0.025 },
    { id: 'jeep', mult: 4, chance: 0.07 },
    { id: 'polpo', mult: 1.5, chance: 0.17 },
    { id: 'fuel', mult: 1, chance: 0.22 },
  ],
};

export const VIP_WHEEL = {
  baseCost: 250,
  prizes: [
    { id: 'jackpot', mult: 10, chance: 0.04 },
    { id: 'platino', mult: 3, chance: 0.1 },
    { id: 'oro', mult: 1.5, chance: 0.22 },
    { id: 'kit', mult: 0.6, chance: 0.24 }, // + 2 Olio 2x + 2 WhatsApp
  ],
};

export const VIP_HIGH_ROLLER = {
  baseBet: 500,
  modes: {
    color: { chance: 0.48, mult: 2.55 },
    number: { chance: 0.18, mult: 6.8 },
  },
};

/** Estrae un premio da una tabella { chance } cumulativa; null se non vince. */
export function pickPrize(prizes, roll) {
  let acc = 0;
  for (const p of prizes) {
    acc += p.chance;
    if (roll < acc) return p;
  }
  return null;
}

export function briscolaMinutes(mode) {
  return mode === 'fast' ? GAME_MINUTES.briscolaFast : GAME_MINUTES.briscolaClassic;
}

// -----------------------------------------------------------------------------
// Rank per gioco
// -----------------------------------------------------------------------------
// Ogni gioco ha un rank che sale con le partite giocate a quel gioco: i giochi rapidi
// chiedono più partite per rank, quelli lunghi meno (vedi RANK_PLAYS_FOR_RANK2).
// Rank 1 = ritorno rank1Rtp (in pratica nessun profitto); il ritorno cresce in modo
// lineare e al rank fullModelRank vale targetRtp(minuti) del modello a tempo; oltre
// continua a crescere. Il bonus di Prestigio/Ascensione (minigameWinMultiplier)
// moltiplica solo la parte guadagnata coi rank, non il rank 1.
// Le tabelle dei giochi restano tarate su targetRtp: il rank si applica come
// moltiplicatore delle vincite (rankWinMultiplier).
export const RANK_RULES = {
  rank1Rtp: 0.99,
  fullModelRank: 5,
  baseMaxRank: 10,
  maxRankPerAscension: 2,
  // partite totali per il rank r = partite per il rank 2 × (r − 1)^xpExponent
  xpExponent: 1.6,
};

// Partite per arrivare al rank 2, per gioco. Circa 10 × (5 / minuti di una partita)^0,75:
// i giochi rapidi chiedono più partite, ma meno che in proporzione al tempo, così anche
// a Briscola servono diverse partite per ogni rank. Poker: si contano le mani.
// Gratta e Vinci e High-Roller (1 al giorno) e Ruota VIP (1 a settimana) hanno soglie basse.
export const RANK_PLAYS_FOR_RANK2 = {
  plinko: 20, // conta il lancio: una raffica da 5 o 10 patate vale come un lancio singolo
  slots: 15,
  roulette: 15,
  dice: 15,
  race: 12,
  aviator: 10,
  darts: 9,
  mines: 7,
  blackjack: 7,
  poker: 7,
  foosball: 6,
  briscola: 4, // la Briscola classica (40 carte) vale 2 partite, la lampo 1
  scratch: 2,
  vipHighRoller: 2,
  vipWheel: 1,
};

/** Quanto vale una partita per il rank (Briscola classica = 2). */
export function rankPlayWeight(key, mode) {
  return key === 'briscola' && mode !== 'fast' ? 2 : 1;
}

// Giochi poco giocati (dati D1 di dicembre 2026, meno di 20 giocate in tutto):
// ogni loro partita vale 1,5 per il rank.
export const RANK_XP_BOOST = {
  roulette: 1.5,
  briscola: 1.5,
  poker: 1.5,
  foosball: 1.5,
  mines: 1.5,
  dice: 1.5,
  darts: 1.5,
  race: 1.5,
};

export const RANKED_GAMES = [
  { key: 'plinko', icon: '🥔', name: 'Plinko' },
  { key: 'slots', icon: '🎰', name: 'Slot Friggitora' },
  { key: 'roulette', icon: '🎡', name: 'Roulette' },
  { key: 'blackjack', icon: '🃏', name: 'Blackjack' },
  { key: 'poker', icon: '♠️', name: 'Texas Hold’em' },
  { key: 'mines', icon: '💣', name: 'Padella Bomba' },
  { key: 'briscola', icon: '🂡', name: 'Briscola' },
  { key: 'race', icon: '🏁', name: 'Corsa dei Mezzi' },
  { key: 'dice', icon: '🎲', name: 'Dadi' },
  { key: 'foosball', icon: '⚽', name: 'Calcio Balilla' },
  { key: 'darts', icon: '🎯', name: 'Freccette' },
  { key: 'aviator', icon: '✈️', name: 'Aviator' },
  { key: 'scratch', icon: '🎟️', name: 'Gratta e Vinci IP' },
  { key: 'vipWheel', icon: '🎡', name: 'Ruota VIP' },
  { key: 'vipHighRoller', icon: '💎', name: 'Tavolo High-Roller' },
];

/** Minuti di gioco di una giocata, per gioco del rank (Briscola: per modalità). */
export function rankGameMinutes(key, mode) {
  if (key === 'briscola') return briscolaMinutes(mode);
  if (key === 'scratch') return GAME_MINUTES.ipScratch;
  return GAME_MINUTES[key] ?? 5;
}

export function maxGameRank(ascensionLevel = 0) {
  return RANK_RULES.baseMaxRank + RANK_RULES.maxRankPerAscension * Math.max(0, Math.floor(ascensionLevel || 0));
}

/** Partite totali (pesate) per arrivare al rank r nel gioco key. */
export function rankXpFor(key, rank) {
  if (rank <= 1) return 0;
  return Math.round((RANK_PLAYS_FOR_RANK2[key] ?? 10) * (rank - 1) ** RANK_RULES.xpExponent);
}

export function rankFromXp(key, xp, maxRank) {
  let r = 1;
  while (r < maxRank && (Number(xp) || 0) >= rankXpFor(key, r + 1)) r += 1;
  return r;
}

/** Ritorno medio del gioco al rank dato, senza bonus di progressione. */
export function rankRtp(key, rank, mode) {
  const target = targetRtp(rankGameMinutes(key, mode));
  const t = (Math.max(1, rank) - 1) / (RANK_RULES.fullModelRank - 1);
  return RANK_RULES.rank1Rtp + (target - RANK_RULES.rank1Rtp) * t;
}

/**
 * Moltiplicatore da applicare alle vincite (tabelle tarate su targetRtp).
 * progression = minigameWinMultiplier(effort): sopra 1 moltiplica solo il guadagno
 * dato dai rank, sotto 1 (malus) riduce tutto.
 */
export function rankWinMultiplier(key, rank, { mode, progression = 1 } = {}) {
  const target = targetRtp(rankGameMinutes(key, mode));
  const base = RANK_RULES.rank1Rtp;
  const edge = rankRtp(key, rank, mode) - base;
  const bonus = Math.max(1, progression);
  const malus = Math.min(1, progression);
  return ((base + edge * bonus) / target) * malus;
}

// Poker: il rank cambia quanto i bot vedono le puntate (niente moltiplicatori sulle vincite).
export const POKER_RANK_RULES = {
  shiftAtRank1: 0.2,
  shiftPerRank: -0.07,
  minShift: -0.24, // oltre questo i bot non diventano più larghi (circa dal rank 7)
};

export function pokerBotShift(rank) {
  const s = POKER_RANK_RULES.shiftAtRank1 + POKER_RANK_RULES.shiftPerRank * (Math.max(1, rank) - 1);
  return Math.max(POKER_RANK_RULES.minShift, s);
}

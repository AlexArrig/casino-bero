// v5.60.1: Simulatore di Guida e Commando Versilia spenti finché non sono rifatti.
// Gli acquisti restano nel salvataggio: rimettendo true tornano a chi li aveva.
export const LIFE_GAMES_OPEN = false;
/** Obiettivi, premi dell'Armadio e Record legati ai due giochi spenti. */
export const LIFE_GAMES_ACHIEVEMENTS = ['sim_first_win', 'sim_all_tracks', 'shooter_10'];
export const LIFE_GAMES_AVATAR_ITEMS = ['racing_helmet', 'camo_suit'];
export const LIFE_GAMES_RECORDS = ['sim_versilia', 'sim_apuane', 'sim_forte', 'shooter'];

// === LA VITA DEL CAPO (v5.59.0) ===
// Eventi a sorpresa della storia del Capo della Serra, amici che passano a trovarti, la Juventus da
// dirigere, il Letto King, il Simulatore di Guida e lo sparatutto al PC. Solo dati: la logica sta in
// LifeState.js (metodi di GameState). Le cifre sono in euro "base": il gioco le scala con
// getScaledPrice (Prestigio/Ascensione).

// ---------------------------------------------------------------------------------------------
// Eventi del Capo
// ---------------------------------------------------------------------------------------------

/** Scivolata sulle carte di plastica dei fiori andando in ufficio. */
export const CAPO_SLIP = { chance: 0.04, days: 10 };
/** Pugno all'ascensore (mano rotta). */
export const ELEVATOR_PUNCH = { chance: 0.05, days: 21 };

/** RLCS su Rocket League 2: un torneo a settimana, 3 turni. */
export const RLCS_RL2 = {
  minutes: 60,
  rounds: [
    { id: 'quarti', name: 'Quarti di finale', prize: 80 },
    { id: 'semi', name: 'Semifinale', prize: 200 },
    { id: 'finale', name: 'Finale', prize: 600 },
  ],
  /** Possibilità di vincere un turno: base + a ogni rank di Rocket League (Gold I = 0, SSL = 15). */
  baseWin: 0.42,
  perRank: 0.03,
  maxWin: 0.88,
};

/** Discorsi degli operai sulle carte di plastica (fumetto sopra la testa in serra). */
export const SLEEVE_TALK = [
  ['Gino', 'Queste carte di plastica sono peggio del ghiaccio!'],
  ['Ivo', 'Ieri il Dudu Tre ha fatto una spaccata da ballerino.'],
  ['Gino', 'Le butti per terra e poi chi le raccoglie? Il Capo?'],
  ['Ivo', 'Una volta ci ho visto volare un vaso di gerani.'],
  ['Gino', 'Scivoli, fai un volo e ti ritrovi in mutua.'],
  ['Ivo', 'Mettiamo il cartello: “Pavimento a rischio carta”.'],
];

// ---------------------------------------------------------------------------------------------
// Gli amici del Berò
// ---------------------------------------------------------------------------------------------
// Effetti di una scelta: minutes (tempo che passa), morale (% di oggi), money (+€ base),
// cost (−€ base, serve averli), chance (0–1: se c'è, win*/lose* scelgono l'esito).

// Amici: spostati in FriendsCatalog.js (v5.72.0, 18 amici con livelli, carte e scambi)
export { FRIENDS, getFriendById, FRIEND_VISIT } from './FriendsCatalog.js';

// ---------------------------------------------------------------------------------------------
// Letto King
// ---------------------------------------------------------------------------------------------
export const KING_BED = {
  id: 'king_bed',
  icon: '🛏️',
  name: 'Letto King del Berò',
  price: 6000,
  bonusPct: 5,
  description: 'Due piazze e mezzo, testata imbottita d’oro e quattro cuscini: +5% fisso, che si somma anche oltre il tetto dei bonus. Resta tuo per sempre.',
};

// ---------------------------------------------------------------------------------------------
// Juventus del Berò
// ---------------------------------------------------------------------------------------------
export const JUVE_CLUB = {
  startStake: 10,
  sharePack: 5,
  shareBase: 20000,
  signAt: 25,
  presidentAt: 51,
  ownerAt: 100,
  /** Dividendi a settimana per il 100% delle quote, in euro base. */
  weekBase: 4000,
  winBonus: 0.15,
  ownerDividendMult: 1.5,
  maxStrength: 10,
  seasonMatches: 8,
  scudettoPoints: 17,
  scudettoBase: 60000,
};

export const JUVE_TACTICS = [
  { id: 'def', icon: '🧱', name: 'Catenaccio', desc: 'Si vince meno, ma si perde poco: più pareggi.' },
  { id: 'bal', icon: '⚖️', name: 'Equilibrata', desc: 'La Juve di sempre.' },
  { id: 'off', icon: '⚔️', name: 'Tutti all’attacco', desc: 'Più vittorie e più sconfitte, pochi pareggi.' },
];

export const JUVE_SIGNINGS = [
  { id: 'muro', icon: '🧱', name: 'Il Muro di Camaiore', role: 'Difensore', str: 1, base: 30000 },
  { id: 'saracinesca', icon: '🧤', name: 'La Saracinesca di Lucca', role: 'Portiere', str: 1, base: 35000 },
  { id: 'fenomeno', icon: '⚡', name: 'Il Fenomeno di Viareggio', role: 'Attaccante', str: 2, base: 55000 },
  { id: 'regista', icon: '🎼', name: 'Il Regista delle Apuane', role: 'Centrocampista', str: 2, base: 65000 },
  { id: 'treno', icon: '🚄', name: 'Il Treno della Versilia', role: 'Ala', str: 2, base: 75000 },
  { id: 'bomber', icon: '💥', name: 'Il Bomber del Forte', role: 'Centravanti', str: 3, base: 160000 },
];

export const JUVE_STADIUM = [
  { level: 1, name: 'Curve rifatte', base: 60000, pct: 25 },
  { level: 2, name: 'Maxischermi e luci LED', base: 150000, pct: 50 },
  { level: 3, name: 'Tetto e Sky Box del Berò', base: 400000, pct: 80 },
];

/** Probabilità di partenza della partita (come prima di questa versione). */
export const JUVE_BASE_PROBS = { win: 0.48, draw: 0.22, loss: 0.3 };
/** v5.106.0: vittoria in più con la Prova della Juve aperta (le quote si ricalcolano). */
export const JUVE_QUEST_WIN_SHIFT = 0.2;

export function juveRoleFor(stake) {
  if (stake >= JUVE_CLUB.ownerAt) return { id: 'owner', icon: '👑', name: 'Proprietario' };
  if (stake >= JUVE_CLUB.presidentAt) return { id: 'president', icon: '🎩', name: 'Presidente' };
  return { id: 'director', icon: '💼', name: 'Dirigente da remoto' };
}

// ---------------------------------------------------------------------------------------------
// Simulatore di Guida
// ---------------------------------------------------------------------------------------------
export const DRIVING_SIM = {
  id: 'driving_sim',
  icon: '🏎️',
  name: 'Simulatore di Guida',
  price: 9000,
  description: 'Postazione con sedile da corsa, volante e tre schermi in Sala Giochi: gare da Formula su circuiti veri da guidare tu, con la classifica del gruppo per ogni tracciato.',
  minutes: 20,
  laps: 3,
  /** Premi a fine gara per posizione (1°–6°), in euro base, per le prime `paidRaces` gare del giorno. */
  prizes: [220, 140, 90, 50, 25, 10],
  paidRaces: 3,
};

/** Circuiti: punti di controllo in metri (chiusi), larghezza della pista. */
export const RACE_TRACKS = [
  {
    id: 'sim_versilia',
    name: 'Circuito della Versilia',
    icon: '🌊',
    width: 14,
    pts: [[0, 0], [120, 0], [190, 30], [210, 100], [170, 160], [90, 170], [40, 130], [-20, 150], [-90, 120], [-110, 50], [-70, 0]],
  },
  {
    id: 'sim_apuane',
    name: 'Anello delle Apuane',
    icon: '⛰️',
    width: 13,
    pts: [[0, 0], [160, -10], [230, 40], [220, 110], [150, 120], [120, 80], [60, 90], [40, 160], [-40, 170], [-100, 110], [-80, 40]],
  },
  {
    id: 'sim_forte',
    name: 'Gran Premio del Forte',
    icon: '🏁',
    width: 15,
    pts: [[0, 0], [260, 0], [300, 40], [260, 80], [120, 80], [90, 120], [130, 170], [60, 200], [-40, 170], [-60, 60]],
  },
];

// ---------------------------------------------------------------------------------------------
// Sparatutto al PC: Commando Versilia
// ---------------------------------------------------------------------------------------------
export const SHOOTER = {
  name: 'Commando Versilia',
  minutes: 20,
  /** Premio per ondata superata, in euro base, nelle prime `paidMatches` partite del giorno. */
  wavePrize: 30,
  paidMatches: 3,
  maxHp: 100,
};

export const SHOOTER_WEAPONS = [
  { id: 'pistol', icon: '🔫', name: 'Pistola d’ordinanza', price: 0, damage: 34, rate: 3.2, mag: 12, reload: 1.1, spread: 0.012, pellets: 1, range: 60, auto: false },
  { id: 'smg', icon: '💨', name: 'Mitraglietta “Libeccio”', price: 2500, damage: 20, rate: 11, mag: 30, reload: 1.6, spread: 0.03, pellets: 1, range: 45, auto: true },
  { id: 'shotgun', icon: '💥', name: 'Fucile a pompa “Scirocco”', price: 4000, damage: 16, rate: 1.3, mag: 6, reload: 2.2, spread: 0.08, pellets: 8, range: 22, auto: false },
  { id: 'rifle', icon: '🎯', name: 'Fucile d’assalto “Maestrale”', price: 7000, damage: 30, rate: 8, mag: 30, reload: 1.9, spread: 0.016, pellets: 1, range: 80, auto: true },
  { id: 'sniper', icon: '🔭', name: 'Precisione “Tramontana”', price: 12000, damage: 150, rate: 0.9, mag: 5, reload: 2.6, spread: 0.002, pellets: 1, range: 160, auto: false },
];

export function getShooterWeapon(id) {
  return SHOOTER_WEAPONS.find((w) => w.id === id) || SHOOTER_WEAPONS[0];
}

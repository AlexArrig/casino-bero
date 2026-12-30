// =============================================================================
// BILANCIAMENTO MINIGIOCHI — fonte unica di tempi e quote
// =============================================================================
// Ogni gioco del casinò e del bar legge da qui i minuti di gioco che consuma e le
// sue tabelle di vincita. Il simulatore `node tools/balance-sim.mjs` importa lo
// stesso file: dopo ogni ritocco va rilanciato per controllare i ritorni.
//
// Modello: un gioco che "porta via" più tempo deve rendere di più, e sempre di più
// per ogni minuto (v5.14.0):
//   ritorno atteso (RTP) = base + perMinute × minuti + perMinuteSq × minuti²
// Un giro rapido da 3 minuti torna circa pari (101%), una Briscola da 30 minuti
// rende il 173% (più il bonus del gioco). Per minuto i giochi lunghi rendono molto
// di più dei rapidi, così conviene sedersi a un tavolo invece di spammare.
// Le tabelle di vincita qui sotto sono tarate su tableRtp (la parte lineare): la
// differenza fino a targetRtp la aggiunge il moltiplicatore del rank (rankWinMultiplier).
// Le quote sono a Prestigio 0, senza Mercoldì né talenti.

export const RTP_MODEL = { base: 0.98, perMinute: 0.01, perMinuteSq: 0.0005 };

/** Ritorno su cui sono tarate le tabelle dei giochi (parte lineare del modello). */
export function tableRtp(minutes) {
  return RTP_MODEL.base + RTP_MODEL.perMinute * minutes;
}

/** Ritorno obiettivo al rank pieno: cresce più che in proporzione ai minuti. */
export function targetRtp(minutes) {
  return tableRtp(minutes) + RTP_MODEL.perMinuteSq * minutes * minutes;
}

// Bonus extra di alcuni giochi sul ritorno obiettivo (richieste dei giocatori).
export const RTP_BONUS = { briscola: 0.2, foosball: 0.12 };
// Quanto cresce il ritorno per ogni rank oltre il rank pieno (1 = come fino al rank 5).
export const RANK_SLOPE = { blackjack: 1.6, darts: 1.6, foosball: 1.3 };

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
  poker: 5, // una mano: ~15-20 s reali (v5.43.0: era 8)
  kingBank: 6, // Banco del Re (v5.48.0): una mano di Blackjack con 3 bot, ~10 s reali
  royalSlot: 4, // Slot del Re 5×5 (v5.48.0)
  palletTower: 5, // Torre di Bancali (v5.49.0): fino a 12 bancali, ~15-25 s reali
  capoDice: 1, // Dice del Re (v5.51.0): un click
  limbo: 1, // Limbo del Re (v5.51.0): un click
  keno: 2, // Keno della Serra (v5.51.0): un'estrazione da 10 vasi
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
// Roulette della Friggitora (v5.14.0) — 25 tasche: 12 Rosse, 12 Nere, 1 Verde
// -----------------------------------------------------------------------------
// Quota = tableRtp(minuti roulette) / probabilità, arrotondata per difetto a 0,05.
// Il rank alza le vincite come negli altri giochi (rankWinMultiplier).
export const ROULETTE_POCKETS = { red: 12, black: 12, green: 1 };
const ROULETTE_TOTAL = ROULETTE_POCKETS.red + ROULETTE_POCKETS.black + ROULETTE_POCKETS.green;
const rouletteQuote = (pockets) => Math.floor(((tableRtp(GAME_MINUTES.roulette) * ROULETTE_TOTAL) / pockets) * 20) / 20;
export const ROULETTE_MULTS = {
  red: rouletteQuote(ROULETTE_POCKETS.red),
  black: rouletteQuote(ROULETTE_POCKETS.black),
  green: rouletteQuote(ROULETTE_POCKETS.green),
};
// La vincita garantita dopo una serie di sconfitte vale solo su Rosso e Nero.
export const ROULETTE_PITY = { streak: 5, bets: ['red', 'black'] };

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

/** cells = padelle coperte in gioco (25 meno quelle sicure svelate dal rank). */
export function computeMinesMultiplier(bombs, safeHits, cells = 25) {
  if (safeHits <= 0) return 1.0;
  let prob = 1;
  for (let i = 0; i < safeHits; i += 1) {
    prob *= (cells - bombs - i) / (cells - i);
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
export const FOOSBALL_MULT = 1.83;
// Velocità delle stecche dell'avversario (campo al secondo): più bassa = avversario più battibile.
export const FOOSBALL_RULES = { aiSpeed: 0.45 };
// Difficoltà del Balilla. Facile: avversario lento e in ritardo, pallina più lenta e ogni tanto
// un tuo tiro va in rete da solo (autoGoal = probabilità a tocco). La quota è più bassa.
export const FOOSBALL_MODES = {
  easy: { id: 'easy', label: '🧸 Facile', aiSpeed: 0.3, aiLag: 0.35, ballScale: 0.85, autoGoal: 0.1, mult: 1.1 },
  medium: { id: 'medium', label: '⚽ Media', aiSpeed: FOOSBALL_RULES.aiSpeed, aiLag: 0, ballScale: 1, autoGoal: 0, mult: FOOSBALL_MULT },
  // Golden Gol (v5.40.0): come Media ma vince chi segna per primo. Partita corta, quota tarata dal simulatore.
  golden: { id: 'golden', label: '⚡ Golden Gol', aiSpeed: FOOSBALL_RULES.aiSpeed, aiLag: 0, ballScale: 1, autoGoal: 0, mult: 1.85, goals: 1, minutes: 4 },
};
export const foosballMode = (id) => FOOSBALL_MODES[id] || FOOSBALL_MODES.medium;
// Tarati (v5.14.0) sulla mira a mouse: il giocatore medio mira al Triplo 20 senza
// aspettare il mirino; chi aspetta che il mirino si fermi fa molto di più.
export const DARTS_TIERS = [
  { minScore: 140, mult: 3.25 },
  { minScore: 100, mult: 1.7 },
  { minScore: 70, mult: 1.1 },
];

// -----------------------------------------------------------------------------
// Aviator (Steam Deck) — "crash" a ritorno costante
// -----------------------------------------------------------------------------
// Con probabilità instantCrashChance l'aereo esplode subito (1.00x). Altrimenti il
// punto di crash segue P(crash ≥ x) = k / x: qualunque moltiplicatore incassi
// (sopra la soglia minima k) il ritorno atteso è lo stesso, targetRtp(minuti).
// Col rank cala (senza scriverlo in gioco) la probabilità del crash immediato: il resto
// della curva si ritara da solo con k, quindi il ritorno atteso non cambia.
/**
 * 🗡️ Dungeon del Berò (Steam Deck, v5.73.0): 5 piani, 3 porte, dietro una c'è il mostro.
 * Superare k piani ha probabilità (2/3)^k: le quote danno ~103% su ogni incasso, come le altre console.
 */
export const DECK_DUNGEON = {
  floors: 5,
  doors: 3,
  pays: [1.55, 2.3, 3.5, 5.2, 7.9],
  freePays: [8, 12, 18, 26, 40], // partita gratis (saldo sotto la puntata minima)
};

export const AVIATOR_RULES = {
  instantCrashChance: 0.06,
  instantCrashPerRank: 0.005,
  minInstantCrash: 0.01,
  maxMult: 50,
  // Razzo (v5.29.0): su circa 1 volo su 3 la salita iniziale è più veloce. È estratto a parte,
  // NON dipende dal punto di crash: è spettacolo, non un indizio (altrimenti si sfrutta).
  rocketChance: 0.33,
  rocketBoost: 1.9,
  rocketUntil: 3,
  // Più aerei, incasso automatico e Volo d'Oro (v5.33.0). Ogni aereo è una puntata con il suo
  // punto di crash (indipendente). Nel Volo d'Oro (rivelato al decollo, mai prima di puntare)
  // tutti gli aerei arrivano almeno a goldMin. Dalla v5.45.3 non si fermano più tutti a goldMin:
  // volano come un volo normale che di sicuro supera goldMin (metà oltre 2 × goldMin), così il
  // regalo vale uguale per chi incassa a goldMin e per chi aspetta di più.
  planesBase: 2,
  extraPlaneAtRanks: [4, 8],
  goldChance: 0.07,
  goldPerRank: 0.008,
  maxGoldChance: 0.18,
  goldMin: 2,
  autoTargets: [1.3, 1.5, 2, 3, 5, 10],
};

export function aviatorInstantCrashChance(rank = 1) {
  const r = Math.max(1, Math.floor(rank || 1));
  return Math.max(AVIATOR_RULES.minInstantCrash, AVIATOR_RULES.instantCrashChance - AVIATOR_RULES.instantCrashPerRank * (r - 1));
}

export function aviatorCrashPoint(random = Math.random, rank = 1) {
  const instant = aviatorInstantCrashChance(rank);
  if (random() < instant) return 1.0;
  const k = tableRtp(GAME_MINUTES.aviator) / (1 - instant);
  const u = random();
  return Math.min(AVIATOR_RULES.maxMult, Math.round((k / Math.max(1e-9, 1 - u)) * 100) / 100);
}

/** Aerei che puoi far volare insieme a questo rank. */
export function aviatorPlanesForRank(rank = 1) {
  const r = Math.max(1, Math.floor(rank || 1));
  return AVIATOR_RULES.planesBase + AVIATOR_RULES.extraPlaneAtRanks.filter((x) => r >= x).length;
}

export function aviatorGoldChance(rank = 1) {
  const r = Math.max(1, Math.floor(rank || 1));
  return Math.min(AVIATOR_RULES.maxGoldChance, AVIATOR_RULES.goldChance + AVIATOR_RULES.goldPerRank * (r - 1));
}

/**
 * Crash di un aereo del Volo d'Oro (v5.45.3): la stessa curva dei voli normali, ma presa solo
 * sopra goldMin (P(oltre x) = goldMin / x). Prima ogni crash sotto goldMin diventava goldMin
 * e più di metà degli aerei si fermava esattamente a 2,00x.
 */
export function aviatorGoldCrashPoint(random = Math.random) {
  const u = random();
  const c = AVIATOR_RULES.goldMin / Math.max(1e-9, 1 - u);
  return Math.min(AVIATOR_RULES.maxMult, Math.max(AVIATOR_RULES.goldMin, Math.round(c * 100) / 100));
}

/** Un volo con n aerei: { gold, crashes } (nel Volo d'Oro ogni aereo supera goldMin). */
export function aviatorFlight(random = Math.random, rank = 1, planes = 1, { royal = false } = {}) {
  // Aviator Reale (v5.48.0): prima si estrae il Volo della Corona, poi il Volo d'Oro.
  const crown = royal && random() < AVIATOR_ROYAL.crownChance;
  const gold = !crown && random() < aviatorGoldChance(rank);
  const crashes = [];
  for (let i = 0; i < Math.max(1, planes); i += 1) {
    crashes.push(crown ? aviatorCrownCrashPoint(random) : gold ? aviatorGoldCrashPoint(random) : aviatorCrashPoint(random, rank));
  }
  return { gold, crown, crashes };
}

// Velocità di salita del moltiplicatore (x al secondo): 1x → 2x in ~2,6 s (v5.29.0, era ~4,5 s),
// poi accelera. Col razzo la prima parte (fino a 3x) è quasi il doppio più veloce.
export function aviatorClimbSpeed(mult, rocket = false) {
  const base = 0.27 + Math.pow(Math.max(0, mult - 1), 1.05) * 0.3;
  return rocket && mult < AVIATOR_RULES.rocketUntil ? base * AVIATOR_RULES.rocketBoost : base;
}

/** Il razzo di questo volo: estrazione indipendente dal punto di crash. */
export const aviatorRocket = (random = Math.random) => random() < AVIATOR_RULES.rocketChance;

// -----------------------------------------------------------------------------
// -----------------------------------------------------------------------------
// Capo della Serra · Autunno (v5.48.0): Banco del Re e giochi Reali
// -----------------------------------------------------------------------------
// Puntata Reale: nei giochi Reali c'è una puntata in più, il MAX di oggi × ROYAL_STAKE_MULT.
export const ROYAL_STAKE_MULT = 3;

// Banco del Re: il Berò fa il banco a Blackjack contro 3 bot. Il fondo del banco è la puntata,
// ogni bot punta fondo / bots. Il banco sta su 17; il Blackjack dei bot paga 6 a 5 (il Re è il
// Re). Il guadagno atteso del banco segue tableRtp(kingBank) sul fondo, tarato nel simulatore
// con botMistake (quante volte un bot "si emoziona" e chiede carta su 15-16 quando non dovrebbe).
export const KING_BANK = {
  bots: 3,
  naturalPays: 1.2,
  dealerStandAt: 17,
  botMistake: 0.12,
  // Ospiti della Corte (v5.49.0): giocano una mano contro il banco del Re con i loro soldi.
  // Vincita = puntata × (1 + guestWinPays), Blackjack × (1 + guestNaturalPays). Al Re va una
  // commissione sulla sua economia, mai soldi dell'ospite.
  guestWinPays: 1.17,
  guestNaturalPays: 1.5,
  guestCommission: 0.1,
  guestCommissionsPerDay: 12,
  names: [
    { id: 'turista', icon: '🧳', name: 'Il Turista Tedesco' },
    { id: 'notaio', icon: '🎩', name: 'Il Notaio di Lido' },
    { id: 'zia', icon: '👵', name: 'La Zia del Consigliere' },
  ],
};

// Slot del Re: 5 rulli × 5 file, 9 linee (5 orizzontali, 2 diagonali, 2 a V). Su ogni linea paga
// la fila di 3, 4 o 5 simboli uguali da sinistra. 5 Padelle d'Oro = Jackpot della Reggia.
// La scala è calcolata in modo esatto per tableRtp(royalSlot), poi arrotondata a 0,5.
export const ROYAL_SLOT = { reels: 5, rows: 5, runMult: { 3: 1, 4: 3, 5: 12 } };
export const ROYAL_SLOT_LINES = [
  [0, 0, 0, 0, 0],
  [1, 1, 1, 1, 1],
  [2, 2, 2, 2, 2],
  [3, 3, 3, 3, 3],
  [4, 4, 4, 4, 4],
  [0, 1, 2, 3, 4],
  [4, 3, 2, 1, 0],
  [0, 1, 2, 1, 0],
  [4, 3, 2, 3, 4],
];
{
  const totalW = SLOT_SYMBOLS.reduce((a, s) => a + s.weight, 0);
  let ev = 0;
  for (const s of SLOT_SYMBOLS) {
    const p = s.weight / totalW;
    const m = ROYAL_SLOT.runMult;
    ev += s.payout3 * (p ** 3 * (1 - p) * m[3] + p ** 4 * (1 - p) * m[4] + p ** 5 * m[5]);
  }
  const scale = tableRtp(GAME_MINUTES.royalSlot) / ev;
  ROYAL_SLOT.pays = Object.fromEntries(
    SLOT_SYMBOLS.map((s) => [s.id, Object.fromEntries([3, 4, 5].map((k) => [k, Math.max(0.5, Math.round(s.payout3 * scale * ROYAL_SLOT.runMult[k] * 2) / 2)]))])
  );
}
/** Un giro della Slot del Re: griglia [rullo][fila], linee vincenti e moltiplicatore totale sulla puntata. */
export function royalSlotSpin(random = Math.random) {
  const totalW = SLOT_SYMBOLS.reduce((a, s) => a + s.weight, 0);
  const pick = () => {
    let r = random() * totalW;
    for (const s of SLOT_SYMBOLS) {
      r -= s.weight;
      if (r < 0) return s.id;
    }
    return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].id;
  };
  const grid = Array.from({ length: ROYAL_SLOT.reels }, () => Array.from({ length: ROYAL_SLOT.rows }, pick));
  const wins = [];
  let mult = 0;
  ROYAL_SLOT_LINES.forEach((line, li) => {
    const first = grid[0][line[0]];
    let run = 1;
    while (run < ROYAL_SLOT.reels && grid[run][line[run]] === first) run += 1;
    if (run < 3) return;
    const pay = ROYAL_SLOT.pays[first][run] / ROYAL_SLOT_LINES.length;
    mult += pay;
    wins.push({ line: li, symbol: first, run, pay });
  });
  const jackpot = wins.some((w) => w.symbol === 'PAN' && w.run === 5);
  return { grid, wins, mult, jackpot };
}

// Roulette Imperiale: due ruote da 25 tasche girano insieme e la puntata si divide a metà.
// Ogni ruota paga la sua quota; se tutte e due fanno il tuo colore arriva la Doppietta
// Imperiale (bonus × la puntata intera). Quota e bonus sono calcolati per avere tableRtp(roulette).
export const ROYAL_ROULETTE = { wheelShare: 0.8 };
{
  const rtp = tableRtp(GAME_MINUTES.roulette);
  ROYAL_ROULETTE.bets = Object.fromEntries(
    Object.entries(ROULETTE_POCKETS).map(([id, pockets]) => {
      const p = pockets / ROULETTE_TOTAL;
      const quote = Math.floor(((rtp * ROYAL_ROULETTE.wheelShare) / p) * 20) / 20;
      const bonus = Math.round(((rtp - p * quote) / (p * p)) * 20) / 20;
      return [id, { quote, bonus }];
    })
  );
}
/** Un tiro della Roulette Imperiale: colori delle due ruote e moltiplicatore sulla puntata intera. */
export function royalRouletteSpin(random = Math.random, bet = 'red') {
  const roll = () => {
    const r = random() * ROULETTE_TOTAL;
    if (r < ROULETTE_POCKETS.red) return 'red';
    if (r < ROULETTE_POCKETS.red + ROULETTE_POCKETS.black) return 'black';
    return 'green';
  };
  const wheels = [roll(), roll()];
  const spec = ROYAL_ROULETTE.bets[bet];
  const hits = wheels.filter((c) => c === bet).length;
  const doppietta = hits === 2;
  const mult = (hits * spec.quote) / 2 + (doppietta ? spec.bonus : 0);
  return { wheels, hits, doppietta, mult };
}

// Aviator Reale: 2 aerei in più del tuo rank (fino a 6) e il Volo della Corona, raro: tutti gli
// aerei superano crownMin (stessa curva presa sopra la soglia, come il Volo d'Oro della v5.45.3).
export const AVIATOR_ROYAL = { extraPlanes: 2, maxPlanes: 6, crownChance: 0.035, crownMin: 3 };
export function aviatorCrownCrashPoint(random = Math.random) {
  const c = AVIATOR_ROYAL.crownMin / Math.max(1e-9, 1 - random());
  return Math.min(AVIATOR_RULES.maxMult, Math.max(AVIATOR_ROYAL.crownMin, Math.round(c * 100) / 100));
}

// Tavolo del Re (Poker a 9 posti): buy-in alto e Mano fortunata più frequente.
export const POKER_ROYAL = { luckFactor: 0.6, shareOfMoney: 0.6 };

// === CAPO DELLA SERRA · INVERNO (v5.49.0) ===
const gaussRnd = (random) => {
  let u = 0;
  while (!u) u = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
};

// Torre di Bancali: un bancale scorre avanti e indietro sopra la torre e lo fermi tu. La parte
// che sporge si stacca e la torre si stringe; sotto minWidth crolla. Ogni piano alza il
// moltiplicatore e si incassa quando si vuole. L'oscillazione (wobble) sposta a caso il punto
// di caduta e a ogni piano la torre può crollare da sola (hazard, sempre di più): conta anche
// la fortuna. La tabella pays segue SOLO l'hazard (pays[k] = obiettivo / P(nessun crollo a
// fortuna fino al piano k)): chi mira perfetto rende tableRtp(palletTower) ovunque si fermi,
// chi sbaglia un po' rende meno. Così guardare la larghezza della torre non si sfrutta: se la
// tabella seguisse anche i crolli per mira, con la torre larga converrebbe salire sempre.
export const PALLET_TOWER = {
  floors: 12,
  sweep: 1.25, // il bancale va da -sweep a +sweep (in larghezze del primo bancale)
  speedStart: 1.1, // larghezze al secondo al primo piano
  speedStep: 0.1, // +10% a piano
  wobble: 0.025,
  wobbleStep: 0.005,
  hazard: 0.03, // crollo a fortuna al primo piano...
  hazardStep: 0.02, // ...e quanto cresce a piano
  minWidth: 0.12,
  // Moltiplicatore incassando dopo k piani (0..floors).
  pays: [0, 1.06, 1.11, 1.2, 1.32, 1.48, 1.7, 2, 2.41, 2.98, 3.77, 4.9, 6.54],
};
export const palletSpeed = (floor) => PALLET_TOWER.speedStart * (1 + PALLET_TOWER.speedStep * floor);
export const palletWobble = (floor) => PALLET_TOWER.wobble + PALLET_TOWER.wobbleStep * floor;
export const palletHazard = (floor) => PALLET_TOWER.hazard + PALLET_TOWER.hazardStep * floor;
/** Dove cade il bancale: top = { center, width } della cima, pos = dove lo hai fermato. */
export function palletDrop(top, pos, floor, random = Math.random) {
  if (random() < palletHazard(floor)) return { collapsed: true, sway: true, at: pos, width: top.width, center: top.center };
  const at = pos + gaussRnd(random) * palletWobble(floor);
  const l = Math.max(top.center - top.width / 2, at - top.width / 2);
  const r = Math.min(top.center + top.width / 2, at + top.width / 2);
  const width = r - l;
  if (width < PALLET_TOWER.minWidth) return { collapsed: true, at, width: Math.max(0, width), center: top.center };
  return { collapsed: false, at, center: (l + r) / 2, width };
}

// -----------------------------------------------------------------------------
// Giochi del Capo stile casinò online (v5.51.0): Dice, Limbo e Keno, solo per il Capo della
// Serra, sui 3 cabinati d'oro della Sala dei Banchetti. Il risultato lo estrae GameState (mai
// la UI) e il ritorno atteso è esatto per costruzione: tableRtp(minuti) qualunque scelta fai.
// Puntate Reali (getRoyalBetPresets), niente rank, vincite × Mercoldì × bonus minigiochi.
// -----------------------------------------------------------------------------
// Dice: esce un numero da 0,00 a 99,99. Scegli una soglia e "sopra" o "sotto": vinci se il
// numero sta dalla tua parte. Quota = ritorno / probabilità di vincere.
export const CAPO_DICE = { minChance: 2, maxChance: 98, step: 0.5 };
export function capoDiceChance(target, over) {
  const t = Math.max(0, Math.min(100, Number(target) || 50));
  return Math.max(0, Math.min(100, over ? 100 - t : t));
}
export function capoDicePays(chance) {
  return Math.floor((tableRtp(GAME_MINUTES.capoDice) / (Math.max(0.01, chance) / 100)) * 10000 + 1e-6) / 10000;
}
export function capoDiceRoll(random = Math.random) {
  return Math.floor(random() * 10000) / 100;
}

// Limbo: scegli un moltiplicatore obiettivo; esce un risultato con P(risultato ≥ x) = ritorno / x.
// Se arriva almeno al tuo obiettivo vinci puntata × obiettivo.
export const CAPO_LIMBO = { minTarget: 1.01, maxTarget: 1000000, shownMax: 1000000 };
export function capoLimboResult(random = Math.random) {
  const rtp = tableRtp(GAME_MINUTES.limbo);
  const u = Math.max(1e-9, random());
  const r = Math.floor((rtp / u) * 100) / 100;
  return Math.max(1, Math.min(CAPO_LIMBO.shownMax, r));
}
export function capoLimboWinChance(target) {
  return Math.min(1, tableRtp(GAME_MINUTES.limbo) / Math.max(CAPO_LIMBO.minTarget, target));
}

// Keno: 40 vasi, ne scegli da 1 a 10, ne escono 10. La tabella paga in base ai vasi presi, con 3
// livelli di rischio; ogni tabella è scalata in modo che il ritorno sia esattamente tableRtp(keno).
export const CAPO_KENO = {
  tiles: 40,
  draws: 10,
  maxPicks: 10,
  maxPay: 1000,
  risks: {
    low: { label: 'Basso', grow: 1.7, minFrac: 0.25 },
    medium: { label: 'Medio', grow: 2.6, minFrac: 0.45 },
    high: { label: 'Alto', grow: 4.2, minFrac: 0.65 },
  },
};
const _choose = (n, k) => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - k + i)) / i;
  return r;
};
/** Probabilità di prendere h vasi su picks scelti. */
export function capoKenoHitChance(picks, h) {
  const { tiles, draws } = CAPO_KENO;
  return (_choose(picks, h) * _choose(tiles - picks, draws - h)) / _choose(tiles, draws);
}
const _kenoCache = new Map();
/** Tabella dei pagamenti: array [0..picks] di moltiplicatori della puntata. */
export function capoKenoPays(picks, risk = 'medium') {
  const p = Math.max(1, Math.min(CAPO_KENO.maxPicks, Math.floor(picks) || 1));
  const rk = CAPO_KENO.risks[risk] ? risk : 'medium';
  const key = `${p}:${rk}`;
  if (_kenoCache.has(key)) return _kenoCache.get(key);
  const { grow, minFrac } = CAPO_KENO.risks[rk];
  const target = tableRtp(GAME_MINUTES.keno);
  // Scala al ritorno giusto; il premio più alto ha un tetto (maxPay) e il resto si riscala.
  // Se col tetto non si arriva al ritorno giusto, si comincia a pagare da un vaso in meno.
  const scale = (minHit) => {
    let pays = [];
    for (let h = 0; h <= p; h += 1) pays.push(h >= minHit ? Math.pow(grow, h - minHit) : 0);
    for (let it = 0; it < 40; it += 1) {
      let e = 0;
      let capped = 0;
      for (let h = 0; h <= p; h += 1) {
        if (pays[h] >= CAPO_KENO.maxPay) capped += capoKenoHitChance(p, h) * CAPO_KENO.maxPay;
        else e += capoKenoHitChance(p, h) * pays[h];
      }
      if (e <= 0) return null;
      const k = (target - capped) / e;
      pays = pays.map((x) => (x >= CAPO_KENO.maxPay ? CAPO_KENO.maxPay : Math.min(CAPO_KENO.maxPay, x * k)));
      if (Math.abs(k - 1) < 1e-9) return pays;
    }
    return null;
  };
  let pays = null;
  for (let minHit = Math.max(1, Math.ceil(p * minFrac)); minHit >= 1 && !pays; minHit -= 1) pays = scale(minHit);
  pays = (pays || []).map((x) => Math.round(x * 100) / 100);
  _kenoCache.set(key, pays);
  return pays;
}
/** Estrae i 10 vasi (numeri 1..40) senza ripetizioni. */
export function capoKenoDraw(random = Math.random) {
  const pool = Array.from({ length: CAPO_KENO.tiles }, (_, i) => i + 1);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, CAPO_KENO.draws);
}

// -----------------------------------------------------------------------------
// BeròStars Poker — tavoli legati alle 3 puntate unificate
// -----------------------------------------------------------------------------
// Buy-in = puntata × buyInPerStake, bui grande = buy-in / bigBlindsPerBuyIn.
// Il Poker non applica moltiplicatori alle vincite: si vincono le fiches dei bot.
// Obiettivo per il giocatore "medio": guadagno a mano = (targetRtp(minuti) − 1) ×
// puntata del tavolo. Si regola con la "larghezza" dei bot nel vedere le puntate.
// buyInPerStake 10 (v5.14.0): limiti 5 volte più alti. I bot sono tarati in big blind,
// quindi il ritorno si misura su metà buy-in (= la vecchia puntata di riferimento).
export const POKER_RULES = {
  buyInPerStake: 10,
  botDelayMs: 170, // attesa fra un'azione dei bot e la successiva (era 480)
  bigBlindsPerBuyIn: 20,
  botTightnessShift: -0.08,
  botRefillMaxBuyIns: 1.3,
  // v5.43.0: tavoli sul saldo (10% / 20% / 50%), mai sotto stake × buyInPerStake.
  tableShareOfMoney: [0.1, 0.2, 0.5],
  // Mano fortunata (v5.43.2): nascosta, garantisce al Berò la combinazione finale più forte del tavolo.
  // Arriva ogni pokerLuckyEvery(rank) mani: 50 al rank 1, più spesso a ogni rank (19 al 5, 11 al 10).
  // Vale circa 24 big blind a mano fortunata. Si scopre solo a fine mano.
  luckyEveryAtRank1: 50,
  luckyRankSpeed: 0.4,
  // Obiettivo del simulatore per il giocatore medio: sopra gli altri giochi apposta (la fortuna aiuta).
  targetRtpRank1: 1.03,
  targetRtpRank5: 1.09,
};

/** Ogni quante mani arriva la Mano fortunata al rank dato. */
export function pokerLuckyEvery(rank) {
  const r = Math.max(1, rank || 1);
  return Math.max(8, Math.round(POKER_RULES.luckyEveryAtRank1 / (1 + POKER_RULES.luckyRankSpeed * (r - 1))));
}

/** Arrotonda a 2 cifre significative (buy-in leggibili: 5.300 €, 27.000 €). */
const roundNice = (v) => {
  if (v < 100) return Math.round(v);
  const p = 10 ** (Math.floor(Math.log10(v)) - 1);
  return Math.round(v / p) * p;
};
const POKER_TABLE_NAMES = [
  { id: 'amici', name: 'Tavolo Amici' },
  { id: 'serra', name: 'Tavolo della Serra' },
  { id: 'vip', name: 'Tavolo VIP Friggitora' },
];

export function pokerTables(stakes, money = 0) {
  return POKER_TABLE_NAMES.map((t, i) => {
    const stake = Math.max(10, Math.round(stakes[i] ?? stakes[stakes.length - 1] ?? 50));
    const share = POKER_RULES.tableShareOfMoney[i] ?? 0.5;
    const buyIn = Math.max(stake * POKER_RULES.buyInPerStake, roundNice(Math.max(0, money) * share));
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

/** Ritorno obiettivo di un gioco al rank pieno: modello a tempo + bonus del gioco. */
export function gameTargetRtp(key, mode, { noSkillBonus = false } = {}) {
  return targetRtp(rankGameMinutes(key, mode)) + (noSkillBonus ? 0 : RTP_BONUS[key] || 0);
}

/** v5.94.0: crescita del ritorno oltre il rank 10. */
export const RANK_SOFT_CAP = { from: 10, slope: 0.25 };

/** Ritorno medio del gioco al rank dato, senza bonus di progressione. */
export function rankRtp(key, rank, mode, opts) {
  const target = gameTargetRtp(key, mode, opts);
  // v5.94.0: oltre il rank 10 il ritorno cresce a un quarto del passo (prima il Blackjack arrivava
  // a ~2,1 volte la puntata al rank 30 e diventava l'unico gioco sensato).
  const r = Math.max(1, rank);
  const eff = r <= RANK_SOFT_CAP.from ? r : RANK_SOFT_CAP.from + (r - RANK_SOFT_CAP.from) * RANK_SOFT_CAP.slope;
  const t = (eff - 1) / (RANK_RULES.fullModelRank - 1);
  const step = target - RANK_RULES.rank1Rtp;
  if (t <= 1) return RANK_RULES.rank1Rtp + step * t;
  return target + step * (t - 1) * (RANK_SLOPE[key] || 1);
}

/**
 * Moltiplicatore da applicare alle vincite (tabelle tarate su tableRtp).
 * progression = minigameWinMultiplier(effort): sopra 1 moltiplica solo il guadagno
 * dato dai rank, sotto 1 (malus) riduce tutto.
 */
export function rankWinMultiplier(key, rank, { mode, progression = 1, noSkillBonus = false } = {}) {
  // Freccette: il rank rende il mirino più fermo (dartsSwayScale) invece di alzare le quote.
  if (key === 'darts') return 1;
  // Balilla Facile: quota fissa, il rank non la cambia.
  if (key === 'foosball' && mode === 'easy') return 1;
  const target = tableRtp(rankGameMinutes(key, mode));
  const base = RANK_RULES.rank1Rtp;
  // noSkillBonus (v5.62.0): col Gioco automatico la Briscola non prende il bonus di abilità (RTP_BONUS).
  const edge = rankRtp(key, rank, mode, { noSkillBonus }) - base;
  const bonus = Math.max(1, progression);
  const malus = Math.min(1, progression);
  return ((base + edge * bonus) / target) * malus;
}

// Poker: dalla v5.43.2 i bot sono uguali a ogni rank; il rank fa arrivare più spesso la Mano fortunata.
export const POKER_RANK_RULES = {
  shiftAtRank1: 0.2,
  shiftPerRank: 0,
  minShift: -0.24, // oltre questo i bot non diventano più larghi (circa dal rank 7)
};

export function pokerBotShift(rank) {
  const s = POKER_RANK_RULES.shiftAtRank1 + POKER_RANK_RULES.shiftPerRank * (Math.max(1, rank) - 1);
  return Math.max(POKER_RANK_RULES.minShift, s);
}

// -----------------------------------------------------------------------------
// Cosa sblocca il rank in ogni gioco (v5.14.0)
// -----------------------------------------------------------------------------
// Liste "…At" = rank a cui si aggiunge un elemento (slot, tavolo, mano, pallina).
export const RANK_PERKS = {
  slots: { machinesAt: [1, 3, 5, 7, 9], advancedAt: 6 },
  dice: { tablesAt: [1, 3, 5, 8], threeDiceAt: 4, fourDiceAt: 7 },
  mines: { maxHints: 8 },
  race: { speedPerRank: 0.15, maxSpeed: 2.5 },
  blackjack: { handsAt: [1, 4, 7, 10] },
  roulette: { ballsAt: [1, 3, 5, 7, 9] },
};

const countUnlocked = (list, rank) => list.filter((r) => rank >= r).length;
const nextUnlock = (list, rank) => list.find((r) => r > rank) ?? null;

export const slotMachinesForRank = (rank) => countUnlocked(RANK_PERKS.slots.machinesAt, rank);
export const diceTablesForRank = (rank) => countUnlocked(RANK_PERKS.dice.tablesAt, rank);
export const blackjackHandsForRank = (rank) => countUnlocked(RANK_PERKS.blackjack.handsAt, rank);
export const rouletteBallsForRank = (rank) => countUnlocked(RANK_PERKS.roulette.ballsAt, rank);
export const maxDiceForRank = (rank) =>
  rank >= RANK_PERKS.dice.fourDiceAt ? 4 : rank >= RANK_PERKS.dice.threeDiceAt ? 3 : 2;
export const minesHintsForRank = (rank) => Math.min(RANK_PERKS.mines.maxHints, Math.max(0, rank - 1));
export const raceSpeedForRank = (rank) =>
  Math.min(RANK_PERKS.race.maxSpeed, 1 + RANK_PERKS.race.speedPerRank * (Math.max(1, rank) - 1));

/** Testo del vantaggio attuale e del prossimo sblocco del rank, per il riquadro del rank. */
export function rankPerkInfo(key, rank) {
  if (key === 'aviator') {
    const n = aviatorPlanesForRank(rank);
    const up = AVIATOR_RULES.extraPlaneAtRanks.find((x) => x > rank);
    return {
      now: `${n} aerei insieme · Volo d’Oro${rank > 1 ? ' più frequente' : ''}`,
      next: up ? `rank ${up}: ${n + 1} aerei` : `rank ${rank + 1}: Volo d’Oro più frequente`,
    };
  }
  if (key === 'darts') {
    const sc = dartsSwayScale(rank);
    const nx = dartsSwayScale(rank + 1);
    return {
      now: rank <= 1 ? 'mirino normale' : `mirino più fermo (oscilla ×${sc.toFixed(2)})`,
      next: nx < sc ? `rank ${rank + 1}: ancora più fermo` : null,
    };
  }
  const p = RANK_PERKS[key];
  if (!p) return null;
  const at = (list, word, plural) => {
    const n = countUnlocked(list, rank);
    const nx = nextUnlock(list, rank);
    return { now: n === 1 ? `1 ${word} alla volta` : `${n} ${plural} insieme`, next: nx ? `rank ${nx}: ${n + 1} ${plural}` : null };
  };
  if (key === 'slots') {
    const m = at(p.machinesAt, 'slot', 'slot');
    const adv = rank >= p.advancedAt;
    return {
      now: `${m.now}${adv ? ' · 🎰 Slot Avanzata' : ''}`,
      next: [m.next, adv ? null : `rank ${p.advancedAt}: Slot Avanzata a 3 file`].filter(Boolean).join(' · ') || null,
    };
  }
  if (key === 'dice') {
    const t = at(p.tablesAt, 'tiro', 'tiri');
    const d = maxDiceForRank(rank);
    const nd = d < 3 ? `rank ${p.threeDiceAt}: 3 dadi` : d < 4 ? `rank ${p.fourDiceAt}: 4 dadi` : null;
    const nexts = [
      [nextUnlock(p.tablesAt, rank), t.next],
      [d < 3 ? p.threeDiceAt : d < 4 ? p.fourDiceAt : null, nd],
    ]
      .filter(([r, txt]) => r && txt)
      .sort((a, b) => a[0] - b[0])
      .map(([, txt]) => txt);
    return { now: `${t.now} · fino a ${d} dadi`, next: nexts.join(' · ') || null };
  }
  if (key === 'mines') {
    const h = minesHintsForRank(rank);
    return {
      now: h ? `${h} ${h === 1 ? 'padella sicura svelata' : 'padelle sicure svelate'}` : 'nessuna padella svelata',
      next: h < p.maxHints ? `rank ${rank + 1}: ${h + 1} ${h + 1 === 1 ? 'svelata' : 'svelate'}` : null,
    };
  }
  if (key === 'race') {
    const s = raceSpeedForRank(rank);
    return {
      now: s > 1 ? `corsa ×${s.toFixed(2)} più veloce` : 'corsa a velocità normale',
      next: s < p.maxSpeed ? `rank ${rank + 1}: ancora più veloce` : null,
    };
  }
  if (key === 'blackjack') return at(p.handsAt, 'mano', 'mani');
  if (key === 'roulette') return at(p.ballsAt, 'pallina', 'palline');
  return null;
}

// -----------------------------------------------------------------------------
// Slot Avanzata (rank 6+) — 3 rulli × 3 file, 5 linee (3 orizzontali + 2 diagonali)
// -----------------------------------------------------------------------------
// Ogni casella pesca un simbolo con i pesi di SLOT_SYMBOLS. Su ogni linea paga il tris
// (payout3 × scale) o la coppia sui primi due rulli (pairMult). La puntata si divide
// sulle 5 linee. scale è calcolato in modo esatto per avere tableRtp(slots).
export const SLOT_ADVANCED = { lines: 5, pairMult: 1 };
export const SLOT_ADVANCED_LINES = [
  [[0, 0], [1, 0], [2, 0]],
  [[0, 1], [1, 1], [2, 1]],
  [[0, 2], [1, 2], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 2], [1, 1], [2, 0]],
];
{
  const totalW = SLOT_SYMBOLS.reduce((a, s) => a + s.weight, 0);
  let tris = 0;
  let pairs = 0;
  for (const s of SLOT_SYMBOLS) {
    const p = s.weight / totalW;
    tris += p ** 3 * s.payout3;
    pairs += p * p * (1 - p);
  }
  const scale = (tableRtp(GAME_MINUTES.slots) - pairs * SLOT_ADVANCED.pairMult) / tris;
  // Moltiplicatore per linea (sulla puntata di una linea), arrotondato a 0,5.
  SLOT_ADVANCED.linePays = Object.fromEntries(
    SLOT_SYMBOLS.map((s) => [s.id, Math.max(1.5, Math.round(s.payout3 * scale * 2) / 2)])
  );
}

// -----------------------------------------------------------------------------
// Dadi con 3 e 4 dadi (rank 4 e 7) — quote esatte dalle combinazioni
// -----------------------------------------------------------------------------
// Scommesse: Basso (somma sotto la fascia centrale), Alto (sopra), Centro (la fascia
// più probabile) e Tutti uguali. Quota = tableRtp(dadi) / probabilità, arrotondata
// per difetto a 0,05. Con 2 dadi restano le quote classiche di DICE_MULTS.
function diceSumCounts(n) {
  let counts = { 0: 1 };
  for (let d = 0; d < n; d += 1) {
    const next = {};
    for (const [sum, c] of Object.entries(counts)) {
      for (let f = 1; f <= 6; f += 1) next[Number(sum) + f] = (next[Number(sum) + f] || 0) + c;
    }
    counts = next;
  }
  return counts;
}

export function diceBetsFor(n) {
  if (n <= 2) {
    return [
      { id: 'under7', label: '⬇️ Sotto 7 (2–6)', mult: DICE_MULTS.under7, check: (f) => f[0] + f[1] < 7 },
      { id: 'over7', label: '⬆️ Sopra 7 (8–12)', mult: DICE_MULTS.over7, check: (f) => f[0] + f[1] > 7 },
      { id: 'exact7', label: '🎯 Esatto 7', mult: DICE_MULTS.exact7, check: (f) => f[0] + f[1] === 7 },
      { id: 'double', label: '👯 Coppia (Doppio)', mult: DICE_MULTS.double, check: (f) => f[0] === f[1] },
    ];
  }
  const counts = diceSumCounts(n);
  const total = 6 ** n;
  // Fascia centrale: 3 dadi = 10–11, 4 dadi = 14.
  const lo = n === 3 ? 10 : 14;
  const hi = n === 3 ? 11 : 14;
  const p = (fn) => Object.entries(counts).reduce((a, [s, c]) => a + (fn(Number(s)) ? c : 0), 0) / total;
  const quote = (prob) => Math.floor((tableRtp(GAME_MINUTES.dice) / prob) * 20) / 20;
  const sum = (f) => f.reduce((a, b) => a + b, 0);
  const max = 6 * n;
  return [
    { id: `low${n}`, label: `⬇️ Basso (${n}–${lo - 1})`, mult: quote(p((s) => s < lo)), check: (f) => sum(f) < lo },
    { id: `high${n}`, label: `⬆️ Alto (${hi + 1}–${max})`, mult: quote(p((s) => s > hi)), check: (f) => sum(f) > hi },
    {
      id: `mid${n}`,
      label: lo === hi ? `🎯 Esatto ${lo}` : `🎯 Centro (${lo} o ${hi})`,
      mult: quote(p((s) => s >= lo && s <= hi)),
      check: (f) => sum(f) >= lo && sum(f) <= hi,
    },
    {
      id: `same${n}`,
      label: n === 3 ? '👑 Tris (tutti uguali)' : '👑 Poker (tutti uguali)',
      mult: quote(6 / total),
      check: (f) => f.every((x) => x === f[0]),
    },
  ];
}

// -----------------------------------------------------------------------------
// Freccette con mira a mouse (v5.14.0)
// -----------------------------------------------------------------------------
// Il mirino segue il puntatore e ondeggia (sway, in raggi del bersaglio) con un otto
// lento; al lancio la freccia devia con un errore gaussiano (scatter). Chi aspetta che
// il mirino passi sul punto voluto fa di più: è la bravura che il rank premia.
export const DARTS_AIM = { sway: 0.08, swaySpeed: 0.0021, scatter: 0.06, swayPerRank: 0.06, minSwayScale: 0.45 };

/** Oscillazione del mirino delle Freccette rispetto al rank 1: cala a ogni rank. */
export const dartsSwayScale = (rank = 1) =>
  Math.max(DARTS_AIM.minSwayScale, 1 - DARTS_AIM.swayPerRank * (Math.max(1, Math.floor(rank || 1)) - 1));

// -----------------------------------------------------------------------------
// Ruota Pazza del Berò (v5.23.0): in Cucina, 1 giro al giorno.
// Estrae un moltiplicatore basso (2–10x) e uno alto (10–100x), poi il giro "Pazzo" sceglie
// quale vale e una seconda ruota sceglie il minigioco: le prime `boostedWins` vincite di
// quel gioco nella giornata valgono la vincita netta × moltiplicatore.
// -----------------------------------------------------------------------------
export const CRAZY_WHEEL = {
  low: [2, 10],
  high: [10, 100],
  highStep: 5,
  highChance: 0.25,
  boostedWins: 5,
  maxProfitPerStake: 2,
  // Niente Poker (si vince contro i bot) né giochi della Sala VIP o dell'IP.
  games: ['plinko', 'slots', 'roulette', 'blackjack', 'mines', 'briscola', 'race', 'dice', 'foosball', 'darts', 'aviator'],
};

/** Estrazione della Ruota Pazza. excludeGame = gioco uscito ieri (non può ripetersi). */
export function rollCrazyWheel(excludeGame = '', random = Math.random) {
  const [lo0, lo1] = CRAZY_WHEEL.low;
  const [hi0, hi1] = CRAZY_WHEEL.high;
  const low = lo0 + Math.floor(random() * (lo1 - lo0 + 1));
  const steps = Math.floor((hi1 - hi0) / CRAZY_WHEEL.highStep);
  const high = hi0 + CRAZY_WHEEL.highStep * Math.floor(random() * (steps + 1));
  const isHigh = random() < CRAZY_WHEEL.highChance;
  const pool = CRAZY_WHEEL.games.filter((g) => g !== excludeGame);
  const game = pool[Math.floor(random() * pool.length)];
  return { low, high, isHigh, mult: isHigh ? high : low, game };
}

// -----------------------------------------------------------------------------
// Perk Maestro (v5.24.0): un vantaggio permanente per gioco al Rank 10.
// Piccoli per costruzione: ognuno vale pochi punti di ritorno in più (vedi balance-sim).
// -----------------------------------------------------------------------------
export const MASTER_RANK = 10;

/**
 * Gran Maestro (v5.98.0, Fase 4): premi per gioco ai rank 15, 20, 25, 30. Non toccano le quote.
 * 15 = titolo, 20 = +1% bonus permanente fuori dal tetto, 25 = Gioco automatico fino a 100 partite,
 * 30 = +2 🪙 una volta e la corona d'oro nel riquadro del Rank.
 */
export const GRAND_MASTER = { ranks: [15, 20, 25, 30], passivePct: 1, autoRounds: 100, points: 2 };
export const MASTER_PERKS = {
  mines: { icon: '👃', name: 'Naso da Friggitora', desc: 'sulle prime 3 padelle scoperte rischiando vedi quante patate bollenti hai accanto' },
  slots: { icon: '🍳', name: 'Big Jackpot', desc: '💰💰💰 vince il Big Jackpot, che cresce con ogni giro perso alla slot' },
  plinko: { icon: '🥇', name: 'Patata d’Oro', desc: 'ogni tanto parte una patata dorata che vale doppio dove cade' },
  roulette: { icon: '🟡', name: 'Pallina d’Oro', desc: 'a ogni giro 3 caselle a caso diventano d’oro: se la pallina ci finisce, la vincita vale doppio' },
  blackjack: { icon: '👀', name: 'Sbirciata', desc: 'una volta per mano vedi la prossima carta del mazzo' },
  poker: { icon: '🐙', name: 'Tic del Polpo', desc: 'quando un avversario bluffa, a volte gli scappa un tic' },
  dice: { icon: '🎲', name: 'Dado fortunato', desc: 'una volta al giorno, se perdi il tiro, un dado si ritira gratis' },
  race: { icon: '🥈', name: 'Piazzato', desc: 'se il tuo mezzo arriva 2°, ti torna metà puntata' },
  darts: { icon: '✋', name: 'Mano ferma', desc: 'l’ultima freccetta del turno oscilla molto meno' },
  foosball: { icon: '🧤', name: 'Portiere di ferro', desc: 'il tuo portiere gioca da solo ed è bravo' },
  briscola: { icon: '🧠', name: 'Memoria da bar', desc: 'vedi quali carichi (Assi e Tre) sono già usciti' },
  aviator: { icon: '🪂', name: 'Paracadute', desc: 'una volta al giorno, se l’aereo vola via, ti ridà la puntata' },
  scratch: { icon: '👁️', name: 'Occhio di Marika', desc: 'il biglietto arriva con una casella già grattata' },
  vipWheel: { icon: '🔁', name: 'Seconda girata', desc: 'se esce il premio più basso, rigiri gratis' },
  vipHighRoller: { icon: '✌️', name: 'Doppio numero', desc: 'sul numero secco puoi scegliere 2 numeri' },
};

export const BIG_JACKPOT_SYMBOL = { id: 'BIGJP', label: '💰', name: 'Big Jackpot', payout3: 0, weight: 0 };

export const hasMasterRank = (rank) => (Number(rank) || 0) >= MASTER_RANK;

// Big Jackpot della Slot (Perk Maestro): personale, cresce con le puntate perse alla slot.
export const SLOT_BIG_JACKPOT = {
  base: 5000, // € a Prestigio 0, scalati con getScaledPrice
  // Dalla v5.38.0 cresce con le puntate perse alla slot (una parte di ogni giro a vuoto).
  lossShare: 0.015,
  maxExtra: 20000, // tetto della parte accumulata (€ a Prestigio 0, come il vecchio massimo)
  chance: 1 / 2500, // per giro con la puntata massima (non scritto in gioco)
  // Vecchia crescita a tempo: serve solo per convertire i salvataggi.
  legacyGrowPerStep: 250,
  legacyStepSeconds: 600,
  legacyMaxSteps: 80,
};

/** Padelle vicine (8 direzioni) nella griglia 5×5 della Padella Bomba. */
export function minesNeighbors(i) {
  const r = Math.floor(i / 5);
  const c = i % 5;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && rr < 5 && cc >= 0 && cc < 5) out.push(rr * 5 + cc);
    }
  }
  return out;
}

/**
 * Naso da Friggitora: probabilità vera che ogni padella coperta sia bruciata, dati i numeri visti.
 * Conta tutte le disposizioni delle bombe compatibili (al massimo ~20.000 su 17 padelle).
 * La crescita del moltiplicatore usa questa probabilità: i numeri aiutano a evitare le bombe
 * ma non regalano soldi (le padelle quasi sicure fanno salire poco il moltiplicatore).
 */
export function minesBombChances(bombsCount, knownSafe, numbers) {
  const unknown = [];
  for (let i = 0; i < 25; i += 1) if (!knownSafe.has(i)) unknown.push(i);
  const pos = new Map(unknown.map((c, k) => [c, k]));
  const cons = [...numbers].map(([cell, n]) => ({ cells: minesNeighbors(cell).filter((x) => pos.has(x)).map((x) => pos.get(x)), n }));
  const counts = new Array(unknown.length).fill(0);
  const pick = new Array(unknown.length).fill(false);
  let total = 0;
  const ok = (final) =>
    cons.every(({ cells, n }) => {
      let b = 0;
      let open = 0;
      for (const k of cells) {
        if (pick[k]) b += 1;
        else if (k >= depth) open += 1;
      }
      return final ? b === n : b <= n && b + open >= n;
    });
  let depth = 0;
  const rec = (k, left) => {
    depth = k;
    if (!ok(false)) return;
    if (left === 0) {
      depth = unknown.length;
      if (!ok(true)) return;
      total += 1;
      for (let j = 0; j < unknown.length; j += 1) if (pick[j]) counts[j] += 1;
      return;
    }
    if (unknown.length - k < left) return;
    pick[k] = true;
    rec(k + 1, left - 1);
    pick[k] = false;
    rec(k + 1, left);
  };
  rec(0, bombsCount);
  const out = new Map();
  unknown.forEach((c, k) => out.set(c, total ? counts[k] / total : bombsCount / unknown.length));
  return out;
}

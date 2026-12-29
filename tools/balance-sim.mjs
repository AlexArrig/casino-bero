// Simulatore di bilanciamento dei minigiochi del Casinò Berò.
// Uso: node tools/balance-sim.mjs [--n 200000] [--seed 42]
//
// Riproduce le quote e le regole attuali dei giochi (copiate dal codice di gioco: vanno
// tenute allineate finché le quote non vengono centralizzate in un unico file) e calcola
// per ciascuno il ritorno atteso (RTP = euro restituiti per ogni euro puntato) a
// Prestigio 0 senza bonus, il guadagno netto per minuto di gioco e per minuto reale,
// e l'effetto dei moltiplicatori di progressione sulle vincite.

const args = process.argv.slice(2);
const argVal = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : def;
};
const N = argVal('n', 200000);
let seed = argVal('seed', 42) >>> 0;

// RNG deterministico (mulberry32): stessi risultati a ogni esecuzione.
function rand() {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
Math.random = rand; // i motori di gioco usano Math.random: così la simulazione è riproducibile
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

import {
  GAME_MINUTES,
  PLINKO_MODES as PLINKO_CFG,
  SLOT_SYMBOLS,
  SLOT_RULES,
  ROULETTE_MULTS,
  ROULETTE_PITY,
  RACE_ODDS,
  MINES_RULES,
  BLACKJACK_RULES as BJ,
  BRISCOLA_MULTS,
  DARTS_TIERS,
  pokerTables,
  FOOSBALL_MULT,
  foosballMode,
  aviatorClimbSpeed,
  PALLET_TOWER,
  palletDrop,
  palletSpeed,
  capoDiceChance,
  capoDicePays,
  capoDiceRoll,
  capoLimboResult,
  capoKenoPays,
  capoKenoDraw,
  KING_BANK,
  royalSlotSpin,
  royalRouletteSpin,
  ROYAL_ROULETTE,
  AVIATOR_ROYAL,
  aviatorCrashPoint,
  aviatorFlight,
  aviatorGoldChance,
  AVIATOR_RULES,
  computeMinesMultiplier,
  minigameWinMultiplier,
  targetRtp,
  tableRtp,
  diceBetsFor,
  SLOT_ADVANCED,
  SLOT_ADVANCED_LINES,
  IP_SCRATCH,
  VIP_HIGH_ROLLER,
  VIP_WHEEL,
  RANKED_GAMES,
  RANK_PLAYS_FOR_RANK2,
  RANK_RULES,
  RANK_XP_BOOST,
  rankGameMinutes,
  rankPlayWeight,
  rankXpFor,
  pickPrize,
  pokerBotShift,
  pokerLuckyEvery,
  POKER_RULES,
  rankWinMultiplier,
} from '../src/game/GameBalance.js';
import { playKingBankRound, kingBankPayout, dealGuestHand, finishGuestHand, guestBasicHits, drawBankCard, handTotal } from '../src/game/KingBankEngine.js';
import { DartsBoardEngine, FoosballTableEngine, dartsScatter, dartsSway } from '../src/ui/FoosballAndDartsEngines.js';
import { PokerEngine, evaluateBestHand, estimatePreflopStrength } from '../src/game/PokerEngine.js';
import { AUTO_BOT, pokerAutoDecision } from '../src/game/AutoBots.js';

// Quote e tempi vengono da src/game/GameBalance.js (la stessa fonte del gioco).
const PLINKO_MODES = Object.fromEntries(Object.entries(PLINKO_CFG).map(([k, m]) => [k, m.slots]));
const RACERS = Object.entries(RACE_ODDS).map(([id, r]) => ({ id, ...r }));
// Dadi: 2 dadi, poi 3 (rank 4) e 4 (rank 7) con le quote di diceBetsFor.
const DICE_BETS = [2, 3, 4].flatMap((n) => diceBetsFor(n).map((b) => ({ ...b, n })));
// Roulette (v5.14.0): 12 Rosse, 12 Nere, 1 Verde.
const ROULETTE_POCKETS = [...Array(12).fill('red'), ...Array(12).fill('black'), 'green'];
const ROULETTE_BETS = ['red', 'green'].map((id) => ({
  id,
  matches: (p) => p === id,
  mult: ROULETTE_MULTS[id],
  pity: ROULETTE_PITY.bets.includes(id),
}));

// Durata reale stimata in secondi (DA MISURARE giocando).
const REAL_SECONDS = {
  plinko: 2,
  slots: 3,
  roulette: 6,
  dice: 3,
  race: 6,
  mines: 15,
  blackjack: 12,
  briscolaClassic: 150,
  briscolaFast: 70,
};

// Profili di moltiplicatore sulle vincite (GameState.getEffortMultiplier):
// (1 + 0,1 × Prestigio) × (1 + 0,5 × Ascensione) × (1 + bonus Patti / 100).
// Il Mercoldì (×1,25) e i talenti del Patron (×1,2 e critico ×2) si aggiungono sopra.
const PROFILES = [
  { id: 'P0', label: 'Prestigio 0', effort: 1 },
  { id: 'P5', label: 'Prestigio 5', effort: 1.5 },
  { id: 'TOP', label: 'Asc. 3 + P1 + 2 Patti', effort: 1.1 * 2.5 * 2.0 },
].map((p) => ({ ...p, mult: minigameWinMultiplier(p.effort) }));

// ---------------------------------------------------------------------------
// Simulazioni: ogni funzione restituisce l'RTP base (vincite / puntate)
// ---------------------------------------------------------------------------

function binom(n, k) {
  let r = 1;
  for (let i = 1; i <= k; i += 1) r = (r * (n - i + 1)) / i;
  return r;
}

// Esatto: 8 file di pioli, ogni rimbalzo 50/50 (BarGamesModal: goRight = rand < 0.5).
function plinkoRtp(slots) {
  const rows = slots.length - 1;
  let ev = 0;
  for (let k = 0; k <= rows; k += 1) ev += (binom(rows, k) / 2 ** rows) * slots[k];
  return ev;
}

function slotsRtp() {
  const totalW = SLOT_SYMBOLS.reduce((a, s) => a + s.weight, 0);
  const tris = () => {
    let r = rand() * totalW;
    for (const s of SLOT_SYMBOLS) {
      r -= s.weight;
      if (r <= 0) return s.payout3;
    }
    return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1].payout3;
  };
  let streak = 0;
  let won = 0;
  let jackpots = 0;
  for (let i = 0; i < N; i += 1) {
    // Raffreddamento forzato dopo 3-4 vincite di fila (GameState.spinSlot)
    if (streak >= SLOT_RULES.cooldownAfter || (streak === SLOT_RULES.cooldownAfter - 1 && rand() < SLOT_RULES.cooldownChanceAt3)) {
      streak = 0;
      continue;
    }
    const r = rand();
    if (r < SLOT_RULES.trisChance) {
      const p = tris();
      if (p === SLOT_SYMBOLS[0].payout3) jackpots += 1;
      won += p;
      streak += 1;
    } else if (r < SLOT_RULES.trisChance + SLOT_RULES.pairChance) {
      won += SLOT_RULES.pairMult;
      streak += 1;
    } else streak = 0;
  }
  return { rtp: won / N, note: `jackpot ${SLOT_SYMBOLS[0].payout3}x ogni ~${Math.round(N / Math.max(1, jackpots))} giri` };
}

function rouletteRtp(bet) {
  let lossStreak = 0;
  let won = 0;
  for (let i = 0; i < N; i += 1) {
    let pocket;
    if (bet.pity && lossStreak >= ROULETTE_PITY.streak) {
      pocket = pick(ROULETTE_POCKETS.filter((p) => bet.matches(p)));
      lossStreak = 0;
    } else pocket = pick(ROULETTE_POCKETS);
    if (bet.matches(pocket)) {
      won += bet.mult;
      lossStreak = 0;
    } else lossStreak += 1;
  }
  return won / N;
}

// Esatto: tutte le combinazioni di n dadi.
function diceRtp(bet) {
  let hits = 0;
  const total = 6 ** bet.n;
  for (let i = 0; i < total; i += 1) {
    const faces = [];
    let x = i;
    for (let d = 0; d < bet.n; d += 1) {
      faces.push((x % 6) + 1);
      x = Math.floor(x / 6);
    }
    if (bet.check(faces)) hits += 1;
  }
  return (hits / total) * bet.mult;
}

// Slot Avanzata: griglia 3×3 con i pesi di SLOT_SYMBOLS, 5 linee, puntata divisa sulle linee.
function slotsAdvancedRtp() {
  const totalW = SLOT_SYMBOLS.reduce((a, x) => a + x.weight, 0);
  const pickSym = () => {
    let r = rand() * totalW;
    for (const x of SLOT_SYMBOLS) {
      r -= x.weight;
      if (r <= 0) return x;
    }
    return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
  };
  let won = 0;
  for (let i = 0; i < N; i += 1) {
    const grid = [0, 1, 2].map(() => [0, 1, 2].map(() => pickSym()));
    for (const line of SLOT_ADVANCED_LINES) {
      const [a, b, c] = line.map(([reel, row]) => grid[reel][row]);
      if (a.id === b.id && b.id === c.id) won += SLOT_ADVANCED.linePays[a.id] / SLOT_ADVANCED.lines;
      else if (a.id === b.id) won += SLOT_ADVANCED.pairMult / SLOT_ADVANCED.lines;
    }
  }
  return won / N;
}

function raceRtp(racer) {
  const totalW = RACERS.reduce((a, r) => a + r.weight, 0);
  return (racer.weight / totalW) * racer.mult;
}

// Padella Bomba: 25 caselle, moltiplicatore 0,99 / P(sopravvivenza), tetto 35x.
function minesRtp(bombs, cashAt) {
  let prob = 1;
  for (let i = 0; i < cashAt; i += 1) prob *= (25 - bombs - i) / (25 - i);
  return prob * computeMinesMultiplier(bombs, cashAt);
}

// Aviator: il giocatore incassa sempre allo stesso moltiplicatore. Restituisce anche
// la durata media del volo in secondi reali (salita da GameBalance.aviatorClimbSpeed).
function aviatorFlightSeconds(target) {
  let m = 1;
  let t = 0;
  while (m < target) {
    m += aviatorClimbSpeed(m) / 60;
    t += 1 / 60;
  }
  return t;
}
function aviatorRtp(cashAt) {
  let won = 0;
  let secs = 0;
  const full = aviatorFlightSeconds(cashAt);
  for (let i = 0; i < N; i += 1) {
    // Volo d'Oro incluso (rank 1): regala un po' a chi incassa presto, voluto (v5.33.0).
    const crash = aviatorFlight(rand, 1, 1).crashes[0];
    if (crash >= cashAt) {
      won += cashAt;
      secs += full;
    } else secs += aviatorFlightSeconds(crash);
  }
  return { rtp: won / N, note: `volo medio ${(secs / N + 3).toFixed(0)} s con decollo` };
}

// Livelli di bravura dei "bot" usati per i giochi di abilità.
const SKILLS = {
  novizio: { foos: { delay: 0.32, noise: 0.09, speed: 1.6, kick: 0.15 } },
  medio: { foos: { delay: 0.2, noise: 0.05, speed: 2.6, kick: 0.5 } },
  bravo: { foos: { delay: 0.1, noise: 0.025, speed: 4.0, kick: 0.9 } },
};
function gauss() {
  const u = Math.max(1e-12, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

// Calcio Balilla: usa la fisica vera di FoosballTableEngine (senza canvas). Il bot muove
// le stecche come col mouse: segue la pallina con ritardo, errore e velocità limitata,
// e tira con una certa probabilità quando la pallina arriva su un suo omino.
const FOOS_ROWS = [
  { x: 0.11, offs: [0] },
  { x: 0.36, offs: [-0.19, 0.19] },
  { x: 0.66, offs: [-0.14, 0.14] },
];
function foosballMatch(skill, mode = 'medium') {
  const e = Object.create(FoosballTableEngine.prototype);
  let simNow = 0;
  let result = null;
  Object.assign(e, {
    _running: true,
    mode,
    _aiSeenY: 0.5,
    _playerScore: 0,
    _aiScore: 0,
    _targetGoals: 3,
    _playerY: 0.5,
    _aiY: 0.5,
    _playerKick: 0,
    _aiKick: 0,
    _ball: { x: 0.5, y: 0.5, vx: 0.42, vy: 0.22 },
    _pauseUntil: 550,
    _keys: { up: false, down: false },
    _banner: null,
    callbacks: { onMatchEnd: (won) => (result = won) },
  });
  const baseReset = FoosballTableEngine.prototype._resetBall;
  e._resetBall = function reset(toward) {
    baseReset.call(this, toward);
    this._pauseUntil = simNow + 700;
  };
  const dt = 1 / 60;
  const hist = [];
  let noise = 0;
  let nextNoise = 0;
  let kickedRow = -1;
  while (result === null && simNow < 600000) {
    simNow += dt * 1000;
    hist.push(e._ball.y);
    const lag = Math.min(hist.length - 1, Math.round(skill.delay / dt));
    const seenY = hist[hist.length - 1 - lag];
    if (simNow >= nextNoise) {
      noise = gauss() * skill.noise;
      nextNoise = simNow + 250;
    }
    const b = e._ball;
    const ahead = FOOS_ROWS.filter((r) => r.x < b.x);
    const row = b.vx < 0 && ahead.length ? ahead[ahead.length - 1] : FOOS_ROWS[0];
    let best = e._playerY;
    let bestD = Infinity;
    for (const off of row.offs) {
      const py = Math.max(0.14, Math.min(0.86, seenY - off + noise));
      const d = Math.abs(py - e._playerY);
      if (d < bestD) {
        bestD = d;
        best = py;
      }
    }
    const step = skill.speed * dt;
    e._playerY += Math.sign(best - e._playerY) * Math.min(Math.abs(best - e._playerY), step);
    const rowIdx = FOOS_ROWS.indexOf(row);
    if (b.vx < 0 && b.x - row.x < 0.07 && b.x > row.x && kickedRow !== rowIdx) {
      kickedRow = rowIdx;
      if (rand() < skill.kick) e.kick();
    }
    if (b.vx > 0) kickedRow = -1;
    e._step(dt, simNow);
  }
  return { won: result === true, seconds: simNow / 1000 };
}
function foosballRtp(skillId, mode = 'medium') {
  const games = Math.max(3000, Math.floor(N / 50));
  let wins = 0;
  let secs = 0;
  for (let g = 0; g < games; g += 1) {
    const r = foosballMatch(SKILLS[skillId].foos, mode);
    if (r.won) wins += 1;
    secs += r.seconds;
  }
  return {
    rtp: (wins / games) * foosballMode(mode).mult,
    note: `vittorie ${Math.round((wins / games) * 100)}%, partita ~${Math.round(secs / games)} s`,
  };
}

// Freccette (v5.14.0): il mirino segue il mouse e ondeggia (dartsSway), il lancio devia
// con dartsScatter. Novizio: mira al centro con mano incerta e tira subito. Medio: mira al
// Triplo 20 e tira subito. Bravo: mira al Triplo 20 e aspetta che il mirino si fermi.
const dartsScorer = Object.create(DartsBoardEngine.prototype);
const DARTS_PROFILES = {
  novizio: { tx: 0, ty: 0, mouse: 0.12, waitSigma: null },
  medio: { tx: 0, ty: -0.575, mouse: 0.04, waitSigma: null },
  bravo: { tx: 0, ty: -0.575, mouse: 0.02, waitSigma: 40 },
  auto: { ...AUTO_BOT.darts, waitSigma: null }, // 🤖 Gioco automatico (v5.62.0)
};
function dartsThrow(skillId) {
  const p = DARTS_PROFILES[skillId];
  const tx = p.tx + gauss() * p.mouse;
  const ty = p.ty + gauss() * p.mouse;
  const start = rand() * 60000;
  let ms = start;
  if (p.waitSigma != null) {
    let best = Infinity;
    for (let m = start; m < start + 3000; m += 5) {
      const w = dartsSway(m);
      const dd = Math.hypot(w.nx, w.ny);
      if (dd < best) {
        best = dd;
        ms = m;
      }
    }
    ms += gauss() * p.waitSigma;
  }
  const w = dartsSway(ms);
  const e = dartsScatter(rand);
  return { score: dartsScorer._scoreDart(tx + w.nx + e.nx, ty + w.ny + e.ny).score, waitMs: Math.max(0, ms - start) };
}
function dartsRtp(skillId) {
  const games = Math.max(5000, Math.floor(N / 10));
  let won = 0;
  let secs = 0;
  for (let g = 0; g < games; g += 1) {
    let total = 0;
    for (let k = 0; k < 3; k += 1) {
      const t = dartsThrow(skillId);
      total += t.score;
      secs += t.waitMs / 1000 + 1.2;
    }
    const tier = DARTS_TIERS.find((x) => total >= x.minScore);
    if (tier) won += tier.mult;
  }
  return { rtp: won / games, note: `partita ~${Math.round(secs / games)} s` };
}

// Blackjack con i favori al giocatore del codice attuale, giocato con strategia base
// semplificata (niente raddoppi): sta da 17 in su, sta da 12 in su se il banco mostra 2-6.
const BJ_VALS = [11, 2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10];
function bjDraw(filter) {
  const pool = filter ? BJ_VALS.filter(filter) : BJ_VALS;
  return pick(pool.length ? pool : BJ_VALS);
}
function bjScore(h) {
  let t = 0;
  let aces = 0;
  for (const v of h) {
    t += v;
    if (v === 11) aces += 1;
  }
  while (t > 21 && aces > 0) {
    t -= 10;
    aces -= 1;
  }
  return t;
}
function blackjackRtp(debuff = false) {
  let won = 0;
  for (let i = 0; i < N; i += 1) {
    const p = [bjDraw(), bjDraw()];
    const s0 = bjScore(p);
    if (s0 >= 12 && s0 <= 15 && rand() < BJ.playerInitBoost) p[1] = bjDraw((v) => v >= 9);
    const d = debuff ? [bjDraw((v) => v >= 4 && v <= 6), bjDraw((v) => v >= 7 && v <= 10)] : [bjDraw(), bjDraw()];
    if (bjScore(d) === 21 && rand() < BJ.dealerNaturalDodge) d[1] = bjDraw((v) => v <= 8);
    const natural = bjScore(p) === 21;
    if (!natural) {
      const up = d[0];
      for (;;) {
        const s = bjScore(p);
        if (s >= 17 || (s >= 12 && up >= 2 && up <= 6 && up !== 11)) break;
        if (s >= 12 && s <= 16 && rand() < BJ.playerHitHelp) p.push(bjDraw((v) => v <= 21 - s));
        else p.push(bjDraw());
      }
    }
    const ps = bjScore(p);
    if (ps > 21) continue;
    const standAt = debuff ? BJ.debuff.dealerStandAt : BJ.dealerStandAt;
    const boost = debuff ? BJ.debuff.dealerBustBoost : BJ.dealerBustBoost;
    while (bjScore(d) < standAt) {
      const s = bjScore(d);
      if (s >= 12 && s <= 17 && rand() < boost) d.push(bjDraw((v) => v >= 22 - s && v <= 10));
      else d.push(bjDraw());
    }
    const ds = bjScore(d);
    if (natural && ds !== 21) won += BJ.naturalMult;
    else if (ds > 21 || ps > ds) won += 2;
    else if (ps === ds) won += 1;
  }
  return won / N;
}

// Briscola: il giocatore gioca con la stessa logica dell'IA (giocatore "medio").
const BR_RANKS_40 = [
  ['A', 11, 10], ['3', 10, 9], ['R', 4, 8], ['C', 3, 7], ['F', 2, 6],
  ['7', 0, 5], ['6', 0, 4], ['5', 0, 3], ['4', 0, 2], ['2', 0, 1],
];
const BR_RANKS_16 = BR_RANKS_40.filter((r) => ['A', '3', 'R', 'F'].includes(r[0]));
function brDeck(fast) {
  const deck = [];
  for (const suit of ['d', 'c', 's', 'b'])
    for (const [, pts, power] of fast ? BR_RANKS_16 : BR_RANKS_40) deck.push({ suit, pts, power });
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
const brBeats = (first, second, br) =>
  second.suit === first.suit ? second.power > first.power : second.suit === br;
function brAiPick(hand, lead, br) {
  if (!lead) {
    let best = 0;
    const score = (c) => c.pts * 2 + (c.suit === br ? 18 + c.power : c.power * 0.25);
    for (let i = 1; i < hand.length; i += 1) if (score(hand[i]) < score(hand[best])) best = i;
    return hand.splice(best, 1)[0];
  }
  const winning = hand.map((c, i) => ({ c, i })).filter(({ c }) => brBeats(lead, c, br));
  if (winning.length) {
    const same = winning.filter(({ c }) => c.suit === lead.suit);
    if (same.length && (lead.pts >= 2 || same.some(({ c }) => c.pts >= 10))) {
      same.sort((a, x) => x.c.pts - a.c.pts);
      return hand.splice(same[0].i, 1)[0];
    }
    if (lead.pts >= 4 || (lead.pts >= 2 && rand() < 0.55)) {
      winning.sort((a, x) => (a.c.suit === br ? 20 : 0) + a.c.pts - ((x.c.suit === br ? 20 : 0) + x.c.pts));
      return hand.splice(winning[0].i, 1)[0];
    }
  }
  let low = 0;
  const val = (c) => c.pts * 3 + (c.suit === br ? 35 : 0) + c.power * 0.2;
  for (let i = 1; i < hand.length; i += 1) if (val(hand[i]) < val(hand[low])) low = i;
  return hand.splice(low, 1)[0];
}
function briscolaRtp(fast) {
  const winMult = fast ? BRISCOLA_MULTS.fast : BRISCOLA_MULTS.classic;
  const games = Math.max(2000, Math.floor(N / 10));
  let won = 0;
  let wins = 0;
  for (let g = 0; g < games; g += 1) {
    const deck = brDeck(fast);
    const br = deck[0].suit; // l'ultima carta pescata (in fondo al mazzo) è la Briscola
    const hands = [[], []];
    for (let k = 0; k < 3; k += 1) {
      hands[0].push(deck.pop());
      hands[1].push(deck.pop());
    }
    const pts = [0, 0];
    let leader = g % 2;
    while (hands[0].length) {
      const lead = brAiPick(hands[leader], null, br);
      const resp = brAiPick(hands[1 - leader], lead, br);
      const winner = brBeats(lead, resp, br) ? 1 - leader : leader;
      pts[winner] += lead.pts + resp.pts;
      if (deck.length >= 2) {
        hands[winner].push(deck.pop());
        hands[1 - winner].push(deck.pop());
      }
      leader = winner;
    }
    if (pts[0] > pts[1]) {
      won += winMult;
      wins += 1;
    } else if (pts[0] === pts[1]) won += 1;
  }
  return { rtp: won / games, note: `vittorie ${Math.round((wins / games) * 100)}% vs IA a pari abilità` };
}

// Poker: il motore vero contro i 5 bot. Il giocatore usa la stessa stima di forza dei bot
// con tre stili. Ogni mano riparte con il buy-in del tavolo Amici (puntata 50 € × 2).
// "RTP" = 1 + guadagno medio a mano / puntata del tavolo, così è confrontabile col modello.
const pokerStrength = (e, p) => {
  if (e.street === 'PREFLOP') return estimatePreflopStrength(p.cards);
  const r = evaluateBestHand([...p.cards, ...e.community]);
  return Math.min(0.99, 0.22 + r.score[0] * 0.14 + (r.score[1] || 7) / 140);
};
const POKER_STYLES = {
  novizio: () => (e, p, toCall) => (toCall === 0 ? ['check'] : ['call']), // vede sempre
  // Il medio è lo stesso bot del Gioco automatico (AutoBots.pokerAutoDecision, v5.62.0).
  medio: () => pokerAutoDecision,
  bravo: () => (e, p, toCall) => {
    const st = pokerStrength(e, p);
    const potOdds = toCall / Math.max(1, e.pot + toCall);
    if (toCall === 0) return st > 0.62 ? ['raise', p.betThisStreet + Math.max(e.bigBlind * 2, Math.round(e.pot * 0.75))] : ['check'];
    if (st > 0.78) return ['raise', e.currentBet + Math.max(e.minRaise, Math.round(e.pot * 0.8))];
    if (st >= Math.max(e.street === 'PREFLOP' ? 0.5 : 0.42, potOdds + 0.06)) return ['call'];
    return ['fold'];
  },
};
function pokerRtp(style, rank = RANK_RULES.fullModelRank) {
  const botShift = pokerBotShift(rank);
  const [table] = pokerTables([50, 100, 300]);
  const strat = POKER_STYLES[style]();
  // v5.43.2: Mano fortunata nascosta del rank, come nel gioco (il giocatore non sa di averla).
  const e = new PokerEngine({
    buyIn: table.buyIn, smallBlind: table.sb, bigBlind: table.bb, botShift,
    luckyEvery: pokerLuckyEvery(rank),
  });
  const hands = Math.max(20000, Math.floor(N / 5));
  let net = 0;
  let played = 0;
  let leaks = 0;
  for (let h = 0; h < hands; h += 1) {
    e.getHuman().stack = table.buyIn;
    if (!e.startNewHand()) continue;
    const before = e.players.reduce((a, p) => a + p.stack, 0) + e.pot;
    let guard = 0;
    while (!e.handOver && guard < 500) {
      guard += 1;
      if (e.isHumanTurn()) {
        const p = e.getHuman();
        const [type, amount] = strat(e, p, e.getCallAmount(p));
        if (!e.applyAction(0, type, amount)) e.applyAction(0, 'fold');
      } else if (!e.stepBotAction()) break;
    }
    if (e.players.reduce((a, p) => a + p.stack, 0) !== before) leaks += 1;
    net += e.getHuman().stack - table.buyIn;
    played += 1;
  }
  const bbPerHand = net / played / table.bb;
  return {
    // Riferimento: metà buy-in (con buyInPerStake 2 era la puntata del tavolo).
    rtp: 1 + net / played / (table.buyIn / 2),
    note: `${bbPerHand >= 0 ? '+' : ''}${bbPerHand.toFixed(2)} BB/mano${leaks ? ` ⚠️ ${leaks} mani con fiches perse` : ''}`,
  };
}

// Versilia (GameState): premi = multipli del costo pieno, estratti con pickPrize.
// luck = fortuna di Marika Lv.5 (abbassa il tiro), costRatio = sconto di Marika Lv.3.
function prizeTableRtp(prizes, { luck = 0, costRatio = 1 } = {}) {
  let won = 0;
  for (let i = 0; i < N; i += 1) won += pickPrize(prizes, rand() - luck)?.mult || 0;
  return won / N / costRatio;
}
function highRollerRtp(spec) {
  let won = 0;
  for (let i = 0; i < N; i += 1) if (rand() < spec.chance) won += spec.mult;
  return won / N;
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

const rows = [];
let outOfRange = 0;
const TOLERANCE = 0.03; // scarto ammesso dal ritorno obiettivo
// Gioco del rank per ogni riga del report (le tabelle sono tarate al rank fullModelRank).
const RANK_OF = {
  briscolaClassic: ['briscola', 'classic'],
  briscolaFast: ['briscola', 'fast'],
  ipScratch: ['scratch'],
};
const add = (key, variant, res, { minutes, seconds, inModel = true, bonus = true, target: targetOverride, noSkillBonus = false } = {}) => {
  const { rtp, note = '' } = typeof res === 'number' ? { rtp: res } : res;
  const min = minutes ?? GAME_MINUTES[key];
  const sec = seconds ?? REAL_SECONDS[key];
  const [rankKey, rankMode] = RANK_OF[key] || [key];
  // Le tabelle sono tarate su tableRtp (i minuti della partita); il rank porta le vincite
  // fino a gameTargetRtp al rank fullModelRank. Il Poker non ha moltiplicatore: i bot al
  // rank fullModelRank restano su tableRtp (più larghi di così non rendono di più).
  const target = targetOverride ?? (inModel ? tableRtp(min) : null);
  const atRank = (rank, progression = 1) =>
    bonus ? `${(rtp * rankWinMultiplier(rankKey, rank, { mode: rankMode, progression, noSkillBonus }) * 100).toFixed(0)}%` : '—';
  const off = target != null && Math.abs(rtp - target) > TOLERANCE;
  if (off) outOfRange += 1;
  rows.push({
    gioco: key,
    variante: variant,
    'min gioco': min,
    'sec reali*': sec,
    obiettivo: target != null ? `${(target * 100).toFixed(0)}%` : 'fuori modello',
    tavolo: `${(rtp * 100).toFixed(1)}%${off ? ' ⚠️' : ''}`,
    'rank 1': atRank(1),
    [`rank ${RANK_RULES.fullModelRank}`]: bonus ? atRank(RANK_RULES.fullModelRank) : `${(rtp * 100).toFixed(0)}%`,
    'netto/min rank 5': min
      ? `${((((bonus ? rtp * rankWinMultiplier(rankKey, RANK_RULES.fullModelRank, { mode: rankMode, noSkillBonus }) : rtp) - 1) / min) * 100).toFixed(2)}%`
      : '—',
    'rank 10': atRank(10),
    'rank 10 TOP': atRank(10, PROFILES[2].mult),
    note,
  });
};

for (const [mode, slots] of Object.entries(PLINKO_MODES)) add('plinko', mode, plinkoRtp(slots));
add('slots', 'normale', slotsRtp());
add('slots', 'avanzata 3×3 · 5 linee', slotsAdvancedRtp());
for (const b of ROULETTE_BETS) add('roulette', b.id, rouletteRtp(b));
for (const b of DICE_BETS) add('dice', `${b.n} dadi · ${b.id}`, diceRtp(b));
for (const r of RACERS) add('race', r.id, raceRtp(r));
for (const [bombs, cash] of [[3, 3], [3, 8], [5, 5]]) add('mines', `${bombs} bombe, incassa a ${cash}`, minesRtp(bombs, cash));
add('blackjack', 'normale', blackjackRtp(false));
add('blackjack', 'Friggitora distratta', blackjackRtp(true), { inModel: false });
add('briscolaClassic', 'classica 40', briscolaRtp(false));
add('briscolaFast', 'lampo 16', briscolaRtp(true));
// Giochi di abilità: l'obiettivo vale per il giocatore "medio"; novizio e bravo sono di riferimento.
for (const sk of Object.keys(SKILLS)) add('foosball', sk, foosballRtp(sk), { seconds: '—', inModel: sk === 'medio' });
for (const sk of Object.keys(SKILLS)) add('foosball', `${sk} · facile`, foosballRtp(sk, 'easy'), { seconds: '—', inModel: false });
for (const sk of Object.keys(SKILLS)) add('foosball', `${sk} · golden gol`, foosballRtp(sk, 'golden'), { seconds: '—', inModel: false });
for (const sk of Object.keys(SKILLS)) add('darts', sk, dartsRtp(sk), { seconds: '—', inModel: sk === 'medio' });
// Poker (v5.43.0): mano fortunata + Bonus Piatto, obiettivi in POKER_RULES (sopra gli altri giochi, voluto).
for (const st of Object.keys(POKER_STYLES)) add('poker', st, pokerRtp(st), { seconds: '—', inModel: st === 'medio', bonus: false, target: st === 'medio' ? POKER_RULES.targetRtpRank5 : undefined });
add('poker', 'medio · rank 1', pokerRtp('medio', 1), { seconds: '—', bonus: false, target: POKER_RULES.targetRtpRank1 });
add('poker', 'medio · rank 10', pokerRtp('medio', 10), { seconds: '—', inModel: false, bonus: false });
// 🤖 Gioco automatico (v5.62.0): i bot di AutoBots.js, di riferimento (fuori modello).
// Devono rendere un pelo meno del medio; la Briscola automatica non prende il bonus di abilità.
{
  const autoFoos = () => {
    const games = Math.max(3000, Math.floor(N / 50));
    let wins = 0;
    for (let g = 0; g < games; g += 1) if (foosballMatch(AUTO_BOT.foos).won) wins += 1;
    return { rtp: (wins / games) * foosballMode('medium').mult, note: `vittorie ${Math.round((wins / games) * 100)}%` };
  };
  add('foosball', '🤖 auto', autoFoos(), { seconds: '—', inModel: false });
  add('darts', '🤖 auto', dartsRtp('auto'), { seconds: '—', inModel: false });
  add('briscolaClassic', '🤖 auto (senza bonus abilità)', briscolaRtp(false), { inModel: false, noSkillBonus: true });
  add('briscolaFast', '🤖 auto (senza bonus abilità)', briscolaRtp(true), { inModel: false, noSkillBonus: true });
  add('mines', `🤖 auto, 3 bombe, incassa a ${AUTO_BOT.minesCashAt}`, minesRtp(3, AUTO_BOT.minesCashAt), { inModel: false });
}
// Volo d'Oro (v5.33.0, rifatto in v5.45.3): ogni aereo supera goldMin e poi vola come un volo
// normale, quindi nei Voli d'Oro rende min(c, goldMin) qualunque sia il punto d'incasso c.
// Obiettivo = tavolo nei voli normali + min(c, goldMin) nei Voli d'Oro.
for (const c of [1.5, 2, 5, 20]) {
  const g = aviatorGoldChance(1);
  const base = tableRtp(GAME_MINUTES.aviator);
  const target = (1 - g) * base + g * Math.min(c, AVIATOR_RULES.goldMin);
  add('aviator', `incassa a ${c}x`, aviatorRtp(c), { seconds: '—', target });
}
// Capo della Serra · Autunno (v5.48.0)
const gaussFw = () => {
  let u = 0;
  while (!u) u = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
};
{
  let won = 0;
  for (let i = 0; i < N; i += 1) won += kingBankPayout(100, playKingBankRound(rand, 100).bankNet) / 100;
  add('kingBank', 'il Berò fa il banco (3 bot)', { rtp: won / N }, { seconds: '—', bonus: false });
}
// Capo della Serra · Inverno (v5.49.0)
{
  // Ospite della Corte al Banco del Re, strategia semplice.
  let won = 0;
  for (let i = 0; i < N; i += 1) {
    const h = dealGuestHand(rand);
    while (!h.done && handTotal(h.cards).total < 21 && guestBasicHits(h.cards, h.dealer[0].value)) h.cards.push(drawBankCard(rand));
    won += finishGuestHand(rand, h).mult;
  }
  add('kingBank', 'ospite della Corte (strategia semplice)', { rtp: won / N }, { seconds: '—', bonus: false });
}
// Torre di Bancali: errore di mira (secondi) del novizio / medio / bravo; incassa al piano k.
const TOWER_SKILLS = { novizio: 0.08, medio: 0.055, bravo: 0.035, '🤖 auto': AUTO_BOT.towerAimSec };
for (const [sk, sd] of Object.entries(TOWER_SKILLS)) {
  for (const stop of [1, 6, 9]) {
    let won = 0;
    for (let i = 0; i < N; i += 1) {
      let top = { center: 0, width: 1 };
      let f = 0;
      for (; f < stop; f += 1) {
        const d = palletDrop(top, top.center + gaussFw() * sd * palletSpeed(f), f, rand);
        if (d.collapsed) break;
        top = d;
      }
      if (f === stop) won += PALLET_TOWER.pays[f];
    }
    // La tabella segue solo i crolli a fortuna: nessuno può superare l'obiettivo, chi sbaglia rende meno.
    const inModel = sk === 'medio' && stop === 6;
    add('palletTower', `${sk} · incassa al ${stop}° piano`, { rtp: won / N }, { seconds: '—', inModel, bonus: false });
  }
}
// Giochi del Capo stile casinò online (v5.51.0): il ritorno è esatto per costruzione.
for (const [t, over] of [[50, true], [90, true], [10, false], [2, true]]) {
  let won = 0;
  const mult = capoDicePays(capoDiceChance(t, over));
  for (let i = 0; i < N; i += 1) {
    const r = capoDiceRoll(rand);
    if (over ? r > t : r < t) won += mult;
  }
  add('capoDice', `soglia ${t} ${over ? 'sopra' : 'sotto'} (×${mult})`, { rtp: won / N }, { seconds: '—', bonus: false });
}
for (const x of [1.5, 2, 10, 100]) {
  // Obiettivi alti escono di rado: più lanci, sennò lo scarto è solo campionamento.
  const runs = N * Math.max(1, Math.round(x / 10));
  let won = 0;
  for (let i = 0; i < runs; i += 1) if (capoLimboResult(rand) >= x) won += x;
  add('limbo', `obiettivo ×${x}`, { rtp: won / runs }, { seconds: '—', bonus: false });
}
for (const [picks, risk] of [[1, 'low'], [5, 'medium'], [8, 'low'], [10, 'high']]) {
  const pays = capoKenoPays(picks, risk);
  const mine = Array.from({ length: picks }, (_, i) => i + 1);
  let won = 0;
  for (let i = 0; i < N; i += 1) {
    const d = capoKenoDraw(rand);
    won += pays[mine.filter((n) => d.includes(n)).length];
  }
  add('keno', `${picks} vasi · rischio ${risk}`, { rtp: won / N }, { seconds: '—', bonus: false });
}
{
  let won = 0;
  for (let i = 0; i < N; i += 1) won += royalSlotSpin(rand).mult;
  add('royalSlot', 'Slot del Re 5×5 · 9 linee', { rtp: won / N }, { seconds: '—', bonus: false });
}
for (const bet of Object.keys(ROYAL_ROULETTE.bets)) {
  let won = 0;
  for (let i = 0; i < N; i += 1) won += royalRouletteSpin(rand, bet).mult;
  add('roulette', `Imperiale · ${bet}`, { rtp: won / N }, { seconds: '—', bonus: false });
}
// Aviator Reale: Volo della Corona (crownMin) prima del Volo d'Oro.
for (const c of [1.5, 3, 10]) {
  const g = aviatorGoldChance(1);
  const cr = AVIATOR_ROYAL.crownChance;
  const base = tableRtp(GAME_MINUTES.aviator);
  const target = (1 - cr) * ((1 - g) * base + g * Math.min(c, AVIATOR_RULES.goldMin)) + cr * Math.min(c, AVIATOR_ROYAL.crownMin);
  let won = 0;
  for (let i = 0; i < N; i += 1) if (aviatorFlight(rand, 1, 1, { royal: true }).crashes[0] >= c) won += c;
  add('aviator', `Reale · incassa a ${c}x`, { rtp: won / N }, { seconds: '—', target });
}
// Versilia: Gratta e Vinci d’Oro IP (1/giorno), Ruota VIP (1/sett.), High-Roller (1/giorno).
const lv3Ratio = IP_SCRATCH.marikaLv3Cost / IP_SCRATCH.baseCost;
add('ipScratch', 'normale', prizeTableRtp(IP_SCRATCH.prizes), { seconds: 8 });
add('ipScratch', 'Marika Lv.3 (sconto)', prizeTableRtp(IP_SCRATCH.prizes, { costRatio: lv3Ratio }), { seconds: 8, inModel: false });
add('ipScratch', 'Marika Lv.5 (sconto + fortuna)', prizeTableRtp(IP_SCRATCH.prizes, { costRatio: lv3Ratio, luck: IP_SCRATCH.marikaLv5LuckBoost }), { seconds: 8, inModel: false });
add('vipWheel', 'normale', prizeTableRtp(VIP_WHEEL.prizes), { seconds: 6, note: '+ 2 Olio 2x + 2 WhatsApp col kit' });
for (const [mode, spec] of Object.entries(VIP_HIGH_ROLLER.modes)) add('vipHighRoller', mode, highRollerRtp(spec), { seconds: 3 });

console.log(`\nSimulazione bilanciamento — ${N.toLocaleString('it-IT')} giocate per variante\n`);
console.table(rows);
console.log(
  [
    '* durata reale stimata: va misurata giocando.',
    'obiettivo = tableRtp(minuti) = RTP_MODEL.base + RTP_MODEL.perMinute × minuti: il ritorno del tavolo (src/game/GameBalance.js). ⚠️ = scarto oltre ±3 punti.',
    `rank ${RANK_RULES.fullModelRank} = gameTargetRtp: tableRtp + RTP_MODEL.perMinuteSq × minuti² (+ bonus Briscola/Balilla): più dura la partita, più rende ogni minuto.`,
    'netto/min rank 5 = (ritorno al rank 5 − 100%) diviso i minuti: quanto della puntata guadagni in media per minuto.',
    `Rank: a rank 1 il ritorno è ${(RANK_RULES.rank1Rtp * 100).toFixed(0)}%, al rank ${RANK_RULES.fullModelRank} è l'obiettivo, poi continua a salire (rank massimo ${RANK_RULES.baseMaxRank} + ${RANK_RULES.maxRankPerAscension} per Ascensione).`,
    `rank 10 TOP = bonus di ${PROFILES[2].label} (×${PROFILES[2].mult.toFixed(2)} sulla parte del rank).`,
    'Balilla, Freccette e Poker: bot novizio / medio / bravo, obiettivo sul medio. Aviator: incasso sempre allo stesso moltiplicatore.',
    'Esclusi: Mercoldì ×1,25, talenti del Patron (×1,2 e critico ×2), pity del giocatore, giochi Switch/PS5.',
  ].join('\n')
);
// Partite per rank: quante ne servono e quante ore di gioco (nel gioco) valgono.
const rankRows = RANKED_GAMES.map(({ key, name }) => {
  const mode = key === 'briscola' ? 'classic' : undefined;
  const perPlay = rankPlayWeight(key, mode) * (RANK_XP_BOOST[key] || 1);
  const plays = (r) => Math.ceil(rankXpFor(key, r) / perPlay);
  const hours = (r) => ((plays(r) * rankGameMinutes(key, mode)) / 60).toFixed(1);
  return {
    gioco: name,
    'partite rank 2': plays(2),
    'rank 5': plays(5),
    'rank 10': plays(10),
    'ore di gioco al rank 10': hours(10),
    note: [RANK_XP_BOOST[key] ? '⚡ ×1,5' : '', key === 'briscola' ? 'classica (vale 2)' : '', key === 'poker' ? 'mani' : '', key === 'plinko' ? 'lanci (raffica = 1)' : '']
      .filter(Boolean)
      .join(' · '),
  };
});
console.log('\nPartite per rank (già con ⚡ e pesi):');
console.table(rankRows);
void RANK_PLAYS_FOR_RANK2;

if (outOfRange > 0) {
  console.log(`\n⚠️  ${outOfRange} varianti fuori obiettivo.`);
  process.exitCode = 1;
}

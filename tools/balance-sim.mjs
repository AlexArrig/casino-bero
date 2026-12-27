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
  DICE_MULTS,
  RACE_ODDS,
  MINES_RULES,
  BLACKJACK_RULES as BJ,
  BRISCOLA_MULTS,
  DARTS_TIERS,
  pokerTables,
  FOOSBALL_MULT,
  aviatorClimbSpeed,
  aviatorCrashPoint,
  computeMinesMultiplier,
  minigameWinMultiplier,
  targetRtp,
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
  rankWinMultiplier,
} from '../src/game/GameBalance.js';
import { DartsBoardEngine, FoosballTableEngine } from '../src/ui/FoosballAndDartsEngines.js';
import { PokerEngine, evaluateBestHand, estimatePreflopStrength } from '../src/game/PokerEngine.js';

// Quote e tempi vengono da src/game/GameBalance.js (la stessa fonte del gioco).
const PLINKO_MODES = Object.fromEntries(Object.entries(PLINKO_CFG).map(([k, m]) => [k, m.slots]));
const RACERS = Object.entries(RACE_ODDS).map(([id, r]) => ({ id, ...r }));
const DICE_CHECKS = {
  under7: (a, b) => a + b < 7,
  over7: (a, b) => a + b > 7,
  exact7: (a, b) => a + b === 7,
  double: (a, b) => a === b,
};
const DICE_BETS = Object.entries(DICE_MULTS).map(([id, mult]) => ({ id, mult, check: DICE_CHECKS[id] }));
const ROULETTE_POCKETS = [
  ...Array(6).fill('primo'),
  ...Array(6).fill('secondo'),
  ...Array(6).fill('fritto'),
  ...Array(6).fill('forno'),
  'bero',
];
const ROULETTE_MATCH = {
  caldi: (p) => p === 'primo' || p === 'fritto',
  primo: (p) => p === 'primo',
  bero: (p) => p === 'bero',
};
const ROULETTE_BETS = Object.entries(ROULETTE_MATCH).map(([id, matches]) => ({
  id,
  matches,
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

function diceRtp(bet) {
  let hits = 0;
  for (let a = 1; a <= 6; a += 1) for (let b = 1; b <= 6; b += 1) if (bet.check(a, b)) hits += 1;
  return (hits / 36) * bet.mult;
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
    const crash = aviatorCrashPoint(rand);
    if (crash >= cashAt) {
      won += cashAt;
      secs += full;
    } else secs += aviatorFlightSeconds(crash);
  }
  return { rtp: won / N, note: `volo medio ${(secs / N + 3).toFixed(0)} s con decollo` };
}

// Livelli di bravura dei "bot" usati per i giochi di abilità.
const SKILLS = {
  novizio: { foos: { delay: 0.32, noise: 0.09, speed: 1.6, kick: 0.15 }, dartsSigmaMs: null },
  medio: { foos: { delay: 0.2, noise: 0.05, speed: 2.6, kick: 0.5 }, dartsSigmaMs: 60 },
  bravo: { foos: { delay: 0.1, noise: 0.025, speed: 4.0, kick: 0.9 }, dartsSigmaMs: 30 },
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
function foosballMatch(skill) {
  const e = Object.create(FoosballTableEngine.prototype);
  let simNow = 0;
  let result = null;
  Object.assign(e, {
    _running: true,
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
function foosballRtp(skillId) {
  const games = Math.max(3000, Math.floor(N / 50));
  let wins = 0;
  let secs = 0;
  for (let g = 0; g < games; g += 1) {
    const r = foosballMatch(SKILLS[skillId].foos);
    if (r.won) wins += 1;
    secs += r.seconds;
  }
  return {
    rtp: (wins / games) * FOOSBALL_MULT,
    note: `vittorie ${Math.round((wins / games) * 100)}%, partita ~${Math.round(secs / games)} s`,
  };
}

// Freccette: mirino a otto di DartsBoardEngine (t = ms × 0,0022) e punteggio vero.
// Il bot aspetta il passaggio del mirino più vicino al centro nei prossimi 3 s e clicca
// con un errore di tempo gaussiano; il novizio clicca a caso.
const dartsScorer = Object.create(DartsBoardEngine.prototype);
const aimAt = (ms) => {
  const t = ms * 0.0022;
  return { nx: Math.sin(t * 1.35) * 0.72, ny: Math.sin(t * 1.95 + 0.6) * 0.62 };
};
function dartsThrow(sigmaMs) {
  const start = rand() * 60000;
  let clickAt = start;
  if (sigmaMs != null) {
    let bestD = Infinity;
    for (let ms = start; ms < start + 3000; ms += 4) {
      const a = aimAt(ms);
      const d = Math.hypot(a.nx, a.ny);
      if (d < bestD) {
        bestD = d;
        clickAt = ms;
      }
    }
    clickAt += gauss() * sigmaMs;
  }
  const a = aimAt(clickAt);
  const nx = a.nx + (rand() - 0.5) * 0.045;
  const ny = a.ny + (rand() - 0.5) * 0.045;
  return { score: dartsScorer._scoreDart(nx, ny).score, waitMs: Math.max(0, clickAt - start) };
}
function dartsRtp(skillId) {
  const games = Math.max(5000, Math.floor(N / 10));
  let won = 0;
  let secs = 0;
  for (let g = 0; g < games; g += 1) {
    let total = 0;
    for (let k = 0; k < 3; k += 1) {
      const t = dartsThrow(SKILLS[skillId].dartsSigmaMs);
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
  medio: () => (e, p, toCall) => {
    const st = pokerStrength(e, p);
    const potOdds = toCall / Math.max(1, e.pot + toCall);
    if (toCall === 0) return st > 0.7 ? ['raise', p.betThisStreet + Math.max(e.bigBlind * 2, Math.round(e.pot * 0.6))] : ['check'];
    if (st > 0.82) return ['raise', e.currentBet + Math.max(e.minRaise, Math.round(e.pot * 0.6))];
    if (st >= Math.max(0.45, potOdds + 0.1) || toCall <= e.bigBlind / 2) return ['call'];
    return ['fold'];
  },
  bravo: () => (e, p, toCall) => {
    const st = pokerStrength(e, p);
    const potOdds = toCall / Math.max(1, e.pot + toCall);
    if (toCall === 0) return st > 0.62 ? ['raise', p.betThisStreet + Math.max(e.bigBlind * 2, Math.round(e.pot * 0.75))] : ['check'];
    if (st > 0.78) return ['raise', e.currentBet + Math.max(e.minRaise, Math.round(e.pot * 0.8))];
    if (st >= Math.max(e.street === 'PREFLOP' ? 0.5 : 0.42, potOdds + 0.06)) return ['call'];
    return ['fold'];
  },
};
function pokerRtp(style, botShift = pokerBotShift(RANK_RULES.fullModelRank)) {
  const [table] = pokerTables([50, 100, 300]);
  const strat = POKER_STYLES[style]();
  const e = new PokerEngine({ buyIn: table.buyIn, smallBlind: table.sb, bigBlind: table.bb, botShift });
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
    rtp: 1 + net / played / table.stake,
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
const add = (key, variant, res, { minutes, seconds, inModel = true, bonus = true, target: targetOverride } = {}) => {
  const { rtp, note = '' } = typeof res === 'number' ? { rtp: res } : res;
  const min = minutes ?? GAME_MINUTES[key];
  const sec = seconds ?? REAL_SECONDS[key];
  const target = targetOverride ?? (inModel ? targetRtp(min) : null);
  const [rankKey, rankMode] = RANK_OF[key] || [key];
  const atRank = (rank, progression = 1) =>
    bonus ? `${(rtp * rankWinMultiplier(rankKey, rank, { mode: rankMode, progression }) * 100).toFixed(0)}%` : '—';
  const off = target != null && Math.abs(rtp - target) > TOLERANCE;
  if (off) outOfRange += 1;
  rows.push({
    gioco: key,
    variante: variant,
    'min gioco': min,
    'sec reali*': sec,
    obiettivo: target != null ? `${(target * 100).toFixed(0)}%` : 'fuori modello',
    'rank 1': atRank(1),
    [`RTP rank ${RANK_RULES.fullModelRank}`]: `${(rtp * 100).toFixed(1)}%${off ? ' ⚠️' : ''}`,
    'netto/min gioco': min ? `${(((rtp - 1) / min) * 100).toFixed(2)}%` : '—',
    'rank 10': atRank(10),
    'rank 10 TOP': atRank(10, PROFILES[2].mult),
    note,
  });
};

for (const [mode, slots] of Object.entries(PLINKO_MODES)) add('plinko', mode, plinkoRtp(slots));
add('slots', 'normale', slotsRtp());
for (const b of ROULETTE_BETS) add('roulette', b.id, rouletteRtp(b));
for (const b of DICE_BETS) add('dice', b.id, diceRtp(b));
for (const r of RACERS) add('race', r.id, raceRtp(r));
for (const [bombs, cash] of [[3, 3], [3, 8], [5, 5]]) add('mines', `${bombs} bombe, incassa a ${cash}`, minesRtp(bombs, cash));
add('blackjack', 'normale', blackjackRtp(false));
add('blackjack', 'Friggitora distratta', blackjackRtp(true), { inModel: false });
add('briscolaClassic', 'classica 40', briscolaRtp(false));
add('briscolaFast', 'lampo 16', briscolaRtp(true));
// Giochi di abilità: l'obiettivo vale per il giocatore "medio"; novizio e bravo sono di riferimento.
for (const sk of Object.keys(SKILLS)) add('foosball', sk, foosballRtp(sk), { seconds: '—', inModel: sk === 'medio' });
for (const sk of Object.keys(SKILLS)) add('darts', sk, dartsRtp(sk), { seconds: '—', inModel: sk === 'medio' });
for (const st of Object.keys(POKER_STYLES)) add('poker', st, pokerRtp(st), { seconds: '—', inModel: st === 'medio', bonus: false });
// Poker: il rank cambia i bot. Rank 1 deve stare in pari; oltre il rank 7 i bot non si allargano più.
add('poker', 'medio · rank 1', pokerRtp('medio', pokerBotShift(1)), { seconds: '—', bonus: false, target: RANK_RULES.rank1Rtp });
add('poker', 'medio · rank 10', pokerRtp('medio', pokerBotShift(10)), { seconds: '—', inModel: false, bonus: false });
for (const c of [1.5, 2, 5, 20]) add('aviator', `incassa a ${c}x`, aviatorRtp(c), { seconds: '—' });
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
    'obiettivo = RTP_MODEL.base + RTP_MODEL.perMinute × minuti (src/game/GameBalance.js). ⚠️ = scarto oltre ±3 punti.',
    'netto/min gioco = (RTP − 100%) diviso i minuti: quanto della puntata guadagni (o perdi) in media per minuto.',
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

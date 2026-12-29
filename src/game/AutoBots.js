// Bot del Gioco automatico (v5.62.0): giocano al posto tuo i giochi di abilità.
// Sono gli stessi "giocatori medi" del simulatore (tools/balance-sim.mjs lo importa da qui),
// appena un pelo meno bravi, così chi gioca bene a mano guadagna ancora di più.
// Niente DOM qui: solo decisioni, così il simulatore misura esattamente quello che fa il gioco.

import { estimatePreflopStrength, evaluateBestHand } from './PokerEngine.js';

/** Livello dei bot. Da ritoccare guardando i numeri del simulatore. */
export const AUTO_BOT = {
  // Freccette: mira al Triplo 20 con la mano un po' incerta (il medio ha 0,04) e tira subito.
  darts: { tx: 0, ty: -0.575, mouse: 0.045 },
  // Balilla: ritardo, errore e velocità delle stecche, probabilità di tirare (medio: 0,2 / 0,05 / 2,6 / 0,5).
  foos: { delay: 0.21, noise: 0.052, speed: 2.5, kick: 0.48 },
  // Torre di Bancali: errore di mira in secondi (medio 0,055).
  towerAimSec: 0.058,
  // Padella: di base incassa dopo 3 padelle coperte.
  minesCashAt: 3,
  // Torre: di base incassa al 6° piano.
  towerStopAt: 6,
};

export function gaussWith(rand) {
  const u = Math.max(1e-12, rand());
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand());
}

// --- 🎯 Freccette ------------------------------------------------------------
/** Dove il bot punta il mirino (in raggi del bersaglio); l'oscillazione e lo scarto li mette il gioco. */
export function dartsAutoTarget(rand = Math.random, cfg = AUTO_BOT.darts) {
  return { nx: cfg.tx + gaussWith(rand) * cfg.mouse, ny: cfg.ty + gaussWith(rand) * cfg.mouse };
}

// --- ⚽ Calcio Balilla ------------------------------------------------------
export const FOOS_ROWS = [
  { x: 0.11, offs: [0] },
  { x: 0.36, offs: [-0.19, 0.19] },
  { x: 0.66, offs: [-0.14, 0.14] },
];

/** Memoria del bot per una partita. */
export function createFoosPilot(cfg = AUTO_BOT.foos) {
  return { cfg, hist: [], noise: 0, nextNoise: 0, kickedRow: -1 };
}

/**
 * Muove le stecche rosse come farebbe il mouse del giocatore medio: segue la pallina con ritardo,
 * errore e velocità limitata, e tira quando arriva su un suo omino. Restituisce true se tira.
 */
export function foosPilotStep(pilot, engine, dt, nowMs, rand = Math.random) {
  const { cfg } = pilot;
  const b = engine._ball;
  pilot.hist.push(b.y);
  if (pilot.hist.length > 120) pilot.hist.shift();
  const lag = Math.min(pilot.hist.length - 1, Math.round(cfg.delay / Math.max(1 / 240, dt)));
  const seenY = pilot.hist[pilot.hist.length - 1 - lag];
  if (nowMs >= pilot.nextNoise) {
    pilot.noise = gaussWith(rand) * cfg.noise;
    pilot.nextNoise = nowMs + 250;
  }
  const ahead = FOOS_ROWS.filter((r) => r.x < b.x);
  const row = b.vx < 0 && ahead.length ? ahead[ahead.length - 1] : FOOS_ROWS[0];
  let best = engine._playerY;
  let bestD = Infinity;
  for (const off of row.offs) {
    const py = Math.max(0.14, Math.min(0.86, seenY - off + pilot.noise));
    const d = Math.abs(py - engine._playerY);
    if (d < bestD) {
      bestD = d;
      best = py;
    }
  }
  const stepMax = cfg.speed * dt;
  engine._playerY += Math.sign(best - engine._playerY) * Math.min(Math.abs(best - engine._playerY), stepMax);
  const rowIdx = FOOS_ROWS.indexOf(row);
  let kick = false;
  if (b.vx < 0 && b.x - row.x < 0.07 && b.x > row.x && pilot.kickedRow !== rowIdx) {
    pilot.kickedRow = rowIdx;
    kick = rand() < cfg.kick;
  }
  if (b.vx > 0) pilot.kickedRow = -1;
  return kick;
}

// --- 🃏 Briscola ------------------------------------------------------------
/**
 * La carta che giocherebbe il giocatore medio (la stessa logica della Friggitora/IA).
 * Carte con { suit, pts, power }; beats(first, second, brSuit) = la seconda prende.
 * Restituisce l'indice in mano, senza toccare la mano.
 */
export function briscolaAutoPick(hand, lead, brSuit, beats, rand = Math.random) {
  if (!hand.length) return -1;
  if (!lead) {
    let best = 0;
    const score = (c) => c.pts * 2 + (c.suit === brSuit ? 18 + c.power : c.power * 0.25);
    for (let i = 1; i < hand.length; i += 1) if (score(hand[i]) < score(hand[best])) best = i;
    return best;
  }
  const winning = hand.map((c, i) => ({ c, i })).filter(({ c }) => beats(lead, c, brSuit));
  if (winning.length) {
    const same = winning.filter(({ c }) => c.suit === lead.suit);
    if (same.length && (lead.pts >= 2 || same.some(({ c }) => c.pts >= 10))) {
      same.sort((a, x) => x.c.pts - a.c.pts);
      return same[0].i;
    }
    if (lead.pts >= 4 || (lead.pts >= 2 && rand() < 0.55)) {
      winning.sort((a, x) => (a.c.suit === brSuit ? 20 : 0) + a.c.pts - ((x.c.suit === brSuit ? 20 : 0) + x.c.pts));
      return winning[0].i;
    }
  }
  let low = 0;
  const val = (c) => c.pts * 3 + (c.suit === brSuit ? 35 : 0) + c.power * 0.2;
  for (let i = 1; i < hand.length; i += 1) if (val(hand[i]) < val(hand[low])) low = i;
  return low;
}

// --- ♠️ Poker ---------------------------------------------------------------
export function pokerHandStrength(e, p) {
  if (e.street === 'PREFLOP') return estimatePreflopStrength(p.cards);
  const r = evaluateBestHand([...p.cards, ...e.community]);
  return Math.min(0.99, 0.22 + r.score[0] * 0.14 + (r.score[1] || 7) / 140);
}

/** Decisione del giocatore medio: ['fold'] | ['check'] | ['call'] | ['raise', quanto]. */
export function pokerAutoDecision(e, p, toCall) {
  const st = pokerHandStrength(e, p);
  const potOdds = toCall / Math.max(1, e.pot + toCall);
  if (toCall === 0) return st > 0.7 ? ['raise', p.betThisStreet + Math.max(e.bigBlind * 2, Math.round(e.pot * 0.6))] : ['check'];
  if (st > 0.82) return ['raise', e.currentBet + Math.max(e.minRaise, Math.round(e.pot * 0.6))];
  if (st >= Math.max(0.45, potOdds + 0.1) || toCall <= e.bigBlind / 2) return ['call'];
  return ['fold'];
}

// --- 🂡 Blackjack -----------------------------------------------------------
/** Strategia semplice: sta da 17, o da 12 se il banco mostra 2–6; altrimenti carta. */
export function blackjackAutoHit(score, dealerUp) {
  if (score >= 17) return false;
  if (score >= 12 && dealerUp >= 2 && dealerUp <= 6) return false;
  return true;
}

// --- 🍳 Padella Bomba --------------------------------------------------------
/** Prossima padella da scoprire: prima quelle sicure svelate dal rank, poi a caso. -1 = incassa. */
export function minesAutoNext(m, cashAt = AUTO_BOT.minesCashAt, rand = Math.random) {
  const hint = [...(m.hints || [])].find((i) => !m.revealed.has(i));
  if (hint != null) return hint;
  const risky = [...m.revealed].filter((i) => !(m.hints || new Set()).has(i)).length;
  if (risky >= cashAt) return -1;
  const free = [];
  for (let i = 0; i < 25; i += 1) if (!m.revealed.has(i) && !(m.hints || new Set()).has(i)) free.push(i);
  if (!free.length) return -1;
  return free[Math.floor(rand() * free.length)];
}

// --- 🚜 Torre di Bancali -----------------------------------------------------
/** Dove il bot appoggia il bancale: il centro della torre più l'errore di mira (in posizione). */
export function towerAutoAim(top, speed, rand = Math.random, aimSec = AUTO_BOT.towerAimSec) {
  return top.center + gaussWith(rand) * aimSec * speed;
}

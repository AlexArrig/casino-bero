import { LIAR_DICE } from './GameBalance.js';

// === IL BUGIARDO DEL CONSIGLIO (v5.49.0) ===
// Dadi bugiardi: funzioni pure usate dal modale (turni dei consiglieri) e da
// tools/balance-sim.mjs (taratura di winPays sul giocatore medio).
// L'1 è jolly; si dichiarano solo i numeri da 2 a 6.

export const LIAR_FACES = [2, 3, 4, 5, 6];

export function rollLiarHands(random = Math.random, players = LIAR_DICE.bots + 1, dice = LIAR_DICE.dice) {
  return Array.from({ length: players }, () => Array.from({ length: dice }, () => 1 + Math.floor(random() * 6)));
}

/** Dadi che valgono per quel numero (il numero stesso o un jolly). */
export const countForFace = (dice, face) => dice.reduce((n, d) => n + (d === face || d === 1 ? 1 : 0), 0);

function binomAtLeast(n, p, k) {
  if (k <= 0) return 1;
  if (k > n) return 0;
  let total = 0;
  let c = 1;
  for (let i = 0; i <= n; i += 1) {
    if (i > 0) c = (c * (n - i + 1)) / i;
    if (i >= k) total += c * p ** i * (1 - p) ** (n - i);
  }
  return total;
}

/** Probabilità che la dichiarazione sia vera, sapendo solo i propri dadi. */
export function bidTrueChance(bid, own, totalDice) {
  const known = countForFace(own, bid.face);
  return binomAtLeast(totalDice - own.length, 1 / 3, bid.count - known);
}

export function isValidRaise(prev, bid) {
  if (!bid || !LIAR_FACES.includes(bid.face) || bid.count < 1) return false;
  if (!prev) return true;
  return bid.count > prev.count || (bid.count === prev.count && bid.face > prev.face);
}

/** I rilanci più piccoli possibili, uno per numero. */
export function minimalRaises(prev, totalDice) {
  const out = [];
  for (const face of LIAR_FACES) {
    const count = !prev ? 1 : face > prev.face ? prev.count : prev.count + 1;
    if (count <= totalDice) out.push({ count, face });
  }
  return out;
}

/**
 * Mossa di un consigliere (o del Berò simulato): { call: true } oppure { bid }.
 * caution: spinta verso il "Bugiardo!"; bluff: probabilità di rilanciare a caso.
 */
export function liarDecide(prev, own, totalDice, random = Math.random, { caution = LIAR_DICE.caution, bluff = LIAR_DICE.bluff } = {}) {
  if (!prev) {
    // Apertura: il numero che si ha di più, con una stima onesta (a volte un po' prudente).
    let face = LIAR_FACES[0];
    let best = -1;
    for (const f of LIAR_FACES) {
      const k = countForFace(own, f);
      if (k > best || (k === best && random() < 0.5)) {
        best = k;
        face = f;
      }
    }
    const guess = best + Math.round((totalDice - own.length) / 3) - (random() < 0.5 ? 1 : 0);
    return { bid: { count: Math.max(1, Math.min(totalDice, guess)), face } };
  }
  const raises = minimalRaises(prev, totalDice).map((b) => ({ b, p: bidTrueChance(b, own, totalDice) }));
  const pPrev = bidTrueChance(prev, own, totalDice);
  if (!raises.length) return { call: true };
  let pick;
  if (random() < bluff) pick = raises[Math.floor(random() * raises.length)];
  else pick = raises.reduce((a, r) => (r.p > a.p || (r.p === a.p && r.b.face > a.b.face) ? r : a));
  // Chiamare vince se la dichiarazione è falsa; rilanciare "regge" se il rilancio è vero.
  if (1 - pPrev + caution > pick.p) return { call: true };
  return { bid: pick.b };
}

export function resolveLiar(bid, hands) {
  const actual = hands.reduce((n, h) => n + countForFace(h, bid.face), 0);
  return { actual, isTrue: actual >= bid.count };
}

/**
 * Una mano intera (per il simulatore): il giocatore 0 è il Berò con la sua politica.
 * Restituisce l'esito per il Berò: 'win' | 'lose' | 'side'.
 */
export function playLiarHand(random = Math.random, beroOpts = {}) {
  const hands = rollLiarHands(random);
  const totalDice = hands.reduce((n, h) => n + h.length, 0);
  let prev = null;
  let bidder = -1;
  for (let turn = 0; turn < 200; turn += 1) {
    const who = turn % hands.length;
    const move = liarDecide(prev, hands[who], totalDice, random, who === 0 ? beroOpts : {});
    if (move.call && prev) {
      const { isTrue } = resolveLiar(prev, hands);
      const loser = isTrue ? who : bidder;
      if (loser === 0) return 'lose';
      return who === 0 || bidder === 0 ? 'win' : 'side';
    }
    prev = move.bid;
    bidder = who;
  }
  return 'side';
}

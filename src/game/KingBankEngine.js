import { KING_BANK } from './GameBalance.js';

// === BANCO DEL RE (v5.48.0) ===
// Il Berò fa il banco a Blackjack contro i bot. Funzioni pure: le usa il modale (per
// mostrare la mano) e tools/balance-sim.mjs (per tarare il guadagno del banco).

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♦', '♣'];

function drawCard(random) {
  const r = RANKS[Math.floor(random() * RANKS.length)];
  const suit = SUITS[Math.floor(random() * SUITS.length)];
  const value = r === 'A' ? 1 : ['J', 'Q', 'K'].includes(r) ? 10 : Number(r);
  return { rank: r, suit, value, red: suit === '♥' || suit === '♦' };
}

export function handTotal(cards) {
  let t = 0;
  let aces = 0;
  for (const c of cards) {
    t += c.value;
    if (c.value === 1) aces += 1;
  }
  const soft = aces > 0 && t + 10 <= 21;
  return { total: soft ? t + 10 : t, soft };
}

const isNatural = (cards) => cards.length === 2 && handTotal(cards).total === 21;

/** Decisione di un bot: strategia semplice, con qualche "emozione" (botMistake). */
function botHits(cards, upValue, random) {
  const { total, soft } = handTotal(cards);
  const up = upValue === 1 ? 11 : upValue;
  if (soft) return total <= 17;
  if (total <= 11) return true;
  if (total === 12) return up <= 3 || up >= 7;
  if (total <= 16) {
    if (up >= 7) return true;
    // Davanti a una carta bassa del banco dovrebbe stare: a volte si emoziona e chiede.
    return total >= 15 && random() < KING_BANK.botMistake;
  }
  return false;
}

/**
 * Una mano del Banco del Re.
 * fund = fondo del banco (la puntata del Berò); ogni bot punta fund / bots.
 * Restituisce le carte, l'esito di ogni bot e bankNet (guadagno del banco, può essere < 0).
 */
export function playKingBankRound(random = Math.random, fund = 100, bots = KING_BANK.bots) {
  const n = Math.max(1, Math.min(KING_BANK.names.length, bots));
  const bet = fund / n;
  const dealer = [drawCard(random), drawCard(random)];
  const players = KING_BANK.names.slice(0, n).map((b) => ({ ...b, bet, cards: [drawCard(random), drawCard(random)], result: '', net: 0 }));
  const dealerNatural = isNatural(dealer);
  for (const p of players) {
    const nat = isNatural(p.cards);
    if (nat || dealerNatural) {
      p.done = true;
      if (nat && !dealerNatural) {
        p.result = 'bj';
        p.net = bet * KING_BANK.naturalPays;
      } else if (dealerNatural && !nat) {
        p.result = 'lose';
        p.net = -bet;
      } else p.result = 'push';
      continue;
    }
    while (handTotal(p.cards).total < 21 && botHits(p.cards, dealer[0].value, random)) p.cards.push(drawCard(random));
    if (handTotal(p.cards).total > 21) {
      p.done = true;
      p.result = 'bust';
      p.net = -bet;
    }
  }
  if (!dealerNatural && players.some((p) => !p.done)) {
    while (handTotal(dealer).total < KING_BANK.dealerStandAt) dealer.push(drawCard(random));
  }
  const dt = handTotal(dealer).total;
  for (const p of players) {
    if (p.done) continue;
    const pt = handTotal(p.cards).total;
    if (dt > 21 || pt > dt) {
      p.result = 'win';
      p.net = bet;
    } else if (pt < dt) {
      p.result = 'lose';
      p.net = -bet;
    } else p.result = 'push';
  }
  const bankNet = -players.reduce((a, p) => a + p.net, 0);
  return { dealer, dealerTotal: dt, dealerNatural, players, bankNet };
}

/** Quanto torna al Berò: il fondo più il guadagno del banco (mai sotto zero). */
export const kingBankPayout = (fund, bankNet) => Math.max(0, Math.round(fund + bankNet));

// === OSPITI AL BANCO DEL RE (v5.49.0) ===
// Un ospite della Corte gioca una mano contro il banco del Re con i suoi soldi: chiede carta o
// sta, il banco sta su 17. Le carte le estrae il client dell'ospite: i suoi soldi non dipendono
// mai dal client del Re.

export const drawBankCard = (random = Math.random) => drawCard(random);

export function dealGuestHand(random = Math.random) {
  const hand = { cards: [drawCard(random), drawCard(random)], dealer: [drawCard(random), drawCard(random)], done: false };
  if (isNatural(hand.cards) || isNatural(hand.dealer)) hand.done = true;
  return hand;
}

/** Strategia semplice dell'ospite (quella del simulatore): come i bot, senza emozioni. */
export function guestBasicHits(cards, upValue) {
  const { total, soft } = handTotal(cards);
  const up = upValue === 1 ? 11 : upValue;
  if (soft) return total <= 17;
  if (total <= 11) return true;
  if (total === 12) return up <= 3 || up >= 7;
  if (total <= 16) return up >= 7;
  return false;
}

/** Chiude la mano dell'ospite: il banco pesca fino a 17. mult = quanto torna della puntata. */
export function finishGuestHand(random = Math.random, hand) {
  const pt = handTotal(hand.cards).total;
  const pNat = isNatural(hand.cards);
  const dNat = isNatural(hand.dealer);
  let result;
  if (pNat || dNat) result = pNat && !dNat ? 'bj' : dNat && !pNat ? 'lose' : 'push';
  else if (pt > 21) result = 'bust';
  else {
    while (handTotal(hand.dealer).total < KING_BANK.dealerStandAt) hand.dealer.push(drawCard(random));
    const dt = handTotal(hand.dealer).total;
    result = dt > 21 || pt > dt ? 'win' : pt < dt ? 'lose' : 'push';
  }
  hand.done = true;
  hand.result = result;
  hand.dealerTotal = handTotal(hand.dealer).total;
  const mult = result === 'bj' ? 1 + KING_BANK.guestNaturalPays : result === 'win' ? 1 + KING_BANK.guestWinPays : result === 'push' ? 1 : 0;
  return { result, mult, dealerTotal: hand.dealerTotal, playerTotal: pt };
}

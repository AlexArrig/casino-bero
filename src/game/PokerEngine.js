import { POKER_RULES } from './GameBalance.js';
import { formatNum } from './utils/MoneyFormat.js';

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]; // 11=J, 12=Q, 13=K, 14=A
const RANK_LABELS = {
  2: '2',
  3: '3',
  4: '4',
  5: '5',
  6: '6',
  7: '7',
  8: '8',
  9: '9',
  10: '10',
  11: 'J',
  12: 'Q',
  13: 'K',
  14: 'A',
};

const HAND_NAMES_IT = [
  'Carta Alta',
  'Coppia',
  'Doppia Coppia',
  'Tris',
  'Scala',
  'Colore',
  'Full',
  'Poker',
  'Scala Colore',
  'Scala Reale',
];

// v5.79.0: quando Il Cocco è in casa si siede sempre al tavolo del Polpo al posto del Barista (stessi 6 posti e RTP).
export const COCCO_POKER_BOT = {
  id: 'cocco',
  name: 'Il Cocco',
  icon: '♠️',
  style: 'balanced',
  bluffChance: 0.22,
  tightness: 0.42,
  taunts: {
    raise: 'Il Cocco fa l’occhiolino al Polpo: RAISE!',
    call: 'Il Cocco: Call. Sempre call.',
    fold: 'Il Cocco passa con eleganza.',
  },
};

export const POKER_BOTS = [
  {
    id: 'polpo',
    name: 'Il Polpo',
    icon: '🐙',
    style: 'bluffer', // Loose-aggressive, ama bluffare
    bluffChance: 0.34,
    tightness: 0.3,
    taunts: {
      raise: 'Il Polpo allunga i tentacoli: RAISE!',
      call: 'Il Polpo ti guarda con 8 occhi: Vedo!',
      fold: 'Il Polpo spruzza inchiostro e lascia.',
    },
  },
  {
    id: 'friggitora',
    name: 'La Friggitora',
    icon: '👩',
    style: 'tight', // Solida e pericolosa quando rilancia
    bluffChance: 0.1,
    tightness: 0.56,
    taunts: {
      raise: 'La Friggitora rilancia senza mollare la padella!',
      call: 'La Friggitora: "Vediamo cosa hai in mano..."',
      fold: 'La Friggitora lascia: "Devo girare i finocchini!"',
    },
  },
  {
    id: 'capo',
    name: 'Il Capo',
    icon: '🚜',
    style: 'aggro',
    bluffChance: 0.24,
    tightness: 0.4,
    taunts: {
      raise: 'Il Capo della Serra alza la posta!',
      call: 'Il Capo: "Vedo, ma domani turno presto!"',
      fold: 'Il Capo butta le carte sbuffando.',
    },
  },
  {
    id: 'fornaio',
    name: 'Il Fornaio',
    icon: '🥖',
    style: 'caller',
    bluffChance: 0.12,
    tightness: 0.25,
    taunts: {
      raise: 'Il Fornaio rilancia caldo di forno!',
      call: 'Il Fornaio: "Vedo sempre, come la schiacciata!"',
      fold: 'Il Fornaio passa la mano.',
    },
  },
  {
    id: 'barista',
    name: 'Il Barista',
    icon: '☕',
    style: 'balanced',
    bluffChance: 0.18,
    tightness: 0.45,
    taunts: {
      raise: 'Il Barista rilancia dal bancone!',
      call: 'Il Barista: "Vedo tranquillo."',
      fold: 'Il Barista lascia le carte.',
    },
  },
];

/** Tavolo del Re (v5.48.0): 3 posti in più, solo nella Sala dei Banchetti. */
export const ROYAL_POKER_BOTS = [
  {
    id: 'consigliere',
    name: 'Il Consigliere',
    icon: '👴',
    style: 'tight',
    bluffChance: 0.08,
    tightness: 0.55,
    taunts: {
      raise: 'Il Consigliere rilancia: "Mettiamolo a verbale."',
      call: 'Il Consigliere: "Vedo, poi ne parliamo in Consiglio."',
      fold: 'Il Consigliere lascia: "Questa la segno."',
    },
  },
  {
    id: 'ispettore',
    name: 'L’Ispettore',
    icon: '🕵️',
    style: 'balanced',
    bluffChance: 0.16,
    tightness: 0.42,
    taunts: {
      raise: 'L’Ispettore rilancia e prende appunti.',
      call: 'L’Ispettore: "Vedo. Per controllo."',
      fold: 'L’Ispettore chiude il taccuino e passa.',
    },
  },
  {
    id: 'dudu',
    name: 'Dudu Uno',
    icon: '🧑‍🌾',
    style: 'caller',
    bluffChance: 0.2,
    tightness: 0.28,
    taunts: {
      raise: 'Dudu Uno rilancia: "Capo, stavolta vinco io!"',
      call: 'Dudu Uno: "Vedo, Capo!"',
      fold: 'Dudu Uno lascia e torna ad annaffiare.',
    },
  },
];

function createDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        rank,
        suit,
        label: `${RANK_LABELS[rank]}${suit}`,
        red: suit === '♥' || suit === '♦',
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/**
 * Valuta esattamente una mano di 5 carte restituendo un vettore comparabile [category, ...tiebreakers].
 */
function evaluate5Cards(cards) {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  // Controllo scala (inclusa A-2-3-4-5 = wheel)
  const unique = [...new Set(ranks)];
  let isStraight = false;
  let straightHigh = 0;
  if (unique.length === 5) {
    if (unique[0] - unique[4] === 4) {
      isStraight = true;
      straightHigh = unique[0];
    } else if (
      unique[0] === 14 &&
      unique[1] === 5 &&
      unique[2] === 4 &&
      unique[3] === 3 &&
      unique[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  if (isFlush && isStraight) {
    return straightHigh === 14 ? [9, 14] : [8, straightHigh];
  }

  const counts = new Map();
  for (const r of ranks) counts.set(r, (counts.get(r) || 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);

  if (groups[0][1] === 4) {
    return [7, groups[0][0], groups[1][0]];
  }
  if (groups[0][1] === 3 && groups[1][1] === 2) {
    return [6, groups[0][0], groups[1][0]];
  }
  if (isFlush) {
    return [5, ...ranks];
  }
  if (isStraight) {
    return [4, straightHigh];
  }
  if (groups[0][1] === 3) {
    return [3, groups[0][0], groups[1][0], groups[2][0]];
  }
  if (groups[0][1] === 2 && groups[1][1] === 2) {
    return [2, groups[0][0], groups[1][0], groups[2][0]];
  }
  if (groups[0][1] === 2) {
    return [1, groups[0][0], groups[1][0], groups[2][0], groups[3][0]];
  }
  return [0, ...ranks];
}

export function compareHandScores(a, b) {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i += 1) {
    const va = a[i] || 0;
    const vb = b[i] || 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

/**
 * Valuta la miglior combinazione di 5 carte tra 5..7 carte disponibili.
 */
export function evaluateBestHand(cards) {
  if (cards.length < 5) {
    // Valutazione parziale pre-flop (2 carte)
    if (cards.length === 2) {
      const pair = cards[0].rank === cards[1].rank;
      const hi = Math.max(cards[0].rank, cards[1].rank);
      const lo = Math.min(cards[0].rank, cards[1].rank);
      return {
        score: pair ? [1, hi] : [0, hi, lo],
        name: pair ? `Coppia di ${RANK_LABELS[hi]}` : `Carta Alta ${RANK_LABELS[hi]}`,
      };
    }
    return { score: [0], name: 'Carta Alta' };
  }

  let bestScore = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a += 1) {
    for (let b = a + 1; b < n - 3; b += 1) {
      for (let c = b + 1; c < n - 2; c += 1) {
        for (let d = c + 1; d < n - 1; d += 1) {
          for (let e = d + 1; e < n; e += 1) {
            const score = evaluate5Cards([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!bestScore || compareHandScores(score, bestScore) > 0) {
              bestScore = score;
            }
          }
        }
      }
    }
  }

  return {
    score: bestScore,
    name: HAND_NAMES_IT[bestScore[0]] || 'Carta Alta',
  };
}

export function estimatePreflopStrength(cards) {
  if (cards.length < 2) return 0.3;
  const [c1, c2] = cards;
  const hi = Math.max(c1.rank, c2.rank);
  const lo = Math.min(c1.rank, c2.rank);
  const suited = c1.suit === c2.suit;
  const gap = hi - lo;

  if (hi === lo) {
    return 0.58 + ((hi - 2) / 12) * 0.4; // Coppie da 0.58 a 0.98
  }
  let s = ((hi - 2) / 12) * 0.45 + ((lo - 2) / 12) * 0.25;
  if (suited) s += 0.08;
  if (gap <= 2) s += 0.06;
  if (hi === 14 && lo >= 10) s += 0.14;
  return Math.min(0.95, Math.max(0.12, s));
}

const LUCKY_MIN_PREFLOP = 0.55;

export class PokerEngine {
  /**
   * @param {{ buyIn: number, smallBlind: number, bigBlind: number }} config
   */
  constructor({ buyIn = 250, smallBlind = 5, bigBlind = 10, botShift = POKER_RULES.botTightnessShift, luckyEvery = 0, handsSinceLucky = 0, extraBots = [], withCocco = false }) {
    this.smallBlind = smallBlind;
    // Mano fortunata (v5.43.2): ogni luckyEvery mani il Berò riceve la combinazione finale più forte del tavolo
    // (carte e board scelti prima della mano). handsSinceLucky si salva fuori, tra una seduta e l'altra.
    this.luckyEvery = luckyEvery;
    this.handsSinceLucky = handsSinceLucky;
    this.luckyHand = false;
    this.buyIn = buyIn;
    this.bigBlind = bigBlind;
    this.dealerIndex = 0;

    this.players = [
      {
        index: 0,
        id: 'bero',
        name: 'Il Berò',
        icon: '🛋️',
        isHuman: true,
        stack: buyIn,
        cards: [],
        folded: false,
        allIn: false,
        betThisStreet: 0,
        totalBet: 0,
        acted: false,
        lastAction: '',
      },
      ...(withCocco ? POKER_BOTS.map((b) => (b.id === 'barista' ? COCCO_POKER_BOT : b)) : POKER_BOTS).concat(extraBots).map((bot, idx) => ({
        index: idx + 1,
        ...bot,
        tightness: (bot.tightness || 0.35) + botShift,
        isHuman: false,
        stack: Math.round(buyIn * (0.9 + Math.random() * 0.4)),
        cards: [],
        folded: false,
        allIn: false,
        betThisStreet: 0,
        totalBet: 0,
        acted: false,
        lastAction: '',
      })),
    ];

    this.deck = [];
    this.community = [];
    this.pot = 0;
    this.street = 'IDLE'; // IDLE | PREFLOP | FLOP | TURN | RIVER | SHOWDOWN
    this.currentBet = 0;
    this.minRaise = bigBlind;
    this.activeIndex = -1;
    this.log = 'Benvenuto al tavolo da 6! Clicca Nuova Mano per iniziare.';
    this.winners = [];
    this.handOver = true;
  }

  getHuman() {
    return this.players[0];
  }

  startNewHand() {
    // Ricarica i bot rimasti a secco per mantenere vivo il tavolo da 6
    const refStack = Math.max(
      this.bigBlind * 15,
      Math.min(Math.round(this.buyIn * POKER_RULES.botRefillMaxBuyIns), this.getHuman().stack || this.bigBlind * 20)
    );
    for (const p of this.players) {
      if (!p.isHuman && p.stack < this.bigBlind) {
        p.stack = refStack;
      }
      p.cards = [];
      p.folded = p.stack <= 0;
      p.allIn = false;
      p.betThisStreet = 0;
      p.totalBet = 0;
      p.acted = false;
      p.lastAction = '';
      p.isBluffingNow = false;
    }

    if (this.getHuman().stack <= 0) {
      this.handOver = true;
      this.street = 'IDLE';
      this.log = 'Hai finito le fiches al tavolo! Incassa o ricomincia con un nuovo buy-in.';
      return false;
    }

    this.deck = createDeck();
    this.community = [];
    this.pot = 0;
    this.winners = [];
    this.handOver = false;
    this.street = 'PREFLOP';
    this.currentBet = 0;
    this.minRaise = this.bigBlind;

    this.dealerIndex = this._nextEligibleIndex(this.dealerIndex);

    // Distribuisci 2 carte a ciascun giocatore attivo
    for (const p of this.players) {
      if (!p.folded) {
        p.cards = [this.deck.pop(), this.deck.pop()];
      }
    }
    // Mano fortunata: arrivata la sua volta, il Berò avrà la combinazione più forte allo showdown.
    this.luckyHand = false;
    if (!this.getHuman().folded && this.luckyEvery > 0) {
      this.handsSinceLucky += 1;
      if (this.handsSinceLucky >= this.luckyEvery && this._rigLuckyHand()) {
        this.luckyHand = true;
        this.handsSinceLucky = 0;
      }
    }

    const sbIdx = this._nextEligibleIndex(this.dealerIndex);
    const bbIdx = this._nextEligibleIndex(sbIdx);

    this._postBlind(sbIdx, this.smallBlind, 'SB');
    this._postBlind(bbIdx, this.bigBlind, 'BB');

    this.activeIndex = this._nextActionableIndex(bbIdx);
    this.log = `Nuova mano! Blinds ${formatNum(this.smallBlind)}/${formatNum(this.bigBlind)} €. Tocca a ${this.players[this.activeIndex]?.name || ''}.`;
    return true;
  }

  _postBlind(playerIdx, amount, tag) {
    const p = this.players[playerIdx];
    const paid = Math.min(p.stack, amount);
    p.stack -= paid;
    p.betThisStreet += paid;
    p.totalBet += paid;
    this.pot += paid;
    if (p.stack === 0) p.allIn = true;
    p.lastAction = `${tag} ${formatNum(paid)}€`;
    if (p.betThisStreet > this.currentBet) {
      this.currentBet = p.betThisStreet;
    }
  }

  _nextEligibleIndex(fromIdx) {
    for (let step = 1; step <= this.players.length; step += 1) {
      const idx = (fromIdx + step) % this.players.length;
      if (!this.players[idx].folded) return idx;
    }
    return 0;
  }

  _nextActionableIndex(fromIdx) {
    for (let step = 1; step <= this.players.length; step += 1) {
      const idx = (fromIdx + step) % this.players.length;
      const p = this.players[idx];
      if (!p.folded && !p.allIn) return idx;
    }
    return -1;
  }

  getCallAmount(player) {
    return Math.max(0, this.currentBet - player.betThisStreet);
  }

  isHumanTurn() {
    return !this.handOver && this.activeIndex === 0;
  }

  applyAction(playerIndex, type, raiseToTotal = 0) {
    if (this.handOver || playerIndex !== this.activeIndex) return false;
    const p = this.players[playerIndex];
    const toCall = this.getCallAmount(p);

    if (type === 'fold') {
      p.folded = true;
      p.acted = true;
      p.lastAction = 'FOLD';
      this.log = p.taunts?.fold || `${p.name} lascia la mano.`;
    } else if (type === 'check' && toCall === 0) {
      p.acted = true;
      p.lastAction = 'CHECK';
      this.log = `${p.name} fa Check.`;
    } else if (type === 'call' || (type === 'check' && toCall > 0)) {
      const paid = Math.min(p.stack, toCall);
      p.stack -= paid;
      p.betThisStreet += paid;
      p.totalBet += paid;
      this.pot += paid;
      p.acted = true;
      if (p.stack === 0) {
        p.allIn = true;
        p.lastAction = `ALL-IN ${formatNum(p.betThisStreet)}€`;
      } else {
        p.lastAction = paid === 0 ? 'CHECK' : `CALL ${formatNum(paid)}€`;
      }
      this.log = paid === 0 ? `${p.name} fa Check.` : p.taunts?.call || `${p.name} vede (${formatNum(paid)} €).`;
    } else if (type === 'raise') {
      const minTarget = this.currentBet + this.minRaise;
      const maxTarget = p.betThisStreet + p.stack;
      const target = Math.min(maxTarget, Math.max(minTarget, Math.round(raiseToTotal)));
      const diff = Math.max(0, target - p.betThisStreet);

      p.stack -= diff;
      p.betThisStreet += diff;
      p.totalBet += diff;
      this.pot += diff;
      p.acted = true;

      if (p.betThisStreet > this.currentBet) {
        const raiseDelta = p.betThisStreet - this.currentBet;
        if (raiseDelta > this.minRaise) this.minRaise = raiseDelta;
        this.currentBet = p.betThisStreet;
        // Tutti gli altri giocatori non all-in devono ri-agire
        for (const other of this.players) {
          if (other.index !== p.index && !other.folded && !other.allIn) {
            other.acted = false;
          }
        }
      }

      if (p.stack === 0) {
        p.allIn = true;
        p.lastAction = `ALL-IN ${formatNum(p.betThisStreet)}€`;
        this.log = `${p.icon} ${p.name} VA ALL-IN (${formatNum(p.betThisStreet)} €)!`;
      } else {
        p.lastAction = `RAISE ${formatNum(p.betThisStreet)}€`;
        this.log = p.taunts?.raise || `${p.name} rilancia a ${formatNum(p.betThisStreet)} €!`;
      }
    }

    this._advanceTurnOrStreet();
    return true;
  }

  /**
   * Calcola ed esegue la mossa del bot attualmente attivo.
   */
  stepBotAction() {
    if (this.handOver || this.activeIndex <= 0) return false;
    const bot = this.players[this.activeIndex];
    const toCall = this.getCallAmount(bot);

    let strength = 0.4;
    if (this.street === 'PREFLOP') {
      strength = estimatePreflopStrength(bot.cards);
    } else {
      const evalRes = evaluateBestHand([...bot.cards, ...this.community]);
      const cat = evalRes.score[0];
      strength = Math.min(0.99, 0.22 + cat * 0.14 + (evalRes.score[1] || 7) / 140);
    }

    const potOdds = toCall / Math.max(1, this.pot + toCall);
    const bluffRoll = Math.random();
    const isBluffing = bluffRoll < (bot.bluffChance || 0.15);
    bot.isBluffingNow = false;
    // Tic del Polpo (Perk Maestro): solo alcuni bluff si notano.
    bot.tellRoll = Math.random();

    // Decisione AI con personalità (Il Polpo bluffa spesso, La Friggitora è solida)
    if (toCall === 0) {
      if ((strength > 0.68 || isBluffing) && bot.stack > this.bigBlind) {
        bot.isBluffingNow = strength <= 0.48 && isBluffing;
        const sizing = Math.max(this.bigBlind * 2, Math.round(this.pot * (0.45 + Math.random() * 0.35)));
        return this.applyAction(bot.index, 'raise', bot.betThisStreet + sizing);
      }
      return this.applyAction(bot.index, 'check');
    }

    if (strength > 0.78 && bot.stack > toCall + this.minRaise && Math.random() < 0.65) {
      const raiseTarget = this.currentBet + Math.max(this.minRaise, Math.round(this.pot * 0.55));
      return this.applyAction(bot.index, 'raise', raiseTarget);
    }

    if (isBluffing && toCall <= this.bigBlind * 4 && bot.stack > toCall + this.minRaise) {
      bot.isBluffingNow = strength <= 0.48;
      return this.applyAction(bot.index, 'raise', this.currentBet + this.minRaise * 2);
    }

    const callThreshold = Math.max(bot.tightness || 0.35, potOdds + 0.08);
    if (strength >= callThreshold || toCall <= this.bigBlind) {
      return this.applyAction(bot.index, 'call');
    }

    return this.applyAction(bot.index, 'fold');
  }

  _advanceTurnOrStreet() {
    const alive = this.players.filter((p) => !p.folded);
    if (alive.length === 1) {
      this._awardPotTo([alive[0]], 'tutti gli altri hanno lasciato');
      return;
    }

    const needAction = this.players.filter(
      (p) => !p.folded && !p.allIn && (!p.acted || p.betThisStreet < this.currentBet)
    );

    if (needAction.length > 0) {
      // Cerca il prossimo giocatore che deve agire
      for (let step = 1; step <= this.players.length; step += 1) {
        const idx = (this.activeIndex + step) % this.players.length;
        const p = this.players[idx];
        if (!p.folded && !p.allIn && (!p.acted || p.betThisStreet < this.currentBet)) {
          this.activeIndex = idx;
          return;
        }
      }
    }

    // Fine giro puntate -> passa alla strada successiva
    this._nextStreet();
  }

  _nextStreet() {
    for (const p of this.players) {
      p.betThisStreet = 0;
      p.acted = false;
      if (!p.folded && !p.allIn) p.lastAction = '';
    }
    this.currentBet = 0;
    this.minRaise = this.bigBlind;

    if (this.street === 'PREFLOP') {
      this.street = 'FLOP';
      this.community.push(this.deck.pop(), this.deck.pop(), this.deck.pop());
    } else if (this.street === 'FLOP') {
      this.street = 'TURN';
      this.community.push(this.deck.pop());
    } else if (this.street === 'TURN') {
      this.street = 'RIVER';
      this.community.push(this.deck.pop());
    } else {
      this._resolveShowdown();
      return;
    }

    const actionable = this.players.filter((p) => !p.folded && !p.allIn);
    if (actionable.length <= 1) {
      // Tutti all-in (o solo 1 rimasto con fiches): corri direttamente fino allo showdown
      this._nextStreet();
      return;
    }

    this.activeIndex = this._nextActionableIndex(this.dealerIndex);
    this.log = `${this.street}! Tocca a ${this.players[this.activeIndex]?.name || ''}.`;
  }

  _resolveShowdown() {
    this.street = 'SHOWDOWN';
    const alive = this.players.filter((p) => !p.folded);
    const scores = new Map();
    for (const p of alive) {
      const res = evaluateBestHand([...p.cards, ...this.community]);
      p.bestHandName = res.name;
      scores.set(p.index, res);
    }
    const bestAmong = (eligible) => {
      let best = [];
      for (const p of eligible) {
        const cmp = best.length ? compareHandScores(scores.get(p.index).score, scores.get(best[0].index).score) : 1;
        if (cmp > 0) best = [p];
        else if (cmp === 0) best.push(p);
      }
      return best;
    };

    // Piatti laterali: chi va all-in con meno fiches può vincere solo quanto ha coperto.
    const levels = [...new Set(alive.map((p) => p.totalBet))].sort((x, y) => x - y);
    const pots = [];
    let prev = 0;
    levels.forEach((level, i) => {
      const isLast = i === levels.length - 1;
      let amount = 0;
      for (const p of this.players) {
        const upTo = isLast ? p.totalBet : Math.min(p.totalBet, level);
        amount += Math.max(0, upTo - Math.min(p.totalBet, prev));
      }
      if (amount > 0) pots.push({ amount, eligible: alive.filter((p) => p.totalBet >= level) });
      prev = level;
    });
    const assigned = pots.reduce((acc, pot) => acc + pot.amount, 0);
    if (pots.length && assigned < this.pot) pots[0].amount += this.pot - assigned;

    const mainWinners = bestAmong(pots[0]?.eligible || alive);
    const handLabel = scores.get(mainWinners[0].index)?.name || 'Carta Alta';
    if (pots.length <= 1) {
      this._awardPotTo(mainWinners, handLabel);
      return;
    }
    this.handOver = true;
    this.activeIndex = -1;
    const winnerIdx = new Set();
    for (const pot of pots) {
      const potWinners = bestAmong(pot.eligible);
      const share = Math.floor(pot.amount / potWinners.length);
      const remainder = pot.amount - share * potWinners.length;
      potWinners.forEach((w, idx) => {
        w.stack += share + (idx === 0 ? remainder : 0);
        winnerIdx.add(w.index);
      });
    }
    this.winners = [...winnerIdx];
    const names = mainWinners.map((w) => `${w.icon} ${w.name}`).join(' & ');
    this.log = `🏆 ${names} vince il piatto principale con ${handLabel} (piatti laterali divisi)!`;
  }

  _awardPotTo(winners, handLabel) {
    this.handOver = true;
    this.activeIndex = -1;
    this.winners = winners.map((w) => w.index);

    const share = Math.floor(this.pot / winners.length);
    const remainder = this.pot - share * winners.length;

    winners.forEach((w, idx) => {
      w.stack += share + (idx === 0 ? remainder : 0);
    });

    const names = winners.map((w) => `${w.icon} ${w.name}`).join(' & ');
    this.log =
      winners.length > 1
        ? `🤝 Split Pot! ${names} dividono ${formatNum(this.pot)} € (${handLabel})!`
        : `🏆 ${names} vince ${formatNum(this.pot)} € con ${handLabel}!`;
  }

  /**
   * Sceglie 2 carte per il Berò e le 5 comuni (tra il mazzo e le sue carte) così che la sua mano finale
   * batta quella di ogni avversario, e mette le comuni in cima al mazzo nell'ordine in cui escono.
   */
  _rigLuckyHand() {
    const human = this.getHuman();
    const rivals = this.players.filter((p) => !p.isHuman && !p.folded && p.cards.length === 2);
    const pool = [...this.deck, ...human.cards];
    // Carte che sembrano giocabili prima del flop, così chi gioca bene non le passa subito.
    for (let t = 0; t < 4000; t += 1) {
      const idx = new Set();
      while (idx.size < 7) idx.add(Math.floor(Math.random() * pool.length));
      const pick = [...idx].map((i) => pool[i]);
      const hole = pick.slice(0, 2);
      if (estimatePreflopStrength(hole) < LUCKY_MIN_PREFLOP) continue;
      const board = pick.slice(2);
      const mine = evaluateBestHand([...hole, ...board]).score;
      if (rivals.every((r) => compareHandScores(mine, evaluateBestHand([...r.cards, ...board]).score) > 0)) {
        human.cards = hole;
        // pop() prende dalla fine: board[0] esce per primo.
        this.deck = [...pool.filter((_, i) => !idx.has(i)), ...board.slice().reverse()];
        return true;
      }
    }
    return false;
  }

}

import { MAX_BLACKJACK_BET, MAX_ROULETTE_BET } from '../game/GameState.js';

const STAKES = [10, 25, 50, 100];

// Nerf bilanciato: nessuna stampa infinita di soldi!
// 4 settori da 24% (3.2x -> EV 0.77) + Sogno del Berò 4% (10x -> EV 0.40, colpo secco raro!)
const ROULETTE_SECTORS = [
  { id: 'primo', label: '🍝 Primo', mult: 3.2, weight: 24 },
  { id: 'secondo', label: '🍗 Secondo', mult: 3.2, weight: 24 },
  { id: 'fritto', label: '🍳 Fritto', mult: 3.2, weight: 24 },
  { id: 'forno', label: '🧀 Al Forno', mult: 3.2, weight: 24 },
  { id: 'bero', label: '⭐ Sogno del Berò (Jackpot)', mult: 10, weight: 4 },
];

function drawCard() {
  const ranks = [
    { label: 'A', val: 11 },
    { label: '2', val: 2 },
    { label: '3', val: 3 },
    { label: '4', val: 4 },
    { label: '5', val: 5 },
    { label: '6', val: 6 },
    { label: '7', val: 7 },
    { label: '8', val: 8 },
    { label: '9', val: 9 },
    { label: '10', val: 10 },
    { label: 'J', val: 10 },
    { label: 'Q', val: 10 },
    { label: 'K', val: 10 },
  ];
  const suits = ['♠', '♥', '♦', '♣'];
  const r = ranks[Math.floor(Math.random() * ranks.length)];
  const s = suits[Math.floor(Math.random() * suits.length)];
  return { label: `${r.label}${s}`, val: r.val, red: s === '♥' || s === '♦' };
}

function scoreHand(cards) {
  let total = 0;
  let aces = 0;
  for (const c of cards) {
    total += c.val;
    if (c.val === 11) aces += 1;
  }
  while (total > 21 && aces > 0) {
    total -= 10;
    aces -= 1;
  }
  return total;
}

export class CasinoGamesModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onSleep?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.gameType = 'roulette';
    this.stake = 25;

    this._pickedSector = 'primo';
    this._rouletteResult = null;
    this._bj = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(gameType = 'roulette') {
    this.gameType = gameType;
    this._rouletteResult = null;
    this._bj = null;
    this.stake = Math.min(25, Math.max(10, this.gameState.money));
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _maxCap() {
    return this.gameType === 'roulette' ? MAX_ROULETTE_BET : MAX_BLACKJACK_BET;
  }

  _validStake() {
    if (this.gameState.money <= 0) return 0;
    return Math.max(1, Math.min(this.stake, this.gameState.money, this._maxCap()));
  }

  render() {
    if (!this.isOpen || !this.root) return;
    if (this.gameType === 'roulette') this._renderRoulette();
    else this._renderBlackjack();
  }

  _sleepyCardHtml() {
    const gs = this.gameState;
    return `
      <div class="result-banner loss">
        <div class="result-title">😴 Sono le ${gs.clockText}! Il Berò ha sonno</div>
        <div class="result-quote">
          ${gs.isWeekend() ? 'Anche nel weekend alle 02:00 si chiude bottega!' : 'In settimana alle 23:00 si va a letto (Sabato e Domenica fino alle 02:00!).'}
        </div>
      </div>
      <button type="button" class="btn-primary" data-action="sleep">🌙 Vai a Dormire → Giorno ${gs.dayNumber + 1}</button>
    `;
  }

  _renderRoulette() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;
    const sleepy = gs.isSleepyTime();

    const sectorsHtml = ROULETTE_SECTORS.map(
      (s) => `
        <button type="button" class="dish-card ${this._pickedSector === s.id ? 'selected' : ''}" data-action="pick-sec" data-id="${s.id}" ${sleepy ? 'disabled' : ''}>
          <div class="dish-main"><div class="dish-name">${s.label}</div></div>
          <div class="dish-odds">${s.mult}x</div>
        </button>
      `
    ).join('');

    const stakesHtml = STAKES.map(
      (amt) =>
        `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt ? 'disabled' : ''}>${amt} €</button>`
    ).join('');

    const resHtml = this._rouletteResult
      ? `
        <div class="result-banner ${this._rouletteResult.won ? 'win' : 'loss'}">
          <div class="result-title">🎡 Uscito: ${this._rouletteResult.landed.label}</div>
          <div class="result-quote">${this._rouletteResult.text}</div>
        </div>
      `
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${MAX_ROULETTE_BET} € · +15 min/giro${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${gs.shouldTriggerPityWin() ? ' · 🍀 VITTORIA GARANTITA!' : ''}</div>
            <h2 class="modal-title">🎡 Roulette della Friggitora</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab active" data-action="switch" data-game="roulette"><span>🎡 Roulette</span></button>
          <button type="button" class="meal-tab" data-action="switch" data-game="blackjack"><span>🃏 Blackjack</span></button>
        </div>

        <div class="modal-body">
          ${resHtml}
          ${
            sleepy
              ? this._sleepyCardHtml()
              : `
                <div class="dish-list">${sectorsHtml}</div>
                <div class="stake-section">
                  <div class="stake-header">
                    <span>Puntata: <strong>${validStake} €</strong></span>
                    <span>Max tavolo: ${MAX_ROULETTE_BET} €</span>
                  </div>
                  <div class="stake-row">
                    ${stakesHtml}
                    <button type="button" class="stake-btn ${validStake === Math.min(gs.money, MAX_ROULETTE_BET) && validStake > 0 ? 'active' : ''}" data-action="stake" data-amt="max" ${gs.money <= 0 ? 'disabled' : ''}>MAX</button>
                  </div>
                  <button type="button" class="btn-primary" data-action="spin" ${validStake > 0 ? '' : 'disabled'}>
                    🎡 Gira la Ruota (+15 min)
                  </button>
                </div>
              `
          }
        </div>
      </div>
    `;

    this._bindCommon();
    this.root.querySelectorAll('[data-action="pick-sec"]').forEach((b) =>
      b.addEventListener('click', () => {
        this._pickedSector = b.dataset.id;
        this.render();
      })
    );
    this.root.querySelector('[data-action="spin"]')?.addEventListener('click', () => {
      if (gs.isJuventusMatchActive()) {
        gs.notifyJuveBlock();
        return;
      }
      if (gs.isSleepyTime()) {
        this.render();
        return;
      }
      const bet = this._validStake();
      if (bet <= 0 || !gs.spendChips(bet)) return;

      const pityActive = gs.shouldTriggerPityWin();
      let landed = ROULETTE_SECTORS[0];
      if (pityActive) {
        landed = ROULETTE_SECTORS.find((s) => s.id === this._pickedSector) || ROULETTE_SECTORS[0];
        gs.consumePityWin();
      } else {
        const totalW = ROULETTE_SECTORS.reduce((acc, s) => acc + s.weight, 0);
        let roll = Math.random() * totalW;
        for (const s of ROULETTE_SECTORS) {
          roll -= s.weight;
          if (roll <= 0) {
            landed = s;
            break;
          }
        }
      }

      const won = landed.id === this._pickedSector;
      if (won) {
        const mercMult = gs.getMercoldiMultiplier();
        const effortMult = gs.getEffortMultiplier();
        const payout = Math.round(bet * landed.mult * mercMult * effortMult);
        gs.addChips(payout);
        gs.recordGamblingOutcome(true);
        gs.recordMercoldiWinIfActive();
        gs.emitSound(landed.id === 'bero' ? 'jackpot' : 'win');
        if (landed.id === 'bero') gs.emitConfetti();
        this._rouletteResult = {
          won: true,
          landed,
          text:
            landed.id === 'bero'
              ? `${pityActive ? '🍀 PERK ATTIVO! ' : ''}COLPACCIO DA SOGNO DEL BERÒ (10x${mercMult > 1 ? ' × 1.25 Mercoldì!' : ''})! Hai vinto +${payout.toLocaleString('it-IT')} €!`
              : `${pityActive ? '🍀 PERK ATTIVO! ' : ''}Preso${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}! Hai incassato +${payout.toLocaleString('it-IT')} €!`,
        };
      } else {
        gs.recordGamblingOutcome(false);
        gs.emitSound('loss');
        this._rouletteResult = {
          won: false,
          landed,
          text: 'Niente da fare stavolta, gira ancora!',
        };
      }
      gs.advanceClock(15);
      this.render();
    });
  }

  _renderBlackjack() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;
    const sleepy = gs.isSleepyTime();

    const renderCards = (cards, hideSecond = false) =>
      cards
        .map((c, idx) =>
          hideSecond && idx === 1
            ? `<span class="bj-card hidden-card">🂠</span>`
            : `<span class="bj-card ${c.red ? 'red' : ''}">${c.label}</span>`
        )
        .join('');

    let bjBody = '';
    if (!this._bj && sleepy) {
      bjBody = this._sleepyCardHtml();
    } else if (!this._bj) {
      const stakesHtml = STAKES.map(
        (amt) =>
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt ? 'disabled' : ''}>${amt} €</button>`
      ).join('');
      bjBody = `
        <div class="morning-subcard">
          Sfida <strong>La Friggitora</strong> a 21! Puntata massima <strong>${MAX_BLACKJACK_BET} €</strong> · ogni mano fa passare <strong>+15 min</strong>.
        </div>
        <div class="stake-section">
          <div class="stake-header">
            <span>Puntata mano: <strong>${validStake} €</strong></span>
            <span>Max: ${MAX_BLACKJACK_BET} €</span>
          </div>
          <div class="stake-row">
            ${stakesHtml}
            <button type="button" class="stake-btn" data-action="stake" data-amt="max" ${gs.money <= 0 ? 'disabled' : ''}>MAX</button>
          </div>
          <button type="button" class="btn-primary" data-action="bj-deal" ${validStake > 0 ? '' : 'disabled'}>
            🃏 Dai le Carte (+15 min)
          </button>
        </div>
      `;
    } else {
      const bj = this._bj;
      const pScore = scoreHand(bj.player);
      const dScore = bj.done ? scoreHand(bj.dealer) : bj.dealer[0].val;

      bjBody = `
        <div class="bj-table">
          <div class="bj-hand">
            <div class="bj-label">👩 La Friggitora (${bj.done ? dScore : `${dScore} + ?`})</div>
            <div class="bj-cards">${renderCards(bj.dealer, !bj.done)}</div>
          </div>
          <div class="bj-hand">
            <div class="bj-label">🛋️ Berò (${pScore}) · Puntata ${bj.bet} €</div>
            <div class="bj-cards">${renderCards(bj.player, false)}</div>
          </div>
        </div>
        ${
          bj.done
            ? `
              <div class="result-banner ${bj.tone}">
                <div class="result-title">${bj.resultTitle}</div>
                <div class="result-quote">${bj.resultMsg}</div>
              </div>
              ${
                sleepy
                  ? `<button type="button" class="btn-primary" data-action="sleep">🌙 Sono le ${gs.clockText}! Vai a Dormire</button>`
                  : `<button type="button" class="btn-primary" data-action="bj-reset">🔁 Nuova Mano</button>`
              }
            `
            : `
              <div class="jeep-actions">
                <button type="button" class="btn-primary" data-action="bj-hit">➕ Carta</button>
                <button type="button" class="btn-secondary" data-action="bj-stand">✋ Stai</button>
              </div>
              ${
                bj.player.length === 2 && gs.canAfford(bj.bet)
                  ? `<button type="button" class="btn-secondary" data-action="bj-double">⚡ Raddoppia (+${bj.bet} €)</button>`
                  : ''
              }
            `
        }
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${MAX_BLACKJACK_BET} € · +15 min/mano${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${gs.shouldTriggerPityWin() ? ' · 🍀 VITTORIA GARANTITA!' : ''}</div>
            <h2 class="modal-title">🃏 Blackjack del Divano</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab" data-action="switch" data-game="roulette"><span>🎡 Roulette</span></button>
          <button type="button" class="meal-tab active" data-action="switch" data-game="blackjack"><span>🃏 Blackjack</span></button>
        </div>

        <div class="modal-body">${bjBody}</div>
      </div>
    `;

    this._bindCommon();

    this.root.querySelector('[data-action="bj-deal"]')?.addEventListener('click', () => {
      if (gs.isJuventusMatchActive()) {
        gs.notifyJuveBlock();
        return;
      }
      if (gs.isSleepyTime()) {
        this.render();
        return;
      }
      const bet = this._validStake();
      if (bet <= 0 || !gs.spendChips(bet)) return;
      gs.emitSound('click');
      const pityActive = gs.shouldTriggerPityWin();
      const player = pityActive
        ? [
            { label: 'A♠', val: 11, red: false },
            { label: 'K♥', val: 10, red: true },
          ]
        : [drawCard(), drawCard()];
      const dealer = pityActive
        ? [
            { label: '9♣', val: 9, red: false },
            { label: '8♦', val: 8, red: true },
          ]
        : [drawCard(), drawCard()];
      if (pityActive) gs.consumePityWin();
      this._bj = { bet, player, dealer, done: false, pityActive };
      if (scoreHand(player) === 21) {
        this._finishBlackjack(true);
      }
      this.render();
    });

    this.root.querySelector('[data-action="bj-hit"]')?.addEventListener('click', () => {
      if (!this._bj || this._bj.done) return;
      gs.emitSound('click');
      this._bj.player.push(drawCard());
      if (scoreHand(this._bj.player) >= 21) {
        this._finishBlackjack(false);
      }
      this.render();
    });

    this.root.querySelector('[data-action="bj-stand"]')?.addEventListener('click', () => {
      if (!this._bj || this._bj.done) return;
      this._finishBlackjack(false);
      this.render();
    });

    this.root.querySelector('[data-action="bj-double"]')?.addEventListener('click', () => {
      if (!this._bj || this._bj.done || !gs.spendChips(this._bj.bet)) return;
      this._bj.bet *= 2;
      this._bj.player.push(drawCard());
      this._finishBlackjack(false);
      this.render();
    });

    this.root.querySelector('[data-action="bj-reset"]')?.addEventListener('click', () => {
      this._bj = null;
      this.render();
    });
  }

  _finishBlackjack(isNatural) {
    const bj = this._bj;
    const gs = this.gameState;
    bj.done = true;

    const pScore = scoreHand(bj.player);
    if (pScore > 21) {
      bj.tone = 'loss';
      bj.resultTitle = '💥 SBALLATO!';
      bj.resultMsg = `Hai fatto ${pScore}. La Friggitora raccoglie il piatto!`;
      gs.recordGamblingOutcome(false);
      gs.emitSound('loss');
      gs.advanceClock(15);
      return;
    }

    while (scoreHand(bj.dealer) < 17) {
      bj.dealer.push(drawCard());
    }
    const dScore = scoreHand(bj.dealer);

    const mercMult = gs.getMercoldiMultiplier();
    const effortMult = gs.getEffortMultiplier();
    if (isNatural && dScore !== 21) {
      const payout = Math.round(bj.bet * 2.5 * mercMult * effortMult);
      gs.addChips(payout);
      gs.recordGamblingOutcome(true);
      gs.recordMercoldiWinIfActive();
      bj.tone = 'win';
      bj.resultTitle = `${bj.pityActive ? '🍀 ' : ''}🌟 BLACKJACK! +${payout} €`;
      bj.resultMsg = `${bj.pityActive ? 'Perk Pietà della Dea Bendata! ' : ''}21 secco${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}! Berò esulta sul divano!`;
      gs.emitSound('jackpot');
      gs.emitConfetti();
    } else if (dScore > 21 || pScore > dScore) {
      const payout = Math.round(bj.bet * 2 * mercMult * effortMult);
      gs.addChips(payout);
      gs.recordGamblingOutcome(true);
      gs.recordMercoldiWinIfActive();
      bj.tone = 'win';
      bj.resultTitle = `🎉 HAI VINTO! +${payout} €`;
      bj.resultMsg = `Berò ${pScore} vs La Friggitora ${dScore}${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}.`;
      gs.emitSound('win');
    } else if (pScore === dScore) {
      gs.addChips(bj.bet);
      gs.markGameplayAction();
      bj.tone = 'info';
      bj.resultTitle = '🤝 PAREGGIO (Push)';
      bj.resultMsg = `Entrambi a ${pScore}: puntata restituita (${bj.bet} €).`;
      gs.emitSound('click');
    } else {
      bj.tone = 'loss';
      bj.resultTitle = '👩 Vince La Friggitora!';
      bj.resultMsg = `La Friggitora fa ${dScore} contro il tuo ${pScore}.`;
      gs.recordGamblingOutcome(false);
      gs.emitSound('loss');
    }
    gs.advanceClock(15);
  }

  _bindCommon() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="sleep"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onSleep?.();
    });
    this.root.querySelectorAll('[data-action="switch"]').forEach((b) =>
      b.addEventListener('click', () => {
        this.gameType = b.dataset.game;
        this._rouletteResult = null;
        this._bj = null;
        this.render();
      })
    );
    this.root.querySelectorAll('[data-action="stake"]').forEach((b) =>
      b.addEventListener('click', () => {
        const val = b.dataset.amt;
        this.stake =
          val === 'max'
            ? Math.min(this.gameState.money, this._maxCap())
            : Number.parseInt(val, 10);
        this.render();
      })
    );
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

const STAKES = [10, 25, 50, 100];

const ROULETTE_SECTORS = [
  { id: 'primo', label: '🍝 Primo', mult: 3.5, weight: 23 },
  { id: 'secondo', label: '🍗 Secondo', mult: 3.5, weight: 23 },
  { id: 'fritto', label: '🍳 Fritto', mult: 3.5, weight: 23 },
  { id: 'forno', label: '🧀 Al Forno', mult: 3.5, weight: 23 },
  { id: 'bero', label: '⭐ Sogno del Berò (Jackpot!)', mult: 15, weight: 8 },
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
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.gameType = 'roulette'; // 'roulette' | 'blackjack'
    this.stake = 25;

    // Roulette state
    this._pickedSector = 'bero';
    this._rouletteResult = null;

    // Blackjack state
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

  _validStake() {
    if (this.gameState.money <= 0) return 0;
    return Math.max(1, Math.min(this.stake, this.gameState.money));
  }

  render() {
    if (!this.isOpen || !this.root) return;
    if (this.gameType === 'roulette') this._renderRoulette();
    else this._renderBlackjack();
  }

  _renderRoulette() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;

    const sectorsHtml = ROULETTE_SECTORS.map(
      (s) => `
        <button type="button" class="dish-card ${this._pickedSector === s.id ? 'selected' : ''}" data-action="pick-sec" data-id="${s.id}">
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
            <div class="modal-kicker">Tavolo Casinò · Bonus +${gs.getPassiveBonusPct()}%</div>
            <h2 class="modal-title">🎡 Roulette della Friggitora</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong></div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab active" data-action="switch" data-game="roulette"><span>🎡 Roulette</span></button>
          <button type="button" class="meal-tab" data-action="switch" data-game="blackjack"><span>🃏 Blackjack</span></button>
        </div>

        <div class="modal-body">
          ${resHtml}
          <div class="dish-list">${sectorsHtml}</div>
          <div class="stake-section">
            <div class="stake-header"><span>Puntata: <strong>${validStake} €</strong></span></div>
            <div class="stake-row">
              ${stakesHtml}
              <button type="button" class="stake-btn ${validStake === gs.money && validStake > 0 ? 'active' : ''}" data-action="stake" data-amt="all" ${gs.money <= 0 ? 'disabled' : ''}>ALL-IN</button>
            </div>
            <button type="button" class="btn-primary" data-action="spin" ${validStake > 0 ? '' : 'disabled'}>
              🎡 Gira la Ruota!
            </button>
          </div>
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
      const bet = this._validStake();
      if (bet <= 0 || !gs.spendChips(bet)) return;

      const totalW = ROULETTE_SECTORS.reduce((acc, s) => acc + s.weight, 0);
      let roll = Math.random() * totalW;
      let landed = ROULETTE_SECTORS[0];
      for (const s of ROULETTE_SECTORS) {
        roll -= s.weight;
        if (roll <= 0) {
          landed = s;
          break;
        }
      }

      const won = landed.id === this._pickedSector;
      if (won) {
        const payout = Math.round(bet * landed.mult * gs.getPassiveMultiplier());
        gs.addChips(payout);
        gs.emitSound(landed.id === 'bero' ? 'jackpot' : 'win');
        gs.emitConfetti();
        this._rouletteResult = {
          won: true,
          landed,
          text:
            landed.id === 'bero'
              ? `COLPACCIO DA SOGNO DEL BERÒ! Hai vinto +${payout.toLocaleString('it-IT')} €!`
              : `Preso! Hai incassato +${payout.toLocaleString('it-IT')} €!`,
        };
      } else {
        gs.emitSound('loss');
        this._rouletteResult = {
          won: false,
          landed,
          text: 'Niente da fare stavolta, gira ancora!',
        };
      }
      this.render();
    });
  }

  _renderBlackjack() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;

    const renderCards = (cards, hideSecond = false) =>
      cards
        .map((c, idx) =>
          hideSecond && idx === 1
            ? `<span class="bj-card hidden-card">🂠</span>`
            : `<span class="bj-card ${c.red ? 'red' : ''}">${c.label}</span>`
        )
        .join('');

    let bjBody = '';
    if (!this._bj) {
      const stakesHtml = STAKES.map(
        (amt) =>
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt ? 'disabled' : ''}>${amt} €</button>`
      ).join('');
      bjBody = `
        <div class="morning-subcard">
          Sfida <strong>La Friggitora</strong> a 21! Avvicinati a 21 senza sballare. Blackjack naturale paga <strong>2.5x</strong>!
        </div>
        <div class="stake-section">
          <div class="stake-header"><span>Puntata mano: <strong>${validStake} €</strong></span></div>
          <div class="stake-row">
            ${stakesHtml}
            <button type="button" class="stake-btn" data-action="stake" data-amt="all" ${gs.money <= 0 ? 'disabled' : ''}>ALL-IN</button>
          </div>
          <button type="button" class="btn-primary" data-action="bj-deal" ${validStake > 0 ? '' : 'disabled'}>
            🃏 Dai le Carte!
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
              <button type="button" class="btn-primary" data-action="bj-reset">🔁 Nuova Mano</button>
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
            <div class="modal-kicker">Tavolo Casinò · 21</div>
            <h2 class="modal-title">🃏 Blackjack del Divano</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong></div>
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
      const bet = this._validStake();
      if (bet <= 0 || !gs.spendChips(bet)) return;
      gs.emitSound('click');
      const player = [drawCard(), drawCard()];
      const dealer = [drawCard(), drawCard()];
      this._bj = { bet, player, dealer, done: false };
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
      gs.emitSound('loss');
      return;
    }

    while (scoreHand(bj.dealer) < 17) {
      bj.dealer.push(drawCard());
    }
    const dScore = scoreHand(bj.dealer);

    if (isNatural && dScore !== 21) {
      const payout = Math.round(bj.bet * 2.5);
      gs.addChips(payout);
      bj.tone = 'win';
      bj.resultTitle = `🌟 BLACKJACK! +${payout} €`;
      bj.resultMsg = '21 secco! Berò esulta sul divano!';
      gs.emitSound('jackpot');
      gs.emitConfetti();
    } else if (dScore > 21 || pScore > dScore) {
      const payout = bj.bet * 2;
      gs.addChips(payout);
      bj.tone = 'win';
      bj.resultTitle = `🎉 HAI VINTO! +${payout} €`;
      bj.resultMsg = `Berò ${pScore} vs La Friggitora ${dScore}.`;
      gs.emitSound('win');
    } else if (pScore === dScore) {
      gs.addChips(bj.bet);
      bj.tone = 'info';
      bj.resultTitle = '🤝 PAREGGIO (Push)';
      bj.resultMsg = `Entrambi a ${pScore}: puntata restituita (${bj.bet} €).`;
      gs.emitSound('click');
    } else {
      bj.tone = 'loss';
      bj.resultTitle = '👩 Vince La Friggitora!';
      bj.resultMsg = `La Friggitora fa ${dScore} contro il tuo ${pScore}.`;
      gs.emitSound('loss');
    }
  }

  _bindCommon() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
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
        this.stake = val === 'all' ? this.gameState.money : Number.parseInt(val, 10);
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

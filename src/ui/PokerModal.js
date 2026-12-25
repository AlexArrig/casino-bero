import { evaluateBestHand, PokerEngine } from '../game/PokerEngine.js';

const TABLE_TIERS = [
  { id: 'amici', name: 'Tavolo Amici', buyIn: 100, sb: 5, bb: 10 },
  { id: 'serra', name: 'Tavolo della Serra', buyIn: 250, sb: 10, bb: 20 },
  { id: 'vip', name: 'Tavolo VIP Friggitora', buyIn: 500, sb: 25, bb: 50 },
];

function renderCardMini(card, faceDown = false) {
  if (faceDown) {
    return `<span class="pk-mini-card back">🂠</span>`;
  }
  return `<span class="pk-mini-card ${card.red ? 'red' : ''}">${card.label}</span>`;
}

function renderCardLarge(card) {
  if (!card) {
    return `<span class="pk-card empty"></span>`;
  }
  return `<span class="pk-card ${card.red ? 'red' : ''}">${card.label}</span>`;
}

export class PokerModal {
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
    this.engine = null;
    this._botTimer = null;
    this._celebratedHand = false;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open() {
    this._clearBotTimer();
    this.engine = null;
    this._celebratedHand = false;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this._clearBotTimer();
    // Restituisci sempre al saldo del Berò lo stack rimasto al tavolo!
    if (this.engine) {
      const remaining = this.engine.getHuman().stack;
      if (remaining > 0) {
        this.gameState.addChips(remaining);
        this.gameState.notify(`♠️ Incassati ${remaining.toLocaleString('it-IT')} € dal tavolo da Poker!`, 'info');
      }
      this.engine = null;
    }
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _clearBotTimer() {
    if (this._botTimer) {
      clearTimeout(this._botTimer);
      this._botTimer = null;
    }
  }

  _sitDown(buyIn, sb, bb) {
    const actualBuyIn = Math.min(buyIn, this.gameState.money);
    if (actualBuyIn < bb) {
      this.gameState.notify(`Ti servono almeno ${bb} € per sederti a questo tavolo!`, 'error');
      return;
    }
    if (!this.gameState.spendChips(actualBuyIn)) return;

    this.engine = new PokerEngine({ buyIn: actualBuyIn, smallBlind: sb, bigBlind: bb });
    this._startHand();
  }

  _startHand() {
    if (!this.engine) return;
    if (this.gameState.isSleepyTime()) {
      this.render();
      return;
    }
    this._clearBotTimer();
    this._celebratedHand = false;
    this.engine.startNewHand();
    this.gameState.emitSound('click');
    this.render();
    this._scheduleBotsIfNeeded();
  }

  _scheduleBotsIfNeeded() {
    this._clearBotTimer();
    if (!this.isOpen || !this.engine) return;

    if (this.engine.handOver) {
      if (!this._celebratedHand) {
        this._celebratedHand = true;
        this.gameState.advanceClock(20);
        if (this.engine.winners.includes(0)) {
          this.gameState.emitSound(this.engine.pot >= this.engine.bigBlind * 12 ? 'jackpot' : 'win');
          this.gameState.emitConfetti();
        } else {
          this.gameState.emitSound('loss');
        }
        this.render();
      }
      return;
    }

    if (!this.engine.isHumanTurn()) {
      this._botTimer = setTimeout(() => {
        if (!this.isOpen || !this.engine) return;
        this.engine.stepBotAction();
        this.gameState.emitSound('click');
        this.render();
        this._scheduleBotsIfNeeded();
      }, 480);
    }
  }

  render() {
    if (!this.isOpen || !this.root) return;

    if (!this.engine) {
      this._renderLobby();
      return;
    }
    this._renderTable();
  }

  _renderLobby() {
    const money = this.gameState.money;
    const sleepy = this.gameState.isSleepyTime();
    if (sleepy) {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">⏰ ${this.gameState.clockText} · Limite sonno ${this.gameState.getBedtimeLabel()}</div>
              <h2 class="modal-title">♠️ Poker del Berò</h2>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="result-banner loss">
              <div class="result-title">😴 Troppo tardi per una partita!</div>
              <div class="result-quote">Il Polpo e La Friggitora hanno già messo via le fiches. Vai a dormire e torna domani!</div>
            </div>
            <button type="button" class="btn-primary" data-action="close">Chiudi e Vai a Letto</button>
          </div>
        </div>
      `;
      this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
        b.addEventListener('click', () => this.close())
      );
      return;
    }
    const tiersHtml = TABLE_TIERS.map((t) => {
      const canJoin = money >= t.buyIn;
      return `
        <button type="button" class="decision-card ${canJoin ? 'giaguaro' : ''}" data-join="${t.id}" ${canJoin ? '' : 'disabled'}>
          <div class="decision-head">
            <span>♠️ ${t.name}</span>
            <span class="decision-tag">Buy-in ${t.buyIn} €</span>
          </div>
          <div class="decision-desc">
            Blinds ${t.sb}/${t.bb} € · 6 giocatori: <strong>🐙 Il Polpo</strong>, <strong>👩 La Friggitora</strong>, 🚜 Il Capo, 🥖 Il Fornaio e ☕ Il Barista!
          </div>
        </button>
      `;
    }).join('');

    const lowStackBtn =
      money >= 20 && money < 100
        ? `
          <button type="button" class="decision-card work" data-join="custom-all">
            <div class="decision-head">
              <span>♠️ Entra con tutto lo stack (${money} €)</span>
              <span class="decision-tag">Blinds 2/5 €</span>
            </div>
            <div class="decision-desc">Tavolo micro per sfidare subito Il Polpo e La Friggitora!</div>
          </button>
        `
        : '';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">No-Limit Texas Hold'em · 6-Max</div>
            <h2 class="modal-title">♠️ Poker del Berò</h2>
            <div class="modal-sub">Saldo disponibile: <strong>${money.toLocaleString('it-IT')} €</strong></div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">
          <div class="morning-subcard">
            Siediti al tavolo da 6 contro <strong>🐙 Il Polpo</strong> (bluffatore), <strong>👩 La Friggitora</strong> (solidissima) e gli altri! Quando ti alzi, le tue fiches tornano subito nel tuo saldo.
          </div>
          <div class="decision-stack">
            ${tiersHtml}
            ${lowStackBtn}
          </div>
          ${
            money < 20
              ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Paghetta della Mamma (+50 €)</button>`
              : ''
          }
        </div>
      </div>
    `;

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="allowance"]')?.addEventListener('click', () => {
      this.gameState.refillEmergencyChips();
      this.render();
    });
    this.root.querySelectorAll('[data-join]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.join;
        if (id === 'custom-all') {
          this._sitDown(this.gameState.money, 2, 5);
          return;
        }
        const tier = TABLE_TIERS.find((t) => t.id === id);
        if (tier) this._sitDown(tier.buyIn, tier.sb, tier.bb);
      });
    });
  }

  _renderTable() {
    const eng = this.engine;
    const hero = eng.getHuman();
    const bots = eng.players.slice(1);
    const showBotsCards = eng.street === 'SHOWDOWN';

    const botsHtml = bots
      .map((b) => {
        const isTurn = !eng.handOver && eng.activeIndex === b.index;
        const isWinner = eng.winners.includes(b.index);
        const isDealer = eng.dealerIndex === b.index;
        const reveal = showBotsCards && !b.folded && b.cards.length === 2;

        return `
          <div class="pk-seat ${isTurn ? 'active-turn' : ''} ${b.folded ? 'folded' : ''} ${isWinner ? 'winner' : ''}">
            <div class="pk-seat-top">
              <span class="pk-seat-name">${b.icon} ${b.name}</span>
              ${isDealer ? '<span class="pk-dealer">D</span>' : ''}
            </div>
            <div class="pk-seat-stack">${b.stack} €</div>
            <div class="pk-seat-cards">
              ${
                b.cards.length === 2 && !b.folded
                  ? renderCardMini(b.cards[0], !reveal) + renderCardMini(b.cards[1], !reveal)
                  : '<span class="pk-folded-txt">FOLD</span>'
              }
            </div>
            ${b.lastAction ? `<div class="pk-action-tag">${b.lastAction}</div>` : ''}
          </div>
        `;
      })
      .join('');

    const boardSlots = [];
    for (let i = 0; i < 5; i += 1) {
      boardSlots.push(renderCardLarge(eng.community[i] || null));
    }

    const heroCards = hero.cards;
    const heroEval =
      heroCards.length === 2 ? evaluateBestHand([...heroCards, ...eng.community]) : null;
    const toCall = eng.getCallAmount(hero);
    const minRaiseTo = eng.currentBet + eng.minRaise;
    const halfPotRaise = Math.max(minRaiseTo, eng.currentBet + Math.round(eng.pot * 0.5));
    const potRaise = Math.max(minRaiseTo, eng.currentBet + eng.pot);
    const maxRaiseTo = hero.betThisStreet + hero.stack;
    const canRaise = eng.isHumanTurn() && hero.stack > toCall;

    let controlsHtml = '';
    const sleepy = this.gameState.isSleepyTime();
    if (eng.handOver) {
      controlsHtml = `
        ${
          sleepy
            ? `<div class="result-banner loss"><div class="result-quote">😴 Sono le ${this.gameState.clockText}! Il Berò ha sonno: incassa e vai a letto!</div></div>`
            : ''
        }
        <div class="jeep-actions">
          <button type="button" class="btn-primary" data-action="next-hand" ${hero.stack > 0 && !sleepy ? '' : 'disabled'}>
            🃏 Prossima Mano (+20m)
          </button>
          <button type="button" class="btn-secondary" data-action="cashout">
            💶 Incassa (${hero.stack} €)
          </button>
        </div>
      `;
    } else if (eng.isHumanTurn()) {
      controlsHtml = `
        <div class="pk-controls">
          <div class="pk-main-actions">
            <button type="button" class="btn-danger" data-action="fold">❌ Fold</button>
            <button type="button" class="btn-primary" data-action="call">
              ${toCall === 0 ? '✅ Check' : `📞 Call ${Math.min(toCall, hero.stack)} €`}
            </button>
          </div>
          ${
            canRaise
              ? `
                <div class="pk-raise-row">
                  <button type="button" class="stake-btn" data-raise="${Math.min(minRaiseTo, maxRaiseTo)}">Min ${Math.min(minRaiseTo, maxRaiseTo)}€</button>
                  <button type="button" class="stake-btn" data-raise="${Math.min(halfPotRaise, maxRaiseTo)}">½ Pot</button>
                  <button type="button" class="stake-btn" data-raise="${Math.min(potRaise, maxRaiseTo)}">Pot</button>
                  <button type="button" class="stake-btn active" data-raise="${maxRaiseTo}">🔥 ALL-IN</button>
                </div>
              `
              : ''
          }
        </div>
      `;
    } else {
      const thinking = eng.players[eng.activeIndex];
      controlsHtml = `
        <div class="pk-waiting">
          ⏳ Sta pensando ${thinking ? `${thinking.icon} ${thinking.name}` : '...'}
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet poker-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${this.gameState.clockText} · Texas Hold'em 6-Max · +20 min/mano</div>
            <h2 class="modal-title">♠️ Tavolo del Berò</h2>
          </div>
          <button type="button" class="modal-close" data-action="cashout" aria-label="Incassa ed esci">✕</button>
        </div>

        <div class="modal-body poker-body">
          <div class="pk-opponents">${botsHtml}</div>

          <div class="pk-felt">
            <div class="pk-felt-meta">
              <span class="pk-street">${eng.street}</span>
              <span class="pk-pot">💰 POT: ${eng.pot} €</span>
            </div>
            <div class="pk-board">${boardSlots.join('')}</div>
            <div class="pk-log">${eng.log}</div>
          </div>

          <div class="pk-hero ${eng.isHumanTurn() ? 'active-turn' : ''} ${eng.winners.includes(0) ? 'winner' : ''}">
            <div class="pk-hero-left">
              <div class="pk-hero-cards">
                ${heroCards.length === 2 ? renderCardLarge(heroCards[0]) + renderCardLarge(heroCards[1]) : ''}
              </div>
            </div>
            <div class="pk-hero-info">
              <div class="pk-seat-top">
                <strong>🛋️ Il Berò</strong>
                ${eng.dealerIndex === 0 ? '<span class="pk-dealer">D</span>' : ''}
              </div>
              <div class="pk-hero-stack">Stack: <strong>${hero.stack} €</strong>${hero.betThisStreet > 0 ? ` · Puntati ${hero.betThisStreet}€` : ''}</div>
              <div class="pk-hero-hand">${heroEval ? heroEval.name : ''}</div>
            </div>
          </div>

          ${controlsHtml}
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="cashout"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="next-hand"]')?.addEventListener('click', () => {
      this._startHand();
    });
    this.root.querySelector('[data-action="fold"]')?.addEventListener('click', () => {
      this.engine.applyAction(0, 'fold');
      this.gameState.emitSound('click');
      this.render();
      this._scheduleBotsIfNeeded();
    });
    this.root.querySelector('[data-action="call"]')?.addEventListener('click', () => {
      const callAmt = this.engine.getCallAmount(this.engine.getHuman());
      this.engine.applyAction(0, callAmt === 0 ? 'check' : 'call');
      this.gameState.emitSound('click');
      this.render();
      this._scheduleBotsIfNeeded();
    });
    this.root.querySelectorAll('[data-raise]').forEach((b) =>
      b.addEventListener('click', () => {
        const target = Number.parseInt(b.dataset.raise, 10);
        this.engine.applyAction(0, 'raise', target);
        this.gameState.emitSound('click');
        this.render();
        this._scheduleBotsIfNeeded();
      })
    );
  }

  dispose() {
    this._clearBotTimer();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

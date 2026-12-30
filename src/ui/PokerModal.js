import { pokerAutoDecision } from '../game/AutoBots.js';
import { evaluateBestHand, PokerEngine, ROYAL_POKER_BOTS } from '../game/PokerEngine.js';
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import { GAME_MINUTES, POKER_RULES, POKER_ROYAL, pokerBotShift, pokerLuckyEvery, pokerTables } from '../game/GameBalance.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, registerGameSheet, recordsHeaderButton, royalSwitchButton } from './GameSheetFit.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

const POKER_HAND_MINUTES = GAME_MINUTES.poker;

function splitRankSuit(card) {
  const suit = card.suit || card.label.slice(-1);
  const rankText = card.label.slice(0, card.label.length - suit.length);
  return { rankText, suit };
}

function renderPsCard(card, size = 'board', faceDown = false) {
  if (!card && !faceDown) {
    return `<div class="ps-card ${size} empty"></div>`;
  }
  if (faceDown) {
    return `<div class="ps-card ${size} back"><span class="ps-card-back-logo">♠</span></div>`;
  }
  const { rankText, suit } = splitRankSuit(card);
  const colorCls = card.red ? 'red' : 'black';
  return `
    <div class="ps-card ${size} ${colorCls}">
      <span class="ps-card-corner">${rankText}<small>${suit}</small></span>
      <span class="ps-card-pip">${suit}</span>
    </div>
  `;
}

function actionBadgeClass(actionText) {
  const txt = String(actionText || '').toUpperCase();
  if (txt.includes('FOLD')) return 'act-fold';
  if (txt.includes('ALL-IN')) return 'act-allin';
  if (txt.includes('RAISE') || txt.includes('BET')) return 'act-raise';
  if (txt.includes('CALL') || txt.includes('CHECK')) return 'act-call';
  return 'act-blind';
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
    this._raiseSliderVal = 0;
    this._showRecords = false;
    this._sessionBuyIn = 0;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
  }

  open({ royal = false } = {}) {
    this._clearBotTimer();
    // Tavolo del Re (v5.48.0): 9 posti, buy-in alto, Mano fortunata più frequente.
    this.royal = Boolean(royal) && this.gameState.isCapoActive?.();
    this.engine = null;
    this._celebratedHand = false;
    this._raiseSliderVal = 0;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this._clearBotTimer();
    // Restituisci sempre al saldo del Berò lo stack rimasto al tavolo!
    if (this.engine) {
      const remaining = this.engine.getHuman().stack;
      // Per il rank si contano le mani (sotto), non la sessione.
      this.gameState.recordLedger('poker', { spent: this._sessionBuyIn || 0, won: remaining, play: true, rankPlays: 0 });
      this._sessionBuyIn = 0;
      if (remaining > 0) {
        this.gameState.addChips(remaining);
        this.gameState.notify(
          `♠️ Incassati ${formatNum(remaining)} € dal tavolo da Poker!`,
          'info'
        );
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
      this.gameState.notify(`Ti servono almeno ${formatNum(bb)} € per sederti a questo tavolo!`, 'error');
      return;
    }
    if (!this.gameState.spendChips(actualBuyIn)) return;

    this.engine = new PokerEngine({
      buyIn: actualBuyIn,
      smallBlind: sb,
      bigBlind: bb,
      botShift: pokerBotShift(this.gameState.getGameRank('poker')),
      luckyEvery: Math.max(4, Math.round(pokerLuckyEvery(this.gameState.getGameRank('poker')) * (this.royal ? POKER_ROYAL.luckFactor : 1))),
      handsSinceLucky: this.gameState.pokerLuckHands || 0,
      extraBots: this.royal ? ROYAL_POKER_BOTS : [],
      withCocco: Boolean(this.gameState.isCoccoInHouse?.()),
    });
    if (this.royal) this.gameState.trackCapoRoyal?.('poker');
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
    this._raiseSliderVal = 0;
    this._handStartStack = this.engine.getHuman().stack; // v5.63.0: per il livello della vincita
    this.engine.startNewHand();
    this.gameState.pokerLuckHands = this.engine.handsSinceLucky;
    this.gameState.emitSound('click');
    this.render();
    this._scheduleBotsIfNeeded();
  }

  // --- 🤖 Gioco automatico (v5.62.0): il giocatore medio del simulatore ------------------
  autoKind() {
    return 'auto';
  }

  /** Tavoli della lobby (v5.62.1: l'autoplay si accende già nella lobby e ti siede al tavolo scelto). */
  autoTables() {
    const money = this.gameState.money;
    return this.royal ? [this._royalTable(money)] : pokerTables(this.gameState.getGameBetPresets(), money);
  }

  autoStake(tableIdx = 0) {
    if (this.engine) return Math.max(this.engine.bigBlind, Math.round(this.engine.buyIn / 10));
    const tables = this.autoTables();
    const t = tables[Math.max(0, Math.min(tables.length - 1, tableIdx || 0))];
    return t ? Math.max(t.bb, Math.round(t.buyIn / 10)) : 0;
  }

  _autoJoinBtn(tableIdx = 0) {
    const tables = this.autoTables();
    const t = tables[Math.max(0, Math.min(tables.length - 1, tableIdx || 0))];
    const btn = t && this.root?.querySelector(`[data-join="${t.id}"]`);
    return btn && !btn.disabled ? btn : null;
  }

  autoReady(tableIdx) {
    if (!this.engine) return Boolean(this._autoJoinBtn(tableIdx));
    if (!this.engine.handOver || !this._celebratedHand) return false;
    const btn = this.root?.querySelector('[data-action="next-hand"]');
    return Boolean(btn && !btn.disabled);
  }

  autoPlay(tableIdx) {
    const btn = this.engine ? this.root?.querySelector('[data-action="next-hand"]') : this._autoJoinBtn(tableIdx);
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    return Boolean(this.engine && (!this.engine.handOver || !this._celebratedHand));
  }

  autoStep() {
    const e = this.engine;
    if (!e || e.handOver || !e.isHumanTurn()) return;
    const p = e.getHuman();
    const [type, amount] = pokerAutoDecision(e, p, e.getCallAmount(p));
    if (!e.applyAction(0, type, amount)) e.applyAction(0, e.getCallAmount(p) === 0 ? 'check' : 'fold');
    this.gameState.emitSound('click');
    this.render();
    this._scheduleBotsIfNeeded();
  }

  /** Il Poker si gioca con le fiches sul tavolo: il risultato conta saldo + fiches. */
  autoWealth() {
    return (Number(this.gameState.money) || 0) + (this.engine ? this.engine.getHuman().stack : 0);
  }

  _scheduleBotsIfNeeded() {
    this._clearBotTimer();
    if (!this.isOpen || !this.engine) return;

    if (this.engine.handOver) {
      if (!this._celebratedHand) {
        this._celebratedHand = true;
        this.gameState.advanceClock(POKER_HAND_MINUTES);
        this.gameState.addGameRankXp('poker', 1);
        this.gameState.recordActivityCategory('casino');
        this.gameState.addNpcXp('polpo', 14);
        if (Number.isFinite(this._handStartStack)) {
          this.gameState.recordPokerHandResult(this.engine.getHuman().stack - this._handStartStack, this.engine.bigBlind);
        }
        if (this.engine.winners.includes(0)) {
          const potWon = Math.round(this.engine.pot / Math.max(1, this.engine.winners.length));
          if (potWon > 0) {
            this.gameState.submitRecord('poker', potWon, `Piatto al tavolo ${formatNum(this.engine.smallBlind)}/${formatNum(this.engine.bigBlind)}€`);
          }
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
      }, POKER_RULES.botDelayMs);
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
      const canNight = this.gameState.canPullAllNighter();
      this.root.innerHTML = `
        <div class="modal-sheet ps-lobby-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">⏰ ${this.gameState.clockText} · Limite sonno ${this.gameState.getBedtimeLabel()}</div>
              <h2 class="modal-title">♠️ BeròStars Hold'em</h2>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="result-banner loss">
              <div class="result-title">😴 Sono le ${this.gameState.clockText}!</div>
              <div class="result-quote">${canNight ? 'Puoi fare Nottata (⏱️ +3h fino alle 05:00) oppure andare a dormire!' : 'Il Polpo e La Friggitora hanno già messo via le fiches. Vai a dormire e torna domani!'}</div>
            </div>
            ${canNight ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>` : ''}
            <button type="button" class="${canNight ? 'btn-secondary' : 'btn-primary'}" data-action="close">Chiudi</button>
          </div>
        </div>
      `;
      fitGameSheet(this.root);
      this.root.querySelector('[data-action="allnighter"]')?.addEventListener('click', () => {
        if (this.gameState.startAllNighter().ok) this.render();
      });
      this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
        b.addEventListener('click', () => this.close())
      );
      return;
    }

    const tables = this.royal ? [this._royalTable(money)] : pokerTables(this.gameState.getGameBetPresets(), money);
    const tiersHtml = tables.map((t) => {
      const canJoin = money >= t.buyIn;
      return `
        <button type="button" class="decision-card ${canJoin ? 'giaguaro' : ''}" data-join="${t.id}" ${canJoin ? '' : 'disabled'}>
          <div class="decision-head">
            <span>♠️ ${t.name}</span>
            <span class="decision-tag">Buy-in ${formatNum(t.buyIn)} €</span>
          </div>
          <div class="decision-desc">Blinds ${formatNum(t.sb)}/${formatNum(t.bb)} € · ⏱️ +${POKER_HAND_MINUTES}m/mano</div>
        </button>
      `;
    }).join('');

    // Tavolo micro: blind sul tuo stack (20 big blind), come gli altri tavoli.
    const microBb = Math.max(2, Math.round(money / POKER_RULES.bigBlindsPerBuyIn));
    const microSb = Math.max(1, Math.floor(microBb / 2));
    const lowStackBtn =
      money >= 20 && money < tables[0].buyIn
        ? `
          <button type="button" class="decision-card work" data-join="custom-all">
            <div class="decision-head">
              <span>♠️ Entra con tutto lo stack (${formatNum(money)} €)</span>
              <span class="decision-tag">Blinds ${formatNum(microSb)}/${formatNum(microBb)} €</span>
            </div>
            <div class="decision-desc">Tavolo micro (⏱️ +${POKER_HAND_MINUTES}m/mano) per sfidare subito Il Polpo e La Friggitora!</div>
          </button>
        `
        : '';

    this.root.innerHTML = `
      <div class="modal-sheet ps-lobby-sheet ${this._showRecords ? 'records-view' : ''}">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">No-Limit Texas Hold'em · ${this.royal ? '9 posti · 👑 Versione Reale del Capo' : '6-Max'} · ⏱️ +${POKER_HAND_MINUTES}m/mano</div>
            <h2 class="modal-title">${this.royal ? '👑 Tavolo del Re' : '♠️ BeròStars Poker'}</h2>
          </div>
          <div class="modal-header-actions">
            ${royalSwitchButton(this.gameState, 'poker', this.royal)}
            ${recordsHeaderButton('toggle-poker-records', this._showRecords)}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body">
          ${
            this._showRecords
              ? '<div data-ref="pokerRecordsMount"></div>'
              : `
          ${rankBadgeHtml(this.gameState, 'poker')}
          <div class="decision-stack">
            ${tiersHtml}
            ${lowStackBtn}
          </div>
          ${
            money < Math.max(20, Math.round(this.gameState.getMealBetPresets()[0] * 0.4))
              ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Paghetta della Mamma (+${formatNum(this.gameState.getMealBetPresets()[0])} €)</button>`
              : ''
          }
          ${this.royal ? '<div class="game-note">Tavolo da 9: ai soliti 5 si siedono <strong>👴 Il Consigliere</strong>, <strong>🕵️ L’Ispettore</strong> e <strong>🧑‍🌾 Dudu Uno</strong>. Al Tavolo del Re la Mano fortunata arriva più spesso.</div>' : ''}
          <div class="game-note" ${this.royal ? 'hidden' : ''}>Tavolo da 6 con <strong>🐙 Il Polpo</strong> (bluffatore), <strong>👩 La Friggitora</strong> (solidissima), 🚜 Il Capo, 🥖 Il Fornaio e ${this.gameState.isCoccoInHouse?.() ? '<strong>♠️ Il Cocco</strong> (ospite speciale!)' : '☕ Il Barista'}. Quando ti alzi, le fiches tornano nel saldo.</div>
          `
          }
        </div>
      </div>
    `;
    fitGameSheet(this.root);

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="toggle-poker-records"]')?.addEventListener('click', () => {
      this._showRecords = !this._showRecords;
      this.render();
    });
    if (this._showRecords) {
      const mount = this.root.querySelector('[data-ref="pokerRecordsMount"]');
      if (mount) mountGameRecordsCard(mount, 'poker', this.gameState);
    }
    this.root.querySelector('[data-action="allowance"]')?.addEventListener('click', () => {
      this.gameState.refillEmergencyChips();
      this.render();
    });
    this.root.querySelectorAll('[data-join]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.join;
        if (id === 'custom-all') {
          this._sessionBuyIn = this.gameState.money;
          const mbb = Math.max(2, Math.round(this.gameState.money / POKER_RULES.bigBlindsPerBuyIn));
          this._sitDown(this.gameState.money, Math.max(1, Math.floor(mbb / 2)), mbb);
          return;
        }
        const tier = (this.royal ? [this._royalTable(this.gameState.money)] : pokerTables(this.gameState.getGameBetPresets(), this.gameState.money)).find((t) => t.id === id);
        if (tier) {
          this._sessionBuyIn = tier.buyIn;
          this._sitDown(tier.buyIn, tier.sb, tier.bb);
        }
      });
    });
  }

  _royalTable(money) {
    const stake = this.gameState.getMaxRoyalBet();
    const share = Math.round((Math.max(0, money) * POKER_ROYAL.shareOfMoney) / 1000) * 1000;
    const buyIn = Math.max(stake * POKER_RULES.buyInPerStake, share);
    const bb = Math.max(2, Math.round(buyIn / POKER_RULES.bigBlindsPerBuyIn));
    return { id: 'royal', name: 'Tavolo del Re', stake, buyIn, bb, sb: Math.max(1, Math.floor(bb / 2)) };
  }

  _renderTable() {
    const eng = this.engine;
    const hero = eng.getHuman();
    const bots = eng.players.slice(1);
    const showBotsCards = eng.street === 'SHOWDOWN';

    // 5 Bot seduti attorno al tavolo ovale stile PokerStars (seat-1 .. seat-5)
    const botSeatsHtml = bots
      .map((b) => {
        const isTurn = !eng.handOver && eng.activeIndex === b.index;
        const isWinner = eng.winners.includes(b.index);
        const isDealer = eng.dealerIndex === b.index;
        const reveal = showBotsCards && !b.folded && b.cards.length === 2;

        const cardsHtml =
          b.cards.length === 2 && !b.folded
            ? `
              <div class="ps-seat-cards ${reveal ? 'revealed' : ''}">
                ${renderPsCard(b.cards[0], 'mini', !reveal)}
                ${renderPsCard(b.cards[1], 'mini', !reveal)}
              </div>
            `
            : '';

        const betChipHtml =
          b.betThisStreet > 0
            ? `<div class="ps-bet-chip"><span class="ps-chip-dot"></span>${formatNum(b.betThisStreet)} €</div>`
            : '';

        const dealerBtnHtml = isDealer ? `<div class="ps-dealer-btn">D</div>` : '';

        const showPolpoTell =
          b.id === 'polpo' &&
          !eng.handOver &&
          !b.folded &&
          Boolean(b.isBluffingNow) &&
          (this.gameState.getNpcLevel('polpo') >= 3 || Boolean(this.gameState.todayFlags?.friendFx?.coccoPolpoTell));
        const showMasterTell =
          !showPolpoTell &&
          !eng.handOver &&
          !b.folded &&
          Boolean(b.isBluffingNow) &&
          (b.tellRoll ?? 1) < 0.6 &&
          Boolean(this.gameState.hasMasterPerk?.('poker'));

        return `
          <div class="ps-seat seat-${b.index} ${isTurn ? 'is-turn' : ''} ${b.folded ? 'is-folded' : ''} ${isWinner ? 'is-winner' : ''}">
            ${cardsHtml}
            <div class="ps-pod">
              <div class="ps-avatar">${b.icon}</div>
              <div class="ps-pod-info">
                <div class="ps-pod-name">${b.name}</div>
                <div class="ps-pod-stack">${formatNum(b.stack)} €</div>
              </div>
            </div>
            ${
              b.lastAction
                ? `<div class="ps-action-pill ${actionBadgeClass(b.lastAction)}">${b.lastAction}</div>`
                : ''
            }
            ${showPolpoTell ? `<div class="ps-tell-pill">👁️ Sembra un bluff!</div>` : ''}
            ${showMasterTell ? `<div class="ps-tell-pill">🐙 Gli scappa un tic…</div>` : ''}
            ${isWinner && b.bestHandName ? `<div class="ps-win-hand">${b.bestHandName}</div>` : ''}
            ${betChipHtml}
            ${dealerBtnHtml}
          </div>
        `;
      })
      .join('');

    const boardSlots = [];
    for (let i = 0; i < 5; i += 1) {
      boardSlots.push(renderPsCard(eng.community[i] || null, 'board', false));
    }

    const heroCards = hero.cards;
    const heroEval =
      heroCards.length === 2 ? evaluateBestHand([...heroCards, ...eng.community]) : null;
    const heroIsTurn = eng.isHumanTurn();
    const heroIsWinner = eng.winners.includes(0);
    const heroIsDealer = eng.dealerIndex === 0;

    const toCall = eng.getCallAmount(hero);
    const maxRaiseTo = hero.betThisStreet + hero.stack;
    const minRaiseTo = Math.min(maxRaiseTo, eng.currentBet + eng.minRaise);
    const halfPotRaise = Math.min(
      maxRaiseTo,
      Math.max(minRaiseTo, eng.currentBet + Math.round(eng.pot * 0.5))
    );
    const threeQuarterPotRaise = Math.min(
      maxRaiseTo,
      Math.max(minRaiseTo, eng.currentBet + Math.round(eng.pot * 0.75))
    );
    const potRaise = Math.min(maxRaiseTo, Math.max(minRaiseTo, eng.currentBet + eng.pot));
    const canRaise = heroIsTurn && hero.stack > toCall;

    if (canRaise) {
      if (this._raiseSliderVal < minRaiseTo || this._raiseSliderVal > maxRaiseTo) {
        this._raiseSliderVal = minRaiseTo;
      }
    } else {
      this._raiseSliderVal = minRaiseTo;
    }

    const heroSeatHtml = `
      <div class="ps-seat seat-0 ${heroIsTurn ? 'is-turn' : ''} ${hero.folded ? 'is-folded' : ''} ${heroIsWinner ? 'is-winner' : ''}">
        ${
          hero.betThisStreet > 0
            ? `<div class="ps-bet-chip"><span class="ps-chip-dot hero"></span>${formatNum(hero.betThisStreet)} €</div>`
            : ''
        }
        ${heroIsDealer ? `<div class="ps-dealer-btn">D</div>` : ''}
        ${eng.luckyHand && eng.handOver && heroCards.length === 2 ? '<div class="ps-lucky-tag">🍀 Era una Mano fortunata!</div>' : ''}
        <div class="ps-hero-cards-fan">
          ${heroCards.length === 2 ? renderPsCard(heroCards[0], 'hero', false) + renderPsCard(heroCards[1], 'hero', false) : ''}
        </div>
        <div class="ps-pod hero-pod">
          <div class="ps-avatar hero">🛋️</div>
          <div class="ps-pod-info">
            <div class="ps-pod-name">Il Berò ${heroEval ? `<span class="ps-hand-strength">· ${heroEval.name}</span>` : ''}</div>
            <div class="ps-pod-stack">${formatNum(hero.stack)} €</div>
          </div>
        </div>
        ${
          hero.lastAction
            ? `<div class="ps-action-pill ${actionBadgeClass(hero.lastAction)}">${hero.lastAction}</div>`
            : ''
        }
      </div>
    `;

    let dockHtml = '';
    const sleepy = this.gameState.isSleepyTime();
    if (eng.handOver) {
      const canNight = sleepy && this.gameState.canPullAllNighter();
      dockHtml = `
        <div class="ps-dock ps-dock-over">
          ${
            sleepy
              ? `<div class="ps-sleepy-note">😴 Sono le ${this.gameState.clockText}! ${canNight ? 'Fai Nottata (⏱️ +3h) o vai a letto!' : 'Il Berò ha sonno: incassa e vai a letto!'}</div>`
              : ''
          }
          <div class="ps-over-actions">
            ${
              canNight
                ? `<button type="button" class="ps-btn ps-btn-raise" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h)</button>`
                : `<button type="button" class="ps-btn ps-btn-raise" data-action="next-hand" ${hero.stack > 0 && !sleepy ? '' : 'disabled'}>🃏 Prossima Mano (+${POKER_HAND_MINUTES}m)</button>`
            }
            <button type="button" class="ps-btn ps-btn-fold" data-action="cashout">
              💶 Incassa (${formatNum(hero.stack)} €)
            </button>
          </div>
        </div>
      `;
    } else if (heroIsTurn) {
      const raiseVerb = eng.currentBet === 0 ? 'BET' : 'RAISE';
      dockHtml = `
        <div class="ps-dock">
          ${
            canRaise
              ? `
                <div class="ps-sizing-bar">
                  <div class="ps-presets">
                    <button type="button" class="ps-preset-btn" data-preset="${minRaiseTo}">Min</button>
                    <button type="button" class="ps-preset-btn" data-preset="${halfPotRaise}">½ Pot</button>
                    <button type="button" class="ps-preset-btn" data-preset="${threeQuarterPotRaise}">¾ Pot</button>
                    <button type="button" class="ps-preset-btn" data-preset="${potRaise}">Pot</button>
                    <button type="button" class="ps-preset-btn allin" data-preset="${maxRaiseTo}">ALL-IN</button>
                  </div>
                  <div class="ps-slider-wrap">
                    <input
                      type="range"
                      class="ps-slider"
                      data-ref="raiseSlider"
                      min="${minRaiseTo}"
                      max="${maxRaiseTo}"
                      step="${Math.max(1, eng.smallBlind)}"
                      value="${this._raiseSliderVal}"
                    />
                    <span class="ps-slider-val" data-ref="raiseValLabel">${formatNum(this._raiseSliderVal)} €</span>
                  </div>
                </div>
              `
              : ''
          }
          <div class="ps-action-bar">
            <button type="button" class="ps-btn ps-btn-fold" data-action="fold">
              <span>FOLD</span>
            </button>
            <button type="button" class="ps-btn ps-btn-call" data-action="call">
              <span>${toCall === 0 ? 'CHECK' : `CALL ${formatNum(Math.min(toCall, hero.stack))} €`}</span>
            </button>
            ${
              canRaise
                ? `
                  <button type="button" class="ps-btn ps-btn-raise" data-action="raise-confirm" data-ref="raiseBtn">
                    <span>${this._raiseSliderVal >= maxRaiseTo ? 'ALL-IN' : `${raiseVerb} ${formatNum(this._raiseSliderVal)} €`}</span>
                  </button>
                `
                : ''
            }
          </div>
        </div>
      `;
    } else {
      const thinking = eng.players[eng.activeIndex];
      dockHtml = `
        <div class="ps-dock ps-dock-wait">
          <span class="ps-wait-dot"></span>
          <span>Sta decidendo <strong>${thinking ? `${thinking.icon} ${thinking.name}` : '...'}</strong></span>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet ps-sheet">
        <div class="ps-topbar">
          <div class="ps-topbar-left">
            <span class="ps-brand">♠️ BERÒSTARS</span>
            <span class="ps-meta-pill">Blinds ${formatNum(eng.smallBlind)}/${formatNum(eng.bigBlind)} €</span>
            <span class="ps-meta-pill">⏰ ${this.gameState.clockText} · +${POKER_HAND_MINUTES}m</span>
          </div>
          <button type="button" class="ps-leave-btn" data-action="cashout" aria-label="Incassa ed esci">
            💶 Alzati ✕
          </button>
        </div>

        <div class="ps-arena ${this.royal ? 'royal' : ''}">
          <div class="ps-table-rail">
            <div class="ps-table-felt">
              <div class="ps-bet-line"></div>
              <div class="ps-watermark">♠ BERÒSTARS · HOLD'EM ♠</div>

              <div class="ps-center">
                <div class="ps-pot-pill">
                  <span class="ps-pot-street">${eng.street}</span>
                  <span class="ps-pot-val">POT: <strong>${formatNum(eng.pot)} €</strong></span>
                </div>
                <div class="ps-board">${boardSlots.join('')}</div>
                <div class="ps-table-log">${eng.log}</div>
              </div>
            </div>
          </div>

          ${botSeatsHtml}
          ${heroSeatHtml}
        </div>

        ${dockHtml}
      </div>
    `;
    fitGameSheet(this.root);

    this.root.querySelectorAll('[data-action="cashout"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="allnighter"]')?.addEventListener('click', () => {
      if (this.gameState.startAllNighter().ok) this.render();
    });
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

    const raiseSlider = this.root.querySelector('[data-ref="raiseSlider"]');
    const raiseValLabel = this.root.querySelector('[data-ref="raiseValLabel"]');
    const raiseBtn = this.root.querySelector('[data-ref="raiseBtn"]');
    const raiseVerb = eng.currentBet === 0 ? 'BET' : 'RAISE';

    const syncSliderUi = (val) => {
      const clamped = Math.max(minRaiseTo, Math.min(maxRaiseTo, val));
      this._raiseSliderVal = clamped;
      if (raiseSlider) raiseSlider.value = String(clamped);
      if (raiseValLabel) raiseValLabel.textContent = `${formatNum(clamped)} €`;
      if (raiseBtn) {
        raiseBtn.innerHTML = `<span>${clamped >= maxRaiseTo ? 'ALL-IN' : `${raiseVerb} ${formatNum(clamped)} €`}</span>`;
      }
    };

    raiseSlider?.addEventListener('input', () => {
      syncSliderUi(Number.parseInt(raiseSlider.value, 10));
    });

    this.root.querySelectorAll('[data-preset]').forEach((b) =>
      b.addEventListener('click', () => {
        syncSliderUi(Number.parseInt(b.dataset.preset, 10));
      })
    );

    raiseBtn?.addEventListener('click', () => {
      this.engine.applyAction(0, 'raise', this._raiseSliderVal);
      this.gameState.emitSound('click');
      this.render();
      this._scheduleBotsIfNeeded();
    });
  }

  dispose() {
    this._clearBotTimer();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { GAME_MINUTES, SLOT_RULES, SLOT_SYMBOLS } from '../game/GameBalance.js';
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import { rankBadgeHtml } from './GameRankBadge.js';

const SLOT_STAKE_KEY = 'casino_bero_slot_stake_v2';

export class SlotModal {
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
    this.machine = null;
    this._savedStake = this._loadSavedStake();
    this.stake = this._savedStake ?? 25;
    this._reels = ['🍳', '🍗', '🥟'];
    this._spinning = false;
    this._spinInterval = null;
    this._spinTimeout = null;
    this._pendingRes = null;
    this._lastResult = null;
    this._viewMode = 'play';
  }

  _getPresets() {
    return this.gameState.getGameBetPresets();
  }

  _getMaxBet() {
    return this.gameState.getMaxGameBet();
  }

  _loadSavedStake() {
    try {
      const val = Number.parseInt(window.localStorage.getItem(SLOT_STAKE_KEY) || '', 10);
      return Number.isFinite(val) && val > 0 ? val : null;
    } catch {
      return null;
    }
  }

  _setStake(val) {
    this.stake = val;
    if (this._getPresets().includes(val)) {
      this._savedStake = val;
      try {
        window.localStorage.setItem(SLOT_STAKE_KEY, String(val));
      } catch {
        // ignore
      }
    }
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(slotMachine = null) {
    this._clearTimers();
    this.machine = slotMachine;
    this._spinning = false;
    this._pendingRes = null;
    this._lastResult = null;
    const presets = this._getPresets();
    this.stake = this.gameState.resolveDefaultStake(presets, this._savedStake);
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (this._spinning && this._pendingRes) {
      this._finishSpinNow(false);
    }
    this._clearTimers();
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _clearTimers() {
    if (this._spinInterval) {
      clearInterval(this._spinInterval);
      this._spinInterval = null;
    }
    if (this._spinTimeout) {
      clearTimeout(this._spinTimeout);
      this._spinTimeout = null;
    }
  }

  _validStake() {
    if (this.gameState.money <= 0) return 0;
    const presets = this._getPresets();
    const maxBet = this._getMaxBet();
    const clamped = Math.max(1, Math.min(this.stake, this.gameState.money, maxBet));
    if (presets.includes(clamped)) return clamped;
    if (this.gameState.money < presets[0]) return this.gameState.money;
    return this.gameState.resolveDefaultStake(presets, null);
  }

  _finishSpinNow(shouldRender = true) {
    this._clearTimers();
    const res = this._pendingRes;
    this._pendingRes = null;
    this._spinning = false;
    if (!res) return;

    this._reels = res.symbols.map((s) => s.label);
    this._lastResult = res;

    if (res.outcome === 'tris') {
      this.gameState.emitSound('jackpot');
      this.gameState.emitConfetti();
    } else if (res.outcome === 'pair') {
      this.gameState.emitSound('win');
    } else {
      this.gameState.emitSound('loss');
    }
    this.gameState.notify(res.message, res.outcome === 'loss' ? 'loss' : 'win');

    if (shouldRender && this.isOpen) {
      this.render();
    }
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;
    const sleepy = gs.isSleepyTime();
    const canNight = sleepy && gs.canPullAllNighter();
    const title = this.machine?.name || 'Slot della Friggitora';

    const presets = this._getPresets();
    const maxSlotBet = this._getMaxBet();
    const stakesHtml = presets
      .map(
        (amt) =>
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt || this._spinning ? 'disabled' : ''}>${amt.toLocaleString('it-IT')} €</button>`
      )
      .join('');
    const allInFallbackHtml =
      gs.money > 0 && gs.money < presets[0]
        ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin" ${this._spinning ? 'disabled' : ''}>ALL-IN (${gs.money} €)</button>`
        : '';

    const resHtml =
      this._lastResult && !this._spinning
        ? `
          <div class="result-banner ${this._lastResult.outcome === 'loss' ? 'loss' : 'win'}">
            <div class="result-title">
              ${
                this._lastResult.outcome === 'tris'
                  ? `🌟 TRIS! +${this._lastResult.payout.toLocaleString('it-IT')} €`
                  : this._lastResult.outcome === 'pair'
                    ? `🎉 COPPIA (${SLOT_RULES.pairMult}x)! +${this._lastResult.payout.toLocaleString('it-IT')} €`
                    : '😅 GIRO A VUOTO'
              }
            </div>
            <div class="result-quote">${this._lastResult.message}</div>
          </div>
        `
        : '';

    const paytableHtml = SLOT_SYMBOLS.map(
      (s) => `<span class="slot-pay-chip">${s.label}×3 = <strong>${s.payout3}x</strong></span>`
    ).join('');

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${maxSlotBet.toLocaleString('it-IT')} € · ⏱️ +${GAME_MINUTES.slots}m/giro${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${gs.dailyEvent?.id === 'slot_calde' ? ' · 🔥 SLOT CALDE +35%!' : ''}</div>
            <h2 class="modal-title">🎰 ${title}</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Coppia = <strong>${SLOT_RULES.pairMult}x</strong> · Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this._viewMode === 'play' ? 'active' : ''}" data-action="slot-view" data-mode="play" ${this._spinning ? 'disabled' : ''}><span>🎰 Gioca</span></button>
          <button type="button" class="meal-tab ${this._viewMode === 'records' ? 'active' : ''}" data-action="slot-view" data-mode="records" ${this._spinning ? 'disabled' : ''}><span>🏆 Record del Gruppo</span></button>
        </div>

        <div class="modal-body">
          ${rankBadgeHtml(gs, 'slots')}
          ${
            this._viewMode === 'records'
              ? '<div data-ref="slotRecordsMount"></div>'
              : `
          <div class="slot-stage ${this._spinning ? 'spinning' : ''} ${this._lastResult && this._lastResult.outcome !== 'loss' && !this._spinning ? 'won' : ''}">
            <div class="slot-reels-row">
              <div class="slot-reel-cell" data-ref="r0">${this._reels[0]}</div>
              <div class="slot-reel-cell" data-ref="r1">${this._reels[1]}</div>
              <div class="slot-reel-cell" data-ref="r2">${this._reels[2]}</div>
            </div>
            <div class="slot-paytable">
              ${paytableHtml}
              <span class="slot-pay-chip">Coppia = <strong>${SLOT_RULES.pairMult}x</strong></span>
            </div>
          </div>

          ${resHtml}

          ${
            sleepy && !this._spinning
              ? `
                <div class="result-banner loss">
                  <div class="result-title">😴 Sono le ${gs.clockText}! Il Berò ha sonno</div>
                  <div class="result-quote">${canNight ? 'Puoi tirare tardi fino alle 05:00 oppure andare a dormire...' : 'Macchinetta spenta per oggi: vai a dormire!'}</div>
                </div>
                ${canNight ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>` : ''}
                <button type="button" class="${canNight ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire → Giorno ${gs.dayNumber + 1}</button>
              `
              : `
                <div class="stake-section">
                  <div class="stake-header">
                    <span>Puntata: <strong>${validStake.toLocaleString('it-IT')} €</strong></span>
                    <span>Max: ${maxSlotBet.toLocaleString('it-IT')} €</span>
                  </div>
                  <div class="stake-row">
                    ${stakesHtml}
                    ${allInFallbackHtml}
                  </div>
                  ${
                    this._spinning
                      ? `<button type="button" class="btn-secondary roulette-skip-btn" data-action="skip">⏭️ Skip · Ferma Subito</button>`
                      : `<button type="button" class="btn-primary" data-action="spin" ${validStake > 0 ? '' : 'disabled'}>🎰 Tira la Leva (${validStake.toLocaleString('it-IT')} € · ⏱️ +${GAME_MINUTES.slots}m)</button>`
                  }
                </div>
              `
          }
          `
          }
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="slot-view"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinning) return;
        this._viewMode = b.dataset.mode === 'records' ? 'records' : 'play';
        this.render();
      })
    );
    if (this._viewMode === 'records') {
      const mount = this.root.querySelector('[data-ref="slotRecordsMount"]');
      if (mount) mountGameRecordsCard(mount, 'slots', this.gameState);
    }

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="allnighter"]')?.addEventListener('click', () => {
      if (this.gameState.startAllNighter().ok) this.render();
    });
    this.root.querySelector('[data-action="sleep"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onSleep?.();
    });
    this.root.querySelectorAll('[data-action="stake"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinning) return;
        const val = b.dataset.amt;
        const next =
          val === 'allin'
            ? Math.min(this.gameState.money, this._getMaxBet())
            : Number.parseInt(val, 10);
        this._setStake(next);
        this.render();
      })
    );
    this.root.querySelector('[data-action="skip"]')?.addEventListener('click', () => {
      if (!this._spinning) return;
      this._finishSpinNow(true);
    });
    this.root.querySelector('[data-action="spin"]')?.addEventListener('click', () => {
      if (this._spinning) return;
      const bet = this._validStake();
      const res = this.gameState.spinSlotMachine(bet);
      if (!res.ok) {
        if (res.message) this.gameState.notify(res.message, 'error');
        this.render();
        return;
      }

      // Anima anche i rulli 3D della macchinetta nella sala!
      this.machine?.triggerVisualSpin(res.reels, res.outcome !== 'loss');
      this._spinning = true;
      this._pendingRes = res;
      this._lastResult = null;
      this.gameState.emitSound('click');
      this.render();

      const r0 = this.root.querySelector('[data-ref="r0"]');
      const r1 = this.root.querySelector('[data-ref="r1"]');
      const r2 = this.root.querySelector('[data-ref="r2"]');
      const allLabels = SLOT_SYMBOLS.map((s) => s.label);
      let ticks = 0;

      this._spinInterval = setInterval(() => {
        ticks += 1;
        if (r0 && ticks < 8) r0.textContent = allLabels[Math.floor(Math.random() * allLabels.length)];
        else if (r0) r0.textContent = res.symbols[0].label;

        if (r1 && ticks < 12) r1.textContent = allLabels[Math.floor(Math.random() * allLabels.length)];
        else if (r1) r1.textContent = res.symbols[1].label;

        if (r2 && ticks < 16) r2.textContent = allLabels[Math.floor(Math.random() * allLabels.length)];
        else if (r2) r2.textContent = res.symbols[2].label;

        if (ticks % 3 === 0) this.gameState.emitSound('rouletteTick');
      }, 65);

      this._spinTimeout = setTimeout(() => {
        this._finishSpinNow(true);
      }, 1150);
    });
  }

  dispose() {
    this._clearTimers();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

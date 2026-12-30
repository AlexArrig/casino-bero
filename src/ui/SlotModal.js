import {
  GAME_MINUTES,
  MASTER_RANK,
  RANK_PERKS,
  SLOT_ADVANCED,
  SLOT_RULES,
  SLOT_SYMBOLS,
  slotMachinesForRank,
} from '../game/GameBalance.js';
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, registerGameSheet, recordsHeaderButton, royalSwitchButton } from './GameSheetFit.js';
import { setBalanceDisplayHold, releaseBalanceDisplayHold } from './BalanceChip.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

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
    this._count = null; // quante slot girare insieme (null = tutte quelle sbloccate)
    this._advanced = false;
    this._batch = null; // ultimo risultato di spinSlotBatch
    this._pendingBatch = null;
    this._spinning = false;
    this._spinInterval = null;
    this._spinTimeout = null;
    this._pendingRes = null;
    this._lastResult = null;
    this._heldBigJp = null;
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
    registerGameSheet(this.root);
  }

  open(slotMachine = null) {
    this._clearTimers();
    this.machine = slotMachine;
    this._spinning = false;
    this._pendingRes = null;
    this._lastResult = null;
    this._batch = null;
    this._pendingBatch = null;
    const presets = this._getPresets();
    this.stake = this.gameState.resolveDefaultStake(presets, this._savedStake);
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  // --- ⚡ Raffica (v5.62.0) ---------------------------------------------------------------
  autoKind() {
    return 'raffica';
  }

  autoReady() {
    if (this._spinning) return false;
    const btn = this.root?.querySelector('[data-action="spin"]');
    return Boolean(btn && !btn.disabled);
  }

  autoPlay() {
    const btn = this.root?.querySelector('[data-action="spin"]');
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    return Boolean(this._spinning);
  }

  autoStep() {
    this.root?.querySelector('[data-action="skip"]')?.click();
  }

  close() {
    if (this._spinning && (this._pendingRes || this._pendingBatch)) {
      this._finishSpinNow(false);
    }
    this._releaseBalanceHold();
    this._clearTimers();
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _releaseBalanceHold() {
    this._heldBigJp = null;
    releaseBalanceDisplayHold();
    this.callbacks.onBalanceHold?.(null);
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
    if (this._pendingBatch) {
      const batch = this._pendingBatch;
      this._pendingBatch = null;
      this._spinning = false;
      this._batch = batch;
      this._releaseBalanceHold();
      const anyTris = batch.results.some((r) => r.outcome === 'tris' || r.outcome === 'bigjackpot' || r.bigJackpot);
      const net = batch.totalPayout - batch.totalBet;
      if (anyTris) {
        this.gameState.emitSound('jackpot');
        this.gameState.emitConfetti();
      } else if (batch.totalPayout > 0) this.gameState.emitSound('win');
      else this.gameState.emitSound('loss');
      const n = batch.results.length;
      this.gameState.notify(
        batch.totalPayout > 0
          ? `🎰 ${n > 1 ? `${n} slot: ` : ''}incassi +${formatNum(batch.totalPayout)} € (${net >= 0 ? '+' : ''}${formatNum(net)} € netti)${batch.crazy ? ` · ${batch.crazy.text}` : ''}`
          : `🎰 ${n > 1 ? `${n} slot a vuoto` : 'Giro a vuoto'} (-${formatNum(batch.totalBet)} €)`,
        batch.totalPayout > batch.totalBet ? 'win' : 'loss'
      );
      if (shouldRender && this.isOpen) this.render();
      return;
    }
    const res = this._pendingRes;
    this._pendingRes = null;
    this._spinning = false;
    this._releaseBalanceHold();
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
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt || this._spinning ? 'disabled' : ''}>${formatNum(amt)} €</button>`
      )
      .join('');
    const allInFallbackHtml =
      gs.money > 0 && gs.money < presets[0]
        ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin" ${this._spinning ? 'disabled' : ''}>ALL-IN (${formatNum(gs.money)} €)</button>`
        : '';

    // Durante il giro il risultato resta al suo posto ma invisibile: la scheda non cambia misura
    // e il pulsante per giocare non si sposta (Skip e Gioca nello stesso punto).
    const resHtml = this._batch
      ? this._spinning
        ? `<div class="result-hold">${this._batchResultHtml()}</div>`
        : this._batchResultHtml()
      : '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>';

    this.root.innerHTML = `
      <div class="modal-sheet ${this._viewMode === 'records' ? 'records-view' : ''}">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${formatNum(maxSlotBet)} € · ⏱️ +${GAME_MINUTES.slots}m/giro${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${gs.dailyEvent?.id === 'slot_calde' ? ' · 🔥 SLOT CALDE +35%!' : ''}</div>
            <h2 class="modal-title">🎰 ${title}</h2>
            <div class="modal-sub">Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <div class="modal-header-actions">
            ${royalSwitchButton(gs, 'slot', false, this._spinning)}
            ${recordsHeaderButton('slot-records', this._viewMode === 'records', this._spinning)}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>

        <div class="modal-body">
          ${
            this._viewMode === 'records'
              ? '<div data-ref="slotRecordsMount"></div>'
              : `
          ${rankBadgeHtml(gs, 'slots')}
          ${this._bigJackpotHtml()}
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
                <div class="stake-section game-action-bar">
                  ${this._modeHtml()}
                  <div class="stake-header">
                    <span>Puntata: <strong>${formatNum(validStake)} €</strong></span>
                    <span>Max: ${formatNum(maxSlotBet)} €</span>
                  </div>
                  <div class="stake-row">
                    ${stakesHtml}
                    ${allInFallbackHtml}
                  </div>
                  ${
                    this._spinning
                      ? `${this._countHtml(validStake)}<button type="button" class="btn-primary game-skip-btn" data-action="skip">⏭️ Skip · Ferma Subito</button>`
                      : `${this._countHtml(validStake)}<button type="button" class="btn-primary" data-action="spin" ${validStake > 0 && gs.money >= validStake * this._machineCount(validStake) ? '' : 'disabled'}>🎰 ${this._machineCount(validStake) > 1 ? `Tira ${this._machineCount(validStake)} Leve` : 'Tira la Leva'} (${formatNum(validStake * this._machineCount(validStake))} € · ⏱️ +${GAME_MINUTES.slots * this._machineCount(validStake)}m)</button>`
                  }
                </div>
              `
          }
          ${resHtml}
          ${sleepy && !this._spinning ? '' : this._stageHtml()}
          `
          }
        </div>
      </div>
    `;
    fitGameSheet(this.root);

    this.root.querySelector('[data-action="slot-records"]')?.addEventListener('click', () => {
      if (this._spinning) return;
      this._viewMode = this._viewMode === 'records' ? 'play' : 'records';
      this.render();
    });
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
    this.root.querySelectorAll('[data-action="slot-count"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinning) return;
        this._count = Number(b.dataset.n) || 1;
        this.render();
      })
    );
    this.root.querySelectorAll('[data-action="slot-mode"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinning) return;
        this._advanced = b.dataset.mode === 'advanced' && this._advancedUnlocked();
        this._batch = null;
        this.render();
      })
    );
    this.root.querySelector('[data-action="spin"]')?.addEventListener('click', () => this._spin());
  }

  _maxMachines() {
    return slotMachinesForRank(this.gameState.getGameRank('slots'));
  }

  _advancedUnlocked() {
    return this.gameState.getGameRank('slots') >= RANK_PERKS.slots.advancedAt;
  }

  /** Quante slot girano: la scelta del giocatore, ridotta a quelle sbloccate e pagabili. */
  _machineCount(stake = this._validStake()) {
    const max = this._maxMachines();
    const want = this._count == null ? max : Math.min(this._count, max);
    const affordable = stake > 0 ? Math.floor(this.gameState.money / stake) : 1;
    return Math.max(1, Math.min(want, affordable || 1));
  }

  _modeHtml() {
    const unlocked = this._advancedUnlocked();
    if (!unlocked) this._advanced = false;
    return `
      <div class="multi-count-row">
        <button type="button" class="stake-btn ${!this._advanced ? 'active' : ''}" data-action="slot-mode" data-mode="classic" ${this._spinning ? 'disabled' : ''}>🎰 Classica</button>
        <button type="button" class="stake-btn ${this._advanced ? 'active' : ''}" data-action="slot-mode" data-mode="advanced" ${this._spinning || !unlocked ? 'disabled' : ''}>${unlocked ? '🎰 Avanzata · 3 file, 5 linee' : `🔒 Avanzata (Rank ${RANK_PERKS.slots.advancedAt})`}</button>
      </div>
    `;
  }

  _countHtml(stake) {
    const max = this._maxMachines();
    if (max <= 1) return '';
    const cur = this._machineCount(stake);
    const btns = Array.from({ length: max }, (_, i) => i + 1)
      .map(
        (n) =>
          `<button type="button" class="stake-btn ${cur === n ? 'active' : ''}" data-action="slot-count" data-n="${n}" ${this._spinning || this.gameState.money < stake * n ? 'disabled' : ''}>${n} slot</button>`
      )
      .join('');
    return `<div class="multi-count-row"><span>🎰 Slot insieme:</span>${btns}</div>`;
  }

  /** Rulli di tutte le slot: durante il giro mostrano simboli a caso (data-cell). */
  _stageHtml() {
    const n = this._spinning ? this._spinningCount : this._batch?.results.length || this._machineCount();
    const results = !this._spinning ? this._batch?.results || [] : [];
    const randomLabel = () => SLOT_SYMBOLS[Math.floor(Math.random() * SLOT_SYMBOLS.length)].label;
    const machines = Array.from({ length: n }, (_, m) => {
      const res = results[m];
      const won = res && res.payout > 0;
      if (this._advanced) {
        const hitCells = new Set((res?.hits || []).flatMap((h) => h.cells.map(([a, b]) => `${a}-${b}`)));
        const cells = [0, 1, 2]
          .flatMap((row) =>
            [0, 1, 2].map((reel) => {
              const sym = res ? res.grid[reel][row].label : randomLabel();
              return `<div class="slot-reel-cell ${hitCells.has(`${reel}-${row}`) ? 'hit' : ''}" data-cell="1">${sym}</div>`;
            })
          )
          .join('');
        return `
          <div class="slot-stage ${this._spinning ? 'spinning' : ''} ${won ? 'won' : ''}">
            <div class="slot-adv-grid">${cells}</div>
            ${res ? `<div class="slot-machine-tag ${won ? 'win' : ''}">${won ? `+${formatNum(res.payout)} € · ${res.hits.length} ${res.hits.length === 1 ? 'linea' : 'linee'}` : 'nessuna linea'}</div>` : '<div class="slot-machine-tag result-hold">&nbsp;</div>'}
          </div>`;
      }
      const labels = res ? res.symbols.map((x) => x.label) : m === 0 ? this._reels : [randomLabel(), randomLabel(), randomLabel()];
      return `
        <div class="slot-stage ${this._spinning ? 'spinning' : ''} ${won ? 'won' : ''}">
          <div class="slot-reels-row">${labels.map((l) => `<div class="slot-reel-cell" data-cell="1">${l}</div>`).join('')}</div>
          ${res ? `<div class="slot-machine-tag ${won ? 'win' : ''}">${won ? `+${formatNum(res.payout)} €` : 'a vuoto'}</div>` : '<div class="slot-machine-tag result-hold">&nbsp;</div>'}
        </div>`;
    }).join('');
    // Quote col rank (e Mercoldì) già dentro, come negli altri giochi.
    const winMult = this.gameState.getGameWinMultiplier('slots');
    const q = (base) => Math.round(base * winMult * 100) / 100;
    const pays = this._advanced
      ? SLOT_SYMBOLS.map((x) => `<span class="slot-pay-chip">${x.label}×3 = <strong>${q(SLOT_ADVANCED.linePays[x.id])}x</strong></span>`).join('') +
        `<span class="slot-pay-chip">2 uguali a sinistra = <strong>${q(SLOT_ADVANCED.pairMult)}x</strong></span><span class="slot-pay-chip">quote per linea (puntata ÷ 5)</span>`
      : SLOT_SYMBOLS.map((x) => `<span class="slot-pay-chip">${x.label}×3 = <strong>${q(x.payout3)}x</strong></span>`).join('') +
        `<span class="slot-pay-chip">Coppia = <strong>${q(SLOT_RULES.pairMult)}x</strong></span>`;
    return `
      <div class="${n > 1 ? 'slot-multi-grid' : ''}">${machines}</div>
      <div class="slot-paytable">${pays}</div>
    `;
  }

  /** Big Jackpot ben in vista: cresce con ogni giro perso, si vince al Rank 10 con 💰💰💰. */
  _bigJackpotHtml() {
    const gs = this.gameState;
    const jp = gs.getSlotBigJackpot();
    const shownAmount = this._spinning && this._heldBigJp != null ? this._heldBigJp : jp.amount;
    const sub = jp.unlocked
      ? `💰💰💰 per vincerlo · intero con la puntata massima${jp.maxed ? ' · al massimo' : ''}`
      : `🔒 Si vince dal Rank ${MASTER_RANK} delle Slot · cresce con ogni giro a vuoto`;
    return `<div class="slot-bigjp ${jp.unlocked ? '' : 'locked'}"><span>💰 BIG JACKPOT DELLA FRIGGITORA</span><strong data-ref="bigJpAmount">${formatNum(shownAmount)} €</strong><small>${sub}</small></div>`;
  }

  _batchResultHtml() {
    const b = this._batch;
    const n = b.results.length;
    const net = b.totalPayout - b.totalBet;
    const tris = b.results.filter((r) => r.outcome === 'tris').length;
    const title =
      b.totalPayout <= 0
        ? `😅 ${n > 1 ? `${n} SLOT A VUOTO` : 'GIRO A VUOTO'}`
        : `${tris ? '🌟' : '🎉'} +${formatNum(b.totalPayout)} €${n > 1 ? ` su ${n} slot` : ''}`;
    const quote =
      (n === 1 && !b.advanced
        ? b.crazy
          ? b.results[0].message.replace(`+${formatNum(b.results[0].payout)} €`, `+${formatNum(b.totalPayout)} €`)
          : b.results[0].message
        : `Puntati ${formatNum(b.totalBet)} € · netto ${net >= 0 ? '+' : ''}${formatNum(net)} €${tris ? ` · ${tris} tris!` : ''}`) + (b.crazy ? ` · ${b.crazy.text}` : '');
    return `
      <div class="result-banner ${net >= 0 && b.totalPayout > 0 ? 'win' : 'loss'}">
        <div class="result-title">${title}${b.crazy ? ` 🎡 ×${b.crazy.mult}` : ''}</div>
        <div class="result-quote">${quote}</div>
      </div>`;
  }

  _spin() {
    if (this._spinning) return;
    const bet = this._validStake();
    const n = this._machineCount(bet);
    // Congela il saldo mostrato (solo puntata scalata, senza vincita) finché i rulli non si fermano!
    const isGuideFree = this.gameState.isGuideStep?.('slot') && (this.gameState.guide?.freeSpins || 0) > 0;
    const displayAfterBet = isGuideFree ? this.gameState.money : Math.max(0, this.gameState.money - bet * n);
    this._heldBigJp = this.gameState.getSlotBigJackpot().amount;
    setBalanceDisplayHold(displayAfterBet);
    this.callbacks.onBalanceHold?.(displayAfterBet);

    const res = this.gameState.spinSlotBatch(bet, n, { advanced: this._advanced });
    if (!res.ok) {
      this._releaseBalanceHold();
      if (res.message) this.gameState.notify(res.message, 'error');
      this.render();
      return;
    }
    const first = res.results[0];
    // La slot fisica in Sala Giochi gira anche in modalità Avanzata (mostra la fila centrale).
    const visualReels = res.advanced
      ? first?.grid?.map((reel) => Math.max(0, SLOT_SYMBOLS.findIndex((x) => x.id === reel[1].id)))
      : first?.reels;
    if (visualReels) this.machine?.triggerVisualSpin(visualReels, first.payout > 0);
    this._spinning = true;
    this._spinningCount = res.results.length;
    this._pendingBatch = res;
    this._batch = null;
    this.gameState.emitSound('click');
    this.render();

    const cells = [...this.root.querySelectorAll('[data-cell]')];
    const allLabels = SLOT_SYMBOLS.map((x) => x.label);
    let ticks = 0;
    this._spinInterval = setInterval(() => {
      ticks += 1;
      for (const c of cells) c.textContent = allLabels[Math.floor(Math.random() * allLabels.length)];
      if (ticks % 3 === 0) this.gameState.emitSound('rouletteTick');
    }, 65);
    this._spinTimeout = setTimeout(() => this._finishSpinNow(true), 1000);
  }

  dispose() {
    this._releaseBalanceHold();
    this._clearTimers();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { BLACKJACK_RULES as BJ, GAME_MINUTES, ROULETTE_MULTS, ROULETTE_PITY } from '../game/GameBalance.js';
import { rankBadgeHtml } from './GameRankBadge.js';
const TABLE_STAKE_KEY = 'casino_bero_table_stake_v1';

// Ruota da 25 tasche fisiche reali (probabilità 100% fedeli alle tasche!):
// - 6 tasche Primo (24%), 6 Secondo (24%), 6 Fritto (24%), 6 Al Forno (24%), 1 Sogno del Berò (4%)
// - Puntate Esterne reali (48% -> 2.0x): Caldi (Primo+Fritto) e Classici (Secondo+Al Forno)!
// - Quote delle puntate in ../game/GameBalance.js (ROULETTE_MULTS)
const ROULETTE_POCKET_TYPES = [
  { id: 'primo', label: '🍝 Primo', icon: '🍝', color: '#c92a2a' },
  { id: 'secondo', label: '🍗 Secondo', icon: '🍗', color: '#1b1d24' },
  { id: 'fritto', label: '🍳 Fritto', icon: '🍳', color: '#c26a0a' },
  { id: 'forno', label: '🧀 Al Forno', icon: '🧀', color: '#1e4fa3' },
  { id: 'bero', label: '⭐ Sogno del Berò (0)', icon: '⭐', color: '#15803d' },
];

const POCKET_BY_ID = Object.fromEntries(ROULETTE_POCKET_TYPES.map((s) => [s.id, s]));

const ROULETTE_BETS = [
  {
    id: 'caldi',
    label: '🔴 Caldi (🍝+🍳)',
    color: '#c92a2a',
    mult: ROULETTE_MULTS.caldi,
    matches: (pid) => pid === 'primo' || pid === 'fritto',
  },
  {
    id: 'classici',
    label: '⚫ Classici (🍗+🧀)',
    color: '#1b1d24',
    mult: ROULETTE_MULTS.classici,
    matches: (pid) => pid === 'secondo' || pid === 'forno',
  },
  {
    id: 'primo',
    label: '🍝 Solo Primo',
    color: '#c92a2a',
    mult: ROULETTE_MULTS.primo,
    matches: (pid) => pid === 'primo',
  },
  {
    id: 'secondo',
    label: '🍗 Solo Secondo',
    color: '#1b1d24',
    mult: ROULETTE_MULTS.secondo,
    matches: (pid) => pid === 'secondo',
  },
  {
    id: 'fritto',
    label: '🍳 Solo Fritto',
    color: '#c26a0a',
    mult: ROULETTE_MULTS.fritto,
    matches: (pid) => pid === 'fritto',
  },
  {
    id: 'forno',
    label: '🧀 Solo Al Forno',
    color: '#1e4fa3',
    mult: ROULETTE_MULTS.forno,
    matches: (pid) => pid === 'forno',
  },
  {
    id: 'bero',
    label: '⭐ Sogno del Berò (Jackpot 0)',
    color: '#15803d',
    mult: ROULETTE_MULTS.bero,
    matches: (pid) => pid === 'bero',
  },
];

const BET_BY_ID = Object.fromEntries(ROULETTE_BETS.map((b) => [b.id, b]));

// Ruota reale da 25 tasche: tasca 0 = ⭐ Sogno del Berò (4%), tasche 1..24 = 6 cicli alternati (24% ciascuno)
const WHEEL_POCKETS = (() => {
  const pockets = [POCKET_BY_ID.bero];
  const cycle = ['primo', 'secondo', 'fritto', 'forno'];
  for (let rep = 0; rep < 6; rep += 1) {
    for (const id of cycle) {
      pockets.push(POCKET_BY_ID[id]);
    }
  }
  return pockets;
})();

const POCKET_COUNT = WHEEL_POCKETS.length; // 25
const SLICE_ANGLE = (Math.PI * 2) / POCKET_COUNT;
const SPIN_DURATION = 4.6; // secondi di animazione completa

function drawCard(filterFn = null) {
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
  const pool = typeof filterFn === 'function' ? ranks.filter(filterFn) : ranks;
  const pickPool = pool.length > 0 ? pool : ranks;
  const r = pickPool[Math.floor(Math.random() * pickPool.length)];
  const s = suits[Math.floor(Math.random() * suits.length)];
  return { label: `${r.label}${s}`, val: r.val, red: s === '♥' || s === '♦' };
}

function drawPlayerHitCard(currentHand) {
  const score = scoreHand(currentHand);
  // Migliora le probabilità del giocatore: su punteggi rischiosi (12-16) aiuta spesso a non sballare
  if (score >= 12 && score <= 16 && Math.random() < BJ.playerHitHelp) {
    const maxSafe = 21 - score;
    return drawCard((r) => r.val <= maxSafe);
  }
  return drawCard();
}

function drawDealerHitCard(currentHand, friggitoraDebuff = false) {
  const score = scoreHand(currentHand);
  // Quando il banco rischia di sballare (12-17): leggero favore base (22%), fortissimo con Debuff Friggitora (58%)!
  const bustBoostChance = friggitoraDebuff ? BJ.debuff.dealerBustBoost : BJ.dealerBustBoost;
  if (score >= 12 && score <= 17 && Math.random() < bustBoostChance) {
    const minBust = 22 - score;
    return drawCard((r) => r.val >= minBust && r.val <= 10);
  }
  return drawCard();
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

import { mountGameRecordsCard } from './GameRecordsHelper.js';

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

    this._pickedSector = 'caldi';
    this._rouletteResult = null;
    this._bj = null;
    this._showRecords = false;

    // Stato ruota & pallina Roulette
    this._wheelAngle = -Math.PI / 2;
    this._ballAngle = -Math.PI / 2;
    this._ballRadiusNorm = 0.88; // normalizzato rispetto al raggio ruota
    this._ballVisible = false;
    this._ballTrail = [];
    this._landedPocketIdx = -1;
    this._spinState = null; // animazione attiva
    this._rafId = null;
    this._lastFrameTime = 0;
    this._wheelCanvas = null;
    this._wheelCtx = null;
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
    this._stopAnimationLoop();
    this.gameType = gameType;
    this._rouletteResult = null;
    this._bj = null;
    this._showRecords = false;
    this._spinState = null;
    this._ballVisible = false;
    this._ballTrail = [];
    this._landedPocketIdx = -1;
    this._savedStake = this._loadSavedStake();
    this.stake = this.gameState.resolveDefaultStake(this._getPresets(), this._savedStake);
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  _getPresets() {
    return this.gameState.getGameBetPresets();
  }

  _loadSavedStake() {
    try {
      const v = Number.parseInt(window.localStorage.getItem(TABLE_STAKE_KEY) || '', 10);
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  }

  _setStake(val) {
    this.stake = val;
    if (this._getPresets().includes(val)) {
      this._savedStake = val;
      try {
        window.localStorage.setItem(TABLE_STAKE_KEY, String(val));
      } catch {
        // ignore
      }
    }
  }

  close() {
    if (!this.isOpen) return;
    // Se il giocatore chiude mentre la pallina sta girando, risolviamo subito la giocata così non perde la puntata!
    if (this._spinState) {
      this._finishSpinImmediate(false);
    }
    this._stopAnimationLoop();
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _stopAnimationLoop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _maxCap() {
    return this.gameState.getMaxGameBet();
  }

  _validStake() {
    if (this.gameState.money <= 0) return 0;
    const presets = this._getPresets();
    const clamped = Math.max(1, Math.min(this.stake, this.gameState.money, this._maxCap()));
    if (presets.includes(clamped)) return clamped;
    if (this.gameState.money < presets[0]) return this.gameState.money;
    return this.gameState.resolveDefaultStake(presets, null);
  }

  render() {
    if (!this.isOpen || !this.root) return;
    if (this.gameType === 'roulette') this._renderRoulette();
    else {
      this._stopAnimationLoop();
      this._renderBlackjack();
    }
  }

  _sleepyCardHtml() {
    const gs = this.gameState;
    const canNight = gs.canPullAllNighter();
    return `
      <div class="result-banner loss">
        <div class="result-title">😴 Sono le ${gs.clockText}! Il Berò ha sonno</div>
        <div class="result-quote">
          ${
            gs.todayFlags?.allNighterActive
              ? 'Hai tirato tardi fino alle 05:00! Ora crolli sul serio: vai a dormire!'
              : gs.hasLateBedtime()
                ? 'Sono le 02:00: puoi andare a letto oppure fare Nottata fino alle 05:00...'
                : 'Si è fatta una certa ora: meglio andare a dormire!'
          }
        </div>
      </div>
      ${
        canNight
          ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>`
          : ''
      }
      <button type="button" class="${canNight ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire → Giorno ${gs.dayNumber + 1}</button>
    `;
  }

  _renderRoulette() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;
    const sleepy = gs.isSleepyTime();
    const isSpinning = Boolean(this._spinState);

    const sectorsHtml = ROULETTE_BETS.map(
      (b) => `
        <button type="button" class="dish-card roulette-sector-btn ${this._pickedSector === b.id ? 'selected' : ''}" data-action="pick-sec" data-id="${b.id}" ${sleepy || isSpinning ? 'disabled' : ''}>
          <div class="dish-main">
            <span class="roulette-swatch" style="background:${b.color}"></span>
            <div class="dish-name">${b.label}</div>
          </div>
          <div class="dish-odds">${b.mult}x</div>
        </button>
      `
    ).join('');

    const presets = this._getPresets();
    const maxCap = this._maxCap();
    const stakesHtml = presets
      .map(
        (amt) =>
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt || isSpinning ? 'disabled' : ''}>${amt.toLocaleString('it-IT')} €</button>`
      )
      .join('');
    const allInFallbackHtml =
      gs.money > 0 && gs.money < presets[0]
        ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin" ${isSpinning ? 'disabled' : ''}>ALL-IN (${gs.money} €)</button>`
        : '';

    const resHtml =
      this._rouletteResult && !isSpinning
        ? `
          <div class="result-banner ${this._rouletteResult.won ? 'win' : 'loss'}">
            <div class="result-title">🎡 Uscito: ${this._rouletteResult.landed.label}</div>
            <div class="result-quote">${this._rouletteResult.text}</div>
          </div>
        `
        : '';

    const wheelBlockHtml = !sleepy || isSpinning
      ? `
        <div class="roulette-stage">
          <div class="roulette-wheel-wrap">
            <canvas class="roulette-canvas" width="268" height="268" data-ref="rouletteCanvas"></canvas>
            <div class="roulette-status-pill" data-ref="rouletteStatus">
              ${
                isSpinning
                  ? '⚪ Pallina in corsa...'
                  : this._rouletteResult
                    ? `${this._rouletteResult.landed.icon} ${this._rouletteResult.landed.label}`
                    : `🎯 Puntato: ${BET_BY_ID[this._pickedSector]?.label || ''}`
              }
            </div>
          </div>
          ${
            isSpinning
              ? `
                <button type="button" class="btn-secondary roulette-skip-btn" data-action="skip-spin">
                  ⏭️ Skip · Salta Animazione
                </button>
              `
              : ''
          }
        </div>
      `
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${maxCap.toLocaleString('it-IT')} € · ⏱️ +${GAME_MINUTES.roulette}m/giro${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}</div>
            <h2 class="modal-title">🎡 Roulette della Friggitora</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab active" data-action="switch" data-game="roulette" ${isSpinning ? 'disabled' : ''}><span>🎡 Roulette</span></button>
          <button type="button" class="meal-tab" data-action="switch" data-game="blackjack" ${isSpinning ? 'disabled' : ''}><span>🃏 Blackjack</span></button>
        </div>

        <div class="modal-body">
          ${rankBadgeHtml(gs, 'roulette')}
          ${wheelBlockHtml}
          ${resHtml}
          ${
            sleepy && !isSpinning
              ? this._sleepyCardHtml()
              : `
                <div class="dish-list roulette-sectors-grid">${sectorsHtml}</div>
                <div class="stake-section">
                  <div class="stake-header">
                    <span>Puntata: <strong>${validStake.toLocaleString('it-IT')} €</strong></span>
                    <span>Max tavolo: ${maxCap.toLocaleString('it-IT')} €</span>
                  </div>
                  <div class="stake-row">
                    ${stakesHtml}
                    ${allInFallbackHtml}
                  </div>
                  ${
                    isSpinning
                      ? `<button type="button" class="btn-primary" disabled>⚪ La pallina sta girando...</button>`
                      : `<button type="button" class="btn-primary" data-action="spin" ${validStake > 0 ? '' : 'disabled'}>🎡 Lancia la Pallina (⏱️ +${GAME_MINUTES.roulette}m)</button>`
                  }
                </div>
              `
          }
          <button type="button" class="btn-secondary" data-action="toggle-casino-records" ${isSpinning ? 'disabled' : ''}>
            ${this._showRecords ? '✕ Nascondi Record Roulette' : '🏆 Record del Gruppo — Roulette'}
          </button>
          ${this._showRecords ? '<div data-ref="casinoRecordsMount"></div>' : ''}
        </div>
      </div>
    `;

    this._bindCommon();
    this._setupRouletteCanvas();

    this.root.querySelectorAll('[data-action="pick-sec"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinState) return;
        this._pickedSector = b.dataset.id;
        this.render();
      })
    );

    this.root.querySelector('[data-action="skip-spin"]')?.addEventListener('click', () => {
      if (!this._spinState) return;
      this._finishSpinImmediate(true);
    });

    this.root.querySelector('[data-action="spin"]')?.addEventListener('click', () => {
      if (this._spinState) return;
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

      this._startRouletteSpin(bet);
    });
  }

  _setupRouletteCanvas() {
    const canvas = this.root.querySelector('[data-ref="rouletteCanvas"]');
    this._wheelCanvas = canvas || null;
    this._wheelCtx = null;
    if (!canvas) {
      this._stopAnimationLoop();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssSize = 268;
    canvas.width = Math.round(cssSize * dpr);
    canvas.height = Math.round(cssSize * dpr);
    canvas.style.width = `${cssSize}px`;
    canvas.style.height = `${cssSize}px`;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._wheelCtx = ctx;
      this._drawRouletteWheel(cssSize);
    }

    this._startAnimationLoop();
  }

  _startRouletteSpin(bet) {
    const gs = this.gameState;
    const betSpec = BET_BY_ID[this._pickedSector] || ROULETTE_BETS[0];
    const pityActive = ROULETTE_PITY.bets.includes(betSpec.id) && gs.shouldTriggerRoulettePity();

    let targetPocketIdx = 0;
    if (pityActive) {
      const matchingIndices = [];
      for (let i = 0; i < POCKET_COUNT; i += 1) {
        if (betSpec.matches(WHEEL_POCKETS[i].id)) matchingIndices.push(i);
      }
      targetPocketIdx =
        matchingIndices[Math.floor(Math.random() * matchingIndices.length)] ?? 0;
      gs.consumeRoulettePityWin();
    } else {
      // Probabilità 100% reali sulle 25 tasche fisiche della ruota!
      targetPocketIdx = Math.floor(Math.random() * POCKET_COUNT);
    }

    const wheelStart = this._wheelAngle;
    const wheelDelta = (2.2 + Math.random() * 1.0) * Math.PI * 2;
    const wheelEnd = wheelStart + wheelDelta;

    const tDrop = 0.56;
    const tSettle = 0.84;

    const wheelEase = (t) => 1 - Math.pow(1 - t, 2.25);
    const wheelAtSettle = wheelStart + wheelDelta * wheelEase(tSettle);
    const pocketCenterAtSettle = wheelAtSettle + (targetPocketIdx + 0.5) * SLICE_ANGLE;

    // La pallina parte in senso ANTI-ORARIO (angolo decrescente) dal bordo esterno
    // e atterra esattamente nella tasca target al momento tSettle!
    const ballTurns = 5.5 + Math.random() * 1.4;
    const ballStart = pocketCenterAtSettle + ballTurns * Math.PI * 2;

    this._rouletteResult = null;
    this._ballVisible = true;
    this._ballTrail = [];
    this._landedPocketIdx = -1;
    this._spinState = {
      bet,
      pickedSector: this._pickedSector,
      pityActive,
      targetPocketIdx,
      landed: WHEEL_POCKETS[targetPocketIdx],
      startTime: performance.now(),
      duration: SPIN_DURATION * 1000,
      wheelStart,
      wheelDelta,
      wheelEnd,
      ballStart,
      pocketCenterAtSettle,
      tDrop,
      tSettle,
      lastTickIdx: -1,
    };

    gs.emitSound('click');
    this.render();
  }

  _finishSpinImmediate(shouldRender = true) {
    const st = this._spinState;
    if (!st) return;

    // Porta ruota e pallina esattamente nella posizione finale nella tasca vincente
    this._wheelAngle = st.wheelEnd;
    this._ballAngle = st.wheelEnd + (st.targetPocketIdx + 0.5) * SLICE_ANGLE;
    this._ballRadiusNorm = 0.595;
    this._ballVisible = true;
    this._ballTrail = [];
    this._landedPocketIdx = st.targetPocketIdx;
    this._spinState = null;

    this._resolveRouletteOutcome(st);
    if (shouldRender && this.isOpen) {
      this.render();
    }
  }

  _resolveRouletteOutcome(st) {
    const gs = this.gameState;
    const { bet, pickedSector, pityActive, landed } = st;
    const betSpec = BET_BY_ID[pickedSector] || ROULETTE_BETS[0];
    const won = betSpec.matches(landed.id);

    if (won) {
      const mercMult = gs.getMercoldiMultiplier();
      const payout = Math.round(bet * betSpec.mult * gs.getGameWinMultiplier('roulette'));
      gs.addChips(payout);
      gs.recordLedger('roulette', { spent: bet, won: payout, play: true });
      gs.submitRecord('roulette', payout, `${betSpec.label} (${betSpec.mult}x)`);
      gs.recordRouletteOutcome(true);
      gs.recordMercoldiWinIfActive();
      const isJackpot = pickedSector === 'bero' && landed.id === 'bero';
      gs.emitSound(isJackpot ? 'jackpot' : 'win');
      if (isJackpot) gs.emitConfetti();
      this._rouletteResult = {
        won: true,
        landed,
        text: isJackpot
          ? `COLPACCIO DA SOGNO DEL BERÒ (${betSpec.mult}x${mercMult > 1 ? ' × 1.25 Mercoldì!' : ''})! Hai vinto +${payout.toLocaleString('it-IT')} €!`
          : `Preso con ${betSpec.label} (${betSpec.mult}x${mercMult > 1 ? ' × 1.25 Mercoldì!' : ''})! Incassi +${payout.toLocaleString('it-IT')} €!`,
      };
    } else {
      gs.recordLedger('roulette', { spent: bet, won: 0, play: true });
      gs.recordRouletteOutcome(false);
      gs.emitSound('loss');
      this._rouletteResult = {
        won: false,
        landed,
        text: 'Niente da fare stavolta, gira ancora!',
      };
    }
    gs.advanceClock(GAME_MINUTES.roulette);
  }

  _startAnimationLoop() {
    if (this._rafId !== null) return;
    this._lastFrameTime = performance.now();

    const step = (now) => {
      if (!this.isOpen || this.gameType !== 'roulette' || !this._wheelCtx) {
        this._rafId = null;
        return;
      }
      const dt = Math.min((now - this._lastFrameTime) / 1000, 0.05);
      this._lastFrameTime = now;

      if (this._spinState) {
        this._updateSpinPhysics(now);
      } else {
        // Rotazione lenta da casinò quando la ruota è a riposo (anche con pallina ferma nella tasca!)
        const idleOmega = 0.28;
        this._wheelAngle += idleOmega * dt;
        if (this._ballVisible && this._landedPocketIdx >= 0) {
          this._ballAngle = this._wheelAngle + (this._landedPocketIdx + 0.5) * SLICE_ANGLE;
        }
      }

      if (this._wheelCtx) {
        this._drawRouletteWheel(268);
      }
      this._rafId = requestAnimationFrame(step);
    };

    this._rafId = requestAnimationFrame(step);
  }

  _updateSpinPhysics(now) {
    const st = this._spinState;
    if (!st) return;

    const rawT = (now - st.startTime) / st.duration;
    if (rawT >= 1) {
      this._finishSpinImmediate(true);
      return;
    }

    const t = Math.max(0, Math.min(1, rawT));
    const wheelEase = (u) => 1 - Math.pow(1 - u, 2.25);
    this._wheelAngle = st.wheelStart + st.wheelDelta * wheelEase(t);

    const R_TRACK = 0.875;
    const R_POCKET = 0.595;

    if (t < st.tSettle) {
      const u = t / st.tSettle; // 0 -> 1 fino all'ingresso in tasca
      const ballEase = 1 - Math.pow(1 - u, 2.65);
      let angle = st.ballStart + (st.pocketCenterAtSettle - st.ballStart) * ballEase;

      if (t < st.tDrop) {
        this._ballRadiusNorm = R_TRACK;
      } else {
        // Caduta dal binario esterno + rimbalzi fisici sui divisori metallici
        const d = (t - st.tDrop) / (st.tSettle - st.tDrop); // 0 -> 1
        const baseR = R_TRACK - (R_TRACK - R_POCKET) * Math.pow(d, 1.35);
        const bounce = Math.abs(Math.sin(d * Math.PI * 3.2)) * 0.085 * (1 - d);
        this._ballRadiusNorm = baseR + bounce;
        // Leggera deviazione angolare ad ogni rimbalzo sui divisori
        angle += Math.sin(d * Math.PI * 6.4) * 0.045 * (1 - d);
      }

      this._ballAngle = angle;

      // Scia luminosa della pallina quando corre veloce
      this._ballTrail.push({ angle: this._ballAngle, r: this._ballRadiusNorm });
      if (this._ballTrail.length > 9) this._ballTrail.shift();

      // Ticchettio sonoro proporzionale al passaggio sui divisori/tasche
      const relAngle = this._ballAngle - this._wheelAngle;
      const tickStep = t < st.tDrop ? Math.PI / 4 : SLICE_ANGLE; // 8 deflettori fuori, 25 tasche dentro
      const tickIdx = Math.floor(relAngle / tickStep);
      if (tickIdx !== st.lastTickIdx) {
        st.lastTickIdx = tickIdx;
        this.gameState.emitSound('rouletteTick');
      }

      // Aggiorna etichetta stato in tempo reale senza rifare il DOM
      const statusEl = this.root.querySelector('[data-ref="rouletteStatus"]');
      if (statusEl) {
        statusEl.textContent =
          t < st.tDrop ? '⚪ Lancio della pallina...' : '💥 Rimbalza sulle tasche...';
      }
    } else {
      // Fase finale: pallina agganciata nella tasca vincente con micro-assestamento
      const s = (t - st.tSettle) / (1 - st.tSettle); // 0 -> 1
      const decay = Math.exp(-s * 5.5);
      const rattleAngle = Math.sin(s * Math.PI * 5) * 0.03 * decay;
      const rattleR = Math.abs(Math.sin(s * Math.PI * 3)) * 0.025 * decay;

      this._ballAngle = this._wheelAngle + (st.targetPocketIdx + 0.5) * SLICE_ANGLE + rattleAngle;
      this._ballRadiusNorm = R_POCKET + rattleR;
      this._landedPocketIdx = st.targetPocketIdx;
      this._ballTrail = [];

      const statusEl = this.root.querySelector('[data-ref="rouletteStatus"]');
      if (statusEl) {
        statusEl.textContent = `🎯 Caduta su ${st.landed.icon} ${st.landed.label}!`;
      }
    }
  }

  _drawRouletteWheel(size) {
    const ctx = this._wheelCtx;
    if (!ctx) return;

    const cx = size / 2;
    const cy = size / 2;
    const R = size * 0.47;

    ctx.clearRect(0, 0, size, size);

    // 1. Vasca esterna in mogano scuro con riflesso
    const bowlGrad = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R);
    bowlGrad.addColorStop(0, '#3a180a');
    bowlGrad.addColorStop(0.55, '#683015');
    bowlGrad.addColorStop(0.88, '#421a09');
    bowlGrad.addColorStop(1, '#240c04');
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = bowlGrad;
    ctx.fill();

    // Bordo oro esterno
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#d4a246';
    ctx.stroke();

    // Scanalatura pista pallina
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.875, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.36)';
    ctx.stroke();

    // 8 Deflettori romboidali in ottone sulla pista inclinata
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const dx = cx + Math.cos(a) * R * 0.79;
      const dy = cy + Math.sin(a) * R * 0.79;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a);
      ctx.fillStyle = '#f4c44e';
      ctx.beginPath();
      ctx.moveTo(0, -4.2);
      ctx.lineTo(3.2, 0);
      ctx.lineTo(0, 4.2);
      ctx.lineTo(-3.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2. Rotore interno con le 25 tasche
    const outerPocketR = R * 0.74;
    const innerPocketR = R * 0.48;
    const iconR = R * 0.635;
    const pickedId = this._spinState ? this._spinState.pickedSector : this._pickedSector;
    const pickedSpec = BET_BY_ID[pickedId] || ROULETTE_BETS[0];
    const pulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.012);

    for (let i = 0; i < POCKET_COUNT; i += 1) {
      const sector = WHEEL_POCKETS[i];
      const startA = this._wheelAngle + i * SLICE_ANGLE;
      const endA = startA + SLICE_ANGLE;
      const midA = startA + SLICE_ANGLE * 0.5;
      const isLanded = this._landedPocketIdx === i;
      const isPicked = pickedSpec.matches(sector.id);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(startA) * innerPocketR, cy + Math.sin(startA) * innerPocketR);
      ctx.arc(cx, cy, outerPocketR, startA, endA);
      ctx.arc(cx, cy, innerPocketR, endA, startA, true);
      ctx.closePath();

      ctx.fillStyle = sector.color;
      ctx.fill();

      // Highlight sulla tasca vincente o sulle tasche scelte dal giocatore
      if (isLanded) {
        ctx.fillStyle = `rgba(255, 226, 110, ${0.32 + pulse * 0.28})`;
        ctx.fill();
      } else if (isPicked) {
        ctx.fillStyle = 'rgba(244, 196, 78, 0.16)';
        ctx.fill();
      }

      // Divisorio metallico (fret) tra le tasche
      ctx.strokeStyle = isLanded ? '#fff3a8' : '#d8b263';
      ctx.lineWidth = isLanded ? 2.1 : 1.1;
      ctx.stroke();

      // Emoji della tasca orientata radialmente
      ctx.save();
      ctx.translate(cx + Math.cos(midA) * iconR, cy + Math.sin(midA) * iconR);
      ctx.rotate(midA + Math.PI / 2);
      ctx.font = '12px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(sector.icon, 0, 0);
      ctx.restore();
    }

    // Ghiera d'oro sul perimetro delle tasche
    ctx.beginPath();
    ctx.arc(cx, cy, outerPocketR, 0, Math.PI * 2);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#e7be62';
    ctx.stroke();

    // 3. Cono centrale in legno e torretta d'ottone rotante
    const coneGrad = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, innerPocketR);
    coneGrad.addColorStop(0, '#f7d678');
    coneGrad.addColorStop(0.28, '#9f6a20');
    coneGrad.addColorStop(0.75, '#4b1f0d');
    coneGrad.addColorStop(1, '#260d05');
    ctx.beginPath();
    ctx.arc(cx, cy, innerPocketR, 0, Math.PI * 2);
    ctx.fillStyle = coneGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#e5be63';
    ctx.stroke();

    // Croce/manopola centrale della torretta che gira col rotore
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this._wheelAngle);
    ctx.strokeStyle = '#f5d276';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    for (let k = 0; k < 4; k += 1) {
      const a = (k * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * innerPocketR * 0.62, Math.sin(a) * innerPocketR * 0.62);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(
        Math.cos(a) * innerPocketR * 0.62,
        Math.sin(a) * innerPocketR * 0.62,
        3.5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = '#fff0b3';
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = '#f4c44e';
    ctx.fill();
    ctx.strokeStyle = '#8b5e18';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // 4. Pallina d'avorio con scia di velocità e riflesso realistico
    if (this._ballVisible) {
      // Scia durante la corsa
      for (let i = 0; i < this._ballTrail.length; i += 1) {
        const pt = this._ballTrail[i];
        const alpha = ((i + 1) / (this._ballTrail.length + 1)) * 0.32;
        const bx = cx + Math.cos(pt.angle) * (pt.r * R);
        const by = cy + Math.sin(pt.angle) * (pt.r * R);
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 238, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      const bx = cx + Math.cos(this._ballAngle) * (this._ballRadiusNorm * R);
      const by = cy + Math.sin(this._ballAngle) * (this._ballRadiusNorm * R);

      // Ombra morbida della pallina
      ctx.beginPath();
      ctx.arc(bx + 1.8, by + 2.2, 6.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
      ctx.fill();

      // Sfera d'avorio con punto luce
      const ballGrad = ctx.createRadialGradient(bx - 2, by - 2, 1, bx, by, 6);
      ballGrad.addColorStop(0, '#ffffff');
      ballGrad.addColorStop(0.55, '#f2eee0');
      ballGrad.addColorStop(1, '#a99f86');
      ctx.beginPath();
      ctx.arc(bx, by, 6, 0, Math.PI * 2);
      ctx.fillStyle = ballGrad;
      ctx.fill();
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.stroke();
    }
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

    const presets = this._getPresets();
    const maxCap = this._maxCap();
    let bjBody = '';
    if (!this._bj && sleepy) {
      bjBody = this._sleepyCardHtml();
    } else if (!this._bj) {
      const stakesHtml = presets
        .map(
          (amt) =>
            `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt ? 'disabled' : ''}>${amt.toLocaleString('it-IT')} €</button>`
        )
        .join('');
      const allInFallbackHtml =
        gs.money > 0 && gs.money < presets[0]
          ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin">ALL-IN (${gs.money} €)</button>`
          : '';
      bjBody = `
        <div class="morning-subcard">
          Sfida <strong>La Friggitora</strong> a 21! Puntata massima <strong>${maxCap.toLocaleString('it-IT')} €</strong> · ogni mano fa passare <strong>⏱️ +${GAME_MINUTES.blackjack}m</strong>.
        </div>
        <div class="stake-section">
          <div class="stake-header">
            <span>Puntata mano: <strong>${validStake.toLocaleString('it-IT')} €</strong></span>
            <span>Max: ${maxCap.toLocaleString('it-IT')} €</span>
          </div>
          <div class="stake-row">
            ${stakesHtml}
            ${allInFallbackHtml}
          </div>
          <button type="button" class="btn-primary" data-action="bj-deal" ${validStake > 0 ? '' : 'disabled'}>
            🃏 Dai le Carte (⏱️ +${GAME_MINUTES.blackjack}m)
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

    const friggitoraDebuff = Boolean(gs.isFriggitoraDebuffedToday?.());
    const debuffBannerHtml =
      friggitoraDebuff && !sleepy
        ? `<div class="result-banner win"><div class="result-title">🍳 DEBUFF DELLA FRIGGITORA ATTIVO!</div><div class="result-quote">La Friggitora è distratta dai fornelli: oggi al Blackjack sballa molto più facilmente!</div></div>`
        : '';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${maxCap.toLocaleString('it-IT')} € · ⏱️ +${GAME_MINUTES.blackjack}m/mano${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${friggitoraDebuff ? ' · 🍳 FRIGGITORA DISTRATTA!' : ''}</div>
            <h2 class="modal-title">🃏 Blackjack del Divano</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab" data-action="switch" data-game="roulette"><span>🎡 Roulette</span></button>
          <button type="button" class="meal-tab active" data-action="switch" data-game="blackjack"><span>🃏 Blackjack</span></button>
        </div>

        <div class="modal-body">${rankBadgeHtml(gs, 'blackjack')}${debuffBannerHtml}${bjBody}
          <button type="button" class="btn-secondary" data-action="toggle-casino-records">
            ${this._showRecords ? '✕ Nascondi Record Blackjack' : '🏆 Record del Gruppo — Blackjack'}
          </button>
          ${this._showRecords ? '<div data-ref="casinoRecordsMount"></div>' : ''}
        </div>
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
      const debuffActive = Boolean(gs.isFriggitoraDebuffedToday?.());
      let player;
      let dealer;
      if (pityActive) {
        player = [
          { label: 'A♠', val: 11, red: false },
          { label: 'K♥', val: 10, red: true },
        ];
        dealer = [
          { label: '9♣', val: 9, red: false },
          { label: '8♦', val: 8, red: true },
        ];
      } else {
        player = [drawCard(), drawCard()];
        // Leggero boost alle mani iniziali del giocatore (evita troppo spesso mani deboli 12-15)
        const pInit = scoreHand(player);
        if (pInit >= 12 && pInit <= 15 && Math.random() < BJ.playerInitBoost) {
          player[1] = drawCard((r) => r.val >= 9);
        }
        dealer = debuffActive
          ? [drawCard((r) => r.val >= 4 && r.val <= 6), drawCard((r) => r.val >= 7 && r.val <= 10)]
          : [drawCard(), drawCard()];
        // Evita che la Friggitora faccia troppo spesso 21 secco in faccia al giocatore
        if (scoreHand(dealer) === 21 && Math.random() < BJ.dealerNaturalDodge) {
          dealer[1] = drawCard((r) => r.val <= 8);
        }
      }
      if (pityActive) gs.consumePityWin();
      this._bj = { bet, player, dealer, done: false, pityActive, debuffActive };
      if (scoreHand(player) === 21) {
        this._finishBlackjack(true);
      }
      this.render();
    });

    this.root.querySelector('[data-action="bj-hit"]')?.addEventListener('click', () => {
      if (!this._bj || this._bj.done) return;
      gs.emitSound('click');
      this._bj.player.push(drawPlayerHitCard(this._bj.player));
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
      this._bj.player.push(drawPlayerHitCard(this._bj.player));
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
      const hrRefund = gs.tryHighRollerRefund?.(bj.bet) || 0;
      bj.tone = hrRefund > 0 ? 'info' : 'loss';
      bj.resultTitle = hrRefund > 0 ? `🛡️ ASSICURAZIONE +${hrRefund.toLocaleString('it-IT')} €` : '💥 SBALLATO!';
      bj.resultMsg =
        hrRefund > 0
          ? `Hai fatto ${pScore}, ma l’Assicurazione High-Roller recupera il 50% (+${hrRefund.toLocaleString('it-IT')} €)!`
          : `Hai fatto ${pScore}. La Friggitora raccoglie il piatto!`;
      gs.recordLedger('blackjack', { spent: bj.bet, won: hrRefund, play: true });
      gs.recordGamblingOutcome(false);
      gs.emitSound(hrRefund > 0 ? 'click' : 'loss');
      gs.advanceClock(GAME_MINUTES.blackjack);
      return;
    }

    const friggitoraDebuff = Boolean(bj.debuffActive || gs.isFriggitoraDebuffedToday?.());
    const dealerStandAt = friggitoraDebuff ? BJ.debuff.dealerStandAt : BJ.dealerStandAt;
    while (scoreHand(bj.dealer) < dealerStandAt) {
      bj.dealer.push(drawDealerHitCard(bj.dealer, friggitoraDebuff));
    }
    const dScore = scoreHand(bj.dealer);

    const mercMult = gs.getMercoldiMultiplier();
    const winMult = gs.getGameWinMultiplier('blackjack');
    const bjNaturalMult = gs.hasPatronTalent?.('hot_hand') ? BJ.naturalMultHotHand : BJ.naturalMult;
    if (isNatural && dScore !== 21) {
      const boosted = gs.applyPatronWinBoost
        ? gs.applyPatronWinBoost(Math.round(bj.bet * bjNaturalMult * winMult), { isCasinoGame: true })
        : { amount: Math.round(bj.bet * bjNaturalMult * winMult), isCrit: false };
      const payout = boosted.amount;
      gs.addChips(payout);
      gs.recordLedger('blackjack', { spent: bj.bet, won: payout, play: true });
      gs.submitRecord('blackjack', payout, `Blackjack 21 (puntata ${bj.bet}€)`);
      gs.recordGamblingOutcome(true);
      gs.recordMercoldiWinIfActive();
      bj.tone = 'win';
      bj.resultTitle = `🌟 BLACKJACK! +${payout.toLocaleString('it-IT')} €${boosted.isCrit ? ' ⚡×2!' : ''}`;
      bj.resultMsg = `21 secco (${bjNaturalMult}x)${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}! Berò esulta sul divano!`;
      gs.emitSound('jackpot');
      gs.emitConfetti();
    } else if (dScore > 21 || pScore > dScore) {
      const boosted = gs.applyPatronWinBoost
        ? gs.applyPatronWinBoost(Math.round(bj.bet * 2 * winMult), { isCasinoGame: true })
        : { amount: Math.round(bj.bet * 2 * winMult), isCrit: false };
      const payout = boosted.amount;
      gs.addChips(payout);
      gs.recordLedger('blackjack', { spent: bj.bet, won: payout, play: true });
      gs.submitRecord('blackjack', payout, `${pScore} vs ${dScore}`);
      gs.recordGamblingOutcome(true);
      gs.recordMercoldiWinIfActive();
      bj.tone = 'win';
      bj.resultTitle = dScore > 21 ? `🍳 FRIGGITORA SBALLATA! +${payout.toLocaleString('it-IT')} €` : `🎉 HAI VINTO! +${payout.toLocaleString('it-IT')} €`;
      bj.resultMsg =
        dScore > 21 && friggitoraDebuff
          ? `La Friggitora si è girata a controllare la padella e ha sballato a ${dScore}! Incassi +${payout.toLocaleString('it-IT')} €${boosted.isCrit ? ' (⚡ CRITICO ×2!)' : ''}${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}!`
          : dScore > 21
            ? `La Friggitora sballa a ${dScore} contro il tuo ${pScore}${boosted.isCrit ? ' (⚡ CRITICO ×2!)' : ''}${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}!`
            : `Berò ${pScore} vs La Friggitora ${dScore}${boosted.isCrit ? ' (⚡ CRITICO ×2!)' : ''}${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}.`;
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
      gs.recordLedger('blackjack', { spent: bj.bet, won: 0, play: true });
      gs.recordGamblingOutcome(false);
      gs.emitSound('loss');
    }
    gs.advanceClock(GAME_MINUTES.blackjack);
  }

  _bindCommon() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="allnighter"]')?.addEventListener('click', () => {
      if (this.gameState.startAllNighter().ok) {
        this.render();
      }
    });
    this.root.querySelector('[data-action="sleep"]')?.addEventListener('click', () => {
      if (this._spinState) this._finishSpinImmediate(false);
      this._stopAnimationLoop();
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onSleep?.();
    });
    this.root.querySelectorAll('[data-action="switch"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinState) return;
        this.gameType = b.dataset.game;
        this._rouletteResult = null;
        this._bj = null;
        this._ballVisible = false;
        this._landedPocketIdx = -1;
        this.render();
      })
    );
    this.root.querySelector('[data-action="toggle-casino-records"]')?.addEventListener('click', () => {
      if (this._spinState) return;
      this._showRecords = !this._showRecords;
      this.render();
    });
    if (this._showRecords) {
      const mount = this.root.querySelector('[data-ref="casinoRecordsMount"]');
      if (mount) mountGameRecordsCard(mount, this.gameType === 'blackjack' ? 'blackjack' : 'roulette', this.gameState);
    }
    this.root.querySelectorAll('[data-action="stake"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinState) return;
        const val = b.dataset.amt;
        const next =
          val === 'allin'
            ? Math.min(this.gameState.money, this._maxCap())
            : Number.parseInt(val, 10);
        this._setStake(next);
        this.render();
      })
    );
  }

  dispose() {
    this._stopAnimationLoop();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

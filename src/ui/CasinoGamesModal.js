import {
  BLACKJACK_RULES as BJ,
  GAME_MINUTES,
  ROULETTE_MULTS,
  ROULETTE_PITY,
  ROULETTE_POCKETS,
  blackjackHandsForRank,
  rouletteBallsForRank,
} from '../game/GameBalance.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, registerGameSheet, recordsHeaderButton, royalSwitchButton } from './GameSheetFit.js';
const TABLE_STAKE_KEY = 'casino_bero_table_stake_v1';

// Ruota da 25 tasche (v5.14.0): tasca 0 Verde, poi 12 Rosse e 12 Nere alternate.
// Probabilità reali sulle tasche; quote in ../game/GameBalance.js (ROULETTE_MULTS).
const ROULETTE_POCKET_TYPES = [
  { id: 'red', label: '🔴 Rosso', icon: '🔴', color: '#c92a2a' },
  { id: 'black', label: '⚫ Nero', icon: '⚫', color: '#1b1d24' },
  { id: 'green', label: '🟢 Verde', icon: '🟢', color: '#15803d' },
];

const POCKET_BY_ID = Object.fromEntries(ROULETTE_POCKET_TYPES.map((s) => [s.id, s]));

const ROULETTE_BETS = ROULETTE_POCKET_TYPES.map((p) => ({
  id: p.id,
  label: p.id === 'green' ? '🟢 Verde (Sogno del Berò)' : p.label,
  color: p.color,
  mult: ROULETTE_MULTS[p.id],
  matches: (pid) => pid === p.id,
}));

const BET_BY_ID = Object.fromEntries(ROULETTE_BETS.map((b) => [b.id, b]));

const WHEEL_POCKETS = (() => {
  const pockets = [{ ...POCKET_BY_ID.green, num: 0 }];
  for (let i = 1; i <= ROULETTE_POCKETS.red + ROULETTE_POCKETS.black; i += 1) {
    pockets.push({ ...POCKET_BY_ID[i % 2 === 1 ? 'red' : 'black'], num: i });
  }
  return pockets;
})();

const POCKET_COUNT = WHEEL_POCKETS.length; // 25
const SLICE_ANGLE = (Math.PI * 2) / POCKET_COUNT;
const SPIN_DURATION = 2.7; // secondi di animazione completa (più rapida dalla v5.14.0)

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
import { formatNum } from '../game/utils/MoneyFormat.js';
import { blackjackAutoHit } from '../game/AutoBots.js';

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

    this._pickedSector = 'red';
    this._ballsWanted = null;
    this._balls = []; // palline sulla ruota: { angle, r, trail, landedIdx }
    this._rouletteResult = null;
    this._bj = null;
    this._showRecords = false;

    // Stato ruota & pallina Roulette
    this._wheelAngle = -Math.PI / 2;
    this._balls = [];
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
    registerGameSheet(this.root);
  }

  open(gameType = 'roulette') {
    this._stopAnimationLoop();
    this.gameType = gameType;
    this._rouletteResult = null;
    this._bj = null;
    this._showRecords = false;
    this._spinState = null;
    this._balls = [];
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

  // --- 🤖 Autoplay (v5.62.0) ---------------------------------------------------------
  autoKind() {
    return this.gameType === 'blackjack' ? 'auto' : 'raffica';
  }

  _autoBtn() {
    if (this._showRecords) return null;
    const sel = this.gameType === 'blackjack' ? '[data-action="bj-again"], [data-action="bj-deal"]' : '[data-action="spin"]';
    const btn = this.root?.querySelector(sel);
    return btn && !btn.disabled ? btn : null;
  }

  autoReady() {
    return !this.autoBusy() && Boolean(this._autoBtn());
  }

  autoPlay() {
    const btn = this._autoBtn();
    if (!btn) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    if (this.gameType === 'blackjack') return Boolean(this._bj && !this._bj.done);
    return Boolean(this._spinState);
  }

  autoStep() {
    if (this.gameType !== 'blackjack') {
      this.root?.querySelector('[data-action="skip-spin"]')?.click();
      return;
    }
    const bj = this._bj;
    if (!bj || bj.done) return;
    const h = bj.hands[bj.active];
    if (!h) return;
    const up = bj.dealer[0]?.val ?? 10;
    const act = blackjackAutoHit(scoreHand(h.cards), up) ? 'bj-hit' : 'bj-stand';
    this.root?.querySelector(`[data-action="${act}"]`)?.click();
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

  /** Palline insieme sbloccate dal rank, ridotte a quelle pagabili. */
  _rouletteBallsCount(stake = this._validStake()) {
    const max = rouletteBallsForRank(this.gameState.getGameRank('roulette'));
    const want = this._ballsWanted == null ? max : Math.min(this._ballsWanted, max);
    const affordable = stake > 0 ? Math.floor(this.gameState.money / stake) : 1;
    return Math.max(1, Math.min(want, affordable || 1));
  }

  _renderRoulette() {
    const gs = this.gameState;
    const validStake = this._validStake();
    this.stake = validStake;
    const sleepy = gs.isSleepyTime();
    const isSpinning = Boolean(this._spinState);
    if (!BET_BY_ID[this._pickedSector]) this._pickedSector = 'red';

    const sectorsHtml = ROULETTE_BETS.map(
      (b) => `
        <button type="button" class="dish-card roulette-sector-btn ${this._pickedSector === b.id ? 'selected' : ''}" data-action="pick-sec" data-id="${b.id}" ${sleepy || isSpinning ? 'disabled' : ''}>
          <div class="dish-main">
            <span class="roulette-swatch" style="background:${b.color}"></span>
            <div class="dish-name">${b.label}</div>
          </div>
          <div class="dish-odds">${Math.round(b.mult * gs.getGameWinMultiplier('roulette') * 100) / 100}x</div>
        </button>
      `
    ).join('');

    const presets = this._getPresets();
    const maxCap = this._maxCap();
    const stakesHtml = presets
      .map(
        (amt) =>
          `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt || isSpinning ? 'disabled' : ''}>${formatNum(amt)} €</button>`
      )
      .join('');
    const allInFallbackHtml =
      gs.money > 0 && gs.money < presets[0]
        ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin" ${isSpinning ? 'disabled' : ''}>ALL-IN (${formatNum(gs.money)} €)</button>`
        : '';

    const maxBalls = rouletteBallsForRank(gs.getGameRank('roulette'));
    const balls = this._rouletteBallsCount(validStake);
    const ballBtns = Array.from({ length: maxBalls }, (_, i) => i + 1)
      .map(
        (n) =>
          `<button type="button" class="stake-btn ${balls === n ? 'active' : ''}" data-action="roul-balls" data-n="${n}" ${isSpinning || gs.money < validStake * n ? 'disabled' : ''}>${n} ⚪</button>`
      )
      .join('');
    const ballsHtml = maxBalls > 1 ? `<div class="multi-count-row"><span>⚪ Palline insieme:</span>${ballBtns}</div>` : '';

    const r = this._rouletteResult;
    const landedTxt = r ? r.landed.map((p) => `${p.icon} ${p.num}`).join(' · ') : '';
    const resHtml =
      r
        ? `
          <div class="result-banner ${r.won ? 'win' : 'loss'} ${isSpinning ? 'result-hold' : ''}">
            <div class="result-title">🎡 Uscito: ${landedTxt}</div>
            <div class="result-quote">${r.text}</div>
          </div>
        `
        : '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>';

    const pickedLabel = BET_BY_ID[this._pickedSector]?.label || '';
    const wheelBlockHtml =
      !sleepy || isSpinning
        ? `
        <div class="roulette-stage">
          <div class="roulette-wheel-wrap">
            <canvas class="roulette-canvas" width="268" height="268" data-ref="rouletteCanvas"></canvas>
            <div class="roulette-status-pill" data-ref="rouletteStatus">
              ${isSpinning ? '⚪ Pallina in corsa...' : r ? landedTxt : `🎯 Puntato: ${pickedLabel}`}
            </div>
          </div>
        </div>
      `
        : '';

    const spinLabel =
      balls > 1
        ? `🎡 Lancia ${balls} Palline (${formatNum(validStake * balls)} € · ⏱️ +${GAME_MINUTES.roulette * balls}m)`
        : `🎡 Lancia la Pallina (⏱️ +${GAME_MINUTES.roulette}m)`;

    const recordsKey = 'roulette';
    this.root.innerHTML = `
      <div class="modal-sheet ${this._showRecords ? 'records-view' : ''}">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${formatNum(maxCap)} € · ⏱️ +${GAME_MINUTES.roulette}m/pallina${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}</div>
            <h2 class="modal-title">🎡 Roulette della Friggitora</h2>
            <div class="modal-sub">Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <div class="modal-header-actions">
            ${royalSwitchButton(gs, 'roulette', false, isSpinning)}
            ${recordsHeaderButton('toggle-casino-records', this._showRecords, isSpinning)}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>

        <div class="modal-body">
          ${
            this._showRecords
              ? '<div data-ref="casinoRecordsMount"></div>'
              : `
          ${rankBadgeHtml(gs, recordsKey)}
          ${
            sleepy && !isSpinning
              ? this._sleepyCardHtml()
              : `
                <div class="stake-section game-action-bar">
                  <div class="stake-header">
                    <span>Puntata a pallina: <strong>${formatNum(validStake)} €</strong></span>
                    <span>Max tavolo: ${formatNum(maxCap)} €</span>
                  </div>
                  <div class="stake-row">
                    ${stakesHtml}
                    ${allInFallbackHtml}
                  </div>
                  ${ballsHtml}
                  ${
                    isSpinning
                      ? '<button type="button" class="btn-primary game-skip-btn" data-action="skip-spin">⏭️ Skip · Salta Animazione</button>'
                      : `<button type="button" class="btn-primary" data-action="spin" ${validStake > 0 ? '' : 'disabled'}>${spinLabel}</button>`
                  }
                </div>
              `
          }
          ${resHtml}
          <div class="roulette-layout">
            ${wheelBlockHtml}
            ${sleepy && !isSpinning ? '' : `<div class="dish-list roulette-sectors-grid">${sectorsHtml}</div>`}
          </div>
          `
          }
        </div>
      </div>
    `;
    fitGameSheet(this.root);

    this._bindCommon();
    this._setupRouletteCanvas();

    this.root.querySelectorAll('[data-action="pick-sec"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinState) return;
        this._pickedSector = b.dataset.id;
        this.render();
      })
    );
    this.root.querySelectorAll('[data-action="roul-balls"]').forEach((b) =>
      b.addEventListener('click', () => {
        if (this._spinState) return;
        this._ballsWanted = Number(b.dataset.n) || 1;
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
      const n = this._rouletteBallsCount(bet);
      if (bet <= 0 || !gs.spendChips(bet * n)) return;
      this._startRouletteSpin(bet, n);
    });
  }

  /** Prossima carta della mano: quella sbirciata, se c'è. */
  _takeBjCard(h) {
    if (h.peek) {
      const c = h.peek;
      h.peek = null;
      return c;
    }
    return drawPlayerHitCard(h.cards);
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
    // Dimensione a video decisa dal CSS (si adatta alla scheda); il disegno resta a 268.
    canvas.style.width = '';
    canvas.style.height = '';

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._wheelCtx = ctx;
      this._drawRouletteWheel(cssSize);
    }

    this._startAnimationLoop();
  }

  _startRouletteSpin(bet, ballsCount = 1) {
    const gs = this.gameState;
    const betSpec = BET_BY_ID[this._pickedSector] || ROULETTE_BETS[0];
    const pityActive = ROULETTE_PITY.bets.includes(betSpec.id) && gs.shouldTriggerRoulettePity();

    const wheelStart = this._wheelAngle;
    const wheelDelta = (1.6 + Math.random() * 0.8) * Math.PI * 2;
    const wheelEnd = wheelStart + wheelDelta;
    const tDrop = 0.5;
    const tSettle = 0.84;
    const wheelEase = (t) => 1 - Math.pow(1 - t, 2.25);
    const wheelAtSettle = wheelStart + wheelDelta * wheelEase(tSettle);

    const targets = [];
    for (let b = 0; b < ballsCount; b += 1) {
      let idx;
      if (b === 0 && pityActive) {
        const matching = [];
        for (let i = 0; i < POCKET_COUNT; i += 1) if (betSpec.matches(WHEEL_POCKETS[i].id)) matching.push(i);
        idx = matching[Math.floor(Math.random() * matching.length)] ?? 0;
      } else {
        // Probabilità reali sulle 25 tasche della ruota.
        idx = Math.floor(Math.random() * POCKET_COUNT);
      }
      targets.push(idx);
    }
    if (pityActive) gs.consumeRoulettePityWin();
    // Perk Maestro (Rank 10): 3 caselle d'oro a caso per giro, vincita doppia se la pallina ci finisce.
    this._goldPockets = new Set();
    if (gs.hasMasterPerk?.('roulette')) {
      while (this._goldPockets.size < 3) this._goldPockets.add(Math.floor(Math.random() * POCKET_COUNT));
    }

    // Ogni pallina parte in senso anti-orario con giri e ritardi diversi e atterra nella
    // sua tasca al momento tSettle (ruota e tasca coincidono per tutte).
    const ballSpecs = targets.map((targetPocketIdx, b) => {
      const pocketCenterAtSettle = wheelAtSettle + (targetPocketIdx + 0.5) * SLICE_ANGLE;
      const ballTurns = 3.6 + Math.random() * 1.2 + b * 0.35;
      return {
        targetPocketIdx,
        pocketCenterAtSettle,
        ballStart: pocketCenterAtSettle + ballTurns * Math.PI * 2,
        dropOffset: b * 0.03,
      };
    });

    this._rouletteResult = null;
    this._balls = ballSpecs.map(() => ({ angle: 0, r: 0.875, trail: [], landedIdx: -1 }));
    this._spinState = {
      bet,
      pickedSector: this._pickedSector,
      pityActive,
      ballSpecs,
      startTime: performance.now(),
      duration: SPIN_DURATION * 1000,
      wheelStart,
      wheelDelta,
      wheelEnd,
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

    // Porta ruota e palline esattamente nella posizione finale nelle loro tasche
    this._wheelAngle = st.wheelEnd;
    this._balls = st.ballSpecs.map((spec) => ({
      angle: st.wheelEnd + (spec.targetPocketIdx + 0.5) * SLICE_ANGLE,
      r: 0.595,
      trail: [],
      landedIdx: spec.targetPocketIdx,
    }));
    this._spinState = null;

    this._resolveRouletteOutcome(st);
    if (shouldRender && this.isOpen) {
      this.render();
    }
  }

  _resolveRouletteOutcome(st) {
    const gs = this.gameState;
    const { bet, pickedSector } = st;
    const betSpec = BET_BY_ID[pickedSector] || ROULETTE_BETS[0];
    const landed = st.ballSpecs.map((s) => WHEEL_POCKETS[s.targetPocketIdx]);
    const goldHit = st.ballSpecs.map((s) => Boolean(this._goldPockets?.has(s.targetPocketIdx)));
    let goldWins = 0;
    const mercMult = gs.getMercoldiMultiplier();
    const winMult = gs.getGameWinMultiplier('roulette');
    let totalWon = 0;
    let hits = 0;
    landed.forEach((pocket, i) => {
      // Più palline insieme contano come una partita sola per il rank.
      const rankPlays = i === 0 ? undefined : 0;
      if (betSpec.matches(pocket.id)) {
        const payout = Math.round(bet * betSpec.mult * winMult * (goldHit[i] ? 2 : 1));
        if (goldHit[i]) goldWins += 1;
        gs.addChips(payout);
        totalWon += payout;
        hits += 1;
        gs.recordLedger('roulette', { spent: bet, won: payout, play: true, rankPlays });
        gs.submitRecord('roulette', payout, `${betSpec.label} (${betSpec.mult}x)`);
        gs.recordRouletteOutcome(true);
        gs.recordMercoldiWinIfActive();
      } else {
        gs.recordLedger('roulette', { spent: bet, won: 0, play: true, rankPlays });
        gs.recordRouletteOutcome(false);
      }
    });
    const spent = bet * landed.length;
    const isJackpot = pickedSector === 'green' && hits > 0;
    const merc = (mercMult > 1 ? ' con il Mercoldì!' : '') + (goldWins ? ` · 🟡 PALLINA D’ORO ×2${goldWins > 1 ? ` (${goldWins})` : ''}` : '');
    const shownMult = Math.round(betSpec.mult * winMult * 100) / 100;
    if (hits > 0) {
      gs.emitSound(isJackpot ? 'jackpot' : 'win');
      if (isJackpot) gs.emitConfetti();
      const many = landed.length > 1 ? `${hits} palline su ${landed.length} sul ${betSpec.label}` : `Preso con ${betSpec.label}`;
      const net = totalWon - spent;
      this._rouletteResult = {
        won: totalWon >= spent,
        landed,
        text: isJackpot
          ? `SOGNO DEL BERÒ! ${many} (${shownMult}x${merc}): +${formatNum(totalWon)} €!`
          : `${many} (${shownMult}x${merc})! Incassi +${formatNum(totalWon)} €${landed.length > 1 ? ` · netto ${net >= 0 ? '+' : ''}${formatNum(net)} €` : ''}!`,
      };
      const cz = gs.takeCrazyBonus?.('roulette');
      if (cz) {
        const r = this._rouletteResult;
        r.text = `${r.text.replace(`+${formatNum(totalWon)} €`, `+${formatNum(totalWon + cz.extra)} €`)} ${cz.text}`;
        r.won = true;
      }
    } else {
      gs.emitSound('loss');
      this._rouletteResult = {
        won: false,
        landed,
        text: `Niente da fare stavolta (-${formatNum(spent)} €), gira ancora!`,
      };
    }
    gs.advanceClock(GAME_MINUTES.roulette * landed.length);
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
        // Rotazione lenta da casinò quando la ruota è a riposo (palline ferme nelle tasche)
        const idleOmega = 0.28;
        this._wheelAngle += idleOmega * dt;
        for (const ball of this._balls) {
          if (ball.landedIdx >= 0) ball.angle = this._wheelAngle + (ball.landedIdx + 0.5) * SLICE_ANGLE;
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

    st.ballSpecs.forEach((spec, b) => {
      const ball = this._balls[b];
      if (!ball) return;
      const tDrop = Math.min(st.tSettle - 0.1, st.tDrop + spec.dropOffset);
      if (t < st.tSettle) {
        const u = t / st.tSettle;
        const ballEase = 1 - Math.pow(1 - u, 2.65);
        let angle = spec.ballStart + (spec.pocketCenterAtSettle - spec.ballStart) * ballEase;
        if (t < tDrop) {
          ball.r = R_TRACK - b * 0.012;
        } else {
          // Caduta dal binario esterno + rimbalzi sui divisori metallici
          const d = (t - tDrop) / (st.tSettle - tDrop);
          const baseR = R_TRACK - (R_TRACK - R_POCKET) * Math.pow(d, 1.35);
          ball.r = baseR + Math.abs(Math.sin(d * Math.PI * 3.2)) * 0.085 * (1 - d);
          angle += Math.sin(d * Math.PI * 6.4) * 0.045 * (1 - d);
        }
        ball.angle = angle;
        ball.trail.push({ angle: ball.angle, r: ball.r });
        if (ball.trail.length > 7) ball.trail.shift();
      } else {
        const s = (t - st.tSettle) / (1 - st.tSettle);
        const decay = Math.exp(-s * 5.5);
        ball.angle = this._wheelAngle + (spec.targetPocketIdx + 0.5) * SLICE_ANGLE + Math.sin(s * Math.PI * 5) * 0.03 * decay;
        ball.r = R_POCKET + Math.abs(Math.sin(s * Math.PI * 3)) * 0.025 * decay;
        ball.landedIdx = spec.targetPocketIdx;
        ball.trail = [];
      }
    });

    // Ticchettio sonoro sul passaggio della prima pallina
    const first = this._balls[0];
    if (first && t < st.tSettle) {
      const relAngle = first.angle - this._wheelAngle;
      const tickStep = t < st.tDrop ? Math.PI / 4 : SLICE_ANGLE;
      const tickIdx = Math.floor(relAngle / tickStep);
      if (tickIdx !== st.lastTickIdx) {
        st.lastTickIdx = tickIdx;
        this.gameState.emitSound('rouletteTick');
      }
    }

    const statusEl = this.root.querySelector('[data-ref="rouletteStatus"]');
    if (statusEl) {
      statusEl.textContent =
        t < st.tDrop
          ? st.ballSpecs.length > 1
            ? `⚪ ${st.ballSpecs.length} palline in corsa...`
            : '⚪ Lancio della pallina...'
          : t < st.tSettle
            ? '💥 Rimbalzano sulle tasche...'
            : `🎯 ${st.ballSpecs.map((s) => `${WHEEL_POCKETS[s.targetPocketIdx].icon} ${WHEEL_POCKETS[s.targetPocketIdx].num}`).join(' · ')}`;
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
      const isLanded = this._balls.some((b) => b.landedIdx === i);
      const isPicked = pickedSpec.matches(sector.id);

      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(startA) * innerPocketR, cy + Math.sin(startA) * innerPocketR);
      ctx.arc(cx, cy, outerPocketR, startA, endA);
      ctx.arc(cx, cy, innerPocketR, endA, startA, true);
      ctx.closePath();

      ctx.fillStyle = sector.color;
      ctx.fill();
      if (this._goldPockets?.has(i)) {
        ctx.fillStyle = `rgba(250, 204, 21, ${0.55 + pulse * 0.25})`;
        ctx.fill();
      }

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
      ctx.font = 'bold 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff7e0';
      ctx.fillText(String(sector.num), 0, 0);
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
    for (const ball of this._balls) {
      // Scia durante la corsa
      for (let i = 0; i < ball.trail.length; i += 1) {
        const pt = ball.trail[i];
        const alpha = ((i + 1) / (ball.trail.length + 1)) * 0.32;
        const bx = cx + Math.cos(pt.angle) * (pt.r * R);
        const by = cy + Math.sin(pt.angle) * (pt.r * R);
        ctx.beginPath();
        ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 252, 238, ${alpha.toFixed(3)})`;
        ctx.fill();
      }

      const bx = cx + Math.cos(ball.angle) * (ball.r * R);
      const by = cy + Math.sin(ball.angle) * (ball.r * R);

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

  /** Mani insieme sbloccate dal rank, ridotte a quelle pagabili. */
  _bjHandsCount(stake = this._validStake()) {
    const max = blackjackHandsForRank(this.gameState.getGameRank('blackjack'));
    const want = this._bjHandsWanted == null ? max : Math.min(this._bjHandsWanted, max);
    const affordable = stake > 0 ? Math.floor(this.gameState.money / stake) : 1;
    return Math.max(1, Math.min(want, affordable || 1));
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
            ? '<span class="bj-card hidden-card">🂠</span>'
            : `<span class="bj-card ${c.red ? 'red' : ''}">${c.label}</span>`
        )
        .join('');

    const presets = this._getPresets();
    const maxCap = this._maxCap();
    const maxHands = blackjackHandsForRank(gs.getGameRank('blackjack'));
    let bjBody = '';
    if (!this._bj && sleepy) {
      bjBody = this._sleepyCardHtml();
    } else if (!this._bj) {
      const hands = this._bjHandsCount(validStake);
      const stakesHtml = presets
        .map(
          (amt) =>
            `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt ? 'disabled' : ''}>${formatNum(amt)} €</button>`
        )
        .join('');
      const allInFallbackHtml =
        gs.money > 0 && gs.money < presets[0]
          ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin">ALL-IN (${formatNum(gs.money)} €)</button>`
          : '';
      const handBtns = Array.from({ length: maxHands }, (_, i) => i + 1)
        .map(
          (n) =>
            `<button type="button" class="stake-btn ${hands === n ? 'active' : ''}" data-action="bj-hands" data-n="${n}" ${gs.money < validStake * n ? 'disabled' : ''}>${n} ${n === 1 ? 'mano' : 'mani'}</button>`
        )
        .join('');
      const handsHtml = maxHands > 1 ? `<div class="multi-count-row"><span>🃏 Mani insieme:</span>${handBtns}</div>` : '';
      const dealCost = hands > 1 ? `${hands} mani · ${formatNum(validStake * hands)} € · ` : '';
      bjBody = `
        <div class="stake-section game-action-bar">
          <div class="stake-header">
            <span>Puntata mano: <strong>${formatNum(validStake)} €</strong></span>
            <span>Max: ${formatNum(maxCap)} €</span>
          </div>
          <div class="stake-row">
            ${stakesHtml}
            ${allInFallbackHtml}
          </div>
          ${handsHtml}
          <button type="button" class="btn-primary" data-action="bj-deal" ${validStake > 0 ? '' : 'disabled'}>
            🃏 Dai le Carte (${dealCost}⏱️ +${GAME_MINUTES.blackjack * hands}m)
          </button>
        </div>
        <div class="game-note">Sfida <strong>La Friggitora</strong> a 21: chi si avvicina di più senza sballare vince.</div>
      `;
    } else {
      const bj = this._bj;
      const dScore = bj.done ? scoreHand(bj.dealer) : bj.dealer[0].val;
      const multi = bj.hands.length > 1;
      const handsHtml = bj.hands
        .map((h, i) => {
          const sc = scoreHand(h.cards);
          const cur = !bj.done && i === bj.active;
          const tag = h.result ? ` · ${h.result.short}` : h.done ? ' · ✋' : '';
          const name = multi ? `${cur ? '👉 ' : ''}Mano ${i + 1}` : '🛋️ Berò';
          return `
            <div class="bj-hand ${cur ? 'bj-hand-active' : ''} ${h.result ? `bj-hand-${h.result.tone}` : ''}">
              <div class="bj-label">${name} (${sc}) · ${formatNum(h.bet)} €${tag}</div>
              <div class="bj-cards">${renderCards(h.cards, false)}</div>
            </div>`;
        })
        .join('');
      const curHand = bj.hands[bj.active];
      const againCost = formatNum(bj.hands.length * bj.baseBet);
      const doneHtml = sleepy
        ? `<button type="button" class="btn-primary" data-action="sleep">🌙 Sono le ${gs.clockText}! Vai a Dormire</button>`
        : `<button type="button" class="btn-primary" data-action="bj-again">🔁 Stessa Puntata (${formatNum(againCost)} €)</button>
           <button type="button" class="btn-secondary" data-action="bj-reset">🃏 Cambia Puntata</button>`;
      const doubleHtml =
        curHand && curHand.cards.length === 2 && gs.canAfford(curHand.bet)
          ? `<button type="button" class="btn-secondary" data-action="bj-double">⚡ Raddoppia (+${formatNum(curHand.bet)} €)</button>`
          : '';
      bjBody = `
        ${
          bj.done
            ? `
              <div class="game-action-bar">
                <div class="jeep-actions">${doneHtml}</div>
              </div>
              <div class="result-banner ${bj.tone}">
                <div class="result-title">${bj.resultTitle}</div>
                <div class="result-quote">${bj.resultMsg}</div>
              </div>`
            : `
              <div class="game-action-bar jeep-actions bj-actions">
                ${curHand?.peek ? `<div class="bj-peek">👀 Prossima carta: <strong>${curHand.peek.label}</strong></div>` : ''}
                ${gs.hasMasterPerk?.('blackjack') && curHand && !curHand.peeked ? '<button type="button" class="btn-secondary" data-action="bj-peek">👀 Sbircia</button>' : ''}
                <button type="button" class="btn-primary" data-action="bj-hit">➕ Carta</button>
                <button type="button" class="btn-secondary" data-action="bj-stand">✋ Stai</button>
                ${doubleHtml}
              </div>`
        }
        <div class="bj-table">
          <div class="bj-hand">
            <div class="bj-label">👩 La Friggitora (${bj.done ? dScore : `${dScore} + ?`})</div>
            <div class="bj-cards">${renderCards(bj.dealer, !bj.done)}</div>
          </div>
          ${multi ? `<div class="bj-hands-grid">${handsHtml}</div>` : handsHtml}
        </div>
      `;
    }

    const friggitoraDebuff = Boolean(gs.isFriggitoraDebuffedToday?.());
    const debuffBannerHtml =
      friggitoraDebuff && !sleepy
        ? '<div class="game-note win">🍳 <strong>Friggitora distratta:</strong> oggi al Blackjack sballa molto più facilmente!</div>'
        : '';

    this.root.innerHTML = `
      <div class="modal-sheet ${this._showRecords ? 'records-view' : ''}">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⏰ ${gs.clockText} · Max ${formatNum(maxCap)} € · ⏱️ +${GAME_MINUTES.blackjack}m/mano${gs.isMercoldi() ? ' · 🎺 MERCOLDÌ 1.25x!' : ''}${friggitoraDebuff ? ' · 🍳 FRIGGITORA DISTRATTA!' : ''}</div>
            <h2 class="modal-title">🃏 Blackjack del Divano</h2>
            <div class="modal-sub">Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <div class="modal-header-actions">
            ${recordsHeaderButton('toggle-casino-records', this._showRecords, Boolean(this._bj && !this._bj.done))}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>

        <div class="modal-body">${
          this._showRecords
            ? '<div data-ref="casinoRecordsMount"></div>'
            : `${rankBadgeHtml(gs, 'blackjack')}${debuffBannerHtml}${bjBody}`
        }</div>
      </div>
    `;
    fitGameSheet(this.root);

    this._bindCommon();

    this.root.querySelectorAll('[data-action="bj-hands"]').forEach((b) =>
      b.addEventListener('click', () => {
        this._bjHandsWanted = Number(b.dataset.n) || 1;
        this.render();
      })
    );
    this.root.querySelector('[data-action="bj-deal"]')?.addEventListener('click', () => this._dealBlackjack());
    this.root.querySelector('[data-action="bj-again"]')?.addEventListener('click', () => {
      const prev = this._bj;
      this._bj = null;
      if (prev) {
        this._setStake(prev.baseBet);
        this._bjHandsWanted = prev.hands.length;
      }
      this._dealBlackjack();
    });

    this.root.querySelector('[data-action="bj-hit"]')?.addEventListener('click', () => {
      const h = this._bj && !this._bj.done ? this._bj.hands[this._bj.active] : null;
      if (!h) return;
      gs.emitSound('click');
      h.cards.push(this._takeBjCard(h));
      if (scoreHand(h.cards) >= 21) this._nextBlackjackHand();
      this.render();
    });

    this.root.querySelector('[data-action="bj-peek"]')?.addEventListener('click', () => {
      const h = this._bj && !this._bj.done ? this._bj.hands[this._bj.active] : null;
      if (!h || h.peeked || !gs.hasMasterPerk?.('blackjack')) return;
      // Sbirciata (Perk Maestro): 1 volta per mano vedi la prossima carta.
      h.peeked = true;
      h.peek = drawPlayerHitCard(h.cards);
      gs.emitSound('click');
      this.render();
    });

    this.root.querySelector('[data-action="bj-stand"]')?.addEventListener('click', () => {
      if (!this._bj || this._bj.done) return;
      this._nextBlackjackHand();
      this.render();
    });

    this.root.querySelector('[data-action="bj-double"]')?.addEventListener('click', () => {
      const h = this._bj && !this._bj.done ? this._bj.hands[this._bj.active] : null;
      if (!h || h.cards.length !== 2 || !gs.spendChips(h.bet)) return;
      h.bet *= 2;
      h.cards.push(this._takeBjCard(h));
      this._nextBlackjackHand();
      this.render();
    });

    this.root.querySelector('[data-action="bj-reset"]')?.addEventListener('click', () => {
      this._bj = null;
      this.render();
    });
  }

  /** Distribuisce: una o più mani del Berò contro una sola mano della Friggitora. */
  _dealBlackjack() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) {
      gs.notifyJuveBlock();
      return;
    }
    if (gs.isSleepyTime()) {
      this.render();
      return;
    }
    const bet = this._validStake();
    const n = this._bjHandsCount(bet);
    if (bet <= 0 || !gs.spendChips(bet * n)) return;
    gs.emitSound('click');
    const pityActive = gs.shouldTriggerPityWin();
    const debuffActive = Boolean(gs.isFriggitoraDebuffedToday?.());
    const dealHand = () => {
      const cards = [drawCard(), drawCard()];
      // Leggero boost alle mani iniziali del giocatore (evita troppo spesso mani deboli 12-15)
      const init = scoreHand(cards);
      if (init >= 12 && init <= 15 && Math.random() < BJ.playerInitBoost) cards[1] = drawCard((r) => r.val >= 9);
      return cards;
    };
    let dealer;
    const hands = [];
    if (pityActive) {
      hands.push([
        { label: 'A♠', val: 11, red: false },
        { label: 'K♥', val: 10, red: true },
      ]);
      dealer = [
        { label: '9♣', val: 9, red: false },
        { label: '8♦', val: 8, red: true },
      ];
      gs.consumePityWin();
    } else {
      dealer = debuffActive
        ? [drawCard((r) => r.val >= 4 && r.val <= 6), drawCard((r) => r.val >= 7 && r.val <= 10)]
        : [drawCard(), drawCard()];
      // Evita che la Friggitora faccia troppo spesso 21 secco in faccia al giocatore
      if (scoreHand(dealer) === 21 && Math.random() < BJ.dealerNaturalDodge) dealer[1] = drawCard((r) => r.val <= 8);
    }
    while (hands.length < n) hands.push(dealHand());
    this._bj = {
      baseBet: bet,
      hands: hands.map((cards) => ({ cards, bet, done: false, natural: scoreHand(cards) === 21, result: null })),
      dealer,
      active: 0,
      done: false,
      pityActive,
      debuffActive,
    };
    for (const h of this._bj.hands) if (h.natural) h.done = true;
    this._bj.active = this._bj.hands.findIndex((h) => !h.done);
    if (this._bj.active < 0) this._finishBlackjack();
    this.render();
  }

  /** Chiude la mano in corso e passa alla prossima; finite tutte, gioca il banco. */
  _nextBlackjackHand() {
    const bj = this._bj;
    bj.hands[bj.active].done = true;
    const next = bj.hands.findIndex((h, i) => i > bj.active && !h.done);
    if (next >= 0) bj.active = next;
    else this._finishBlackjack();
  }

  _finishBlackjack() {
    const bj = this._bj;
    const gs = this.gameState;
    bj.done = true;
    const friggitoraDebuff = Boolean(bj.debuffActive || gs.isFriggitoraDebuffedToday?.());
    // Il banco pesca solo se almeno una mano è ancora in gioco (non sballata e non 21 secco).
    const anyAlive = bj.hands.some((h) => scoreHand(h.cards) <= 21 && !h.natural);
    const dealerStandAt = friggitoraDebuff ? BJ.debuff.dealerStandAt : BJ.dealerStandAt;
    if (anyAlive) {
      while (scoreHand(bj.dealer) < dealerStandAt) bj.dealer.push(drawDealerHitCard(bj.dealer, friggitoraDebuff));
    }
    const dScore = scoreHand(bj.dealer);
    const mercMult = gs.getMercoldiMultiplier();
    const winMult = gs.getGameWinMultiplier('blackjack');
    const bjNaturalMult = gs.hasPatronTalent?.('hot_hand') ? BJ.naturalMultHotHand : BJ.naturalMult;
    let totalBet = 0;
    let totalWon = 0;
    let anyCrit = false;
    let naturals = 0;
    bj.hands.forEach((h, i) => {
      const pScore = scoreHand(h.cards);
      // Più mani insieme contano come una partita sola per il rank.
      const rankPlays = i === 0 ? undefined : 0;
      totalBet += h.bet;
      if (pScore > 21) {
        const hrRefund = gs.tryHighRollerRefund?.(h.bet) || 0;
        totalWon += hrRefund;
        h.result = {
          tone: 'loss',
          short: hrRefund ? `💥 sballata (🛡️ +${formatNum(hrRefund)} €)` : '💥 sballata',
        };
        gs.recordLedger('blackjack', { spent: h.bet, won: hrRefund, play: true, rankPlays });
        gs.recordGamblingOutcome(false);
        return;
      }
      let payout = 0;
      if (h.natural && dScore !== 21) {
        const boosted = gs.applyPatronWinBoost(Math.round(h.bet * bjNaturalMult * winMult), { isCasinoGame: true });
        payout = boosted.amount;
        anyCrit = anyCrit || boosted.isCrit;
        naturals += 1;
        h.result = { tone: 'win', short: `🌟 Blackjack +${formatNum(payout)} €` };
      } else if (dScore > 21 || pScore > dScore) {
        const boosted = gs.applyPatronWinBoost(Math.round(h.bet * 2 * winMult), { isCasinoGame: true });
        payout = boosted.amount;
        anyCrit = anyCrit || boosted.isCrit;
        h.result = { tone: 'win', short: `🎉 +${formatNum(payout)} €` };
      } else if (pScore === dScore) {
        payout = h.bet;
        h.result = { tone: 'info', short: '🤝 pari' };
      } else {
        h.result = { tone: 'loss', short: '👩 persa' };
      }
      if (payout > 0) gs.addChips(payout);
      totalWon += payout;
      if (h.result.tone === 'win') {
        gs.recordLedger('blackjack', { spent: h.bet, won: payout, play: true, rankPlays });
        gs.submitRecord('blackjack', payout, h.natural ? `Blackjack 21 (puntata ${formatNum(h.bet)}€)` : `${pScore} vs ${dScore}`);
        gs.recordGamblingOutcome(true);
        gs.recordMercoldiWinIfActive();
      } else if (h.result.tone === 'loss') {
        gs.recordLedger('blackjack', { spent: h.bet, won: 0, play: true, rankPlays });
        gs.recordGamblingOutcome(false);
      } else {
        gs.recordLedger('blackjack', { spent: h.bet, won: h.bet, play: true, rankPlays });
        gs.markGameplayAction();
      }
    });
    const net = totalWon - totalBet;
    const wins = bj.hands.filter((h) => h.result.tone === 'win').length;
    const extra = `${anyCrit ? ' (⚡ CRITICO ×2!)' : ''}${mercMult > 1 ? ' (1.25x Mercoldì!)' : ''}`;
    bj.tone = net > 0 ? 'win' : net === 0 ? 'info' : 'loss';
    if (bj.hands.length === 1) {
      const h = bj.hands[0];
      const pScore = scoreHand(h.cards);
      const won = formatNum(totalWon);
      if (h.natural && dScore !== 21) bj.resultTitle = `🌟 BLACKJACK! +${formatNum(won)} €`;
      else if (h.result.tone === 'win') bj.resultTitle = dScore > 21 ? `🍳 FRIGGITORA SBALLATA! +${formatNum(won)} €` : `🎉 HAI VINTO! +${formatNum(won)} €`;
      else if (h.result.tone === 'info') bj.resultTitle = '🤝 PAREGGIO (Push)';
      else if (pScore > 21) bj.resultTitle = totalWon > 0 ? `🛡️ ASSICURAZIONE +${formatNum(won)} €` : '💥 SBALLATO!';
      else bj.resultTitle = '👩 Vince La Friggitora!';
      bj.resultMsg =
        pScore > 21 ? `Hai fatto ${pScore}. La Friggitora raccoglie il piatto!` : `Berò ${pScore} vs La Friggitora ${dScore}${extra}.`;
    } else {
      const handsN = bj.hands.length;
      if (net > 0) bj.resultTitle = `🎉 ${wins} MANI SU ${handsN}! +${formatNum(totalWon)} €`;
      else if (net === 0) bj.resultTitle = '🤝 In pari con la Friggitora';
      else bj.resultTitle = `👩 La Friggitora vince il giro (${wins}/${handsN} mani tue)`;
      const dealerTxt = dScore > 21 ? `sballata a ${dScore}` : `${dScore}`;
      bj.resultMsg = `Friggitora ${dealerTxt} · puntati ${formatNum(totalBet)} € · netto ${net >= 0 ? '+' : ''}${formatNum(net)} €${naturals ? ` · ${naturals} Blackjack!` : ''}${extra}`;
    }
    // Ruota Pazza: vincita del titolo già moltiplicata, col motivo scritto.
    const cz = gs.takeCrazyBonus?.('blackjack');
    if (cz && bj.resultTitle) {
      const from = `+${formatNum(totalWon)} €`;
      const to = `+${formatNum(totalWon + cz.extra)} €`;
      bj.resultTitle = `${bj.resultTitle.includes(from) ? bj.resultTitle.replace(from, to) : `${bj.resultTitle} ${to}`} 🎡 ×${cz.mult}`;
      bj.resultMsg = `${bj.resultMsg} · ${cz.text}`;
      bj.tone = 'win';
    }
    if (naturals || anyCrit) {
      gs.emitSound('jackpot');
      gs.emitConfetti();
    } else gs.emitSound(net > 0 ? 'win' : net === 0 ? 'click' : 'loss');
    gs.advanceClock(GAME_MINUTES.blackjack * bj.hands.length);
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
        this._balls = [];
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

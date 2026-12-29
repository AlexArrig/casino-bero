import { BriscolaTableEngine } from './BriscolaRenderer.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, registerGameSheet } from './GameSheetFit.js';
import { DartsBoardEngine, FoosballTableEngine } from './FoosballAndDartsEngines.js';
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import {
  BRISCOLA_MULTS,
  DARTS_TIERS,
  FOOSBALL_MODES,
  foosballMode,
  GAME_MINUTES,
  PLINKO_MODES,
  PLINKO_ROWS,
  RACE_ODDS,
  briscolaMinutes,
  computeMinesMultiplier,
  diceBetsFor,
  minesHintsForRank,
  dartsSwayScale,
  minesBombChances,
  minesNeighbors,
  MINES_RULES,
  raceSpeedForRank,
  diceTablesForRank,
  maxDiceForRank,
} from '../game/GameBalance.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { refreshBalanceChips } from './BalanceChip.js';
import { AUTO_BOT, briscolaAutoPick, createFoosPilot, dartsAutoTarget, minesAutoNext } from '../game/AutoBots.js';

const BAR_STAKE_KEY = 'casino_bero_bar_stake_v2';

const GAME_TABS = [
  { id: 'mines', icon: '💣', label: 'Padella' },
  { id: 'plinko', icon: '🟡', label: 'Plinko' },
  { id: 'briscola', icon: '🃏', label: 'Briscola' },
  { id: 'race', icon: '🐎', label: 'Corse' },
  { id: 'dice', icon: '🎲', label: 'Dadi' },
  { id: 'foosball', icon: '⚽', label: 'Balilla' },
  { id: 'darts', icon: '🎯', label: 'Freccette' },
];

// === 1-2. PADELLA BOMBA & PLINKO: quote in ../game/GameBalance.js ===

// === 3. BRISCOLA (40 carte o Lampo 16 carte) — dalla v5.33.0 con carte da poker ===
// Gli id dei semi restano quelli italiani (salvataggi e logica), si vedono i semi francesi.
const BRISCOLA_SUITS = [
  { id: 'denari', icon: '♦', name: 'Quadri', color: '#f87171' },
  { id: 'coppe', icon: '♥', name: 'Cuori', color: '#f87171' },
  { id: 'spade', icon: '♠', name: 'Picche', color: '#e5e7eb' },
  { id: 'bastoni', icon: '♣', name: 'Fiori', color: '#e5e7eb' },
];
const BRISCOLA_RANKS_40 = [
  { id: 'A', shortRank: 'A', num: 1, label: 'Asso', pts: 11, power: 10 },
  { id: '3', shortRank: '3', num: 3, label: 'Tre', pts: 10, power: 9 },
  { id: 'R', shortRank: 'K', num: 10, label: 'Re', pts: 4, power: 8 },
  { id: 'C', shortRank: 'Q', num: 9, label: 'Donna', pts: 3, power: 7 },
  { id: 'F', shortRank: 'J', num: 8, label: 'Fante', pts: 2, power: 6 },
  { id: '7', shortRank: '7', num: 7, label: '7', pts: 0, power: 5 },
  { id: '6', shortRank: '6', num: 6, label: '6', pts: 0, power: 4 },
  { id: '5', shortRank: '5', num: 5, label: '5', pts: 0, power: 3 },
  { id: '4', shortRank: '4', num: 4, label: '4', pts: 0, power: 2 },
  { id: '2', shortRank: '2', num: 2, label: '2', pts: 0, power: 1 },
];
const BRISCOLA_RANKS_16 = BRISCOLA_RANKS_40.filter((r) => ['A', '3', 'R', 'F'].includes(r.id));

function createBriscolaDeck(mode = 'classic') {
  const ranks = mode === 'fast' ? BRISCOLA_RANKS_16 : BRISCOLA_RANKS_40;
  const deck = [];
  for (const s of BRISCOLA_SUITS) {
    for (const r of ranks) {
      deck.push({
        uid: `${s.id}-${r.id}`,
        id: r.id,
        shortRank: r.shortRank,
        num: r.num,
        suit: s.id,
        suitIcon: s.icon,
        suitName: s.name,
        color: s.color,
        rank: r.label,
        pts: r.pts,
        power: r.power,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function doesSecondBeatFirst(first, second, briscolaSuit) {
  if (second.suit === first.suit) {
    return second.power > first.power;
  }
  return second.suit === briscolaSuit;
}

// === 4. CORSA DEI MEZZI IN VERSILIA ===
const RACERS = [
  { id: 'jeep', icon: '🚙', name: 'Jeep Avenger', ...RACE_ODDS.jeep, baseSpeed: 1.06, color: '#facc15' },
  { id: 'liberty', icon: '🛵', name: 'Liberty 150S', ...RACE_ODDS.liberty, baseSpeed: 1.01, color: '#38bdf8' },
  { id: 'muletto', icon: '🚜', name: 'Muletto Serra', ...RACE_ODDS.muletto, baseSpeed: 0.96, color: '#f97316' },
  { id: 'bici', icon: '🚲', name: 'Bici Ciclista', ...RACE_ODDS.bici, baseSpeed: 0.91, color: '#4ade80' },
];

// === 5. DADI DA BANCONE: scommesse e quote in ../game/GameBalance.js (diceBetsFor) ===
const DIE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

export class BarGamesModal {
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
    this.gameType = 'mines'; // 'mines' | 'plinko' | 'briscola' | 'race' | 'dice'
    this._savedStake = this._loadSavedStake();
    this.stake = this._savedStake ?? 25;

    this._rafId = null;
    this._timers = [];
    this._briscolaEngine = null;
    this._foosballEngine = null;
    this._dartsEngine = null;
    this._viewMode = 'play'; // 'play' | 'records'

    // Stati dei 7 giochi
    this._mines = { bombsCount: 5, active: false, bet: 0, bombs: new Set(), revealed: new Set(), hints: new Set(), hitBomb: -1, result: null };
    this._plinko = { risk: 'med', balls: [], lastResult: null, lastSlot: -1, lastTickSoundMs: 0, lastLandSoundMs: 0 };
    this._briscola = { opponent: 'polpo', mode: 'classic', active: false, bet: 0, deck: [], briscolaCard: null, playerHand: [], aiHand: [], playerPts: 0, aiPts: 0, table: null, turn: 'player', log: '', result: null };
    this._race = { pick: 'jeep', running: false, positions: [0, 0, 0, 0], eventText: '', result: null };
    this._dice = { pick: 'over7', nDice: 2, tables: null, rolling: false, faces: [[4, 5]], wins: [], result: null };
    this._foosball = { opponent: 'polpo', mode: 'medium', active: false, bet: 0, pScore: 0, aiScore: 0, result: null };
    this._darts = { active: false, bet: 0, darts: [], total: 0, lastHit: '', result: null };
  }

  _getMaxBet() {
    return this.gameState.getMaxGameBet ? this.gameState.getMaxGameBet() : 300;
  }

  _getStakesList() {
    return this.gameState.getGameBetPresets ? this.gameState.getGameBetPresets() : [50, 100, 300];
  }

  _loadSavedStake() {
    try {
      const v = Number.parseInt(window.localStorage.getItem(BAR_STAKE_KEY) || '', 10);
      return Number.isFinite(v) && v > 0 ? v : null;
    } catch {
      return null;
    }
  }

  _setStake(val) {
    const n = Number(val);
    this.stake = Number.isFinite(n) ? n : 50;
    if (this._getStakesList().includes(this.stake)) {
      this._savedStake = this.stake;
      try {
        window.localStorage.setItem(BAR_STAKE_KEY, String(this.stake));
      } catch {
        // ignore
      }
    }
  }

  _validStake() {
    if (this.gameState.money <= 0) return 0;
    const stakesList = this._getStakesList();
    const maxBet = this._getMaxBet();
    const clamped = Math.max(1, Math.min(this.stake, this.gameState.money, maxBet));
    if (stakesList.includes(clamped)) return clamped;
    if (this.gameState.money < stakesList[0]) return this.gameState.money;
    return this.gameState.resolveDefaultStake(stakesList, null);
  }

  _destroyBriscolaEngine() {
    if (this._briscolaEngine) {
      this._briscolaEngine.destroy();
      this._briscolaEngine = null;
    }
    if (this._foosballEngine) {
      this._foosballEngine.destroy();
      this._foosballEngine = null;
    }
    if (this._dartsEngine) {
      this._dartsEngine.destroy();
      this._dartsEngine = null;
    }
  }

  _stopAsync() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._destroyBriscolaEngine();
    for (const t of this._timers) clearTimeout(t);
    this._timers.length = 0;
  }

  _addTimer(fn, ms) {
    const id = setTimeout(() => {
      this._timers = this._timers.filter((x) => x !== id);
      fn();
    }, ms);
    this._timers.push(id);
    return id;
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

  open(gameType = 'mines') {
    this._stopAsync();
    const valid = GAME_TABS.some((g) => g.id === gameType) ? gameType : 'mines';
    this.gameType = valid;
    const stakesList = this._getStakesList();
    this.stake = this.gameState.resolveDefaultStake(stakesList, this._savedStake);
    this._plinko.balls = [];
    this._race.running = false;
    this._dice.rolling = false;
    this._foosball.active = false;
    this._darts.active = false;
    this._viewMode = 'play';
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    this._stopAsync();
    if (!this.isOpen) return;
    // Se il giocatore chiude mentre ha una partita attiva di Mines con almeno 1 coperchio sicuro, incassa automaticamente!
    if (this._mines.active && this._minesRiskHits() > 0) {
      this._cashoutMines(false);
    } else if (this._mines.active) {
      this._mines.active = false;
    }
    // Se ci sono patate Plinko ancora in volo, liquidale subito così non si perde mai la puntata!
    if (this._plinko.balls.length > 0) {
      const pending = this._plinko.balls.splice(0);
      for (const b of pending) {
        this._settlePlinkoBall(b, performance.now(), true);
      }
    }
    this._race.running = false;
    this._dice.rolling = false;
    this._foosball.active = false;
    this._darts.active = false;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _timeLabel() {
    switch (this.gameType) {
      case 'plinko':
        return `⏱️ +${GAME_MINUTES.plinko}m/patata`;
      case 'briscola':
        return `⏱️ +${briscolaMinutes(this._briscola.mode)}m`;
      case 'mines':
      case 'race':
      case 'dice':
      case 'foosball':
      case 'darts':
        return `⏱️ +${GAME_MINUTES[this.gameType]}m`;
      default:
        return '';
    }
  }

  /** Aggiorna il riquadro del rank senza ridisegnare il gioco (Plinko gira dal vivo). */
  _refreshRankBadge() {
    const el = this.root?.querySelector('.game-rank-badge');
    if (!el) return;
    // La riga Missione sta subito sopra il riquadro: si ridisegnano insieme.
    if (el.previousElementSibling?.classList.contains('game-quest-lines')) el.previousElementSibling.remove();
    el.outerHTML = rankBadgeHtml(this.gameState, this.gameType);
  }

  /** Quota mostrata col rank già dentro (Mercoldì e bonus di progressione inclusi). */
  _rankQuote(base, mode) {
    const q = base * this.gameState.getGameWinMultiplier(this.gameType, mode);
    return Math.round(q * 100) / 100;
  }

  _payoutWin(rawAmount, isBig = false, mode) {
    const gs = this.gameState;
    // Vincite col rank del gioco aperto (Mercoldì e bonus di progressione inclusi).
    // Gioco automatico: la Briscola senza il bonus di abilità (v5.62.0).
    const noSkillBonus = Boolean(this._autoActive && this.gameType === 'briscola');
    const mult = gs.getGameWinMultiplier(this.gameType, mode, undefined, { noSkillBonus });
    const boosted = gs.applyPatronWinBoost(Math.max(1, Math.round(rawAmount * mult)), {
      isCasinoGame: true,
    });
    const payout = boosted.amount;
    gs.addChips(payout);
    gs.recordGamblingOutcome(true);
    gs.recordMercoldiWinIfActive();
    gs.emitSound(isBig || boosted.isCrit ? 'jackpot' : 'win');
    if (isBig || boosted.isCrit) gs.emitConfetti();
    return payout;
  }

  // --- 🤖 Autoplay (v5.62.0): comandi usati da AutoPlayGames.js ---------------------------
  /** Pulsante che fa partire una partita del gioco aperto. */
  _autoPlayAction() {
    return {
      darts: 'darts-start',
      foosball: 'foos-start',
      briscola: 'brisc-start',
      mines: 'mines-start',
      plinko: 'plinko-drop',
      dice: 'dice-roll',
      race: 'race-start',
    }[this.gameType];
  }

  autoKind() {
    return ['darts', 'foosball', 'briscola', 'mines'].includes(this.gameType) ? 'auto' : 'raffica';
  }

  autoReady() {
    if (this._viewMode === 'records' || this._isBusy()) return false;
    const btn = this.root?.querySelector(`[data-action="${this._autoPlayAction()}"]`);
    return Boolean(btn && !btn.disabled);
  }

  autoPlay() {
    const btn = this.root?.querySelector(`[data-action="${this._autoPlayAction()}"]`);
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    return this._isBusy();
  }

  /** Una mossa del bot durante la partita. opt = casella a cui incassare (Padella). */
  autoStep(opt) {
    if (this.gameType === 'darts') {
      const d = this._darts;
      const eng = this._dartsEngine;
      if (!d.active || !eng || d.darts.length >= 3) return;
      // Prima punta il mirino, al passo dopo tira (il mirino oscilla davvero, come a mano).
      if (!this._autoAimed) {
        const t = dartsAutoTarget();
        eng._pointer.nx = t.nx;
        eng._pointer.ny = t.ny;
        this._autoAimed = true;
      } else {
        this._autoAimed = false;
        eng.throwDart();
      }
      return;
    }
    if (this.gameType === 'foosball') {
      const eng = this._foosballEngine;
      if (eng && !eng.autoPilot) eng.autoPilot = createFoosPilot(AUTO_BOT.foos);
      return;
    }
    if (this.gameType === 'briscola') {
      const b = this._briscola;
      if (!b.active || b.turn !== 'player' || !b.playerHand.length) return;
      const idx = briscolaAutoPick(b.playerHand, b.table?.aiCard || null, b.briscolaCard.suit, doesSecondBeatFirst);
      this._playBriscolaCard(Math.max(0, idx));
      return;
    }
    if (this.gameType === 'mines') {
      const m = this._mines;
      if (!m.active) return;
      const next = minesAutoNext(m, opt || AUTO_BOT.minesCashAt);
      if (next < 0) this._cashoutMines();
      else this._pickMinesCell(next);
    }
  }

  autoStart() {
    this._autoActive = true;
  }

  autoStop() {
    this._autoActive = false;
    this._autoAimed = false;
    if (this._foosballEngine) this._foosballEngine.autoPilot = null;
  }

  /**
   * Partita in corso nel gioco aperto. v5.62.1: guarda solo il gioco aperto (prima una Briscola
   * lasciata a metà teneva "occupati" anche Dadi, Plinko, Corsa e gli altri, e bloccava l'autoplay).
   */
  _isBusy() {
    switch (this.gameType) {
      case 'mines': return Boolean(this._mines.active);
      case 'plinko': return this._plinko.balls.length > 0;
      case 'briscola': return Boolean(this._briscola.active);
      case 'race': return Boolean(this._race.running);
      case 'dice': return Boolean(this._dice.rolling);
      case 'foosball': return Boolean(this._foosball.active);
      case 'darts': return Boolean(this._darts.active);
      default: return false;
    }
  }

  _sleepyHtml() {
    const gs = this.gameState;
    const canNight = gs.canPullAllNighter();
    return `
      <div class="result-banner loss">
        <div class="result-title">😴 Sono le ${gs.clockText}! Il Berò ha sonno</div>
        <div class="result-quote">${canNight ? 'Puoi tirare tardi fino alle 05:00 oppure andare a dormire...' : 'Sala Giochi chiusa per oggi: vai a dormire!'}</div>
      </div>
      ${canNight ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>` : ''}
      <button type="button" class="${canNight ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire → Giorno ${gs.dayNumber + 1}</button>
    `;
  }

  _stakeBarHtml(disabled = false) {
    const gs = this.gameState;
    const maxCap = this._getMaxBet();
    const stakesList = this._getStakesList();
    const validStake = this._validStake();
    this.stake = validStake;
    const allInFallbackHtml =
      gs.money > 0 && gs.money < stakesList[0]
        ? `<button type="button" class="stake-btn ${validStake === gs.money ? 'active' : ''}" data-action="stake" data-amt="allin" ${disabled ? 'disabled' : ''}>ALL-IN (${formatNum(gs.money)}€)</button>`
        : '';
    return `
      <div class="stake-section">
        <div class="stake-header">
          <span>Puntata: <strong data-ref="stakeVal">${formatNum(validStake)} €</strong></span>
          <span>Max: ${formatNum(maxCap)} €</span>
        </div>
        <div class="stake-row">
          ${stakesList
            .map(
              (amt) =>
                `<button type="button" class="stake-btn ${validStake === amt ? 'active' : ''}" data-action="stake" data-amt="${amt}" ${gs.money < amt || disabled ? 'disabled' : ''}>${formatNum(amt)} €</button>`
            )
            .join('')}
          ${allInFallbackHtml}
        </div>
      </div>
    `;
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const sleepy = gs.isSleepyTime();
    const busy = this._isBusy();
    const curTab = GAME_TABS.find((t) => t.id === this.gameType) || GAME_TABS[0];

    let bodyHtml = '';
    if (this._viewMode === 'records') {
      bodyHtml = `<div data-ref="barRecordsMount"></div>`;
    } else if (sleepy && !busy) {
      bodyHtml = this._sleepyHtml();
    } else if (this.gameType === 'mines') {
      bodyHtml = this._buildMinesBody();
    } else if (this.gameType === 'plinko') {
      bodyHtml = this._buildPlinkoBody();
    } else if (this.gameType === 'briscola') {
      bodyHtml = this._buildBriscolaBody();
    } else if (this.gameType === 'race') {
      bodyHtml = this._buildRaceBody();
    } else if (this.gameType === 'foosball') {
      bodyHtml = this._buildFoosballBody();
    } else if (this.gameType === 'darts') {
      bodyHtml = this._buildDartsBody();
    } else {
      bodyHtml = this._buildDiceBody();
    }

    const timeLabel = this._timeLabel();
    const mercBadge = gs.getMercoldiBadgeLabel ? gs.getMercoldiBadgeLabel() : (gs.isMercoldi() ? '🎺 MERCOLDÌ 1.25x!' : '');

    this._destroyBriscolaEngine();
    this.root.innerHTML = `
      <div class="modal-sheet ${(this.gameType === 'briscola' && this._briscola.active) || (this.gameType === 'foosball' && this._foosball.active) ? 'briscola-wide-sheet' : ''} ${this._viewMode === 'records' ? 'records-view' : ''}">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🕹️ Sala Giochi del Bar · ⏰ <span data-ref="barClock">${gs.clockText}</span> · ${timeLabel}${mercBadge ? ` · ${mercBadge}` : ''}</div>
            <h2 class="modal-title">${curTab.icon} ${this._getTitle()}</h2>
            <div class="modal-sub">Limite sonno: ${gs.getBedtimeLabel()}</div>
          </div>
          <div class="modal-header-actions">
            <button type="button" class="modal-records-btn ${this._viewMode === 'records' ? 'active' : ''}" data-action="view-mode" data-mode="${this._viewMode === 'records' ? 'play' : 'records'}" title="Record del Gruppo" aria-label="Record del Gruppo" ${busy ? 'disabled' : ''}>${this._viewMode === 'records' ? '🎮' : '🏆'}</button>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>

        <div class="modal-body">${
          this._viewMode === 'play'
            ? rankBadgeHtml(gs, this.gameType, this.gameType === 'briscola' ? this._briscola.mode : undefined)
            : ''
        }${bodyHtml}</div>
      </div>
    `;
    fitGameSheet(this.root);


    this._bindEvents();
    if (this._viewMode === 'records') {
      const mount = this.root.querySelector('[data-ref="barRecordsMount"]');
      if (mount) mountGameRecordsCard(mount, this.gameType, this.gameState);
      return;
    }
    if (this.gameType === 'plinko' && (!sleepy || busy)) {
      if (this._plinko.balls.length > 0) {
        this._ensurePlinkoLoop();
      } else {
        this._drawPlinkoStatic();
      }
    }
    if (this.gameType === 'briscola' && this._briscola.active) {
      const canvas = this.root.querySelector('[data-ref="briscolaCanvas"]');
      if (canvas) {
        this._briscolaEngine = new BriscolaTableEngine(canvas, {
          onPlayCard: (idx) => this._playBriscolaCard(idx),
        });
        this._briscolaEngine.setState(this._briscola);
      }
    }
    if (this.gameType === 'foosball' && this._foosball.active) {
      const canvas = this.root.querySelector('[data-ref="foosballCanvas"]');
      if (canvas) {
        this._foosballEngine = new FoosballTableEngine(canvas, {
          onSound: (s) => this.gameState.emitSound(s),
          onScoreChange: (p, ai) => {
            this._foosball.pScore = p;
            this._foosball.aiScore = ai;
            const scEl = this.root?.querySelector('[data-ref="foosScore"]');
            if (scEl) scEl.textContent = `${p} — ${ai}`;
          },
          onMatchEnd: (won, p, ai) => this._finishFoosball(won, p, ai),
        });
        this._foosballEngine.autoKeeper = Boolean(this.gameState.hasMasterPerk?.('foosball'));
        this._foosballEngine.mode = this._foosball.mode;
      }
    }
    if (this.gameType === 'darts' && this._darts.active) {
      const canvas = this.root.querySelector('[data-ref="dartsCanvas"]');
      if (canvas) {
        this._dartsEngine = new DartsBoardEngine(canvas, {
          onThrow: (hit) => this._onDartThrown(hit),
        });
        this._dartsEngine.steadyLast = Boolean(this.gameState.hasMasterPerk?.('darts'));
        this._dartsEngine.swayScale = dartsSwayScale(this.gameState.getGameRank('darts'));
        this._dartsEngine.setDarts(this._darts.darts, this._darts.darts.length < 3);
      }
    }
  }

  _getTitle() {
    if (this.gameType === 'mines') return 'Padella Bomba (Mines)';
    if (this.gameType === 'plinko') return 'Plinko delle Patate Novelle';
    if (this.gameType === 'briscola') return 'Briscola del Bar';
    if (this.gameType === 'race') return 'Corsa dei Mezzi in Versilia';
    if (this.gameType === 'foosball') return 'Calcio Balilla del Bar';
    if (this.gameType === 'darts') return 'Freccette da Bar';
    return 'Dadi da Bancone';
  }

  // =========================================================================
  // 1) PADELLA BOMBA (MINES 5x5)
  // =========================================================================
  _buildMinesBody() {
    const m = this._mines;
    const safeHits = this._minesRiskHits();
    const bonus = this._minesHintBonus();
    const curMult = this._minesBaseMult() * bonus;
    const nextMult = m.perkMult == null ? computeMinesMultiplier(m.bombsCount, safeHits + 1, 25 - (m.hints?.size || 0)) * bonus : null;
    const curCashout = Math.round(m.bet * curMult * this.gameState.getGameWinMultiplier('mines', undefined, 1));
    const hintsLeft = [...m.hints].filter((i) => !m.revealed.has(i)).length;
    const showAll = !m.active && m.result !== null;

    const cellsHtml = Array.from({ length: 25 }, (_, i) => {
      const isBomb = m.bombs.has(i);
      const isRevealed = m.revealed.has(i);
      const isBoom = m.hitBomb === i;
      const isHint = m.active && m.hints.has(i) && !isRevealed;
      let cls = 'mines-cell';
      let icon = '🍳';
      if (isHint) {
        cls += ' hint';
        icon = '✨';
      } else if (isBoom) {
        cls += ' boom';
        icon = '💥';
      } else if (isRevealed) {
        cls += ' safe';
        icon = m.counts?.has(i) ? `<span class="mines-count">${m.counts.get(i)}</span>` : '🥔';
      } else if (showAll && isBomb) {
        cls += ' reveal-bomb';
        icon = '💣';
      } else if (showAll) {
        cls += ' reveal-dim';
        icon = '✨';
      }
      return `<button type="button" class="${cls}" data-action="mines-cell" data-idx="${i}" ${!m.active || isRevealed ? 'disabled' : ''}>${icon}</button>`;
    }).join('');

    return `
      <div class="game-action-bar">
      ${
        m.active
          ? `
            <button type="button" class="btn-primary aviator-cashout" data-action="mines-cashout" ${safeHits > 0 ? '' : 'disabled'}>
              ${safeHits > 0 ? `💸 INCASSA ORA (${formatNum(curCashout)} € · ${curMult.toFixed(2)}x)` : m.hints.size ? '👆 Scopri almeno 1 padella coperta (non ✨)!' : '👆 Scopri almeno 1 coperchio!'}
            </button>
            <div class="game-note" style="text-align:center">
              Ora <strong>${curMult.toFixed(2)}x</strong> · ${nextMult != null ? `prossimo coperchio <strong>${nextMult.toFixed(2)}x</strong>` : '👃 più è rischiosa la padella, più sale'}
              ${m.perkMult != null ? `<br/>👃 Naso da Friggitora: <strong>${Math.max(0, 3 - m.counts.size)}</strong> ${3 - m.counts.size === 1 ? 'numero rimasto' : 'numeri rimasti'}` : ''}
              ${m.hints.size ? `<br/>✨ Sicure aperte <strong>${m.hints.size - hintsLeft}/${m.hints.size}</strong> · bonus <strong>×${bonus.toFixed(2)}</strong>${hintsLeft ? ' (aprile tutte!)' : ' (pieno!)'}` : ''}
            </div>
          `
          : `
            <div class="bar-info-row">
              <span>💣 Padelle bruciate:</span>
              <div class="stake-row" style="margin:0">
                ${[3, 5, 8]
                  .map(
                    (n) =>
                      `<button type="button" class="stake-btn ${m.bombsCount === n ? 'active' : ''}" data-action="mines-bombs" data-val="${n}">${n} 💣</button>`
                  )
                  .join('')}
              </div>
            </div>
            ${this._stakeBarHtml(false)}
            <button type="button" class="btn-primary" data-action="mines-start" ${this._validStake() > 0 ? '' : 'disabled'}>
              ${m.result ? '🔁 Rigioca subito' : '🍳 Prepara le 25 Padelle'} (${formatNum(this._validStake())} € · ⏱️ +${GAME_MINUTES.mines}m)
            </button>
          `
      }
      </div>
      ${m.result ? `<div class="result-banner ${m.result.won ? 'win' : 'loss'}"><div class="result-title">${m.result.title}</div><div class="result-quote">${m.result.text}</div></div>` : ''}
      <div class="mines-grid">${cellsHtml}</div>
    `;
  }

  /** Ruota Pazza: porta la vincita del messaggio al totale moltiplicato e ne scrive il motivo. */
  _withCrazy(cat, res, payout) {
    const cz = this.gameState.takeCrazyBonus?.(cat);
    if (!cz || !res) return res;
    const from = `+${formatNum(payout)} €`;
    const to = `+${formatNum(payout + cz.extra)} €`;
    res.title = `${res.title.includes(from) ? res.title.replace(from, to) : `${res.title} ${to}`} 🎡 ×${cz.mult}`;
    res.text = `${res.text} · ${cz.text}`;
    return res;
  }

  /** Moltiplicatore base: col Naso da Friggitora cresce col rischio vero di ogni padella scoperta. */
  _minesBaseMult(extraHits = 0) {
    const m = this._mines;
    if (m.perkMult == null) return computeMinesMultiplier(m.bombsCount, this._minesRiskHits() + extraHits, 25 - (m.hints?.size || 0));
    if (this._minesRiskHits() <= 0 && !extraHits) return 1.0;
    return Math.min(MINES_RULES.maxMult, Math.round(m.perkMult * 100) / 100);
  }

  /** Padelle coperte scoperte a rischio (quelle ✨ svelate dal rank non contano). */
  _minesRiskHits() {
    const m = this._mines;
    return [...m.revealed].filter((i) => !m.hints?.has(i)).length;
  }

  /** Bonus delle padelle sicure aperte: aprendole tutte si arriva al moltiplicatore del rank. */
  _minesHintBonus() {
    const m = this._mines;
    const total = m.hints?.size || 0;
    if (!total) return this._minesFullRankRatio();
    const opened = [...m.hints].filter((i) => m.revealed.has(i)).length;
    return this._minesFullRankRatio() ** (opened / total);
  }

  /** Rapporto fra il moltiplicatore del rank attuale e quello del rank 1. */
  _minesFullRankRatio() {
    const gs = this.gameState;
    return gs.getGameWinMultiplier('mines') / gs.getGameWinMultiplier('mines', undefined, 1);
  }

  _startMines() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) return;

    const bombs = new Set();
    while (bombs.size < this._mines.bombsCount) {
      bombs.add(Math.floor(Math.random() * 25));
    }
    // Padelle sicure svelate dal rank (una per rank dal 2): vanno cliccate per il bonus.
    const hints = new Set();
    const nHints = Math.min(minesHintsForRank(gs.getGameRank('mines')), 25 - this._mines.bombsCount - 1);
    while (hints.size < nHints) {
      const i = Math.floor(Math.random() * 25);
      if (!bombs.has(i)) hints.add(i);
    }
    this._mines = {
      bombsCount: this._mines.bombsCount,
      active: true,
      bet,
      bombs,
      revealed: new Set(),
      hints,
      hitBomb: -1,
      result: null,
      // Naso da Friggitora (Perk Maestro): numeri sulle prime 3 padelle scoperte rischiando.
      counts: new Map(),
      perkMult: gs.hasMasterPerk?.('mines') ? MINES_RULES.fairFactor : null,
    };
    gs.emitSound('sizzle');
    this.render();
  }

  _pickMinesCell(idx) {
    const m = this._mines;
    if (!m.active || m.revealed.has(idx)) return;
    const gs = this.gameState;

    if (m.bombs.has(idx)) {
      m.active = false;
      m.hitBomb = idx;
      gs.recordLedger('mines', { spent: m.bet, won: 0, play: true });
      gs.recordGamblingOutcome(false);
      gs.emitSound('loss');
      gs.advanceClock(GAME_MINUTES.mines);
      m.result = {
        won: false,
        title: '💥 PADELLA BRUCIATA!',
        text: `Hai alzato il coperchio sbagliato e perso ${formatNum(m.bet)} €!`,
      };
      this.render();
      return;
    }

    if (m.perkMult != null && !m.hints.has(idx)) {
      // Crescita giusta: 1 / probabilità vera che questa padella fosse sicura, dati i numeri visti.
      const known = new Set([...m.hints, ...m.revealed]);
      const p = minesBombChances(m.bombsCount, known, m.counts).get(idx) ?? 0;
      m.perkMult *= 1 / Math.max(0.01, 1 - p);
    }
    m.revealed.add(idx);
    if (m.perkMult != null && !m.hints.has(idx) && m.counts.size < 3) {
      m.counts.set(idx, minesNeighbors(idx).filter((x) => m.bombs.has(x)).length);
    }
    gs.emitSound('click');
    const maxSafe = 25 - m.bombsCount;
    if (m.revealed.size >= maxSafe) {
      this._cashoutMines(true);
      return;
    }
    this.render();
  }

  _cashoutMines(shouldRender = true) {
    const m = this._mines;
    if (!m.active || m.revealed.size <= 0) return;
    const gs = this.gameState;
    m.active = false;
    if (this._minesRiskHits() <= 0) {
      m.active = true;
      return;
    }
    const mult = this._minesBaseMult() * this._minesHintBonus();
    // _payoutWin applica il moltiplicatore del rank pieno: qui lo si riporta al rank 1,
    // il resto lo danno le padelle sicure aperte (_minesHintBonus).
    const rankScale = gs.getGameWinMultiplier('mines', undefined, 1) / gs.getGameWinMultiplier('mines');
    const payout = this._payoutWin(m.bet * mult * rankScale, mult >= 3.0);
    gs.recordLedger('mines', { spent: m.bet, won: payout, play: true });
    gs.submitRecord('mines', payout, `${m.revealed.size} sicure (${mult.toFixed(2)}x)`);
    gs.advanceClock(GAME_MINUTES.mines);
    m.result = this._withCrazy('mines', {
      won: true,
      title: `🥔 INCASSATO +${formatNum(payout)} € (${mult.toFixed(2)}x)!`,
      text: `Hai trovato ${m.revealed.size} Finocchini/Patate d'Oro senza bruciarti!`,
    }, payout);
    if (shouldRender) this.render();
  }

  // =========================================================================
  // 2) PLINKO DELLE PATATE NOVELLE (Canvas animato multi-patata / rapid-fire!)
  // =========================================================================
  _buildPlinkoBody() {
    const p = this._plinko;
    const mode = PLINKO_MODES[p.risk] || PLINKO_MODES.med;
    const inFlight = p.balls.length;
    const sleepy = this.gameState.isSleepyTime();
    const canDrop = !sleepy && this._validStake() > 0;
    return `
      <div class="game-action-bar">
        <div class="bar-info-row">
          <span>🔥 Rischio: <strong data-ref="plinkoCount" style="color:#fde047;margin-left:6px">${inFlight > 0 ? `🥔 ×${inFlight} in volo` : ''}</strong></span>
          <div class="stake-row" style="margin:0">
            ${Object.entries(PLINKO_MODES)
              .map(
                ([k, cfg]) =>
                  `<button type="button" class="stake-btn ${p.risk === k ? 'active' : ''}" data-action="plinko-risk" data-val="${k}" ${inFlight > 0 ? 'disabled' : ''}>${cfg.label}</button>`
              )
              .join('')}
          </div>
        </div>
        ${this._stakeBarHtml(false)}
        <div class="plinko-drop-row">
          <button type="button" class="btn-primary" data-action="plinko-drop" data-ref="plinkoDropBtn" ${canDrop ? '' : 'disabled'}>
            ${sleepy ? '😴 Attendi...' : `🥔 Lancia (${formatNum(this._validStake())} €)`}
          </button>
          <button type="button" class="btn-secondary plinko-burst-btn" data-action="plinko-burst" data-count="5" data-ref="plinkoBurst5" ${canDrop && this.gameState.money >= this._validStake() * 5 ? '' : 'disabled'}>
            🔥 ×5
          </button>
          <button type="button" class="btn-secondary plinko-burst-btn" data-action="plinko-burst" data-count="10" data-ref="plinkoBurst10" ${canDrop && this.gameState.money >= this._validStake() * 10 ? '' : 'disabled'}>
            💥 ×10
          </button>
        </div>
      </div>
      <div data-ref="plinkoBanner">
        ${p.lastResult ? `<div class="result-banner ${p.lastResult.won ? 'win' : 'loss'}"><div class="result-title">${p.lastResult.title}</div><div class="result-quote">${p.lastResult.text}</div></div>` : ''}
      </div>

      <div class="plinko-wrap">
        <canvas class="plinko-canvas" data-ref="plinkoCanvas"></canvas>
        <div class="plinko-slots">
          ${mode.slots
            .map(
              (mult, idx) =>
                `<span class="plinko-slot ${mult >= 5 ? 'hot' : mult >= 1.5 ? 'warm' : 'cool'} ${p.lastSlot === idx ? 'hit' : ''}" data-plinko-slot="${idx}">${mult}x</span>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  _syncPlinkoLiveDom() {
    if (!this.isOpen || !this.root || this.gameType !== 'plinko') return;
    const gs = this.gameState;
    const p = this._plinko;
    const validStake = this._validStake();
    this.stake = validStake;
    const maxBet = Math.min(gs.money, this._getMaxBet());
    const inFlight = p.balls.length;
    const sleepy = gs.isSleepyTime();

    refreshBalanceChips();
    const clockEl = this.root.querySelector('[data-ref="barClock"]');
    if (clockEl) clockEl.textContent = gs.clockText;
    const countEl = this.root.querySelector('[data-ref="plinkoCount"]');
    if (countEl) countEl.textContent = inFlight > 0 ? `🥔 ×${inFlight} in volo` : '';
    const stakeValEl = this.root.querySelector('[data-ref="stakeVal"]');
    if (stakeValEl) stakeValEl.textContent = `${formatNum(validStake)} €`;

    this.root.querySelectorAll('[data-action="plinko-risk"]').forEach((btn) => {
      btn.disabled = inFlight > 0;
    });

    this.root.querySelectorAll('[data-action="stake"]').forEach((btn) => {
      const amt = btn.dataset.amt;
      if (amt === 'max') {
        btn.disabled = maxBet <= 0;
        btn.classList.toggle('active', validStake === maxBet && maxBet > 0);
      } else {
        const n = Number(amt);
        btn.disabled = gs.money < n;
        btn.classList.toggle('active', validStake === n);
      }
    });

    const dropBtn = this.root.querySelector('[data-ref="plinkoDropBtn"]');
    if (dropBtn) {
      const canDrop = !sleepy && validStake > 0;
      dropBtn.disabled = !canDrop;
      dropBtn.textContent = sleepy
        ? '😴 Attendi...'
        : inFlight > 0
          ? `🥔 Lancia! (${formatNum(validStake)} € · ×${inFlight})`
          : `🥔 Lancia (${formatNum(validStake)} €)`;
    }
    const b5 = this.root.querySelector('[data-ref="plinkoBurst5"]');
    if (b5) b5.disabled = sleepy || validStake <= 0 || gs.money < validStake * 5;
    const b10 = this.root.querySelector('[data-ref="plinkoBurst10"]');
    if (b10) b10.disabled = sleepy || validStake <= 0 || gs.money < validStake * 10;

    const bannerEl = this.root.querySelector('[data-ref="plinkoBanner"]');
    if (bannerEl && p.lastResult) {
      bannerEl.innerHTML = `<div class="result-banner ${p.lastResult.won ? 'win' : 'loss'}"><div class="result-title">${p.lastResult.title}</div><div class="result-quote">${p.lastResult.text}</div></div>`;
    }

    this.root.querySelectorAll('[data-plinko-slot]').forEach((el) => {
      const idx = Number(el.dataset.plinkoSlot);
      el.classList.toggle('hit', p.lastSlot === idx);
    });
  }

  _drawPlinkoCanvas(ballList = []) {
    const canvas = this.root?.querySelector('[data-ref="plinkoCanvas"]');
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 340;
    const h = canvas.clientHeight || 195;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#0c0a1d';
    ctx.fillRect(0, 0, w, h);

    const topY = 18;
    const botY = h - 14;
    const rowStep = (botY - topY) / PLINKO_ROWS;
    const colGap = Math.min(34, (w - 32) / (PLINKO_ROWS + 1));

    // Pioli dorati della piramide
    for (let r = 0; r < PLINKO_ROWS; r += 1) {
      const pegs = r + 3;
      const rowW = (pegs - 1) * colGap;
      const startX = (w - rowW) / 2;
      const y = topY + r * rowStep;
      for (let c = 0; c < pegs; c += 1) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(startX + c * colGap, y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tutte le patate in caduta simultanea
    if (ballList.length > 0) {
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 10;
      for (let i = 0; i < ballList.length; i += 1) {
        const ballPos = ballList[i];
        const bx = w / 2 + ballPos.x * colGap;
        const by = topY - 8 + ballPos.y * rowStep;
        ctx.fillStyle = ballPos.golden ? '#fde047' : '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx, by, ballPos.golden ? 8.6 : 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.arc(bx - 2, by - 2, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
    }

    ctx.restore();
  }

  /** Patata d'Oro: al Rank 10, 1 patata su 30 è dorata. */
  _rollGoldenPotato() {
    return Boolean(this.gameState.hasMasterPerk?.('plinko')) && Math.random() < 1 / 30;
  }

  _drawPlinkoStatic() {
    this._drawPlinkoCanvas([]);
  }

  _settlePlinkoBall(ball, now, silent = false) {
    const gs = this.gameState;
    const { bet, slotIdx } = ball;
    // Patata d'Oro (Perk Maestro): vale doppio dove cade.
    const slotMult = ball.golden ? ball.slotMult * 2 : ball.slotMult;
    this._plinko.lastSlot = slotIdx;

    const rawPayout = bet * slotMult;
    const won = slotMult >= 1.0;
    let payout = 0;
    if (rawPayout >= 1) {
      const mult = gs.getGameWinMultiplier('plinko');
      payout = Math.max(1, Math.round(rawPayout * mult));
      gs.addChips(payout);
    }
    gs.recordLedger('plinko', { spent: bet, won: payout, play: true, rankPlays: 0 });
    if (payout > 0) {
      gs.submitRecord('plinko', payout, `${slotMult}x (puntata ${formatNum(bet)}€)`);
    }
    gs.recordGamblingOutcome(won);
    if (won) {
      gs.recordMercoldiWinIfActive();
    }

    if (!silent) {
      const canPlayLandSound = now - this._plinko.lastLandSoundMs >= 90 || slotMult >= 3.5;
      if (canPlayLandSound) {
        this._plinko.lastLandSoundMs = now;
        if (won) {
          gs.emitSound(slotMult >= 3.5 ? 'jackpot' : 'win');
        } else {
          gs.emitSound('loss');
        }
      }
      if (slotMult >= 3.5) gs.emitConfetti();
    }

    this._plinko.lastResult = this._withCrazy('plinko', {
      won,
      title: won
        ? `${ball.golden ? '🥇 PATATA D’ORO' : '🥔 CENTRO'} ${slotMult}x! +${formatNum(payout)} €`
        : `😅 Tasca ${slotMult}x (+${formatNum(payout)} €)`,
      text: won
        ? `La Patata Novella è rimbalzata nella tasca d’oro ${slotMult}x!`
        : `Rimbalzo sfortunato al centro (${slotMult}x), spamma ancora!`,
    }, payout);
  }

  _ensurePlinkoLoop() {
    if (this._rafId !== null) return;
    const gs = this.gameState;

    const tick = (now) => {
      if (!this.isOpen || this.gameType !== 'plinko') {
        this._rafId = null;
        return;
      }

      const balls = this._plinko.balls;
      if (balls.length === 0) {
        this._rafId = null;
        this._drawPlinkoCanvas([]);
        return;
      }

      const drawList = [];
      let landedAny = false;
      let hitPegThisFrame = false;

      for (let i = balls.length - 1; i >= 0; i -= 1) {
        const b = balls[i];
        const t = Math.max(0, Math.min(1, (now - b.startTs) / b.dur));
        if (t >= 1) {
          balls.splice(i, 1);
          this._settlePlinkoBall(b, now, false);
          landedAny = true;
          continue;
        }

        const segFloat = t * PLINKO_ROWS;
        const segIdx = Math.max(0, Math.min(PLINKO_ROWS - 1, Math.floor(segFloat)));
        const localT = Math.max(0, Math.min(1, segFloat - segIdx));
        const p0 = b.pts[segIdx];
        const p1 = b.pts[segIdx + 1];

        if (segIdx > b.lastRow) {
          b.lastRow = segIdx;
          hitPegThisFrame = true;
        }

        const x = p0.x + (p1.x - p0.x) * localT + b.jitterX * Math.sin(t * Math.PI);
        const bounce = -Math.sin(localT * Math.PI) * 0.25;
        const y = p0.y + (p1.y - p0.y) * (localT * localT) + bounce;
        drawList.push({ x, y, golden: b.golden });
      }

      if (hitPegThisFrame && now - this._plinko.lastTickSoundMs >= 55) {
        this._plinko.lastTickSoundMs = now;
        gs.emitSound('rouletteTick');
      }

      this._drawPlinkoCanvas(drawList);

      if (landedAny) {
        if (balls.length === 0 && gs.isSleepyTime()) {
          this._rafId = null;
          this.render();
          return;
        }
        this._syncPlinkoLiveDom();
      }

      if (balls.length > 0) {
        this._rafId = requestAnimationFrame(tick);
      } else {
        this._rafId = null;
      }
    };

    this._rafId = requestAnimationFrame(tick);
  }

  _dropPlinko() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    if (gs.isSleepyTime()) {
      if (this._plinko.balls.length === 0) this.render();
      else this._syncPlinkoLiveDom();
      return;
    }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) {
      this._syncPlinkoLiveDom();
      return;
    }

    // Genera il percorso di 8 rimbalzi
    const dirs = [];
    let rights = 0;
    for (let r = 0; r < PLINKO_ROWS; r += 1) {
      const goRight = Math.random() < 0.5;
      dirs.push(goRight ? 0.5 : -0.5);
      if (goRight) rights += 1;
    }
    const slotIdx = rights; // 0..8
    const mode = PLINKO_MODES[this._plinko.risk] || PLINKO_MODES.med;
    const slotMult = mode.slots[slotIdx] ?? 1.0;

    // Waypoints x (in unità colGap dal centro) e y (in righe 0..8)
    const pts = [{ x: 0, y: 0 }];
    let cx = 0;
    for (let r = 0; r < PLINKO_ROWS; r += 1) {
      cx += dirs[r];
      pts.push({ x: cx, y: r + 1 });
    }

    this._plinko.balls.push({
      bet,
      slotIdx,
      slotMult,
      pts,
      startTs: performance.now(),
      dur: 1360 + Math.random() * 160,
      jitterX: (Math.random() - 0.5) * 0.16,
      lastRow: -1,
      golden: this._rollGoldenPotato(),
    });

    gs.advanceClock(GAME_MINUTES.plinko);
    // Per il rank conta il lancio, non la patata: una raffica vale come un lancio singolo.
    gs.addGameRankXp('plinko', 1);
    this._refreshRankBadge();
    this._syncPlinkoLiveDom();
    this._ensurePlinkoLoop();
  }

  _dropPlinkoBurst(count = 5) {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    if (gs.isSleepyTime()) return;
    const bet = this._validStake();
    if (bet <= 0) return;

    const actual = Math.min(count, Math.floor(gs.money / bet));
    if (actual <= 0) return;
    // Una raffica (5 o 10 patate) conta come un solo lancio per il rank.
    gs.addGameRankXp('plinko', 1);
    this._refreshRankBadge();
    for (let i = 0; i < actual; i += 1) {
      this._addTimer(() => {
        if (!this.isOpen || this.gameType !== 'plinko' || this._viewMode !== 'play') return;
        if (this.gameState.isSleepyTime()) return;
        const curBet = this._validStake();
        if (curBet <= 0 || !this.gameState.spendChips(curBet)) {
          this._syncPlinkoLiveDom();
          return;
        }
        const dirs = [];
        let rights = 0;
        for (let r = 0; r < PLINKO_ROWS; r += 1) {
          const goRight = Math.random() < 0.5;
          dirs.push(goRight ? 0.5 : -0.5);
          if (goRight) rights += 1;
        }
        const slotIdx = rights;
        const mode = PLINKO_MODES[this._plinko.risk] || PLINKO_MODES.med;
        const slotMult = mode.slots[slotIdx] ?? 1.0;
        const pts = [{ x: 0, y: 0 }];
        let cx = 0;
        for (let r = 0; r < PLINKO_ROWS; r += 1) {
          cx += dirs[r];
          pts.push({ x: cx, y: r + 1 });
        }
        this._plinko.balls.push({
          bet: curBet,
          slotIdx,
          slotMult,
          pts,
          startTs: performance.now(),
          dur: 1340 + Math.random() * 180,
          jitterX: (Math.random() - 0.5) * 0.2,
          lastRow: -1,
          golden: this._rollGoldenPotato(),
        });
        // Ogni patata della raffica costa il suo tempo pieno
        this.gameState.advanceClock(GAME_MINUTES.plinko);
        this._syncPlinkoLiveDom();
        this._ensurePlinkoLoop();
      }, i * 90);
    }
  }

  // =========================================================================
  // 3) BRISCOLA DEL BAR (motore grafico dedicato, carte da poker)
  // =========================================================================
  _buildBriscolaQuickButtonsHtml() {
    const b = this._briscola;
    const brSuit = b.briscolaCard?.suit;
    return b.playerHand
      .map(
        (c, idx) => `
          <button type="button" class="briscola-quick-btn ${c.suit === brSuit ? 'is-briscola' : ''}" data-action="brisc-play" data-idx="${idx}" ${b.turn === 'player' ? '' : 'disabled'}>
            <span><b style="color:${c.color}">${c.suitIcon}</b> ${c.rank}</span>
            <small>${c.pts > 0 ? `${c.pts}pt` : 'Liscio'}${c.suit === brSuit ? ' ★' : ''}</small>
          </button>
        `
      )
      .join('');
  }

  /** Memoria da bar (Perk Maestro): Assi e Tre già usciti. */
  _briscolaMemoryHtml() {
    if (!this.gameState.hasMasterPerk?.('briscola')) return '';
    const b = this._briscola;
    const still = new Set([...b.deck, ...b.playerHand, ...b.aiHand, b.table?.aiCard, b.table?.playerCard].filter(Boolean).map((c) => c.uid));
    const ranks = b.mode === 'fast' ? BRISCOLA_RANKS_16 : BRISCOLA_RANKS_40;
    const gone = [];
    for (const r of ranks.filter((x) => x.pts >= 10)) {
      for (const su of BRISCOLA_SUITS) if (!still.has(`${su.id}-${r.id}`)) gone.push(`${r.shortRank}${su.icon}`);
    }
    return `<span class="brisc-memory">🧠 Carichi usciti: <strong>${gone.length ? gone.join(' ') : 'nessuno'}</strong></span>`;
  }

  _syncBriscolaLiveDom() {
    if (!this.isOpen || !this.root || this.gameType !== 'briscola' || !this._briscola.active) return;
    const b = this._briscola;
    const br = b.briscolaCard;
    const oppName = b.opponent === 'polpo' ? '🐙 Il Polpo' : '👩 Friggitora';

    const hudEl = this.root.querySelector('[data-ref="briscHud"]');
    if (hudEl && br) {
      hudEl.innerHTML = `
        <span>⭐ Briscola: <strong style="color:${br.color}">${br.suitIcon} ${br.suitName}</strong></span>
        <span>Tu <strong>${b.playerPts}</strong> · ${oppName} <strong>${b.aiPts}</strong></span>
        <span>Mazzo: <strong>${b.deck.length}</strong></span>
        ${this._briscolaMemoryHtml()}
      `;
    }
    const logEl = this.root.querySelector('[data-ref="briscLog"]');
    if (logEl) logEl.textContent = b.log || 'Tocca a te! Clicca una carta sul tavolo.';

    const quickEl = this.root.querySelector('[data-ref="briscQuickBtns"]');
    if (quickEl) {
      quickEl.innerHTML = this._buildBriscolaQuickButtonsHtml();
      quickEl.querySelectorAll('[data-action="brisc-play"]').forEach((btn) => {
        btn.addEventListener('click', () => this._playBriscolaCard(Number(btn.dataset.idx)));
      });
    }

    if (this._briscolaEngine) {
      this._briscolaEngine.setState(b);
    }
    this._autoPlayLastBriscola();
  }

  /** Avanti veloce (v5.40.0): con il mazzo finito e una sola carta in mano, la gioca da sola. */
  _autoPlayLastBriscola() {
    const b = this._briscola;
    if (!b.active || b.turn !== 'player' || b.deck.length > 0 || b.playerHand.length !== 1 || b._autoLast) return;
    b._autoLast = true;
    const logEl = this.root?.querySelector('[data-ref="briscLog"]');
    if (logEl) logEl.textContent = `${b.log || ''} ⏩ Ultima carta: la gioco io!`.trim();
    this._addTimer(() => {
      b._autoLast = false;
      if (!this.isOpen || !b.active || b.turn !== 'player' || b.playerHand.length !== 1) return;
      this._playBriscolaCard(0);
    }, 700);
  }

  _buildBriscolaBody() {
    const b = this._briscola;
    const oppName = b.opponent === 'polpo' ? '🐙 Il Polpo' : '👩 La Friggitora';
    const isClassic = b.mode !== 'fast';
    const payoutMult = this._rankQuote(isClassic ? BRISCOLA_MULTS.classic : BRISCOLA_MULTS.fast, isClassic ? 'classic' : 'fast');

    if (!b.active) {
      return `
        <div class="game-action-bar">
          <div class="bar-info-row">
            <span>Avversario:</span>
            <div class="stake-row" style="margin:0">
              <button type="button" class="stake-btn ${b.opponent === 'polpo' ? 'active' : ''}" data-action="brisc-opp" data-val="polpo">🐙 Il Polpo</button>
              <button type="button" class="stake-btn ${b.opponent === 'mom' ? 'active' : ''}" data-action="brisc-opp" data-val="mom">👩 Friggitora</button>
            </div>
          </div>
          <div class="bar-info-row">
            <span>Mazzo:</span>
            <div class="stake-row" style="margin:0">
              <button type="button" class="stake-btn ${isClassic ? 'active' : ''}" data-action="brisc-mode" data-val="classic">🃏 40 Carte (${this._rankQuote(BRISCOLA_MULTS.classic, 'classic')}x · ⏱️ ${GAME_MINUTES.briscolaClassic}m)</button>
              <button type="button" class="stake-btn ${!isClassic ? 'active' : ''}" data-action="brisc-mode" data-val="fast">⚡ Lampo 16 (${this._rankQuote(BRISCOLA_MULTS.fast, 'fast')}x · ⏱️ ${GAME_MINUTES.briscolaFast}m)</button>
            </div>
          </div>
          ${this._stakeBarHtml(false)}
          <button type="button" class="btn-primary" data-action="brisc-start" ${this._validStake() > 0 ? '' : 'disabled'}>
            ${b.result ? '🔁 Rigioca subito' : '🃏 Dai le Carte'} vs ${oppName} (${formatNum(this._validStake())} € · ⏱️ +${briscolaMinutes(this._briscola.mode)}m)
          </button>
        </div>
        ${b.result ? `<div class="result-banner ${b.result.tone}"><div class="result-title">${b.result.title}</div><div class="result-quote">${b.result.text}</div></div>` : ''}
        <div class="game-note">
          🃏 Asso 11, Tre 10, Re (K) 4, ${isClassic ? 'Donna (Q) 3, ' : ''}Fante (J) 2${isClassic ? ', Lisci 0' : ''}. Vinci da <strong>${isClassic ? '61' : '55'} punti</strong> per <strong>${payoutMult}x</strong>: clicca le carte sul tavolo verde.
        </div>
      `;
    }

    const br = b.briscolaCard;
    return `
      <div class="briscola-hud" data-ref="briscHud">
        <span>⭐ Briscola: <strong style="color:${br.color}">${br.suitIcon} ${br.suitName}</strong></span>
        <span>Tu <strong>${b.playerPts}</strong> · ${oppName} <strong>${b.aiPts}</strong></span>
        <span>Mazzo: <strong>${b.deck.length}</strong></span>
        ${this._briscolaMemoryHtml()}
      </div>
      <div class="briscola-stage-wrap">
        <canvas class="briscola-canvas" data-ref="briscolaCanvas"></canvas>
      </div>
      <div class="morning-subcard briscola-log-bar" data-ref="briscLog">${b.log || 'Tocca a te! Clicca una carta sul tavolo.'}</div>
      <div class="briscola-quick-row" data-ref="briscQuickBtns">
        ${this._buildBriscolaQuickButtonsHtml()}
      </div>
      <button type="button" class="btn-secondary game-surrender-btn" data-action="brisc-surrender">🏳️ Arrenditi (partita persa, conta per le missioni)</button>
    `;
  }

  /** Arrendersi: partita persa subito, conta come giocata (Rank e missioni) e fa passare i minuti. */
  _surrenderBriscola() {
    const b = this._briscola;
    if (!b.active) return;
    const gs = this.gameState;
    const oppName = b.opponent === 'polpo' ? 'Il Polpo' : 'La Friggitora';
    b.active = false;
    b.table = null;
    gs.recordLedger('briscola', { spent: b.bet, won: 0, play: true, mode: b.mode });
    gs.recordGamblingOutcome(false);
    gs.emitSound('loss');
    b.result = {
      tone: 'loss',
      title: `🏳️ TI SEI ARRESO (${b.playerPts}–${b.aiPts})`,
      text: `${oppName} incassa la puntata (-${formatNum(b.bet)} €). La partita conta lo stesso!`,
    };
    gs.advanceClock(briscolaMinutes(b.mode));
    this.render();
  }

  _startBriscola() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) return;

    const mode = this._briscola.mode || 'classic';
    const deck = createBriscolaDeck(mode);
    const playerHand = [deck.pop(), deck.pop(), deck.pop()];
    const aiHand = [deck.pop(), deck.pop(), deck.pop()];
    const briscolaCard = deck[0]; // Resta in fondo al mazzo (ultima carta pescata)

    this._briscola = {
      opponent: this._briscola.opponent,
      mode,
      active: true,
      bet,
      deck,
      briscolaCard,
      playerHand,
      aiHand,
      playerPts: 0,
      aiPts: 0,
      table: null,
      turn: 'player',
      log: `Briscola in tavola: ${briscolaCard.suitIcon} ${briscolaCard.suitName} (${briscolaCard.rank})! Inizi tu.`,
      result: null,
    };
    gs.emitSound('click');
    this.render();
  }

  _chooseAiBriscolaCard(leadCard) {
    const b = this._briscola;
    const brSuit = b.briscolaCard.suit;
    const hand = b.aiHand;
    if (!leadCard) {
      // L'IA inizia: cerca di giocare un liscio non-briscola (0pt) o la carta meno rischiosa
      let bestIdx = 0;
      for (let i = 1; i < hand.length; i += 1) {
        const score = (c) => c.pts * 2 + (c.suit === brSuit ? 18 + c.power : c.power * 0.25);
        if (score(hand[i]) < score(hand[bestIdx])) bestIdx = i;
      }
      return hand.splice(bestIdx, 1)[0];
    }

    // Risponde al giocatore
    const winning = hand
      .map((c, i) => ({ c, i }))
      .filter(({ c }) => doesSecondBeatFirst(leadCard, c, brSuit));

    if (winning.length > 0) {
      // Se ci sono punti sul tavolo, prendi con la carta vincente più economica (preferendo non-briscola)
      const sameSuitWin = winning.filter(({ c }) => c.suit === leadCard.suit);
      if (sameSuitWin.length > 0 && (leadCard.pts >= 2 || sameSuitWin.some(({ c }) => c.pts >= 10))) {
        sameSuitWin.sort((a, x) => x.c.pts - a.c.pts); // Carica sullo stesso seme se vince!
        return hand.splice(sameSuitWin[0].i, 1)[0];
      }
      if (leadCard.pts >= 4 || (leadCard.pts >= 2 && Math.random() < 0.55)) {
        winning.sort((a, x) => (a.c.suit === brSuit ? 20 : 0) + a.c.pts - ((x.c.suit === brSuit ? 20 : 0) + x.c.pts));
        return hand.splice(winning[0].i, 1)[0];
      }
    }

    // Altrimenti liscia (carta non-briscola col punteggio più basso)
    let lowIdx = 0;
    for (let i = 1; i < hand.length; i += 1) {
      const val = (c) => c.pts * 3 + (c.suit === brSuit ? 35 : 0) + c.power * 0.2;
      if (val(hand[i]) < val(hand[lowIdx])) lowIdx = i;
    }
    return hand.splice(lowIdx, 1)[0];
  }

  _playBriscolaCard(idx) {
    const b = this._briscola;
    if (!b.active || b.turn !== 'player') return;
    const gs = this.gameState;
    const totalBefore = b.playerHand.length;
    const playerCard = b.playerHand.splice(idx, 1)[0];
    if (!playerCard) return;

    const fromX = 0.46 + (idx - (totalBefore - 1) / 2) * 0.16;
    gs.emitSound('click');

    if (this._briscolaEngine) {
      this._briscolaEngine.triggerCardFlight(
        playerCard,
        { x: fromX, y: 0.84 },
        { x: 0.49, y: 0.48 },
        0,
        0.07,
        250
      );
    }

    const aiAlreadyPlayed = Boolean(b.table?.aiCard);
    if (aiAlreadyPlayed) {
      const aiCard = b.table.aiCard;
      b.table = { aiCard, playerCard };
      b.turn = 'wait';
      this._resolveBriscolaTrick(aiCard, playerCard, false);
    } else {
      b.table = { aiCard: null, playerCard };
      b.turn = 'wait';
      b.log = `Hai calato ${playerCard.rank} di ${playerCard.suitName}...`;
      this._syncBriscolaLiveDom();

      this._addTimer(() => {
        if (!this.isOpen || !b.active) return;
        const aiCard = this._chooseAiBriscolaCard(playerCard);
        gs.emitSound('click');
        if (this._briscolaEngine) {
          this._briscolaEngine.triggerCardFlight(
            aiCard,
            { x: 0.43, y: 0.12 },
            { x: 0.34, y: 0.44 },
            0,
            -0.07,
            260
          );
        }
        b.table = { aiCard, playerCard };
        this._resolveBriscolaTrick(playerCard, aiCard, true);
      }, 360);
    }
  }

  _resolveBriscolaTrick(firstCard, secondCard, playerLed) {
    const b = this._briscola;
    const gs = this.gameState;
    const secondWon = doesSecondBeatFirst(firstCard, secondCard, b.briscolaCard.suit);
    const playerWonTrick = playerLed ? !secondWon : secondWon;
    const trickPts = firstCard.pts + secondCard.pts;
    if (playerWonTrick) b.playerPts += trickPts;
    else b.aiPts += trickPts;

    const oppName = b.opponent === 'polpo' ? 'Il Polpo' : 'La Friggitora';
    b.log = playerWonTrick
      ? `✅ Prendi la mano${trickPts > 0 ? ` (+${trickPts} pt)` : ' (liscio)'}!`
      : `😅 Prende ${oppName}${trickPts > 0 ? ` (+${trickPts} pt)` : ''}.`;

    if (this._briscolaEngine) {
      const label = playerWonTrick
        ? (trickPts > 0 ? `TU +${trickPts} PT!` : 'PRENDI TU!')
        : (trickPts > 0 ? `${oppName.toUpperCase()} +${trickPts}` : `PRENDE ${oppName.toUpperCase()}`);
      this._briscolaEngine.triggerTrickBanner(label, playerWonTrick ? '#4ade80' : '#f87171');
    }
    this._syncBriscolaLiveDom();

    this._addTimer(() => {
      if (!this.isOpen || !b.active) return;
      // Animazione raccolta carte dal centro verso chi ha preso
      const collectY = playerWonTrick ? 1.05 : -0.05;
      if (this._briscolaEngine && b.table) {
        if (b.table.aiCard) {
          this._briscolaEngine.triggerCardFlight(b.table.aiCard, { x: 0.34, y: 0.44 }, { x: 0.42, y: collectY }, -0.07, 0, 260);
        }
        if (b.table.playerCard) {
          this._briscolaEngine.triggerCardFlight(b.table.playerCard, { x: 0.49, y: 0.48 }, { x: 0.42, y: collectY }, 0.07, 0, 260);
        }
      }

      // Pesca carte se restano nel mazzo (chi prende pesca per primo, l'ultima pescata è la Briscola!)
      if (b.deck.length >= 2) {
        if (playerWonTrick) {
          b.playerHand.push(b.deck.pop());
          b.aiHand.push(b.deck.pop());
        } else {
          b.aiHand.push(b.deck.pop());
          b.playerHand.push(b.deck.pop());
        }
      }

      // Fine partita?
      if (b.playerHand.length === 0) {
        b.active = false;
        b.table = null;
        const winMult = b.mode === 'fast' ? BRISCOLA_MULTS.fast : BRISCOLA_MULTS.classic;
        if (b.playerPts > b.aiPts) {
          const payout = this._payoutWin(b.bet * winMult, true, b.mode);
          gs.recordLedger('briscola', { spent: b.bet, won: payout, play: true, mode: b.mode });
          gs.submitRecord('briscola', payout, `${b.playerPts}–${b.aiPts} vs ${oppName}`);
          b.result = this._withCrazy('briscola', {
            tone: 'win',
            title: `🏆 BRISCOLA VINTA (${b.playerPts}–${b.aiPts})! +${formatNum(payout)} €`,
            text: `Hai stracciato ${oppName} al tavolino verde del bar!`,
          }, payout);
        } else if (b.playerPts === b.aiPts) {
          gs.addChips(b.bet);
          gs.recordLedger('briscola', { spent: b.bet, won: b.bet, play: true, mode: b.mode });
          gs.emitSound('click');
          b.result = {
            tone: 'info',
            title: `🤝 PAREGGIO (${b.playerPts}–${b.aiPts})!`,
            text: `Stessi punti! Puntata restituita (${formatNum(b.bet)} €).`,
          };
        } else {
          gs.recordLedger('briscola', { spent: b.bet, won: 0, play: true, mode: b.mode });
          gs.recordGamblingOutcome(false);
          gs.emitSound('loss');
          b.result = {
            tone: 'loss',
            title: `😤 PERSA (${b.playerPts}–${b.aiPts})!`,
            text: `${oppName} ti ha fregato i carichi sul finale!`,
          };
        }
        gs.advanceClock(briscolaMinutes(b.mode));
        this.render();
        return;
      }

      if (playerWonTrick) {
        b.table = null;
        b.turn = 'player';
        b.log = 'Tocca a te! Clicca una carta dalla tua mano.';
        this._syncBriscolaLiveDom();
      } else {
        b.table = null;
        this._syncBriscolaLiveDom();
        this._addTimer(() => {
          if (!this.isOpen || !b.active) return;
          const nextAiCard = this._chooseAiBriscolaCard(null);
          gs.emitSound('click');
          if (this._briscolaEngine) {
            this._briscolaEngine.triggerCardFlight(
              nextAiCard,
              { x: 0.43, y: 0.12 },
              { x: 0.34, y: 0.44 },
              0,
              -0.07,
              260
            );
          }
          b.table = { aiCard: nextAiCard, playerCard: null };
          b.turn = 'player';
          b.log = `${oppName} cala ${nextAiCard.rank} di ${nextAiCard.suitName}${nextAiCard.pts > 0 ? ` (${nextAiCard.pts}pt)` : ''}: rispondi!`;
          this._syncBriscolaLiveDom();
        }, 320);
      }
    }, 820);
  }

  // =========================================================================
  // 4) CORSA DEI MEZZI IN VERSILIA (4 corsie animate 5 secondi!)
  // =========================================================================
  _buildRaceBody() {
    const r = this._race;
    const lanesHtml = RACERS.map((rc, idx) => {
      const pct = Math.min(96, r.positions[idx] || 0);
      const selected = r.pick === rc.id;
      return `
        <button type="button" class="race-lane ${selected ? 'selected' : ''}" data-action="race-pick" data-id="${rc.id}" ${r.running ? 'disabled' : ''}>
          <div class="race-lane-head">
            <span>${rc.icon} <strong>${rc.name}</strong></span>
            <span class="dish-odds">${this._rankQuote(rc.mult)}x</span>
          </div>
          <div class="race-track">
            <div class="race-fill" style="width:${pct.toFixed(1)}%;background:${rc.color}"></div>
            <div class="race-runner" data-ref="runner-${idx}" style="left:${pct.toFixed(1)}%">${rc.icon}</div>
            <div class="race-finish">🏁</div>
          </div>
        </button>
      `;
    }).join('');

    return `
      <div class="game-action-bar">
        ${this._stakeBarHtml(r.running)}
        <button type="button" class="btn-primary" data-action="race-start" ${r.running || this._validStake() <= 0 ? 'disabled' : ''}>
          ${r.running ? '🏁 Gara in corso...' : `🏁 Dai il Via alla Corsa! (${formatNum(this._validStake())} € · ⏱️ +${GAME_MINUTES.race}m)`}
        </button>
      </div>
      ${r.result ? `<div class="result-banner ${r.result.won ? 'win' : 'loss'}"><div class="result-title">${r.result.title}</div><div class="result-quote">${r.result.text}</div></div>` : ''}
      ${r.eventText ? `<div class="game-note" style="text-align:center">${r.eventText}</div>` : ''}
      <div class="race-lanes">${lanesHtml}</div>
    `;
  }

  _startRace() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) return;

    this._race.running = true;
    this._race.positions = [0, 0, 0, 0];
    this._race.result = null;
    this._race.eventText = '🚦 PARTITI! Tutti a gas aperto sul lungomare!';
    gs.emitSound('honk');
    this.render();

    // Estrae il vincitore pesato coerente con le quote, poi anima una corsa avvincente con sorpassi!
    const totalW = RACERS.reduce((acc, rc) => acc + rc.weight, 0);
    let roll = Math.random() * totalW;
    let winnerIdx = 0;
    for (let i = 0; i < RACERS.length; i += 1) {
      roll -= RACERS[i].weight;
      if (roll <= 0) {
        winnerIdx = i;
        break;
      }
    }

    const startTs = performance.now();
    // Ogni rank accelera la corsa (RANK_PERKS.race).
    const raceDur = 4400 / raceSpeedForRank(gs.getGameRank('race'));
    const speeds = RACERS.map((_, i) => (i === winnerIdx ? 1.0 : 0.78 + Math.random() * 0.19));
    const phase = RACERS.map(() => Math.random() * Math.PI * 2);

    const tick = (now) => {
      if (!this.isOpen || !this._race.running) return;
      const t = Math.max(0, Math.min(1, (now - startTs) / raceDur));

      for (let i = 0; i < RACERS.length; i += 1) {
        const wobble = Math.sin(t * 9 + phase[i]) * 5 * (1 - t);
        const pos = Math.max(0, Math.min(96, t * 96 * speeds[i] + wobble));
        this._race.positions[i] = pos;
        const el = this.root?.querySelector(`[data-ref="runner-${i}"]`);
        if (el) {
          el.style.left = `${pos.toFixed(1)}%`;
          const fill = el.previousElementSibling;
          if (fill) fill.style.width = `${pos.toFixed(1)}%`;
        }
      }

      if (t < 1) {
        this._rafId = requestAnimationFrame(tick);
      } else {
        this._race.running = false;
        const winner = RACERS[winnerIdx];
        const won = winner.id === this._race.pick;
        if (won) {
          const payout = this._payoutWin(bet * winner.mult, winner.mult >= 5);
          gs.recordLedger('race', { spent: bet, won: payout, play: true });
          gs.submitRecord('race', payout, `${winner.icon} ${winner.name} (${winner.mult}x)`);
          this._race.result = this._withCrazy('race', {
            won: true,
            title: `🏆 VINCE ${winner.icon} ${winner.name.toUpperCase()} (${this._rankQuote(winner.mult)}x)! +${formatNum(payout)} €`,
            text: 'Volata pazzesca fino al traguardo! Hai azzeccato il mezzo giusto!',
          }, payout);
        } else {
          // Piazzato (Perk Maestro): se il tuo mezzo arriva 2°, ti torna metà puntata.
          const second = speeds.map((sp, i) => [sp, i]).filter(([, i]) => i !== winnerIdx).sort((a, b) => b[0] - a[0])[0]?.[1];
          const placed = gs.hasMasterPerk?.('race') && RACERS[second]?.id === this._race.pick;
          const refund = placed ? Math.round(bet * 0.5) : 0;
          if (refund) gs.addChips(refund);
          gs.recordLedger('race', { spent: bet, won: refund, play: true });
          gs.recordGamblingOutcome(false);
          gs.emitSound(refund ? 'win' : 'loss');
          this._race.result = {
            won: false,
            title: `🏁 Ha vinto ${winner.icon} ${winner.name}!`,
            text: refund
              ? `🥈 Piazzato! Il tuo mezzo è arrivato 2°: ti torna metà puntata (+${formatNum(refund)} €).`
              : `Il tuo mezzo è rimasto imbottigliato dietro un trattore (-${formatNum(bet)} €).`,
          };
        }
        this._race.eventText = '';
        gs.advanceClock(GAME_MINUTES.race);
        this.render();
      }
    };
    this._rafId = requestAnimationFrame(tick);
  }

  // =========================================================================
  // 5) DADI DA BANCONE (Tiro fulmineo 2 dadi)
  // =========================================================================
  _diceRank() {
    return this.gameState.getGameRank('dice');
  }

  /** Numero di dadi scelto, ridotto a quelli sbloccati dal rank. */
  _diceCount() {
    return Math.max(2, Math.min(this._dice.nDice || 2, maxDiceForRank(this._diceRank())));
  }

  _diceBets() {
    return diceBetsFor(this._diceCount());
  }

  /** Tiri insieme: la scelta del giocatore, ridotta a quelli sbloccati e pagabili. */
  _diceTables(stake = this._validStake()) {
    const max = diceTablesForRank(this._diceRank());
    const want = this._dice.tables == null ? max : Math.min(this._dice.tables, max);
    const affordable = stake > 0 ? Math.floor(this.gameState.money / stake) : 1;
    return Math.max(1, Math.min(want, affordable || 1));
  }

  _buildDiceBody() {
    const d = this._dice;
    const n = this._diceCount();
    const bets = this._diceBets();
    if (!bets.some((b) => b.id === d.pick)) d.pick = bets[1].id;
    const stake = this._validStake();
    const tables = this._diceTables(stake);
    const maxDice = maxDiceForRank(this._diceRank());
    const maxTables = diceTablesForRank(this._diceRank());
    const shown = d.rolling ? tables : d.faces.length;
    const stages = Array.from({ length: shown }, (_, t) => {
      const faces = d.faces[t] || Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
      const won = !d.rolling && d.wins[t];
      return `
        <div class="dice-stage ${d.rolling ? 'rolling' : ''} ${won ? 'win' : ''}">
          <div class="dice-pair">${faces.map((x, i) => `<span class="dice-face" data-ref="die-${t}-${i}">${DIE_FACES[x - 1]}</span>`).join('')}</div>
          <div class="dice-sum">${d.rolling ? 'Rotolano...' : `Totale: ${faces.reduce((a, b) => a + b, 0)}${d.wins.length ? (won ? ' ✅' : ' ❌') : ''}`}</div>
        </div>`;
    }).join('');
    const diceBtns =
      maxDice > 2
        ? `<div class="multi-count-row"><span>🎲 Dadi:</span>${[2, 3, 4]
            .filter((x) => x <= maxDice)
            .map((x) => `<button type="button" class="stake-btn ${n === x ? 'active' : ''}" data-action="dice-n" data-n="${x}" ${d.rolling ? 'disabled' : ''}>${x} dadi</button>`)
            .join('')}</div>`
        : '';
    const tableBtns =
      maxTables > 1
        ? `<div class="multi-count-row"><span>🎲 Tiri insieme:</span>${Array.from({ length: maxTables }, (_, i) => i + 1)
            .map((x) => `<button type="button" class="stake-btn ${tables === x ? 'active' : ''}" data-action="dice-tables" data-n="${x}" ${d.rolling || this.gameState.money < stake * x ? 'disabled' : ''}>${x}</button>`)
            .join('')}</div>`
        : '';
    return `
      <div class="game-action-bar">
        ${diceBtns}
        ${this._stakeBarHtml(d.rolling)}
        ${tableBtns}
        <button type="button" class="btn-primary" data-action="dice-roll" ${d.rolling || stake <= 0 ? 'disabled' : ''}>
          ${d.rolling ? '🎲 Dadi sul panno...' : `🎲 ${tables > 1 ? `${tables} Tiri` : 'Tira i Dadi'}! (${formatNum(stake * tables)} € · ⏱️ +${GAME_MINUTES.dice * tables}m)`}
        </button>
      </div>
      ${d.result ? `<div class="result-banner ${d.result.won ? 'win' : 'loss'}"><div class="result-title">${d.result.title}</div><div class="result-quote">${d.result.text}</div></div>` : ''}
      <div class="roulette-layout dice-layout">
        <div class="${shown > 1 ? 'dice-multi' : ''}">${stages}</div>
        <div class="dish-list roulette-sectors-grid">
          ${bets
            .map(
              (b) => `
              <button type="button" class="dish-card roulette-sector-btn ${d.pick === b.id ? 'selected' : ''}" data-action="dice-pick" data-id="${b.id}" ${d.rolling ? 'disabled' : ''}>
                <div class="dish-main"><div class="dish-name">${b.label}</div></div>
                <div class="dish-odds">${this._rankQuote(b.mult)}x</div>
              </button>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  _rollDice() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    const tables = this._diceTables(bet);
    const n = this._diceCount();
    if (bet <= 0 || !gs.spendChips(bet * tables)) return;
    const spec = this._diceBets().find((b) => b.id === this._dice.pick) || this._diceBets()[0];

    this._dice.rolling = true;
    this._dice.result = null;
    this._dice.wins = [];
    this.render();

    const roll = () => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
    const finals = Array.from({ length: tables }, roll);
    let ticks = 0;
    const rollStep = () => {
      if (!this.isOpen || !this._dice.rolling) return;
      ticks += 1;
      const last = ticks >= 9;
      for (let t = 0; t < tables; t += 1) {
        const faces = last ? finals[t] : roll();
        faces.forEach((x, i) => {
          const el = this.root?.querySelector(`[data-ref="die-${t}-${i}"]`);
          if (el) el.textContent = DIE_FACES[x - 1];
        });
      }
      if (ticks % 2 === 0) gs.emitSound('rouletteTick');
      if (!last) {
        this._addTimer(rollStep, 65);
        return;
      }
      this._dice.rolling = false;
      this._dice.faces = finals;
      this._dice.wins = finals.map((f) => spec.check(f));
      // Dado fortunato (Perk Maestro): 1 volta al giorno, se perdi, un dado si ritira da solo.
      let luckyNote = '';
      if (gs.hasMasterPerk?.('dice') && !gs.todayFlags.luckyDieUsed && !this._dice.wins[0]) {
        gs.todayFlags.luckyDieUsed = true;
        const di = Math.floor(Math.random() * finals[0].length);
        const before = finals[0][di];
        finals[0] = finals[0].map((x, i) => (i === di ? 1 + Math.floor(Math.random() * 6) : x));
        this._dice.wins[0] = spec.check(finals[0]);
        luckyNote = ` · 🎲 Dado fortunato: ${DIE_FACES[before - 1]} → ${DIE_FACES[finals[0][di] - 1]}${this._dice.wins[0] ? ', salvato!' : ''}`;
      }
      let totalWon = 0;
      finals.forEach((f, t) => {
        const won = this._dice.wins[t];
        // Più tiri insieme contano come una partita sola per il rank.
        const rankPlays = t === 0 ? undefined : 0;
        if (won) {
          const payout = this._payoutWin(bet * spec.mult, spec.mult >= 4.5);
          totalWon += payout;
          gs.recordLedger('dice', { spent: bet, won: payout, play: true, rankPlays });
          gs.submitRecord('dice', payout, `${f.join('+')}=${f.reduce((a, b) => a + b, 0)} (${spec.mult}x)`);
        } else {
          gs.recordLedger('dice', { spent: bet, won: 0, play: true, rankPlays });
          gs.recordGamblingOutcome(false);
        }
      });
      const hits = this._dice.wins.filter(Boolean).length;
      const spent = bet * tables;
      if (hits === 0) gs.emitSound('loss');
      const sums = finals.map((f) => f.reduce((a, b) => a + b, 0)).join(', ');
      this._dice.result =
        hits > 0
          ? this._withCrazy('dice', {
              won: totalWon >= spent,
              title: `🎲 ${tables > 1 ? `${hits} su ${tables} presi` : `PRESO ${sums}`}! +${formatNum(totalWon)} €`,
              text: `${spec.label} · ${this._rankQuote(spec.mult)}x${luckyNote}${tables > 1 ? ` · netto ${totalWon - spent >= 0 ? '+' : ''}${formatNum(totalWon - spent)} €` : ''}`,
            }, totalWon)
          : {
              won: false,
              title: `🎲 Uscito ${sums}`,
              text: `Niente da fare stavolta su ${spec.label} (-${formatNum(spent)} €)${luckyNote}.`,
            };
      gs.advanceClock(GAME_MINUTES.dice * tables);
      this.render();
    };
    this._addTimer(rollStep, 65);
  }

  // =========================================================================
  // 6) CALCIO BALILLA DEL BAR (Biliardino 1v1 al meglio dei 3 gol!)
  // =========================================================================
  _buildFoosballBody() {
    const f = this._foosball;
    const oppName = f.opponent === 'polpo' ? '🐙 Il Polpo' : '👩 La Friggitora';
    const mode = foosballMode(f.mode);
    if (!f.active) {
      return `
        <div class="game-action-bar">
          <div class="bar-info-row">
            <span>Difficoltà:</span>
            <div class="stake-row" style="margin:0">
              ${Object.values(FOOSBALL_MODES).map((m) => `<button type="button" class="stake-btn ${mode.id === m.id ? 'active' : ''}" data-action="foos-mode" data-val="${m.id}">${m.label} · ${this._rankQuote(m.mult, m.id === 'easy' ? 'easy' : undefined)}x</button>`).join('')}
            </div>
          </div>
          <div class="bar-info-row">
            <span>Avversario:</span>
            <div class="stake-row" style="margin:0">
              <button type="button" class="stake-btn ${f.opponent === 'polpo' ? 'active' : ''}" data-action="foos-opp" data-val="polpo">🐙 Il Polpo</button>
              <button type="button" class="stake-btn ${f.opponent === 'mom' ? 'active' : ''}" data-action="foos-opp" data-val="mom">👩 Friggitora</button>
            </div>
          </div>
          ${this._stakeBarHtml(false)}
          <button type="button" class="btn-primary" data-action="foos-start" ${this._validStake() > 0 ? '' : 'disabled'}>
            ${f.result ? '🔁 Rigioca subito' : '⚽ Metti la Pallina'} vs ${oppName} (${formatNum(this._validStake())} € · ⏱️ +${foosballMode(f.mode).minutes || GAME_MINUTES.foosball}m)
          </button>
        </div>
        ${f.result ? `<div class="result-banner ${f.result.won ? 'win' : 'loss'}"><div class="result-title">${f.result.title}</div><div class="result-quote">${f.result.text}</div></div>` : ''}
        <div class="game-note">
          ⚽ ${mode.goals === 1 ? '⚡ Golden Gol: vince chi segna per primo!' : 'Al meglio dei 3 gol:'} Muovi le stecche rosse col mouse/dito (o <code>W/S</code>), clicca o premi <code>Spazio</code> per tirare. Vinci <strong>${this._rankQuote(mode.mult, mode.id === 'easy' ? 'easy' : undefined)}x</strong>!${mode.id === 'easy' ? ' 🧸 In Facile l’avversario è lento e distratto, e ogni tanto un tuo tiro parte dritto in porta da solo ✨.' : ''}
        </div>
      `;
    }
    return `
      <div class="briscola-hud">
        <span>🔴 Tu (Berò)</span>
        <strong data-ref="foosScore" style="font-size:16px;color:#fde047">${f.pScore} — ${f.aiScore}</strong>
        <span>🔵 ${oppName}</span>
      </div>
      <button type="button" class="btn-primary" data-action="foos-kick">⚡ TIRO SECCO! (Click / Spazio)</button>
      <div class="briscola-stage-wrap">
        <canvas class="foosball-canvas" data-ref="foosballCanvas"></canvas>
      </div>
      <button type="button" class="btn-secondary game-surrender-btn" data-action="foos-surrender">🏳️ Arrenditi (partita persa, conta per le missioni)</button>
    `;
  }

  _startFoosball() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) return;

    this._foosball = {
      opponent: this._foosball.opponent,
      mode: this._foosball.mode,
      active: true,
      bet,
      pScore: 0,
      aiScore: 0,
      result: null,
    };
    gs.emitSound('click');
    this.render();
  }

  _finishFoosball(won, pScore, aiScore, surrender = false) {
    const f = this._foosball;
    if (!f.active) return;
    if (surrender && this._foosballEngine) {
      this._foosballEngine.destroy();
      this._foosballEngine = null;
    }
    f.active = false;
    f.pScore = pScore;
    f.aiScore = aiScore;
    const gs = this.gameState;
    const oppName = f.opponent === 'polpo' ? 'Il Polpo' : 'La Friggitora';

    if (won) {
      const payout = this._payoutWin(f.bet * foosballMode(f.mode).mult, true, f.mode === 'easy' ? 'easy' : undefined);
      gs.recordLedger('foosball', { spent: f.bet, won: payout, play: true });
      gs.submitRecord('foosball', payout, `${pScore}–${aiScore} vs ${oppName}`);
      f.result = this._withCrazy('foosball', {
        won: true,
        title: `⚽ VITTORIA AL BILIARDINO (${pScore}–${aiScore})! +${formatNum(payout)} €`,
        text: `Gancio secco all'incrocio! ${oppName} lancia le stecche sul bancone!`,
      }, payout);
    } else {
      gs.recordLedger('foosball', { spent: f.bet, won: 0, play: true });
      gs.recordGamblingOutcome(false);
      gs.emitSound('loss');
      f.result = surrender
        ? {
            won: false,
            title: `🏳️ TI SEI ARRESO (${pScore}–${aiScore})`,
            text: `${oppName} incassa la puntata (-${formatNum(f.bet)} €). La partita conta lo stesso!`,
          }
        : {
            won: false,
            title: `😤 PERSA AL BALILLA (${pScore}–${aiScore})`,
            text: `${oppName} ha fatto rullata illegale (-${formatNum(f.bet)} €)!`,
          };
    }
    gs.advanceClock(foosballMode(f.mode).minutes || GAME_MINUTES.foosball);
    this._addTimer(() => {
      if (this.isOpen) this.render();
    }, 650);
  }

  // =========================================================================
  // 7) FRECCETTE DA BAR (3 frecce su bersaglio professionale 20 spicchi)
  // =========================================================================
  _buildDartsBody() {
    const d = this._darts;
    if (!d.active) {
      return `
        <div class="game-action-bar">
          ${this._stakeBarHtml(false)}
          <button type="button" class="btn-primary" data-action="darts-start" ${this._validStake() > 0 ? '' : 'disabled'}>
            ${d.result ? '🔁 Rigioca subito' : '🎯 Prendi le 3 Freccette'} (${formatNum(this._validStake())} € · ⏱️ +${GAME_MINUTES.darts}m)
          </button>
        </div>
        ${d.result ? `<div class="result-banner ${d.result.won ? 'win' : 'loss'}"><div class="result-title">${d.result.title}</div><div class="result-quote">${d.result.text}</div></div>` : ''}
        <div class="game-note">
          🎯 Muovi il mouse (o il dito) per mirare e clicca per tirare: il mirino ondeggia, aspetta il punto giusto. Il Triplo 20 vale 60!<br/>
          Premi: ${[...DARTS_TIERS].reverse().map((t, i, arr) => `<strong>${t.minScore}+ pt = ${this._rankQuote(t.mult)}x${i === arr.length - 1 ? ' JACKPOT!' : ''}</strong>`).join(' · ')}
        </div>
      `;
    }
    const left = Math.max(0, 3 - d.darts.length);
    return `
      <div class="briscola-hud">
        <span>🎯 Frecce rimaste: <strong data-ref="dartsLeft">${left}/3</strong></span>
        <span>Punteggio: <strong data-ref="dartsTotal" style="color:#fde047">${d.total} pt</strong></span>
      </div>
      <button type="button" class="btn-primary" data-action="darts-throw" ${left > 0 ? '' : 'disabled'}>
        🎯 LANCIA FRECCIA (${3 - left + 1}/3)!
      </button>
      <div class="morning-subcard briscola-log-bar" data-ref="dartsLog">${d.lastHit || 'Mira col mouse e tira con Spazio, oppure tieni premuto e lascia per tirare!'}</div>
      <div class="briscola-stage-wrap">
        <canvas class="darts-canvas" data-ref="dartsCanvas"></canvas>
      </div>
    `;
  }

  _startDarts() {
    const gs = this.gameState;
    if (gs.isJuventusMatchActive()) { gs.notifyJuveBlock(); return; }
    const bet = this._validStake();
    if (bet <= 0 || !gs.spendChips(bet)) return;

    this._darts = {
      active: true,
      bet,
      darts: [],
      total: 0,
      lastHit: 'Mira col mouse (o col dito) e tira: il Triplo 20 vale 60!',
      result: null,
    };
    gs.emitSound('click');
    this.render();
  }

  _onDartThrown(hit) {
    const d = this._darts;
    if (!d.active || d.darts.length >= 3) return;
    const gs = this.gameState;
    d.darts.push(hit);
    d.total += hit.score;
    d.lastHit = `🎯 Freccia #${d.darts.length}: ${hit.label} (Totale: ${d.total} pt)`;
    gs.emitSound(hit.score >= 40 ? 'win' : 'click');

    if (this._dartsEngine) {
      this._dartsEngine.setDarts(d.darts, d.darts.length < 3);
    }

    const leftEl = this.root?.querySelector('[data-ref="dartsLeft"]');
    if (leftEl) leftEl.textContent = `${Math.max(0, 3 - d.darts.length)}/3`;
    const totEl = this.root?.querySelector('[data-ref="dartsTotal"]');
    if (totEl) totEl.textContent = `${d.total} pt`;
    const logEl = this.root?.querySelector('[data-ref="dartsLog"]');
    if (logEl) logEl.textContent = d.lastHit;

    if (d.darts.length >= 3) {
      this._addTimer(() => {
        if (!this.isOpen || !d.active) return;
        d.active = false;
        const tier = DARTS_TIERS.find((t) => d.total >= t.minScore);
        const mult = tier ? tier.mult : 0;

        const breakdown = d.darts.map((x) => x.score).join('+');
        if (mult > 0) {
          const payout = this._payoutWin(d.bet * mult, mult >= 5);
          gs.recordLedger('darts', { spent: d.bet, won: payout, play: true });
          gs.submitRecord('darts', d.total, `${breakdown} (+${formatNum(payout)} €)`);
          d.result = this._withCrazy('darts', {
            won: true,
            title: `🎯 ${d.total} PUNTI (${this._rankQuote(mult)}x)! +${formatNum(payout)} €`,
            text: `Mano ferma da campione del bar (${breakdown})!`,
          }, payout);
        } else {
          gs.recordLedger('darts', { spent: d.bet, won: 0, play: true });
          if (d.total > 0) gs.submitRecord('darts', d.total, breakdown);
          gs.recordGamblingOutcome(false);
          gs.emitSound('loss');
          d.result = {
            won: false,
            title: `🎯 Solo ${d.total} punti (${breakdown})`,
            text: `Servono almeno ${DARTS_TIERS[DARTS_TIERS.length - 1].minScore} punti per andare a premio (-${formatNum(d.bet)} €)!`,
          };
        }
        gs.advanceClock(GAME_MINUTES.darts);
        this.render();
      }, 650);
    }
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') { this.close(); return; }
        if (action === 'view-mode') {
          if (this._isBusy()) return;
          this._viewMode = btn.dataset.mode === 'records' ? 'records' : 'play';
          this.render();
          return;
        }
        if (action === 'allnighter') {
          if (this.gameState.startAllNighter().ok) this.render();
          return;
        }
        if (action === 'sleep') {
          this._stopAsync();
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onSleep?.();
          return;
        }
        if (action === 'stake') {
          const amt = btn.dataset.amt;
          const next = amt === 'allin' ? Math.min(this.gameState.money, this._getMaxBet()) : Number(amt);
          this._setStake(next);
          if (this.gameType === 'plinko' && this._plinko.balls.length > 0) {
            this._syncPlinkoLiveDom();
          } else {
            this.render();
          }
          return;
        }
        // Mines
        if (action === 'mines-bombs') {
          this._mines.bombsCount = Number(btn.dataset.val) || 5;
          this.render();
          return;
        }
        if (action === 'mines-start') { this._startMines(); return; }
        if (action === 'mines-cell') { this._pickMinesCell(Number(btn.dataset.idx)); return; }
        if (action === 'mines-cashout') { this._cashoutMines(true); return; }
        // Plinko
        if (action === 'plinko-risk') {
          if (this._plinko.balls.length > 0) return;
          this._plinko.risk = btn.dataset.val;
          this._plinko.lastSlot = -1;
          this.render();
          return;
        }
        if (action === 'plinko-drop') { this._dropPlinko(); return; }
        if (action === 'plinko-burst') { this._dropPlinkoBurst(Number(btn.dataset.count) || 5); return; }
        // Briscola
        if (action === 'brisc-opp') {
          this._briscola.opponent = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'brisc-mode') {
          this._briscola.mode = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'brisc-start') { this._startBriscola(); return; }
        if (action === 'brisc-play') { this._playBriscolaCard(Number(btn.dataset.idx)); return; }
        if (action === 'brisc-surrender') { this._surrenderBriscola(); return; }
        // Race
        if (action === 'race-pick') {
          this._race.pick = btn.dataset.id;
          this.render();
          return;
        }
        if (action === 'race-start') { this._startRace(); return; }
        // Dice
        if (action === 'dice-pick') {
          this._dice.pick = btn.dataset.id;
          this.render();
          return;
        }
        if (action === 'dice-roll') { this._rollDice(); return; }
        if (action === 'dice-n') {
          this._dice.nDice = Number(btn.dataset.n) || 2;
          this._dice.faces = [Array.from({ length: this._diceCount() }, () => 1 + Math.floor(Math.random() * 6))];
          this._dice.wins = [];
          this._dice.result = null;
          this.render();
          return;
        }
        if (action === 'dice-tables') {
          this._dice.tables = Number(btn.dataset.n) || 1;
          this.render();
          return;
        }
        // Calcio Balilla
        if (action === 'foos-mode') {
          this._foosball.mode = foosballMode(btn.dataset.val).id;
          this.gameState.emitSound?.('click');
          this.render();
          return;
        }
        if (action === 'foos-opp') {
          this._foosball.opponent = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'foos-start') { this._startFoosball(); return; }
        if (action === 'foos-kick') { this._foosballEngine?.kick(); return; }
        if (action === 'foos-surrender') { this._finishFoosball(false, this._foosball.pScore, this._foosball.aiScore, true); return; }
        // Freccette
        if (action === 'darts-start') { this._startDarts(); return; }
        if (action === 'darts-throw') { this._dartsEngine?.throwDart(); }
      });
    });
  }

  dispose() {
    this._stopAsync();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { getConsoleById } from '../game/ShopCatalog.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, recordsHeaderButton, registerGameSheet, royalSwitchButton } from './GameSheetFit.js';

const AVIATOR_META = { icon: '✈️', name: 'Cabinato Aviator del Berò' };
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import {
  AVIATOR_RULES,
  GAME_MINUTES,
  aviatorClimbSpeed,
  aviatorFlight,
  aviatorPlanesForRank,
  aviatorRocket,
  AVIATOR_ROYAL,
  DECK_DUNGEON,
} from '../game/GameBalance.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
// Aviator: colori degli aerei, incasso automatico e numero di aerei salvati (v5.33.0).
const AVIATOR_COLORS = ['#ff2a55', '#38bdf8', '#a3e635', '#c084fc', '#facc15', '#fb923c'];
const AVIATOR_PLANES_KEY = 'bero_aviator_planes_v1';
const AVIATOR_AUTO_KEY = 'bero_aviator_auto_v1';
function readAviatorPref(key, fallback) {
  try {
    const v = JSON.parse(window.localStorage.getItem(key) || 'null');
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function saveAviatorPref(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignora errori storage
  }
}

/** Un aereoplanino nel canvas di Aviator. */
function drawAviatorPlane(ctx, x, y, angle, color, flying, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flying) {
    ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
    ctx.beginPath();
    ctx.moveTo(-16, 1);
    ctx.lineTo(-32 - Math.sin(t * 28) * 6, -2);
    ctx.lineTo(-28, 4);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.quadraticCurveTo(8, -5.5, -14, -4);
  ctx.lineTo(-18, -11);
  ctx.lineTo(-11, -11);
  ctx.lineTo(-6, -3);
  ctx.lineTo(-16, 2);
  ctx.quadraticCurveTo(4, 6.5, 19, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(5, 0);
  ctx.lineTo(-6, 9);
  ctx.lineTo(-11, 8);
  ctx.lineTo(-2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.beginPath();
  ctx.ellipse(6, -1.5, 4.2, 2.1, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 1.6;
  const propLen = flying ? 5 + Math.sin(t * 55) * 3 : 6;
  ctx.beginPath();
  ctx.moveTo(20, -propLen);
  ctx.lineTo(20, propLen);
  ctx.stroke();
  ctx.restore();
}

// Storico degli ultimi voli (dove sarebbe volato via l'aereo), come nell'Aviator vero.
const AVIATOR_HIST_KEY = 'bero_aviator_history_v1';
function readAviatorHistory() {
  try {
    const v = JSON.parse(window.localStorage.getItem(AVIATOR_HIST_KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => Number.isFinite(x)).slice(0, 12) : [];
  } catch {
    return [];
  }
}
function pushAviatorHistory(x) {
  const list = [Math.round(x * 100) / 100, ...readAviatorHistory()].slice(0, 12);
  try {
    window.localStorage.setItem(AVIATOR_HIST_KEY, JSON.stringify(list));
  } catch {
    // storage pieno o bloccato: pazienza
  }
}
function aviatorHistoryHtml() {
  const list = readAviatorHistory();
  if (!list.length) return '<div class="aviator-history empty">Ultimi voli: ancora nessuno</div>';
  const tone = (x) => (x >= 10 ? 'hot' : x >= 2 ? 'good' : 'low');
  return `<div class="aviator-history"><span>Ultimi voli:</span>${list.map((x) => `<b class="${tone(x)}">${x.toFixed(2)}x</b>`).join('')}</div>`;
}

const LAST_STAKE_KEY = 'casino_bero_console_stake_v2';

export class ConsoleGameModal {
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
    this.consoleId = null;
    this._savedStake = this._loadSavedStake();
    this.stake = this._savedStake ?? 50;

    this._timerId = null;
    this._rafId = null;
  }

  _getPresets() {
    // Aviator Reale (v5.48.0): c'è anche la puntata del Re.
    if (this.royal && this.consoleId === 'aviator') return this.gameState.getRoyalBetPresets();
    return this.gameState.getGameBetPresets();
  }

  _loadSavedStake() {
    try {
      const raw = Number.parseInt(window.localStorage.getItem(LAST_STAKE_KEY) || '', 10);
      return Number.isFinite(raw) && raw > 0 ? raw : null;
    } catch {
      return null;
    }
  }

  _setStake(amount) {
    const num = Number(amount);
    this.stake = Number.isFinite(num) ? num : 0;
    if (this._getPresets().includes(this.stake)) {
      this._savedStake = this.stake;
      try {
        window.localStorage.setItem(LAST_STAKE_KEY, String(this.stake));
      } catch {
        // Ignora errori storage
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

  // --- ⚡ Raffica (v5.62.0): solo Aviator, con l'incasso automatico scelto nel pannello -------
  autoKind() {
    return 'raffica';
  }

  _autoBtn() {
    if (this.consoleId !== 'aviator') return null;
    const btn = this.root?.querySelector('[data-action="fly"], [data-action="replay"]');
    return btn && !btn.disabled ? btn : null;
  }

  autoReady() {
    return !this._avBusy && Boolean(this._autoBtn());
  }

  autoPlay(target) {
    this._avAutoOverride = target || 2;
    const btn = this._autoBtn();
    if (!btn) return false;
    btn.click();
    // "Rigioca subito" ridisegna il gioco: il volo parte al giro dopo con il pulsante Decolla.
    if (btn.dataset.action === 'replay') {
      const fly = this._autoBtn();
      if (fly?.dataset.action === 'fly') fly.click();
    }
    return Boolean(this._avBusy);
  }

  autoBusy() {
    return Boolean(this._avBusy);
  }

  autoStop() {
    this._avAutoOverride = null;
  }

  open(consoleId, { royal = false } = {}) {
    this._avBusy = false;
    this._stopLoops();
    this.royal = Boolean(royal) && this.gameState.isCapoActive?.();
    // v5.73.0: Aviator ha il suo cabinato, lo Steam Deck ha il Dungeon del Berò (3 partite al giorno).
    this.consoleId = consoleId;
    consoleId = this.consoleId;
    this.isOpen = true;
    this.root.classList.remove('hidden');

    const presets = this._getPresets();
    const money = this.gameState.money;
    if (money < presets[0]) {
      this.stake = 0;
    } else {
      this.stake = this.gameState.resolveDefaultStake(presets, this._savedStake);
    }

    if (consoleId === 'switch') this._renderSwitchGame();
    else if (consoleId === 'ps5') this._renderPs5Game();
    else if (consoleId === 'steamdeck') this._renderDeckDungeon();
    else if (consoleId === 'aviator') this._renderSteamDeckGame();
    else this.close();
  }

  close() {
    this._stopLoops();
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _stopLoops() {
    if (this._timerId) {
      clearInterval(this._timerId);
      this._timerId = null;
    }
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _stakeSelectorHtml(locked = false) {
    const presets = this._getPresets();
    const money = this.gameState.money;
    const freeFallback = money < presets[0];
    const royalStake = (i) => this.royal && this.consoleId === 'aviator' && i === presets.length - 1;
    const buttons = freeFallback
      ? `<button type="button" class="stake-btn active" data-stake="0" ${locked ? 'disabled' : ''}>Gratis (0 € · premio mini)</button>`
      : presets
          .map(
            (amt, i) =>
              `<button type="button" class="stake-btn ${royalStake(i) ? 'royal' : ''} ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${locked || money < amt ? 'disabled' : ''}>${royalStake(i) ? '👑 ' : ''}${formatNum(amt)} €</button>`
          )
          .join('');

    return `
      ${this.consoleId === 'aviator' ? rankBadgeHtml(this.gameState, 'aviator') : ''}
      <div class="stake-section ${locked ? 'locked-stake' : ''}">
        <div class="stake-header">
          <span>Posta in gioco: <strong>${this.stake > 0 ? `${formatNum(this.stake)} €` : 'Gratis (0 €)'}</strong></span>
          ${
            this.consoleId === 'aviator'
              ? ''
              : `<span>Partite oggi: <strong>${this.gameState.getConsolePlaysLeft(this.consoleId)}/3</strong></span>`
          }
        </div>
        <div class="stake-row">${buttons}</div>
      </div>
    `;
  }

  _finishGame(stake, rawPayout, title, summary, { planes = 1 } = {}) {
    this._stopLoops();
    const isAviator = this.consoleId === 'aviator';
    const consoleMeta = isAviator ? AVIATOR_META : getConsoleById(this.consoleId);
    const label =
      rawPayout > 0 ? `${consoleMeta?.icon || '🎮'} ${title}` : `${consoleMeta?.icon || '🎮'} ${title} (-${formatNum(stake)} €)`;
    const res = isAviator
      ? this.gameState.recordAviatorRound(stake, rawPayout, null, { planes, royal: this.royal })
      : this.gameState.recordConsoleMiniGame(this.consoleId, stake, rawPayout, label);
    const ledgerCat = isAviator ? 'aviator' : 'console';
    if (res.ok) this.gameState.recordLedger(ledgerCat, { spent: res.stake, won: res.payout || 0, play: true });
    // Ruota Pazza: la vincita mostrata è già moltiplicata, col motivo scritto.
    const crazy = isAviator ? this.gameState.takeCrazyBonus('aviator') : null;
    if (crazy) {
      res.payout = (res.payout || 0) + crazy.extra;
      res.delta = (res.delta || 0) + crazy.extra;
    }
    if (isAviator && res.ok) {
      this.gameState.notify(
        crazy ? `${label}: +${formatNum(res.payout)} € · ${crazy.text}` : label,
        (res.delta || 0) >= 0 ? 'win' : 'loss'
      );
    }
    if (isAviator && (res.payout || 0) > 0) {
      this.gameState.submitRecord('aviator', res.payout, title);
    }

    const playsLeft = isAviator ? Infinity : this.gameState.getConsolePlaysLeft(this.consoleId);
    const won = (res.payout || 0) > 0;
    const delta = res.delta || 0;
    const deltaLabel =
      delta > 0
        ? `+${formatNum(delta)} € netti (incassati ${formatNum(res.payout)} €)${crazy ? ` · 🎡 ×${crazy.mult}` : ''}`
        : delta < 0
          ? won
            ? `${formatNum(delta)} € netti (incassati ${formatNum(res.payout)} €)`
            : `${formatNum(delta)} €`
          : 'Pari (0 €)';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${consoleMeta?.icon || '🎮'} ${consoleMeta?.name || 'Console'}</div>
            <h2 class="modal-title">${title}</h2>
          </div>
          <div class="modal-header-actions">
            ${isAviator ? recordsHeaderButton('aviator-records', false) : ''}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="result-banner ${won && delta >= 0 ? 'win' : 'loss'}">
            <div class="result-title">${won ? (delta >= 0 ? `🎉 ${deltaLabel}` : `💸 ${deltaLabel}`) : `💥 PERSO! ${deltaLabel}`}</div>
            <div class="result-quote">${summary}</div>
            ${crazy ? `<div class="result-quote cw-win-line">${crazy.text}</div>` : ''}
          </div>
          ${isAviator ? aviatorHistoryHtml() : ''}
          <div class="morning-subcard">
            Saldo: <strong>${formatNum(this.gameState.money)} €</strong>${isAviator ? '' : ` · Partite rimaste oggi: <strong>${playsLeft}/3</strong>`}
          </div>
          <div class="result-actions">
            ${
              playsLeft > 0 && !this.gameState.isSleepyTime()
                ? `<button type="button" class="btn-primary big-tap-btn" data-action="replay">⚡ Rigioca subito!${isAviator ? '' : ` (${playsLeft}/3)`}</button>`
                : ''
            }
            <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
          </div>
        </div>
      </div>
    `;
    fitGameSheet(this.root);

    this.root.querySelectorAll('[data-action="close"]').forEach((el) =>
      el.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="replay"]')?.addEventListener('click', () => {
      this.open(this.consoleId, { royal: this.royal });
    });
    this.root.querySelector('[data-action="aviator-records"]')?.addEventListener('click', () => this._renderAviatorRecords());
  }

  /** Record del Gruppo di Aviator: si aprono solo dal pulsante 🏆. */
  _renderAviatorRecords() {
    this._stopLoops();
    this.root.innerHTML = `
      <div class="modal-sheet records-view">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${AVIATOR_META.icon} ${AVIATOR_META.name}</div>
            <h2 class="modal-title">🏆 Record del Gruppo</h2>
          </div>
          <div class="modal-header-actions">
            ${recordsHeaderButton('aviator-back', true)}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body"><div data-ref="aviatorRecordsMount"></div></div>
      </div>
    `;
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="aviator-back"]')?.addEventListener('click', () => this.open('aviator', { royal: this.royal }));
    const mount = this.root.querySelector('[data-ref="aviatorRecordsMount"]');
    if (mount) mountGameRecordsCard(mount, 'aviator', this.gameState);
  }

  // =========================================================================
  // 1) NINTENDO SWITCH: Turbo Stop del Muletto (1 TAP di riflessi, 3 secondi!)
  // =========================================================================
  _renderSwitchGame() {
    this._stopLoops();
    let running = false;
    let pos = 10; // 0..100
    let dir = 1;
    let lastTs = performance.now();

    const draw = () => {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">🕹️ Nintendo Switch · ⏱️ +15m</div>
              <h2 class="modal-title">⚡ Turbo Stop del Muletto</h2>
              <div class="modal-sub">Ferma il muletto al centro! ORO = 2.6x · VERDE = 1.5x · ROSSO = Perdi!</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(running)}
            ${
              running
                ? `<button type="button" class="btn-primary big-tap-btn" data-action="stop">🛑 FRENA ORA!</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="go">🚀 PARTI! (${this.stake > 0 ? `Punta ${formatNum(this.stake)} €` : 'Gratis'})</button>`
            }

            <div class="timing-stage">
              <div class="timing-bar">
                <div class="timing-zone red"></div>
                <div class="timing-zone green"></div>
                <div class="timing-zone gold">🎯</div>
                <div class="timing-zone green"></div>
                <div class="timing-zone red"></div>
                <div class="timing-cursor" data-ref="cursor" style="left:${pos}%">🚜</div>
              </div>
              <div class="timing-legend">
                <span>💥 Rosso: 0x</span>
                <span>✅ Verde: 1.5x</span>
                <span>🌟 Oro: 2.6x</span>
              </div>
            </div>

          </div>
        </div>
      `;
      fitGameSheet(this.root);

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          this._setStake(b.dataset.stake);
          draw();
        })
      );

      this.root.querySelector('[data-action="go"]')?.addEventListener('click', () => {
        if (this.stake > 0 && !this.gameState.canAfford(this.stake)) return;
        running = true;
        pos = Math.random() < 0.5 ? 5 : 95;
        dir = pos < 50 ? 1 : -1;
        lastTs = performance.now();
        draw();

        const cursorEl = this.root.querySelector('[data-ref="cursor"]');
        const speed = 135; // veloce ma leggibilissimo (~0.75s da un lato all'altro!)
        const tick = (now) => {
          if (!this.isOpen || !running) return;
          const dt = Math.min((now - lastTs) / 1000, 0.05);
          lastTs = now;
          pos += dir * speed * dt;
          if (pos >= 98) {
            pos = 98;
            dir = -1;
          } else if (pos <= 2) {
            pos = 2;
            dir = 1;
          }
          if (cursorEl) cursorEl.style.left = `${pos.toFixed(1)}%`;
          this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
      });

      this.root.querySelector('[data-action="stop"]')?.addEventListener('pointerdown', () => {
        if (!running) return;
        running = false;
        this._stopLoops();
        const dist = Math.abs(pos - 50);
        const baseStake = this.stake;
        if (dist <= 9) {
          const payout = baseStake > 0 ? Math.round(baseStake * 2.6) : 35;
          this._finishGame(
            baseStake,
            payout,
            '🎯 FRENATA PERFETTA (2.6x)!',
            'Precisione chirurgica tra i vasi di fiori! Il Capo applaude!'
          );
        } else if (dist <= 24) {
          const payout = baseStake > 0 ? Math.round(baseStake * 1.5) : 20;
          this._finishGame(
            baseStake,
            payout,
            '✅ BUONA FRENATA (1.5x)!',
            'Muletto parcheggiato al millimetro senza rompere niente!'
          );
        } else {
          this._finishGame(
            baseStake,
            0,
            '💥 SCHIANTATO NEI GERANI!',
            'Troppo lungo o troppo corto! Hai sfondato tre bancali di fiori.'
          );
        }
      });
    };

    draw();
  }

  // =========================================================================
  // 2) PLAYSTATION 5: Rigore Secco al 90° (1 solo tiro decisivo!)
  // =========================================================================
  _renderPs5Game() {
    this._stopLoops();

    const draw = () => {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">🎮 PlayStation 5 · ⏱️ +15m</div>
              <h2 class="modal-title">⚽ Rigore Secco al 90°</h2>
              <div class="modal-sub">1 solo calcio di rigore contro il Capo della Serra!</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml()}

            <div class="penalty-goal">
              <div class="penalty-keeper">🧤 Capo della Serra pronto al tuffo...</div>
              <div class="penalty-grid quick-penalty">
                <button type="button" class="penalty-spot" data-kick="left">
                  <strong>↖ Incrocio SX</strong>
                  <small>Tiro potente · 1.8x</small>
                </button>
                <button type="button" class="penalty-spot cucchiaio" data-kick="center">
                  <strong>🥄 Cucchiaio!</strong>
                  <small>Rischio alto · 2.6x</small>
                </button>
                <button type="button" class="penalty-spot" data-kick="right">
                  <strong>↗ Incrocio DX</strong>
                  <small>Tiro potente · 1.8x</small>
                </button>
              </div>
            </div>
          </div>
        </div>
      `;
      fitGameSheet(this.root);

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          this._setStake(b.dataset.stake);
          draw();
        })
      );

      this.root.querySelectorAll('[data-kick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const kick = btn.dataset.kick;
          const baseStake = this.stake;
          if (baseStake > 0 && !this.gameState.canAfford(baseStake)) return;

          const isCucchiaio = kick === 'center';
          const winChance = isCucchiaio ? 0.42 : 0.58;
          const mult = isCucchiaio ? 2.6 : 1.8;
          const scored = Math.random() < winChance;

          if (scored) {
            const payout = baseStake > 0 ? Math.round(baseStake * mult) : isCucchiaio ? 35 : 22;
            this._finishGame(
              baseStake,
              payout,
              isCucchiaio ? '🥄 CUCCHIAIO LEGGENDARIO (2.6x)!' : '⚽ GOOOOL ALL’INCROCIO (1.8x)!',
              isCucchiaio
                ? 'Il Capo si tuffa a vuoto mentre la palla scende morbida in rete! Esultanza sotto la curva!'
                : 'Botta imparabile sotto la traversa! Il Capo resta di sasso!'
            );
          } else {
            this._finishGame(
              baseStake,
              0,
              isCucchiaio ? '🧤 CUCCHIAIO BLOCCATO!' : '🧤 PARATONA DEL CAPO!',
              'Il Capo la blocca urlando: "Domani straordinario sul muletto!"'
            );
          }
        });
      });
    };

    draw();
  }

  // =========================================================================
  // 3) STEAM DECK: Dungeon del Berò (v5.73.0) — 5 piani, 3 porte, un mostro per piano
  // =========================================================================
  _renderDeckDungeon() {
    this._stopLoops();
    const R = DECK_DUNGEON;
    let floor = 0; // piani superati
    let running = false;
    let last = null; // { door, monster } dell'ultimo piano superato
    const payFor = (k) => (k <= 0 ? 0 : this.stake > 0 ? Math.round(this.stake * R.pays[k - 1]) : R.freePays[k - 1]);

    const draw = () => {
      const ladder = R.pays
        .map((m, i) => `<div class="dungeon-step ${i < floor ? 'done' : i === floor && running ? 'now' : ''}"><span>Piano ${i + 1}</span><strong>${String(m).replace('.', ',')}x</strong></div>`)
        .reverse()
        .join('');
      const doors = Array.from({ length: R.doors }, (_, i) => {
        const was = last && floor > 0 ? (i === last.door ? '✅' : i === last.monster ? '👹' : '') : '';
        return `<button type="button" class="dungeon-door" data-door="${i}" ${running ? '' : 'disabled'}><span class="dungeon-door-icon">🚪</span><small>${['Sinistra', 'Centro', 'Destra'][i] || i + 1}</small>${was ? `<em>${was}</em>` : ''}</button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">📟 Steam Deck · ⏱️ +15m</div>
              <h2 class="modal-title">🗡️ Dungeon del Berò</h2>
              <div class="modal-sub">Scegli una porta per piano: dietro una c’è il mostro. Incassa quando vuoi!</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(running)}
            ${
              running
                ? `<button type="button" class="btn-primary big-tap-btn" data-action="cashout" ${floor > 0 ? '' : 'disabled'}>💰 ${floor > 0 ? `Esci col bottino: ${formatNum(payFor(floor))} €` : 'Scegli la prima porta'}</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="go">🗡️ ENTRA NEL DUNGEON (${this.stake > 0 ? `Punta ${formatNum(this.stake)} €` : 'Gratis'})</button>`
            }
            <div class="dungeon-stage">
              <div class="dungeon-ladder">${ladder}</div>
              <div class="dungeon-room">
                <div class="dungeon-floor-label">${running ? `Piano ${floor + 1} di ${R.floors}` : 'Ingresso del Dungeon'}</div>
                <div class="dungeon-doors">${doors}</div>
                <div class="dungeon-hint">${running ? (floor > 0 ? `Prossimo piano: ${String(R.pays[floor]).replace('.', ',')}x` : 'Due porte sono libere, una no.') : 'Il Berò accende lo Steam Deck sotto le coperte…'}</div>
              </div>
            </div>
          </div>
        </div>
      `;
      fitGameSheet(this.root);
      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          if (running) return;
          this._setStake(b.dataset.stake);
          draw();
        })
      );
      this.root.querySelector('[data-action="go"]')?.addEventListener('click', () => {
        if (this.stake > 0 && !this.gameState.canAfford(this.stake)) return;
        if (this.gameState.getConsolePlaysLeft('steamdeck') <= 0) return;
        running = true;
        floor = 0;
        last = null;
        draw();
      });
      this.root.querySelector('[data-action="cashout"]')?.addEventListener('click', () => {
        if (!running || floor <= 0) return;
        running = false;
        const m = String(R.pays[floor - 1]).replace('.', ',');
        this._finishGame(this.stake, payFor(floor), `💰 BOTTINO DEL PIANO ${floor} (${m}x)!`, `Il Berò esce dal Dungeon con le tasche piene dopo ${floor} ${floor === 1 ? 'piano' : 'piani'}.`);
      });
      this.root.querySelectorAll('[data-door]').forEach((btn) =>
        btn.addEventListener('click', () => {
          if (!running) return;
          const door = Number(btn.dataset.door);
          const monster = Math.floor(Math.random() * R.doors);
          if (door === monster) {
            running = false;
            this._finishGame(this.stake, 0, '👹 IL MOSTRO DEL DUNGEON!', `Dietro la porta c’era il mostro, al piano ${floor + 1}. Game over: il bottino resta nel Dungeon.`);
            return;
          }
          floor += 1;
          last = { door, monster };
          if (floor >= R.floors) {
            running = false;
            this._finishGame(this.stake, payFor(floor), `🏆 DUNGEON COMPLETATO (${String(R.pays[floor - 1]).replace('.', ',')}x)!`, 'Cinque piani, cinque porte giuste: il Berò è il re del Dungeon!');
            return;
          }
          this.gameState._emit?.('sound', 'win');
          draw();
        })
      );
    };
    draw();
  }

  // =========================================================================
  // 4) Aviator del Berò (Aereoplanino animato fino a 50.00x!)
  // =========================================================================
  _renderSteamDeckGame() {
    this._stopLoops();
    const MAX_AVIATOR_MULT = AVIATOR_RULES.maxMult;
    let flying = false;
    let crashed = false;
    let mult = 1.0;
    let elapsed = 0;
    let flyAwayT = 0;
    let rocket = false;
    let lastTs = performance.now();
    // Potenziale mostrato già col rank di Aviator e il condizionatore.
    const aviatorPayMult =
      this.gameState.getGameWinMultiplier('aviator') * (this.gameState.getBedroomAcMultiplier?.() || 1);

    const drawAviatorCanvas = (canvas, curMult, curElapsed, isFlying, isCrashed, awayT = 0, planesVis = null) => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 340;
      const cssH = canvas.clientHeight || 176;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const w = cssW;
      const h = cssH;
      const padL = 22;
      const padR = 24;
      const padB = 22;
      const padT = 18;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;

      // Sfondo radar scuro con bagliore che cresce col moltiplicatore
      ctx.fillStyle = '#0a0d1a';
      ctx.fillRect(0, 0, w, h);

      const glowColor = isCrashed
        ? 'rgba(239, 68, 68, 0.28)'
        : curMult >= 20
          ? 'rgba(250, 204, 21, 0.36)'
          : curMult >= 8
            ? 'rgba(192, 132, 252, 0.34)'
            : curMult >= 2.5
              ? 'rgba(244, 63, 94, 0.28)'
              : 'rgba(56, 189, 248, 0.22)';
      const rad = ctx.createRadialGradient(w * 0.52, h * 0.55, 8, w * 0.52, h * 0.55, w * 0.62);
      rad.addColorStop(0, glowColor);
      rad.addColorStop(1, 'rgba(10, 13, 26, 0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, w, h);

      // Griglia stile Aviator
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i += 1) {
        const y = padT + (plotH / 4) * i;
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
      }
      for (let i = 1; i <= 5; i += 1) {
        const x = padL + (plotW / 5) * i;
        ctx.beginPath();
        ctx.moveTo(x, padT);
        ctx.lineTo(x, h - padB);
        ctx.stroke();
      }

      // Assi base
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, h - padB);
      ctx.lineTo(w - padR, h - padB);
      ctx.stroke();

      // Avanzamento normalizzato (curva fluida che si assesta verso l'alto a destra)
      const progressX = isFlying || isCrashed ? Math.min(0.92, 1 - Math.exp(-curElapsed * 0.22)) : 0;
      const logNorm = Math.log(Math.max(1, curMult)) / Math.log(MAX_AVIATOR_MULT);
      const progressY = isFlying || isCrashed ? Math.min(0.92, Math.pow(logNorm, 0.72) * 0.94 + progressX * 0.18) : 0;

      const tipX = padL + plotW * progressX;
      const tipY = h - padB - plotH * progressY;

      if (progressX > 0.005) {
        const lineColor = isCrashed
          ? '#ef4444'
          : curMult >= 20
            ? '#facc15'
            : curMult >= 8
              ? '#c084fc'
              : '#fb2c56';

        // Area riempita sotto la traiettoria dell'aereo
        const grad = ctx.createLinearGradient(0, tipY, 0, h - padB);
        grad.addColorStop(0, isCrashed ? 'rgba(239,68,68,0.38)' : curMult >= 20 ? 'rgba(250,204,21,0.36)' : 'rgba(251,44,86,0.36)');
        grad.addColorStop(1, 'rgba(251,44,86,0.02)');

        ctx.beginPath();
        ctx.moveTo(padL, h - padB);
        const steps = 36;
        for (let i = 1; i <= steps; i += 1) {
          const t = i / steps;
          const px = padL + (tipX - padL) * t;
          const py = h - padB - (h - padB - tipY) * Math.pow(t, 1.85);
          ctx.lineTo(px, py);
        }
        ctx.lineTo(tipX, h - padB);
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();

        // Curva principale luminosa
        ctx.beginPath();
        ctx.moveTo(padL, h - padB);
        for (let i = 1; i <= steps; i += 1) {
          const t = i / steps;
          const px = padL + (tipX - padL) * t;
          const py = h - padB - (h - padB - tipY) * Math.pow(t, 1.85);
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = lineColor;
        ctx.lineWidth = 3.2;
        ctx.shadowColor = lineColor;
        ctx.shadowBlur = 10;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }

      // Aerei (v5.33.0): uno per puntata, ognuno col suo colore. Chi vola via schizza fuori.
      const list =
        planesVis && planesVis.length
          ? planesVis
          : [{ color: AVIATOR_COLORS[0], alive: isFlying, away: isCrashed ? awayT : 0, gone: false }];
      const climbAngle = isFlying || isCrashed ? -0.28 - progressY * 0.24 : -0.1;
      list.forEach((pl, idx) => {
        if (pl.gone) return;
        const inAir = isFlying || isCrashed;
        const baseX = inAir ? tipX - idx * 12 : padL + 16 + idx * 34;
        const baseY = inAir ? tipY + idx * 15 : h - padB - 10;
        const away = pl.away || 0;
        const planeX = baseX + away * 260;
        const planeY = (pl.alive ? baseY + Math.sin(curElapsed * 8 + idx) * 1.8 : baseY) - away * 130;
        if (planeX > w + 40 || planeY < -40) return;
        drawAviatorPlane(ctx, planeX, planeY, climbAngle, pl.color, Boolean(pl.alive), curElapsed);
      });

      ctx.restore();
    };

    // Più aerei, incasso automatico e Volo d'Oro (v5.33.0).
    const rank = this.gameState.getGameRank('aviator');
    const royal = Boolean(this.royal);
    const extraRoyal = royal ? AVIATOR_ROYAL.extraPlanes : 0;
    const maxPlanes = Math.min(royal ? AVIATOR_ROYAL.maxPlanes : 99, aviatorPlanesForRank(rank) + extraRoyal);
    const planeSlots = royal ? AVIATOR_ROYAL.maxPlanes : AVIATOR_RULES.planesBase + AVIATOR_RULES.extraPlaneAtRanks.length;
    const planesKey = royal ? `${AVIATOR_PLANES_KEY}_royal` : AVIATOR_PLANES_KEY;
    let nPlanes = Math.max(1, Math.min(maxPlanes, Number(readAviatorPref(planesKey, maxPlanes)) || maxPlanes));
    const savedAuto = readAviatorPref(AVIATOR_AUTO_KEY, []);
    const autos = Array.from({ length: AVIATOR_COLORS.length }, (_, i) => {
      if (this._avAutoOverride) return this._avAutoOverride; // v5.62.0: Raffica, incasso scelto nel pannello
      const v = Number(Array.isArray(savedAuto) ? savedAuto[i] : 0);
      return AVIATOR_RULES.autoTargets.includes(v) ? v : 0;
    });
    let planes = [];
    let gold = false;
    let crown = false;
    const goldText = () => (crown ? '👑 VOLO DELLA CORONA! Tutti almeno a 3x' : '✨ VOLO D’ORO! Tutti almeno a 2x');
    let lastCrashTs = 0;
    const baseStake = () => (this.stake > 0 ? this.stake : 15);
    const planePay = (m) => Math.round(baseStake() * m * aviatorPayMult);
    const alivePlanes = () => planes.filter((p) => !p.cashedAt && !p.crashed);
    const planesVis = (now = performance.now()) =>
      (planes.length ? planes : Array.from({ length: nPlanes }, () => ({}))).map((p, i) => {
        const away = p.crashed ? Math.min(1, (now - p.crashTs) / 480) : 0;
        return {
          color: AVIATOR_COLORS[i],
          alive: flying && !p.cashedAt && !p.crashed,
          away,
          gone: Boolean(p.cashedAt) || (p.crashed && away >= 1),
        };
      });

    const planeRowHtml = (i) => {
      const color = AVIATOR_COLORS[i];
      const tag = `<span class="av-plane-tag" style="--pc:${color}">✈️ ${i + 1}</span>`;
      if (!flying && !crashed) {
        const opts = [0, ...AVIATOR_RULES.autoTargets]
          .map((t) => `<option value="${t}" ${autos[i] === t ? 'selected' : ''}>${t ? `🤖 Auto a ${t}x` : '✋ Incasso a mano'}</option>`)
          .join('');
        return `<div class="av-plane-row">${tag}<select class="av-auto-select ${autos[i] ? 'on' : ''}" data-auto="${i}">${opts}</select></div>`;
      }
      const p = planes[i];
      if (!p) return '';
      if (p.cashedAt) {
        return `<div class="av-plane-row done">${tag}<span class="av-plane-state win">✅ ${p.cashedAt.toFixed(2)}x · ${formatNum(planePay(p.cashedAt))} €${p.byAuto ? ' · auto' : ''}</span></div>`;
      }
      if (p.crashed) {
        return `<div class="av-plane-row done">${tag}<span class="av-plane-state loss">💥 volato via a ${p.crash.toFixed(2)}x</span></div>`;
      }
      return `<div class="av-plane-row">${tag}<span class="av-plane-state small">${p.auto ? `🤖 ${p.auto}x` : ''}</span><button type="button" class="av-cash-one" data-cash="${i}">💸 <span data-ref="pv-${i}">${formatNum(planePay(mult))}</span> €</button></div>`;
    };

    const draw = () => {
      const totalStake = this.stake * nPlanes;
      const canPay = this.stake <= 0 || this.gameState.canAfford(totalStake);
      const aliveNow = alivePlanes().length;
      const planeCountHtml = Array.from({ length: planeSlots }, (_, k) => {
        const n = k + 1;
        const lockedAt = n > maxPlanes ? AVIATOR_RULES.extraPlaneAtRanks[n - AVIATOR_RULES.planesBase - extraRoyal - 1] || 10 : 0;
        const cantPay = this.stake > 0 && !this.gameState.canAfford(this.stake * n);
        return `<button type="button" class="stake-btn ${nPlanes === n ? 'active' : ''}" data-planes="${n}" ${flying || lockedAt || cantPay ? 'disabled' : ''}>${lockedAt ? `🔒 Rank ${lockedAt}` : n > 3 ? `${n} ✈️` : `${'✈️'.repeat(n)}`}</button>`;
      }).join('');
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">${royal ? '👑 Versione Reale del Capo' : '🕹️ Cabinato in Camera'} · ⏱️ +${GAME_MINUTES.aviator}m ad aereo · Max ${MAX_AVIATOR_MULT.toFixed(2)}x!</div>
              <h2 class="modal-title">${royal ? '✈️ Aviator Reale' : '✈️ Aviator del Berò'}</h2>
              <div class="modal-sub">Fai decollare fino a ${maxPlanes} aerei: ognuno è una puntata e vola via per conto suo. Incassa PRIMA che scappino!</div>
            </div>
            <div class="modal-header-actions">
              ${royalSwitchButton(this.gameState, 'aviator', royal, flying)}
              ${recordsHeaderButton('aviator-records', false, flying)}
              <button type="button" class="modal-close" data-action="close">✕</button>
            </div>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(flying)}
            <div class="stake-row av-planes-count">${planeCountHtml}</div>
            ${
              flying
                ? `<button type="button" class="btn-primary big-tap-btn aviator-cashout" data-action="cashout">💸 ${aliveNow > 1 ? 'INCASSA TUTTI' : 'INCASSA ORA'}! (<span data-ref="btnVal">${formatNum(planePay(mult) * aliveNow)}</span> €)</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="fly" ${canPay ? '' : 'disabled'}>✈️ DECOLLA! (${this.stake > 0 ? `${nPlanes > 1 ? `${nPlanes} aerei · ` : ''}Punta ${formatNum(totalStake)} €` : 'Gratis'})</button>`
            }
            <div class="av-plane-rows ${(flying || crashed ? planes.length : nPlanes) > 1 ? 'two' : ''}" data-ref="planeRows">${Array.from({ length: flying || crashed ? planes.length : nPlanes }, (_, i) => `<div data-ref="prow-${i}">${planeRowHtml(i)}</div>`).join('')}</div>

            ${aviatorHistoryHtml()}
            <div class="aviator-stage ${flying ? 'live' : ''} ${crashed ? 'crashed' : ''} ${gold && flying ? 'gold' : ''} ${crown && flying ? 'gold crown' : ''}" data-ref="aviatorStage">
              <canvas class="aviator-canvas" data-ref="aviatorCanvas"></canvas>
              <div class="aviator-overlay">
                <div class="aviator-status" data-ref="aviatorStatus">
                  ${crashed ? '✈️ VOLATI VIA!' : flying ? (gold || crown ? goldText() : 'IN VOLO...') : 'PRONTO AL DECOLLO'}
                </div>
                <div class="aviator-mult" data-ref="mult">${mult.toFixed(2)}x</div>
                <div class="aviator-pot" data-ref="pot">
                  ${flying ? `In volo: ${aliveNow}/${planes.length}` : royal ? 'Ogni tanto arriva il 👑 Volo della Corona: tutti gli aerei almeno a 3x!' : 'Ogni tanto arriva il ✨ Volo d’Oro: tutti gli aerei almeno a 2x!'}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;
      fitGameSheet(this.root);

      const canvas = this.root.querySelector('[data-ref="aviatorCanvas"]');
      drawAviatorCanvas(canvas, mult, elapsed, flying, crashed, flyAwayT, planesVis());

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          this._setStake(b.dataset.stake);
          draw();
        })
      );
      this.root.querySelectorAll('[data-planes]').forEach((b) =>
        b.addEventListener('click', () => {
          nPlanes = Number(b.dataset.planes) || 1;
          saveAviatorPref(planesKey, nPlanes);
          draw();
        })
      );
      this.root.querySelectorAll('[data-auto]').forEach((b) =>
        b.addEventListener('change', () => {
          autos[Number(b.dataset.auto)] = Number(b.value) || 0;
          saveAviatorPref(AVIATOR_AUTO_KEY, autos);
          draw();
        })
      );
      this.root.querySelector('[data-action="aviator-records"]')?.addEventListener('click', () => {
        if (!flying) this._renderAviatorRecords();
      });

      const finish = () => {
        flying = false;
        this._avBusy = false;
        this._stopLoops();
        for (const p of planes) pushAviatorHistory(Math.min(MAX_AVIATOR_MULT, p.crash));
        const cashed = planes.filter((p) => p.cashedAt);
        const raw = cashed.reduce((s, p) => s + Math.round(baseStake() * p.cashedAt), 0);
        const best = cashed.reduce((m, p) => Math.max(m, p.cashedAt), 0);
        const title = cashed.length
          ? planes.length > 1
            ? `✈️ ${cashed.length}/${planes.length} INCASSATI (fino a ${best.toFixed(2)}x)!`
            : best >= MAX_AVIATOR_MULT
              ? '🚀 VOLO LEGGENDARIO 50.00x!'
              : `✈️ INCASSATO A ${best.toFixed(2)}x!`
          : planes.length > 1
            ? '✈️ TUTTI VOLATI VIA!'
            : `✈️ VOLATO VIA A ${planes[0].crash.toFixed(2)}x!`;
        const lines = planes
          .map((p, i) =>
            p.cashedAt
              ? `✈️${i + 1} incassato a ${p.cashedAt.toFixed(2)}x${p.byAuto ? ' (auto)' : ''}, volava fino a ${p.crash.toFixed(2)}x`
              : `✈️${i + 1} volato via a ${p.crash.toFixed(2)}x`
          )
          .join(' · ');
        this._finishGame(totalStake, raw, title, `${crown ? '👑 Volo della Corona! ' : gold ? '✨ Volo d’Oro! ' : ''}${lines}`, { planes: planes.length });
      };

      const updateRow = (i) => {
        const el = this.root.querySelector(`[data-ref="prow-${i}"]`);
        if (el) el.innerHTML = planeRowHtml(i);
      };

      const cashPlane = (i, at, byAuto = false) => {
        const p = planes[i];
        if (!p || p.cashedAt || p.crashed) return;
        p.cashedAt = Math.round(at * 100) / 100;
        p.byAuto = byAuto;
        this.gameState.emitSound('win');
        updateRow(i);
      };

      this.root.querySelector('.modal-body')?.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('[data-cash]');
        if (!b || !flying) return;
        cashPlane(Number(b.dataset.cash), mult);
        if (!alivePlanes().length) finish();
      });

      this.root.querySelector('[data-action="cashout"]')?.addEventListener('pointerdown', () => {
        if (!flying) return;
        planes.forEach((p, i) => cashPlane(i, mult));
        finish();
      });

      this.root.querySelector('[data-action="fly"]')?.addEventListener('click', () => {
        const n = nPlanes;
        if (this.stake > 0 && !this.gameState.canAfford(this.stake * n)) return;
        const flight = aviatorFlight(Math.random, rank, n, { royal });
        this._avBusy = true;
        gold = flight.gold;
        crown = Boolean(flight.crown);
        planes = flight.crashes.map((crash, i) => ({ crash, auto: autos[i] || 0, cashedAt: 0, crashed: false, crashTs: 0 }));
        flying = true;
        crashed = false;
        mult = 1.0;
        elapsed = 0;
        flyAwayT = 0;
        // Razzo: estratto a parte, non dice niente su dove voleranno via gli aerei.
        rocket = aviatorRocket();
        lastTs = performance.now();
        this.gameState.emitSound(gold || crown ? 'jackpot' : 'click');
        draw();

        const liveCanvas = this.root.querySelector('[data-ref="aviatorCanvas"]');
        const multEl = this.root.querySelector('[data-ref="mult"]');
        const potEl = this.root.querySelector('[data-ref="pot"]');
        const btnValEl = this.root.querySelector('[data-ref="btnVal"]');
        const statusEl = this.root.querySelector('[data-ref="aviatorStatus"]');
        const stageEl = this.root.querySelector('[data-ref="aviatorStage"]');
        if (rocket) {
          stageEl?.classList.add('rocket');
          if (statusEl) statusEl.textContent = crown ? '🚀👑 RAZZO DELLA CORONA!' : gold ? '🚀✨ RAZZO D’ORO!' : '🚀 RAZZO! IN VOLO...';
        }

        const tick = (now) => {
          if (!this.isOpen || !flying) return;
          const dt = Math.min((now - lastTs) / 1000, 0.05);
          lastTs = now;
          elapsed += dt;
          const speed = aviatorClimbSpeed(mult, rocket);
          if (rocket && mult >= AVIATOR_RULES.rocketUntil && stageEl?.classList.contains('rocket')) {
            stageEl.classList.remove('rocket');
            if (statusEl) statusEl.textContent = gold || crown ? goldText() : 'IN VOLO...';
          }
          mult = Math.min(MAX_AVIATOR_MULT, mult + dt * speed);

          planes.forEach((p, i) => {
            if (p.cashedAt || p.crashed) return;
            if (p.auto && p.auto <= p.crash && mult >= p.auto) cashPlane(i, p.auto, true);
            else if (mult >= MAX_AVIATOR_MULT && p.crash >= MAX_AVIATOR_MULT - 0.05) cashPlane(i, MAX_AVIATOR_MULT);
            else if (mult >= p.crash) {
              p.crashed = true;
              p.crashTs = now;
              lastCrashTs = now;
              this.gameState.emitSound('loss');
              updateRow(i);
            }
          });

          const alive = alivePlanes().length;
          if (!alive) {
            // L'ultimo aereo è volato via: breve animazione, poi il risultato.
            flying = false;
            if (planes.every((p) => p.crashed)) {
              crashed = true;
              if (statusEl) statusEl.textContent = planes.length > 1 ? '✈️ VOLATI VIA!' : '✈️ VOLATO VIA!';
              if (multEl) multEl.textContent = `${Math.max(...planes.map((p) => p.crash)).toFixed(2)}x`;
            }
            if (lastCrashTs === now) {
              const animateAway = (ts) => {
                if (!this.isOpen) return;
                const t = Math.min(1, (ts - lastCrashTs) / 480);
                drawAviatorCanvas(liveCanvas, mult, elapsed, false, true, t, planesVis(ts));
                if (t < 1) this._rafId = requestAnimationFrame(animateAway);
                else finish();
              };
              this._rafId = requestAnimationFrame(animateAway);
              return;
            }
            finish();
            return;
          }

          const pay = planePay(mult);
          if (multEl) multEl.textContent = `${mult.toFixed(2)}x`;
          if (potEl) potEl.textContent = `In volo: ${alive}/${planes.length} · ${formatNum(pay)} € ad aereo`;
          if (btnValEl) btnValEl.textContent = formatNum(pay * alive);
          planes.forEach((p, i) => {
            const v = this.root.querySelector(`[data-ref="pv-${i}"]`);
            if (v) v.textContent = formatNum(pay);
          });
          drawAviatorCanvas(liveCanvas, mult, elapsed, true, false, 0, planesVis(now));
          this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
      });
    };

    draw();
  }

  dispose() {
    this._stopLoops();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

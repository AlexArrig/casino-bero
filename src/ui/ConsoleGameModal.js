import { getConsoleById } from '../game/ShopCatalog.js';
import { rankBadgeHtml } from './GameRankBadge.js';
import { fitGameSheet, recordsHeaderButton, registerGameSheet } from './GameSheetFit.js';

const AVIATOR_META = { icon: '✈️', name: 'Cabinato Aviator del Berò' };
import { mountGameRecordsCard } from './GameRecordsHelper.js';
import { AVIATOR_RULES, GAME_MINUTES, aviatorClimbSpeed, aviatorCrashPoint, aviatorRocket } from '../game/GameBalance.js';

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

  open(consoleId) {
    this._stopLoops();
    // Aviator è un gioco fisso: lo Steam Deck lo apre ovunque, senza limite giornaliero.
    this.consoleId = consoleId === 'steamdeck' ? 'aviator' : consoleId;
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
    const buttons = freeFallback
      ? `<button type="button" class="stake-btn active" data-stake="0" ${locked ? 'disabled' : ''}>Gratis (0 € · premio mini)</button>`
      : presets
          .map(
            (amt) =>
              `<button type="button" class="stake-btn ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${locked || money < amt ? 'disabled' : ''}>${amt.toLocaleString('it-IT')} €</button>`
          )
          .join('');

    return `
      ${this.consoleId === 'aviator' ? rankBadgeHtml(this.gameState, 'aviator') : ''}
      <div class="stake-section ${locked ? 'locked-stake' : ''}">
        <div class="stake-header">
          <span>Posta in gioco: <strong>${this.stake > 0 ? `${this.stake.toLocaleString('it-IT')} €` : 'Gratis (0 €)'}</strong></span>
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

  _finishGame(stake, rawPayout, title, summary) {
    this._stopLoops();
    const isAviator = this.consoleId === 'aviator';
    const consoleMeta = isAviator ? AVIATOR_META : getConsoleById(this.consoleId);
    const label =
      rawPayout > 0 ? `${consoleMeta?.icon || '🎮'} ${title}` : `${consoleMeta?.icon || '🎮'} ${title} (-${stake} €)`;
    const res = isAviator
      ? this.gameState.recordAviatorRound(stake, rawPayout, null)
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
        crazy ? `${label}: +${res.payout.toLocaleString('it-IT')} € · ${crazy.text}` : label,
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
        ? `+${delta.toLocaleString('it-IT')} € netti (incassati ${res.payout.toLocaleString('it-IT')} €)${crazy ? ` · 🎡 ×${crazy.mult}` : ''}`
        : delta < 0
          ? `${delta} €`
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
          <div class="result-banner ${won ? 'win' : 'loss'}">
            <div class="result-title">${won ? `🎉 ${deltaLabel}` : `💥 PERSO! ${deltaLabel}`}</div>
            <div class="result-quote">${summary}</div>
            ${crazy ? `<div class="result-quote cw-win-line">${crazy.text}</div>` : ''}
          </div>
          ${isAviator ? aviatorHistoryHtml() : ''}
          <div class="morning-subcard">
            Saldo: <strong>${this.gameState.money.toLocaleString('it-IT')} €</strong>${isAviator ? '' : ` · Partite rimaste oggi: <strong>${playsLeft}/3</strong>`}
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
      this.open(this.consoleId);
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
    this.root.querySelector('[data-action="aviator-back"]')?.addEventListener('click', () => this.open('aviator'));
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
                : `<button type="button" class="btn-primary big-tap-btn" data-action="go">🚀 PARTI! (${this.stake > 0 ? `Punta ${this.stake} €` : 'Gratis'})</button>`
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
  // 3) STEAM DECK: Aviator del Berò (Aereoplanino animato fino a 50.00x!)
  // =========================================================================
  _renderSteamDeckGame() {
    this._stopLoops();
    const MAX_AVIATOR_MULT = AVIATOR_RULES.maxMult;
    let flying = false;
    let crashed = false;
    let mult = 1.0;
    let elapsed = 0;
    let crashAt = 1.0;
    let flyAwayT = 0;
    let rocket = false;
    let lastTs = performance.now();
    // Potenziale mostrato già col rank di Aviator e il condizionatore.
    const aviatorPayMult =
      this.gameState.getGameWinMultiplier('aviator') * (this.gameState.getBedroomAcMultiplier?.() || 1);

    const drawAviatorCanvas = (canvas, curMult, curElapsed, isFlying, isCrashed, awayT = 0) => {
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

      // Disegna l'aereoplanino rosso stile Aviator!
      const planeX = isCrashed ? tipX + awayT * 260 : isFlying ? tipX : padL + 16;
      const planeY = isCrashed
        ? tipY - awayT * 130
        : isFlying
          ? tipY + Math.sin(curElapsed * 8) * 1.8
          : h - padB - 10;
      const climbAngle = isFlying || isCrashed ? -0.28 - progressY * 0.24 : -0.1;

      if (planeX < w + 40 && planeY > -40) {
        ctx.save();
        ctx.translate(planeX, planeY);
        ctx.rotate(climbAngle);

        // Scia motore luminosa
        if (isFlying) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.75)';
          ctx.beginPath();
          ctx.moveTo(-16, 1);
          ctx.lineTo(-32 - Math.sin(curElapsed * 28) * 6, -2);
          ctx.lineTo(-28, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Fusoliera rossa Aviator
        ctx.fillStyle = '#ff2a55';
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

        // Ala centrale bianca/argento
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(5, 0);
        ctx.lineTo(-6, 9);
        ctx.lineTo(-11, 8);
        ctx.lineTo(-2, 0);
        ctx.closePath();
        ctx.fill();

        // Cabina azzurra
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.ellipse(6, -1.5, 4.2, 2.1, -0.1, 0, Math.PI * 2);
        ctx.fill();

        // Elica anteriore che gira
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6;
        const propLen = isFlying ? 5 + Math.sin(curElapsed * 55) * 3 : 6;
        ctx.beginPath();
        ctx.moveTo(20, -propLen);
        ctx.lineTo(20, propLen);
        ctx.stroke();

        ctx.restore();
      }

      ctx.restore();
    };

    const draw = () => {
      const potential = Math.round((this.stake > 0 ? this.stake : 15) * mult * aviatorPayMult);
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">🕹️ Cabinato in Camera · ⏱️ +${GAME_MINUTES.aviator}m · Max ${MAX_AVIATOR_MULT.toFixed(2)}x!</div>
              <h2 class="modal-title">✈️ Aviator del Berò</h2>
              <div class="modal-sub">Decolla con l’aereoplanino fino a 50x! Incassa PRIMA che voli via!</div>
            </div>
            <div class="modal-header-actions">
              ${recordsHeaderButton('aviator-records', false, flying)}
              <button type="button" class="modal-close" data-action="close">✕</button>
            </div>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(flying)}
            ${
              flying
                ? `<button type="button" class="btn-primary big-tap-btn aviator-cashout" data-action="cashout">💸 INCASSA ORA! (<span data-ref="btnVal">${potential.toLocaleString('it-IT')}</span> €)</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="fly">✈️ DECOLLA! (${this.stake > 0 ? `Punta ${this.stake} €` : 'Gratis'})</button>`
            }

            ${aviatorHistoryHtml()}
            <div class="aviator-stage ${flying ? 'live' : ''} ${crashed ? 'crashed' : ''}" data-ref="aviatorStage">
              <canvas class="aviator-canvas" data-ref="aviatorCanvas"></canvas>
              <div class="aviator-overlay">
                <div class="aviator-status" data-ref="aviatorStatus">
                  ${crashed ? '✈️ VOLATO VIA!' : flying ? 'IN VOLO...' : 'PRONTO AL DECOLLO'}
                </div>
                <div class="aviator-mult" data-ref="mult">${mult.toFixed(2)}x</div>
                <div class="aviator-pot" data-ref="pot">
                  ${flying ? `Incasso attuale: ${potential.toLocaleString('it-IT')} €` : 'Fino a 50.00x — scegli la puntata e decolla!'}
                </div>
              </div>
            </div>

          </div>
        </div>
      `;
      fitGameSheet(this.root);

      const canvas = this.root.querySelector('[data-ref="aviatorCanvas"]');
      drawAviatorCanvas(canvas, mult, elapsed, flying, crashed, flyAwayT);

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          this._setStake(b.dataset.stake);
          draw();
        })
      );

      this.root.querySelector('[data-action="aviator-records"]')?.addEventListener('click', () => {
        if (!flying) this._renderAviatorRecords();
      });

      this.root.querySelector('[data-action="fly"]')?.addEventListener('click', () => {
        if (this.stake > 0 && !this.gameState.canAfford(this.stake)) return;
        flying = true;
        crashed = false;
        mult = 1.0;
        elapsed = 0;
        flyAwayT = 0;

        // Punto di crash a ritorno costante (GameBalance.aviatorCrashPoint)
        crashAt = aviatorCrashPoint(Math.random, this.gameState.getGameRank('aviator'));
        // Razzo: estratto a parte, non dice niente su dove volerà via l'aereo.
        rocket = aviatorRocket();

        lastTs = performance.now();
        this.gameState.emitSound('click');
        draw();

        const liveCanvas = this.root.querySelector('[data-ref="aviatorCanvas"]');
        const multEl = this.root.querySelector('[data-ref="mult"]');
        const potEl = this.root.querySelector('[data-ref="pot"]');
        const btnValEl = this.root.querySelector('[data-ref="btnVal"]');
        const statusEl = this.root.querySelector('[data-ref="aviatorStatus"]');
        const stageEl = this.root.querySelector('[data-ref="aviatorStage"]');
        if (rocket) {
          stageEl?.classList.add('rocket');
          if (statusEl) statusEl.textContent = '🚀 RAZZO! IN VOLO...';
        }

        const tick = (now) => {
          if (!this.isOpen || !flying) return;
          const dt = Math.min((now - lastTs) / 1000, 0.05);
          lastTs = now;
          elapsed += dt;

          // Salita dolce e ben controllabile (1.0x -> 2.0x in ~4.5s, poi accelera gradualmente fino a 50x!)
          const speed = aviatorClimbSpeed(mult, rocket);
          if (rocket && mult >= AVIATOR_RULES.rocketUntil && stageEl?.classList.contains('rocket')) {
            stageEl.classList.remove('rocket');
            if (statusEl) statusEl.textContent = 'IN VOLO...';
          }
          mult = Math.min(MAX_AVIATOR_MULT, mult + dt * speed);

          if (mult >= MAX_AVIATOR_MULT && crashAt >= MAX_AVIATOR_MULT - 0.05) {
            flying = false;
            this._stopLoops();
            pushAviatorHistory(MAX_AVIATOR_MULT);
            const payout = this.stake > 0 ? Math.round(this.stake * MAX_AVIATOR_MULT) : Math.round(15 * MAX_AVIATOR_MULT);
            this._finishGame(
              this.stake,
              payout,
              '🚀 VOLO LEGGENDARIO 50.00x!',
              'L’aereoplanino del Berò ha bucato la stratosfera raggiungendo il moltiplicatore massimo 50.00x!'
            );
            return;
          }

          if (mult >= crashAt) {
            flying = false;
            crashed = true;
            this._stopLoops();
            pushAviatorHistory(crashAt);
            if (statusEl) statusEl.textContent = '✈️ VOLATO VIA!';
            if (multEl) multEl.textContent = `${crashAt.toFixed(2)}x`;
            // Breve animazione dell'aereo che schizza via prima della schermata finale
            let awayStart = performance.now();
            const animateAway = (ts) => {
              if (!this.isOpen) return;
              flyAwayT = Math.min(1, (ts - awayStart) / 480);
              drawAviatorCanvas(liveCanvas, crashAt, elapsed, false, true, flyAwayT);
              if (flyAwayT < 1) {
                this._rafId = requestAnimationFrame(animateAway);
              } else {
                this._finishGame(
                  this.stake,
                  0,
                  `✈️ VOLATO VIA A ${crashAt.toFixed(2)}x!`,
                  'L’aereoplanino è sparito tra le nuvole un attimo prima che incassassi!'
                );
              }
            };
            this._rafId = requestAnimationFrame(animateAway);
            return;
          }

          const curPot = Math.round((this.stake > 0 ? this.stake : 15) * mult * aviatorPayMult);
          if (multEl) multEl.textContent = `${mult.toFixed(2)}x`;
          if (potEl) potEl.textContent = `Incasso attuale: ${curPot.toLocaleString('it-IT')} €`;
          if (btnValEl) btnValEl.textContent = curPot.toLocaleString('it-IT');
          drawAviatorCanvas(liveCanvas, mult, elapsed, true, false, 0);
          this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
      });

      this.root.querySelector('[data-action="cashout"]')?.addEventListener('pointerdown', () => {
        if (!flying) return;
        flying = false;
        this._stopLoops();
        pushAviatorHistory(crashAt);
        const payout = this.stake > 0 ? Math.round(this.stake * mult) : Math.round(15 * mult);
        this._finishGame(
          this.stake,
          payout,
          `✈️ INCASSATO A ${mult.toFixed(2)}x!`,
          `Atterraggio perfetto! L’aereoplanino sarebbe volato via a ${crashAt.toFixed(2)}x!`
        );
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

import { getConsoleById } from '../game/ShopCatalog.js';

const CONSOLE_STAKES = [20, 50, 100];
const LAST_STAKE_KEY = 'casino_bero_console_stake_v1';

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

  _loadSavedStake() {
    try {
      const raw = Number.parseInt(window.localStorage.getItem(LAST_STAKE_KEY) || '', 10);
      return CONSOLE_STAKES.includes(raw) ? raw : null;
    } catch {
      return null;
    }
  }

  _setStake(amount) {
    const num = Number(amount);
    this.stake = Number.isFinite(num) ? num : 0;
    if (CONSOLE_STAKES.includes(this.stake)) {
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
  }

  open(consoleId) {
    this._stopLoops();
    this.consoleId = consoleId;
    this.isOpen = true;
    this.root.classList.remove('hidden');

    const money = this.gameState.money;
    if (this._savedStake && money >= this._savedStake) {
      this.stake = this._savedStake;
    } else if (this._savedStake) {
      // Se il saldo è sceso sotto l'ultima puntata usata, scegli la puntata più vicina accessibile
      const affordable = [...CONSOLE_STAKES].reverse().find((s) => s <= this._savedStake && money >= s);
      this.stake = affordable ?? (money >= 20 ? 20 : 0);
    } else {
      this.stake = money >= 50 ? 50 : money >= 20 ? 20 : 0;
    }

    if (consoleId === 'switch') this._renderSwitchGame();
    else if (consoleId === 'ps5') this._renderPs5Game();
    else if (consoleId === 'steamdeck') this._renderSteamDeckGame();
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
    const money = this.gameState.money;
    const freeFallback = money < 20;
    const buttons = freeFallback
      ? `<button type="button" class="stake-btn active" data-stake="0" ${locked ? 'disabled' : ''}>Gratis (0 € · premio mini)</button>`
      : CONSOLE_STAKES.map(
          (amt) =>
            `<button type="button" class="stake-btn ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${locked || money < amt ? 'disabled' : ''}>${amt} €</button>`
        ).join('');

    return `
      <div class="stake-section ${locked ? 'locked-stake' : ''}">
        <div class="stake-header">
          <span>Posta in gioco: <strong>${this.stake > 0 ? `${this.stake} €` : 'Gratis (0 €)'}</strong></span>
          <span>Partite oggi: <strong>${this.gameState.getConsolePlaysLeft(this.consoleId)}/3</strong></span>
        </div>
        <div class="stake-row">${buttons}</div>
      </div>
    `;
  }

  _finishGame(stake, rawPayout, title, summary) {
    this._stopLoops();
    const consoleMeta = getConsoleById(this.consoleId);
    const res = this.gameState.recordConsoleMiniGame(
      this.consoleId,
      stake,
      rawPayout,
      rawPayout > 0
        ? `${consoleMeta?.icon || '🎮'} ${title}`
        : `${consoleMeta?.icon || '🎮'} ${title} (-${stake} €)`
    );

    const playsLeft = this.gameState.getConsolePlaysLeft(this.consoleId);
    const won = (res.payout || 0) > 0;
    const delta = res.delta || 0;
    const deltaLabel =
      delta > 0
        ? `+${delta} € netti (incassati ${res.payout} €)`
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
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">
          <div class="result-banner ${won ? 'win' : 'loss'}">
            <div class="result-title">${won ? `🎉 ${deltaLabel}` : `💥 PERSO! ${deltaLabel}`}</div>
            <div class="result-quote">${summary}</div>
          </div>
          <div class="morning-subcard">
            Saldo: <strong>${this.gameState.money.toLocaleString('it-IT')} €</strong> · Partite rimaste oggi: <strong>${playsLeft}/3</strong>
          </div>
          <div class="result-actions">
            ${
              playsLeft > 0 && !this.gameState.isSleepyTime()
                ? `<button type="button" class="btn-primary" data-action="replay">⚡ Rigiochi subito! (${playsLeft}/3)</button>`
                : ''
            }
            <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="close"]').forEach((el) =>
      el.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="replay"]')?.addEventListener('click', () => {
      this.open(this.consoleId);
    });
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
              <div class="modal-kicker">🕹️ Nintendo Switch · +15 min</div>
              <h2 class="modal-title">⚡ Turbo Stop del Muletto</h2>
              <div class="modal-sub">Ferma il muletto al centro! ORO = 2.6x · VERDE = 1.5x · ROSSO = Perdi!</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(running)}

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

            ${
              running
                ? `<button type="button" class="btn-primary big-tap-btn" data-action="stop">🛑 FRENA ORA!</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="go">🚀 PARTI! (${this.stake > 0 ? `Punta ${this.stake} €` : 'Gratis'})</button>`
            }
          </div>
        </div>
      `;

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
              <div class="modal-kicker">🎮 PlayStation 5 · +15 min</div>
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
  // 3) STEAM DECK: Frittura Express (Crash / Push Your Luck da 3-6 secondi!)
  // =========================================================================
  _renderSteamDeckGame() {
    this._stopLoops();
    let frying = false;
    let mult = 1.0;
    let crashAt = 1.0;
    let lastTs = performance.now();

    const draw = () => {
      const potential = this.stake > 0 ? Math.round(this.stake * mult) : Math.round(15 * mult);
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">📟 Steam Deck · +15 min</div>
              <h2 class="modal-title">🔥 Frittura Express</h2>
              <div class="modal-sub">Il moltiplicatore sale! Scola i finocchini PRIMA che l’olio bruci!</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${this._stakeSelectorHtml(frying)}

            <div class="crash-stage ${frying ? 'live' : ''}">
              <div class="crash-icon">${frying ? '🍳🔥' : '🍳'}</div>
              <div class="crash-mult" data-ref="mult">${mult.toFixed(2)}x</div>
              <div class="crash-sub" data-ref="pot">
                ${frying ? `Incasso attuale: ${potential} €` : 'Più aspetti, più guadagni — ma può bruciare!'}
              </div>
            </div>

            ${
              frying
                ? `<button type="button" class="btn-primary big-tap-btn" data-action="cashout">🍳 SCOLA ADESSO! (<span data-ref="btnVal">${potential}</span> €)</button>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="fry">🔥 BUTTA NELL’OLIO! (${this.stake > 0 ? `Punta ${this.stake} €` : 'Gratis'})</button>`
            }
          </div>
        </div>
      `;

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-stake]').forEach((b) =>
        b.addEventListener('click', () => {
          this._setStake(b.dataset.stake);
          draw();
        })
      );

      this.root.querySelector('[data-action="fry"]')?.addEventListener('click', () => {
        if (this.stake > 0 && !this.gameState.canAfford(this.stake)) return;
        frying = true;
        mult = 1.0;
        // Curva crash eccitante ma bilanciata: ~12% brucia subito (<1.25x), spesso sale a 1.5x..3.8x!
        const r = Math.random();
        if (r < 0.14) crashAt = 1.08 + Math.random() * 0.16;
        else if (r < 0.52) crashAt = 1.3 + Math.random() * 0.65;
        else if (r < 0.84) crashAt = 1.95 + Math.random() * 1.1;
        else crashAt = 3.05 + Math.random() * 1.35;

        lastTs = performance.now();
        this.gameState.emitSound('sizzle');
        draw();

        const multEl = this.root.querySelector('[data-ref="mult"]');
        const potEl = this.root.querySelector('[data-ref="pot"]');
        const btnValEl = this.root.querySelector('[data-ref="btnVal"]');

        const tick = (now) => {
          if (!this.isOpen || !frying) return;
          const dt = Math.min((now - lastTs) / 1000, 0.05);
          lastTs = now;
          // Accelerazione esponenziale goduriosa
          mult += dt * (0.42 + (mult - 1) * 0.55);

          if (mult >= crashAt) {
            frying = false;
            this._stopLoops();
            this._finishGame(
              this.stake,
              0,
              `💨 OLIO BRUCIATO A ${crashAt.toFixed(2)}x!`,
              'Hai aspettato un attimo di troppo: padella carbonizzata e fumo in tutta la camera!'
            );
            return;
          }

          const curPot = this.stake > 0 ? Math.round(this.stake * mult) : Math.round(15 * mult);
          if (multEl) multEl.textContent = `${mult.toFixed(2)}x`;
          if (potEl) potEl.textContent = `Incasso attuale: ${curPot} €`;
          if (btnValEl) btnValEl.textContent = String(curPot);
          this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
      });

      this.root.querySelector('[data-action="cashout"]')?.addEventListener('pointerdown', () => {
        if (!frying) return;
        frying = false;
        this._stopLoops();
        const payout = this.stake > 0 ? Math.round(this.stake * mult) : Math.round(15 * mult);
        this._finishGame(
          this.stake,
          payout,
          `🍳 SCOLATO A ${mult.toFixed(2)}x!`,
          `Frittura dorata croccantissima! L'olio sarebbe bruciato a ${crashAt.toFixed(2)}x!`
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

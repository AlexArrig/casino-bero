import { getConsoleById } from '../game/ShopCatalog.js';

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

    this._timerId = null;
    this._rafId = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open(consoleId) {
    this._stopLoops();
    this.consoleId = consoleId;
    this.isOpen = true;
    this.root.classList.remove('hidden');

    if (consoleId === 'switch') this._startMulettoGame();
    else if (consoleId === 'ps5') this._startRigoriGame();
    else if (consoleId === 'steamdeck') this._startFriggitoraGame();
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

  _finishGame(earnedEuro, title, summary) {
    this._stopLoops();
    const consoleMeta = getConsoleById(this.consoleId);
    const res = this.gameState.recordConsoleMiniGame(
      this.consoleId,
      earnedEuro,
      `${consoleMeta?.icon || '🎮'} ${title}: +${Math.round(earnedEuro)} €!`
    );
    const playsLeft = this.gameState.getConsolePlaysLeft(this.consoleId);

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
          <div class="result-banner ${res.reward > 0 ? 'win' : 'info'}">
            <div class="result-title">Premio vinto: +${res.reward ?? 0} €</div>
            <div class="result-quote">${summary}</div>
          </div>
          <div class="morning-subcard">Partite rimaste oggi su questa console: <strong>${playsLeft}/3</strong></div>
          <div class="result-actions">
            ${
              playsLeft > 0
                ? `<button type="button" class="btn-primary" data-action="replay">🔁 Gioca un’altra partita</button>`
                : ''
            }
            <button type="button" class="btn-secondary" data-action="close">Torna indietro</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelectorAll('[data-action="close"]').forEach((el) =>
      el.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="replay"]')?.addEventListener('click', () => {
      this.open(this.consoleId);
    });
  }

  // =========================================================================
  // 1) NINTENDO SWITCH: Corsa col Muletto in Serra (3 corsie, 15 secondi)
  // =========================================================================
  _startMulettoGame() {
    let lane = 1; // 0, 1, 2
    let timeLeft = 15;
    let earned = 0;
    let crashes = 0;
    const entities = []; // { lane, y (0..100), type: 'coin' | 'pot' }
    let spawnAcc = 0;
    let lastTs = performance.now();

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🕹️ Nintendo Switch</div>
            <h2 class="modal-title">🚜 Corsa col Muletto in Serra</h2>
            <div class="modal-sub">Prendi 💶 (+15 €) e schiva i vasi 🪴 (-10 €)!</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">
          <div class="minigame-hud">
            <span>⏱️ <strong data-ref="time">15s</strong></span>
            <span>💶 <strong data-ref="score">0 €</strong></span>
            <span>🪴 Urti: <strong data-ref="crashes">0</strong></span>
          </div>
          <div class="muletto-track" data-ref="track">
            <div class="muletto-lane" data-lane="0"></div>
            <div class="muletto-lane" data-lane="1"></div>
            <div class="muletto-lane" data-lane="2"></div>
            <div class="muletto-layer" data-ref="layer"></div>
            <div class="muletto-player" data-ref="player">🚜</div>
          </div>
          <div class="muletto-controls">
            <button type="button" class="btn-secondary" data-move="-1">◀ Sinistra</button>
            <button type="button" class="btn-secondary" data-move="1">Destra ▶</button>
          </div>
        </div>
      </div>
    `;

    const timeEl = this.root.querySelector('[data-ref="time"]');
    const scoreEl = this.root.querySelector('[data-ref="score"]');
    const crashesEl = this.root.querySelector('[data-ref="crashes"]');
    const layerEl = this.root.querySelector('[data-ref="layer"]');
    const playerEl = this.root.querySelector('[data-ref="player"]');

    const setLane = (next) => {
      lane = Math.max(0, Math.min(2, next));
      playerEl.style.left = `${lane * 33.33 + 16.66}%`;
    };
    setLane(1);

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelectorAll('[data-lane]').forEach((el) => {
      el.addEventListener('pointerdown', () => setLane(Number(el.dataset.lane)));
    });
    this.root.querySelectorAll('[data-move]').forEach((btn) => {
      btn.addEventListener('pointerdown', () => setLane(lane + Number(btn.dataset.move)));
    });

    const tick = (now) => {
      if (!this.isOpen || this.consoleId !== 'switch') return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      timeLeft -= dt;
      if (timeLeft <= 0) {
        const finalReward = Math.max(15, earned);
        this._finishGame(
          finalReward,
          'Corsa col Muletto completata!',
          `Hai raccolto ${earned} € con ${crashes} vasi rotti in serra.`
        );
        return;
      }

      spawnAcc += dt;
      if (spawnAcc >= 0.48) {
        spawnAcc = 0;
        const type = Math.random() < 0.56 ? 'coin' : 'pot';
        entities.push({
          lane: Math.floor(Math.random() * 3),
          y: -8,
          type,
          hit: false,
        });
      }

      for (const e of entities) {
        e.y += dt * 62;
        if (!e.hit && e.y >= 78 && e.y <= 92 && e.lane === lane) {
          e.hit = true;
          if (e.type === 'coin') {
            earned += 15;
          } else {
            crashes += 1;
            earned = Math.max(0, earned - 10);
          }
        }
      }

      for (let i = entities.length - 1; i >= 0; i -= 1) {
        if (entities[i].y > 105 || entities[i].hit) {
          entities.splice(i, 1);
        }
      }

      timeEl.textContent = `${Math.ceil(timeLeft)}s`;
      scoreEl.textContent = `${earned} €`;
      crashesEl.textContent = String(crashes);

      layerEl.innerHTML = entities
        .map(
          (e) =>
            `<div class="muletto-entity" style="left:${e.lane * 33.33 + 16.66}%;top:${e.y.toFixed(1)}%">${
              e.type === 'coin' ? '💶' : '🪴'
            }</div>`
        )
        .join('');

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

  // =========================================================================
  // 2) PLAYSTATION 5: Rigori Anti-Lavoro (5 tiri contro il Capo della Serra)
  // =========================================================================
  _startRigoriGame() {
    let shot = 1;
    let goals = 0;
    let lastMsg = 'Scegli dove calciare contro il Capo della Serra!';
    const spots = [
      { id: 0, label: '↖ Alto SX' },
      { id: 1, label: '⬆ Centro' },
      { id: 2, label: '↗ Alto DX' },
      { id: 3, label: '↙ Basso SX' },
      { id: 4, label: '↘ Basso DX' },
    ];

    const renderShot = () => {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">🎮 PlayStation 5</div>
              <h2 class="modal-title">⚽ Rigori Anti-Lavoro</h2>
              <div class="modal-sub">Ogni gol vale +25 € (+40 € bonus se fai 5/5!)</div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="minigame-hud">
              <span>Tiro: <strong>${shot}/5</strong></span>
              <span>⚽ Gol: <strong>${goals}</strong></span>
              <span>💶 Premio: <strong>${goals * 25} €</strong></span>
            </div>

            <div class="morning-subcard">${lastMsg}</div>

            <div class="penalty-goal">
              <div class="penalty-keeper">🧤 Capo della Serra</div>
              <div class="penalty-grid">
                ${spots
                  .map(
                    (s) =>
                      `<button type="button" class="penalty-spot" data-spot="${s.id}">${s.label}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        </div>
      `;

      this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
      this.root.querySelectorAll('[data-spot]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const picked = Number(btn.dataset.spot);
          // Il portiere copre 2 zone su 5 (60% gol)
          const keeper1 = Math.floor(Math.random() * spots.length);
          const keeper2 = (keeper1 + 1 + Math.floor(Math.random() * (spots.length - 1))) % spots.length;
          const scored = picked !== keeper1 && picked !== keeper2;

          if (scored) {
            goals += 1;
            lastMsg = '⚽ GOOOOL! Spiazzato il Capo della Serra (+25 €)!';
          } else {
            lastMsg = '🧤 PARATO! Il Capo la blocca urlando "Domani turno doppio!"';
          }

          if (shot >= 5) {
            const perfectBonus = goals === 5 ? 40 : 0;
            const total = Math.max(10, goals * 25 + perfectBonus);
            this._finishGame(
              total,
              'Rigori Anti-Lavoro terminati!',
              `Hai segnato ${goals} gol su 5${perfectBonus ? ' (+40 € Bonus En Plein!)' : ''}!`
            );
            return;
          }

          shot += 1;
          renderShot();
        });
      });
    };

    renderShot();
  }

  // =========================================================================
  // 3) STEAM DECK: Riflessi della Friggitora (griglia 3x3 per 14 secondi)
  // =========================================================================
  _startFriggitoraGame() {
    let timeLeft = 14;
    let score = 0;
    const cells = Array.from({ length: 9 }, () => null); // null | 'finocchino' | 'patate' | 'sveglia'

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">📟 Steam Deck</div>
            <h2 class="modal-title">🍳 Riflessi della Friggitora</h2>
            <div class="modal-sub">Tocca 🥬 (+15 €) e 🍗 (+20 €), evita le sveglie ⏰ (-15 €)!</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">
          <div class="minigame-hud">
            <span>⏱️ <strong data-ref="time">14s</strong></span>
            <span>💶 <strong data-ref="score">0 €</strong></span>
          </div>
          <div class="pan-grid" data-ref="grid">
            ${cells
              .map(
                (_, idx) =>
                  `<button type="button" class="pan-cell" data-cell="${idx}">&nbsp;</button>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    const timeEl = this.root.querySelector('[data-ref="time"]');
    const scoreEl = this.root.querySelector('[data-ref="score"]');
    const cellEls = Array.from(this.root.querySelectorAll('[data-cell]'));

    const paintCells = () => {
      cellEls.forEach((el, idx) => {
        const item = cells[idx];
        el.className = `pan-cell ${item ? `has-${item}` : ''}`;
        el.textContent =
          item === 'finocchino' ? '🥬' : item === 'patate' ? '🍗' : item === 'sveglia' ? '⏰' : '';
      });
      scoreEl.textContent = `${score} €`;
    };

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    cellEls.forEach((el) => {
      el.addEventListener('pointerdown', () => {
        const idx = Number(el.dataset.cell);
        const item = cells[idx];
        if (!item) return;
        if (item === 'finocchino') score += 15;
        else if (item === 'patate') score += 20;
        else if (item === 'sveglia') score = Math.max(0, score - 15);
        cells[idx] = null;
        paintCells();
      });
    });

    let ticks = 0;
    this._timerId = setInterval(() => {
      ticks += 1;
      if (ticks % 2 === 0) {
        timeLeft -= 1;
        timeEl.textContent = `${Math.max(0, timeLeft)}s`;
        if (timeLeft <= 0) {
          this._finishGame(
            Math.max(15, score),
            'Frittura completata!',
            `Ottimi riflessi ai fornelli della Friggitora: incassati ${Math.max(15, score)} €!`
          );
          return;
        }
      }

      // Svuota e popola 2-3 padelle casuali ogni 0.5s
      for (let i = 0; i < cells.length; i += 1) {
        if (Math.random() < 0.55) cells[i] = null;
      }
      const spawns = 2 + (Math.random() < 0.4 ? 1 : 0);
      for (let s = 0; s < spawns; s += 1) {
        const idx = Math.floor(Math.random() * 9);
        const r = Math.random();
        cells[idx] = r < 0.4 ? 'finocchino' : r < 0.78 ? 'patate' : 'sveglia';
      }
      paintCells();
    }, 520);
  }

  dispose() {
    this._stopLoops();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { formatNum } from '../game/utils/MoneyFormat.js';
export class WorkMiniGameModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onFinish: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._rafId = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  _stopLoop() {
    if (this._rafId) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  close() {
    this._stopLoop();
    this.isOpen = false;
    this.root.classList.add('hidden');
  }

  // === 1) MINI-SCENA LAMPO: TURNO SUL MULETTO IN SERRA (8 SECONDI) ===
  openSerraShift(vehicle = 'bus') {
    this._stopLoop();

    // Se vai in serra col Motorino Liberty 150S: bassa probabilità (5%) di grande incidente (1 mese bloccato a casa!)
    // v5.87.0: con le Gomme Slick il rischio sale (getScooterCrashChance)
    if (vehicle === 'liberty' && Math.random() < (this.gameState.getScooterCrashChance?.() ?? 0.05)) {
      this.gameState.applyScooterMajorCrash();
      this.callbacks.onFinish?.();
      return;
    }

    this.isOpen = true;
    this.root.classList.remove('hidden');

    let lane = 1;
    let timeLeft = 8.0;
    let crates = 0;
    let crashes = 0;
    const entities = [];
    let spawnAcc = 0;
    let lastTs = performance.now();

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🌱 Turno Lampo in Serra di Fiori</div>
            <h2 class="modal-title">🚜 Guida il Muletto (8s)</h2>
            <div class="modal-sub">Raccogli i fiori 🌷 ed evita i vasi 🪴... oppure prova un colpo di teatro!</div>
          </div>
        </div>
        <div class="modal-body">
          <div class="minigame-hud">
            <span>⏱️ <strong data-ref="time">8s</strong></span>
            <span>🌷 Bonus: <strong data-ref="crates">+0 €</strong></span>
            <span>🪴 Urti: <strong data-ref="crashes">0</strong></span>
          </div>

          <div class="muletto-track serra">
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

          <button type="button" class="btn-danger" data-action="fake-fall">
            🤸 Finta Caduta
          </button>
        </div>
      </div>
    `;

    const timeEl = this.root.querySelector('[data-ref="time"]');
    const cratesEl = this.root.querySelector('[data-ref="crates"]');
    const crashesEl = this.root.querySelector('[data-ref="crashes"]');
    const layerEl = this.root.querySelector('[data-ref="layer"]');
    const playerEl = this.root.querySelector('[data-ref="player"]');

    const setLane = (next) => {
      lane = Math.max(0, Math.min(2, next));
      playerEl.style.left = `${lane * 33.33 + 16.66}%`;
    };
    setLane(1);

    this.root.querySelectorAll('[data-lane]').forEach((el) =>
      el.addEventListener('pointerdown', () => setLane(Number(el.dataset.lane)))
    );
    this.root.querySelectorAll('[data-move]').forEach((btn) =>
      btn.addEventListener('pointerdown', () => setLane(lane + Number(btn.dataset.move)))
    );

    // Bottone "Finta Caduta Strategica"
    this.root.querySelector('[data-action="fake-fall"]')?.addEventListener('click', () => {
      this._stopLoop();
      const r = Math.random();
      if (r < 0.35) {
        this.gameState.applyWorkShiftOutcome('injury', 0, vehicle);
      } else if (r < 0.5) {
        this.gameState.applyWorkShiftOutcome('sick', 0, vehicle);
      } else {
        this.gameState.applyWorkShiftOutcome('fake_caught', 0, vehicle);
      }
      this.close();
      this.callbacks.onFinish?.();
    });

    const tick = (now) => {
      if (!this.isOpen) return;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;

      timeLeft -= dt;
      if (timeLeft <= 0) {
        this._stopLoop();
        // Valuta l'esito in base agli urti + probabilità naturali di serra (bilanciate per lavorare più giorni di fila!)
        const r = Math.random();
        if (crashes >= 3) {
          if (r < 0.16) {
            this.gameState.applyWorkShiftOutcome('injury', 0, vehicle);
          } else if (r < 0.28) {
            this.gameState.applyWorkShiftOutcome('sick', 0, vehicle);
          } else {
            this.gameState.applyWorkShiftOutcome('worked', crates * 5, vehicle);
          }
        } else if (crashes >= 1) {
          if (r < 0.09) {
            this.gameState.applyWorkShiftOutcome('sick', 0, vehicle);
          } else if (r < 0.14) {
            this.gameState.applyWorkShiftOutcome('injury', 0, vehicle);
          } else {
            this.gameState.applyWorkShiftOutcome('worked', crates * 5, vehicle);
          }
        } else if (r < 0.05) {
          this.gameState.applyWorkShiftOutcome('sick', 0, vehicle);
        } else if (r < 0.08) {
          this.gameState.applyWorkShiftOutcome('injury', 0, vehicle);
        } else {
          this.gameState.applyWorkShiftOutcome('worked', crates * 5, vehicle);
        }
        this.close();
        this.callbacks.onFinish?.();
        return;
      }

      spawnAcc += dt;
      if (spawnAcc >= 0.44) {
        spawnAcc = 0;
        entities.push({
          lane: Math.floor(Math.random() * 3),
          y: -8,
          type: Math.random() < 0.5 ? 'flower' : 'pot',
          hit: false,
        });
      }

      for (const e of entities) {
        e.y += dt * 66;
        if (!e.hit && e.y >= 78 && e.y <= 92 && e.lane === lane) {
          e.hit = true;
          if (e.type === 'flower') crates += 1;
          else crashes += 1;
        }
      }

      for (let i = entities.length - 1; i >= 0; i -= 1) {
        if (entities[i].y > 105 || entities[i].hit) entities.splice(i, 1);
      }

      timeEl.textContent = `${Math.ceil(timeLeft)}s`;
      cratesEl.textContent = `+${formatNum(this.gameState.getScaledReward(crates * 5))} €`;
      crashesEl.textContent = String(crashes);
      layerEl.innerHTML = entities
        .map(
          (e) =>
            `<div class="muletto-entity" style="left:${e.lane * 33.33 + 16.66}%;top:${e.y.toFixed(1)}%">${
              e.type === 'flower' ? '🌷' : '🪴'
            }</div>`
        )
        .join('');

      this._rafId = requestAnimationFrame(tick);
    };

    this._rafId = requestAnimationFrame(tick);
  }

  // === 2) CHIAMATA DEL CAPO DELLA SERRA (SULLA MOSSA DEL GIAGUARO!) ===
  openBossCall() {
    this._stopLoop();
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.gameState.emitSound('alarm');

    // v5.76.0: premi e trattenute scalati con Prestigio e Ascensione.
    const gs = this.gameState;
    const win = (v) => gs.getScaledReward(v);
    const fine = (v) => gs.getScaledPrice(v);
    const excuses = [
      {
        id: 'alarm',
        label: '⏰ "Capo, mi si è rotta la sveglia!"',
        desc: 'La vecchia cara scusa di sempre.',
        winRate: 0.78,
        winDelta: 0,
        winMsg: 'Il Capo sospira ma ci crede: nessun richiamo!',
        failDelta: -fine(15),
        failMsg: `Il Capo non ci crede: piccola trattenuta (-${formatNum(fine(15))} €).`,
      },
      {
        id: 'tire',
        label: '🛞 "Ho bucato una gomma andando in serra!"',
        desc: 'Un po’ più azzardata, ma chissà se si impietosisce...',
        winRate: 0.62,
        winDelta: win(20),
        winMsg: `Il Capo ci casca e ti manda +${formatNum(win(20))} € per la gomma!`,
        failDelta: -fine(20),
        failMsg: `Ti ha beccato su WhatsApp online dal letto (-${formatNum(fine(20))} €)!`,
      },
      {
        id: 'signal',
        label: '📶 "In camera non prendeva il campo!"',
        desc: 'Faccia tosta pura: o la va o la spacca.',
        winRate: 0.5,
        winDelta: win(35),
        winMsg: `Geniale! Si scusa pure per averti disturbato (+${formatNum(win(35))} €)!`,
        failDelta: -fine(25),
        failMsg: `Urla furiose al telefono e multa disciplinare (-${formatNum(fine(25))} €)!`,
      },
    ];

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">📞 Chiamata in Arrivo · 08:40</div>
            <h2 class="modal-title">😡 Il Capo della Serra!</h2>
            <div class="modal-sub">"BERÒ! Dove sei?! I fiori non si scaricano da soli!"</div>
          </div>
        </div>
        <div class="modal-body">
          <div class="morning-subcard">
            Hai tentato la <strong>Mossa del Giaguaro</strong> ma il Capo ti ha chiamato sul cellulare! Scegli la scusa migliore:
          </div>
          <div class="decision-stack">
            ${excuses
              .map(
                (ex) => `
                  <button type="button" class="decision-card giaguaro" data-excuse="${ex.id}">
                    <div class="decision-head"><span>${ex.label}</span></div>
                    <div class="decision-desc">${ex.desc}</div>
                  </button>
                `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-excuse]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ex = excuses.find((e) => e.id === btn.dataset.excuse) || excuses[0];
        const ok = Math.random() < ex.winRate;
        this.gameState.chooseGiaguaro({
          delta: ok ? ex.winDelta : ex.failDelta,
          message: ok ? ex.winMsg : ex.failMsg,
        });
        this.close();
        this.callbacks.onFinish?.();
      });
    });
  }

  dispose() {
    this._stopLoop();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

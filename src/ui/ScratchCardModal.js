export class ScratchCardModal {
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
    this._claimedPrize = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
    this._claimedPrize = null;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const alreadyUsed = Boolean(gs.todayFlags.scratchedToday) && !this._claimedPrize;

    if (alreadyUsed) {
      this.root.innerHTML = `
        <div class="modal-sheet" data-balance>
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Bar Sotto Casa · 1 Gratis al Giorno</div>
              <h2 class="modal-title">🎟️ Gratta & Vinci del Bar</h2>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="result-banner info">
              <div class="result-title">Biglietto di oggi già grattato!</div>
              <div class="result-quote">
                Vai a dormire per passare al Giorno ${gs.dayNumber + 1} e ritirare un nuovo Gratta & Vinci gratis!
              </div>
            </div>
            <button type="button" class="btn-primary" data-action="close">Chiudi</button>
          </div>
        </div>
      `;
      this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
        b.addEventListener('click', () => this.close())
      );
      return;
    }

    if (this._claimedPrize) {
      this.root.innerHTML = `
        <div class="modal-sheet" data-balance>
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Premio Rivelato!</div>
              <h2 class="modal-title">🎟️ Gratta & Vinci del Bar</h2>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="scratch-revealed">
              <div class="scratch-prize-icon">${this._claimedPrize.icon}</div>
              <div class="scratch-prize-title">${this._claimedPrize.title}</div>
              <div class="scratch-prize-desc">${this._claimedPrize.desc}</div>
            </div>
            <button type="button" class="btn-primary" data-action="close">Incassa e Torna in Gioco</button>
          </div>
        </div>
      `;
      this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
        b.addEventListener('click', () => this.close())
      );
      return;
    }

    this.root.innerHTML = `
      <div class="modal-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Omaggio Giornaliero · Giorno ${gs.dayNumber}</div>
            <h2 class="modal-title">🎟️ Gratta & Vinci del Bar</h2>
            <div class="modal-sub">Gratta la patina argentata col dito o col mouse!</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">
          <div class="scratch-stage">
            <div class="scratch-under">
              <div class="scratch-prize-icon">✨</div>
              <div class="scratch-prize-title">PREMIO A SORPRESA!</div>
              <div class="scratch-prize-desc">Da 1 a 5 Power-Up gratis: più sei fortunato, più ne trovi!</div>
            </div>
            <canvas class="scratch-canvas" data-ref="canvas" width="360" height="170"></canvas>
          </div>
          <button type="button" class="btn-secondary" data-action="reveal-all">✨ Gratta tutto subito</button>
        </div>
      </div>
    `;

    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="reveal-all"]')?.addEventListener('click', () => {
      this._triggerClaim();
    });

    this._initScratchCanvas();
  }

  _triggerClaim() {
    if (this._claimedPrize) return;
    const res = this.gameState.claimScratchCardPrize();
    if (res.ok && res.prize) {
      this._claimedPrize = res.prize;
      this.render();
    }
  }

  _initScratchCanvas() {
    const canvas = this.root.querySelector('[data-ref="canvas"]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    // Disegna la patina dorata/argentata da grattare
    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, '#c7cedb');
    grad.addColorStop(0.5, '#f0d88b');
    grad.addColorStop(1, '#9ea8ba');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#2b2038';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🎟️ GRATTA QUI COL DITO', canvas.width / 2, canvas.height / 2 - 12);
    ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Vinci da 1 a 5 Power-Up', canvas.width / 2, canvas.height / 2 + 20);

    let scratching = false;
    let strokeCount = 0;

    const getPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height,
      };
    };

    const scratchAt = (x, y) => {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      strokeCount += 1;

      if (strokeCount % 10 === 0) {
        this._checkClearedRatio(canvas, ctx);
      }
    };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      scratching = true;
      if (typeof canvas.setPointerCapture === 'function') {
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      const p = getPos(e);
      scratchAt(p.x, p.y);
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!scratching) return;
      e.preventDefault();
      const p = getPos(e);
      scratchAt(p.x, p.y);
    });

    const endScratch = () => {
      if (!scratching) return;
      scratching = false;
      this._checkClearedRatio(canvas, ctx);
    };
    canvas.addEventListener('pointerup', endScratch);
    canvas.addEventListener('pointercancel', endScratch);
  }

  _checkClearedRatio(canvas, ctx) {
    if (this._claimedPrize) return;
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const step = 16; // Campiona 1 pixel ogni 4 per velocità mobile
    const totalSamples = Math.floor(pixels.length / step);
    for (let i = 3; i < pixels.length; i += step) {
      if (pixels[i] === 0) cleared += 1;
    }
    if (cleared / totalSamples >= 0.4) {
      this._triggerClaim();
    }
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { GameMode } from '../game/GameState.js';
import { MEAL_SLOTS } from '../game/data/menuCatalog.js';

export class HUD {
  /**
   * @param {HTMLElement} container
   * @param {{ onStartOrResume: () => void, onPause?: () => void, onQuickOpen?: (station: string) => void }} callbacks
   * @param {{ isTouchDevice?: boolean }} [options]
   */
  constructor(container, callbacks, options = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isTouchDevice = Boolean(options.isTouchDevice);

    this._fpsVisible = false;
    this._pulseTimeout = null;
    this._elements = {};
  }

  init(gameState) {
    const controlsMarkup = this.isTouchDevice
      ? `
          <div class="control-item"><strong>Joystick SX</strong>Esplora la sala 3D</div>
          <div class="control-item"><strong>Trascina DX</strong>Guardati intorno</div>
          <div class="control-item"><strong>GIOCA / Barra Top</strong>Apri Pranzo, Merenda, Cena o Shop</div>
          <div class="control-item"><strong>Pausa (⏸)</strong>Menu e istruzioni</div>
        `
      : `
          <div class="control-item"><strong>WASD / Frecce</strong>Esplora la sala 3D</div>
          <div class="control-item"><strong>Mouse</strong>Guardati intorno</div>
          <div class="control-item"><strong>E / Click</strong>Apri tavolo o gioca</div>
          <div class="control-item"><strong>M / B / R</strong>Menù · Negozio · Paghetta</div>
        `;

    this.container.innerHTML = `
      <div class="hud-topbar">
        <div class="chips-card">
          <div class="chips-icon">€</div>
          <div>
            <div class="chips-label" data-ref="bonusLabel">Saldo Berò</div>
            <div class="chips-value" data-ref="chips">${gameState.money.toLocaleString('it-IT')} €</div>
          </div>
        </div>

        <div class="hud-right">
          <div class="hud-right-row">
            <div class="hud-pill fps-badge hidden" data-ref="fps">60 FPS</div>
            <button type="button" class="hud-quick-btn hidden" data-ref="quickMenuBtn" aria-label="Apri Menù del Giorno">
              <span data-ref="quickMenuStatus">🍝·🥪·🍗</span>
            </button>
            <button type="button" class="hud-quick-btn shop hidden" data-ref="quickShopBtn" aria-label="Apri Negozio di Berò">
              🛋️ Shop
            </button>
            <button type="button" class="hud-icon-btn hidden" data-ref="pauseBtn" aria-label="Pausa">⏸</button>
          </div>
          <div class="hud-pill desktop-hint">WASD Muovi · E Interagisci · M Menù · B Negozio</div>
        </div>
      </div>

      <div class="toast-container" data-ref="toasts"></div>
      <div class="crosshair hidden" data-ref="crosshair"></div>
      <div class="interact-prompt hidden" data-ref="prompt"></div>

      <div class="overlay-backdrop" data-ref="overlay">
        <div class="overlay-card">
          <div class="overlay-badge">Parodia Ufficiale · Anti-Lavoro 3D</div>
          <h1 class="overlay-title" data-ref="overlayTitle">CASINÒ BERÒ</h1>
          <p class="overlay-subtitle" data-ref="overlaySubtitle">
            Indovina cosa prepara oggi <strong>La Friggitora</strong> per Nicola (Berò) tra Pranzo, Merenda e Cena! Vinci soldi, compra Power-Up e sblocca i Premi Anti-Lavoro.
          </p>
          <div class="controls-grid">${controlsMarkup}</div>
          <button type="button" class="btn-primary" data-ref="playBtn">Entra da Berò</button>
        </div>
      </div>
    `;

    const refs = this.container.querySelectorAll('[data-ref]');
    for (const el of refs) {
      this._elements[el.dataset.ref] = el;
    }

    this._onPlayClick = () => this.callbacks.onStartOrResume?.();
    this._elements.playBtn.addEventListener('click', this._onPlayClick);

    this._onPauseClick = (event) => {
      event.stopPropagation();
      this.callbacks.onPause?.();
    };
    this._elements.pauseBtn.addEventListener('click', this._onPauseClick);

    this._onQuickMenuClick = (event) => {
      event.stopPropagation();
      const firstOpen =
        MEAL_SLOTS.find((s) => !gameState.mealProgress[s.id]?.resolved)?.id || 'pranzo';
      this.callbacks.onQuickOpen?.(firstOpen);
    };
    this._elements.quickMenuBtn.addEventListener('click', this._onQuickMenuClick);

    this._onQuickShopClick = (event) => {
      event.stopPropagation();
      this.callbacks.onQuickOpen?.('shop');
    };
    this._elements.quickShopBtn.addEventListener('click', this._onQuickShopClick);

    this.syncState(gameState);
  }

  syncState(gameState) {
    if (!gameState) return;
    const bonusPct = gameState.getPassiveBonusPct();
    if (this._elements.bonusLabel) {
      this._elements.bonusLabel.textContent =
        bonusPct > 0 ? `Saldo (+${bonusPct}%)` : 'Saldo Berò';
    }

    if (this._elements.quickMenuStatus) {
      const summary = MEAL_SLOTS.map((slot) => {
        const mp = gameState.mealProgress[slot.id];
        if (!mp?.resolved) return slot.icon;
        return mp.won ? '✅' : mp.refunded ? '↺' : '❌';
      }).join(' ');
      this._elements.quickMenuStatus.textContent = summary;
    }
  }

  setMode(mode) {
    const isPlaying = mode === GameMode.PLAYING;
    const showMenuOverlay = mode === GameMode.MENU || mode === GameMode.PAUSED;

    this._elements.overlay.classList.toggle('hidden', !showMenuOverlay);
    this._elements.crosshair.classList.toggle('hidden', !isPlaying);
    this._elements.pauseBtn.classList.toggle('hidden', !(isPlaying && this.isTouchDevice));
    this._elements.quickMenuBtn.classList.toggle('hidden', !isPlaying);
    this._elements.quickShopBtn.classList.toggle('hidden', !isPlaying);

    if (!isPlaying) {
      this.setPrompt('');
    }

    if (mode === GameMode.PAUSED) {
      this._elements.overlayTitle.textContent = 'IN PAUSA';
      this._elements.overlaySubtitle.textContent =
        'Berò si sta riposando sul divano. Riprendi quando vuoi!';
      this._elements.playBtn.textContent = 'Riprendi';
    } else if (mode === GameMode.MENU) {
      this._elements.overlayTitle.textContent = 'CASINÒ BERÒ';
      this._elements.overlaySubtitle.innerHTML =
        'Indovina cosa prepara oggi <strong>La Friggitora</strong> per Nicola (Berò) tra Pranzo, Merenda e Cena! Vinci soldi, compra Power-Up e sblocca i Premi Anti-Lavoro.';
      this._elements.playBtn.textContent = 'Entra da Berò';
    }
  }

  setChips(amount) {
    const el = this._elements.chips;
    if (!el) return;
    el.textContent = `${amount.toLocaleString('it-IT')} €`;
    el.classList.remove('pulse');
    void el.offsetWidth;
    el.classList.add('pulse');

    if (this._pulseTimeout) clearTimeout(this._pulseTimeout);
    this._pulseTimeout = setTimeout(() => el.classList.remove('pulse'), 180);
  }

  setPrompt(text) {
    const promptEl = this._elements.prompt;
    const crosshairEl = this._elements.crosshair;
    if (!promptEl || !crosshairEl) return;

    if (text) {
      promptEl.textContent = text;
      promptEl.classList.remove('hidden');
      crosshairEl.classList.add('active');
    } else {
      promptEl.classList.add('hidden');
      crosshairEl.classList.remove('active');
    }
  }

  toggleFps() {
    this._fpsVisible = !this._fpsVisible;
    this._elements.fps?.classList.toggle('hidden', !this._fpsVisible);
  }

  setFps(fps) {
    if (!this._fpsVisible || !this._elements.fps) return;
    this._elements.fps.textContent = `${fps} FPS`;
  }

  showNotification(message, tone = 'info') {
    const container = this._elements.toasts;
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast ${tone}`;
    toast.textContent = message;
    container.appendChild(toast);

    while (container.children.length > 3) {
      container.firstChild.remove();
    }

    setTimeout(() => {
      toast.remove();
    }, 3400);
  }

  dispose() {
    if (this._pulseTimeout) {
      clearTimeout(this._pulseTimeout);
    }
    this._elements.playBtn?.removeEventListener('click', this._onPlayClick);
    this._elements.pauseBtn?.removeEventListener('click', this._onPauseClick);
    this._elements.quickMenuBtn?.removeEventListener('click', this._onQuickMenuClick);
    this._elements.quickShopBtn?.removeEventListener('click', this._onQuickShopClick);
    this.container.innerHTML = '';
    this._elements = {};
  }
}

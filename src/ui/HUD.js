import { GameMode } from '../game/GameState.js';

export class HUD {
  /**
   * @param {HTMLElement} container
   * @param {{ onStartOrResume: () => void, onPause?: () => void }} callbacks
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

  init(initialChips) {
    const controlsMarkup = this.isTouchDevice
      ? `
          <div class="control-item"><strong>Joystick SX</strong>Cammina (a fondo = corri)</div>
          <div class="control-item"><strong>Trascina DX</strong>Guardati intorno</div>
          <div class="control-item"><strong>Tap / GIOCA</strong>Usa Slot o Tavolo</div>
          <div class="control-item"><strong>Pausa (⏸)</strong>Menu / Controlli</div>
        `
      : `
          <div class="control-item"><strong>WASD / Frecce</strong>Cammina nella sala</div>
          <div class="control-item"><strong>Mouse</strong>Guardati intorno</div>
          <div class="control-item"><strong>E / Click</strong>Gioca alla postazione</div>
          <div class="control-item"><strong>Shift / R / F</strong>Corri · Bonus · FPS</div>
        `;

    this.container.innerHTML = `
      <div class="hud-topbar">
        <div class="chips-card">
          <div class="chips-icon">★</div>
          <div>
            <div class="chips-label">Fiches</div>
            <div class="chips-value" data-ref="chips">${initialChips.toLocaleString('it-IT')}</div>
          </div>
        </div>
        <div class="hud-right">
          <div class="hud-right-row">
            <div class="hud-pill fps-badge hidden" data-ref="fps">60 FPS</div>
            <button type="button" class="hud-icon-btn hidden" data-ref="pauseBtn" aria-label="Pausa">⏸</button>
          </div>
          <div class="hud-pill desktop-hint">WASD Muovi · E / Click Interagisci · Esc Pausa</div>
        </div>
      </div>

      <div class="toast-container" data-ref="toasts"></div>
      <div class="crosshair hidden" data-ref="crosshair"></div>
      <div class="interact-prompt hidden" data-ref="prompt"></div>

      <div class="overlay-backdrop" data-ref="overlay">
        <div class="overlay-card">
          <div class="overlay-badge">${this.isTouchDevice ? 'Mobile 3D Salon' : 'Low-Poly 3D Salon'}</div>
          <h1 class="overlay-title" data-ref="overlayTitle">CASINO BERO</h1>
          <p class="overlay-subtitle" data-ref="overlaySubtitle">
            Esplora la sala del casinò in prima persona e prova la fortuna alle Slot Machine 3D.
          </p>
          <div class="controls-grid">${controlsMarkup}</div>
          <button type="button" class="btn-primary" data-ref="playBtn">Entra nel Casinò</button>
        </div>
      </div>
    `;

    const refs = this.container.querySelectorAll('[data-ref]');
    for (const el of refs) {
      this._elements[el.dataset.ref] = el;
    }

    this._onPlayClick = () => {
      if (typeof this.callbacks.onStartOrResume === 'function') {
        this.callbacks.onStartOrResume();
      }
    };
    this._elements.playBtn.addEventListener('click', this._onPlayClick);

    this._onPauseClick = (event) => {
      event.stopPropagation();
      if (typeof this.callbacks.onPause === 'function') {
        this.callbacks.onPause();
      }
    };
    this._elements.pauseBtn.addEventListener('click', this._onPauseClick);
  }

  setMode(mode) {
    const isPlaying = mode === GameMode.PLAYING;
    this._elements.overlay.classList.toggle('hidden', isPlaying);
    this._elements.crosshair.classList.toggle('hidden', !isPlaying);
    this._elements.pauseBtn.classList.toggle('hidden', !(isPlaying && this.isTouchDevice));

    if (!isPlaying) {
      this.setPrompt('');
    }

    if (mode === GameMode.PAUSED) {
      this._elements.overlayTitle.textContent = 'IN PAUSA';
      this._elements.overlaySubtitle.textContent =
        'Riprendi l’esplorazione della sala o prova un’altra postazione.';
      this._elements.playBtn.textContent = 'Riprendi';
    } else if (mode === GameMode.MENU) {
      this._elements.overlayTitle.textContent = 'CASINO BERO';
      this._elements.overlaySubtitle.textContent =
        'Esplora la sala del casinò in prima persona e prova la fortuna alle Slot Machine 3D.';
      this._elements.playBtn.textContent = 'Entra nel Casinò';
    }
  }

  setChips(amount) {
    const el = this._elements.chips;
    if (!el) return;
    el.textContent = amount.toLocaleString('it-IT');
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

    // Mantieni al massimo 3 notifiche contemporanee
    while (container.children.length > 3) {
      container.firstChild.remove();
    }

    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  dispose() {
    if (this._pulseTimeout) {
      clearTimeout(this._pulseTimeout);
    }
    if (this._elements.playBtn && this._onPlayClick) {
      this._elements.playBtn.removeEventListener('click', this._onPlayClick);
    }
    if (this._elements.pauseBtn && this._onPauseClick) {
      this._elements.pauseBtn.removeEventListener('click', this._onPauseClick);
    }
    this.container.innerHTML = '';
    this._elements = {};
  }
}

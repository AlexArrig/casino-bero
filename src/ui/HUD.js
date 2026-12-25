import { GameMode } from '../game/GameState.js';
import { MEAL_SLOTS } from '../game/data/menuCatalog.js';

export class HUD {
  /**
   * @param {HTMLElement} container
   * @param {{ onStartOrResume: () => void, onPause?: () => void, onQuickOpen?: (station: string) => void, onSleep?: () => void }} callbacks
   * @param {{ isTouchDevice?: boolean }} [options]
   */
  constructor(container, callbacks, options = {}) {
    this.container = container;
    this.callbacks = callbacks;
    this.isTouchDevice = Boolean(options.isTouchDevice);

    this._fpsVisible = false;
    this._pulseTimeout = null;
    this._elements = {};
    this._lastGameState = null;
  }

  init(gameState) {
    this._lastGameState = gameState;

    const controlsMarkup = this.isTouchDevice
      ? `
          <div class="control-item"><strong>Joystick SX</strong>Esplora Camera & Cucina</div>
          <div class="control-item"><strong>Trascina DX</strong>Guardati intorno</div>
          <div class="control-item"><strong>GIOCA / Top Bar</strong>PC, Menù, Shop, Letto</div>
          <div class="control-item"><strong>Pausa (⏸)</strong>Menu e controlli</div>
        `
      : `
          <div class="control-item"><strong>WASD / Frecce</strong>Esplora Camera & Cucina</div>
          <div class="control-item"><strong>Mouse</strong>Guardati intorno</div>
          <div class="control-item"><strong>E / Click</strong>PC, Letto, Tavoli, Slot</div>
          <div class="control-item"><strong>M / B / R</strong>Menù · Negozio · Paghetta</div>
        `;

    this.container.innerHTML = `
      <div class="hud-topbar">
        <div class="hud-left-stack">
          <div class="chips-card">
            <div class="chips-icon">€</div>
            <div>
              <div class="chips-label" data-ref="bonusLabel">Saldo Berò</div>
              <div class="chips-value" data-ref="chips">${gameState.money.toLocaleString('it-IT')} €</div>
            </div>
          </div>
          <div class="day-pill" data-ref="dayBadge">G1 · Lun · 07:30</div>
        </div>

        <div class="hud-right">
          <div class="hud-right-row">
            <div class="hud-pill fps-badge hidden" data-ref="fps">60 FPS</div>
            <button type="button" class="hud-quick-btn hidden" data-ref="quickMenuBtn" aria-label="Apri Menù del Giorno">
              <span data-ref="quickMenuStatus">🍝 🥪 🍗</span>
            </button>
            <button type="button" class="hud-quick-btn shop hidden" data-ref="quickShopBtn" aria-label="Apri Negozio">
              🛋️ Shop
            </button>
            <button type="button" class="hud-quick-btn social hidden" data-ref="quickSocialBtn" aria-label="Classifica e Amici">
              🏆 Amici
            </button>
            <button type="button" class="hud-quick-btn sleep hidden" data-ref="quickSleepBtn" aria-label="Vai a dormire">
              🌙 Dormi
            </button>
            <button type="button" class="hud-quick-btn cloud hidden" data-ref="cloudBtn" aria-label="Account Cloud">
              ☁️ Accedi
            </button>
            <button type="button" class="hud-icon-btn hidden" data-ref="muteBtn" aria-label="Audio">🔊</button>
            <button type="button" class="hud-icon-btn hidden" data-ref="pauseBtn" aria-label="Pausa">⏸</button>
          </div>
          <div class="hud-pill desktop-hint">WASD Muovi · E Interagisci · M Menù · B Shop</div>
        </div>
      </div>

      <div class="inps-banner hidden" data-ref="inpsBanner">
        🚨 VISITA FISCALE INPS! CORRI A LETTO IN CAMERA! (<span data-ref="inpsTimer">13s</span>)
      </div>
      <div class="toast-container" data-ref="toasts"></div>
      <div class="crosshair hidden" data-ref="crosshair"></div>
      <div class="interact-prompt hidden" data-ref="prompt"></div>

      <div class="overlay-backdrop" data-ref="overlay">
        <div class="overlay-card">
          <div class="overlay-badge">Giorno ${gameState.dayNumber} · Il Sogno di Vita del Berò</div>
          <h1 class="overlay-title" data-ref="overlayTitle">CASINÒ BERÒ</h1>
          <p class="overlay-subtitle" data-ref="overlaySubtitle">
            Vivi il sogno di vita del <strong>Berò</strong>: svegliati nella tua camera da gaming a 3 schermi, gestisci la giornata tra serra e <strong>Mossa del Giaguaro</strong>, scommetti sui piatti della <strong>Friggitora</strong> e conquista console e Jeep Avenger!
          </p>
          <div class="controls-grid">${controlsMarkup}</div>
          <div class="overlay-actions">
            <button type="button" class="btn-primary" data-ref="playBtn">Vivi la Giornata del Berò</button>
            <button type="button" class="btn-secondary" data-ref="overlayAuthBtn">☁️ Accedi / Salva nel Cloud</button>
          </div>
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
      const gs = this._lastGameState;
      const firstOpen =
        MEAL_SLOTS.find((s) => !gs?.mealProgress[s.id]?.resolved)?.id || 'pranzo';
      this.callbacks.onQuickOpen?.(firstOpen);
    };
    this._elements.quickMenuBtn.addEventListener('click', this._onQuickMenuClick);

    this._onQuickShopClick = (event) => {
      event.stopPropagation();
      this.callbacks.onQuickOpen?.('shop');
    };
    this._elements.quickShopBtn.addEventListener('click', this._onQuickShopClick);

    this._onQuickSocialClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenSocial?.();
    };
    this._elements.quickSocialBtn.addEventListener('click', this._onQuickSocialClick);

    this._onMuteClick = (event) => {
      event.stopPropagation();
      this.callbacks.onToggleMute?.();
    };
    this._elements.muteBtn.addEventListener('click', this._onMuteClick);

    this._onQuickSleepClick = (event) => {
      event.stopPropagation();
      this.callbacks.onSleep?.();
    };
    this._elements.quickSleepBtn.addEventListener('click', this._onQuickSleepClick);

    this._onCloudClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenAuth?.();
    };
    this._elements.cloudBtn.addEventListener('click', this._onCloudClick);
    this._elements.overlayAuthBtn.addEventListener('click', this._onCloudClick);

    this.syncState(gameState);
  }

  setMuted(muted) {
    if (this._elements.muteBtn) {
      this._elements.muteBtn.textContent = muted ? '🔇' : '🔊';
    }
  }

  setInpsAlert(active, timeLeft = 0) {
    if (!this._elements.inpsBanner) return;
    this._elements.inpsBanner.classList.toggle('hidden', !active);
    if (active && this._elements.inpsTimer) {
      this._elements.inpsTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    }
  }

  setCloudStatus({ status, session }) {
    const label = session?.username
      ? status === 'syncing'
        ? `☁️ @${session.username}…`
        : `☁️ @${session.username}`
      : '☁️ Accedi';

    if (this._elements.cloudBtn) {
      this._elements.cloudBtn.textContent = label;
      this._elements.cloudBtn.classList.toggle('connected', Boolean(session?.username));
    }
    if (this._elements.overlayAuthBtn) {
      this._elements.overlayAuthBtn.textContent = session?.username
        ? `☁️ Account: @${session.username} (Cloud Attivo)`
        : '☁️ Accedi / Salva Progressi nel Cloud';
    }
  }

  syncState(gameState) {
    if (!gameState) return;
    this._lastGameState = gameState;

    const bonusPct = gameState.getPassiveBonusPct();
    if (this._elements.bonusLabel) {
      this._elements.bonusLabel.textContent =
        bonusPct > 0 ? `Saldo (+${bonusPct}%)` : 'Saldo Berò';
    }

    if (this._elements.dayBadge) {
      const shortWeekday = gameState.weekdayName.slice(0, 3);
      const leaveTxt = gameState.leaveType
        ? gameState.leaveType === 'injury'
          ? ` · 🩹 ${gameState.leaveDaysLeft}g`
          : ` · 🤒 ${gameState.leaveDaysLeft}g`
        : '';
      this._elements.dayBadge.textContent = `G${gameState.dayNumber} ${shortWeekday} · ${gameState.clockText}${leaveTxt}`;
    }

    if (this._elements.quickMenuStatus) {
      const summary = MEAL_SLOTS.map((slot) => {
        const mp = gameState.mealProgress[slot.id];
        if (mp?.skippedByWork) return '🚜';
        if (!mp?.resolved) return slot.icon;
        return mp.won ? '✅' : mp.refunded ? '↺' : '❌';
      }).join(' ');
      this._elements.quickMenuStatus.textContent = summary;
    }

    if (this._elements.quickSleepBtn) {
      const showSleep =
        gameState.mode === GameMode.PLAYING && gameState.areAllMealsResolved();
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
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
    this._elements.quickSocialBtn.classList.toggle('hidden', !isPlaying);
    this._elements.cloudBtn.classList.toggle('hidden', !isPlaying);
    this._elements.muteBtn.classList.toggle('hidden', !isPlaying);

    if (this._elements.quickSleepBtn) {
      const showSleep = isPlaying && this._lastGameState?.areAllMealsResolved();
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
    }

    if (!isPlaying) {
      this.setPrompt('');
    }

    if (mode === GameMode.PAUSED) {
      this._elements.overlayTitle.textContent = 'IN PAUSA';
      this._elements.overlaySubtitle.textContent =
        'Berò si sta riposando sulla sedia ergonomica. Riprendi quando vuoi!';
      this._elements.playBtn.textContent = 'Riprendi';
    } else if (mode === GameMode.MENU) {
      this._elements.overlayTitle.textContent = 'CASINÒ BERÒ';
      this._elements.overlaySubtitle.innerHTML =
        'Vivi il sogno di vita del <strong>Berò</strong>: svegliati nella tua camera da gaming a 3 schermi, gestisci la giornata tra serra e <strong>Mossa del Giaguaro</strong>, scommetti sui piatti della <strong>Friggitora</strong> e conquista console e Jeep Avenger!';
      this._elements.playBtn.textContent = 'Vivi la Giornata del Berò';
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
    this._elements.quickSocialBtn?.removeEventListener('click', this._onQuickSocialClick);
    this._elements.muteBtn?.removeEventListener('click', this._onMuteClick);
    this._elements.quickSleepBtn?.removeEventListener('click', this._onQuickSleepClick);
    this._elements.cloudBtn?.removeEventListener('click', this._onCloudClick);
    this._elements.overlayAuthBtn?.removeEventListener('click', this._onCloudClick);
    this.container.innerHTML = '';
    this._elements = {};
  }
}

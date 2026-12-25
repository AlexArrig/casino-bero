import { GameMode } from '../game/GameState.js';

export class HUD {
  /**
   * @param {HTMLElement} container
   * @param {object} callbacks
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
          <div class="control-item"><strong>Joystick SX</strong>Esplora Camera, Cucina & Garage</div>
          <div class="control-item"><strong>Trascina DX</strong>Guardati intorno</div>
          <div class="control-item"><strong>📱 Telefono</strong>Menù, Shop, Gratta, Amici, Opzioni</div>
          <div class="control-item"><strong>Pausa (⏸)</strong>Menu e pausa</div>
        `
      : `
          <div class="control-item"><strong>WASD / Frecce</strong>Esplora Camera, Cucina & Garage</div>
          <div class="control-item"><strong>Mouse</strong>Guardati intorno</div>
          <div class="control-item"><strong>E / Click</strong>PC, Letto, Tavoli, Garage, Slot</div>
          <div class="control-item"><strong>P / M / B</strong>Telefono · Menù · Negozio</div>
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
          <div class="clock-card" data-ref="dayBadge">
            <div class="clock-time" data-ref="clockTime">⏰ ${gameState.clockText}</div>
            <div class="clock-day" data-ref="clockDay">G${gameState.dayNumber} · ${gameState.weekdayName}</div>
          </div>
          <div class="discord-hud-pill hidden" data-ref="discordHint"></div>
        </div>

        <div class="hud-right">
          <div class="hud-right-row">
            <div class="hud-pill fps-badge hidden" data-ref="fps">60 FPS</div>
            <button type="button" class="hud-quick-btn sleep hidden" data-ref="quickSleepBtn" aria-label="Vai a dormire">
              🌙 Dormi
            </button>
            <button type="button" class="hud-quick-btn phone hidden" data-ref="phoneBtn" aria-label="Smartphone del Berò">
              📱 Telefono
              <span class="phone-dot hidden" data-ref="phoneDot"></span>
            </button>
            <button type="button" class="hud-icon-btn hidden" data-ref="pauseBtn" aria-label="Pausa">⏸</button>
          </div>
          <div class="hud-pill desktop-hint">WASD Muovi · E Interagisci · P Telefono · Esc Pausa</div>
        </div>
      </div>

      <div class="inps-banner hidden" data-ref="inpsBanner">
        🚨 VISITA FISCALE INPS! CORRI A LETTO IN CAMERA! (<span data-ref="inpsTimer">13s</span>)
      </div>
      <div class="inps-banner dad-banner hidden" data-ref="dadBanner">
        👨 ARRIVA IL BABBO! "Berò, vai a lavorare?!" CORRI A LETTO A FAR FINTA DI DORMIRE! (<span data-ref="dadTimer">12s</span>)
      </div>
      <button type="button" class="inps-banner juve-banner hidden" data-ref="juveBanner">
        ⚫⚪ LIVE: <span data-ref="juveBannerText">JUVENTUS</span> — 📺 CLICCA QUI PER GUARDARLA!
      </button>
      <div class="gta-waypoint hidden" data-ref="gtaWaypoint">
        <span class="gta-arrow" data-ref="gtaArrow">▲</span>
        <span class="gta-label" data-ref="gtaDist">🛏️ LETTO · 10m</span>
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

    this._onPhoneClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenPhone?.();
    };
    this._elements.phoneBtn.addEventListener('click', this._onPhoneClick);

    this._onQuickSleepClick = (event) => {
      event.stopPropagation();
      this.callbacks.onSleep?.();
    };
    this._elements.quickSleepBtn.addEventListener('click', this._onQuickSleepClick);

    this._onCloudClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenAuth?.();
    };
    this._elements.overlayAuthBtn.addEventListener('click', this._onCloudClick);

    this._onJuveBannerClick = (event) => {
      event.stopPropagation();
      this.callbacks.onWatchJuve?.();
    };
    this._elements.juveBanner.addEventListener('click', this._onJuveBannerClick);

    this.syncState(gameState);
  }

  setInpsAlert(active, timeLeft = 0) {
    if (!this._elements.inpsBanner) return;
    this._elements.inpsBanner.classList.toggle('hidden', !active);
    if (active && this._elements.inpsTimer) {
      this._elements.inpsTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    }
  }

  setDadAlert(active, timeLeft = 0) {
    if (!this._elements.dadBanner) return;
    this._elements.dadBanner.classList.toggle('hidden', !active);
    if (active && this._elements.dadTimer) {
      this._elements.dadTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    }
  }

  setGtaWaypoint(visible, angleDeg = 0, distanceMeters = 0) {
    if (!this._elements.gtaWaypoint) return;
    this._elements.gtaWaypoint.classList.toggle('hidden', !visible);
    if (visible) {
      if (this._elements.gtaArrow) {
        this._elements.gtaArrow.style.transform = `rotate(${Math.round(angleDeg)}deg)`;
      }
      if (this._elements.gtaDist) {
        this._elements.gtaDist.textContent = `🔴 LETTO · ${Math.max(1, Math.round(distanceMeters))}m`;
      }
    }
  }

  setCloudStatus({ session }) {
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
      const lazyTag = gameState.lazyPenaltyActive ? ' · 😴 -25%' : '';
      const bonusStr = bonusPct > 0 ? ` (+${bonusPct}%)` : bonusPct < 0 ? ` (${bonusPct}%)` : '';
      this._elements.bonusLabel.textContent = `Saldo${bonusStr || ' Berò'}${lazyTag}`;
    }

    if (this._elements.dayBadge) {
      const dayName = gameState.weekdayName === 'Mercoldì' ? 'Mercoldì' : gameState.weekdayName.slice(0, 3);
      const sleepy = gameState.isSleepyTime?.();
      const isMercoldi = gameState.isMercoldi?.();
      const leaveTxt = gameState.leaveType
        ? gameState.leaveType === 'scooter_crash'
          ? ` · 🚑 ${gameState.leaveDaysLeft}g`
          : gameState.leaveType === 'injury'
            ? ` · 🩹 ${gameState.leaveDaysLeft}g`
            : ` · 🤒 ${gameState.leaveDaysLeft}g`
        : '';
      const mercTxt = isMercoldi ? ' · 🎺 1.25x' : '';
      if (this._elements.clockTime) {
        this._elements.clockTime.textContent = sleepy
          ? `😴 ${gameState.clockText} · SONNO!`
          : `⏰ ${gameState.clockText}`;
      }
      if (this._elements.clockDay) {
        this._elements.clockDay.textContent = `G${gameState.dayNumber} · ${dayName}${mercTxt}${leaveTxt}`;
      }
      this._elements.dayBadge.classList.toggle('sleepy', Boolean(sleepy));
      this._elements.dayBadge.classList.toggle('mercoldi', Boolean(isMercoldi && !sleepy));
    }

    if (this._elements.discordHint) {
      const rumor = gameState.getActiveDiscordRumor?.();
      const showRumor = Boolean(rumor) && gameState.mode === GameMode.PLAYING;
      this._elements.discordHint.classList.toggle('hidden', !showRumor);
      if (showRumor) {
        this._elements.discordHint.textContent = `💬 Discord (${rumor.label}): ${rumor.text}`;
      }
    }

    if (this._elements.phoneDot) {
      const hasNotice = !gameState.todayFlags?.scratchedToday || (gameState.getTotalBillsDue?.() || 0) > 0;
      this._elements.phoneDot.classList.toggle('hidden', !hasNotice);
    }

    if (this._elements.quickSleepBtn) {
      const showSleep =
        gameState.mode === GameMode.PLAYING &&
        (gameState.isSleepyTime?.() || gameState.areAllMealsResolved());
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
    }

    if (this._elements.juveBanner) {
      const liveJuve = Boolean(gameState.isJuventusMatchActive?.()) && gameState.mode === GameMode.PLAYING;
      this._elements.juveBanner.classList.toggle('hidden', !liveJuve);
      if (liveJuve && this._elements.juveBannerText && gameState.juveMatch) {
        this._elements.juveBannerText.textContent = `JUVENTUS vs ${gameState.juveMatch.opponent.toUpperCase()}`;
      }
    }
  }

  setMode(mode) {
    const isPlaying = mode === GameMode.PLAYING;
    const showMenuOverlay = mode === GameMode.MENU || mode === GameMode.PAUSED;

    this._elements.overlay.classList.toggle('hidden', !showMenuOverlay);
    this._elements.crosshair.classList.toggle('hidden', !isPlaying);
    this._elements.pauseBtn.classList.toggle('hidden', !(isPlaying && this.isTouchDevice));
    this._elements.phoneBtn.classList.toggle('hidden', !isPlaying);

    if (this._elements.quickSleepBtn) {
      const showSleep =
        isPlaying &&
        (this._lastGameState?.isSleepyTime?.() || this._lastGameState?.areAllMealsResolved());
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
    }

    if (this._elements.juveBanner) {
      const liveJuve = isPlaying && Boolean(this._lastGameState?.isJuventusMatchActive?.());
      this._elements.juveBanner.classList.toggle('hidden', !liveJuve);
    }

    if (this._elements.discordHint) {
      const rumor = this._lastGameState?.getActiveDiscordRumor?.();
      this._elements.discordHint.classList.toggle('hidden', !(isPlaying && Boolean(rumor)));
    }

    if (!isPlaying) {
      this.setPrompt('');
      this.setGtaWaypoint(false);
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
    this._elements.phoneBtn?.removeEventListener('click', this._onPhoneClick);
    this._elements.quickSleepBtn?.removeEventListener('click', this._onQuickSleepClick);
    this._elements.overlayAuthBtn?.removeEventListener('click', this._onCloudClick);
    this._elements.juveBanner?.removeEventListener('click', this._onJuveBannerClick);
    this.container.innerHTML = '';
    this._elements = {};
  }
}

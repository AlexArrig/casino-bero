import { empireArcText } from '../game/EmpireCatalog.js';
import { GameMode } from '../game/GameState.js';
import { MEAL_SLOTS } from '../game/data/menuCatalog.js';
import { version as APP_VERSION } from '../../package.json'; // v5.91.0: non tira dentro tutto il Changelog
import { EMOTE_LIST } from '../game/AvatarCatalog.js';
import { hasUnseenVersion } from './ChangelogSeen.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { INPS_DIRECTOR } from '../game/CapoCatalog.js';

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
    this._radarEnabled = true;
    this._mobileCompactHud = true;
    this._mobileOpenDrawer = null; // null | 'todo' | 'quest' | 'discord'
    this._mobileTodoMeta = { count: 0, urgent: false, claimable: false };
    this._mobileQuestMeta = { label: '', ready: false };
    this._radarCtx = null;
    this._pulseTimeout = null;
    this._chipsHold = null;
    this._elements = {};
    this._lastGameState = null;
    this._achQueue = [];
    this._achShowing = 0;
  }

  init(gameState) {
    this._lastGameState = gameState;

    const controlsMarkup = this.isTouchDevice
      ? `
          <div class="control-item"><strong>Joystick SX</strong>Esplora Camera, Cucina & Garage</div>
          <div class="control-item"><strong>Trascina DX</strong>Guardati intorno</div>
          <div class="control-item"><strong>📱 Telefono</strong>Menù, Negozio, Bollette, Luoghi, Opzioni</div>
          <div class="control-item"><strong>Pausa (⏸)</strong>Menu e pausa</div>
        `
      : `
          <div class="control-item"><strong>WASD / Frecce</strong>Esplora Camera, Cucina & Garage</div>
          <div class="control-item"><strong>Mouse</strong>Guardati intorno</div>
          <div class="control-item"><strong>E / Click</strong>PC, Letto, Tavoli, Garage, Slot</div>
          <div class="control-item"><strong>Tab o P / M / B</strong>Telefono · Menù · Negozio</div>
        `;

    this.container.innerHTML = `
      <div class="hud-topbar">
        <div class="hud-left-stack">
          <div class="chips-card">
            <div class="chips-icon">€</div>
            <div>
              <div class="chips-label" data-ref="bonusLabel">Saldo Berò</div>
              <div class="chips-value" data-ref="chips">${formatNum(gameState.money)} €</div>
            </div>
          </div>
          <div class="clock-card" data-ref="dayBadge">
            <div class="clock-time" data-ref="clockTime">⏰ ${gameState.clockText}</div>
            <div class="clock-day" data-ref="clockDay">G${gameState.dayNumber} · ${gameState.weekdayName}</div>
          </div>
          <div class="mobile-hud-pills hidden" data-ref="mobilePills"></div>
          <div class="discord-hud-pill hidden" data-ref="discordHint"></div>
          <div class="todo-hud-panel hidden" data-ref="todoPanel"></div>
        </div>

        <div class="hud-right">
          <div class="hud-right-row">
            <div class="hud-pill online-badge hidden" data-ref="onlineBadge">🟢 1 online</div>
            <button type="button" class="hud-quick-btn emote hidden" data-ref="emoteToggleBtn" aria-label="Emote 3D">
              <span class="hud-btn-ic">😄</span><span class="hud-btn-label">Emote</span>
            </button>
            <button type="button" class="hud-quick-btn chat hidden" data-ref="chatToggleBtn" aria-label="Chat della stanza">
              <span class="hud-btn-ic">💬</span><span class="hud-btn-label">Chat</span>
            </button>
            <div class="hud-pill fps-badge hidden" data-ref="fps">60 FPS</div>
            <button type="button" class="hud-quick-btn sleep hidden" data-ref="quickSleepBtn" aria-label="Vai a dormire">
              <span class="hud-btn-ic">🌙</span><span class="hud-btn-label">Dormi</span>
            </button>
            <button type="button" class="hud-quick-btn phone hidden" data-ref="phoneBtn" aria-label="Smartphone del Berò">
              <span class="hud-btn-ic">📱</span><span class="hud-btn-label">Telefono</span>
              <span class="phone-dot hidden" data-ref="phoneDot"></span>
            </button>
            <button type="button" class="hud-icon-btn rotate-btn hidden" data-ref="rotateBtn" aria-label="Cambia orientamento Verticale / Orizzontale" title="Passa tra Verticale e Orizzontale (Full Screen)">🔄</button>
            <button type="button" class="hud-icon-btn fs-btn hidden" data-ref="fullscreenBtn" aria-label="Schermo intero" title="Schermo intero">⛶</button>
            <button type="button" class="hud-icon-btn hidden" data-ref="pauseBtn" aria-label="Pausa">⏸</button>
          </div>
          <div class="emote-bar hidden" data-ref="emoteBar">
            ${EMOTE_LIST.map(
              (em) =>
                `<button type="button" class="emote-btn ${em.calendar ? 'hidden' : ''}" data-emote="${em.id}" ${em.calendar ? 'data-cal-emote="1"' : ''} title="${em.name} (Tasto ${em.key})"><span>${em.icon}</span><small>${em.name}</small></button>`
            ).join('')}
          </div>
          <div class="hud-pill desktop-hint" data-ref="controlsHint">WASD Muovi · Spazio Salta · E Interagisci · 1-5 Emote · Invio Chat · Tab/P Telefono · Esc Pausa</div>
          <div class="gta-radar-wrap hidden" data-ref="radarWrap">
            <canvas width="128" height="128" class="gta-radar-canvas" data-ref="radarCanvas"></canvas>
            <div class="gta-radar-n">N</div>
          </div>
          <div class="stamina-wrap hidden" data-ref="staminaWrap">
            <span>⚡</span>
            <div class="stamina-track"><div class="stamina-fill" data-ref="staminaFill"></div></div>
          </div>
          <button type="button" class="quest-hud-panel hidden" data-ref="questPanel" aria-label="Quest Log Prossimo Capitolo"></button>
        </div>
      </div>

      <div class="inps-banner hidden" data-ref="inpsBanner">
        <span data-ref="inpsText">🚨 VISITA FISCALE INPS! CORRI A LETTO IN CAMERA!</span> (<span data-ref="inpsTimer">13s</span>)
      </div>
      <div class="inps-banner inspector-banner hidden" data-ref="inspectorBanner">
        🕵️ L’ISPETTORE DEL CONSIGLIO! CORRI ALLA SCRIVANIA DELL’ALIBI NELLA SALA DEL TRONO! (<span data-ref="inspectorTimer">14s</span>)
      </div>
      <div class="inps-banner dad-banner hidden" data-ref="dadBanner">
        👨 ARRIVA IL BABBO! "Berò, vai a lavorare?!" CORRI A LETTO A FAR FINTA DI DORMIRE! (<span data-ref="dadTimer">12s</span>)
      </div>
      <div class="inps-banner juve-banner hidden" data-ref="juveBanner">
        ⚫⚪ LIVE: <span data-ref="juveBannerText">JUVENTUS</span> — 📺 SEGUI IL WAYPOINT ALLA TV IN CAMERA!
      </div>
      <button type="button" class="pointer-lock-hint hidden" data-ref="pointerLockHint">
        🖱️ Clicca sullo schermo per riagganciare il mouse
      </button>
      <div class="gta-waypoint hidden" data-ref="gtaWaypoint">
        <span class="gta-compass"><svg class="gta-arrow" data-ref="gtaArrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 20 L12 15.5 L4 20 Z" fill="currentColor" stroke="rgba(0,0,0,0.55)" stroke-width="1.2" stroke-linejoin="round"/></svg></span>
        <span class="gta-label" data-ref="gtaDist">🛏️ LETTO · 10m</span>
      </div>
      <div class="toast-container" data-ref="toasts"></div>
      <div class="steam-ach-stack" data-ref="steamAchStack"></div>
      <div class="crosshair hidden" data-ref="crosshair"></div>
      <div class="interact-prompt hidden" data-ref="prompt"></div>

      <div class="overlay-backdrop" data-ref="overlay">
        <div class="overlay-card">
          <div class="overlay-badge">v${APP_VERSION} · Giorno ${gameState.dayNumber} · Il Sogno di Vita del Berò</div>
          <h1 class="overlay-title" data-ref="overlayTitle">CASINÒ BERÒ</h1>
          <p class="overlay-subtitle" data-ref="overlaySubtitle">
            Vivi il sogno di vita del <strong>Berò</strong>: svegliati nella tua camera da gaming a 3 schermi, gestisci la giornata tra serra e <strong>Mossa del Giaguaro</strong>, scommetti sui piatti della <strong>Friggitora</strong> e conquista console e Jeep Avenger!
          </p>
          <div class="controls-grid">${controlsMarkup}</div>
          <div class="overlay-actions">
            <button type="button" class="btn-primary" data-ref="playBtn">Vivi la Giornata del Berò</button>
            <div class="overlay-display-row">
              <button type="button" class="btn-secondary" data-ref="overlayFsBtn">⛶ Schermo Intero</button>
              ${this.isTouchDevice ? '<button type="button" class="btn-secondary" data-ref="overlayRotateBtn">🔄 Orizzontale</button>' : ''}
            </div>
            <button type="button" class="btn-secondary" data-ref="overlayAuthBtn">☁️ Accedi / Salva nel Cloud</button>
            <button type="button" class="btn-secondary version-btn" data-ref="overlayChangelogBtn">
              📜 Novità & Changelog · v${APP_VERSION}${hasUnseenVersion() ? ' ✨' : ''}
            </button>
          </div>
        </div>
      </div>
    `;

    const refs = this.container.querySelectorAll('[data-ref]');
    for (const el of refs) {
      this._elements[el.dataset.ref] = el;
    }
    if (this._elements.radarCanvas) {
      this._radarCtx = this._elements.radarCanvas.getContext('2d');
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

    this._onFullscreenClick = (event) => {
      event.stopPropagation();
      this.callbacks.onToggleFullscreen?.();
    };
    this._elements.fullscreenBtn?.addEventListener('click', this._onFullscreenClick);
    this._elements.overlayFsBtn?.addEventListener('click', this._onFullscreenClick);

    this._onRotateClick = (event) => {
      event.stopPropagation();
      this.callbacks.onToggleOrientation?.();
    };
    this._elements.rotateBtn?.addEventListener('click', this._onRotateClick);
    this._elements.overlayRotateBtn?.addEventListener('click', this._onRotateClick);

    this._emoteBarOpen = false;
    this._onEmoteToggleClick = (event) => {
      event.stopPropagation();
      this._emoteBarOpen = !this._emoteBarOpen;
      this._elements.emoteBar?.classList.toggle('hidden', !this._emoteBarOpen);
    };
    this._elements.emoteToggleBtn?.addEventListener('click', this._onEmoteToggleClick);
    this._onChatToggleClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenChat?.();
    };
    this._elements.chatToggleBtn?.addEventListener('click', this._onChatToggleClick);

    this._onEmoteBarClick = (event) => {
      const btn = event.target.closest('[data-emote]');
      if (!btn) return;
      event.stopPropagation();
      this._emoteBarOpen = false;
      this._elements.emoteBar?.classList.add('hidden');
      this.callbacks.onTriggerEmote?.(btn.dataset.emote);
    };
    this._elements.emoteBar?.addEventListener('click', this._onEmoteBarClick);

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

    this._onChangelogClick = (event) => {
      event.stopPropagation();
      this.callbacks.onOpenChangelog?.();
    };
    this._elements.overlayChangelogBtn.addEventListener('click', this._onChangelogClick);

    this._onPointerLockHintClick = (event) => {
      event.stopPropagation();
      this.callbacks.onRequestPointerLock?.();
    };
    this._elements.pointerLockHint?.addEventListener('click', this._onPointerLockHintClick);

    this._onTodoClick = (event) => {
      const btn = event.target.closest('[data-todo-action]');
      if (!btn) return;
      event.stopPropagation();
      this._mobileOpenDrawer = null;
      this.callbacks.onTodoAction?.(btn.dataset.todoAction, btn.dataset.mealId || null);
    };
    this._elements.todoPanel?.addEventListener('click', this._onTodoClick);

    this._onMobilePillClick = (event) => {
      const btn = event.target.closest('[data-mobile-drawer]');
      if (!btn) return;
      event.stopPropagation();
      const target = btn.dataset.mobileDrawer;
      this._mobileOpenDrawer = this._mobileOpenDrawer === target ? null : target;
      if (this._lastGameState) {
        this.syncState(this._lastGameState);
      }
    };
    this._elements.mobilePills?.addEventListener('click', this._onMobilePillClick);

    this._onQuestClick = (event) => {
      event.stopPropagation();
      if (this._guideShown) {
        this.callbacks.onGuideClick?.();
        return;
      }
      this.callbacks.onTodoAction?.('progression', null);
    };
    this._elements.questPanel?.addEventListener('click', this._onQuestClick);

    this.syncState(gameState);
  }

  setPointerLockHint(visible) {
    if (!this._elements.pointerLockHint) return;
    this._elements.pointerLockHint.classList.toggle('hidden', !visible);
  }

  setGamepadConnected(connected) {
    const el = this._elements.controlsHint;
    if (!el) return;
    el.classList.toggle('gamepad-connected', Boolean(connected));
    el.textContent = connected
      ? '🎮 Pad: Stick Muovi/Guarda · A/✕ Salta · X/▢ Interagisci · Y/△ Telefono · B/○ Indietro · Start Pausa'
      : 'WASD Muovi · Spazio Salta · Shift Corri · E Interagisci · Tab/P Telefono · Esc Pausa';
  }

  setInpsAlert(active, timeLeft = 0, director = false) {
    if (!this._elements.inpsBanner) return;
    this._elements.inpsBanner.classList.toggle('hidden', !active);
    if (active && this._elements.inpsText) {
      this._elements.inpsText.textContent = director ? INPS_DIRECTOR.banner : '🚨 VISITA FISCALE INPS! CORRI A LETTO IN CAMERA!';
    }
    if (active && this._elements.inpsTimer) {
      this._elements.inpsTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    }
  }

  setCapoInspectorAlert(active, timeLeft = 0) {
    if (!this._elements.inspectorBanner) return;
    this._elements.inspectorBanner.classList.toggle('hidden', !active);
    if (active && this._elements.inspectorTimer) this._elements.inspectorTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
  }

  setDadAlert(active, timeLeft = 0) {
    if (!this._elements.dadBanner) return;
    this._elements.dadBanner.classList.toggle('hidden', !active);
    if (active && this._elements.dadTimer) {
      this._elements.dadTimer.textContent = `${Math.max(0, Math.ceil(timeLeft))}s`;
    }
  }

  setGtaWaypoint(visible, angleDeg = 0, distanceMeters = 0, mode = 'bed', label = '') {
    if (!this._elements.gtaWaypoint) return;
    // v5.93.0: chiamata a ogni fotogramma: si tocca la pagina solo se qualcosa cambia davvero
    const deg = Math.round(angleDeg);
    const key = visible ? `${mode}|${label}|${deg}|${Math.max(1, Math.round(distanceMeters))}` : 'off';
    if (key === this._gtaKey) return;
    this._gtaKey = key;
    this._elements.gtaWaypoint.classList.toggle('hidden', !visible);
    this._elements.gtaWaypoint.classList.toggle('juve-waypoint', mode === 'tv');
    this._elements.gtaWaypoint.classList.toggle('guide-waypoint', mode === 'guide');
    if (visible) {
      if (this._elements.gtaArrow) {
        this._elements.gtaArrow.style.transform = `rotate(${deg}deg)`;
      }
      // v5.87.0: se il punto è alle spalle lo diciamo chiaro
      this._elements.gtaWaypoint.classList.toggle('behind', Math.abs(angleDeg) > 120);
      this._elements.gtaWaypoint.classList.toggle('ahead', Math.abs(angleDeg) < 20);
      if (this._elements.gtaDist) {
        const d = Math.max(1, Math.round(distanceMeters));
        this._elements.gtaDist.textContent =
          (Math.abs(angleDeg) > 120 && d > 2 ? '↩️ GIRATI · ' : '') + (mode === 'guide' ? `${label} · ${d}m` : mode === 'tv' ? `📺 TV · JUVENTUS · ${d}m` : mode === 'desk' ? `📊 SCRIVANIA DELL’ALIBI · ${d}m` : `🔴 LETTO · ${d}m`);
      }
    }
  }

  _isMobileCompact() {
    return Boolean(this.isTouchDevice && this._mobileCompactHud);
  }

  setMobileCompactHud(enabled) {
    this._mobileCompactHud = Boolean(enabled);
    if (!this._mobileCompactHud) {
      this._mobileOpenDrawer = null;
    }
    if (this._lastGameState) {
      this.syncState(this._lastGameState);
    }
  }

  setRadarEnabled(enabled) {
    this._radarEnabled = Boolean(enabled);
    if (this._elements.radarWrap) {
      const show = this._radarEnabled && this._lastGameState?.mode === GameMode.PLAYING;
      this._elements.radarWrap.classList.toggle('hidden', !show);
    }
  }

  setStamina(stamina, exhausted = false) {
    if (!this._elements.staminaWrap || !this._elements.staminaFill) return;
    const show = stamina < 99 && this._lastGameState?.mode === GameMode.PLAYING;
    this._elements.staminaWrap.classList.toggle('hidden', !show);
    this._elements.staminaFill.style.width = `${Math.max(0, Math.min(100, stamina)).toFixed(0)}%`;
    this._elements.staminaFill.classList.toggle('exhausted', Boolean(exhausted));
  }

  _formatOnlineLabel(count) {
    return count === 1 ? '🟢 Online (1)' : `👥 ${count} in Casa`;
  }

  setOnlineCount(count, enabled = true) {
    const el = this._elements.onlineBadge;
    if (!el) return;
    this._onlineCount = count;
    this._onlineEnabled = Boolean(enabled);
    if (count > 0) {
      el.textContent = this._formatOnlineLabel(count);
    }
    const show =
      this._onlineEnabled &&
      count > 0 &&
      this._lastGameState?.mode === GameMode.PLAYING;
    el.classList.toggle('hidden', !show);
    if (this._elements.emoteToggleBtn) {
      const showEmote = this._onlineEnabled && this._lastGameState?.mode === GameMode.PLAYING;
      this._elements.emoteToggleBtn.classList.toggle('hidden', !showEmote);
      this._elements.chatToggleBtn?.classList.toggle('hidden', !showEmote);
    }
  }

  updateRadar(playerPos, camForward, gameState, dadPos = null, remotePlayers = [], guideTarget = null, npcs = []) {
    if (!this._radarEnabled || !this._radarCtx || gameState.mode !== GameMode.PLAYING) return;
    const ctx = this._radarCtx;
    const size = 128;
    const cx = size / 2;
    const cy = size / 2;
    const scale = 3.6; // pixel per metro

    const fLen = Math.hypot(camForward.x, camForward.z) || 1;
    const fx = camForward.x / fLen;
    const fz = camForward.z / fLen;
    const rx = -fz;
    const rz = fx;

    const toRadar = (wx, wz) => {
      const dx = wx - playerPos.x;
      const dz = wz - playerPos.z;
      return [cx + (dx * rx + dz * rz) * scale, cy - (dx * fx + dz * fz) * scale];
    };

    const drawRoomRect = (minX, maxX, minZ, maxZ, fill, stroke) => {
      const corners = [
        toRadar(minX, minZ),
        toRadar(maxX, minZ),
        toRadar(maxX, maxZ),
        toRadar(minX, maxZ),
      ];
      ctx.beginPath();
      ctx.moveTo(corners[0][0], corners[0][1]);
      for (let i = 1; i < 4; i += 1) ctx.lineTo(corners[i][0], corners[i][1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = '#0c1816';
    ctx.fillRect(0, 0, size, size);

    // Le 4 stanze del mondo: Sala Giochi espansa (Ovest fin dietro la Camera), Cucina (Centro), Camera (Sud), Garage (Est)!
    drawRoomRect(-26.5, -8.5, -9.5, 14.5, 'rgba(42, 34, 96, 0.78)', 'rgba(56, 232, 255, 0.65)');
    drawRoomRect(-8.5, 11.5, -9.5, 6.5, 'rgba(92, 26, 48, 0.72)', 'rgba(244, 196, 78, 0.55)');
    drawRoomRect(-5.5, 5.5, 6.5, 14.5, 'rgba(30, 32, 68, 0.8)', 'rgba(56, 232, 255, 0.6)');
    drawRoomRect(11.5, 19.2, -5.8, 1.2, 'rgba(42, 46, 58, 0.8)', 'rgba(244, 196, 78, 0.5)');
    // Ala Reale (v5.46.0): solo per il Capo della Serra.
    if (gameState?.isCapoActive?.()) {
      drawRoomRect(5.5, 14.5, 6.5, 14.5, 'rgba(91, 16, 32, 0.8)', 'rgba(250, 204, 21, 0.75)');
      drawRoomRect(14.5, 22.5, 6.5, 14.5, 'rgba(20, 60, 40, 0.8)', 'rgba(250, 204, 21, 0.75)');
      drawRoomRect(11.5, 22.5, 1.2, 6.5, 'rgba(22, 78, 50, 0.75)', 'rgba(134, 239, 172, 0.7)');
    }

    // Puntini POI
    const drawDot = (wx, wz, color, r = 3.2) => {
      const [x, y] = toRadar(wx, wz);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    drawDot(-9.0, 4.4, '#fde047', 3.4); // Tabellone Classifica Live (Entrata Sala Giochi)
    drawDot(-17.8, -7.2, '#c084fc', 3.2); // Poker / Casinò (Parete Nord Sala Giochi)
    drawDot(-24.8, 4.0, '#38e8ff', 3.4); // Slot & Arcade (Parete Ovest Sala Giochi)
    drawDot(-16.0, 12.8, '#22c55e', 3.2); // Giochi Bar (Parete Sud Sala Giochi)
    drawDot(-4.0, -2.6, '#f4c44e', 3); // Pranzo
    drawDot(0, -3.2, '#f4a236', 3); // Merenda
    drawDot(4.0, -2.6, '#2ed573', 3); // Cena
    drawDot(10.65, 3.0, '#a855f7', 3.0); // Negozio
    drawDot(4.5, 10.6, '#38e8ff', 3.4); // PC
    drawDot(16.0, -2.3, '#ffd43b', 3.4); // Garage

    // Letto (lampeggiante rosso gigante durante fuga dal Babbo o INPS!)
    const escapeActive = Boolean(gameState.dadAlert?.active || gameState.inpsAlert?.active);
    if (escapeActive) {
      const pulse = 5 + Math.sin(performance.now() * 0.014) * 2.2;
      drawDot(-1.95, 10.6, '#ff2a3c', pulse);
    } else {
      drawDot(-3.8, 11.4, '#93c5fd', 3.2);
    }

    // TV in Camera (lampeggiante bianconero durante la partita della Juventus!)
    const juveLive = Boolean(gameState.isJuventusMatchActive?.());
    if (juveLive) {
      const pulse = 5.2 + Math.sin(performance.now() * 0.013) * 2.0;
      drawDot(-3.55, 7.8, '#ffffff', pulse);
      drawDot(-3.55, 7.8, '#111116', Math.max(2.2, pulse * 0.48));
    } else {
      drawDot(-3.55, 7.3, '#cbd5e1', 2.6);
    }

    // Babbo 3D in inseguimento!
    if (dadPos) {
      drawDot(dadPos.x, dadPos.z, '#ff8c24', 4.4);
    }

    // Amici online nella Stanza Condivisa!
    if (Array.isArray(remotePlayers) && remotePlayers.length > 0) {
      for (const rp of remotePlayers) {
        drawDot(rp.x, rp.z, rp.ascension > 0 ? '#38e8ff' : '#2ed573', 4.0);
      }
    }

    // v5.116.0: NPC in casa (amici in visita, Sandro, Marika): pallino rosa che pulsa
    if (Array.isArray(npcs) && npcs.length > 0) {
      const pulse = 4.4 + Math.sin(performance.now() * 0.01) * 1.4;
      for (const n of npcs) {
        drawDot(n.x, n.z, '#ffffff', pulse + 1.4);
        drawDot(n.x, n.z, '#ff4fa3', pulse);
      }
    }

    // Waypoint del tutorial (pallino pulsante oro/ciano come quello del Babbo/Juve!)
    if (guideTarget && Number.isFinite(guideTarget.x) && Number.isFinite(guideTarget.z)) {
      const pulse = 5.0 + Math.sin(performance.now() * 0.014) * 2.0;
      drawDot(guideTarget.x, guideTarget.z, '#38e8ff', pulse);
      drawDot(guideTarget.x, guideTarget.z, '#fde047', Math.max(2.2, pulse * 0.5));
    }

    // Freccia centrale del giocatore (punta sempre verso l'alto)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 4.5, cy + 5);
    ctx.lineTo(cx, cy + 2.5);
    ctx.lineTo(cx - 4.5, cy + 5);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  refreshVersionBadge() {
    if (this._elements.overlayChangelogBtn) {
      this._elements.overlayChangelogBtn.textContent = `📜 Novità & Changelog · v${APP_VERSION}${hasUnseenVersion() ? ' ✨' : ''}`;
    }
  }

  setCloudStatus({ session }) {
    if (this._elements.overlayAuthBtn) {
      this._elements.overlayAuthBtn.textContent = session?.username
        ? `☁️ Account: ${session.username} (Cloud Attivo)`
        : '☁️ Accedi / Salva Progressi nel Cloud';
    }
  }

  syncState(gameState) {
    // Emote del 📅 Calendario: compaiono nella barra quando sono sbloccate (v5.64.0).
    this._elements.emoteBar?.querySelectorAll('[data-cal-emote]').forEach((b) => {
      b.classList.toggle('hidden', !gameState.isEmoteUnlocked?.(b.dataset.emote));
    });
    if (!gameState) return;
    this._lastGameState = gameState;

    const bonusPct = gameState.getPassiveBonusPct();
    if (this._elements.bonusLabel) {
      const lazyTag = gameState.lazyPenaltyActive ? ' · 😴 -25%' : '';
      const montyTag = gameState.todayFlags?.montyTriggeredToday ? ' · 😤 Monty -20%' : '';
      const bonusStr = bonusPct > 0 ? ` (+${bonusPct}%)` : bonusPct < 0 ? ` (${bonusPct}%)` : '';
      this._elements.bonusLabel.textContent = `Saldo${bonusStr || ' Berò'}${lazyTag}${montyTag}`;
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
        const calTxt = gameState.calendarEvent ? ` · ${gameState.calendarEvent.shortLabel}` : '';
        const flowTxt = gameState.isFlowActive?.() ? ' · 🔥FLOW' : '';
        const acTxt = gameState.isAcHeaterActive?.() ? ' · 🌡️32°C' : '';
        const dreamMuts = gameState.dream?.mutators?.length || 0;
        const dreamTxt = dreamMuts ? ` · 🌀${dreamMuts}` : ''; // Sogni strani (v6.11.0)
        this._elements.clockDay.textContent = `G${gameState.dayNumber} · ${dayName}${mercTxt}${calTxt}${flowTxt}${acTxt}${dreamTxt}${leaveTxt}`;
      }
      this._elements.dayBadge.classList.toggle('sleepy', Boolean(sleepy));
      this._elements.dayBadge.classList.toggle('mercoldi', Boolean(isMercoldi && !sleepy));
    }

    if (this._elements.discordHint) {
      const rumor = gameState.getActiveDiscordRumor?.();
      const compact = this._isMobileCompact();
      const showRumor =
        Boolean(rumor) &&
        gameState.mode === GameMode.PLAYING &&
        (!compact || this._mobileOpenDrawer === 'discord');
      this._elements.discordHint.classList.toggle('hidden', !showRumor);
      if (rumor) {
        this._elements.discordHint.textContent = `💬 Discord (${rumor.label}): ${rumor.text}`;
      }
    }

    if (this._elements.phoneDot) {
      const hasNotice =
        !gameState.todayFlags?.scratchedToday ||
        (gameState.getTotalBillsDue?.() || 0) > 0 ||
        Boolean(gameState.hasClaimableWeeklyChallenge?.()) ||
        Boolean(gameState.hasClaimableChapter?.()) ||
        Boolean(gameState.hasClaimableRecipeMilestone?.());
      this._elements.phoneDot.classList.toggle('hidden', !hasNotice);
    }

    if (this._elements.quickSleepBtn) {
      const showSleep =
        gameState.mode === GameMode.PLAYING && Boolean(gameState.isSleepyTime?.());
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
    }

    if (this._elements.juveBanner) {
      const liveJuve = Boolean(gameState.isJuventusMatchActive?.()) && gameState.mode === GameMode.PLAYING;
      this._elements.juveBanner.classList.toggle('hidden', !liveJuve);
      if (liveJuve && this._elements.juveBannerText && gameState.juveMatch) {
        this._elements.juveBannerText.textContent = `JUVENTUS vs ${gameState.juveMatch.opponent.toUpperCase()}`;
      }
    }

    this._syncTodoPanel(gameState);
    this._syncQuestPanel(gameState);
    this._syncMobilePills(gameState);
  }

  _syncMobilePills(gameState) {
    const pills = this._elements.mobilePills;
    if (!pills) return;
    if (!this._isMobileCompact() || !gameState || gameState.mode !== GameMode.PLAYING) {
      pills.classList.add('hidden');
      return;
    }

    const rumor = gameState.getActiveDiscordRumor?.();
    if (this._mobileOpenDrawer === 'discord' && !rumor) {
      this._mobileOpenDrawer = null;
    }
    if (this._mobileOpenDrawer === 'todo' && this._mobileTodoMeta.count === 0) {
      this._mobileOpenDrawer = null;
    }

    const parts = [];
    if (this._mobileTodoMeta.count > 0) {
      const toneCls = this._mobileTodoMeta.urgent
        ? 'urgent'
        : this._mobileTodoMeta.claimable
          ? 'win'
          : '';
      const openCls = this._mobileOpenDrawer === 'todo' ? 'open' : '';
      parts.push(
        `<button type="button" class="m-hud-pill ${toneCls} ${openCls}" data-mobile-drawer="todo">📋 ${this._mobileTodoMeta.count}${openCls ? ' ✕' : ''}</button>`
      );
    }
    if (this._mobileQuestMeta.label) {
      const readyCls = this._mobileQuestMeta.ready ? 'win' : '';
      const openCls = this._mobileOpenDrawer === 'quest' ? 'open' : '';
      parts.push(
        `<button type="button" class="m-hud-pill ${readyCls} ${openCls}" data-mobile-drawer="quest">${this._mobileQuestMeta.label}${openCls ? ' ✕' : ''}</button>`
      );
    }
    if (rumor) {
      const openCls = this._mobileOpenDrawer === 'discord' ? 'open' : '';
      parts.push(
        `<button type="button" class="m-hud-pill discord ${openCls}" data-mobile-drawer="discord">💬 Indizio${openCls ? ' ✕' : ''}</button>`
      );
    }

    if (parts.length === 0) {
      pills.classList.add('hidden');
      return;
    }
    pills.innerHTML = parts.join('');
    pills.classList.remove('hidden');
  }

  /** v5.67.0: requisiti da fare in cima, quelli fatti sotto in piccolo (solo per ricordarli). */
  _questReqsHtml(reqs) {
    const todo = reqs.filter((r) => !r.done);
    const done = reqs.filter((r) => r.done);
    const todoHtml = todo
      .map(
        (r) => `
          <div class="quest-hud-req">
            <span class="quest-hud-icon">⬜</span>
            <span class="quest-hud-text">${r.label}${r.progress ? ` <strong>(${r.progress})</strong>` : ''}${r.hint ? `<small class="quest-hud-hint">👉 ${r.hint}</small>` : ''}</span>
          </div>`
      )
      .join('');
    const doneHtml = done.length
      ? `<div class="quest-hud-done-list">${done.map((r) => `<div class="quest-hud-req done mini"><span class="quest-hud-icon">✅</span><span class="quest-hud-text">${r.label}</span></div>`).join('')}</div>`
      : '';
    return todoHtml + doneHtml;
  }

  /** v5.67.0: le Prove del Patron ancora aperte (da Ascensione I), sotto il capitolo. */
  _patronTrialsHtml(gameState) {
    if ((gameState.ascensionLevel || 0) < 1 || !gameState.getPatronTrialStatuses) return '';
    const serra = gameState.getSerraTrialStatus?.();
    const open = [...gameState.getPatronTrialStatuses(), ...(serra ? [serra] : [])].filter((t) => !t.done);
    if (!open.length) return '';
    // Solo la Prova che stai affrontando: pronta, oppure quella con più requisiti fatti.
    const score = (t) => (t.allMet ? 2 : 0) + t.reqs.filter((r) => r.done).length / Math.max(1, t.reqs.length);
    const current = [...open].sort((a, b) => score(b) - score(a))[0];
    const others = open.length - 1;
    return [current]
      .map(
        (t) => `
          <div class="quest-hud-trial">
            <div class="quest-hud-trial-head">${t.icon} ${t.name}${t.allMet ? ' · <b>pronta!</b>' : ` · ${t.reqs.filter((r) => r.done).length}/${t.reqs.length}`}</div>
            ${t.allMet ? `<div class="quest-hud-req"><span class="quest-hud-icon">🏆</span><span class="quest-hud-text">Compra il Mega-Acquisto in 📱 Capitoli › Ascensione</span></div>` : this._questReqsHtml(t.reqs)}
            ${others > 0 ? `<div class="quest-hud-trial-more">🔱 Altre ${others} ${others === 1 ? 'Prova' : 'Prove'} in 📱 Capitoli › Ascensione</div>` : ''}
          </div>`
      )
      .join('');
  }

  _syncQuestPanel(gameState) {
    const panel = this._elements.questPanel;
    if (!panel || !gameState) return;
    if (gameState.mode !== GameMode.PLAYING || !gameState.getNextChapterQuest) {
      panel.classList.add('hidden');
      return;
    }

    const showKey = !this.isTouchDevice;
    const hideByCompact = this._isMobileCompact() && this._mobileOpenDrawer !== 'quest';

    // 🧭 Primo giorno guidato (v5.65.0): al posto della missione c'è il passo della guida.
    const guideStep = gameState.getGuideStep?.();
    this._guideShown = Boolean(guideStep);
    if (guideStep) {
      this._elements.phoneBtn?.classList.toggle('quest-hint', guideStep.id === 'phone' || guideStep.id === 'shop');
      this._mobileQuestMeta = { label: `🧭 ${guideStep.index + 1}/${guideStep.total}`, ready: true };
      panel.className = 'quest-hud-panel quest-guide';
      const dots = Array.from({ length: guideStep.total }, (_, i) => `<span class="${i < guideStep.index ? 'done' : i === guideStep.index ? 'now' : ''}"></span>`).join('');
      const extra = guideStep.id === 'slot' && guideStep.freeSpins > 0 ? ` · 🎁 ${guideStep.freeSpins} giri gratis` : '';
      panel.innerHTML = `
        <div class="quest-hud-head">
          <span>🧭 PRIMO GIORNO · PASSO ${guideStep.index + 1} DI ${guideStep.total}</span>
        </div>
        <div class="guide-hud-dots">${dots}</div>
        <div class="quest-hud-sub">${guideStep.icon} ${guideStep.title}${extra}</div>
        <div class="quest-hud-hint">${guideStep.text}</div>
        <div class="guide-hud-more">Tocca per i dettagli o per saltare la guida</div>
      `;
      panel.classList.toggle('hidden', hideByCompact);
      return;
    }

    const quest = gameState.getNextChapterQuest();

    // ⭐ sul telefono se una missione si fa da un'app
    const phoneHint = [...(gameState.getQuestTargets?.() || [])].some((t) => t.startsWith('app:'));
    this._elements.phoneBtn?.classList.toggle('quest-hint', phoneHint);
    if (quest.type === 'prestige') {
      const nt = quest.nextTier;
      this._mobileQuestMeta = { label: `⭐ P${quest.nextPrestige}!`, ready: true };
      panel.className = 'quest-hud-panel quest-prestige';
      panel.innerHTML = `
        <div class="quest-hud-head">
          <span>⭐ PRESTIGIO ${quest.nextPrestige} PRONTO!</span>
          ${showKey ? '<kbd class="todo-hud-key">C</kbd>' : ''}
        </div>
        <div class="quest-hud-sub">${nt ? `${nt.icon} ${nt.title}` : 'Hai completato l’Atto!'}</div>
        <div class="quest-hud-list">
          <div class="quest-hud-req done">🌟 +${quest.nextPrestige * 20}% permanente su tutto</div>
          ${
            nt
              ? `<div class="quest-hud-req highlight">${nt.icon} ${nt.shortUnlock}</div>`
              : '<div class="quest-hud-req done">👑 Continua a scalare le Stelle!</div>'
          }
        </div>
        <div class="quest-hud-cta">Clicca per attivare Prestigio ⭐</div>
        ${this._patronTrialsHtml(gameState)}
      `;
      panel.classList.toggle('hidden', hideByCompact);
      return;
    }

    const ch = quest.chapter;
    const isReady = Boolean(ch.claimable);
    const doneReqs = quest.reqs.filter((r) => r.done).length;
    this._mobileQuestMeta = {
      label: isReady ? `🏆 Cap.${ch.num}!` : `📜 Cap.${ch.num} (${doneReqs}/${quest.reqs.length})`,
      ready: isReady,
    };
    panel.className = `quest-hud-panel${isReady ? ' quest-ready' : ''}`;
    const reqsHtml = this._questReqsHtml(quest.reqs);

    panel.innerHTML = `
      <div class="quest-hud-head">
        <span>📜 Atto ${['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][(gameState.getStoryInfo?.().act.act || 1) - 1]} · Cap.${ch.num} · ${ch.icon} ${ch.name}</span>
        ${showKey ? '<kbd class="todo-hud-key">C</kbd>' : ''}
      </div>
      <div class="quest-hud-list">${reqsHtml}</div>
      ${
        isReady
          ? `<div class="quest-hud-cta">🏆 Clicca per riscattare (+${formatNum(ch.rewardEuro)} €)!</div>`
          : ''
      }
      ${this._patronTrialsHtml(gameState)}
    `;
    panel.classList.toggle('hidden', hideByCompact);
  }

  _syncTodoPanel(gameState) {
    const panel = this._elements.todoPanel;
    if (!panel || !gameState) return;
    if (gameState.mode !== GameMode.PLAYING) {
      panel.classList.add('hidden');
      return;
    }

    const sleepy = Boolean(gameState.isSleepyTime?.());
    const items = [];

    if (gameState.isJuventusMatchActive?.()) {
      items.push({
        action: 'juve',
        label: '📺 Vai alla TV in Camera (Juve LIVE!)',
        tone: 'urgent',
        note: true,
      });
    } else if (gameState.isFriendBirthdayActive?.()) {
      items.push({
        action: 'birthday',
        label: `🎂 Compleanno di ${gameState.friendBirthday?.friendName || 'un amico'}!`,
        tone: 'urgent',
        key: 'X',
      });
    } else {
      // Raccogli tutto: con 2 o più premi pronti, un pulsante solo in cima.
      const claimCount = gameState.countClaimableRewards?.() || 0;
      if (claimCount >= 2) {
        items.push({ action: 'claim-all', label: `🎁 Raccogli tutto (${claimCount} premi)`, tone: 'win', key: 'Q' });
      }
      if (gameState.hasClaimableChapter?.()) {
        items.push({
          action: 'progression',
          label: '🏆 Sblocca nuovo Capitolo (+€!)',
          tone: 'win',
          key: 'C',
        });
      }
      if (gameState.hasClaimableRecipeMilestone?.()) {
        items.push({
          action: 'recipes',
          label: '📖 Premio Ricettario pronto!',
          tone: 'win',
          key: 'I',
        });
      }
      if (!gameState.todayFlags?.scratchedToday && !sleepy) {
        items.push({
          action: 'scratch',
          label: '🎟️ Gratta & Vinci gratis',
          tone: 'gold',
          key: 'G',
        });
      }
      if (!sleepy && gameState.isGameOpen?.('crazyWheel') !== false && gameState.canSpinCrazyWheel?.().ok) {
        items.push({
          action: 'crazy-wheel',
          label: '🎡 Gira Crazy Time',
          tone: 'gold',
          key: 'Y',
        });
      }
      if (!gameState.isGuideActive?.() && gameState.canClaimCalendar?.()) {
        items.push({
          action: 'daily',
          label: '📅 Ritira il premio del Calendario',
          tone: 'gold',
          key: 'O',
        });
      }
      // v5.59.0: amico in visita (promemoria 3D), scambi, Juve Club, RLCS su RL2
      const friendVisit = gameState.getFriendVisit?.();
      if (friendVisit) {
        const isNew = (gameState.getFriendLevel?.(friendVisit.friend.id) || 0) === 0;
        // v5.116.0: in cima alla lista (il Da Fare mostra poche voci), così l'amico in casa si vede sempre
        items.unshift({ action: 'friend', label: `${isNew ? '✨' : '🍻'} ${isNew ? 'Nuova conoscenza' : friendVisit.friend.name} in ${gameState._friendWhere || 'Cucina'} · 📍 radar`, tone: 'win', note: true });
      }
      // v5.88.0: quiz della sera in TV, dalle 19:00
      const tvQuiz = gameState.getTvQuizStatus?.();
      if (tvQuiz?.onAir) {
        items.unshift({ action: 'tv-quiz', label: `${tvQuiz.show.icon} In TV: ${tvQuiz.show.name} · ti porta via la sera`, tone: 'gold', key: 'T' });
      } else if (tvQuiz && !tvQuiz.played && tvQuiz.reason && !tvQuiz.late) {
        // v5.101.0: promemoria tutto il Giovedì, così il quiz non si perde
        items.unshift({ action: 'tv-quiz-soon', label: `${tvQuiz.show.icon} Stasera alle ${tvQuiz.startsAt} in TV: ${tvQuiz.show.name}${tvQuiz.waiting ? '' : ` · ${tvQuiz.reason}`}`, tone: 'gold', note: true });
      }
      // v5.103.0: Berò infortunato, Marika sulla porta della Camera con la colazione
      if (gameState.isMarikaVisitHere?.()) {
        items.unshift({ action: 'marika-visit', label: '💖 Marika è alla porta della Camera con la colazione', tone: 'gold', note: true });
      }
      // v5.85.0: cucina della Friggitora rotta
      const fault = gameState.getKitchenFaultStatus?.();
      if (fault?.broken) {
        items.push({
          action: 'kitchen-fault',
          label: fault.here
            ? `🔧 Il Sandro è in Cucina · pagalo (${formatNum(fault.price)} €)`
            : fault.arriving
              ? '🔧 Cucina rotta · il Sandro sta arrivando'
              : `🔧 Cucina rotta · chiama il Sandro (${fault.calls}/${fault.needed})`,
          tone: fault.here ? 'gold' : 'loss',
          key: 'N',
        });
      }
      const friendTrade = gameState.getFriendTrade?.();
      if (friendTrade) items.push({ action: 'friendTrade', label: `🔄 ${friendTrade.friend.name} ti propone uno scambio`, tone: 'gold', key: fault?.broken ? '' : 'N' });
      const tomSofa = gameState.getTommasoSofaStatus?.();
      if (tomSofa?.active) {
        items.push({
          action: 'tommaso-sofa',
          label: `🛋️ Tommaso sul divano (${tomSofa.daysLeft}g) · mandalo via`,
          tone: 'gold',
          key: friendTrade || fault?.broken ? '' : 'N',
        });
      }
      const juveClub = gameState.getJuveClubStatus?.();
      if (juveClub?.canSign && juveClub.signings.some((s) => !s.owned && gameState.money >= s.price)) {
        items.push({ action: 'juveClub', label: '⚫⚪ Mercato della Juve aperto · un acquisto a settimana', tone: 'gold', key: 'J' });
      }
      if (gameState.getRlcsStatus?.()?.ready) items.push({ action: 'rlcs', label: '🏆 RLCS su Rocket League 2', tone: 'gold', key: 'K' });
      const capo = gameState.getCapoStatus?.();
      if (capo?.windowNow) items.push({ action: 'capo-window', label: `👀 Il Consiglio è in serra adesso · vai al Maffucci`, tone: 'win', key: 'X' });
      if (capo?.councilPending) items.push({ action: 'capo-council', label: capo.daysLeft ? `🏛️ Il Consiglio ti aspetta · scade tra ${capo.daysLeft} ${capo.daysLeft === 1 ? 'giorno' : 'giorni'}` : '🏛️ Il Consiglio ti aspetta · scade stasera!', tone: capo.daysLeft ? 'gold' : 'win', key: 'X' });
      if (capo?.recallRisk?.last && capo.recallRisk.fixable && !capo.windowNow) items.push({ action: 'capo', label: '⚠️ Bilancio stasera: fatti vedere dal Consiglio', tone: 'win', key: 'X' });
      if (capo?.chapter) {
        const req = capo.reqs.find((r) => !r.done);
        if (req) items.push({ action: 'capo', label: `👑 Capo · ${req.label} (${req.progress})`, tone: 'gold', key: 'X' });
      }
      // ✊ Sciopero dei Dudu (v5.123.0): in cima, finché non si tratta
      const reb = gameState.getRebellionStatus?.();
      if (reb?.strike) items.unshift({ action: 'capo', label: `✊ Sciopero dei Dudu: ${gameState.atMaffucci ? `parla con ${reb.leader} al picchetto` : `vai al picchetto o chiama ${reb.leader}`}`, tone: 'win', key: 'X' });
      if (reb?.giant?.offer) items.unshift({ action: 'capo', label: `💼 Offerta di ${reb.giant.name}: rispondi ai Dudu`, tone: 'win', key: 'X' });
      if (reb?.united?.can && gameState.questNeeds?.('reb_unitedPicket')) items.push({ action: 'capo', label: `🪧 Picchetto con i Dudu davanti a Serre Globali${reb.united.remote ? ' (da casa)' : ''}`, tone: 'gold', key: 'X' });
      if (reb?.giant?.leaflet) items.push({ action: 'capo', label: '📄 Volantino di Serre Globali tra i Dudu', tone: 'gold', key: 'X' });
      if (!reb?.strike && reb?.demand) items.push({ action: 'capo', label: `📝 Richiesta dei Dudu: ${reb.demand.name}`, tone: 'gold', key: 'X' });
      if (!reb?.strike && reb && reb.morale < 30) items.push({ action: 'capo', label: `${reb.mood.icon} I Dudu: ${reb.mood.label.toLowerCase()} · alza il Morale`, tone: 'gold', key: 'X' });
      // 📊 Quota di mercato bassa contro Serre Globali (v6.1.0)
      const spaSt = gameState.getSpaStatus?.();
      if (spaSt?.takeover?.active && !spaSt.takeover.safe) items.unshift({ action: 'spa', label: `⚔️ Serre Globali scala Maffucci S.p.A.: maggioranza al ${spaSt.takeover.ours}% · compra quote`, tone: 'win', key: '' });
      if (spaSt?.market != null && spaSt.market < spaSt.marketLow) items.push({ action: 'spa', label: `📊 Serre Globali si prende il mercato: ${spaSt.market} su 100 · fai una campagna`, tone: 'gold', key: '' });
      // 🚀 Maffucci Lunare (v6.5.0): il pezzo del missile della settimana
      const moonSt = gameState.getMoonStatus?.();
      const moonMissile = moonSt?.missile;
      const moonInterview = moonSt?.interview;
      if (moonSt?.trip?.can) items.push({ action: 'moon', label: '🌕 Gita sulla Luna di oggi (rampa del Maffucci)', tone: 'gold', key: '' }); // v6.8.0
      if (moonSt?.astro?.can) items.push({ action: 'moon', label: `🧑‍🚀 Addestramento di oggi: ${moonSt.astro.next.name}${moonSt.astro.remote ? ' (in videochiamata)' : ''}`, tone: 'gold', key: '' });
      if (moonInterview?.can) items.push({ action: 'moon', label: '📰 Intervista in copertina della settimana', tone: 'gold', key: '' });
      if (moonMissile?.can) items.push({ action: 'moon', label: `🚀 Pezzo del missile: ${moonMissile.next.icon} ${moonMissile.next.name}${moonMissile.remote ? ' (in videochiamata)' : ''}`, tone: 'gold', key: '' });
      // 🏛️ Impero del Maffucci (v5.118.0): capitolo in corso dell'acquisto del grado
      const emp = gameState.getEmpireStatus?.()?.current;
      if (emp && !emp.done) {
        const req = emp.reqs.find((r) => !r.done);
        const arc = empireArcText(emp.acq); // ✊ Ribellione: «Firma» (v5.126.0)
        if (emp.canBuy) items.unshift({ action: 'empire', label: `${arc.tag} · ${arc.verb} ${emp.acq.name}!`, tone: 'win', key: '' });
        else if (req) items.push({ action: /^spa_(bell|buy|price|assembly|campaign|market|shares|pact|majority)$/.test(req.key) ? 'spa' : /^moon_/.test(req.key) ? 'moon' : 'empire', label: `${arc.tag} · ${req.label} (${req.progress})`, tone: 'gold', key: '' }); // 📈 la Borsa apre la sua app (v5.128.0)
      }
      const maff = gameState.getMaffucciStatus?.();
      if (maff && !maff.done) {
        const req = maff.reqs.find((r) => !r.done);
        if (req) {
          const canTravel = !gameState.atMaffucci && req.key === 'arrived';
          items.push({ action: 'maffucci', label: `🌱 Maffucci · ${req.label} (${req.progress})`, tone: 'gold', key: canTravel ? 'X' : '', note: !canTravel });
        }
      }
      if (gameState.getSurprisePartyStage?.() === 'dark') {
        items.push({ action: 'surprise-dark', label: '🕯️ Luci spente… vai in Cucina', tone: 'gold', note: true });
      }
      const legendPending = gameState.getLegendInfo?.().pending;
      if (legendPending && (legendPending.relicLeft > 0 || legendPending.edictOptions?.length)) {
        items.push({ action: 'progression', label: legendPending.legendary ? '👑 Scegli la Reliquia Leggendaria' : '🌌 Scegli Reliquia ed Editto', tone: 'gold', key: 'C' });
      }
      const famFuel = gameState.getFamilyFuel?.();
      const famLeft = famFuel ? famFuel.options.length - famFuel.paid.length : 0;
      if (famLeft > 0) {
        items.push({ action: 'bills', label: '⛽ Paga la benzina alla famiglia', tone: 'gold', key: 'U' });
      }
      const billsDue = gameState.getTotalBillsDue?.() || 0;
      if (billsDue > 0) {
        items.push({
          action: 'bills',
          label: `🧾 Paga Bollette (${formatNum(billsDue)} €)`,
          tone: 'urgent',
          key: 'U',
        });
      }
      const schedData = gameState.getWeekendSchedinaData?.();
      if (schedData?.canResolveNow) {
        items.push({
          action: 'tv-schedina',
          label: '⚽ Incassa Schedina alla TV!',
          tone: 'gold',
          key: 'T',
        });
      } else if (!sleepy && !gameState.todayFlags?.tgWatchedToday) {
        items.push({
          action: 'tv-tg',
          label: '📡 TG PolpoCoin alla TV',
          tone: 'normal',
          key: tvQuiz?.onAir ? '' : 'T',
        });
      }
      if (
        gameState.canPlayPolpoInvitational?.() &&
        gameState.isVipLoungeUnlocked?.() &&
        !gameState.isOnMedicalLeave?.()
      ) {
        items.push({
          action: 'versilia-vip',
          label: '🐙 Torneo del Polpo',
          tone: 'purple',
          key: 'V',
        });
      } else if (gameState.isJeepAtMechanic?.() && !gameState.todayFlags?.mechanicHaggledToday && !sleepy) {
        items.push({
          action: 'versilia-mech',
          label: '🔧 Contrattazione Officina Jeep!',
          tone: 'gold',
          key: 'V',
        });
      }
      if (!sleepy) {
        const nextMeal = MEAL_SLOTS.find((s) => !gameState.mealProgress?.[s.id]?.resolved);
        if (nextMeal) {
          items.push({
            action: 'meal',
            mealId: nextMeal.id,
            label: `${nextMeal.icon} Scommetti: ${nextMeal.label}`,
            tone: 'normal',
            key: 'M',
          });
        }

        const raidReady = Boolean(gameState.canStartWowRaid?.());
        const pecAvailable =
          !gameState.isHouseboundByCrash?.() && !gameState.hasDoneDonnineThisWeek?.();
        let pcCount = 0;
        if (!gameState.todayFlags?.nerdedPc) pcCount += 1;
        if ((gameState.getRocketLeaguePlaysLeft?.() || 0) > 0) pcCount += 1;
        if (!gameState.todayFlags?.checkedDiscord && !gameState.areAllMealsResolved?.()) pcCount += 1;
        if (pecAvailable) pcCount += 1;
        if (raidReady) pcCount += 1;

        if (raidReady) {
          items.push({
            action: 'pc',
            label: '⚔️ Raid WoW pronto al PC!',
            tone: 'purple',
            key: 'K',
          });
        } else if (pecAvailable) {
          items.push({
            action: 'pc',
            label: '📨 Nuova PEC sul PC',
            tone: 'purple',
            key: 'K',
          });
        } else if (pcCount > 0) {
          items.push({
            action: 'pc',
            label: `🖥️ Da fare al PC (${pcCount})`,
            tone: 'normal',
            key: 'K',
          });
        }
      } else {
        items.push({
          action: 'sleep',
          label: '🌙 Ora di andare a letto!',
          tone: 'urgent',
          key: 'Z',
        });
      }
    }

    // v5.65.0: nel primo giorno guidato al massimo 3 voci.
    const visibleItems = items.slice(0, gameState.isGuideActive?.() ? 3 : 5);
    this._mobileTodoMeta = {
      count: visibleItems.length,
      urgent: visibleItems.some((it) => it.tone === 'urgent'),
      claimable: visibleItems.some((it) => it.tone === 'win' || it.tone === 'gold'),
    };
    if (visibleItems.length === 0) {
      panel.classList.add('hidden');
      return;
    }

    const showKeys = !this.isTouchDevice;
    panel.innerHTML = `
      <div class="todo-hud-title">
        <span>📋 Da Fare</span>
        <span>${showKeys ? 'Tasto o 📱 P' : 'Tocca per aprire'}</span>
      </div>
      <div class="todo-hud-list">
        ${visibleItems
          .map((it) =>
            it.note
              ? `
              <div class="todo-hud-item todo-hud-note tone-${it.tone}">
                <span class="todo-hud-label">${it.label}</span>
              </div>
            `
              : `
              <button
                type="button"
                class="todo-hud-item tone-${it.tone}"
                data-todo-action="${it.action}"
                ${it.mealId ? `data-meal-id="${it.mealId}"` : ''}
              >
                <span class="todo-hud-label">${it.label}</span>
                ${showKeys && it.key ? `<kbd class="todo-hud-key">${it.key}</kbd>` : ''}
              </button>
            `
          )
          .join('')}
      </div>
    `;
    const hideByCompact = this._isMobileCompact() && this._mobileOpenDrawer !== 'todo';
    panel.classList.toggle('hidden', hideByCompact);
  }

  setDisplayState(displayState) {
    if (!displayState) return;
    const isFs = Boolean(displayState.isFullscreen);
    const isLand = displayState.orientation === 'landscape';
    if (this._elements.fullscreenBtn) {
      this._elements.fullscreenBtn.classList.toggle('active', isFs);
      this._elements.fullscreenBtn.textContent = isFs ? '✕' : '⛶';
      this._elements.fullscreenBtn.title = isFs ? 'Esci da Schermo Intero' : 'Schermo Intero';
      this._elements.fullscreenBtn.setAttribute('aria-label', isFs ? 'Esci da Schermo Intero' : 'Schermo Intero');
    }
    if (this._elements.overlayFsBtn) {
      this._elements.overlayFsBtn.textContent = isFs ? '⤢ Esci da Schermo Intero' : '⛶ Schermo Intero';
    }
    if (this._elements.rotateBtn) {
      this._elements.rotateBtn.title = isLand ? 'Passa a Verticale' : 'Passa a Orizzontale (Full Screen)';
    }
    if (this._elements.overlayRotateBtn) {
      this._elements.overlayRotateBtn.textContent = isLand ? '📱 Passa a Verticale' : '📺 Passa a Orizzontale';
    }
  }

  setMode(mode) {
    const isPlaying = mode === GameMode.PLAYING;
    const showMenuOverlay = mode === GameMode.MENU || mode === GameMode.PAUSED;

    this._elements.overlay.classList.toggle('hidden', !showMenuOverlay);
    this._elements.crosshair.classList.toggle('hidden', !isPlaying);
    this._elements.pauseBtn.classList.toggle('hidden', !(isPlaying && this.isTouchDevice));
    this._elements.fullscreenBtn?.classList.toggle('hidden', !isPlaying);
    this._elements.rotateBtn?.classList.toggle('hidden', !(isPlaying && this.isTouchDevice));
    this._elements.phoneBtn.classList.toggle('hidden', !isPlaying);

    if (this._elements.quickSleepBtn) {
      const showSleep = isPlaying && Boolean(this._lastGameState?.isSleepyTime?.());
      this._elements.quickSleepBtn.classList.toggle('hidden', !showSleep);
    }

    if (this._elements.juveBanner) {
      const liveJuve = isPlaying && Boolean(this._lastGameState?.isJuventusMatchActive?.());
      this._elements.juveBanner.classList.toggle('hidden', !liveJuve);
    }

    if (this._elements.discordHint) {
      const rumor = this._lastGameState?.getActiveDiscordRumor?.();
      const compact = this._isMobileCompact();
      const showRumor =
        isPlaying && Boolean(rumor) && (!compact || this._mobileOpenDrawer === 'discord');
      this._elements.discordHint.classList.toggle('hidden', !showRumor);
    }

    if (!isPlaying) {
      this._mobileOpenDrawer = null;
    }

    if (this._elements.radarWrap) {
      this._elements.radarWrap.classList.toggle('hidden', !(isPlaying && this._radarEnabled));
    }

    if (this._elements.onlineBadge) {
      const cnt = this._onlineCount || 0;
      if (cnt > 0) this._elements.onlineBadge.textContent = this._formatOnlineLabel(cnt);
      const showOnline = isPlaying && Boolean(this._onlineEnabled) && cnt > 0;
      this._elements.onlineBadge.classList.toggle('hidden', !showOnline);
    }
    if (this._elements.emoteToggleBtn) {
      const showEmote = isPlaying && Boolean(this._onlineEnabled);
      this._elements.emoteToggleBtn.classList.toggle('hidden', !showEmote);
      this._elements.chatToggleBtn?.classList.toggle('hidden', !showEmote);
    }
    if (!isPlaying && this._elements.emoteBar) {
      this._emoteBarOpen = false;
      this._elements.emoteBar.classList.add('hidden');
    }

    if (!isPlaying && this._elements.staminaWrap) {
      this._elements.staminaWrap.classList.add('hidden');
    }

    if (!isPlaying) {
      this.setPrompt('');
      this.setGtaWaypoint(false);
      this.setPointerLockHint(false);
    }

    if (this._lastGameState) {
      this._syncTodoPanel(this._lastGameState);
      this._syncQuestPanel(this._lastGameState);
      this._syncMobilePills(this._lastGameState);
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

  setChipsHold(amount) {
    this._chipsHold = Number.isFinite(Number(amount)) ? Math.max(0, Math.round(Number(amount))) : null;
    if (this._chipsHold !== null && this._elements.chips) {
      this._elements.chips.textContent = `${formatNum(this._chipsHold)} €`;
    }
  }

  releaseChipsHold() {
    if (this._chipsHold === null) return;
    this._chipsHold = null;
    if (this._lastGameState) {
      this.setChips(this._lastGameState.money);
    }
  }

  setChips(amount) {
    const el = this._elements.chips;
    if (!el) return;
    if (this._chipsHold !== null) {
      el.textContent = `${formatNum(this._chipsHold)} €`;
      return;
    }
    el.textContent = `${formatNum(amount)} €`;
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
    // v5.93.0: chiamata a ogni fotogramma: niente da fare se il testo è lo stesso
    const next = text || '';
    if (next === this._promptText) return;
    this._promptText = next;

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

  showSteamAchievement(meta) {
    if (!meta) return;
    this._achQueue.push(meta);
    this._drainAchievementQueue();
  }

  _drainAchievementQueue() {
    const stack = this._elements.steamAchStack;
    if (!stack || this._achShowing >= 2 || this._achQueue.length === 0) return;

    const meta = this._achQueue.shift();
    this._achShowing += 1;

    const tier = meta.tier || 'common';
    const card = document.createElement('div');
    card.className = `steam-ach-toast tier-${tier}`;
    card.innerHTML = `
      <div class="steam-ach-icon">${meta.icon || '🏆'}</div>
      <div class="steam-ach-body">
        <div class="steam-ach-kicker">OBIETTIVO SBLOCCATO</div>
        <div class="steam-ach-title">${meta.name}</div>
        <div class="steam-ach-desc">${meta.desc}</div>
      </div>
      <div class="steam-ach-reward">+${formatNum(Number(meta.reward || 0))} €</div>
      <div class="steam-ach-bar"></div>
    `;
    stack.appendChild(card);

    // Forza reflow per l'animazione slide-in stile Steam
    void card.offsetWidth;
    card.classList.add('show');

    setTimeout(() => {
      card.classList.remove('show');
      card.classList.add('hide');
      setTimeout(() => {
        card.remove();
        this._achShowing = Math.max(0, this._achShowing - 1);
        this._drainAchievementQueue();
      }, 360);
    }, 4800);

    // Se ci sono altri obiettivi in coda, mostra il secondo dopo un breve stagger
    if (this._achQueue.length > 0 && this._achShowing < 2) {
      setTimeout(() => this._drainAchievementQueue(), 380);
    }
  }

  dispose() {
    if (this._pulseTimeout) {
      clearTimeout(this._pulseTimeout);
    }
    this._elements.playBtn?.removeEventListener('click', this._onPlayClick);
    this._elements.pauseBtn?.removeEventListener('click', this._onPauseClick);
    this._elements.phoneBtn?.removeEventListener('click', this._onPhoneClick);
    this._elements.fullscreenBtn?.removeEventListener('click', this._onFullscreenClick);
    this._elements.overlayFsBtn?.removeEventListener('click', this._onFullscreenClick);
    this._elements.rotateBtn?.removeEventListener('click', this._onRotateClick);
    this._elements.overlayRotateBtn?.removeEventListener('click', this._onRotateClick);
    this._elements.emoteToggleBtn?.removeEventListener('click', this._onEmoteToggleClick);
    this._elements.emoteBar?.removeEventListener('click', this._onEmoteBarClick);
    this._elements.quickSleepBtn?.removeEventListener('click', this._onQuickSleepClick);
    this._elements.overlayAuthBtn?.removeEventListener('click', this._onCloudClick);
    this._elements.overlayChangelogBtn?.removeEventListener('click', this._onChangelogClick);
    this._elements.pointerLockHint?.removeEventListener('click', this._onPointerLockHintClick);
    this._elements.todoPanel?.removeEventListener('click', this._onTodoClick);
    this._elements.mobilePills?.removeEventListener('click', this._onMobilePillClick);
    this._elements.questPanel?.removeEventListener('click', this._onQuestClick);
    this.container.innerHTML = '';
    this._elements = {};
  }
}

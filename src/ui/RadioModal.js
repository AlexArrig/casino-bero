import { RADIO_ITEM, RADIO_STATIONS } from '../game/RadioCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const s = Math.floor(sec);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export class RadioModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {import('../core/SoundManager.js').SoundManager} sound
   * @param {{ onClose: () => void, onOpenShop?: () => void }} callbacks
   */
  constructor(container, gameState, sound, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.sound = sound;
    this.callbacks = callbacks;
    this.isMobile = Boolean(callbacks.isMobile);

    this.root = null;
    this.isOpen = false;
    this._isSeeking = false;
    this._isDraggingVol = false;
    this._extendedOpen = false;
    this._tab = 'radio'; // v5.115.0: 'radio' | 'karaoke'
    this._unsubKar = null;
    this._karSig = '';
    this._unsubRadio = null;
    this._unsubTime = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);

    this._unsubRadio = this.sound.onRadioChange(() => {
      if (this.isOpen && !this._isSeeking && !this._isDraggingVol) this.render(true);
    });
    this._unsubTime = this.sound.onRadioTime(({ currentTime, duration }) => {
      if (!this.isOpen || !this.root) return;
      this._updateProgressDom(currentTime, duration);
    });
  }

  _updateProgressDom(currentTime, duration) {
    const curEl = this.root?.querySelector('[data-ref="radioCurTime"]');
    const durEl = this.root?.querySelector('[data-ref="radioDurTime"]');
    const barEl = this.root?.querySelector('[data-ref="radioSeekSlider"]');
    if (durEl) durEl.textContent = duration > 0 ? formatTime(duration) : '--:--';
    if (barEl && duration > 0) {
      barEl.disabled = false;
      barEl.max = String(Math.floor(duration));
    }
    if (this._isSeeking) return;
    if (curEl) curEl.textContent = formatTime(currentTime);
    if (barEl && duration > 0 && document.activeElement !== barEl) {
      barEl.value = String(Math.floor(currentTime));
    }
  }

  open() {
    this.isOpen = true;
    const kar = this.callbacks.getKaraoke?.();
    if (kar && !this._unsubKar) {
      this._unsubKar = kar.onChange(() => {
        if (!this.isOpen || this._isSeeking || this._isDraggingVol) return;
        const sig = `${kar.mode}|${kar.hostId || ''}|${kar.getOtherRooms().length > 0}`;
        // sulla scheda Radio si ridisegna solo se cambia la stanza in cui sei (le stanze si aggiornano ogni 4 secondi)
        if (this._tab === 'karaoke' || sig !== this._karSig) this.render(true);
        this._karSig = sig;
      });
    }
    this.root.classList.remove('hidden');
    this.sound.setRadioUnlocked(Boolean(this.gameState.hasRadio));
    this.render(false);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevBody = preserveScroll ? this.root.querySelector('.modal-body') : null;
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    const gs = this.gameState;
    const owned = Boolean(gs.hasRadio);
    const info = this.sound.getRadioInfo();

    if (!owned) {
      const price = gs.getTechPrice(RADIO_ITEM.price);
      const canAfford = gs.money >= price;
      this.root.innerHTML = `
        <div class="modal-sheet radio-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Audio & Musica del Gioco</div>
              <h2 class="modal-title">📻 Radio Hi-Fi del Berò</h2>
              <div class="modal-sub">Sblocca la Radio per la Soundtrack Casinò Berò, comandi player e stazioni live!</div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>

          <div class="modal-body">
            <div class="radio-locked-card">
              <div class="radio-locked-icon">📻</div>
              <div class="radio-locked-title">${escapeHtml(RADIO_ITEM.name)}</div>
              <p class="radio-locked-desc">${escapeHtml(RADIO_ITEM.description)}</p>
              <ul class="radio-locked-list">
                <li>👑 <strong>Soundtrack Casinò Berò</strong> (Berò il Campione, Amore e Ottani, Il Maffucci può aspettare, La Friggitora, Posizione da combattente, PEC del peccato, Alto Rischio, Trenta Gradi)</li>
                <li>🎛️ <strong>Comandi Player completi</strong>: Replay, Indietro, Skip/Next, Shuffle & Auto-Playlist</li>
                <li>📡 <strong>6 Stazioni Radio Online Pubbliche</strong> in streaming live</li>
                <li>🏠 <strong>Radio 3D interattiva</strong> sul mobiletto in Camera + <strong>+${RADIO_ITEM.bonusPct}% vincite menù</strong></li>
              </ul>
              <div class="jeep-actions" style="margin-top:12px">
                <button type="button" class="btn-primary" data-action="buy-radio" ${canAfford ? '' : 'disabled'}>
                  🛒 Compra Ora (${formatNum(price)} €)
                </button>
                <button type="button" class="btn-secondary" data-action="open-shop">
                  🛋️ Vai al Negozio
                </button>
              </div>
              <div class="radio-locked-note">Saldo attuale: <strong>${formatNum(gs.money)} €</strong></div>
            </div>
          </div>
        </div>
      `;
      this._bindEvents();
      return;
    }

    const activeId = info.effectiveStationId;
    const isPlaying = info.status === 'playing' && info.musicEnabled && !info.muted;
    const isLoading = info.status === 'loading';
    const statusLabel = info.muted
      ? '🔇 Audio generale muto'
      : !info.musicEnabled
        ? '⏸️ Musica in pausa'
        : isLoading
          ? '⏳ Connessione in corso...'
          : info.status === 'error'
            ? '⚠️ Errore connessione'
            : isPlaying
              ? info.shuffle
                ? '🔴 IN ONDA · 🔀 SHUFFLE'
                : '🔴 IN ONDA'
              : '⏸️ Pronta';

    const tracks = RADIO_STATIONS.filter((s) => s.category === 'tracks');
    const extendedCapableTracks = tracks.filter((s) => Boolean(s.extendedSrc));
    const onlineStations = RADIO_STATIONS.filter((s) => s.category === 'online');
    const builtinStations = RADIO_STATIONS.filter((s) => s.category === 'builtin');

    const renderStationCard = (st, idx = null) => {
      const isSelected = activeId === st.id;
      const isTrack = st.category === 'tracks';
      const isBlocked = isTrack && gs.isRadioTrackBlocked?.(st.id);
      const isExtended = isTrack && Boolean(st.extendedSrc) && gs.isRadioTrackExtended?.(st.id);
      const badge = isSelected
        ? isLoading
          ? '<span class="radio-pill loading">⏳ Carico</span>'
          : isPlaying
            ? '<span class="radio-pill live">▶ IN ONDA</span>'
            : '<span class="radio-pill paused">Selezionata</span>'
        : isBlocked
          ? '<span class="radio-pill blocked">Saltata</span>'
          : '<span class="radio-pill idle">Riproduci</span>';

      const rowBtn = `
        <button type="button" class="radio-station-row ${isSelected ? 'active' : ''} ${isBlocked ? 'is-blocked' : ''}" data-action="pick-station" data-id="${escapeHtml(st.id)}">
          ${idx !== null ? `<span class="radio-track-num">${idx + 1}</span>` : ''}
          <span class="radio-st-icon">${st.icon}</span>
          <span class="radio-st-info">
            <strong>${escapeHtml(st.name)}</strong>
            <small>${escapeHtml(st.subtitle)}${isExtended ? ' · 🎬 Extended Cut' : ''}${isBlocked ? ' · 🚫 Saltata in autoplay' : ''}</small>
          </span>
          ${badge}
        </button>
      `;

      if (!isTrack) return rowBtn;
      return `
        <div class="radio-track-wrap">
          ${rowBtn}
          <button
            type="button"
            class="radio-block-btn ${isBlocked ? 'blocked' : ''}"
            data-action="toggle-block-track"
            data-id="${escapeHtml(st.id)}"
            title="${isBlocked ? 'Bloccata in autoplay: clicca per riabilitare' : 'Escludi questa canzone dall’autoplay'}"
            aria-label="${isBlocked ? 'Riabilita brano in autoplay' : 'Blocca brano in autoplay'}"
          >${isBlocked ? '🚫' : '🔓'}</button>
        </div>
      `;
    };

    const progressHtml = info.canSeek
      ? `
        <div class="radio-progress-row">
          <span class="radio-time" data-ref="radioCurTime">${formatTime(info.currentTime)}</span>
          <input
            type="range"
            min="0"
            max="${info.duration > 0 ? Math.floor(info.duration) : 100}"
            step="1"
            value="${Math.floor(info.currentTime)}"
            class="radio-seek-slider"
            data-ref="radioSeekSlider"
            ${info.duration > 0 ? '' : 'disabled'}
          />
          <span class="radio-time" data-ref="radioDurTime">${info.duration > 0 ? formatTime(info.duration) : '--:--'}</span>
        </div>
      `
      : '';

    const radioBody = `
          <div class="radio-now-card ${isPlaying ? 'playing' : ''}">
            <div class="radio-now-top">
              <div class="radio-eq ${isPlaying ? 'anim' : ''}" aria-hidden="true">
                <span></span><span></span><span></span><span></span>
              </div>
              <div class="radio-now-meta">
                <div class="radio-now-status">${statusLabel}</div>
                <div class="radio-now-title">${info.station?.icon || '📻'} ${escapeHtml(info.station?.name || 'Radio')}</div>
                <div class="radio-now-sub">${escapeHtml(info.station?.subtitle || '')}</div>
              </div>
            </div>

            ${progressHtml}

            <div class="radio-transport">
              <button type="button" class="radio-ctrl-btn ${info.shuffle ? 'active' : ''}" data-action="toggle-shuffle" title="Riproduzione casuale (Shuffle)">
                <span>🔀</span>
                <small>Shuffle</small>
              </button>
              <button type="button" class="radio-ctrl-btn" data-action="prev-track" title="Brano precedente">
                <span>⏮️</span>
                <small>Indietro</small>
              </button>
              <button type="button" class="radio-ctrl-btn primary ${info.musicEnabled && !info.muted ? 'on' : ''}" data-action="toggle-power" title="Play / Pausa">
                <span>${info.musicEnabled && !info.muted ? '⏸️' : '▶️'}</span>
                <small>${info.musicEnabled && !info.muted ? 'Pausa' : 'Play'}</small>
              </button>
              <button type="button" class="radio-ctrl-btn" data-action="next-track" title="Salta al brano successivo (Skip / Next)">
                <span>⏭️</span>
                <small>Next</small>
              </button>
              <button type="button" class="radio-ctrl-btn" data-action="replay-track" title="Riascolta dall'inizio (Replay)">
                <span>↺</span>
                <small>Replay</small>
              </button>
              <button type="button" class="radio-ctrl-btn ${info.repeatMode === 'one' ? 'active' : ''}" data-action="toggle-repeat" title="${info.repeatMode === 'one' ? 'Ripeti brano singolo attivo' : 'Passa automaticamente al brano successivo'}">
                <span>${info.repeatMode === 'one' ? '🔂' : '🔁'}</span>
                <small>${info.repeatMode === 'one' ? 'Loop 1' : 'Auto'}</small>
              </button>
            </div>

            ${
              info.error
                ? `<div class="radio-error-box">${escapeHtml(info.error)}</div>`
                : ''
            }

            <div class="radio-vol-row">
              <span>🎚️ Volume Musica</span>
              <input
                type="range"
                min="0"
                max="1"
                step="${this.isMobile ? '0.05' : '0.01'}"
                value="${info.musicVolume}"
                class="sens-slider"
                data-ref="radioVolSlider"
              />
              <strong data-ref="radioVolLabel">${Math.round(info.musicVolume * 100)}%</strong>
            </div>

            <div class="radio-bg-row">
              <div class="radio-bg-info">
                <span>🎧 Continua in background</span>
                <small>Non interrompere la musica quando cambi scheda o riduci il browser</small>
              </div>
              <button
                type="button"
                class="radio-bg-toggle ${info.radioBackground ? 'active' : ''}"
                data-action="toggle-bg"
              >
                ${info.radioBackground ? '✓ Attiva' : 'Spenta'}
              </button>
            </div>
          </div>

          <div class="shop-section-title">🎵 Soundtrack Casinò Berò (${tracks.length} brani${(gs.radioBlockedTracks?.length || 0) > 0 ? ` · ${gs.radioBlockedTracks.length} bloccati` : ''})</div>
          <div class="radio-list">
            ${tracks.map((st, idx) => renderStationCard(st, idx)).join('')}
          </div>

          <div class="shop-section-title">📡 Stazioni Radio Online Pubbliche (Live)</div>
          <div class="radio-list">
            ${onlineStations.map((st) => renderStationCard(st)).join('')}
          </div>

          <div class="shop-section-title">🎷 Musica di Serie del Gioco</div>
          <div class="radio-list">
            ${builtinStations.map((st) => renderStationCard(st)).join('')}
          </div>

          ${
            extendedCapableTracks.length > 0
              ? `<details class="radio-extended-details" data-ref="extendedDetails" ${this._extendedOpen ? 'open' : ''}>
                  <summary class="radio-extended-summary">
                    <span>🎬 Extended Cut</span>
                    <small>${extendedCapableTracks.filter((t) => gs.isRadioTrackExtended?.(t.id)).length > 0 ? 'Attiva' : 'Normale (di base)'}</small>
                  </summary>
                  <div class="radio-extended-body">
                    <div class="radio-extended-desc">Scegli se ascoltare la versione compatta o la versione integrale Extended Cut (salvato sul tuo account).</div>
                    ${extendedCapableTracks
                      .map((st) => {
                        const trackNum = tracks.findIndex((t) => t.id === st.id) + 1;
                        const isExt = Boolean(gs.isRadioTrackExtended?.(st.id));
                        return `
                          <div class="radio-extended-item">
                            <div class="radio-extended-meta">
                              <strong>#${trackNum} ${st.icon} ${escapeHtml(st.name)}</strong>
                              <small>${isExt ? escapeHtml(st.extendedLabel || 'Extended Cut') : escapeHtml(st.normalLabel || 'Normale')}</small>
                            </div>
                            <div class="radio-extended-btns">
                              <button type="button" class="stake-btn ${!isExt ? 'active' : ''}" data-action="set-extended" data-id="${escapeHtml(st.id)}" data-ext="0">Normale</button>
                              <button type="button" class="stake-btn ${isExt ? 'active' : ''}" data-action="set-extended" data-id="${escapeHtml(st.id)}" data-ext="1">🎬 Extended</button>
                            </div>
                          </div>
                        `;
                      })
                      .join('')}
                  </div>
                </details>`
              : ''
          }
`;
    const kar = this.callbacks.getKaraoke?.() || null;
    const tab = kar ? this._tab : 'radio';
    const tabsHtml = kar
      ? `<div class="social-tabs radio-tabs">
          <button type="button" class="social-tab ${tab === 'radio' ? 'active' : ''}" data-tab="radio"><span class="social-tab-icon">📻</span><span>Radio</span></button>
          <button type="button" class="social-tab ${tab === 'karaoke' ? 'active' : ''}" data-tab="karaoke"><span class="social-tab-icon">🎤</span><span>Karaoke</span>${kar.getOtherRooms().length > 0 && kar.mode === 'off' ? '<span class="social-tab-dot"></span>' : ''}</button>
        </div>`
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet radio-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Radio Hi-Fi del Berò · Musica di Sottofondo</div>
            <h2 class="modal-title">📻 Sintonizzatore Radio</h2>
            <div class="modal-sub">Soundtrack Casinò Berò con Skip/Shuffle e stazioni radio online!</div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>
        ${tabsHtml}

        <div class="modal-body">
          ${tab === 'karaoke' ? this._karaokeHtml(kar) : `${this._guestBanner(kar)}${radioBody}`}
        </div>
      </div>
    `;

    this._bindEvents();

    if (preserveScroll) {
      const nextBody = this.root.querySelector('.modal-body');
      if (nextBody) nextBody.scrollTop = savedScrollTop;
    }
  }

  _guestBanner(kar) {
    if (kar?.mode !== 'guest') return '';
    const room = kar.getMyRoom();
    return `<div class="kar-banner">🎧 Sei nel Karaoke di <strong>${escapeHtml(room?.hostName || '…')}</strong>: se cambi canzone esci dalla stanza.</div>`;
  }

  _roomSong(room) {
    if (!room?.track) return '📡 Radio online o nessuna canzone: niente testo da cantare';
    return `${room.icon || '♪'} ${escapeHtml(room.name || 'Canzone')} · ${room.paused ? '⏸ In pausa' : '▶ In onda'}`;
  }

  _listenersText(room, empty) {
    const list = Array.isArray(room?.listeners) ? room.listeners : [];
    if (list.length === 0) return empty;
    return `👥 ${list.length === 1 ? '1 persona' : `${list.length} persone`}: ${list.map((n) => escapeHtml(n)).join(', ')}`;
  }

  /** v5.115.0: scheda del Karaoke di gruppo (stanze aperte, crea, unisciti). */
  _karaokeHtml(kar) {
    const online = kar.isOnline();
    const mine = kar.getMyRoom();
    const others = kar.getOtherRooms();
    let top;
    if (!online) {
      top = `<div class="kar-card off">
        <div class="kar-card-title">🔌 Casa non collegata</div>
        <div class="kar-card-text">Il Karaoke di gruppo vuole la Casa online. Se sei in Modalità Solo, cambiala dal Telefono → ⚙️ Impostazioni → Multiplayer.</div>
      </div>`;
    } else if (kar.mode === 'host') {
      top = `<div class="kar-card live">
        <div class="kar-card-title">🎤 La tua stanza è aperta</div>
        <div class="kar-card-song">${this._roomSong(mine || { track: 'x', name: '…', paused: true })}</div>
        <div class="kar-card-text">${this._listenersText(mine, 'Ancora nessuno con te: chi è online vede la stanza nella sua Radio.')}</div>
        <div class="kar-card-hint">Scegli e comanda le canzoni dalla scheda 📻 Radio: chi è con te le sente nello stesso punto e il testo scorre sulla TV del Karaoke in Cucina.</div>
        <button type="button" class="btn-secondary kar-btn" data-action="kar-stop">⏹ Chiudi la stanza</button>
      </div>`;
    } else if (kar.mode === 'guest') {
      top = `<div class="kar-card live">
        <div class="kar-card-title">🎧 Sei nel Karaoke di ${escapeHtml(mine?.hostName || '…')}</div>
        <div class="kar-card-song">${this._roomSong(mine)}</div>
        <div class="kar-card-text">${this._listenersText(mine, 'Ci sei solo tu.')}</div>
        <div class="kar-card-hint">La musica la comanda chi ha aperto la stanza: il testo scorre sulla TV del Karaoke in Cucina, nello stesso punto per tutti.</div>
        <button type="button" class="btn-secondary kar-btn" data-action="kar-leave">🚪 Esci dal karaoke</button>
      </div>`;
    } else {
      top = `<div class="kar-card">
        <div class="kar-card-title">🎤 Karaoke di gruppo</div>
        <div class="kar-card-text">Apri una stanza: chi si unisce sente la tua canzone nello stesso punto e canta con te davanti alla TV del Karaoke in Cucina.</div>
        <button type="button" class="btn-primary kar-btn" data-action="kar-host">🎤 Crea stanza</button>
      </div>`;
    }
    const rows = others
      .map((r) => {
        const here = kar.mode === 'guest' && kar.hostId === r.hostId;
        return `<div class="kar-room ${here ? 'here' : ''}">
          <div class="kar-room-info">
            <strong>🎤 ${escapeHtml(r.hostName)}</strong>
            <small>${this._roomSong(r)}</small>
            <small>${this._listenersText(r, 'Nessuno nella stanza')}</small>
          </div>
          ${here ? '<span class="radio-pill live">Sei qui</span>' : `<button type="button" class="btn-primary kar-join" data-action="kar-join" data-id="${escapeHtml(r.hostId)}" ${online ? '' : 'disabled'}>Unisciti</button>`}
        </div>`;
      })
      .join('');
    return `${top}
      <div class="shop-section-title">🎶 Stanze aperte (${others.length})</div>
      <div class="radio-list">${rows || '<div class="kar-empty">Nessuno sta facendo karaoke adesso: apri tu la stanza!</div>'}</div>`;
  }

  _bindEvents() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());

    this.root.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.sound.playClick();
        this._tab = btn.dataset.tab === 'karaoke' ? 'karaoke' : 'radio';
        this.render(false);
      });
    });

    const kar = this.callbacks.getKaraoke?.();
    const karDo = (fn) => {
      this.sound.playClick();
      const res = fn();
      if (res && res.ok === false && res.error) this.gameState.notify(res.error, 'info');
      this.render(true);
    };
    this.root.querySelector('[data-action="kar-host"]')?.addEventListener('click', () => karDo(() => kar?.startHosting()));
    this.root.querySelector('[data-action="kar-stop"]')?.addEventListener('click', () => karDo(() => kar?.stopHosting()));
    this.root.querySelector('[data-action="kar-leave"]')?.addEventListener('click', () => karDo(() => kar?.leave('')));
    this.root.querySelectorAll('[data-action="kar-join"]').forEach((btn) => {
      btn.addEventListener('click', () => karDo(() => kar?.join(btn.dataset.id)));
    });

    this.root.querySelector('[data-action="buy-radio"]')?.addEventListener('click', () => {
      const res = this.gameState.buyRadio();
      if (res.ok) {
        this.sound.setRadioUnlocked(true);
        this.sound.setMusicVolume(0.2);
        this.sound.selectRadioStation('bero_campione');
        this.render(false);
      }
    });

    this.root.querySelector('[data-action="open-shop"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onOpenShop?.();
    });

    this.root.querySelector('[data-action="toggle-power"]')?.addEventListener('click', () => {
      if (this.sound.muted) {
        this.sound.toggleMute();
        if (!this.sound.musicEnabled) this.sound.toggleMusic();
      } else {
        this.sound.toggleMusic();
      }
      this.render(true);
    });

    this.root.querySelector('[data-action="prev-track"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.prevRadioTrack();
      this.render(true);
    });

    this.root.querySelector('[data-action="next-track"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.nextRadioTrack(false);
      this.render(true);
    });

    this.root.querySelector('[data-action="replay-track"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.replayRadioTrack();
      this.render(true);
    });

    this.root.querySelector('[data-action="toggle-shuffle"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.toggleRadioShuffle();
      this.render(true);
    });

    this.root.querySelector('[data-action="toggle-repeat"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.toggleRadioRepeatMode();
      this.render(true);
    });

    this.root.querySelector('[data-action="toggle-bg"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.sound.toggleRadioBackground();
      this.render(true);
    });

    this.root.querySelector('[data-ref="extendedDetails"]')?.addEventListener('toggle', (e) => {
      this._extendedOpen = Boolean(e.currentTarget?.open);
    });

    this.root.querySelectorAll('[data-action="set-extended"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        const ext = btn.dataset.ext === '1';
        this.sound.playClick();
        this.gameState.setRadioTrackExtended(id, ext);
        this.sound.setExtendedRadioTracks(this.gameState.radioExtendedTracks);
        const st = RADIO_STATIONS.find((x) => x.id === id);
        if (st) {
          this.gameState.notify(
            ext
              ? `🎬 «${st.name}» impostata su Extended Cut!`
              : `🎵 «${st.name}» impostata su versione Normale (01:50).`,
            'info'
          );
        }
        this.render(true);
      });
    });

    this.root.querySelectorAll('[data-action="toggle-block-track"]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.id;
        this.sound.playClick();
        const blocked = this.gameState.toggleRadioTrackBlocked(id);
        this.sound.setBlockedRadioTracks(this.gameState.radioBlockedTracks);
        const st = RADIO_STATIONS.find((x) => x.id === id);
        if (st) {
          this.gameState.notify(
            blocked
              ? `🚫 «${st.name}» esclusa dall’autoplay (salvato sul tuo account).`
              : `🔓 «${st.name}» riabilitata nell’autoplay.`,
            'info'
          );
        }
        this.render(true);
      });
    });

    this.root.querySelectorAll('[data-action="pick-station"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        this.sound.playClick();
        this.sound.selectRadioStation(id);
        this.render(true);
      });
    });

    const seekSlider = this.root.querySelector('[data-ref="radioSeekSlider"]');
    if (seekSlider) {
      const startSeek = () => {
        this._isSeeking = true;
      };
      const commitSeek = () => {
        const sec = Number(seekSlider.value);
        this._isSeeking = false;
        this.sound.seekRadioTrack(sec);
      };
      seekSlider.addEventListener('pointerdown', startSeek);
      seekSlider.addEventListener('input', () => {
        this._isSeeking = true;
        const sec = Number(seekSlider.value);
        const curEl = this.root.querySelector('[data-ref="radioCurTime"]');
        if (curEl) curEl.textContent = formatTime(sec);
      });
      seekSlider.addEventListener('change', commitSeek);
      seekSlider.addEventListener('pointerup', () => {
        if (this._isSeeking) this._isSeeking = false;
      });
      seekSlider.addEventListener('pointercancel', () => {
        this._isSeeking = false;
      });
    }

    const volSlider = this.root.querySelector('[data-ref="radioVolSlider"]');
    if (volSlider) {
      volSlider.addEventListener('pointerdown', () => {
        this._isDraggingVol = true;
      });
      volSlider.addEventListener('input', () => {
        const v = Number(volSlider.value);
        this.sound.setMusicVolume(v, { silent: true });
        const lbl = this.root.querySelector('[data-ref="radioVolLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
      const endVolDrag = () => {
        this._isDraggingVol = false;
      };
      volSlider.addEventListener('change', endVolDrag);
      volSlider.addEventListener('pointerup', endVolDrag);
      volSlider.addEventListener('pointercancel', endVolDrag);
    }
  }

  dispose() {
    this._unsubKar?.();
    this._unsubKar = null;
    if (this._unsubRadio) {
      this._unsubRadio();
      this._unsubRadio = null;
    }
    if (this._unsubTime) {
      this._unsubTime();
      this._unsubTime = null;
    }
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

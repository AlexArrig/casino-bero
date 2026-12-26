import { RADIO_ITEM, RADIO_STATIONS } from '../game/RadioCatalog.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

    this.root = null;
    this.isOpen = false;
    this._unsubRadio = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);

    this._unsubRadio = this.sound.onRadioChange(() => {
      if (this.isOpen) this.render(true);
    });
  }

  open() {
    this.isOpen = true;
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
              <div class="modal-sub">Sblocca la Radio per ascoltare "Berò il Campione", stazioni live e tuoi MP3!</div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>

          <div class="modal-body">
            <div class="radio-locked-card">
              <div class="radio-locked-icon">📻</div>
              <div class="radio-locked-title">${escapeHtml(RADIO_ITEM.name)}</div>
              <p class="radio-locked-desc">${escapeHtml(RADIO_ITEM.description)}</p>
              <ul class="radio-locked-list">
                <li>👑 <strong>Berò il Campione</strong> (Inno Ufficiale MP3 incluso!)</li>
                <li>📡 <strong>6 Stazioni Radio Online Pubbliche</strong> in streaming live</li>
                <li>📂 <strong>Carica i tuoi MP3</strong> direttamente dal PC o telefono</li>
                <li>🏠 <strong>Radio 3D interattiva</strong> sul mobiletto in Camera + <strong>+${RADIO_ITEM.bonusPct}% vincite menù</strong></li>
              </ul>
              <div class="jeep-actions" style="margin-top:12px">
                <button type="button" class="btn-primary" data-action="buy-radio" ${canAfford ? '' : 'disabled'}>
                  🛒 Compra Ora (${price} €)
                </button>
                <button type="button" class="btn-secondary" data-action="open-shop">
                  🛋️ Vai al Negozio
                </button>
              </div>
              <div class="radio-locked-note">Saldo attuale: <strong>${gs.money.toLocaleString('it-IT')} €</strong></div>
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
              ? '🔴 IN ONDA'
              : '⏸️ Pronta';

    const tracks = RADIO_STATIONS.filter((s) => s.category === 'tracks');
    const onlineStations = RADIO_STATIONS.filter((s) => s.category === 'online');
    const builtinStations = RADIO_STATIONS.filter((s) => s.category === 'builtin');

    const renderStationCard = (st) => {
      const isSelected = activeId === st.id;
      const badge = isSelected
        ? isLoading
          ? '<span class="radio-pill loading">⏳ Carico</span>'
          : isPlaying
            ? '<span class="radio-pill live">▶ IN ONDA</span>'
            : '<span class="radio-pill paused">Selezionata</span>'
        : '<span class="radio-pill idle">Sintonizza</span>';

      return `
        <button type="button" class="radio-station-row ${isSelected ? 'active' : ''}" data-action="pick-station" data-id="${escapeHtml(st.id)}">
          <span class="radio-st-icon">${st.icon}</span>
          <span class="radio-st-info">
            <strong>${escapeHtml(st.name)}</strong>
            <small>${escapeHtml(st.subtitle)}</small>
          </span>
          ${badge}
        </button>
      `;
    };

    const customCardHtml = info.hasCustomTrack
      ? `
        <button type="button" class="radio-station-row ${activeId === 'custom_local' ? 'active' : ''}" data-action="pick-station" data-id="custom_local">
          <span class="radio-st-icon">📂</span>
          <span class="radio-st-info">
            <strong>${escapeHtml(info.customTrackName || 'Brano Locale')}</strong>
            <small>File audio caricato dal tuo dispositivo · Loop</small>
          </span>
          ${
            activeId === 'custom_local' && isPlaying
              ? '<span class="radio-pill live">▶ IN ONDA</span>'
              : '<span class="radio-pill idle">Riproduci</span>'
          }
        </button>
      `
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet radio-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Radio Hi-Fi del Berò · Musica di Sottofondo</div>
            <h2 class="modal-title">📻 Sintonizzatore Radio</h2>
            <div class="modal-sub">Scegli una canzone del Berò, una stazione online live o un tuo MP3!</div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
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
              <button type="button" class="radio-power-btn ${info.musicEnabled && !info.muted ? 'on' : ''}" data-action="toggle-power">
                ${info.musicEnabled && !info.muted ? '⏸️ Pausa' : '▶️ Play'}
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
                step="0.05"
                value="${info.musicVolume}"
                class="sens-slider"
                data-ref="radioVolSlider"
              />
              <strong data-ref="radioVolLabel">${Math.round(info.musicVolume * 100)}%</strong>
            </div>
          </div>

          <div class="shop-section-title">🎵 Canzoni del Berò (Playlist Ufficiale)</div>
          <div class="radio-list">
            ${tracks.map(renderStationCard).join('')}
          </div>

          <div class="shop-section-title">📂 La Tua Musica (Dal Dispositivo)</div>
          <div class="radio-list">
            ${customCardHtml}
            <label class="radio-upload-btn">
              <span>📁 Carica un file MP3 / Audio dal tuo dispositivo</span>
              <small>Riprodotto in loop come musica di sottofondo (solo sul tuo browser)</small>
              <input type="file" accept="audio/*" data-ref="localAudioInput" style="display:none" />
            </label>
          </div>

          <div class="shop-section-title">📡 Stazioni Radio Online Pubbliche (Live)</div>
          <div class="radio-list">
            ${onlineStations.map(renderStationCard).join('')}
          </div>

          <div class="shop-section-title">🎷 Musica di Serie del Gioco</div>
          <div class="radio-list">
            ${builtinStations.map(renderStationCard).join('')}
          </div>
        </div>
      </div>
    `;

    this._bindEvents();

    if (preserveScroll) {
      const nextBody = this.root.querySelector('.modal-body');
      if (nextBody) nextBody.scrollTop = savedScrollTop;
    }
  }

  _bindEvents() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());

    this.root.querySelector('[data-action="buy-radio"]')?.addEventListener('click', () => {
      const res = this.gameState.buyRadio();
      if (res.ok) {
        this.sound.setRadioUnlocked(true);
        // Sintonizza subito sull'inno ufficiale "Berò il Campione"!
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

    this.root.querySelectorAll('[data-action="pick-station"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.id;
        this.sound.playClick();
        this.sound.selectRadioStation(id);
        this.render(true);
      });
    });

    const volSlider = this.root.querySelector('[data-ref="radioVolSlider"]');
    if (volSlider) {
      volSlider.addEventListener('input', () => {
        const v = Number(volSlider.value);
        this.sound.setMusicVolume(v);
        const lbl = this.root.querySelector('[data-ref="radioVolLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
    }

    const fileInput = this.root.querySelector('[data-ref="localAudioInput"]');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        this.sound.loadCustomLocalTrack(file);
        this.render(true);
      });
    }
  }

  dispose() {
    if (this._unsubRadio) {
      this._unsubRadio();
      this._unsubRadio = null;
    }
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

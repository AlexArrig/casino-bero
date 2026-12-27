import { MEAL_SLOTS } from '../game/data/menuCatalog.js';
import { APP_VERSION } from '../game/ChangelogData.js';
import { LEDGER_CATEGORIES } from '../game/RecordsCatalog.js';
import { UI_SCALE_BOUNDS } from '../core/SettingsManager.js';

function buildNetWorthSvg(history, currentDay, currentMoney) {
  const pts = [...(Array.isArray(history) ? history : [])];
  if (pts.length === 0 || pts[pts.length - 1].day !== currentDay) {
    pts.push({ day: currentDay, money: currentMoney });
  } else {
    pts[pts.length - 1] = { day: currentDay, money: currentMoney };
  }
  if (pts.length === 1) {
    pts.unshift({ day: Math.max(1, currentDay - 1), money: pts[0].money });
  }

  const w = 340;
  const h = 110;
  const padX = 10;
  const padY = 12;
  const vals = pts.map((p) => Number(p.money) || 0);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals, minV + 100);
  const span = Math.max(1, maxV - minV);

  const coords = pts.map((p, idx) => {
    const x = padX + (idx / Math.max(1, pts.length - 1)) * (w - padX * 2);
    const y = h - padY - (((Number(p.money) || 0) - minV) / span) * (h - padY * 2);
    return { x, y };
  });

  const poly = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
  const area = `${padX},${h - padY} ${poly} ${w - padX},${h - padY}`;
  const up = vals[vals.length - 1] >= vals[0];
  const color = up ? '#2ed573' : '#ff5c7c';
  const last = coords[coords.length - 1];

  return `
    <div class="ledger-chart-box">
      <div class="ledger-chart-head">
        <span>📈 Patrimonio (ultimi ${pts.length} giorni)</span>
        <strong style="color:${color}">Max: ${maxV.toLocaleString('it-IT')} €</strong>
      </div>
      <svg viewBox="0 0 ${w} ${h}" class="polpo-chart">
        <polygon points="${area}" fill="${up ? 'rgba(46,213,115,0.16)' : 'rgba(255,92,124,0.16)'}" />
        <polyline points="${poly}" fill="none" stroke="${color}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        <circle cx="${last.x.toFixed(1)}" cy="${last.y.toFixed(1)}" r="4.2" fill="${color}" />
      </svg>
    </div>
  `;
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const DISH_EMOJIS = ['🍝', '🍗', '🥬', '🍕', '🥩', '🍳', '🥪', '🍰', '🍲', '🍤'];

// Home dello Smartphone (v5.17.0): tre app rapide e il resto in cartelle.
const PHONE_QUICK_APPS = ['menu', 'scratch', 'sleep'];
const PHONE_FOLDERS = [
  { id: 'games', icon: '🎰', label: 'Giochi', hint: 'Roulette, 21, Poker, PC', apps: ['casino', 'blackjack', 'poker', 'pc'] },
  { id: 'shops', icon: '🛍️', label: 'Negozi', hint: 'Negozio, Stile, Garage', apps: ['shop', 'wardrobe', 'garage', 'versilia'] },
  { id: 'money', icon: '💶', label: 'Soldi', hint: 'PolpoCoin, Spese, Estratto', apps: ['polpo', 'bills', 'ledger'] },
  { id: 'fun', icon: '📺', label: 'Svago', hint: 'TV, Radio, Carte', apps: ['tv', 'radio', 'cards'] },
  { id: 'career', icon: '🌟', label: 'Carriera', hint: 'Capitoli, Amici, Piatti', apps: ['career', 'social', 'dishes'] },
  { id: 'system', icon: '⚙️', label: 'Sistema', hint: 'Cloud & Opzioni', apps: ['auth', 'settings'] },
];

export class PhoneModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {import('../core/CloudSync.js').CloudSync} cloudSync
   * @param {import('../core/SoundManager.js').SoundManager} sound
   * @param {import('../core/SettingsManager.js').SettingsManager} settingsManager
   * @param {object} callbacks
   */
  constructor(container, gameState, cloudSync, sound, settingsManager, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.cloudSync = cloudSync;
    this.sound = sound;
    this.settingsManager = settingsManager;
    this.callbacks = callbacks;
    this.isMobile = Boolean(callbacks?.isMobile);

    this.root = null;
    this.isOpen = false;
    this.view = 'home'; // 'home' | 'dishes' | 'settings'
    this.customDishes = [];
    this.dishesLoading = false;
    this.dishMsg = '';
    this.dishError = '';
    this.confirmReset = false;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(view = 'home') {
    this.view = view;
    this._folder = null;
    this.dishMsg = '';
    this.dishError = '';
    this.confirmReset = false;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
    if (view === 'dishes') {
      this._loadDishes();
    }
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.confirmReset = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  async _loadDishes() {
    this.dishesLoading = true;
    this.render();
    const res = await this.cloudSync.fetchCustomDishes();
    this.customDishes = res.dishes || [];
    this.dishesLoading = false;
    this.render();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const username = this.cloudSync.getUsername();
    const scratchFree = !gs.todayFlags.scratchedToday;
    const billsDue = gs.getTotalBillsDue();
    const cardsUnique = gs.getUniqueCardsCount();

    const mealSummary = MEAL_SLOTS.map((slot) => {
      const mp = gs.mealProgress[slot.id];
      if (mp?.skippedByWork) return '🚜';
      if (!mp?.resolved) return slot.icon;
      return mp.won ? '✅' : mp.refunded ? '↺' : '❌';
    }).join(' ');

    if (this.view === 'home') {
      this._folder = null;

      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="phone-statusbar">
            <span>📶 5G · ${gs.clockText}</span>
            <span data-ref="phonePlaytime">⏱️ ${gs.getFormattedPlaytime()}</span>
            <span>G${gs.dayNumber} · v${APP_VERSION} · 🔋94%</span>
          </div>
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Smartphone del Berò · ⏱️ Tempo di gioco: <strong data-ref="phonePlaytimeHeader">${gs.getFormattedPlaytime()}</strong></div>
              <h2 class="modal-title">📱 Le tue App</h2>
              <div class="modal-sub">
                Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Bonus: <strong>+${gs.getPassiveBonusPct()}%</strong>
              </div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>

          <div class="modal-body">
            ${
              gs.isJuventusMatchActive()
                ? `<div class="result-banner juve-schedule">
                    <div class="result-title">⚫⚪ LIVE: JUVENTUS vs ${escapeHtml(gs.juveMatch.opponent)}!</div>
                    <div class="result-quote">Segui il waypoint e vai alla <strong>📺 TV in Camera del Berò</strong> per guardarla!</div>
                  </div>`
                : ''
            }
            ${this._homeGridHtml(mealSummary, { username, scratchFree, billsDue, cardsUnique })}
          </div>
        </div>
      `;
    } else if (this.view.startsWith('folder:')) {
      const folder = PHONE_FOLDERS.find((f) => `folder:${f.id}` === this.view) || PHONE_FOLDERS[0];
      this._folder = folder.id;
      const apps = this._appsRegistry(mealSummary, { username, scratchFree, billsDue, cardsUnique });
      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="phone-statusbar">
            <span>📶 5G · ${gs.clockText}</span>
            <span>⏱️ ${gs.getFormattedPlaytime()}</span>
            <span>G${gs.dayNumber} · 🔋94%</span>
          </div>
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Smartphone del Berò · Cartella</div>
              <h2 class="modal-title">${folder.icon} ${folder.label}</h2>
              <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong></div>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>
          <div class="modal-body">
            <div class="phone-grid phone-folder-grid">
              ${folder.apps.map((id) => this._appTileHtml(apps[id])).join('')}
            </div>
          </div>
        </div>
      `;
    } else if (this.view === 'ledger') {
      const ledger = gs.ledger || {};
      const rows = LEDGER_CATEGORIES.map((cat) => {
        const entry = ledger[cat.id];
        if (!entry || ((entry.spent || 0) === 0 && (entry.won || 0) === 0)) return null;
        const spent = entry.spent || 0;
        const won = entry.won || 0;
        return { ...cat, spent, won, net: won - spent, plays: entry.plays || 0 };
      })
        .filter(Boolean)
        .sort((a, b) => b.net - a.net);

      const best = rows.length > 0 && rows[0].net > 0 ? rows[0] : null;
      const worst = rows.length > 0 && rows[rows.length - 1].net < 0 ? rows[rows.length - 1] : null;
      const totalNet = rows.reduce((acc, r) => acc + r.net, 0);

      const rowsHtml =
        rows.length === 0
          ? `<div class="morning-subcard">Nessun movimento registrato ancora! Gioca ai tavoli, alle slot o su PolpoCoin per compilare il tuo Estratto Conto.</div>`
          : rows
              .map(
                (r) => `
                  <div class="ledger-row">
                    <div class="ledger-row-left">
                      <span class="ledger-icon">${r.icon}</span>
                      <div>
                        <strong>${r.label}</strong>
                        <small>${r.plays} giocate · Puntati ${r.spent.toLocaleString('it-IT')} € · Incassati ${r.won.toLocaleString('it-IT')} €</small>
                      </div>
                    </div>
                    <strong class="ledger-net ${r.net >= 0 ? 'pos' : 'neg'}">
                      ${r.net >= 0 ? '+' : ''}${r.net.toLocaleString('it-IT')} €
                    </strong>
                  </div>
                `
              )
              .join('');

      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Banca della Versilia · Giorno ${gs.dayNumber}</div>
              <h2 class="modal-title">📊 Estratto Conto del Berò</h2>
              <div class="modal-sub">Saldo attuale: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Bilancio giochi: <strong style="color:${totalNet >= 0 ? '#2ed573' : '#ff6b81'}">${totalNet >= 0 ? '+' : ''}${totalNet.toLocaleString('it-IT')} €</strong></div>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>
          <div class="modal-body">
            ${buildNetWorthSvg(gs.netWorthHistory, gs.dayNumber, gs.money)}

            <div class="ledger-highlights">
              <div class="ledger-hl good">
                <span>🟢 Miniera d’Oro</span>
                <strong>${best ? `${best.icon} ${best.label}` : 'Nessuna ancora'}</strong>
                <small>${best ? `+${best.net.toLocaleString('it-IT')} €` : '—'}</small>
              </div>
              <div class="ledger-hl bad">
                <span>🔴 Pozzo Senza Fondo</span>
                <strong>${worst ? `${worst.icon} ${worst.label}` : 'Tutto in attivo!'}</strong>
                <small>${worst ? `${worst.net.toLocaleString('it-IT')} €` : 'Bravo Berò!'}</small>
              </div>
            </div>

            <div class="shop-section-title">📋 Dettaglio per Gioco & Attività</div>
            <div class="ledger-list">${rowsHtml}</div>
          </div>
        </div>
      `;
    } else if (this.view === 'dishes') {
      const listHtml = this.dishesLoading
        ? `<div class="morning-subcard">Caricamento piatti della community...</div>`
        : this.customDishes.length === 0
          ? `<div class="morning-subcard">Nessun piatto custom ancora! Proponi il primo piatto della Friggitora!</div>`
          : this.customDishes
              .map(
                (d) => `
                  <div class="wall-msg">
                    <div class="wall-msg-head">
                      <strong>${escapeHtml(d.icon)} ${escapeHtml(d.name)}</strong>
                      <span>${escapeHtml(d.mealSlot.toUpperCase())} · ${escapeHtml(d.author)}</span>
                    </div>
                    <div class="wall-msg-body">${escapeHtml(d.hint)}</div>
                  </div>
                `
              )
              .join('');

      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Menù Community (Cloudflare D1)</div>
              <h2 class="modal-title">➕ Proponi un Piatto</h2>
              <div class="modal-sub">I piatti proposti dagli amici entrano nelle scommesse di tutti!</div>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>

          <div class="modal-body">
            ${this.dishMsg ? `<div class="result-banner win"><div class="result-quote">${escapeHtml(this.dishMsg)}</div></div>` : ''}
            ${this.dishError ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.dishError)}</div></div>` : ''}

            ${
              username
                ? `
                  <form class="auth-form" data-ref="dishForm">
                    <div class="jeep-actions">
                      <label class="auth-label">
                        <span>Pasto</span>
                        <select name="mealSlot" class="auth-input">
                          <option value="pranzo">🍝 Pranzo</option>
                          <option value="merenda">🥪 Merenda</option>
                          <option value="cena">🍗 Cena</option>
                        </select>
                      </label>
                      <label class="auth-label">
                        <span>Icona</span>
                        <select name="icon" class="auth-input">
                          ${DISH_EMOJIS.map((em) => `<option value="${em}">${em}</option>`).join('')}
                        </select>
                      </label>
                    </div>

                    <label class="auth-label">
                      <span>Nome del Piatto (es. Crostini ai fegatini)</span>
                      <input type="text" name="name" class="auth-input" required minlength="3" maxlength="48" placeholder="Nome del piatto..." />
                    </label>

                    <label class="auth-label">
                      <span>Indizio WhatsApp del Berò (opzionale)</span>
                      <input type="text" name="hint" class="auth-input" maxlength="120" placeholder="es. Profumo di soffritto dal corridoio!" />
                    </label>

                    <button type="submit" class="btn-primary">🍳 Aggiungi al Menù della Friggitora</button>
                  </form>
                `
                : `<button type="button" class="btn-primary" data-app="auth">☁️ Accedi per proporre un piatto</button>`
            }

            <div class="shop-section-title">📜 Piatti proposti dagli amici (${this.customDishes.length})</div>
            <div class="wall-list">${listHtml}</div>
          </div>
        </div>
      `;
    } else if (this.view === 'settings') {
      const cfg = this.settingsManager.settings;
      const scaleBounds = this.isMobile ? UI_SCALE_BOUNDS.mobile : UI_SCALE_BOUNDS.desktop;
      const currentScale = this.settingsManager.getActiveUiScale(this.isMobile);
      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Preferenze & Performance</div>
              <h2 class="modal-title">⚙️ Impostazioni</h2>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>

          <div class="modal-body">
            <div class="shop-item">
              <div class="shop-item-left">
                <span class="shop-icon">${this.sound.muted ? '🔇' : '🔊'}</span>
                <div>
                  <div class="shop-item-title">Audio Generale</div>
                  <div class="shop-item-desc">Sveglia, sfrigolio padelle, WhatsApp e jingle</div>
                </div>
              </div>
              <button type="button" class="shop-buy-btn" data-action="toggle-mute">
                ${this.sound.muted ? 'Attiva' : 'Muta'}
              </button>
            </div>

            <div class="shop-item">
              <div class="shop-item-left">
                <span class="shop-icon">📻</span>
                <div>
                  <div class="shop-item-title">Musica & Radio di Sottofondo</div>
                  <div class="shop-item-desc">${escapeHtml(this.sound.getRadioInfo().station?.name || "Radio Anni '30")}</div>
                </div>
              </div>
              <button type="button" class="shop-buy-btn" data-action="toggle-music" ${this.sound.muted ? 'disabled' : ''}>
                ${this.sound.musicEnabled ? 'Spegni' : 'Accendi'}
              </button>
            </div>

            <div class="settings-box">
              <div class="stake-header">
                <span>🎵 Volume Musica / Radio</span>
                <strong data-ref="musicVolLabel">${Math.round((this.sound.musicVolume ?? 0.7) * 100)}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value="${this.sound.musicVolume ?? 0.7}"
                class="sens-slider"
                data-ref="musicVolSlider"
                ${this.sound.muted || !this.sound.musicEnabled ? 'disabled' : ''}
              />
            </div>

            <div class="shop-item">
              <div class="shop-item-left">
                <span class="shop-icon">🗺️</span>
                <div>
                  <div class="shop-item-title">Radar 2D stile GTA</div>
                  <div class="shop-item-desc">Minimappa circolare con Camera, Cucina, Garage & fughe</div>
                </div>
              </div>
              <button type="button" class="shop-buy-btn" data-action="toggle-radar">
                ${cfg.showRadar ? 'Nascondi' : 'Mostra'}
              </button>
            </div>

            ${
              gs.hasAcHeater
                ? `<div class="shop-item">
                    <div class="shop-item-left">
                      <span class="shop-icon">${gs.isAcHeaterActive() ? '🌡️' : '❄️'}</span>
                      <div>
                        <div class="shop-item-title">Condizionatore Camera 32°C (24/7)</div>
                        <div class="shop-item-desc">${
                          gs.isAcHeaterActive()
                            ? 'Acceso 24/7: 32°C fissi e +10% addizionale (oltre cap 75%) su tutto in Camera!'
                            : 'Spento: accendilo per 32°C fissi e +10% su gaming, Juve, console e schedina!'
                        }</div>
                      </div>
                    </div>
                    <button type="button" class="shop-buy-btn ${gs.isAcHeaterActive() ? '' : 'trophy'}" data-action="toggle-ac">
                      ${gs.isAcHeaterActive() ? 'Spegni' : '🔥 32°C'}
                    </button>
                  </div>`
                : ''
            }

            ${
              this.isMobile
                ? `<div class="shop-item">
                    <div class="shop-item-left">
                      <span class="shop-icon">📱</span>
                      <div>
                        <div class="shop-item-title">HUD Mobile Compatta</div>
                        <div class="shop-item-desc">Riduce Da Fare, Quest e Discord in pillole apribili per lasciare libera la visuale 3D</div>
                      </div>
                    </div>
                    <button type="button" class="shop-buy-btn" data-action="toggle-compact-hud">
                      ${cfg.mobileCompactHud ? 'Attiva ✓' : 'Espansa'}
                    </button>
                  </div>`
                : ''
            }

            <div class="settings-box">
              <div class="stake-header">
                <span>🔍 ${this.isMobile ? 'Dimensione UI Telefono' : 'Dimensione UI PC'}</span>
                <strong data-ref="uiScaleLabel">${Math.round(currentScale * 100)}%</strong>
              </div>
              <input
                type="range"
                min="${scaleBounds.min}"
                max="${scaleBounds.max}"
                step="0.05"
                value="${currentScale}"
                class="sens-slider"
                data-ref="uiScaleSlider"
              />
              <div class="stake-row">
                ${scaleBounds.presets
                  .map(
                    (val) =>
                      `<button type="button" class="stake-btn ${Math.abs(currentScale - val) < 0.03 ? 'active' : ''}" data-action="ui-scale" data-val="${val}">${Math.round(val * 100)}%</button>`
                  )
                  .join('')}
              </div>
            </div>

            <div class="settings-box">
              <div class="stake-header">
                <span>🎯 Sensibilità Visuale Touch</span>
                <strong data-ref="sensLabel">${cfg.touchSensitivity.toFixed(1)}x</strong>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.0"
                step="0.1"
                value="${cfg.touchSensitivity}"
                class="sens-slider"
                data-ref="sensSlider"
              />
            </div>

            <div class="settings-box">
              <div class="shop-item-title">👥 Stanza Condivisa (Multiplayer Hub)</div>
              <div class="shop-item-desc" style="margin-bottom:8px">
                Vedi gli altri amici online camminare in casa in tempo reale (ognuno mantiene il proprio saldo, giorno e menù).
              </div>
              <div class="stake-row">
                <button type="button" class="stake-btn ${cfg.multiplayerMode === 'all' ? 'active' : ''}" data-action="mp-mode" data-val="all">👥 Ovunque</button>
                <button type="button" class="stake-btn ${cfg.multiplayerMode === 'common' ? 'active' : ''}" data-action="mp-mode" data-val="common">🏠 Aree Comuni</button>
                <button type="button" class="stake-btn ${cfg.multiplayerMode === 'off' ? 'active' : ''}" data-action="mp-mode" data-val="off">🔒 Solo</button>
              </div>
            </div>

            <div class="settings-box">
              <div class="shop-item-title">⚡ Qualità Grafica 3D</div>
              <div class="shop-item-desc" style="margin-bottom:8px">
                "Risparmio Batteria" disattiva ombre dinamiche e abbassa la risoluzione per 60 FPS fissi su ogni telefono.
              </div>
              <div class="jeep-actions">
                <button type="button" class="stake-btn ${cfg.graphicsQuality === 'high' ? 'active' : ''}" data-action="quality" data-val="high">✨ Alta Qualità</button>
                <button type="button" class="stake-btn ${cfg.graphicsQuality === 'battery' ? 'active' : ''}" data-action="quality" data-val="battery">🔋 Risparmio Batteria</button>
              </div>
            </div>

            <div class="shop-item">
              <div class="shop-item-left">
                <span class="shop-icon">📜</span>
                <div>
                  <div class="shop-item-title">Versione & Changelog <span class="shop-bonus">v${APP_VERSION}</span></div>
                  <div class="shop-item-desc">Scopri tutte le novità aggiunte dalla v0.1.0 ad oggi</div>
                </div>
              </div>
              <button type="button" class="shop-buy-btn" data-action="open-changelog">
                Apri
              </button>
            </div>

            <div class="settings-box settings-danger-box">
              <div class="shop-item-title">🗑️ Ricomincia da Capo</div>
              <div class="shop-item-desc">
                Azzera saldo, giorno, Jeep, console, trofei e obiettivi per ripartire dal Giorno 1 con 150 €${username ? ` (aggiorna anche il salvataggio cloud ${escapeHtml(username)})` : ''}.
              </div>
              ${
                this.confirmReset
                  ? `
                    <div class="danger-warn-text">⚠️ Sei sicuro? Tutti i progressi attuali verranno azzerati!</div>
                    <div class="jeep-actions">
                      <button type="button" class="stake-btn" data-action="cancel-reset">Annulla</button>
                      <button type="button" class="btn-danger strong" data-action="confirm-reset">🗑️ Sì, resetta tutto</button>
                    </div>
                  `
                  : `<button type="button" class="btn-danger" data-action="ask-reset">🔄 Resetta e Ricomincia</button>`
              }
            </div>

            <button type="button" class="btn-primary" data-action="close">Fatto</button>
          </div>
        </div>
      `;
    }

    this._bindEvents();
  }

  /** Tutte le app del telefono: icona, nome, riga sotto e badge (calcolati dallo stato). */
  _appsRegistry(mealSummary, { username, scratchFree, billsDue, cardsUnique }) {
    const gs = this.gameState;
    const radioName = gs.hasRadio ? this.sound.getRadioInfo().station?.name?.slice(0, 14) || 'Sintonizza' : 'MP3 & Live';
    const chapterPrize = gs.hasClaimableChapter() || gs.hasClaimableRecipeMilestone();
    return {
      menu: { id: 'menu', icon: '🍝', label: 'Menù', sub: mealSummary },
      scratch: { id: 'scratch', icon: '🎟️', label: 'Gratta', sub: scratchFree ? '1 oggi!' : 'Usato ✓', badge: scratchFree ? 'GRATIS' : '' },
      sleep: { id: 'sleep', icon: '🌙', label: 'Dormi', sub: `Vai a G${gs.dayNumber + 1}` },
      casino: { id: 'casino', icon: '🎡', label: 'Roulette', sub: 'Rosso, Nero, Verde' },
      blackjack: { id: 'blackjack', icon: '🃏', label: 'Blackjack', sub: 'Sfida la Friggitora' },
      poker: { id: 'poker', icon: '♠️', label: 'Poker', sub: 'BeròStars 6-Max' },
      pc: { id: 'pc', icon: '🎮', label: 'PC & Console', sub: 'Giochi, Discord, PEC' },
      shop: { id: 'shop', icon: '🛋️', label: 'Negozio', sub: 'Jeep & Upgrade' },
      wardrobe: { id: 'wardrobe', icon: '👔', label: 'Stile', sub: gs.hasWardrobe ? 'Avatar & Pet 3D' : 'Serve Armadio', badge: gs.hasWardrobe ? '' : 'SHOP', soft: true },
      garage: { id: 'garage', icon: '🚙', label: 'Garage', sub: gs.isJeepAtMechanic() ? `🔧 Officina ${gs.jeep.mechanicDaysLeft}g` : gs.jeep.owned ? 'Tuning 3D' : 'Jeep Avenger' },
      versilia: { id: 'versilia', icon: '🗺️', label: 'Versilia', sub: 'IP · Officina · VIP', badge: gs.canPlayPolpoInvitational() ? 'TORNEO!' : '' },
      polpo: { id: 'polpo', icon: '🐙', label: 'PolpoCoin', sub: `${gs.polpo.price} €` },
      bills: { id: 'bills', icon: '🧾', label: 'Spese & VIP', sub: billsDue > 0 ? `${billsDue} €` : 'Gourmet & Vacanze', badge: billsDue > 0 ? 'PAGA!' : '', warn: billsDue > 0 },
      ledger: { id: 'ledger', icon: '📊', label: 'Estratto', sub: 'Grafico & P/L' },
      tv: { id: 'tv', icon: '📺', label: 'TV & TG', sub: 'PolpoCoin & Schedina' },
      radio: { id: 'radio', icon: '📻', label: 'Radio', sub: escapeHtml(radioName), badge: gs.hasRadio ? '' : 'NEW', soft: true },
      cards: { id: 'cards', icon: '🃏', label: 'Carte', sub: `Album ${cardsUnique}/16` },
      career: { id: 'career', icon: '🌟', label: 'Carriera', sub: `Cap.${gs.getCurrentChapter().num} · NPC · Ricette`, badge: chapterPrize ? 'PREMIO!' : '' },
      social: { id: 'social', icon: '🏆', label: 'Amici & Sfide', sub: 'Classifica & Sfide', badge: gs.hasClaimableWeeklyChallenge() ? 'SFIDA!' : '' },
      dishes: { id: 'dishes', icon: '➕', label: 'Piatti', sub: 'Proponi Menù' },
      auth: { id: 'auth', icon: '☁️', label: 'Cloud', sub: username ? escapeHtml(username) : 'Accedi' },
      settings: { id: 'settings', icon: '⚙️', label: 'Opzioni', sub: 'UI, Audio & Reset' },
    };
  }

  _appTileHtml(app) {
    if (!app) return '';
    return `
      <button type="button" class="phone-app ${app.badge ? 'has-badge' : ''}" data-app="${app.id}">
        ${app.badge ? `<span class="app-badge ${app.warn ? 'warn' : ''}">${app.badge}</span>` : ''}
        <span class="phone-app-icon">${app.icon}</span>
        <strong>${app.label}</strong>
        <small>${app.sub}</small>
      </button>`;
  }

  /** Home: tre app rapide in alto e il resto raccolto in cartelle. */
  _homeGridHtml(mealSummary, info) {
    const apps = this._appsRegistry(mealSummary, info);
    const folderTile = (f) => {
      const inside = f.apps.map((id) => apps[id]).filter(Boolean);
      // Sulle cartelle solo gli avvisi che chiedono di fare qualcosa (non SHOP/NEW).
      const badged = inside.find((a) => a.badge && !a.soft);
      return `
        <button type="button" class="phone-app phone-folder ${badged ? 'has-badge' : ''}" data-folder="${f.id}">
          ${badged ? `<span class="app-badge ${badged.warn ? 'warn' : ''}">${badged.badge}</span>` : ''}
          <span class="phone-folder-icons">${inside.map((a) => `<span>${a.icon}</span>`).join('')}</span>
          <strong>${f.icon} ${f.label}</strong>
          <small>${badged ? `${badged.label}: ${badged.sub}` : f.hint}</small>
        </button>`;
    };
    return `
      <div class="phone-grid phone-quick-row">
        ${PHONE_QUICK_APPS.map((id) => this._appTileHtml(apps[id])).join('')}
      </div>
      <div class="phone-grid">
        ${PHONE_FOLDERS.map(folderTile).join('')}
      </div>
    `;
  }

  _bindEvents() {
    this.root.querySelector('[data-action="close"]')?.addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="back"]')?.addEventListener('click', () => {
      // Dalle app interne si torna alla cartella da cui si è entrati, dalla cartella alla home.
      this.view = !this.view.startsWith('folder:') && this._folder ? `folder:${this._folder}` : 'home';
      this.confirmReset = false;
      this.render();
    });
    this.root.querySelectorAll('[data-folder]').forEach((btn) =>
      btn.addEventListener('click', () => {
        this.view = `folder:${btn.dataset.folder}`;
        this.render();
      })
    );

    this.root.querySelectorAll('[data-app]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const app = btn.dataset.app;
        if (app === 'dishes') {
          if (this.gameState.isJuventusMatchActive?.()) {
            this.gameState.notifyJuveBlock?.();
            return;
          }
          this.view = 'dishes';
          this.render();
          this._loadDishes();
          return;
        }
        if (app === 'ledger') {
          this.view = 'ledger';
          this.render();
          return;
        }
        if (app === 'settings') {
          this.view = 'settings';
          this.render();
          return;
        }
        this.isOpen = false;
        this.root.classList.add('hidden');
        this.callbacks.onOpenApp?.(app);
      });
    });

    this.root.querySelector('[data-action="toggle-mute"]')?.addEventListener('click', () => {
      this.sound.toggleMute();
      this.render();
    });

    this.root.querySelector('[data-action="toggle-music"]')?.addEventListener('click', () => {
      this.sound.toggleMusic();
      this.render();
    });

    this.root.querySelector('[data-action="toggle-radar"]')?.addEventListener('click', () => {
      this.settingsManager.setShowRadar(!this.settingsManager.settings.showRadar);
      this.sound.playClick();
      this.render();
    });

    this.root.querySelector('[data-action="toggle-compact-hud"]')?.addEventListener('click', () => {
      this.settingsManager.setMobileCompactHud(!this.settingsManager.settings.mobileCompactHud);
      this.sound.playClick();
      this.render();
    });

    this.root.querySelector('[data-action="toggle-ac"]')?.addEventListener('click', () => {
      this.gameState.toggleAcHeater();
      this.render();
    });

    this.root.querySelector('[data-action="open-changelog"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.confirmReset = false;
      this.root.classList.add('hidden');
      this.callbacks.onOpenChangelog?.();
    });

    this.root.querySelector('[data-action="ask-reset"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.confirmReset = true;
      this.render();
    });

    this.root.querySelector('[data-action="cancel-reset"]')?.addEventListener('click', () => {
      this.sound.playClick();
      this.confirmReset = false;
      this.render();
    });

    this.root.querySelector('[data-action="confirm-reset"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.confirmReset = false;
      this.root.classList.add('hidden');
      this.callbacks.onResetProgress?.();
    });

    this.root.querySelectorAll('[data-action="mp-mode"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.settingsManager.setMultiplayerMode(btn.dataset.val);
        this.sound.playClick();
        this.render();
      });
    });

    this.root.querySelectorAll('[data-action="quality"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.settingsManager.setGraphicsQuality(btn.dataset.val);
        this.render();
      });
    });

    this.root.querySelectorAll('[data-action="ui-scale"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.settingsManager.setUiScale(Number(btn.dataset.val), this.isMobile);
        this.sound.playClick();
        this.render();
      });
    });

    const musicVolSlider = this.root.querySelector('[data-ref="musicVolSlider"]');
    if (musicVolSlider) {
      musicVolSlider.addEventListener('input', () => {
        const v = Number(musicVolSlider.value);
        this.sound.setMusicVolume(v);
        const lbl = this.root.querySelector('[data-ref="musicVolLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
    }

    const uiSlider = this.root.querySelector('[data-ref="uiScaleSlider"]');
    if (uiSlider) {
      uiSlider.addEventListener('input', () => {
        const v = Number(uiSlider.value);
        this.settingsManager.setUiScale(v, this.isMobile);
        const lbl = this.root.querySelector('[data-ref="uiScaleLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
    }

    const slider = this.root.querySelector('[data-ref="sensSlider"]');
    if (slider) {
      slider.addEventListener('input', () => {
        this.settingsManager.setTouchSensitivity(Number(slider.value));
        const strong = this.root.querySelector('[data-ref="sensLabel"]');
        if (strong) strong.textContent = `${Number(slider.value).toFixed(1)}x`;
      });
    }

    const dishForm = this.root.querySelector('[data-ref="dishForm"]');
    if (dishForm) {
      dishForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(dishForm);
        const res = await this.cloudSync.submitCustomDish({
          mealSlot: String(fd.get('mealSlot') || 'pranzo'),
          icon: String(fd.get('icon') || '🍽️'),
          name: String(fd.get('name') || '').trim(),
          tag: 'Amici',
          hint: String(fd.get('hint') || '').trim(),
        });
        if (!res.ok) {
          this.dishError = res.error;
          this.dishMsg = '';
          this.render();
          return;
        }
        this.dishError = '';
        this.dishMsg = `Aggiunto "${res.dish.name}"! La Friggitora potrà prepararlo nei prossimi menù!`;
        this.gameState.emitSound('win');
        await this._loadDishes();
        this.callbacks.onDishesUpdated?.(this.customDishes);
      });
    }
  }

  updatePlaytimeDisplay() {
    if (!this.isOpen || !this.root) return;
    const formatted = this.gameState.getFormattedPlaytime();
    const statusEl = this.root.querySelector('[data-ref="phonePlaytime"]');
    if (statusEl) statusEl.textContent = `⏱️ ${formatted}`;
    const headerEl = this.root.querySelector('[data-ref="phonePlaytimeHeader"]');
    if (headerEl) headerEl.textContent = formatted;
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

import { BERO_CARDS } from '../game/CardCatalog.js';
import { MEAL_SLOTS, TOTAL_CATALOG_DISHES } from '../game/data/menuCatalog.js';
import { version as APP_VERSION } from '../../package.json'; // v5.91.0: non tira dentro tutto il Changelog
import { LEDGER_CATEGORIES } from '../game/RecordsCatalog.js';
import { UI_SCALE_BOUNDS } from '../core/SettingsManager.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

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
        <strong style="color:${color}">Max: ${formatNum(maxV)} €</strong>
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

// Home dello Smartphone (v5.18.0): app principali in alto e poche cartelle sotto.
// 'serra' (v5.46.0) compare solo da Capo della Serra.
const PHONE_ROOT_APPS = ['dream', 'serra', 'empire', 'spa', 'moon', 'juveClub', 'menu', 'calls', 'scratch', 'sleep', 'shop', 'wardrobe', 'polpo', 'bills', 'cards', 'vip'];
const PHONE_FOLDERS = [
  { id: 'places', icon: '🗺️', label: 'Luoghi', hint: 'IP, Officina, Vacanze', apps: ['ip', 'mechanic', 'vacations'] },
  { id: 'career', icon: '🌟', label: 'Carriera', hint: 'Capitoli, Ricettario, NPC, Eventi', apps: ['chapters', 'recipes', 'npcs', 'events', 'social', 'ledger'] },
  { id: 'fun', icon: '📺', label: 'Svago', hint: 'TV & Radio', apps: ['tv', 'radio'] },
  { id: 'system', icon: '⚙️', label: 'Sistema', hint: 'Cloud, Nome & Opzioni', apps: ['auth', 'rename', 'settings', 'dev'] },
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
    this.view = 'home'; // 'home' | 'folder:<id>' | 'ledger' | 'settings'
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
    this.confirmReset = false;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.confirmReset = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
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
                Saldo: <strong>${formatNum(gs.money)} €</strong> · Bonus: <strong>+${gs.getPassiveBonusPct()}%</strong>
              </div>
            </div>
            <div class="phone-head-btns">
              ${this._oggiRoundHtml()}
              <button type="button" class="modal-close" data-action="close">✕</button>
            </div>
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
              <div class="modal-sub">Saldo: <strong>${formatNum(gs.money)} €</strong></div>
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
                        <small>${r.plays} giocate · Puntati ${formatNum(r.spent)} € · Incassati ${formatNum(r.won)} €</small>
                      </div>
                    </div>
                    <strong class="ledger-net ${r.net >= 0 ? 'pos' : 'neg'}">
                      ${r.net >= 0 ? '+' : ''}${formatNum(r.net)} €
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
              <div class="modal-sub">Saldo attuale: <strong>${formatNum(gs.money)} €</strong> · Bilancio giochi: <strong style="color:${totalNet >= 0 ? '#2ed573' : '#ff6b81'}">${totalNet >= 0 ? '+' : ''}${formatNum(totalNet)} €</strong></div>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>
          <div class="modal-body">
            ${buildNetWorthSvg(gs.netWorthHistory, gs.dayNumber, gs.money)}

            <div class="morning-subcard">🔥 Serie di vittorie di fila: adesso <strong>${gs.getWinStreak?.() || 0}</strong> · la tua migliore <strong>${gs.bestWinStreak || 0}</strong></div>

            <div class="ledger-highlights">
              <div class="ledger-hl good">
                <span>🟢 Miniera d’Oro</span>
                <strong>${best ? `${best.icon} ${best.label}` : 'Nessuna ancora'}</strong>
                <small>${best ? `+${formatNum(best.net)} €` : '—'}</small>
              </div>
              <div class="ledger-hl bad">
                <span>🔴 Pozzo Senza Fondo</span>
                <strong>${worst ? `${worst.icon} ${worst.label}` : 'Tutto in attivo!'}</strong>
                <small>${worst ? `${formatNum(worst.net)} €` : 'Bravo Berò!'}</small>
              </div>
            </div>

            <div class="shop-section-title">📋 Dettaglio per Gioco & Attività</div>
            <div class="ledger-list">${rowsHtml}</div>
          </div>
        </div>
      `;
    } else if (this.view === 'calls') {
      const k = gs.getKitchenFaultStatus();
      const contacts = gs.getPhoneContacts();
      const reply = this._callReply;
      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Telefono · ⏰ ${gs.clockText}</div>
              <h2 class="modal-title">📞 Rubrica</h2>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>
          <div class="modal-body">
            ${
              k.broken
                ? `<div class="result-banner loss">
                    <div class="result-title">🔧 Cucina della Friggitora rotta</div>
                    <div class="result-quote">${
                      k.here
                        ? `Il Sandro è arrivato in Cucina: vai a parlarci e pagalo (${formatNum(k.price)} €).`
                        : k.arriving
                          ? 'Il Sandro dice che sta arrivando…'
                          : `Chiama il Sandro finché non viene davvero. Chiamate: <strong>${k.calls}/${k.needed}</strong>${k.waitMin > 0 && k.calls > 0 ? ` · richiamalo tra ${k.waitMin} min` : ''}`
                    }</div>
                  </div>`
                : ''
            }
            ${
              reply
                ? `<div class="phone-call-reply"><span class="phone-call-who">${escapeHtml(reply.icon)} ${escapeHtml(reply.name)}</span>${escapeHtml(reply.text)}</div>`
                : ''
            }
            <div class="shop-list">
              ${contacts
                .map(
                  (c) => `
                <div class="shop-item ${c.urgent ? 'phone-contact-urgent' : ''}">
                  <div class="shop-item-left">
                    <span class="shop-icon">${c.icon}</span>
                    <div>
                      <div class="shop-item-title">${escapeHtml(c.name)} ${c.level > 0 ? `<span class="shop-bonus">Lv.${c.level}</span>` : ''}</div>
                      <div class="shop-item-desc">${escapeHtml(c.role || '')}</div>
                    </div>
                  </div>
                  <button type="button" class="shop-buy-btn ${c.urgent ? 'trophy' : ''}" data-call="${c.id}" ${c.calledToday ? 'disabled' : ''}>${c.calledToday ? 'Sentito ✓' : '📞 Chiama'}</button>
                </div>`
                )
                .join('')}
            </div>
            <small class="phone-rename-rule">Ogni chiamata dura qualche minuto. Gli amici compaiono in Rubrica dopo che li hai conosciuti.</small>
          </div>
        </div>`;
    } else if (this.view === 'rename') {
      const current = this.cloudSync.getUsername();
      const isAdmin = this.cloudSync.isAdmin?.();
      this.root.innerHTML = `
        <div class="modal-sheet phone-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Sistema · Account</div>
              <h2 class="modal-title">✏️ Cambia nome</h2>
            </div>
            <button type="button" class="modal-close" data-action="back">←</button>
          </div>
          <div class="modal-body">
            ${
              !current
                ? `<div class="morning-subcard">Per avere un nome serve un account: entra o registrati da <strong>☁️ Cloud</strong>.</div>
                   <button type="button" class="btn-primary" data-app="auth">☁️ Vai al Cloud</button>`
                : isAdmin
                  ? `<div class="morning-subcard">L’account admin non può cambiare nome.</div>`
                  : `<div class="morning-subcard">
                       Ora ti chiami <strong>${escapeHtml(current)}</strong>. Puoi cambiarlo quando vuoi: il nome nuovo appare subito in Classifica, Record, Bacheca e sopra il tuo avatar.
                       <br><small>⚠️ Da adesso entri con il nome nuovo (la password resta la stessa).</small>
                     </div>
                     <input type="text" class="phone-rename-input" data-ref="renameInput" maxlength="20" value="${escapeHtml(current)}" autocomplete="off" spellcheck="false" />
                     <small class="phone-rename-rule">3-20 caratteri: lettere, numeri, punto, trattino e trattino basso.</small>
                     <button type="button" class="btn-primary" data-action="do-rename">✏️ Cambia nome</button>`
            }
          </div>
        </div>`;
    } else if (this.view === 'settings') {
      const cfg = this.settingsManager.settings;
      const scaleBounds = this.isMobile ? UI_SCALE_BOUNDS.mobile : UI_SCALE_BOUNDS.desktop;
      const currentScale = this.settingsManager.getActiveUiScale(this.isMobile);
      const disp = this.callbacks.getDisplayState?.() || {
        isFullscreen: false,
        isStandalone: false,
        fullscreenSupported: true,
        isIos: false,
        orientation: 'landscape',
        orientationMode: cfg.orientationMode || 'auto',
      };
      const curOrientMode = cfg.orientationMode || 'auto';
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
                step="${this.isMobile ? '0.05' : '0.01'}"
                value="${this.sound.musicVolume ?? 0.7}"
                class="sens-slider"
                data-ref="musicVolSlider"
                ${this.sound.muted || !this.sound.musicEnabled ? 'disabled' : ''}
              />
            </div>

            <div class="settings-box">
              <div class="stake-header">
                <span>👥 Volume suoni degli altri giocatori</span>
                <strong data-ref="othersVolLabel">${Math.round((this.sound.othersVolume ?? 0.3) * 100)}%</strong>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value="${this.sound.othersVolume ?? 0.3}"
                class="sens-slider"
                data-ref="othersVolSlider"
                ${this.sound.muted ? 'disabled' : ''}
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

            <div class="shop-item">
              <div class="shop-item-left">
                <span class="shop-icon">⛶</span>
                <div>
                  <div class="shop-item-title">Schermo Intero (Full Screen)</div>
                  <div class="shop-item-desc">${
                    disp.isFullscreen
                      ? 'Attivo: barra indirizzi e barre di sistema nascoste'
                      : disp.isIos && !disp.isStandalone
                        ? 'Su iPhone/iPad usa Condividi → «Aggiungi alla Home» per togliere le barre'
                        : 'Nasconde le barre del browser su PC e smartphone per il massimo spazio di gioco'
                  }</div>
                </div>
              </div>
              <button type="button" class="shop-buy-btn ${disp.isFullscreen ? 'trophy' : ''}" data-action="toggle-fullscreen">
                ${disp.isFullscreen ? 'Esci' : 'Attiva'}
              </button>
            </div>

            ${
              this.isMobile
                ? `<div class="settings-box">
                    <div class="stake-header">
                      <span>📱 Orientamento Schermo</span>
                      <strong>${curOrientMode === 'landscape' ? 'Orizzontale' : curOrientMode === 'portrait' ? 'Verticale' : `Auto (${disp.orientation === 'landscape' ? 'Orizz.' : 'Vert.'})`}</strong>
                    </div>
                    <div class="stake-row">
                      <button type="button" class="stake-btn ${curOrientMode === 'auto' ? 'active' : ''}" data-action="orientation-mode" data-val="auto">🔄 Auto</button>
                      <button type="button" class="stake-btn ${curOrientMode === 'portrait' ? 'active' : ''}" data-action="orientation-mode" data-val="portrait">📱 Verticale</button>
                      <button type="button" class="stake-btn ${curOrientMode === 'landscape' ? 'active' : ''}" data-action="orientation-mode" data-val="landscape">📺 Orizzontale</button>
                    </div>
                    <div class="shop-item-desc" style="margin-top:6px">Verticale e Orizzontale attivano anche il Full Screen per nascondere barra superiore e inferiore.</div>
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
              <div class="shop-item-title">🦘 Doppio Salto</div>
              <div class="shop-item-desc" style="margin-bottom:8px">
                ${(this.gameState.ascensionLevel || 0) >= 1
                  ? 'Premi di nuovo Salta a mezz’aria per un secondo salto. Spegnilo se ti scappa.'
                  : '🔒 Si sblocca con l’Ascensione 🔱 I: premi di nuovo Salta a mezz’aria per un secondo salto.'}
              </div>
              <div class="stake-row">
                <button type="button" class="stake-btn ${cfg.doubleJump !== false ? 'active' : ''}" data-action="double-jump" data-val="on">✅ Attivo</button>
                <button type="button" class="stake-btn ${cfg.doubleJump === false ? 'active' : ''}" data-action="double-jump" data-val="off">🚫 Spento</button>
              </div>
            </div>

            <div class="settings-box">
              <div class="shop-item-title">🎉 Animazioni delle Vincite</div>
              <div class="shop-item-desc" style="margin-bottom:8px">
                Feste a livelli (Grande, Enorme, Leggendaria). "Leggere" lascia solo la cifra che vola al Saldo e il suono.
              </div>
              <div class="stake-row">
                <button type="button" class="stake-btn ${(cfg.winFx || 'full') === 'full' ? 'active' : ''}" data-action="winfx-mode" data-val="full">🎆 Complete</button>
                <button type="button" class="stake-btn ${cfg.winFx === 'light' ? 'active' : ''}" data-action="winfx-mode" data-val="light">✨ Leggere</button>
                <button type="button" class="stake-btn ${cfg.winFx === 'off' ? 'active' : ''}" data-action="winfx-mode" data-val="off">🚫 Spente</button>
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
    const vipOpen = gs.isVipLoungeUnlocked();
    return {
      oggi: (() => {
        const cal = gs.getCalendarStatus?.();
        const dc = gs.getDailyChallenges?.();
        const done = dc ? dc.list.filter((c) => c.done).length : 0;
        return { id: 'oggi', icon: '📅', label: 'Oggi', sub: cal?.canClaim ? 'Premio pronto!' : `Sfide ${done}/3`, badge: cal?.canClaim ? '🎁' : '' };
      })(),
      menu: { id: 'menu', icon: '🍝', label: 'Menù', sub: mealSummary },
      // v5.85.0: 📞 Rubrica, per chiamare gli NPC (il Sandro quando si rompe la cucina)
      calls: (() => {
        const k = gs.getKitchenFaultStatus?.();
        const sub = k?.broken ? (k.here ? 'Sandro in Cucina!' : `Sandro ${k.calls}/${k.needed}`) : 'Chiama gli amici';
        return { id: 'calls', icon: '📞', label: 'Rubrica', sub, badge: k?.broken ? (k.here ? 'PAGA' : '🔧') : '', warn: Boolean(k?.broken) };
      })(),
      scratch: { id: 'scratch', icon: '🎟️', label: 'Gratta', sub: scratchFree ? '1 oggi!' : 'Usato ✓', badge: scratchFree ? 'GRATIS' : '' },
      sleep: { id: 'sleep', icon: '🌙', label: 'Dormi', sub: `Vai a G${gs.dayNumber + 1}` },
      shop: { id: 'shop', icon: '🛋️', label: 'Negozio', sub: 'Upgrade & Spesa' },
      wardrobe: { id: 'wardrobe', icon: '👔', label: 'Armadio', sub: gs.hasWardrobe ? 'Avatar & Pet 3D' : 'Serve Armadio', badge: gs.hasWardrobe ? '' : 'SHOP', soft: true },
      polpo: { id: 'polpo', icon: '🐙', label: 'PolpoCoin', sub: `${formatNum(gs.polpo.price)} €` },
      bills: { id: 'bills', icon: '🧾', label: 'Bollette', sub: billsDue > 0 ? `${formatNum(billsDue)} €` : 'Tutto pagato ✓', badge: billsDue > 0 ? 'PAGA!' : '', warn: billsDue > 0 },
      cards: { id: 'cards', icon: '🃏', label: 'Carte', sub: `Album ${cardsUnique}/${BERO_CARDS.length}`, badge: gs.getNewCardSets?.().length ? 'NUOVA' : '' },
      vip: vipOpen
        ? { id: 'vip', icon: '🎰', label: 'Sala VIP', sub: gs.hasGroupRoundToday() ? '🍻 Piatti ×2 oggi' : 'Ruota, Titoli, Giro', badge: gs.canPlayPolpoInvitational() ? 'TORNEO!' : '' }
        : { id: 'vip', icon: '🔒', label: 'Sala VIP', sub: 'Cap.3 + Jeep', locked: true },
      ip: { id: 'ip', icon: '⛽', label: 'IP da Marika', sub: 'Benzina & Gratta d’Oro' },
      mechanic: { id: 'mechanic', icon: '🔧', label: 'Officina', sub: gs.isJeepAtMechanic() ? `Jeep: ${gs.jeep.mechanicDaysLeft}g` : 'Riparazioni Jeep' },
      vacations: { id: 'vacations', icon: '✈️', label: 'Vacanze', sub: gs.todayFlags.dayTripDone ? 'Gita fatta ✓' : 'Gite & Viaggi' },
      chapters: { id: 'chapters', icon: '📜', label: 'Capitoli', sub: `Cap.${(gs.getChapterStatuses().find((c) => !c.claimed) || { num: 5 }).num} · Prestigio`, badge: gs.hasClaimableChapter() ? 'PREMIO!' : '' },
      recipes: { id: 'recipes', icon: '📖', label: 'Ricettario', sub: `${TOTAL_CATALOG_DISHES} piatti`, badge: gs.hasClaimableRecipeMilestone() ? 'PREMIO!' : '' },
      npcs: { id: 'npcs', icon: '🤝', label: 'NPC', sub: 'Livelli & scambi', badge: gs.getFriendTrade?.() ? 'SCAMBIO' : '' },
      events: { id: 'events', icon: '📅', label: 'Eventi', sub: `Giorno ${((Math.max(1, gs.dayNumber) - 1) % 28) + 1} di 28`, badge: gs.calendarEvent ? 'OGGI' : '', soft: true },
      social: { id: 'social', icon: '🏆', label: 'Amici & Sfide', sub: 'Classifica & Sfide', badge: gs.hasClaimableWeeklyChallenge() ? 'SFIDA!' : '' },
      ledger: { id: 'ledger', icon: '📊', label: 'Estratto', sub: 'Grafico & P/L' },
      tv: (() => {
        // v5.86.0: prossima partita della Juve sotto l'icona della TV
        const next = gs.getJuveSchedule?.(7)?.find((m) => !m.played);
        const sub = next ? `Juve ${next.inDays === 0 ? 'oggi' : next.inDays === 1 ? 'domani' : next.weekday.slice(0, 3)} ${next.kickoffLabel}` : 'PolpoCoin & Schedina';
        return { id: 'tv', icon: '📺', label: 'TV & TG', sub, badge: next?.friendly ? '🎁' : '', soft: true };
      })(),
      radio: { id: 'radio', icon: '📻', label: 'Radio', sub: escapeHtml(radioName), badge: gs.hasRadio ? '' : 'NEW', soft: true },
      auth: { id: 'auth', icon: '☁️', label: 'Cloud', sub: username ? escapeHtml(username) : 'Accedi' },
      rename: { id: 'rename', icon: '✏️', label: 'Nome', sub: username ? 'Cambia nome' : 'Serve l’account' },
      settings: { id: 'settings', icon: '⚙️', label: 'Opzioni', sub: 'UI, Audio & Reset' },
      // Contenuti in sviluppo (v5.35.0): solo con il flag dev dal pannello admin.
      dev: gs.devMode ? { id: 'dev', icon: '🧪', label: 'Dev', sub: 'Contenuti in arrivo', soft: true } : null,
      // v5.59.0: la Juventus del Berò (da Capo della Serra)
      juveClub: gs.isJuveClubUnlocked?.() ? (() => {
        const j = gs.getJuveClubStatus();
        return { id: 'juveClub', icon: '⚫', label: 'Juventus', sub: `${j.role.icon} ${j.stake}%`, badge: j.canSign ? 'MERCATO' : '' };
      })() : null,
      // 🏛️ Impero del Maffucci (v5.118.0): dal grado XI
      empire: gs.isEmpireOpen?.() ? (() => {
        const st = gs.getEmpireStatus();
        const cur = st?.current;
        return { id: 'empire', icon: '🏛️', label: 'Impero', sub: cur ? (cur.done ? `${cur.acq.icon} tuo · 👔 ${st.influence}` : `Cap.${cur.chapter.num}/${cur.total} · 👔 ${st.influence}`) : `👔 ${st?.influence || 0}`, badge: cur?.canBuy ? 'COMPRA!' : st?.branches?.some((b) => b.canInvest) ? '👔' : '' };
      })() : null,
      // 📈 Maffucci S.p.A. (v5.128.0): dal grado XXI
      spa: gs.isSpaOpen?.() ? (() => {
        const s = gs.getSpaStatus();
        const ch = s.change > 0 ? `▲${formatNum(s.change)}%` : s.change < 0 ? `▼${formatNum(-s.change)}%` : '';
        return { id: 'spa', icon: '📈', label: 'Borsa', sub: s.listed ? `MAFF ${formatNum(Math.round(s.price))} ${ch}` : '🔔 da quotare', badge: !s.listed && s.bell?.can ? '🔔' : '' };
      })() : null,
      // 🌅 Il Risveglio (v6.9.0): dal grado XXX o dopo il primo risveglio
      dream: gs.getDreamStatus?.()?.open ? (() => {
        const d = gs.getDreamStatus();
        return { id: 'dream', icon: '💭', label: 'Sogni', sub: d.count ? `🔮 ${formatNum(d.count)} · ${formatNum(d.memories)} 💭` : '🌅 sulla Luna', badge: gs.getLucidStatus?.().open ? '✨' : gs.getDejaVuList?.().some((x) => x.can) ? '!' : '' };
      })() : null,
      // 🌕 Maffucci Lunare (v6.4.0): dal grado XXVI, da Presidente
      moon: gs.isMoonOpen?.() ? (() => {
        const m = gs.getMoonStatus();
        return { id: 'moon', icon: '🚀', label: 'Luna', sub: m ? `💰 ${formatNum(m.rank)}° più ricco` : '', badge: '' };
      })() : null,
      serra: gs.isCapoActive?.() ? (() => {
        const st = gs.getCapoStatus();
        return { id: 'serra', icon: '🌿', label: 'Serra', sub: `${formatNum(st.weekProd)}/${formatNum(st.quota)} · ${st.eye.icon}`, badge: st.canHire ? 'DUDU!' : '' };
      })() : null,
    };
  }

  /** v5.67.0: 📅 Oggi come icona tonda in alto, accesa quando c'è un premio da ritirare. */
  _oggiRoundHtml() {
    const gs = this.gameState;
    const cal = gs.getCalendarStatus?.();
    const ch = gs.getDailyChallenges?.()?.list || [];
    const done = ch.filter((c) => c.done).length;
    const ready = Boolean(cal?.canClaim);
    const title = ready ? 'Oggi: premio del Calendario da ritirare!' : `Oggi: Calendario e Sfide (${done}/3)`;
    return `<button type="button" class="phone-oggi-round ${ready ? 'glow' : ''}" data-app="oggi" title="${title}" aria-label="${title}">📅${ready ? '<span class="phone-oggi-dot">🎁</span>' : `<span class="phone-oggi-count">${done}/3</span>`}</button>`;
  }

  _appTileHtml(app) {
    if (!app) return '';
    return `
      <button type="button" class="phone-app ${app.badge ? 'has-badge' : ''} ${app.locked ? 'locked' : ''}" data-app="${app.id}" ${app.locked ? 'data-locked="1"' : ''}>
        ${app.badge ? `<span class="app-badge ${app.warn ? 'warn' : ''}">${app.badge}</span>` : ''}
        <span class="phone-app-icon">${app.icon}</span>
        <strong>${app.label}</strong>
        <small>${app.sub}</small>
      </button>`;
  }

  /** Home: app principali in alto e cartelle sotto. */
  _homeGridHtml(mealSummary, info) {
    const apps = this._appsRegistry(mealSummary, info);
    const folderTile = (f) => {
      const inside = f.apps.map((id) => apps[id]).filter(Boolean);
      const badged = inside.find((a) => a.badge && !a.soft);
      return `
        <button type="button" class="phone-app phone-folder ${badged ? 'has-badge' : ''}" data-folder="${f.id}" data-folder-apps="${f.apps.join(' ')}">
          ${badged ? `<span class="app-badge ${badged.warn ? 'warn' : ''}">${badged.badge}</span>` : ''}
          <span class="phone-folder-icons">${inside.map((a) => `<span>${a.icon}</span>`).join('')}</span>
          <strong>${f.icon} ${f.label}</strong>
          <small>${badged ? `${badged.label}: ${badged.sub}` : f.hint}</small>
        </button>`;
    };
    return `
      <div class="phone-grid phone-quick-row">
        ${PHONE_ROOT_APPS.map((id) => this._appTileHtml(apps[id])).join('')}
      </div>
      <div class="phone-grid phone-folders-row">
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
        if (btn.dataset.locked) {
          this.gameState.notify('🔒 La Sala VIP apre col Capitolo 3 e la Jeep Avenger!', 'error');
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
        if (app === 'calls') {
          this.view = 'calls';
          this._callReply = null;
          this.render();
          return;
        }
        if (app === 'rename') {
          this.view = 'rename';
          this.render();
          return;
        }
        this.isOpen = false;
        this.root.classList.add('hidden');
        this.callbacks.onOpenApp?.(app);
      });
    });

    this.root.querySelectorAll('[data-call]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const res = this.gameState.callNpc(btn.dataset.call);
        if (!res?.ok) {
          this._callReply = null;
          if (res?.message) this.gameState.notify(res.message, 'error');
        } else {
          const c = this.gameState.getPhoneContacts().find((x) => x.id === res.id);
          this._callReply = { name: res.name, icon: c?.icon || '📞', text: res.reply };
          if (res.coming) this.gameState.notify('🚐 Il Sandro arriva davvero! Tra poco è in Cucina.', 'win');
        }
        this.render();
      })
    );

    const renameBtn = this.root.querySelector('[data-action="do-rename"]');
    const renameInput = this.root.querySelector('[data-ref="renameInput"]');
    renameInput?.addEventListener('keydown', (e) => e.stopPropagation());
    renameInput?.addEventListener('keyup', (e) => e.stopPropagation());
    renameBtn?.addEventListener('click', async () => {
      const name = (renameInput?.value || '').trim();
      if (!/^[a-zA-Z0-9._-]{3,20}$/.test(name)) {
        this.gameState.notify('✏️ Nome non valido: 3-20 caratteri, lettere, numeri, . _ -', 'error');
        return;
      }
      renameBtn.disabled = true;
      const res = await this.cloudSync.renameAccount(name);
      renameBtn.disabled = false;
      if (!res.ok) {
        this.gameState.notify(`✏️ ${res.error}`, 'error');
        return;
      }
      this.gameState.notify(`✏️ Da adesso ti chiami ${res.username}!`, 'win');
      this.render();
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

    this.root.querySelector('[data-action="toggle-fullscreen"]')?.addEventListener('click', async () => {
      this.sound.playClick();
      await this.callbacks.onToggleFullscreen?.();
      this.render();
    });

    this.root.querySelectorAll('[data-action="orientation-mode"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        this.sound.playClick();
        await this.callbacks.onSetOrientationMode?.(btn.dataset.val);
        this.render();
      });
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

    this.root.querySelectorAll('[data-action="double-jump"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.settingsManager.setDoubleJump(btn.dataset.val === 'on');
        this.sound.playClick();
        this.render();
      });
    });

    this.root.querySelectorAll('[data-action="winfx-mode"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.settingsManager.setWinFx(btn.dataset.val);
        this.sound.playClick();
        this.render();
      });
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
        this.sound.setMusicVolume(v, { silent: true });
        const lbl = this.root.querySelector('[data-ref="musicVolLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
    }

    const othersVolSlider = this.root.querySelector('[data-ref="othersVolSlider"]');
    if (othersVolSlider) {
      othersVolSlider.addEventListener('input', () => {
        const v = Number(othersVolSlider.value);
        this.sound.setOthersVolume(v);
        const lbl = this.root.querySelector('[data-ref="othersVolLabel"]');
        if (lbl) lbl.textContent = `${Math.round(v * 100)}%`;
      });
      othersVolSlider.addEventListener('change', () => this.sound.playFromOthers(() => this.sound.playWin()));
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

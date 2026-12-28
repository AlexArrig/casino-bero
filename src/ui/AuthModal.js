import { formatNum } from '../game/utils/MoneyFormat.js';
function escapeHtml(str) {
  return String(str || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export class AuthModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../core/CloudSync.js').CloudSync} cloudSync
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onAuthSuccess: () => void }} callbacks
   */
  constructor(container, cloudSync, gameState, callbacks) {
    this.container = container;
    this.cloudSync = cloudSync;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'login'; // logged out: 'login' | 'register' | 'recover'
    this.loggedTab = 'account'; // logged in: 'account' | 'security' | 'admin'
    this.errorMsg = '';
    this.successMsg = '';
    this.busy = false;

    this._freshRecoveryCode = null;
    this._hasRecoveryCode = null;
    this._adminUsers = [];
    this._adminLoading = false;
    this._adminSelectedUser = '';
    this._adminLastReset = null; // { username, password }
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root && !this.busy) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(defaultTab = 'login') {
    this.tab = defaultTab;
    this.loggedTab = 'account';
    this.errorMsg = '';
    this.successMsg = '';
    this.busy = false;
    this._freshRecoveryCode = null;
    this._adminLastReset = null;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
    if (this.cloudSync.isLoggedIn()) {
      this._loadRecoveryStatus();
    }
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  async _loadRecoveryStatus() {
    const res = await this.cloudSync.getRecoveryCodeStatus();
    if (res.ok) {
      this._hasRecoveryCode = res.hasCode;
      if (this.isOpen) this.render();
    }
  }

  async _loadAdminUsers() {
    if (!this.cloudSync.isAdmin()) return;
    this._adminLoading = true;
    this.render();
    const res = await this.cloudSync.adminListUsers();
    this._adminLoading = false;
    if (res.ok) {
      this._adminUsers = res.users || [];
    } else {
      this.errorMsg = res.error || 'Impossibile caricare gli utenti.';
    }
    if (this.isOpen) this.render();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const loggedIn = this.cloudSync.isLoggedIn();
    const username = this.cloudSync.getUsername();
    const isAdmin = this.cloudSync.isAdmin();

    const freshCodeBannerHtml = this._freshRecoveryCode
      ? `
        <div class="result-banner win" style="border-color:#f4c44e">
          <div class="result-title">🔑 SALVA IL TUO CODICE DI RECUPERO PERSONALE!</div>
          <div class="result-quote">
            Copialo e conservalo in un posto sicuro (mostrato solo questa volta!). Se dimentichi la password puoi resettarla da solo in 5 secondi:
            <div style="margin:10px 0;padding:10px;border-radius:10px;background:rgba(0,0,0,0.45);border:1px solid #f4c44e;font-family:monospace;font-size:18px;font-weight:800;letter-spacing:1.4px;text-align:center;color:#ffe082;user-select:all">
              ${escapeHtml(this._freshRecoveryCode)}
            </div>
            <button type="button" class="btn-secondary" data-action="copy-recovery" style="width:100%">📋 Copia Codice di Recupero</button>
          </div>
        </div>
      `
      : '';

    if (loggedIn) {
      let bodyHtml = '';

      if (this.loggedTab === 'account') {
        bodyHtml = `
          ${freshCodeBannerHtml}
          <div class="result-banner win">
            <div class="result-title">✅ Salvataggio Cloud Attivo</div>
            <div class="result-quote">
              Ogni scommessa, console, trofeo e rata della Jeep Avenger viene salvata automaticamente sul tuo account <strong>${escapeHtml(username)}</strong>. Puoi accedere da telefono o PC!
            </div>
          </div>

          ${
            this._hasRecoveryCode === false && !this._freshRecoveryCode
              ? `<div class="morning-subcard">
                  ⚠️ Non hai ancora generato il tuo <strong>Codice di Recupero Personale</strong>! Vai nella scheda <strong>🔑 Sicurezza</strong> per crearlo così non rischi mai di perdere l’accesso.
                </div>`
              : ''
          }

          ${this.successMsg ? `<div class="result-banner win"><div class="result-quote">${escapeHtml(this.successMsg)}</div></div>` : ''}
          ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.errorMsg)}</div></div>` : ''}

          <div class="result-actions">
            <button type="button" class="btn-primary" data-action="sync-now" ${this.busy ? 'disabled' : ''}>
              ${this.busy ? 'Sincronizzazione...' : '🔄 Salva nel Cloud Adesso'}
            </button>
            <button type="button" class="btn-secondary" data-action="logout" ${this.busy ? 'disabled' : ''}>
              🚪 Esci dall’account
            </button>
          </div>
        `;
      } else if (this.loggedTab === 'security') {
        bodyHtml = `
          ${freshCodeBannerHtml}
          ${this.successMsg ? `<div class="result-banner win"><div class="result-quote">${escapeHtml(this.successMsg)}</div></div>` : ''}
          ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.errorMsg)}</div></div>` : ''}

          <div class="shop-section-title">🔑 Codice di Recupero Personale</div>
          <div class="morning-subcard">
            Stato: <strong>${this._hasRecoveryCode ? '✅ Configurato e protetto (hash PBKDF2)' : this._hasRecoveryCode === false ? '⚠️ Non ancora generato' : 'Controllo...'}</strong>
            <br/><small>Con questo codice puoi reimpostare la password in autonomia dalla schermata "🆘 Recupera" senza perdere il salvataggio. Rigenerandolo, il vecchio codice viene annullato.</small>
          </div>
          <button type="button" class="btn-primary" data-action="gen-recovery" ${this.busy ? 'disabled' : ''}>
            ${this.busy ? 'Generazione...' : this._hasRecoveryCode ? '🔄 Rigenera Nuovo Codice di Recupero' : '🔑 Genera Codice di Recupero Personale'}
          </button>

          <div class="shop-section-title" style="margin-top:12px">🔒 Cambia Password</div>
          <form class="auth-form" data-ref="changePassForm">
            <label class="auth-label">
              <span>Password attuale</span>
              <input type="password" name="currentPassword" class="auth-input" placeholder="••••" autocomplete="current-password" required minlength="4" maxlength="64" />
            </label>
            <label class="auth-label">
              <span>Nuova password (min. 4 caratteri)</span>
              <input type="password" name="newPassword" class="auth-input" placeholder="••••" autocomplete="new-password" required minlength="4" maxlength="64" />
            </label>
            <button type="submit" class="btn-secondary" ${this.busy ? 'disabled' : ''}>
              ${this.busy ? 'Salvataggio...' : '💾 Aggiorna Password'}
            </button>
          </form>
        `;
      } else if (this.loggedTab === 'admin' && isAdmin) {
        const usersListHtml = this._adminLoading
          ? `<div class="morning-subcard">Caricamento lista utenti D1...</div>`
          : this._adminUsers.length === 0
            ? `<div class="morning-subcard">Nessun utente trovato.</div>`
            : this._adminUsers
                .map((u) => {
                  const selected =
                    this._adminSelectedUser.toLowerCase() === u.username.toLowerCase();
                  const badges = [
                    u.ascensionLevel > 0 ? `🔱${u.ascensionLevel}` : '',
                    u.prestigeStars > 0 ? `⭐${u.prestigeStars}` : '',
                    u.hasRecovery ? '🔑' : '',
                    u.dev ? '🧪 DEV' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return `
                    <div class="shop-item ${selected ? 'unlocked' : ''}">
                      <div class="shop-item-left">
                        <span class="shop-icon">👤</span>
                        <div>
                          <div class="shop-item-title">${escapeHtml(u.username)} ${badges ? `<span class="shop-bonus">${badges}</span>` : ''}</div>
                          <div class="shop-item-desc">Saldo: ${formatNum(Math.round(u.money || 0))} €</div>
                        </div>
                      </div>
                      <div style="display:flex;gap:6px;flex:0 0 auto">
                        <button type="button" class="shop-buy-btn" data-action="admin-dev" data-user="${escapeHtml(u.username)}" data-dev="${u.dev ? '0' : '1'}" title="Contenuti in sviluppo">
                          ${u.dev ? '🧪 Togli dev' : '🧪 Dai dev'}
                        </button>
                        <button type="button" class="shop-buy-btn" data-action="admin-pick" data-user="${escapeHtml(u.username)}">
                          ${selected ? 'Scelto ✓' : 'Seleziona'}
                        </button>
                      </div>
                    </div>
                  `;
                })
                .join('');

        const lastResetHtml = this._adminLastReset
          ? `
            <div class="result-banner win" style="border-color:#2ed573">
              <div class="result-title">✅ Password resettata per ${escapeHtml(this._adminLastReset.username)}!</div>
              <div class="result-quote">
                Nuova password temporanea: <strong style="font-family:monospace;color:#ffe082">${escapeHtml(this._adminLastReset.password)}</strong><br/>
                Il salvataggio cloud è rimasto intatto al 100%.
                <button type="button" class="btn-secondary" data-action="copy-admin-reset" style="width:100%;margin-top:8px">📋 Copia Messaggio da Mandare all’Amico</button>
              </div>
            </div>
          `
          : '';

        bodyHtml = `
          <div class="morning-subcard" style="border-color:rgba(244,196,78,0.5)">
            🛡️ <strong>Pannello Admin — ${escapeHtml(username)}</strong><br/>
            Seleziona un utente dalla lista o scrivi il suo username per resettargli la password senza toccare salvataggi, classifica o record.
          </div>

          ${lastResetHtml}
          ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.errorMsg)}</div></div>` : ''}

          <form class="auth-form" data-ref="adminResetForm">
            <label class="auth-label">
              <span>Username dell’utente</span>
              <input type="text" name="username" class="auth-input" value="${escapeHtml(this._adminSelectedUser)}" placeholder="es. il_bero" required minlength="3" maxlength="20" />
            </label>
            <label class="auth-label">
              <span>Nuova password temporanea (min. 4 caratteri)</span>
              <input type="text" name="newPassword" class="auth-input" placeholder="es. bero2026" required minlength="4" maxlength="64" />
            </label>
            <button type="submit" class="btn-primary" ${this.busy ? 'disabled' : ''}>
              ${this.busy ? 'Reset in corso...' : '🔓 Resetta Password Utente'}
            </button>
          </form>

          <div class="shop-section-title" style="margin-top:12px;display:flex;justify-content:space-between;align-items:center">
            <span>👥 Utenti Registrati (${this._adminUsers.length})</span>
            <button type="button" class="stake-btn" data-action="admin-refresh" style="flex:0 0 auto;padding:4px 10px">🔄 Aggiorna</button>
          </div>
          <div class="shop-list">${usersListHtml}</div>
        `;
      }

      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Cloudflare D1 Cloud Save</div>
              <h2 class="modal-title">☁️ Account del Berò</h2>
              <div class="modal-sub">Connesso come <strong>${escapeHtml(username)}</strong>${isAdmin ? ' · <span style="color:#fde047">🛡️ ADMIN</span>' : ''}</div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>

          <div class="meal-tabs">
            <button type="button" class="meal-tab ${this.loggedTab === 'account' ? 'active' : ''}" data-action="logged-tab" data-tab="account"><span>☁️ Account</span></button>
            <button type="button" class="meal-tab ${this.loggedTab === 'security' ? 'active' : ''}" data-action="logged-tab" data-tab="security"><span>🔑 Sicurezza${this._hasRecoveryCode === false ? '!' : ''}</span></button>
            ${
              isAdmin
                ? `<button type="button" class="meal-tab ${this.loggedTab === 'admin' ? 'active' : ''}" data-action="logged-tab" data-tab="admin"><span>🛡️ Admin</span></button>`
                : ''
            }
          </div>

          <div class="modal-body">${bodyHtml}</div>
        </div>
      `;
    } else {
      const isRecover = this.tab === 'recover';
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Salvataggio Cloud Gratis</div>
              <h2 class="modal-title">☁️ Accedi o Registrati</h2>
              <div class="modal-sub">Salva i progressi tra telefono e PC</div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>

          <div class="meal-tabs">
            <button type="button" class="meal-tab ${this.tab === 'login' ? 'active' : ''}" data-action="tab" data-tab="login">
              <span>🔑 Accedi</span>
            </button>
            <button type="button" class="meal-tab ${this.tab === 'register' ? 'active' : ''}" data-action="tab" data-tab="register">
              <span>✨ Registrati</span>
            </button>
            <button type="button" class="meal-tab ${isRecover ? 'active' : ''}" data-action="tab" data-tab="recover">
              <span>🆘 Recupera</span>
            </button>
          </div>

          <form class="modal-body auth-form" data-ref="form">
            <div class="morning-subcard">
              ${
                this.tab === 'register'
                  ? 'Crea un account veloce (username + password/PIN di almeno 4 caratteri). Riceverai subito anche un <strong>Codice di Recupero Personale</strong> da conservare!'
                  : isRecover
                    ? 'Hai dimenticato la password? Inserisci il tuo username, il <strong>Codice di Recupero Personale</strong> (<code>BERO-XXXX-XXXX-XXXX</code>) e scegli una nuova password. Se non hai il codice, chiedi un reset a <strong>AlexArrig</strong>!'
                    : 'Inserisci il tuo username e la password/PIN per ricaricare i tuoi progressi salvati.'
              }
            </div>

            ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.errorMsg)}</div></div>` : ''}

            <label class="auth-label">
              <span>Username (3-20 caratteri)</span>
              <input
                type="text"
                name="username"
                class="auth-input"
                placeholder="es. il_bero"
                autocomplete="username"
                required
                minlength="3"
                maxlength="20"
              />
            </label>

            ${
              isRecover
                ? `
                  <label class="auth-label">
                    <span>Codice di Recupero Personale</span>
                    <input
                      type="text"
                      name="recoveryCode"
                      class="auth-input"
                      placeholder="BERO-XXXX-XXXX-XXXX"
                      autocomplete="off"
                      required
                      minlength="10"
                      maxlength="32"
                    />
                  </label>
                `
                : ''
            }

            <label class="auth-label">
              <span>${isRecover ? 'Nuova Password o PIN (min. 4 caratteri)' : 'Password o PIN (min. 4 caratteri)'}</span>
              <input
                type="password"
                name="password"
                class="auth-input"
                placeholder="••••"
                autocomplete="${this.tab === 'login' ? 'current-password' : 'new-password'}"
                required
                minlength="4"
                maxlength="64"
              />
            </label>

            <button type="submit" class="btn-primary" ${this.busy ? 'disabled' : ''}>
              ${
                this.busy
                  ? 'Attendere...'
                  : this.tab === 'register'
                    ? '✨ Crea Account e Salva nel Cloud'
                    : isRecover
                      ? '🔓 Reimposta Password e Accedi'
                      : '🔑 Accedi e Carica Progressi'
              }
            </button>

            <button type="button" class="btn-secondary" data-action="close">
              Continua come Ospite (solo locale)
            </button>
          </form>
        </div>
      `;
    }

    this._bindEvents();
  }

  _copyText(text, okMsg) {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(
        () => this.gameState.notify(okMsg, 'win'),
        () => this.gameState.notify('Seleziona e copia il testo manualmente.', 'info')
      );
    } else {
      this.gameState.notify('Seleziona e copia il testo manualmente.', 'info');
    }
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'tab') {
          this.tab = btn.dataset.tab;
          this.errorMsg = '';
          this.successMsg = '';
          this.render();
          return;
        }
        if (action === 'logged-tab') {
          this.loggedTab = btn.dataset.tab;
          this.errorMsg = '';
          this.successMsg = '';
          this.render();
          if (this.loggedTab === 'admin' && this._adminUsers.length === 0) {
            this._loadAdminUsers();
          }
          if (this.loggedTab === 'security' && this._hasRecoveryCode === null) {
            this._loadRecoveryStatus();
          }
          return;
        }
        if (action === 'copy-recovery' && this._freshRecoveryCode) {
          this._copyText(this._freshRecoveryCode, '📋 Codice di recupero copiato negli appunti!');
          return;
        }
        if (action === 'copy-admin-reset' && this._adminLastReset) {
          const msg = `Casinò Berò — Ho resettato la password per ${this._adminLastReset.username}! Nuova password temporanea: ${this._adminLastReset.password} (poi cambiala dalla scheda Sicurezza e genera il tuo Codice di Recupero!).`;
          this._copyText(msg, '📋 Messaggio copiato! Incollalo all’amico.');
          return;
        }
        if (action === 'gen-recovery') {
          this.busy = true;
          this.errorMsg = '';
          this.successMsg = '';
          this.render();
          const res = await this.cloudSync.generateRecoveryCode();
          this.busy = false;
          if (res.ok) {
            this._freshRecoveryCode = res.recoveryCode;
            this._hasRecoveryCode = true;
            this.gameState.notify('🔑 Nuovo Codice di Recupero generato! Copialo ora.', 'win');
          } else {
            this.errorMsg = res.error;
          }
          this.render();
          return;
        }
        if (action === 'admin-pick') {
          this._adminSelectedUser = btn.dataset.user || '';
          this.errorMsg = '';
          this.render();
          return;
        }
        if (action === 'admin-dev') {
          const target = btn.dataset.user || '';
          const dev = btn.dataset.dev === '1';
          this.cloudSync.adminSetDev(target, dev).then((res) => {
            if (res.ok) {
              const u = this._adminUsers.find((x) => x.username.toLowerCase() === target.toLowerCase());
              if (u) u.dev = res.dev;
              this.gameState.notify(`🧪 ${res.username}: contenuti dev ${res.dev ? 'attivi' : 'spenti'}.`, 'info');
              if (target.toLowerCase() === (this.cloudSync.getUsername() || '').toLowerCase()) this.cloudSync.refreshFlags();
            } else this.errorMsg = res.error;
            this.render();
          });
          return;
        }
        if (action === 'admin-refresh') {
          this._loadAdminUsers();
          return;
        }
        if (action === 'sync-now') {
          this.busy = true;
          this.errorMsg = '';
          this.successMsg = '';
          this.render();
          const ok = await this.cloudSync.pushSaveNow(this.gameState.exportSaveData());
          this.busy = false;
          if (ok) {
            this.successMsg = 'Progressi salvati correttamente nel cloud!';
            this.gameState.notify('☁️ Progressi salvati nel cloud!', 'win');
          } else {
            this.errorMsg = 'Errore durante il salvataggio cloud.';
          }
          this.render();
          return;
        }
        if (action === 'logout') {
          this.busy = true;
          this.render();
          await this.cloudSync.logout();
          this.busy = false;
          this._freshRecoveryCode = null;
          this._hasRecoveryCode = null;
          this._adminUsers = [];
          this._adminLastReset = null;
          this.gameState.notify('Disconnesso dall’account cloud.', 'info');
          this.render();
        }
      });
    });

    const changePassForm = this.root.querySelector('[data-ref="changePassForm"]');
    if (changePassForm) {
      changePassForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (this.busy) return;
        const fd = new FormData(changePassForm);
        const cur = String(fd.get('currentPassword') || '');
        const next = String(fd.get('newPassword') || '');
        this.busy = true;
        this.errorMsg = '';
        this.successMsg = '';
        this.render();
        const res = await this.cloudSync.changePassword(cur, next);
        this.busy = false;
        if (res.ok) {
          this.successMsg = '🔒 Password aggiornata con successo!';
          this.gameState.notify('🔒 Password cambiata!', 'win');
        } else {
          this.errorMsg = res.error;
        }
        this.render();
      });
    }

    const adminResetForm = this.root.querySelector('[data-ref="adminResetForm"]');
    if (adminResetForm) {
      adminResetForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (this.busy) return;
        const fd = new FormData(adminResetForm);
        const targetUser = String(fd.get('username') || '').trim();
        const newPass = String(fd.get('newPassword') || '');
        this.busy = true;
        this.errorMsg = '';
        this._adminLastReset = null;
        this.render();
        const res = await this.cloudSync.adminResetPassword(targetUser, newPass);
        this.busy = false;
        if (res.ok) {
          this._adminLastReset = { username: res.username, password: newPass };
          this._adminSelectedUser = res.username;
          this.gameState.notify(`🛡️ Password resettata per ${res.username}!`, 'win');
        } else {
          this.errorMsg = res.error;
        }
        this.render();
      });
    }

    const form = this.root.querySelector('[data-ref="form"]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (this.busy) return;
        const fd = new FormData(form);
        const username = String(fd.get('username') || '').trim();
        const password = String(fd.get('password') || '');
        const recoveryCode = String(fd.get('recoveryCode') || '').trim();

        this.busy = true;
        this.errorMsg = '';
        this.successMsg = '';
        this.render();

        try {
          if (this.tab === 'register') {
            const res = await this.cloudSync.register(
              username,
              password,
              this.gameState.exportSaveData()
            );
            if (!res.ok) {
              this.errorMsg = res.error;
              this.busy = false;
              this.render();
              return;
            }
            this.gameState.notify(`☁️ Benvenuto ${res.username}! Salva il tuo Codice di Recupero.`, 'win');
            this.busy = false;
            this._freshRecoveryCode = res.recoveryCode || null;
            this._hasRecoveryCode = Boolean(res.recoveryCode);
            this.loggedTab = 'account';
            this.callbacks.onAuthSuccess?.();
            // Resta aperto per mostrare il Codice di Recupero appena creato!
            this.render();
            return;
          }

          if (this.tab === 'recover') {
            const res = await this.cloudSync.recoverPassword(username, recoveryCode, password);
            if (!res.ok) {
              this.errorMsg = res.error;
              this.busy = false;
              this.render();
              return;
            }
            if (res.save) {
              this.gameState.importCloudSave(res.save);
            }
            this.gameState.notify(`🔓 Password reimpostata per ${res.username}! Nuovo codice generato.`, 'win');
            this.busy = false;
            this._freshRecoveryCode = res.newRecoveryCode || null;
            this._hasRecoveryCode = Boolean(res.newRecoveryCode);
            this.loggedTab = 'account';
            this.callbacks.onAuthSuccess?.();
            this.render();
            return;
          }

          const res = await this.cloudSync.login(username, password);
          if (!res.ok) {
            this.errorMsg = res.error;
            this.busy = false;
            this.render();
            return;
          }
          if (res.save) {
            this.gameState.importCloudSave(res.save);
            this.gameState.notify(`☁️ Bentornato ${res.username}! Progressi caricati.`, 'win');
          } else {
            await this.cloudSync.pushSaveNow(this.gameState.exportSaveData());
            this.gameState.notify(`☁️ Connesso come ${res.username}!`, 'win');
          }

          this.busy = false;
          this.close();
          this.callbacks.onAuthSuccess?.();
        } catch {
          this.errorMsg = 'Impossibile contattare il server. Riprova tra poco.';
          this.busy = false;
          this.render();
        }
      });
    }
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

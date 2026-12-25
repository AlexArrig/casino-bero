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
    this.tab = 'login'; // 'login' | 'register'
    this.errorMsg = '';
    this.busy = false;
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
    this.errorMsg = '';
    this.busy = false;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const loggedIn = this.cloudSync.isLoggedIn();
    const username = this.cloudSync.getUsername();

    if (loggedIn) {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Cloudflare D1 Cloud Save</div>
              <h2 class="modal-title">☁️ Account di Berò</h2>
              <div class="modal-sub">Connesso come <strong>@${username}</strong></div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>

          <div class="modal-body">
            <div class="result-banner win">
              <div class="result-title">✅ Salvataggio Cloud Attivo</div>
              <div class="result-quote">
                Ogni scommessa, console, trofeo e rata della Jeep Avenger viene salvata automaticamente sul tuo account <strong>@${username}</strong>. Puoi accedere da telefono o PC!
              </div>
            </div>

            ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${this.errorMsg}</div></div>` : ''}

            <div class="result-actions">
              <button type="button" class="btn-primary" data-action="sync-now" ${this.busy ? 'disabled' : ''}>
                ${this.busy ? 'Sincronizzazione...' : '🔄 Salva nel Cloud Adesso'}
              </button>
              <button type="button" class="btn-secondary" data-action="logout" ${this.busy ? 'disabled' : ''}>
                🚪 Esci dall’account
              </button>
            </div>
          </div>
        </div>
      `;
    } else {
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

          <div class="meal-tabs auth-tabs">
            <button type="button" class="meal-tab ${this.tab === 'login' ? 'active' : ''}" data-action="tab" data-tab="login">
              <span>🔑 Accedi</span>
            </button>
            <button type="button" class="meal-tab ${this.tab === 'register' ? 'active' : ''}" data-action="tab" data-tab="register">
              <span>✨ Registrati</span>
            </button>
          </div>

          <form class="modal-body auth-form" data-ref="form">
            <div class="morning-subcard">
              ${
                this.tab === 'register'
                  ? 'Crea un account veloce (bastano username e una password/PIN di almeno 4 caratteri). I tuoi progressi attuali verranno caricati subito nel cloud!'
                  : 'Inserisci il tuo username e la password/PIN per ricaricare i tuoi progressi salvati.'
              }
            </div>

            ${this.errorMsg ? `<div class="result-banner loss"><div class="result-quote">${this.errorMsg}</div></div>` : ''}

            <label class="auth-label">
              <span>Username (3-20 caratteri)</span>
              <input
                type="text"
                name="username"
                class="auth-input"
                placeholder="es. bero_38"
                autocomplete="username"
                required
                minlength="3"
                maxlength="20"
              />
            </label>

            <label class="auth-label">
              <span>Password o PIN (min. 4 caratteri)</span>
              <input
                type="password"
                name="password"
                class="auth-input"
                placeholder="••••"
                autocomplete="${this.tab === 'register' ? 'new-password' : 'current-password'}"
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
          this.render();
          return;
        }
        if (action === 'sync-now') {
          this.busy = true;
          this.errorMsg = '';
          this.render();
          const ok = await this.cloudSync.pushSaveNow(this.gameState.exportSaveData());
          this.busy = false;
          if (ok) {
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
          this.gameState.notify('Disconnesso dall’account cloud.', 'info');
          this.render();
        }
      });
    });

    const form = this.root.querySelector('[data-ref="form"]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (this.busy) return;
        const fd = new FormData(form);
        const username = String(fd.get('username') || '').trim();
        const password = String(fd.get('password') || '');

        this.busy = true;
        this.errorMsg = '';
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
            this.gameState.notify(`☁️ Benvenuto @${res.username}! Progressi salvati nel cloud.`, 'win');
          } else {
            const res = await this.cloudSync.login(username, password);
            if (!res.ok) {
              this.errorMsg = res.error;
              this.busy = false;
              this.render();
              return;
            }
            if (res.save) {
              this.gameState.importCloudSave(res.save);
              this.gameState.notify(`☁️ Bentornato @${res.username}! Progressi caricati.`, 'win');
            } else {
              await this.cloudSync.pushSaveNow(this.gameState.exportSaveData());
              this.gameState.notify(`☁️ Connesso come @${res.username}!`, 'win');
            }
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

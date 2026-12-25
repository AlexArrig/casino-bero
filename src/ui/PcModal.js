export class PcModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onGoToKitchen: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._log = '';
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
    this._log = '';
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

    const gs = this.gameState;
    const nerdDone = Boolean(gs.todayFlags.nerdedPc);
    const discordDone = Boolean(gs.todayFlags.checkedDiscord);
    const rumor = gs.todayFlags.discordRumor;

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">2 Monitor Orizzontali + 1 Curvo Sopra · PC High-End</div>
            <h2 class="modal-title">🖥️ Postazione Gaming di Berò</h2>
            <div class="modal-sub">
              Giorno ${gs.dayNumber} (${gs.clockText}) · Saldo: <strong>${gs.money} €</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          ${this._log ? `<div class="result-banner win"><div class="result-quote">${this._log}</div></div>` : ''}
          ${
            rumor
              ? `<div class="whatsapp-hint"><div class="whatsapp-title">💬 Gossip Discord di Oggi:</div><div class="whatsapp-text">${rumor}</div></div>`
              : ''
          }

          <div class="decision-stack">
            <button type="button" class="decision-card work" data-action="nerd" ${nerdDone ? 'disabled' : ''}>
              <div class="decision-head">
                <span>🎮 Nerda al PC (Sessione Ranked)</span>
                <span class="decision-tag">${nerdDone ? 'FATTO ✓' : '+20 € · +15%'}</span>
              </div>
              <div class="decision-desc">
                Sedia ergonomica reclinata, RGB al massimo: vendi una skin (+20 €) e ottieni +15% sulle vincite di oggi!
              </div>
            </button>

            <button type="button" class="decision-card giaguaro" data-action="discord" ${discordDone ? 'disabled' : ''}>
              <div class="decision-head">
                <span>💬 Apri Discord degli Amici</span>
                <span class="decision-tag">${discordDone ? 'LETTO ✓' : 'INDIZIO GRATIS'}</span>
              </div>
              <div class="decision-desc">
                Leggi i pronostici del gruppo sul menù di oggi della Friggitora: ottieni 1 indizio gratis su un pasto!
              </div>
            </button>
          </div>

          <div class="result-actions">
            <button type="button" class="btn-primary" data-action="kitchen">
              🍳 Vai in Cucina / Casinò a Scommettere
            </button>
            <button type="button" class="btn-secondary" data-action="close">
              Torna in Camera di Berò
            </button>
          </div>
        </div>
      </div>
    `;

    const buttons = this.root.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'nerd') {
          const res = this.gameState.doNerdAtPc();
          this._log = res.message;
          this.render();
          return;
        }
        if (action === 'discord') {
          const res = this.gameState.doCheckDiscord();
          this._log = res.message;
          this.render();
          return;
        }
        if (action === 'kitchen') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onGoToKitchen?.();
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

export class JuveMatchModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._result = null;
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
    this._result = null;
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
    const match = gs.juveMatch;
    const opp = this._result?.opponent || match?.opponent || 'Avversario';
    const kickoff = match?.kickoffLabel || gs.clockText;

    let bodyHtml = '';

    if (this._result) {
      const r = this._result;
      const tone = r.outcome === 'win' ? 'win' : r.outcome === 'draw' ? 'info' : 'loss';
      bodyHtml = `
        <div class="juve-scoreboard">
          <div class="juve-team">
            <span>⚫⚪ JUVENTUS</span>
            <strong>${r.juveGoals}</strong>
          </div>
          <div class="juve-vs">FINALE</div>
          <div class="juve-team">
            <span>⚽ ${opp.toUpperCase()}</span>
            <strong>${r.oppGoals}</strong>
          </div>
        </div>

        <div class="result-banner ${tone}">
          <div class="result-title">
            ${r.outcome === 'win' ? '🎉 FINO ALLA FINE!' : r.outcome === 'draw' ? '🤝 PAREGGIO AL 90°' : '😤 CHE RABBIA!'}
          </div>
          <div class="result-quote">${r.summary}</div>
        </div>

        <div class="morning-subcard">
          ⏰ Ora sono le <strong>${gs.clockText}</strong>. Tutte le attività della casa sono di nuovo sbloccate!
        </div>

        <button type="button" class="btn-primary" data-action="close">Torna in Casa</button>
      `;
    } else if (gs.isJuventusMatchActive()) {
      bodyHtml = `
        <div class="juve-scoreboard">
          <div class="juve-team">
            <span>⚫⚪ JUVENTUS</span>
            <strong>LIVE</strong>
          </div>
          <div class="juve-vs">VS</div>
          <div class="juve-team">
            <span>⚽ ${opp.toUpperCase()}</span>
            <strong>${kickoff}</strong>
          </div>
        </div>

        <div class="morning-subcard">
          📺 <strong>TUTTO FERMO!</strong> Gioca la Juventus contro <strong>${opp}</strong>!
          Berò non può fare assolutamente nient'altro (neanche dormire!) finché non guarda tutta la partita (+1h45m).
        </div>

        <button type="button" class="btn-primary" data-action="watch">
          📺 Mettiti sul Divano e Guarda la Partita (+1h45m)
        </button>
      `;
    } else {
      bodyHtml = `
        <div class="morning-subcard">
          La partita della Juventus è già terminata o non è ancora iniziata!
        </div>
        <button type="button" class="btn-primary" data-action="close">Chiudi</button>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet juve-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⚫⚪ Weekend del Berò · Diretta TV</div>
            <h2 class="modal-title">⚽ Juventus vs ${opp}</h2>
            <div class="modal-sub">Giorno ${gs.dayNumber} · ${gs.weekdayName} · ${gs.clockText}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="watch"]')?.addEventListener('click', () => {
      const res = this.gameState.watchJuventusMatch();
      if (res.ok) {
        this._result = res;
        this.render();
      }
    });
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

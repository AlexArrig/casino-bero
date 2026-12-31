/**
 * 🪞 Specchio del Berò (v5.109.0): il Berò si ferma a pensare fino a un'ora scelta.
 * Orari e limiti da gameState.getThinkStatus(), il tempo passa con gameState.thinkUntil(minuti).
 */
export class ThinkModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose?: () => void, onThought?: (res: object) => void }} callbacks
   */
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this._result = null;
    this._pick = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) return this.close();
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      const action = btn.dataset.action;
      if (action === 'close') this.close();
      else if (action === 'think-pick') {
        this._pick = Number(btn.dataset.min);
        this.render();
      } else if (action === 'think-go') this._think();
    });
    this.container.appendChild(this.root);
  }

  open() {
    this._result = null;
    const st = this.gameState.getThinkStatus();
    // di base: un'ora dopo (o il primo orario possibile)
    this._pick = st.times.find((t) => t.minutes >= st.now + 60)?.minutes ?? st.times[0]?.minutes ?? null;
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

  _think() {
    if (this._pick == null) return;
    const res = this.gameState.thinkUntil(this._pick);
    if (!res.ok) {
      this.gameState.notify(res.message, 'error');
      this.render();
      return;
    }
    this._result = res;
    this.callbacks.onThought?.(res);
    this.render();
  }

  _durationLabel(min) {
    const h = Math.floor(min / 60);
    const m = min % 60;
    if (!h) return `${m} min`;
    return m ? `${h} h ${m} min` : `${h} ${h === 1 ? 'ora' : 'ore'}`;
  }

  render() {
    if (!this.isOpen || !this.root) return;
    const gs = this.gameState;
    const st = gs.getThinkStatus();
    let body = '';

    if (this._result) {
      const r = this._result;
      body = `
        <div class="think-mirror think-done">🪞💭</div>
        <div class="result-banner info">
          <div class="result-title">Sono le ${r.until}</div>
          <div class="result-quote">${r.thought}</div>
        </div>
        <p class="think-note">Il Berò ha pensato per ${this._durationLabel(r.minutes)}.${
          r.bed ? ' Adesso è ora di andare a letto.' : r.stop ? ` Tra un attimo c’è ${r.stop}!` : ''
        }</p>
        <button type="button" class="btn-primary" data-action="close">Torna alla giornata</button>`;
    } else if (!st.ok) {
      body = `
        <div class="think-mirror">🪞</div>
        <div class="result-banner info"><div class="result-quote">${st.reason}</div></div>
        <button type="button" class="btn-primary" data-action="close">Chiudi</button>`;
    } else {
      const pick = st.times.find((t) => t.minutes === this._pick) || null;
      body = `
        <div class="think-mirror">🪞</div>
        <p class="think-intro">Il Berò è pensieroso. Si ferma a ragionare davanti allo specchio fino alle…</p>
        <div class="think-times">
          ${st.times
            .map(
              (t) =>
                `<button type="button" class="think-time ${t.minutes === this._pick ? 'active' : ''} ${t.bed ? 'bed' : ''} ${t.stop ? 'stop' : ''}" data-action="think-pick" data-min="${t.minutes}">${t.label}${t.bed ? ' 😴' : t.stop ? ' ⏰' : ''}</button>`
            )
            .join('')}
        </div>
        <p class="think-note">${
          st.stop
            ? `Al massimo fino alle ${st.limitLabel}: poi c’è ${st.stop}.`
            : `Al massimo fino alle ${st.bedtimeLabel}, l’ora di andare a letto.`
        }</p>
        <button type="button" class="btn-primary" data-action="think-go" ${pick ? '' : 'disabled'}>
          💭 Pensa fino alle ${pick ? pick.label : '…'}${pick ? ` · ${this._durationLabel(pick.minutes - st.now)}` : ''}
        </button>`;
    }

    this.root.innerHTML = `
      <div class="modal-sheet think-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera del Berò · sono le ${gs.clockText || ''}</div>
            <h2 class="modal-title">🪞 Specchio del Berò</h2>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">${body}</div>
      </div>`;
  }
}

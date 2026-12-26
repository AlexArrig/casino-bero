export class BirthdayModal {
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
    const info = gs.getBirthdayInfo();

    if (!info) {
      this.close();
      return;
    }

    let bodyHtml = '';

    if (this._result) {
      const r = this._result;
      bodyHtml = `
        <div class="result-banner ${r.dodged ? 'win' : 'loss'}">
          <div class="result-title">
            ${r.dodged ? '🐆 PACCO RIUSCITO! RESTI A CASA!' : '🎂 TI È TOCCATO USCIRE!'}
          </div>
          <div class="result-quote">${r.summary}</div>
        </div>
        <div class="morning-subcard">
          ⏰ Ora sono le <strong>${gs.clockText}</strong> · Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong>
        </div>
        <button type="button" class="btn-primary" data-action="close">Continua</button>
      `;
    } else {
      const juveNote = info.hasJuveSameEvening
        ? `<div class="result-banner loss">
            <div class="result-title">⚫⚪ STASERA GIOCA ANCHE LA JUVENTUS!</div>
            <div class="result-quote">
              Andare a un compleanno nella sera della Juve è una tortura: <strong>debuff potenziato (-${info.dinnerCost} € e -${info.moraleDebuffPct}% morale)</strong>, ma la disperazione del Berò <strong>aumenta la chance di paccare (+22%)</strong>!
            </div>
          </div>`
        : '';

      const sickNote = info.isSickOrInjured
        ? `<div class="result-banner win">
            <div class="result-title">🤒 Scusa di Ferro Attiva (+30% chance pacco!)</div>
            <div class="result-quote">Sei già in malattia o infortunio: nessuno può dubitare se dici che stai male!</div>
          </div>`
        : '';

      bodyHtml = `
        <div class="morning-subcard">
          🎂 Sono le <strong>20:00</strong>! C’è il <strong>Compleanno di ${info.friendName}</strong> da <em>${info.venue}</em>!<br/>
          Se vai, ti obbliga a uscire tutta la sera fino alle <strong>${gs.getBedtimeLabel()}</strong>, paghi la cena (<strong>-${info.dinnerCost} €</strong>) e perdi <strong>-${info.moraleDebuffPct}% morale</strong>.
        </div>
        ${juveNote}
        ${sickNote}

        <div class="decision-stack">
          <button type="button" class="decision-card giaguaro" data-action="dodge">
            <div class="decision-head">
              <span>🐆 Mossa del Giaguaro (Fingi di star male e pacca!)</span>
              <span class="decision-tag">${info.dodgeChancePct}% riuscita</span>
            </div>
            <div class="decision-desc">
              Manda un vocale con la voce roca: se ti credono resti a casa al caldo (+5% morale, serata salva!). Se ti sgamano online, ti trascinano fuori lo stesso!
            </div>
          </button>

          <button type="button" class="decision-card work" data-action="attend">
            <div class="decision-head">
              <span>🎂 Vai al Compleanno di ${info.friendName}</span>
              <span class="decision-tag">-${info.dinnerCost} € · -${info.moraleDebuffPct}%</span>
            </div>
            <div class="decision-desc">
              Ti rassegni, paghi il conto della cena e resti fuori casa dalle 20:00 fino alle ${gs.getBedtimeLabel()}.
            </div>
          </button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🎂 Evento Casuale Weekend · Dalle 20:00</div>
            <h2 class="modal-title">🎂 Compleanno di ${info.friendName}</h2>
            <div class="modal-sub">Giorno ${gs.dayNumber} · ${gs.weekdayName} · ${gs.clockText}</div>
          </div>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="dodge"]')?.addEventListener('click', () => {
      const res = this.gameState.tryDodgeFriendBirthday();
      if (res.ok) {
        this._result = res;
        this.render();
      }
    });
    this.root.querySelector('[data-action="attend"]')?.addEventListener('click', () => {
      const res = this.gameState.attendFriendBirthday();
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

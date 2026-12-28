import { formatNum } from '../game/utils/MoneyFormat.js';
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

  /** surprise = festa a sorpresa del Berò (v5.34.0) invece del compleanno di un amico. */
  open({ surprise = false } = {}) {
    this._surprise = surprise;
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
    if (this._surprise) {
      this._renderSurprise();
      return;
    }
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
          ⏰ Ora sono le <strong>${gs.clockText}</strong> · Saldo: <strong>${formatNum(gs.money)} €</strong>
        </div>
        <button type="button" class="btn-primary" data-action="close">Continua</button>
      `;
    } else {
      const juveNote = info.hasJuveSameEvening
        ? `<div class="result-banner loss">
            <div class="result-title">⚫⚪ STASERA GIOCA ANCHE LA JUVENTUS!</div>
            <div class="result-quote">
              Andare a un compleanno nella sera della Juve è una vera tortura... ma la disperazione del Berò potrebbe ispirare una scusa da maestro!
            </div>
          </div>`
        : '';

      const sickNote = info.isSickOrInjured
        ? `<div class="result-banner win">
            <div class="result-title">🤒 Scusa di Ferro</div>
            <div class="result-quote">Sei già a casa mezzo acciaccato: stavolta la scusa regge molto meglio!</div>
          </div>`
        : '';

      bodyHtml = `
        <div class="morning-subcard">
          🎂 Sono le <strong>20:00</strong>! C’è il <strong>Compleanno di ${info.friendName}</strong> da <em>${info.venue}</em>.<br/>
          Se decidi di andare ti porta via la serata fino alle <strong>${gs.getBedtimeLabel()}</strong> (conto cena circa <strong>${formatNum(info.dinnerCost)} €</strong>).
        </div>
        ${juveNote}
        ${sickNote}

        <div class="decision-stack">
          <button type="button" class="decision-card giaguaro" data-action="dodge">
            <div class="decision-head">
              <span>🐆 Mossa del Giaguaro (Fingi di star male e pacca!)</span>
              <span class="decision-tag">Tenta il pacco</span>
            </div>
            <div class="decision-desc">
              Manda un vocale con la voce roca fingendo di non stare bene e incrocia le dita...
            </div>
          </button>

          <button type="button" class="decision-card work" data-action="attend">
            <div class="decision-head">
              <span>🎂 Vai al Compleanno di ${info.friendName}</span>
              <span class="decision-tag">~${formatNum(info.dinnerCost)} €</span>
            </div>
            <div class="decision-desc">
              Ti rassegni, esci a cena con gli amici e rientri tardi.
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

  _renderSurprise() {
    const gs = this.gameState;
    const r = this._result;
    const body = r
      ? `
        <div class="result-banner win surprise-bday">
          <div class="result-title">🎁 +${formatNum(r.gift)} €! Saldo raddoppiato!</div>
          <div class="result-quote">"Tanti auguri Berò! Tutto quello che hai, te lo raddoppio io." — La Friggitora</div>
        </div>
        <div class="morning-subcard">💰 Saldo: <strong>${formatNum(gs.money)} €</strong> · 🎂 Missione del compleanno fatta!</div>
        <button type="button" class="btn-primary big-tap-btn" data-action="close">🥳 Grazie mamma!</button>`
      : `
        <div class="result-banner win surprise-bday">
          <div class="result-title">🎉 SORPRESAAA! È IL TUO COMPLEANNO!</div>
          <div class="result-quote">Luci spente, una torta in mezzo alla Cucina e venti Friggitore che ballano. Il regalo? Il tuo saldo, raddoppiato.</div>
        </div>
        <div class="morning-subcard">💰 Saldo attuale: <strong>${formatNum(gs.money)} €</strong> → dopo il regalo: <strong>${formatNum(Math.max(0, gs.money) * 2)} €</strong></div>
        <button type="button" class="btn-primary big-tap-btn" data-action="surprise-gift">🎁 Scarta il regalo!</button>`;
    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🎂 Festa a sorpresa · Cucina del Berò</div>
            <h2 class="modal-title">🎂 Buon compleanno, Berò!</h2>
            <div class="modal-sub">Giorno ${gs.dayNumber} · ${gs.weekdayName} · ${gs.clockText}</div>
          </div>
        </div>
        <div class="modal-body">${body}</div>
      </div>
    `;
    this.root.querySelectorAll('[data-action="close"]').forEach((b) => b.addEventListener('click', () => this.close()));
    this.root.querySelector('[data-action="surprise-gift"]')?.addEventListener('click', () => {
      const res = this.gameState.claimSurpriseBirthday();
      if (res.ok) {
        this._result = res;
        this.render();
      } else this.close();
    });
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

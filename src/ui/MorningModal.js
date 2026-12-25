import { DayPhase } from '../game/GameState.js';

export class MorningModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onWakeInBedroom: () => void, onGoToKitchen: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._bedLog = '';
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open() {
    this._bedLog = '';
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const outcome = gs.todayFlags.morningOutcome;
    const isStillInBed = gs.dayPhase === DayPhase.MORNING && !outcome;

    let bodyHtml = '';

    if (isStillInBed) {
      const leaveBanner = gs.leaveType
        ? `
          <div class="result-banner info">
            <div class="result-title">
              ${gs.leaveType === 'injury' ? `🩹 Sei in Infortunio (${gs.leaveDaysLeft} giorni rimasti)` : `🤒 Sei in Malattia (${gs.leaveDaysLeft} giorni rimasti)`}
            </div>
            <div class="result-quote">Niente muletto nella serra di fiori oggi! Hai tutta la giornata libera a casa.</div>
          </div>
        `
        : `
          <div class="morning-subcard">
            🚜 <strong>Turno in Serra di Fiori (7 giorni su 7):</strong> sei operatore di muletto senza giorno di riposo. Decidi se alzarti o fare la <em>Mossa del Giaguaro</em>!
          </div>
        `;

      const mainDecisionHtml = gs.leaveType
        ? `
          <button type="button" class="decision-card giaguaro" data-action="leave-home">
            <div class="decision-head">
              <span>${gs.leaveType === 'injury' ? '🩹' : '🤒'} Resta a Casa e Ritira Indennità</span>
              <span class="decision-tag">+${gs.leaveType === 'injury' ? 45 : 35} €</span>
            </div>
            <div class="decision-desc">Ti svegli alle 12:30. Puoi nerdare al PC e scommettere su Pranzo, Merenda e Cena!</div>
          </button>
        `
        : `
          <button type="button" class="decision-card work" data-action="work">
            <div class="decision-head">
              <span>🚜 Vai a Lavoro (Muletto in Serra)</span>
              <span class="decision-tag">+80 € / Rischio</span>
            </div>
            <div class="decision-desc">
              Pranzo saltato (dato dal lavoro), torni alle 16:30. Probabilità di <strong>🤒 Malattia</strong> (resto settimana) o <strong>🩹 Infortunio</strong> (14 giorni a casa!).
            </div>
          </button>

          <button type="button" class="decision-card giaguaro" data-action="giaguaro">
            <div class="decision-head">
              <span>🐆 Mossa del Giaguaro (Continua a dormire)</span>
              <span class="decision-tag">12:30 · 0 €</span>
            </div>
            <div class="decision-desc">
              Fai finta di non sentire le sveglie e salti il lavoro! Ti svegli alle 12:30 e NON perdi il Pranzo della Friggitora.
            </div>
          </button>
        `;

      const eventBanner = gs.dailyEvent
        ? `
          <div class="result-banner win">
            <div class="result-title">${gs.dailyEvent.title}</div>
            <div class="result-quote">${gs.dailyEvent.desc}</div>
          </div>
        `
        : '';

      const mechanicBanner = gs.isJeepAtMechanic()
        ? `
          <div class="result-banner loss">
            <div class="result-title">🔧 Jeep Avenger dal Meccanico (${gs.jeep.mechanicDaysLeft}g rimasti)</div>
            <div class="result-quote">${gs.jeep.mechanicReason} Oggi si va senza Jeep!</div>
          </div>
        `
        : '';

      bodyHtml = `
        ${eventBanner}
        ${mechanicBanner}
        ${leaveBanner}
        ${this._bedLog ? `<div class="whatsapp-hint"><div class="whatsapp-text">${this._bedLog}</div></div>` : ''}

        <div class="shop-section-title">🛏️ Prima di svegliarti (sotto le coperte)</div>
        <div class="bed-actions-grid">
          <button type="button" class="bed-btn" data-action="insta" ${gs.todayFlags.scrolledInsta ? 'disabled' : ''}>
            <span class="bed-btn-icon">📱</span>
            <strong>Scrolla Instagram</strong>
            <small>${gs.todayFlags.scrolledInsta ? 'Fatto ✓' : '+3% menù oggi'}</small>
          </button>
          <button type="button" class="bed-btn" data-action="donnine" ${gs.todayFlags.watchedDonnine ? 'disabled' : ''}>
            <span class="bed-btn-icon">👀</span>
            <strong>Guarda le Donnine</strong>
            <small>${gs.todayFlags.watchedDonnine ? 'Fatto ✓' : '+7% morale oggi'}</small>
          </button>
        </div>
        ${
          gs.hasConsole('steamdeck') && gs.getConsolePlaysLeft('steamdeck') > 0
            ? `<button type="button" class="btn-secondary" data-action="steamdeck-bed">📟 Gioca alla Steam Deck sotto le coperte (${gs.getConsolePlaysLeft('steamdeck')}/3)</button>`
            : ''
        }

        <div class="shop-section-title">⏰ Cosa fai oggi?</div>
        <div class="decision-stack">
          ${mainDecisionHtml}
        </div>
      `;
    } else if (outcome) {
      const tone =
        outcome.type === 'worked' ? 'info' : 'win';
      bodyHtml = `
        <div class="result-banner ${tone}">
          <div class="result-title">${outcome.title}</div>
          <div class="result-quote">${outcome.description}</div>
        </div>

        <div class="morning-summary">
          <div>⏰ Ora attuale: <strong>${gs.clockText}</strong></div>
          <div>💶 Saldo Berò: <strong>${gs.money} €</strong></div>
          <div>🔥 Bonus vincite oggi: <strong>+${gs.getPassiveBonusPct()}%</strong></div>
        </div>

        <div class="result-actions">
          <button type="button" class="btn-primary" data-action="wake-bedroom">
            🖥️ Alzati in Camera di Berò (PC 3 Schermi)
          </button>
          <button type="button" class="btn-secondary" data-action="go-kitchen">
            🍳 Vai subito in Cucina / Casinò
          </button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera di Berò · Sveglia ${gs.clockText}</div>
            <h2 class="modal-title">☀️ Giorno ${gs.dayNumber} · ${gs.weekdayName}</h2>
            <div class="modal-sub">
              Saldo: <strong>${gs.money} €</strong> · Bonus oggi: <strong>+${gs.getPassiveBonusPct()}%</strong>
            </div>
          </div>
        </div>
        <div class="modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const buttons = this.root.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;

        if (action === 'insta') {
          const res = this.gameState.doScrollInstagram();
          this._bedLog = res.text;
          this.render();
          return;
        }

        if (action === 'donnine') {
          const res = this.gameState.doWatchDonnine();
          this._bedLog = res.text;
          this.render();
          return;
        }

        if (action === 'work') {
          if (typeof this.callbacks.onStartWorkShift === 'function') {
            this.close();
            this.callbacks.onStartWorkShift();
          } else {
            this.gameState.applyWorkShiftOutcome('worked', 0);
            this.render();
          }
          return;
        }

        if (action === 'giaguaro') {
          if (typeof this.callbacks.onStartBossCall === 'function' && Math.random() < 0.5) {
            this.close();
            this.callbacks.onStartBossCall();
          } else {
            this.gameState.chooseGiaguaro();
            this.render();
          }
          return;
        }

        if (action === 'leave-home') {
          this.gameState.chooseStayHomeOnLeave();
          this.render();
          return;
        }

        if (action === 'wake-bedroom') {
          this.close();
          this.callbacks.onWakeInBedroom?.();
          return;
        }

        if (action === 'go-kitchen') {
          this.close();
          this.callbacks.onGoToKitchen?.();
          return;
        }

        if (action === 'steamdeck-bed') {
          this.close();
          this.callbacks.onPlaySteamDeck?.();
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

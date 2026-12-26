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
    this._pickingVehicle = false;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open() {
    this._bedLog = '';
    this._pickingVehicle = false;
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
          <div class="result-banner ${gs.leaveType === 'scooter_crash' ? 'loss' : 'info'}">
            <div class="result-title">
              ${
                gs.leaveType === 'scooter_crash'
                  ? `🚑 Infortunio Grave Liberty 150S (${gs.leaveDaysLeft}g rimasti)`
                  : gs.leaveType === 'injury'
                    ? `🩹 Sei in Infortunio (${gs.leaveDaysLeft} giorni rimasti)`
                    : `🤒 Sei in Malattia (${gs.leaveDaysLeft} giorni rimasti)`
              }
            </div>
            <div class="result-quote">
              ${
                gs.leaveType === 'scooter_crash'
                  ? 'Sei stato investito col motorino: riposo forzato a casa! Non puoi uscire né andare a donnine fino a guarigione.'
                  : 'Niente muletto nella serra di fiori oggi! Hai tutta la giornata libera a casa.'
              }
            </div>
          </div>
        `
        : `
          <div class="morning-subcard">
            🚜 <strong>Turno in Serra di Fiori (7 giorni su 7):</strong> sei operatore di muletto senza giorno di riposo. Ogni turno lavorato maturi <strong>+0.25g di ferie</strong> (accumulate: <strong>${(gs.vacationDays || 0).toFixed(2)}g</strong>).
          </div>
        `;

      const canPickJeep = gs.jeep.owned && !gs.isJeepAtMechanic();
      const canPickScooter = Boolean(gs.scooterOwned);

      const mainDecisionHtml = gs.leaveType
        ? `
          <button type="button" class="decision-card giaguaro" data-action="leave-home">
            <div class="decision-head">
              <span>${gs.leaveType === 'scooter_crash' ? '🚑' : gs.leaveType === 'injury' ? '🩹' : '🤒'} Resta a Casa e Ritira Indennità</span>
              <span class="decision-tag">+${Math.round((gs.leaveType === 'scooter_crash' ? 50 : gs.leaveType === 'injury' ? 45 : 35) * gs.getEffortMultiplier())} €</span>
            </div>
            <div class="decision-desc">Ti svegli alle 12:30. Puoi giocare al PC (Rocket League, Console) e scommettere su Pranzo, Merenda e Cena!</div>
          </button>
        `
        : this._pickingVehicle
          ? `
            <div class="morning-subcard">🚦 <strong>Scegli con quale veicolo andare in Serra:</strong></div>
            <button type="button" class="decision-card work" data-action="work-vehicle" data-vehicle="bus">
              <div class="decision-head">
                <span>🚶 A Piedi / Autobus</span>
                <span class="decision-tag">Standard (+0 €)</span>
              </div>
              <div class="decision-desc">Arrivi in serra senza rischi stradali, paga base del turno.</div>
            </button>
            ${
              canPickScooter
                ? `<button type="button" class="decision-card pec" data-action="work-vehicle" data-vehicle="liberty">
                    <div class="decision-head">
                      <span>🛵 Motorino Liberty 150S</span>
                      <span class="decision-tag">+15 € · ⚠️ Rischio</span>
                    </div>
                    <div class="decision-desc">Sfrecci nel traffico (+15 € extra!), ma c'è una bassa probabilità di grande incidente (1 mese bloccato a casa!).</div>
                  </button>`
                : ''
            }
            ${
              canPickJeep
                ? `<button type="button" class="decision-card giaguaro" data-action="work-vehicle" data-vehicle="jeep">
                    <div class="decision-head">
                      <span>🚙 Jeep Avenger</span>
                      <span class="decision-tag">+30 € · Sicura</span>
                    </div>
                    <div class="decision-desc">Arrivi da vero re del parcheggio (+30 € extra, zero rischi stradali!).</div>
                  </button>`
                : ''
            }
            <button type="button" class="btn-secondary" data-action="cancel-vehicle">← Indietro</button>
          `
          : `
          <button type="button" class="decision-card work" data-action="work">
            <div class="decision-head">
              <span>🚜 Vai a Lavoro (Muletto in Serra)</span>
              <span class="decision-tag">${canPickScooter || canPickJeep ? 'Scegli Veicolo' : '+80 € / Rischio'}</span>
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

          ${
            (gs.vacationDays || 0) >= 1
              ? `<button type="button" class="decision-card rl" data-action="ferie">
                  <div class="decision-head">
                    <span>🏖️ "Oh raga, ma io c'ho le ferie da fare"</span>
                    <span class="decision-tag">12:30 · +${Math.round(80 * gs.getEffortMultiplier())} € · Hai ${gs.vacationDays.toFixed(2)}g</span>
                  </div>
                  <div class="decision-desc">
                    Usa <strong>1.00 giorno di ferie</strong> accumulate lavorando! Pagato come un turno intero, Pranzo salvo e zero sospetti dal Babbo!
                  </div>
                </button>`
              : ''
          }
        `;

      const calEventBanner = gs.calendarEvent
        ? `
          <div class="result-banner win">
            <div class="result-title">📅 ${gs.calendarEvent.title}</div>
            <div class="result-quote">${gs.calendarEvent.desc}</div>
          </div>
        `
        : '';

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

      const lazyBanner = gs.lazyPenaltyActive
        ? `
          <div class="result-banner loss">
            <div class="result-title">😴 Malus Letargo Attivo (-25% guadagni!)</div>
            <div class="result-quote">Hai dormito troppo spesso senza giocare! Fai almeno 2 azioni oggi per rimuovere il malus.</div>
          </div>
        `
        : '';

      const juveScheduleBanner = gs.juveMatch
        ? `
          <div class="result-banner juve-schedule">
            <div class="result-title">⚫⚪ STASERA GIOCA LA JUVENTUS! (${gs.juveMatch.kickoffLabel})</div>
            <div class="result-quote">Juventus vs <strong>${gs.juveMatch.opponent}</strong> alle ${gs.juveMatch.kickoffLabel}: quando inizia, tutto si ferma finché non la guardi!</div>
          </div>
        `
        : '';

      const momAwayBanner = gs.isMomAway()
        ? `
          <div class="result-banner info">
            <div class="result-title">🧳 La Friggitora è Assente (${gs.momAwayDaysLeft}g rimasti)!</div>
            <div class="result-quote">${gs.momAwayReason} In cucina devi cucinarti <strong>cibo spazzatura</strong> da solo oppure ordinare da <strong>Asporto</strong>!</div>
          </div>
        `
        : '';

      const birthdayBanner = gs.friendBirthday
        ? `
          <div class="result-banner loss">
            <div class="result-title">🎂 STASERA COMPLEANNO DI ${gs.friendBirthday.friendName.toUpperCase()}! (dalle 20:00)</div>
            <div class="result-quote">Cena da ${gs.friendBirthday.venue}: alle 20:00 dovrai decidere se andare (perdi soldi e morale) o tentare la <strong>Mossa del Giaguaro</strong> per restare a casa!</div>
          </div>
        `
        : '';

      bodyHtml = `
        ${juveScheduleBanner}
        ${birthdayBanner}
        ${calEventBanner}
        ${momAwayBanner}
        ${eventBanner}
        ${lazyBanner}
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
        outcome.type === 'allnighter_wake' ? 'loss' : outcome.type === 'worked' ? 'info' : 'win';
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
          const hasAnyVehicle =
            Boolean(this.gameState.scooterOwned) ||
            (this.gameState.jeep.owned && !this.gameState.isJeepAtMechanic());
          if (hasAnyVehicle) {
            this._pickingVehicle = true;
            this.render();
            return;
          }
          if (typeof this.callbacks.onStartWorkShift === 'function') {
            this.close();
            this.callbacks.onStartWorkShift('bus');
          } else {
            this.gameState.applyWorkShiftOutcome('worked', 0, 'bus');
            this.render();
          }
          return;
        }

        if (action === 'work-vehicle') {
          const vehicle = btn.dataset.vehicle || 'bus';
          this._pickingVehicle = false;
          if (typeof this.callbacks.onStartWorkShift === 'function') {
            this.close();
            this.callbacks.onStartWorkShift(vehicle);
          } else {
            this.gameState.applyWorkShiftOutcome('worked', 0, vehicle);
            this.render();
          }
          return;
        }

        if (action === 'cancel-vehicle') {
          this._pickingVehicle = false;
          this.render();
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

        if (action === 'ferie') {
          this.gameState.chooseFerie();
          this.render();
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

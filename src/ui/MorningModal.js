import { DayPhase } from '../game/GameState.js';
import { capoForecastText, capoRecallText } from './CapoText.js';
import { familyFuelHtml } from './FamilyFuel.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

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
    this._chipOpen = -1;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open() {
    this._bedLog = '';
    this._chipOpen = -1;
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

  /** v5.61.0: barra del Sospetto del Capo della Serra (o la sua chiamata, se è al massimo). */
  /** 🧭 Primo mattino guidato (v5.65.0): solo le due scelte, ognuna spiegata. */
  _guideMorningHtml(gs, mainDecisionHtml) {
    const decisions = mainDecisionHtml.replace(this._bossSuspicionHtml(gs), '');
    return `
      <div class="guide-morning">
        <div class="guide-morning-kicker">🧭 Primo giorno · Passo 1 di 7</div>
        <div class="guide-morning-title">Come inizi la giornata?</div>
        <div class="guide-morning-row">🚜 <strong>Vai a lavoro</strong>: paga sicura, ma passi la giornata in serra fino alle 16:30 e salti il pranzo.</div>
        <div class="guide-morning-row">🐆 <strong>Mossa del Giaguaro</strong>: resti a letto fino alle 12:30 e giochi tutto il giorno. Il Capo della Serra però si insospettisce, e un giorno in serra lo calma.</div>
      </div>
      <div class="decision-stack">${decisions}</div>
    `;
  }

  _bossSuspicionHtml(gs) {
    const s = gs.getBossSuspicionStatus?.();
    if (!s) return '';
    if (gs.todayFlags.bossForcedWork) {
      return `
        <div class="result-banner loss boss-call">
          <div class="result-title">📞 Il Capo della Serra: "Ti voglio qui fra mezz'ora!"</div>
          <div class="result-quote">La Mossa del Giaguaro stavolta non attacca: con il Sospetto al massimo ti ha chiamato prima che chiudessi gli occhi. Oggi si va in serra.</div>
        </div>`;
    }
    const tone = s.maxed ? 'max' : s.warn ? 'warn' : s.value <= 30 ? 'calm' : 'mid';
    const note = s.maxed
      ? 'Al massimo: niente Mossa del Giaguaro, ferie né vacanze finché non lavori un giorno.'
      : s.warn
        ? `Attento: la prossima Mossa del Giaguaro vale +${s.nextGiaguaro}. Al massimo devi andare a lavorare.`
        : `Prossima Mossa del Giaguaro: +${s.nextGiaguaro}${s.streak ? ` (${s.streak} di fila)` : ''} · un giorno di lavoro lo abbassa di 50.`;
    return `
      <div class="boss-susp ${tone}">
        <div class="boss-susp-head"><span>📞 Sospetto del Capo della Serra</span><strong>${s.value}/${s.max}</strong></div>
        <div class="boss-susp-bar"><div style="width:${s.pct}%"></div></div>
        ${s.maxed || s.warn ? `<div class="boss-susp-note">${note}</div>` : ''}
      </div>`;
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const outcome = gs.todayFlags.morningOutcome;
    const isStillInBed = gs.dayPhase === DayPhase.MORNING && !outcome;

    let bodyHtml = '';

    if (isStillInBed) {
      const canPickJeep = gs.jeep.owned && !gs.isJeepAtMechanic();
      const canPickScooter = Boolean(gs.scooterOwned);

      const mainDecisionHtml = gs.leaveType
        ? `
          <button type="button" class="decision-card giaguaro" data-action="leave-home">
            <div class="decision-head">
              <span>${gs.leaveType === 'scooter_crash' ? '🚑' : gs.leaveType === 'injury' ? '🩹' : '🤒'} Resta a casa e ritira l’indennità</span>
              <span class="decision-tag">+${formatNum(gs.getScaledReward(gs.leaveType === 'scooter_crash' ? 50 : gs.leaveType === 'injury' ? 45 : 35))} €</span>
            </div>
            <div class="decision-desc">Ti alzi alle 12:30 e hai tutta la giornata libera.</div>
          </button>
        `
        : this._pickingVehicle
          ? `
            <div class="morning-subcard">🚦 <strong>Con cosa vai in serra?</strong></div>
            <button type="button" class="decision-card work" data-action="work-vehicle" data-vehicle="bus">
              <div class="decision-head"><span>🚶 A piedi / Autobus</span><span class="decision-tag">+0 €</span></div>
              <div class="decision-desc">Nessun rischio per strada, paga base.</div>
            </button>
            ${
              canPickScooter
                ? `<button type="button" class="decision-card pec" data-action="work-vehicle" data-vehicle="liberty">
                    <div class="decision-head"><span>🛵 Liberty 150S</span><span class="decision-tag">+${formatNum(gs.getScaledReward(15))} €</span></div>
                    <div class="decision-desc">Sfrecci nel traffico verso la serra.</div>
                  </button>`
                : ''
            }
            ${
              canPickJeep
                ? `<button type="button" class="decision-card giaguaro" data-action="work-vehicle" data-vehicle="jeep">
                    <div class="decision-head"><span>🚙 Jeep Avenger</span><span class="decision-tag">+${formatNum(gs.getScaledReward(30))} € · Sicura</span></div>
                    <div class="decision-desc">Arrivi da re del parcheggio, zero rischi.</div>
                  </button>`
                : ''
            }
            <button type="button" class="btn-secondary" data-action="cancel-vehicle">← Indietro</button>
          `
          : gs.isCapoActive?.()
            ? this._capoMorningHtml(gs)
            : `
          ${this._bossSuspicionHtml(gs)}
          <button type="button" class="decision-card work" data-action="work">
            <div class="decision-head">
              <span>🚜 Vai a lavoro</span>
              <span class="decision-tag">${canPickScooter || canPickJeep ? 'fino alle 16:30' : `+${formatNum(gs.getScaledReward(80))} € · fino alle 16:30`}</span>
            </div>
            <div class="decision-desc">Paga sicura e Sospetto del Capo giù, ma salti il pranzo.</div>
          </button>
          ${gs.todayFlags.bossForcedWork ? '' : `<button type="button" class="decision-card giaguaro ${gs.isBossSuspicionMax() ? 'boss-maxed' : ''}" data-action="giaguaro">
            <div class="decision-head">
              <span>🐆 Mossa del Giaguaro</span>
              <span class="decision-tag">12:30 · 0 €</span>
            </div>
            <div class="decision-desc">${gs.isBossSuspicionMax() ? 'Col Sospetto al massimo il Capo ti chiama di sicuro.' : 'Dormi fino alle 12:30 e giochi tutto il giorno.'}</div>
          </button>`}
          ${
            (gs.vacationDays || 0) >= 1 && !gs.isBossSuspicionMax()
              ? `<button type="button" class="decision-card rl" data-action="ferie">
                  <div class="decision-head">
                    <span>🏖️ "Oh raga, c’ho le ferie da fare"</span>
                    <span class="decision-tag">+${formatNum(gs.getScaledReward(80))} € · ${gs.vacationDays.toFixed(2)}g</span>
                  </div>
                  <div class="decision-desc">Usi 1 giorno di ferie: turno pagato e pranzo salvo.</div>
                </button>`
              : ''
          }
        `;

      // v5.69.0: le notizie del giorno sono chip piccole; tocchi e leggi il dettaglio.
      const chips = [];
      if (gs.leaveType) {
        const crash = gs.leaveType === 'scooter_crash';
        chips.push({
          icon: crash ? '🚑' : gs.leaveType === 'injury' ? '🩹' : '🤒',
          label: `${crash ? 'Incidente' : gs.leaveType === 'injury' ? 'Infortunio' : 'Malattia'} · ${gs.leaveDaysLeft}g`,
          tone: 'loss',
          detail: crash ? 'Investito col motorino: riposo forzato a casa finché non guarisci.' : 'Niente serra oggi: giornata libera a casa.',
        });
      }
      if (gs.juveMatch) chips.push({ icon: '⚫⚪', label: `Juve ${gs.juveMatch.kickoffLabel}`, tone: 'juve', detail: `Juventus vs <strong>${gs.juveMatch.opponent}</strong> alle ${gs.juveMatch.kickoffLabel}: quando inizia, tutto si ferma finché non la guardi in TV.` });
      if (gs.friendBirthday) chips.push({ icon: '🎂', label: `${gs.friendBirthday.friendName} · 20:00`, tone: 'loss', detail: `Stasera alle 20:00 cena di compleanno da ${gs.friendBirthday.venue}.` });
      if (gs.calendarEvent) chips.push({ icon: '📅', label: gs.calendarEvent.title, tone: 'win', detail: gs.calendarEvent.desc });
      const shownEvent = gs.getShownDailyEvent();
      if (shownEvent) chips.push({ icon: '', label: shownEvent.title, tone: 'win', detail: shownEvent.desc });
      if (gs.isMomAway()) chips.push({ icon: '🧳', label: `Friggitora via · ${gs.momAwayDaysLeft}g`, tone: 'info', detail: `${gs.momAwayReason} In cucina: cibo spazzatura o Asporto.` });
      if (gs.isJeepAtMechanic()) chips.push({ icon: '🔧', label: `Jeep dal meccanico · ${gs.jeep.mechanicDaysLeft}g`, tone: 'loss', detail: `${gs.jeep.mechanicReason} Oggi niente Jeep.` });
      const openChip = chips[this._chipOpen] || null;
      const chipsHtml = chips.length
        ? `<div class="morning-chips">${chips
            .map((ch, i) => `<button type="button" class="morning-chip ${ch.tone} ${i === this._chipOpen ? 'open' : ''}" data-chip="${i}">${ch.icon ? `${ch.icon} ` : ''}${ch.label}</button>`)
            .join('')}</div>
           ${openChip ? `<div class="morning-chip-detail ${openChip.tone}">${openChip.detail}</div>` : ''}`
        : '';

      // Un solo avviso grande, solo quando conta davvero.
      const lazyBanner = gs.lazyPenaltyActive
        ? `<div class="result-banner loss"><div class="result-title">😴 Malus Letargo (−25% guadagni)</div><div class="result-quote">Fai almeno 2 azioni oggi per toglierlo.</div></div>`
        : '';

      const acts = gs.getMorningActivities();
      const bedHtml = acts.length
        ? `<div class="shop-section-title">🛏️ Sotto le coperte</div>
           <div class="bed-actions-grid">${acts
             .map(
               (a) => `<button type="button" class="bed-btn" data-action="morning-act" data-id="${a.id}" ${a.done ? 'disabled' : ''}>
                 <span class="bed-btn-icon">${a.icon}</span>
                 <strong>${a.name}</strong>
                 <small>${a.done ? 'Fatto ✓' : a.desc}</small>
                 <span class="bed-btn-bonus">+${a.bonus}%</span>
               </button>`
             )
             .join('')}</div>`
        : '';

      if (gs.isGuideStep?.('morning')) bodyHtml = this._guideMorningHtml(gs, mainDecisionHtml);
      else bodyHtml = `
        ${chipsHtml}
        ${lazyBanner}
        ${familyFuelHtml(gs)}
        ${this._bedLog ? `<div class="whatsapp-hint"><div class="whatsapp-text">${this._bedLog}</div></div>` : ''}
        ${bedHtml}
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
          <div>💶 Saldo Berò: <strong>${formatNum(gs.money)} €</strong></div>
          <div>🔥 Bonus vincite oggi: <strong>+${gs.getPassiveBonusPct()}%</strong></div>
        </div>

        <div class="result-actions">
          <button type="button" class="btn-primary" data-action="wake-bedroom">
            🖥️ Alzati in Camera del Berò
          </button>
          <button type="button" class="btn-secondary" data-action="go-kitchen">
            🍳 Vai subito in Cucina
          </button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera del Berò · Sveglia ${gs.clockText}</div>
            <h2 class="modal-title">☀️ Giorno ${gs.dayNumber} · ${gs.weekdayName}</h2>
            <div class="modal-sub">
              Saldo: <strong>${formatNum(gs.money)} €</strong> · Bonus oggi: <strong>+${gs.getPassiveBonusPct()}%</strong>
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

  /** Mattino da Capo della Serra (v5.46.0): ufficio o "riunione" a casa. Ferie come prima. */
  _capoMorningHtml(gs) {
    const st = gs.getCapoStatus();
    const ferie =
      (gs.vacationDays || 0) >= 1
        ? `<button type="button" class="decision-card rl" data-action="ferie">
            <div class="decision-head"><span>🏖️ Ferie anche da Capo</span><span class="decision-tag">12:30 · Hai ${gs.vacationDays.toFixed(2)}g</span></div>
            <div class="decision-desc">Il Consiglio non può dire niente.</div>
          </button>`
        : '';
    return `
      <div class="morning-subcard">${this.gameState.getCapoRank()?.icon || '👷'} <strong>Sei ${this.gameState.getCapoTitle()}.</strong> ${st ? `${st.eye.icon} ${st.eye.label} · settimana ${formatNum(st.weekProd)}/${formatNum(st.quota)} piante.` : ''}<br>💬 ${st ? `${st.messenger}: “Oggi il Consiglio passa ${st.windowHint}.”` : ''}${st ? capoForecastText(st) : ''}</div>
      ${st?.recallRisk ? `<div class="morning-subcard capo-recall">${capoRecallText(st.recallRisk)}</div>` : ''}
      ${(() => {
        const reb = gs.getRebellionStatus?.();
        if (reb?.strike) return `<div class="morning-subcard capo-recall">✊ <strong>Sciopero dei Dudu!</strong> ${reb.leader}: “${reb.strike.reason}” Vai al picchetto davanti alla serra, o chiamalo dall’app 🌿 Serra.</div>`;
        return reb && reb.morale < 30 ? `<div class="morning-subcard">${reb.mood.icon} I Dudu mugugnano: alza il Morale dall’app 🌿 Serra, o sarà sciopero.</div>` : '';
      })()}
      <button type="button" class="decision-card work" data-action="capo-office">
        <div class="decision-head"><span>🏢 Vai in ufficio</span><span class="decision-tag">fino alle 16:30</span></div>
        <div class="decision-desc">Il Consiglio ti vede: Sospetto giù e serra più produttiva.</div>
      </button>
      <button type="button" class="decision-card giaguaro" data-action="capo-home">
        <div class="decision-head"><span>📵 Resta a casa (il Capo è “in riunione”)</span><span class="decision-tag">12:30</span></div>
        <div class="decision-desc">I Dudu lavorano, tu no. Il Sospetto sale un po’.</div>
      </button>
      ${ferie}`;
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-chip]').forEach((chip) =>
      chip.addEventListener('click', () => {
        const i = Number(chip.dataset.chip);
        this._chipOpen = this._chipOpen === i ? -1 : i;
        this.render();
      })
    );
    const buttons = this.root.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;

        if (action === 'family-fuel') {
          this.gameState.payFamilyFuel(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'morning-act') {
          const res = this.gameState.doMorningActivity(btn.dataset.id);
          this._bedLog = res.text;
          this.render();
          return;
        }

        if (action === 'capo-office') {
          this.gameState.capoGoToOffice();
          this.render();
          return;
        }
        if (action === 'capo-home') {
          this.gameState.capoStayHome();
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
          // v5.61.0: Sospetto del Capo al massimo → il Capo chiama e oggi si lavora
          if (this.gameState.isBossSuspicionMax()) {
            this.gameState.failGiaguaroForBoss();
            this.render();
            return;
          }
          // v5.65.0: nel primo mattino guidato il Giaguaro riesce sempre.
          const guided = this.gameState.isGuideStep?.('morning');
          if (!guided && typeof this.callbacks.onStartBossCall === 'function' && Math.random() < 0.5) {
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

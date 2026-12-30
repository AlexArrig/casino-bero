import { getNextCalendarHighlight } from '../game/ExpansionCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { SCHEDINA_RULES, formArrow } from '../game/SchedinaEngine.js';

export class TvHubModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenPolpo?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'tg'; // 'tg' | 'schedina' | 'juve'
    this._tgResult = null;
    this._picks = {};
    this._stake = 50;
    this._schedinaMsg = '';
    this._schedinaTone = 'info';
    this._schedView = 'play'; // 'play' | 'table'
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(defaultTab = 'tg') {
    this.tab = defaultTab;
    this._tgResult = null;
    this._picks = {};
    this._schedinaMsg = '';
    this._stake = this.gameState.resolveDefaultStake(this.gameState.getGameBetPresets(), null);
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

  /** v5.88.0: palinsesto dei quiz della sera (Giovedì alle 19:00, a settimane alterne). */
  _quizScheduleHtml(gs) {
    const status = gs.getTvQuizStatus?.();
    const list = gs.getTvQuizSchedule?.(29) || [];
    const when = (m) => (m.inDays === 0 ? 'Stasera' : m.inDays === 1 ? 'Domani' : `${m.weekday} · tra ${m.inDays} giorni`);
    const rows = list
      .map(
        (m) => `
        <div class="juve-cal-row ${m.played ? 'played' : ''} ${m.inDays === 0 && status?.onAir ? 'live' : ''}">
          <div class="juve-cal-when"><strong>${when(m)}</strong><span>G${m.day} · ⏰ 19:00</span></div>
          <div class="juve-cal-match">${m.show.icon} <strong>${m.show.name}</strong><em>${m.show.tagline}</em></div>
          <div class="juve-cal-tag">${m.played ? '✅ Giocato' : m.inDays === 0 && status?.onAir ? '🔴 IN ONDA' : '📺'}</div>
        </div>`
      )
      .join('');
    const live = status
      ? status.onAir
        ? `<div class="result-banner win"><div class="result-title">🔴 In onda: ${status.show.icon} ${status.show.name}</div><div class="result-quote">Conduce ${status.show.host}. Giocare ti porta via tutta la sera: finita la puntata si va a dormire.</div></div>
           <button type="button" class="btn-primary" data-action="open-quiz">🎬 Entra in studio e gioca</button>`
        : `<div class="morning-subcard">${status.show.icon} <strong>${status.show.name}</strong> stasera · ${status.reason}</div>`
      : '';
    return `
      ${live}
      <div class="morning-subcard">🎤 Ogni <strong>Giovedì alle 19:00</strong> c’è un quiz in TV, a settimane alterne: <strong>Saraberò</strong> (indovina le canzoni della Soundtrack del Berò) e <strong>Chi vuol essere Berò?</strong> (15 domande sul gioco, sulla serra, sui fiori e sul muletto). Si gioca una volta a puntata, i premi sono alti.</div>
      <div class="shop-section-title">📅 Palinsesto delle prossime settimane</div>
      ${rows ? `<div class="juve-cal-list">${rows}</div>` : ''}
    `;
  }

  /** v5.86.0: calendario delle partite della Juventus (prossime 2 settimane). */
  _juveScheduleHtml(gs) {
    const list = gs.getJuveSchedule(14);
    const when = (m) => (m.inDays === 0 ? 'Oggi' : m.inDays === 1 ? 'Domani' : `${m.weekday} · tra ${m.inDays} giorni`);
    const rows = list
      .map(
        (m) => `
        <div class="juve-cal-row ${m.friendly ? 'friendly' : ''} ${m.played ? 'played' : ''} ${m.live ? 'live' : ''}">
          <div class="juve-cal-when"><strong>${when(m)}</strong><span>G${m.day} · ⏰ ${m.kickoffLabel}</span></div>
          <div class="juve-cal-match">Juventus <span>vs</span> <strong>${m.opponent}</strong>${m.friendly ? '<em>🎁 Amichevole a sorpresa</em>' : ''}</div>
          <div class="juve-cal-tag">${m.played ? '✅ Vista' : m.live ? '🔴 LIVE' : m.friendly ? '🎁' : '📺'}</div>
        </div>`
      )
      .join('');
    return `
      <div class="morning-subcard">⚫⚪ Le partite della <strong>Juventus</strong> si guardano dalla TV del Berò in Camera dal calcio d’inizio. In campionato gioca quasi ogni weekend, di Sabato o di Domenica sera.</div>
      <div class="shop-section-title">📅 Calendario delle prossime 2 settimane</div>
      ${rows ? `<div class="juve-cal-list">${rows}</div>` : '<div class="morning-subcard">Nessuna partita nelle prossime 2 settimane: pausa per le nazionali!</div>'}
    `;
  }

  /** v5.69.0: Schedina della Serie A: giornata da 10, risultati e classifica. */
  _schedinaHtml(gs, sched) {
    const msg = this._schedinaMsg ? `<div class="result-banner ${this._schedinaTone}"><div class="result-quote">${this._schedinaMsg}</div></div>` : '';
    const head = `<div class="sched-head"><strong>⚽ Serie A · Giornata ${sched.round + 1}</strong><span>Stagione ${sched.season + 1}</span></div>`;
    const views = `<div class="sched-views">
        <button type="button" class="sched-view ${this._schedView === 'play' ? 'active' : ''}" data-sched-view="play">🎟️ Giornata</button>
        <button type="button" class="sched-view ${this._schedView === 'table' ? 'active' : ''}" data-sched-view="table">🏆 Classifica</button>
      </div>`;
    if (this._schedView === 'table') return `${head}${views}${this._standingsHtml(gs)}`;

    const tk = sched.activeTicket && sched.activeTicket.v === 2 ? sched.activeTicket : null;
    const showResults = sched.roundOver && (!sched.activeTicket || sched.activeTicket.resolved);
    const team = (name, form) => `<span class="sched-team ${name === 'Juventus' ? 'juve' : ''}">${name} <small>${formArrow(form)}</small></span>`;

    if (tk || showResults) {
      const rows = sched.fixtures
        .map((fx) => {
          const pick = tk?.picks[fx.id];
          const known = sched.roundOver && (tk ? tk.resolved : true);
          const res = known ? `<b class="sched-score">${fx.score}</b>` : '<span class="sched-wait">⏳</span>';
          const mark = pick ? (known ? (pick === fx.result ? '✅' : '❌') : '🎟️') : '';
          return `<div class="sched-res-row ${pick ? 'mine' : ''}">
              <span class="sched-res-teams">${team(fx.home, fx.homeForm)} – ${team(fx.away, fx.awayForm)}</span>
              <span class="sched-res-right">${pick ? `<span class="sched-pick">${pick} · ${fx.odds[pick]}</span>` : ''}${res} ${mark}</span>
            </div>`;
        })
        .join('');
      const info = tk
        ? `🎟️ ${tk.count} partite · quota <strong>${tk.totalOdds}x</strong> · puntata <strong>${formatNum(tk.stake)} €</strong>${
            tk.resolved ? (tk.won ? `<br>🎉 <strong>Vinta: +${formatNum(tk.payout)} €</strong>${tk.tredici ? ' · TREDICI!' : ''}` : `<br>😅 ${tk.hits ?? 0} su ${tk.count}: non presa.`) : '<br>Risultati Domenica dalle 18:00.'
          }`
        : '📺 Risultati della giornata. La prossima Schedina apre Sabato.';
      return `${msg}${head}${views}
        <div class="morning-subcard">${info}</div>
        <div class="sched-res-list">${rows}</div>
        ${tk && !tk.resolved ? `<button type="button" class="btn-primary" data-action="resolve-schedina" ${sched.canResolveNow ? '' : 'disabled'}>${sched.canResolveNow ? '📺 Guarda i risultati e incassa!' : '⏳ Risultati Domenica alle 18:00'}</button>` : ''}`;
    }
    if (sched.activeTicket && !tk) {
      return `${msg}${head}${views}<div class="morning-subcard">🎟️ Hai una Schedina della versione vecchia: Domenica dalle 18:00 ti viene restituita.</div>
        <button type="button" class="btn-primary" data-action="resolve-schedina" ${sched.canResolveNow ? '' : 'disabled'}>${sched.canResolveNow ? '💶 Ritira la puntata' : '⏳ Domenica alle 18:00'}</button>`;
    }

    const open = sched.isWeekendDay && !sched.roundOver;
    let total = 1;
    let count = 0;
    for (const fx of sched.fixtures) {
      const p = this._picks[fx.id];
      if (p) {
        total *= fx.odds[p];
        count += 1;
      }
    }
    total = +Math.min(SCHEDINA_RULES.maxTotalOdds, total).toFixed(2);
    const enough = count >= SCHEDINA_RULES.minPicks;
    const tredici = count === sched.fixtures.length;
    const potWin = enough ? Math.round(this._stake * total * (tredici ? SCHEDINA_RULES.tredici : 1)) : 0;
    const rows = sched.fixtures
      .map(
        (fx) => `<div class="schedina-row compact ${this._picks[fx.id] ? 'picked' : ''}">
            <div class="schedina-match">${team(fx.home, fx.homeForm)} <span class="sched-vs">–</span> ${team(fx.away, fx.awayForm)}</div>
            <div class="schedina-btns">${['1', 'X', '2']
              .map((s) => `<button type="button" class="stake-btn sched-pick-btn ${this._picks[fx.id] === s ? 'active' : ''}" data-pick-match="${fx.id}" data-pick-val="${s}" ${open ? '' : 'disabled'}><b>${s}</b><small>${fx.odds[s]}</small></button>`)
              .join('')}</div>
          </div>`
      )
      .join('');
    return `${msg}${head}${views}
      ${
        open
          ? `<div class="stake-section sched-bet compact">
              <div class="stake-header">
                <span><strong>${count}/${sched.fixtures.length}</strong> scelte · Quota <strong>${count ? total : 0}x</strong></span>
                <span>${enough ? `→ <strong>+${formatNum(potWin)} €</strong>${tredici ? ' 🏆Tredici!' : ''}` : `min ${SCHEDINA_RULES.minPicks} (mancano ${SCHEDINA_RULES.minPicks - count})`}</span>
              </div>
              <div class="sched-bet-controls">
                <div class="stake-row">${gs
                  .getGameBetPresets()
                  .map((amt) => `<button type="button" class="stake-btn ${this._stake === amt ? 'active' : ''}" data-sched-stake="${amt}" ${gs.money < amt ? 'disabled' : ''}>${formatNum(amt)} €</button>`)
                  .join('')}</div>
                <button type="button" class="btn-primary sched-play-btn" data-action="place-schedina" ${enough && this._stake > 0 && gs.money >= this._stake ? '' : 'disabled'}>🎟️ Gioca (+15m)</button>
              </div>
            </div>`
          : `<div class="morning-subcard">⚽ La Schedina si gioca <strong>Sabato e Domenica</strong> fino alle 18:00. Intanto guarda la giornata e la classifica.</div>`
      }
      <div class="sched-list">${rows}</div>`;
  }

  _standingsHtml(gs) {
    const st = gs.getSerieAStandings();
    if (st.last < 0) return '<div class="morning-subcard">🏆 La stagione è appena iniziata: la classifica parte dopo la prima giornata (Domenica alle 18:00).</div>';
    const rows = st.table
      .map(
        (r, i) => `<tr class="${r.name === 'Juventus' ? 'juve' : ''} ${i < 4 ? 'ucl' : i >= 17 ? 'rel' : ''}">
            <td>${i + 1}</td><td class="sched-tname">${r.name}</td><td><b>${r.pts}</b></td><td>${r.played}</td><td>${r.w}-${r.d}-${r.l}</td><td>${r.gf - r.ga > 0 ? '+' : ''}${r.gf - r.ga}</td>
          </tr>`
      )
      .join('');
    return `<div class="sched-table-note">Dopo ${st.last + 1} ${st.last === 0 ? 'giornata' : 'giornate'} · 🔵 Champions · 🔴 retrocessione</div>
      <table class="sched-table"><thead><tr><th>#</th><th>Squadra</th><th>Pt</th><th>G</th><th>V-N-P</th><th>DR</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevBody = preserveScroll ? this.root.querySelector('.modal-body') : null;
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    const gs = this.gameState;
    const cal = gs.calendarEvent;
    const nextCal = getNextCalendarHighlight(gs.dayNumber);
    const sched = gs.getWeekendSchedinaData();

    let bodyHtml = '';

    if (this.tab === 'tg') {
      const tgForecastHtml = this._tgResult
        ? `
          <div class="result-banner ${this._tgResult.trend === 'pump' ? 'win' : this._tgResult.trend === 'dump' ? 'loss' : 'info'}">
            <div class="result-title">📡 Edizione Straordinaria · TG Versilia</div>
            <div class="result-quote">${this._tgResult.forecastText}</div>
          </div>
          <button type="button" class="btn-secondary" data-action="open-polpo">🐙 Vai subito su PolpoCoin (Mercato)</button>
        `
        : `
          <div class="morning-subcard">
            📺 Sintonizzati sul <strong>TG della Versilia</strong> (1 volta al giorno, ⏱️ +15m, +3% morale) per conoscere in anticipo la <strong>tendenza di domani di PolpoCoin</strong> e fare trading da vero insider!
          </div>
          <button type="button" class="btn-primary" data-action="watch-tg" ${gs.isSleepyTime() ? 'disabled' : ''}>
            📡 ${gs.todayFlags.tgWatchedToday ? 'Rivedi il TG di Oggi (Gratis)' : 'Guarda il TG della Versilia (⏱️ +15m · +3%)'}
          </button>
        `;

      bodyHtml = `
        ${tgForecastHtml}
        <div class="shop-section-title">📅 Notiziario Calendario Mensile (Giorno ${((gs.dayNumber - 1) % 28) + 1}/28)</div>
        ${
          cal
            ? `<div class="result-banner win"><div class="result-title">${cal.title}</div><div class="result-quote">${cal.desc}</div></div>`
            : `<div class="morning-subcard">Prossimo grande evento in calendario:<br/><strong>${nextCal}</strong></div>`
        }
        ${
          gs.juveMatch && !gs.todayFlags.juveWatched
            ? `<div class="result-banner juve-schedule"><div class="result-title">⚫⚪ In Palinsesto Stasera (${gs.juveMatch.kickoffLabel})</div><div class="result-quote">Juventus vs <strong>${gs.juveMatch.opponent}</strong> in diretta esclusiva su questa TV!</div></div>`
            : ''
        }
      `;
    } else if (this.tab === 'quiz') {
      bodyHtml = this._quizScheduleHtml(gs);
    } else if (this.tab === 'juve') {
      bodyHtml = this._juveScheduleHtml(gs);
    } else {
      bodyHtml = this._schedinaHtml(gs, sched);
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera del Berò · ⏰ ${gs.clockText}</div>
            <h2 class="modal-title">📺 TV del Berò</h2>
            <div class="modal-sub">Saldo: <strong>${formatNum(gs.money)} €</strong></div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'tg' ? 'active' : ''}" data-action="tab" data-tab="tg"><span>📡 TG Versilia</span></button>
          <button type="button" class="meal-tab ${this.tab === 'schedina' ? 'active' : ''}" data-action="tab" data-tab="schedina"><span>⚽ Schedina${sched.canResolveNow ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'juve' ? 'active' : ''}" data-action="tab" data-tab="juve"><span>⚫⚪ Juve</span></button>
          <button type="button" class="meal-tab ${this.tab === 'quiz' ? 'active' : ''}" data-action="tab" data-tab="quiz"><span>🎤 Quiz${gs.getTvQuizStatus?.()?.onAir ? '!' : ''}</span></button>
        </div>

        <div class="modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'tab') {
          this.tab = btn.dataset.tab;
          this.render();
          return;
        }
        if (action === 'watch-tg') {
          const res = this.gameState.watchDailyTg();
          if (res.ok) this._tgResult = res;
          else this.gameState.notify(res.message, 'error');
          this.render();
          return;
        }
        if (action === 'open-quiz') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenQuiz?.();
          return;
        }
        if (action === 'open-polpo') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenPolpo?.();
          return;
        }
        if (action === 'place-schedina') {
          const res = this.gameState.placeWeekendSchedina(this._picks, this._stake);
          this._schedinaMsg = res.ok ? 'Schedina registrata! Incrocia le dita!' : res.message;
          this._schedinaTone = res.ok ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'resolve-schedina') {
          const res = this.gameState.resolveWeekendSchedina();
          this._schedinaMsg = res.ok
            ? res.won
              ? `🎉 PRESA! Hai incassato +${formatNum(res.payout)} €!`
              : res.refunded
                ? '💶 Puntata restituita.'
                : `😅 ${res.hits} su ${res.count}: non è andata stavolta!`
            : res.message;
          this._schedinaTone = res.won ? 'win' : 'loss';
          this.render();
        }
      });
    });

    this.root.querySelectorAll('[data-pick-match]').forEach((b) =>
      b.addEventListener('click', () => {
        const id = b.dataset.pickMatch;
        // Ritocca lo stesso segno per toglierlo.
        if (this._picks[id] === b.dataset.pickVal) delete this._picks[id];
        else this._picks[id] = b.dataset.pickVal;
        this.render(true);
      })
    );
    this.root.querySelectorAll('[data-sched-view]').forEach((b) =>
      b.addEventListener('click', () => {
        this._schedView = b.dataset.schedView;
        this.render(false);
      })
    );
    this.root.querySelectorAll('[data-sched-stake]').forEach((b) =>
      b.addEventListener('click', () => {
        this._stake = Number.parseInt(b.dataset.schedStake, 10);
        this.render(true);
      })
    );

    if (preserveScroll) {
      const nextBody = this.root.querySelector('.modal-body');
      if (nextBody) nextBody.scrollTop = savedScrollTop;
    }
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

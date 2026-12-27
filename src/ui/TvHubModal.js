import { getNextCalendarHighlight } from '../game/ExpansionCatalog.js';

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
    this.tab = 'tg'; // 'tg' | 'schedina'
    this._tgResult = null;
    this._picks = {};
    this._stake = 50;
    this._schedinaMsg = '';
    this._schedinaTone = 'info';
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

  render() {
    if (!this.isOpen || !this.root) return;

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
    } else {
      // Tab Schedina del Weekend
      if (sched.activeTicket) {
        const tk = sched.activeTicket;
        const rows = sched.fixtures
          .map((f) => {
            const picked = tk.picks[f.id];
            const resTxt = tk.resolved
              ? f.result === picked
                ? `✅ Esito: ${f.result}`
                : `❌ Esito: ${f.result}`
              : '⏳ In corso';
            return `
              <div class="shop-item">
                <div class="shop-item-left">
                  <span class="shop-icon">⚽</span>
                  <div>
                    <div class="shop-item-title">${f.home} vs ${f.away}</div>
                    <div class="shop-item-desc">Tua giocata: <strong>${picked}</strong> (${f.odds[picked]}x) · ${resTxt}</div>
                  </div>
                </div>
              </div>
            `;
          })
          .join('');

        bodyHtml = `
          ${this._schedinaMsg ? `<div class="result-banner ${this._schedinaTone}"><div class="result-quote">${this._schedinaMsg}</div></div>` : ''}
          <div class="morning-subcard">
            🎟️ <strong>Schedina Settimana ${sched.weekNum}</strong> · Puntata: <strong>${tk.stake} €</strong> · Quota totale: <strong>${tk.totalOdds}x</strong>
            ${tk.resolved ? (tk.won ? `<br/>🎉 <strong>VINTA (+${tk.payout.toLocaleString('it-IT')} €)!</strong>` : '<br/>😅 Non presa stavolta.') : '<br/>Si riscuote Domenica dalle 18:00!'}
          </div>
          <div class="shop-list">${rows}</div>
          ${
            !tk.resolved
              ? `<button type="button" class="btn-primary" data-action="resolve-schedina" ${sched.canResolveNow ? '' : 'disabled'}>
                  ${sched.canResolveNow ? '📺 Verifica Risultati e Incassa!' : '⏳ Risultati disponibili Domenica alle 18:00'}
                </button>`
              : ''
          }
        `;
      } else if (!sched.isWeekendDay) {
        bodyHtml = `
          <div class="morning-subcard">
            ⚽ La <strong>Schedina del Weekend</strong> apre ogni <strong>Sabato e Domenica</strong>! Scegli 3 risultati di Serie A (quote fino a 10x) e incassa Domenica sera davanti alla TV!
          </div>
        `;
      } else {
        let combinedOdds = 1;
        let allPicked = true;
        for (const f of sched.fixtures) {
          const p = this._picks[f.id];
          if (p) combinedOdds *= f.odds[p];
          else allPicked = false;
        }
        const finalOdds = allPicked ? +Math.min(10, combinedOdds).toFixed(2) : 0;
        const potWin = allPicked ? Math.round(this._stake * finalOdds) : 0;

        const fixturesHtml = sched.fixtures
          .map(
            (f) => `
              <div class="schedina-row">
                <div class="schedina-match">⚽ ${f.home} vs ${f.away}</div>
                <div class="schedina-btns">
                  ${['1', 'X', '2']
                    .map(
                      (sym) => `
                        <button type="button" class="stake-btn ${this._picks[f.id] === sym ? 'active' : ''}" data-pick-match="${f.id}" data-pick-val="${sym}">
                          ${sym} <small>${f.odds[sym]}</small>
                        </button>
                      `
                    )
                    .join('')}
                </div>
              </div>
            `
          )
          .join('');

        bodyHtml = `
          ${this._schedinaMsg ? `<div class="result-banner ${this._schedinaTone}"><div class="result-quote">${this._schedinaMsg}</div></div>` : ''}
          <div class="morning-subcard">
            ⚽ <strong>Schedina Serie A — Weekend ${sched.weekNum}</strong>: indovina tutti e 3 i segni per moltiplicare la puntata!
          </div>
          <div class="shop-list">${fixturesHtml}</div>
          <div class="stake-section">
            <div class="stake-header">
              <span>Puntata: <strong>${this._stake.toLocaleString('it-IT')} €</strong></span>
              <span>${allPicked ? `Quota ${finalOdds}x → <strong>+${potWin.toLocaleString('it-IT')} €</strong>` : 'Scegli 3 segni'}</span>
            </div>
            <div class="stake-row">
              ${gs
                .getGameBetPresets()
                .map(
                  (amt) =>
                    `<button type="button" class="stake-btn ${this._stake === amt ? 'active' : ''}" data-sched-stake="${amt}" ${gs.money < amt ? 'disabled' : ''}>${amt.toLocaleString('it-IT')} €</button>`
                )
                .join('')}
            </div>
            <button type="button" class="btn-primary" data-action="place-schedina" ${allPicked && this._stake > 0 && gs.money >= this._stake ? '' : 'disabled'}>
              🎟️ Gioca la Schedina (⏱️ +15m)
            </button>
          </div>
        `;
      }
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera del Berò · ⏰ ${gs.clockText}</div>
            <h2 class="modal-title">📺 TV del Berò</h2>
            <div class="modal-sub">Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong></div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs auth-tabs">
          <button type="button" class="meal-tab ${this.tab === 'tg' ? 'active' : ''}" data-action="tab" data-tab="tg"><span>📡 TG Versilia</span></button>
          <button type="button" class="meal-tab ${this.tab === 'schedina' ? 'active' : ''}" data-action="tab" data-tab="schedina"><span>⚽ Schedina${sched.canResolveNow ? '!' : ''}</span></button>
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
              ? `🎉 PRESA! Hai incassato +${res.payout.toLocaleString('it-IT')} €!`
              : '😅 Non è andata stavolta!'
            : res.message;
          this._schedinaTone = res.won ? 'win' : 'loss';
          this.render();
        }
      });
    });

    this.root.querySelectorAll('[data-pick-match]').forEach((b) =>
      b.addEventListener('click', () => {
        this._picks[b.dataset.pickMatch] = b.dataset.pickVal;
        this.render();
      })
    );
    this.root.querySelectorAll('[data-sched-stake]').forEach((b) =>
      b.addEventListener('click', () => {
        this._stake = Number.parseInt(b.dataset.schedStake, 10);
        this.render();
      })
    );
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

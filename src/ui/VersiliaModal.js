export class VersiliaModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenGarage?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'q8'; // 'q8' | 'mechanic' | 'vip'
    this._log = '';
    this._logTone = 'win';
    this._boltHits = 0;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(defaultTab = 'q8') {
    this.tab = defaultTab;
    this._log = '';
    this._boltHits = 0;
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
    const travel = gs.canGoOutToVersilia();
    const marikaProg = gs.getNpcProgress('marika');
    const polpoProg = gs.getNpcProgress('polpo');
    const cap2 = gs.claimedChapters.includes('cap2');
    const cap3 = gs.claimedChapters.includes('cap3');
    const curWeek = gs.getWeekNumber();
    const vipWheelReady = gs.lastVipWheelWeek !== curWeek;
    const tourneyReady = gs.canPlayPolpoInvitational();

    let bodyHtml = '';

    if (this.tab === 'q8') {
      const coffeeCost = marikaProg.level >= 2 ? 0 : 15;
      const goldCost = marikaProg.level >= 3 ? 80 : 100;
      bodyHtml = `
        <div class="morning-subcard">
          ⛽ <strong>Stazione Q8 da Marika</strong> · Affinità Marika: <strong>Lv.${marikaProg.level}</strong> (${marikaProg.pct}%)
          <br/><small>${marikaProg.level >= 2 ? '☕ Caffè gratis sbloccato!' : 'Sali a Lv.2 per avere il caffè gratis ogni giorno!'}${marikaProg.level >= 3 ? ' · 🎟️ Grattino d’Oro scontato 80 €!' : ''}</small>
        </div>

        <div class="shop-list">
          <div class="shop-item ${gs.todayFlags.q8CoffeeToday ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">☕</span>
              <div>
                <div class="shop-item-title">Caffè & Brioche da Marika <span class="shop-bonus">+${marikaProg.level >= 5 ? 12 : 8}% morale</span></div>
                <div class="shop-item-desc">Tappa obbligatoria del Berò (+20m · +32 XP Affinità Marika).</div>
              </div>
            </div>
            ${
              gs.todayFlags.q8CoffeeToday
                ? `<span class="shop-badge-owned">FATTO ✓</span>`
                : `<button type="button" class="shop-buy-btn" data-action="q8-coffee" ${travel.ok && gs.money >= coffeeCost ? '' : 'disabled'}>${coffeeCost === 0 ? 'GRATIS' : `${coffeeCost} €`}</button>`
            }
          </div>

          <div class="shop-item ${gs.todayFlags.q8GoldScratchToday ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">🎟️</span>
              <div>
                <div class="shop-item-title">Grattino d’Oro VIP <span class="shop-bonus">fino a 2.500 €!</span></div>
                <div class="shop-item-desc">${cap2 ? '1 biglietto d’oro al giorno alla cassa della Q8 (+15m).' : '🔒 Richiede Capitolo 2 (Re del Mercoldì).'}</div>
              </div>
            </div>
            ${
              gs.todayFlags.q8GoldScratchToday
                ? `<span class="shop-badge-owned">GRATTATO ✓</span>`
                : `<button type="button" class="shop-buy-btn trophy" data-action="q8-scratch" ${travel.ok && cap2 && gs.money >= goldCost ? '' : 'disabled'}>${goldCost} €</button>`
            }
          </div>
          ${
            gs.hasMaffucciCard()
              ? `<div class="shop-item ${gs.todayFlags.jeepWashedToday ? 'unlocked' : ''}">
                  <div class="shop-item-left">
                    <span class="shop-icon">💳</span>
                    <div>
                      <div class="shop-item-title">Pieno di Benzina — Carta del Maffucci <span class="shop-bonus">+8% morale · 0 €</span></div>
                      <div class="shop-item-desc">Fai il pieno alla Q8 a spese della Carta del Maffucci (ogni 3g · +18 XP Marika · ⚠️ +22 Sospetto Babbo)!</div>
                    </div>
                  </div>
                  ${
                    gs.todayFlags.jeepWashedToday
                      ? `<span class="shop-badge-owned">PIENO ✓</span>`
                      : `<button type="button" class="shop-buy-btn maffucci" data-action="q8-maffucci-fuel" ${travel.ok && gs.canUseMaffucciCard() ? '' : 'disabled'}>${gs.canUseMaffucciCard() ? '💳 0 €' : `Tra ${gs.getMaffucciCooldownLeft()}g`}</button>`
                  }
                </div>`
              : ''
          }
        </div>
      `;
    } else if (this.tab === 'mechanic') {
      const broken = gs.jeep.owned && gs.isJeepAtMechanic();
      bodyHtml = broken
        ? `
          <div class="result-banner loss">
            <div class="result-title">🔧 Jeep Avenger sul Ponte (${gs.jeep.mechanicDaysLeft}g rimasti)</div>
            <div class="result-quote">${gs.jeep.mechanicReason} · Fattura attuale: <strong>${gs.bills.jeepDue} €</strong></div>
          </div>
          ${
            gs.todayFlags.mechanicHaggledToday
              ? `<div class="morning-subcard">✅ Hai già contrattato col meccanico oggi! Torna domani se serve ancora.</div>`
              : `
                <div class="morning-subcard">
                  🛠️ <strong>Micro-gioco "Bullone Turbo":</strong> dai 3 colpi di chiave inglese per dare una mano al meccanico e <strong>dimezzare i giorni di fermo + 30% di sconto sulla fattura</strong>!
                </div>
                <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${Math.min(100, this._boltHits * 34)}%"></div></div>
                <button type="button" class="btn-primary" data-action="bolt-tap">
                  🔩 Stringi Bullone (${this._boltHits}/3)
                </button>
              `
          }
        `
        : `
          <div class="result-banner win">
            <div class="result-title">✅ Officina Libera!</div>
            <div class="result-quote">
              ${gs.jeep.owned ? 'La tua Jeep Avenger è in perfetta forma nel Garage!' : 'Quando comprerai la Jeep Avenger e avrà un guasto, potrai venire qui a velocizzare la riparazione!'}
            </div>
          </div>
        `;
    } else {
      bodyHtml = `
        <div class="morning-subcard">
          🎰 <strong>Sala VIP Clandestina della Versilia</strong> — Riservata a chi arriva in <strong>Jeep Avenger</strong> (Capitolo 3+) + Torneo mensile <strong>Il Polpo Invitational</strong> (Giorno 21 o Cap. 4 · Polpo Lv.${polpoProg.level}).
        </div>

        <div class="shop-list">
          <div class="shop-item ${!vipWheelReady ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">🎡</span>
              <div>
                <div class="shop-item-title">Ruota della Fortuna VIP (1/sett.) <span class="shop-bonus">fino a 3.000 €!</span></div>
                <div class="shop-item-desc">${cap3 && travel.hasJeepReady ? 'Puntata 250 €: vinci premi platino o kit Power-Up!' : '🔒 Richiede Capitolo 3 + Jeep Avenger pronta.'}</div>
              </div>
            </div>
            ${
              !vipWheelReady
                ? `<span class="shop-badge-owned">GIRATA ✓</span>`
                : `<button type="button" class="shop-buy-btn trophy" data-action="vip-wheel" ${travel.ok && travel.hasJeepReady && cap3 && gs.money >= 250 ? '' : 'disabled'}>250 €</button>`
            }
          </div>

          <div class="shop-item ${gs.todayFlags.vipHighRollerToday ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">💎</span>
              <div>
                <div class="shop-item-title">Tavolo High-Roller (1/giorno · 500 €)</div>
                <div class="shop-item-desc">${cap3 && travel.hasJeepReady ? 'Colpo secco da veri ricchi: Colore (2x) o Numero Secco (5.5x)!' : '🔒 Richiede Capitolo 3 + Jeep Avenger pronta.'}</div>
              </div>
            </div>
            ${
              gs.todayFlags.vipHighRollerToday
                ? `<span class="shop-badge-owned">FATTO ✓</span>`
                : `
                  <div style="display:flex;gap:4px">
                    <button type="button" class="shop-buy-btn" data-action="vip-hr-color" ${travel.ok && travel.hasJeepReady && cap3 && gs.money >= 500 ? '' : 'disabled'}>2x</button>
                    <button type="button" class="shop-buy-btn trophy" data-action="vip-hr-num" ${travel.ok && travel.hasJeepReady && cap3 && gs.money >= 500 ? '' : 'disabled'}>5.5x</button>
                  </div>
                `
            }
          </div>

          <div class="shop-item ${gs.lastPolpoTourneyWeek === curWeek ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">🐙</span>
              <div>
                <div class="shop-item-title">Torneo "Il Polpo Invitational" <span class="shop-bonus">1° posto +2.200 €</span></div>
                <div class="shop-item-desc">Buy-in 300 € (+45m · +45 XP Polpo). Attivo il Giorno 21 del mese o con Capitolo 4!</div>
              </div>
            </div>
            ${
              gs.lastPolpoTourneyWeek === curWeek
                ? `<span class="shop-badge-owned">GIOCATO ✓</span>`
                : `<button type="button" class="shop-buy-btn trophy" data-action="polpo-tourney" ${tourneyReady && gs.money >= 300 ? '' : 'disabled'}>300 €</button>`
            }
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">📍 Uscita in Versilia · ⏰ ${gs.clockText}</div>
            <h2 class="modal-title">🗺️ Giro in Versilia</h2>
            <div class="modal-sub">
              Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong> · Veicolo: <strong>${travel.hasJeepReady ? '🚙 Jeep Avenger' : travel.hasScooter ? '🛵 Liberty 150S' : 'Nessuno'}</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'q8' ? 'active' : ''}" data-action="tab" data-tab="q8"><span>⛽ Q8 Marika</span></button>
          <button type="button" class="meal-tab ${this.tab === 'mechanic' ? 'active' : ''}" data-action="tab" data-tab="mechanic"><span>🔧 Officina${gs.isJeepAtMechanic() ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'vip' ? 'active' : ''}" data-action="tab" data-tab="vip"><span>🎰 Sala VIP</span></button>
        </div>

        <div class="modal-body">
          ${!travel.ok && this.tab !== 'mechanic' ? `<div class="result-banner loss"><div class="result-quote">${travel.reason}</div></div>` : ''}
          ${this._log ? `<div class="result-banner ${this._logTone}"><div class="result-quote">${this._log}</div></div>` : ''}
          ${bodyHtml}
          <button type="button" class="btn-secondary" data-action="close">🏠 Torna a Casa</button>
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
          this._log = '';
          this.render();
          return;
        }
        if (action === 'q8-coffee') {
          const res = this.gameState.visitQ8Coffee();
          this._log = res.message;
          this._logTone = res.ok ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'q8-scratch') {
          const res = this.gameState.playQ8GoldScratch();
          this._log = res.message;
          this._logTone = res.won ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'q8-maffucci-fuel') {
          const res = this.gameState.useMaffucciCardForFuel('q8');
          this._log = res.message;
          this._logTone = res.ok ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'bolt-tap') {
          this._boltHits += 1;
          this.gameState.emitSound('click');
          if (this._boltHits >= 3) {
            const res = this.gameState.haggleMechanicRepair(3);
            this._boltHits = 0;
            this._log = res.message;
            this._logTone = res.ok ? 'win' : 'loss';
          }
          this.render();
          return;
        }
        if (action === 'vip-wheel') {
          const res = this.gameState.spinVipWheel();
          this._log = res.message;
          this._logTone = res.payout > 0 ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'vip-hr-color' || action === 'vip-hr-num') {
          const res = this.gameState.playVipHighRoller(action === 'vip-hr-num' ? 'number' : 'color');
          this._log = res.message;
          this._logTone = res.won ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'polpo-tourney') {
          const res = this.gameState.playPolpoInvitational();
          this._log = res.message;
          this._logTone = res.payout > 0 ? 'win' : 'loss';
          this.render();
        }
      });
    });
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

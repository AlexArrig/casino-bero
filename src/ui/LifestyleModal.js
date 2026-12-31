import { GAME_MINUTES, VIP_HIGH_ROLLER, VIP_WHEEL } from '../game/GameBalance.js';
import { familyFuelHtml } from './FamilyFuel.js';
import { rankInlineHtml } from './GameRankBadge.js';
import {
  DAY_TRIPS,
  GROUP_ROUND_DISH_MULT,
  ROUND_FOR_FRIENDS_PRICE,
  VACATIONS,
  VIP_TITLES,
} from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

function buildSparklineSvg(history) {
  const pts = history.length >= 2 ? history : [100, 100];
  const min = Math.min(...pts) * 0.92;
  const max = Math.max(...pts) * 1.08;
  const span = Math.max(1, max - min);
  const w = 320;
  const h = 84;

  const coords = pts.map((val, i) => {
    const x = (i / (pts.length - 1)) * (w - 16) + 8;
    const y = h - 10 - ((val - min) / span) * (h - 20);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const up = pts[pts.length - 1] >= pts[pts.length - 2];
  const stroke = up ? '#2ed573' : '#ff5e7a';
  const area = `8,${h} ${coords.join(' ')} ${w - 8},${h}`;

  return `
    <svg viewBox="0 0 ${w} ${h}" class="polpo-chart" preserveAspectRatio="none">
      <polygon points="${area}" fill="${up ? 'rgba(46,213,115,0.16)' : 'rgba(255,94,122,0.16)'}" />
      <polyline points="${coords.join(' ')}" fill="none" stroke="${stroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

export class LifestyleModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {import('../core/CloudSync.js').CloudSync} cloudSync
   * @param {{ onClose: () => void, onVacationBooked: () => void }} callbacks
   */
  constructor(container, gameState, cloudSync, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.cloudSync = cloudSync;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'polpo'; // 'polpo' | 'bills' | 'vip'
    this.roundStatus = '';
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(tab = 'polpo') {
    this.tab = tab;
    this.roundStatus = '';
    this._log = '';
    this._logTone = 'win';
    this._tripResult = null;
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
    const totalBills = gs.getTotalBillsDue();

    let bodyHtml = '';

    if (this.tab === 'polpo') {
      const p = gs.polpo;
      const prev = p.history.length >= 2 ? p.history[p.history.length - 2] : p.price;
      const deltaPct = prev > 0 ? Math.round(((p.price - prev) / prev) * 100) : 0;
      const isUp = deltaPct >= 0;
      const feeRate = gs.getPolpoFeeRate ? gs.getPolpoFeeRate() : 0.03;
      const netValue = p.holdings > 0 ? Math.floor(p.holdings * p.price * (1 - feeRate)) : 0;
      const costBasis = Math.round(p.holdings * p.avgCost);
      const pl = netValue - costBasis;
      const quarterBal = Math.max(50, Math.floor(gs.money * 0.25));

      bodyHtml = `
        <div class="polpo-ticker">
          <div>
            <div class="modal-kicker">Crypto del Bar · Mercato Vivo</div>
            <div class="polpo-price">
              ${formatNum(p.price)} €
              <span class="polpo-delta ${isUp ? 'up' : 'down'}">${isUp ? '+' : ''}${deltaPct}%</span>
            </div>
          </div>
          <button type="button" class="shop-buy-btn" data-action="polpo-tick" ${gs.isSleepyTime() ? 'disabled' : ''}>
            ${gs.isSleepyTime() ? '😴 Chiusa' : '🔄 Aggiorna Quota (⏱️ +15m)'}
          </button>
        </div>

        ${buildSparklineSvg(p.history)}

        <div class="morning-subcard">${p.lastNews}</div>

        <div class="morning-summary">
          <div>Wallet: <strong>${p.holdings.toFixed(2)} POLPO</strong></div>
          <div>Valore netto: <strong>${formatNum(netValue)} €</strong></div>
          <div>P/L: <strong style="color:${pl >= 0 ? '#2ed573' : '#ff6b81'}">${pl >= 0 ? '+' : ''}${formatNum(pl)} €</strong></div>
        </div>

        <div class="shop-section-title">💸 Compra PolpoCoin (${feeRate === 0 ? '0% commissioni — Socio del Polpo ⭐2!' : `${Math.round(feeRate * 100)}% commissione del Polpo`})</div>
        <div class="stake-row">
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="${gs.getScaledPrice(100)}" ${gs.money >= gs.getScaledPrice(100) ? '' : 'disabled'}>${formatNum(gs.getScaledPrice(100))} €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="${gs.getScaledPrice(500)}" ${gs.money >= gs.getScaledPrice(500) ? '' : 'disabled'}>${formatNum(gs.getScaledPrice(500))} €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="${gs.getScaledPrice(2000)}" ${gs.money >= gs.getScaledPrice(2000) ? '' : 'disabled'}>${formatNum(gs.getScaledPrice(2000))} €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="${quarterBal}" ${quarterBal >= gs.getScaledPrice(50) ? '' : 'disabled'}>25% (${formatNum(quarterBal)}€)</button>
        </div>

        <div class="shop-section-title">💰 Vendi PolpoCoin</div>
        <div class="polpo-sell-row">
          <button type="button" class="shop-buy-btn" data-action="polpo-sell" data-frac="0.25" ${p.holdings > 0.001 ? '' : 'disabled'}>Vendi 25%</button>
          <button type="button" class="shop-buy-btn" data-action="polpo-sell" data-frac="0.5" ${p.holdings > 0.001 ? '' : 'disabled'}>Vendi 50%</button>
          <button type="button" class="shop-buy-btn trophy" data-action="polpo-sell" data-frac="1" ${p.holdings > 0.001 ? '' : 'disabled'}>Tutto (${formatNum(netValue)} €)</button>
        </div>
      `;
    } else if (this.tab === 'bills') {
      const gamingDue = gs.bills.gamingDue;
      const jeepDue = gs.bills.jeepDue;
      const nextGaming = gs.getWeeklyGamingBill();
      const nextJeep = gs.getWeeklyJeepBill();

      bodyHtml = `
        ${familyFuelHtml(gs)}
        <div class="shop-section-title">🧾 Bollette & Mantenimento (ogni Domenica)</div>
        <div class="shop-list">
          <div class="shop-item ${gamingDue > 0 ? 'bill-due' : 'unlocked'}">
            <div class="shop-item-left">
              <span class="shop-icon">⚡</span>
              <div>
                <div class="shop-item-title">Bolletta Gaming & Fibra 10G</div>
                <div class="shop-item-desc">
                  ${
                    gamingDue > 0
                      ? `SCADUTA: bonus Camera/PC in pausa finché non saldi! (Prossima: ${formatNum(nextGaming)} €/sett)`
                      : `Tutto pagato ✓ · Prossima Domenica: ${formatNum(nextGaming)} € (sale con gli upgrade in Camera)`
                  }
                </div>
              </div>
            </div>
            ${
              gamingDue > 0
                ? `<button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="gaming" ${gs.money >= gamingDue ? '' : 'disabled'}>Paga ${formatNum(gamingDue)} €</button>`
                : `<span class="shop-badge-owned">OK ✓</span>`
            }
          </div>

          ${
            gs.jeep.owned
              ? `
                <div class="shop-item ${jeepDue > 0 ? 'bill-due' : 'unlocked'}">
                  <div class="shop-item-left">
                    <span class="shop-icon">🚙</span>
                    <div>
                      <div class="shop-item-title">Bollo, Assicurazione & Tagliando Jeep</div>
                      <div class="shop-item-desc">
                        ${
                          jeepDue > 0
                            ? `SCADUTA: bonus Jeep (+15%) in pausa finché non saldi! (Prossima: ${formatNum(nextJeep)} €/sett)`
                            : `In regola ✓ · Prossima Domenica: ${formatNum(nextJeep)} €`
                        }
                      </div>
                    </div>
                  </div>
                  ${
                    jeepDue > 0
                      ? `<button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="jeep" ${gs.money >= jeepDue ? '' : 'disabled'}>Paga ${formatNum(jeepDue)} €</button>`
                      : `<span class="shop-badge-owned">OK ✓</span>`
                  }
                </div>
              `
              : ''
          }
          ${
            (gs.bills.scamDue || 0) > 0
              ? `
                <div class="shop-item bill-due">
                  <div class="shop-item-left">
                    <span class="shop-icon">⚡</span>
                    <div>
                      <div class="shop-item-title">Bolletta ENEL (sospetta truffa)</div>
                      <div class="shop-item-desc">Il doppio del solito, numero verde che non risponde… ma se non paghi ti staccano la luce del PC.</div>
                    </div>
                  </div>
                  <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="scam" ${gs.money >= gs.bills.scamDue ? '' : 'disabled'}>Paga ${formatNum(gs.bills.scamDue)} €</button>
                </div>`
              : ''
          }
          ${
            (gs.bills.inpsFineDue || 0) > 0
              ? `
                <div class="shop-item bill-due">
                  <div class="shop-item-left">
                    <span class="shop-icon">🚨</span>
                    <div>
                      <div class="shop-item-title">Multa INPS (visita fiscale a vuoto)</div>
                      <div class="shop-item-desc">Il medico è passato mentre eri in gita. Il Capo della Serra lo sa già…</div>
                    </div>
                  </div>
                  <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="inps" ${gs.money >= gs.bills.inpsFineDue ? '' : 'disabled'}>Paga ${formatNum(gs.bills.inpsFineDue)} €</button>
                </div>`
              : ''
          }
        </div>
      `;
    } else if (this.tab === 'vacations') {
      const tripCan = gs.canTakeDayTrip();
      const onLeave = gs.isOnMedicalLeave();
      const tripsHtml = DAY_TRIPS.map((t) => {
        const price = gs.getVacationPrice(t.price);
        const visited = gs.dayTripsVisited.includes(t.id);
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${t.icon}</span>
              <div>
                <div class="shop-item-title">${t.name} <span class="shop-bonus">+${t.bonusPct}% oggi · ⏱️ ${t.hours}h</span>${visited ? ' <span class="shop-owned">✓</span>' : ''}</div>
                <div class="shop-item-desc">${t.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn" data-action="day-trip" data-id="${t.id}" ${tripCan.ok && gs.money >= price ? '' : 'disabled'}>
              ${formatNum(price)} €
            </button>
          </div>`;
      }).join('');
      const call = this._tripResult?.caught
        ? `
          <div class="boss-call">
            <div class="boss-call-head">📞 Chiamata in arrivo · <strong>Capo della Serra</strong></div>
            <div class="boss-call-quote">"Nicola! Lo sapevo che andavi a donnine.."</div>
            <div class="boss-call-sub">🚨 Mentre eri a ${this._tripResult.trip.place} è passato il medico dell’INPS: multa di <strong>${formatNum(this._tripResult.fine)} €</strong> da pagare nelle Bollette.</div>
          </div>`
        : this._tripResult
          ? `<div class="result-banner win"><div class="result-quote">${this._tripResult.trip.icon} Rientrato da ${this._tripResult.trip.place}: morale +${this._tripResult.trip.bonusPct}% per il resto della giornata!</div></div>`
          : '';
      // v5.61.0: Sospetto del Capo della Serra
      const bossMax = gs.isBossSuspicionMax?.();
      const boss = gs.getBossSuspicionStatus?.();
      const bossNote = !boss
        ? ''
        : bossMax
          ? `<div class="result-banner loss"><div class="result-quote">📞 Il Capo della Serra non firma le ferie: con il Sospetto al massimo devi lavorare almeno un giorno prima di partire.${gs.questNeeds?.('asc_vacation') ? ' 🌊 La Prova del Mare aspetta: domattina scegli “Vai a lavoro” e poi prenota.' : ''}</div></div>`
          : `<div class="morning-subcard">📞 Sospetto del Capo: <strong>${boss.value}/${boss.max}</strong>. Ogni giorno da lunedì a venerdì passato via usa un giorno di ferie (ne hai ${Math.floor(gs.vacationDays || 0)}); senza ferie il Sospetto sale di 12.</div>`;
      const vacHtml = VACATIONS.map((v) => {
        const visited = gs.hasVacation(v.id);
        const price = gs.getVacationPrice(v.price);
        const canBuy = gs.money >= price && !onLeave && !bossMax;
        return `
          <div class="shop-item ${visited ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${v.icon}</span>
              <div>
                <div class="shop-item-title">${v.name} ${visited ? '<span class="shop-bonus">TIMBRO ✓</span>' : ''}</div>
                <div class="shop-item-desc">${v.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="book-vac" data-id="${v.id}" ${canBuy ? '' : 'disabled'}>
              ${formatNum(price)} €
            </button>
          </div>
        `;
      }).join('');
      bodyHtml = `
        ${call}
        <div class="shop-section-title">🚗 Gite in giornata in Toscana (1 al giorno)</div>
        ${!tripCan.ok ? `<div class="game-note">${tripCan.reason}</div>` : onLeave ? '<div class="game-note">🤒 Sei in malattia o infortunio: la gita si può fare lo stesso… speriamo che l’INPS non passi proprio oggi!</div>' : ''}
        <div class="shop-list">${tripsHtml}</div>
        <div class="shop-section-title">✈️ Viaggi possibili (sbloccano Souvenir 3D in Camera!)</div>
        ${bossNote}
        ${onLeave ? `<div class="morning-subcard">🤒 Sei in ${gs.leaveType === 'sick' ? 'malattia' : 'infortunio'}: le Vacanze da Sogno restano chiuse finché non torni in serra. Le gite in giornata si possono fare (a tuo rischio).</div>` : ''}
        <div class="shop-list">${vacHtml}</div>
      `;
    } else {
      bodyHtml = this._vipHtml();
    }

    const head = {
      polpo: { kicker: 'Borsa del Polpo', title: '🐙 PolpoCoin' },
      bills: { kicker: 'Ogni Domenica', title: '🧾 Bollette' },
      vacations: { kicker: 'Luoghi', title: '✈️ Vacanze' },
      vip: { kicker: 'Riservata: Capitolo 3 + Jeep Avenger', title: '🎰 Sala VIP' },
    }[this.tab] || { kicker: '', title: '' };

    this.root.innerHTML = `
      <div class="modal-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${head.kicker}</div>
            <h2 class="modal-title">${head.title}</h2>
            <div class="modal-sub">
              Saldo: <strong>${formatNum(gs.money)} €</strong>${totalBills > 0 ? ` · <span style="color:#ff8ca3">⚠️ Bollette: ${formatNum(totalBills)} €</span>` : ''}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="modal-body">
          ${this._log ? `<div class="result-banner ${this._logTone}"><div class="result-quote">${this._log}</div></div>` : ''}
          ${bodyHtml}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  /** Sala VIP: Ruota, High-Roller, Torneo del Polpo, Titoli VIP e Giro al gruppo. */
  _vipHtml() {
    const gs = this.gameState;
    if (!gs.isVipLoungeUnlocked()) {
      return `
        <div class="result-banner loss">
          <div class="result-title">🔒 Sala VIP chiusa</div>
          <div class="result-quote">Il buttafuori fa entrare solo chi ha finito il <strong>Capitolo 3</strong> e arriva in <strong>Jeep Avenger</strong>.</div>
        </div>`;
    }
    const travel = gs.canGoOutToVersilia();
    const ready = travel.ok && travel.hasJeepReady;
    const curWeek = gs.getWeekNumber();
    const vipWheelReady = gs.lastVipWheelWeek !== curWeek;
    const tourneyReady = gs.canPlayPolpoInvitational();
    const wheelCost = gs.getVipWheelCost();
    const wheelTop = Math.round(wheelCost * VIP_WHEEL.prizes[0].mult);
    const hrBet = gs.getVipHighRollerBet();
    const hrColor = VIP_HIGH_ROLLER.modes.color.mult;
    const hrNumber = gs.getVipHighRollerSpec('number').mult;
    const roundPrice = gs.getScaledPrice(ROUND_FOR_FRIENDS_PRICE);
    const roundDone = Boolean(gs.todayFlags.groupRoundOffered);

    const titlesHtml = VIP_TITLES.map((t) => {
      const owned = gs.hasVipTitle(t.id);
      const active = gs.activeVipTitle === t.id;
      const price = gs.getScaledPrice(t.price);
      const canBuy = owned || gs.money >= price;
      return `
        <div class="shop-item ${active ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">👑</span>
            <div>
              <div class="shop-item-title">${t.label}</div>
              <div class="shop-item-desc">Appare accanto al tuo nome nella Classifica Amici!</div>
            </div>
          </div>
          ${
            active
              ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
              : `<button type="button" class="shop-buy-btn ${owned ? '' : 'trophy'}" data-action="vip-title" data-id="${t.id}" ${canBuy ? '' : 'disabled'}>${owned ? 'Indossa' : `${formatNum(price)} €`}</button>`
          }
        </div>
      `;
    }).join('');

    return `
      ${!travel.ok ? `<div class="result-banner loss"><div class="result-quote">${travel.reason}</div></div>` : !travel.hasJeepReady ? '<div class="result-banner loss"><div class="result-quote">🔧 La Jeep è in officina: Ruota e High-Roller riaprono quando torna pronta.</div></div>' : ''}
      ${gs.hasGroupRoundToday() ? `<div class="result-banner win"><div class="result-quote">🍻 Giro ${gs.todayFlags.groupRoundFrom === 'te' ? 'offerto da te' : `di ${gs.todayFlags.groupRoundFrom}`}: oggi le vincite dei piatti valgono <strong>×${GROUP_ROUND_DISH_MULT}</strong> fino a quando dormi.</div></div>` : ''}

      <div class="shop-section-title">🍻 Offri il giro al gruppo</div>
      <div class="shop-item ${roundDone ? 'unlocked' : ''}">
        <div class="shop-item-left">
          <span class="shop-icon">🍾</span>
          <div>
            <div class="shop-item-title">Giro per tutta la Casa! <span class="shop-bonus">piatti ×${GROUP_ROUND_DISH_MULT} oggi</span></div>
            <div class="shop-item-desc">Chi è in Casa adesso (tu compreso) vince il doppio sui piatti del giorno fino a quando dorme. Annuncio dorato in Bacheca. 1 volta al giorno.</div>
          </div>
        </div>
        ${
          roundDone
            ? `<span class="shop-badge-owned">OFFERTO ✓</span>`
            : `<button type="button" class="shop-buy-btn trophy" data-action="offer-round" ${gs.money >= roundPrice ? '' : 'disabled'}>${formatNum(roundPrice)} €</button>`
        }
      </div>

      <div class="shop-section-title">🎰 Giochi VIP</div>
      <div class="shop-list">
        <div class="shop-item ${!vipWheelReady ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">🎡</span>
            <div>
              <div class="shop-item-title">Ruota della Fortuna VIP (1/sett.) <span class="shop-bonus">fino a ${formatNum(wheelTop)} €!</span></div>
              <div class="shop-item-desc">Puntata ${formatNum(wheelCost)} € (⏱️ +${GAME_MINUTES.vipWheel}m): vinci premi platino o kit Power-Up!${rankInlineHtml(gs, 'vipWheel')}</div>
            </div>
          </div>
          ${
            !vipWheelReady
              ? `<span class="shop-badge-owned">GIRATA ✓</span>`
              : `<button type="button" class="shop-buy-btn trophy" data-action="vip-wheel" ${ready && gs.money >= wheelCost ? '' : 'disabled'}>${formatNum(wheelCost)} €</button>`
          }
        </div>

        <div class="shop-item ${gs.todayFlags.vipHighRollerToday ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">💎</span>
            <div>
              <div class="shop-item-title">Tavolo High-Roller (1/giorno · ${formatNum(hrBet)} €)</div>
              <div class="shop-item-desc">Colpo secco da veri ricchi (⏱️ +${GAME_MINUTES.vipHighRoller}m): Colore (${hrColor}x) o ${gs.hasMasterPerk('vipHighRoller') ? 'Doppio Numero ✌️' : 'Numero Secco'} (${hrNumber}x)!${rankInlineHtml(gs, 'vipHighRoller')}</div>
            </div>
          </div>
          ${
            gs.todayFlags.vipHighRollerToday
              ? `<span class="shop-badge-owned">FATTO ✓</span>`
              : `
                <div style="display:flex;gap:4px">
                  <button type="button" class="shop-buy-btn" data-action="vip-hr-color" ${ready && gs.money >= hrBet ? '' : 'disabled'}>${hrColor}x</button>
                  <button type="button" class="shop-buy-btn trophy" data-action="vip-hr-num" ${ready && gs.money >= hrBet ? '' : 'disabled'}>${hrNumber}x</button>
                </div>
              `
          }
        </div>

        <div class="shop-item ${gs.lastPolpoTourneyWeek === curWeek ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">🐙</span>
            <div>
              <div class="shop-item-title">Torneo "Il Polpo Invitational" <span class="shop-bonus">1° posto +${formatNum(gs.getPolpoTourneyTopPrize())} €</span></div>
              <div class="shop-item-desc">Buy-in ${formatNum(gs.getPolpoTourneyBuyIn())} € (⏱️ +45m · +45 XP Polpo). Attivo il Giorno 21 del mese o con Capitolo 4!</div>
            </div>
          </div>
          ${
            gs.lastPolpoTourneyWeek === curWeek
              ? `<span class="shop-badge-owned">GIOCATO ✓</span>`
              : `<button type="button" class="shop-buy-btn trophy" data-action="polpo-tourney" ${tourneyReady && gs.money >= gs.getPolpoTourneyBuyIn() ? '' : 'disabled'}>${formatNum(gs.getPolpoTourneyBuyIn())} €</button>`
          }
        </div>
      </div>

      <div class="shop-section-title">👑 Titoli VIP in Classifica Amici</div>
      <div class="shop-list">${titlesHtml}</div>
    `;
  }


  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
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
        if (action === 'polpo-tick') {
          const res = this.gameState.refreshPolpoMarket();
          if (!res.ok) this.gameState.notify(res.reason, 'error');
          this.render();
          return;
        }
        if (action === 'polpo-buy') {
          this.gameState.buyPolpoCoin(Number(btn.dataset.val));
          this.render();
          return;
        }
        if (action === 'polpo-sell') {
          this.gameState.sellPolpoCoin(Number(btn.dataset.frac));
          this.render();
          return;
        }
        if (action === 'family-fuel') {
          this.gameState.payFamilyFuel(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'pay-bill') {
          this.gameState.payBill(btn.dataset.bill);
          this.render();
          return;
        }
        if (action === 'day-trip') {
          const res = this.gameState.takeDayTrip(btn.dataset.id);
          if (res.ok) this._tripResult = res;
          this.render();
          return;
        }
        if (action === 'book-vac') {
          const res = this.gameState.bookVacation(btn.dataset.id);
          if (res.ok) {
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onVacationBooked?.();
          }
          return;
        }
        if (action === 'vip-title') {
          this.gameState.buyVipTitle(btn.dataset.id);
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
          return;
        }
        if (action === 'offer-round') {
          const res = this.gameState.spendForFriendsRound();
          if (!res.ok) return;
          // A chi è in Casa adesso arriva il ×2 sui piatti (via Stanza Condivisa).
          const sent = this.callbacks.onGroupRound?.() || false;
          const parts = [sent ? '🍻 Giro arrivato a chi è in Casa!' : '🍻 Giro offerto! Il ×2 sui piatti vale per te (Stanza Condivisa non connessa).'];
          if (this.cloudSync.isLoggedIn()) {
            const title = this.gameState.getActiveVipTitleLabel();
            const label = title ? ` (${title})` : '';
            await this.cloudSync.postWallMessage(
              `[VIP] 🍾 Ha offerto un giro di Spritz e Frittura a tutto il gruppo${label}!`
            );
            parts.push('Annuncio dorato pubblicato in Bacheca.');
          }
          this._log = parts.join(' ');
          this._logTone = 'win';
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

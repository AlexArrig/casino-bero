import {
  GOURMET_TIERS,
  ROUND_FOR_FRIENDS_PRICE,
  VACATIONS,
  VIP_TITLES,
} from '../game/MoneySinkCatalog.js';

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
              ${p.price.toLocaleString('it-IT')} €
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
          <div>Valore netto: <strong>${netValue.toLocaleString('it-IT')} €</strong></div>
          <div>P/L: <strong style="color:${pl >= 0 ? '#2ed573' : '#ff6b81'}">${pl >= 0 ? '+' : ''}${pl.toLocaleString('it-IT')} €</strong></div>
        </div>

        <div class="shop-section-title">💸 Compra PolpoCoin (${feeRate === 0 ? '0% commissioni — Socio del Polpo ⭐2!' : `${Math.round(feeRate * 100)}% commissione del Polpo`})</div>
        <div class="stake-row">
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="100" ${gs.money >= 100 ? '' : 'disabled'}>100 €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="500" ${gs.money >= 500 ? '' : 'disabled'}>500 €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="2000" ${gs.money >= 2000 ? '' : 'disabled'}>2.000 €</button>
          <button type="button" class="stake-btn" data-action="polpo-buy" data-val="${quarterBal}" ${gs.money >= 50 ? '' : 'disabled'}>25% (${quarterBal.toLocaleString('it-IT')}€)</button>
        </div>

        <div class="shop-section-title">💰 Vendi PolpoCoin</div>
        <div class="polpo-sell-row">
          <button type="button" class="shop-buy-btn" data-action="polpo-sell" data-frac="0.25" ${p.holdings > 0.001 ? '' : 'disabled'}>Vendi 25%</button>
          <button type="button" class="shop-buy-btn" data-action="polpo-sell" data-frac="0.5" ${p.holdings > 0.001 ? '' : 'disabled'}>Vendi 50%</button>
          <button type="button" class="shop-buy-btn trophy" data-action="polpo-sell" data-frac="1" ${p.holdings > 0.001 ? '' : 'disabled'}>Tutto (${netValue.toLocaleString('it-IT')} €)</button>
        </div>
      `;
    } else if (this.tab === 'bills') {
      const gamingDue = gs.bills.gamingDue;
      const jeepDue = gs.bills.jeepDue;
      const nextGaming = gs.getWeeklyGamingBill();
      const nextJeep = gs.getWeeklyJeepBill();

      const gourmetHtml = GOURMET_TIERS.map((g) => {
        const active = gs.todayFlags.gourmetTier === g.id;
        const overridden = gs.todayFlags.gourmetTier === 'stellato' && g.id === 'evo';
        const price = gs.getScaledPrice(g.price);
        const canBuy = !active && !overridden && gs.money >= price;
        return `
          <div class="shop-item ${active ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${g.icon}</span>
              <div>
                <div class="shop-item-title">${g.name} <span class="shop-bonus">×${g.bonusMult} oggi</span></div>
                <div class="shop-item-desc">${g.description}</div>
              </div>
            </div>
            ${
              active
                ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
                : `<button type="button" class="shop-buy-btn" data-action="buy-gourmet" data-id="${g.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>`
            }
          </div>
        `;
      }).join('');

      bodyHtml = `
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
                      ? `SCADUTA: bonus Camera/PC in pausa finché non saldi! (Prossima: ${nextGaming} €/sett)`
                      : `Tutto pagato ✓ · Prossima Domenica: ${nextGaming} € (sale con gli upgrade in Camera)`
                  }
                </div>
              </div>
            </div>
            ${
              gamingDue > 0
                ? `<button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="gaming" ${gs.money >= gamingDue ? '' : 'disabled'}>Paga ${gamingDue} €</button>`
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
                            ? `SCADUTA: bonus Jeep (+15%) in pausa finché non saldi! (Prossima: ${nextJeep} €/sett)`
                            : `In regola ✓ · Prossima Domenica: ${nextJeep} €`
                        }
                      </div>
                    </div>
                  </div>
                  ${
                    jeepDue > 0
                      ? `<button type="button" class="btn-danger strong" style="width:auto" data-action="pay-bill" data-bill="jeep" ${gs.money >= jeepDue ? '' : 'disabled'}>Paga ${jeepDue} €</button>`
                      : `<span class="shop-badge-owned">OK ✓</span>`
                  }
                </div>
              `
              : ''
          }
        </div>

        <div class="shop-section-title">🍳 Spesa Gourmet per la Friggitora (Oggi)</div>
        <div class="shop-list">${gourmetHtml}</div>
      `;
    } else {
      const vacHtml = VACATIONS.map((v) => {
        const visited = gs.hasVacation(v.id);
        const price = gs.getScaledPrice(v.price);
        const canBuy = gs.money >= price;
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
              ${price.toLocaleString('it-IT')} €
            </button>
          </div>
        `;
      }).join('');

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
                <div class="shop-item-desc">Appare accanto al tuo username nella Classifica Amici!</div>
              </div>
            </div>
            ${
              active
                ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
                : `<button type="button" class="shop-buy-btn ${owned ? '' : 'trophy'}" data-action="vip-title" data-id="${t.id}" ${canBuy ? '' : 'disabled'}>${owned ? 'Indossa' : `${price.toLocaleString('it-IT')} €`}</button>`
            }
          </div>
        `;
      }).join('');

      const roundPrice = gs.getScaledPrice(ROUND_FOR_FRIENDS_PRICE);
      bodyHtml = `
        <div class="shop-section-title">✈️ Vacanze da Sogno (sbloccano Souvenir 3D in Camera!)</div>
        <div class="shop-list">${vacHtml}</div>

        <div class="shop-section-title">👑 Titoli VIP in Classifica Amici</div>
        <div class="shop-list">${titlesHtml}</div>

        <div class="shop-section-title">🍾 Flex Sociale in Bacheca Amici</div>
        ${this.roundStatus ? `<div class="result-banner win"><div class="result-quote">${this.roundStatus}</div></div>` : ''}
        <div class="shop-item">
          <div class="shop-item-left">
            <span class="shop-icon">🍾</span>
            <div>
              <div class="shop-item-title">Offri un Giro al Gruppo! <span class="shop-bonus">+5% oggi</span></div>
              <div class="shop-item-desc">Pubblica un annuncio DORATO VIP in Bacheca Amici e carica il morale del Berò!</div>
            </div>
          </div>
          <button type="button" class="shop-buy-btn trophy" data-action="offer-round" ${gs.money >= roundPrice ? '' : 'disabled'}>
            ${roundPrice.toLocaleString('it-IT')} €
          </button>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Vita da Sogno & Finanza</div>
            <h2 class="modal-title">🐙 PolpoCoin, Spese & VIP</h2>
            <div class="modal-sub">
              Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong>${totalBills > 0 ? ` · <span style="color:#ff8ca3">⚠️ Bollette: ${totalBills} €</span>` : ''}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'polpo' ? 'active' : ''}" data-action="tab" data-tab="polpo"><span>🐙 PolpoCoin</span></button>
          <button type="button" class="meal-tab ${this.tab === 'bills' ? 'active' : ''}" data-action="tab" data-tab="bills"><span>🧾 Spese${totalBills > 0 ? ' ⚠️' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'vip' ? 'active' : ''}" data-action="tab" data-tab="vip"><span>✈️ VIP</span></button>
        </div>

        <div class="modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    this._bindEvents();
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
        if (action === 'pay-bill') {
          this.gameState.payBill(btn.dataset.bill);
          this.render();
          return;
        }
        if (action === 'buy-gourmet') {
          this.gameState.buyGourmetForToday(btn.dataset.id);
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
        if (action === 'offer-round') {
          const res = this.gameState.spendForFriendsRound();
          if (!res.ok) return;
          if (this.cloudSync.isLoggedIn()) {
            const title = this.gameState.getActiveVipTitleLabel();
            const label = title ? ` (${title})` : '';
            await this.cloudSync.postWallMessage(
              `[VIP] 🍾 Ha offerto un giro di Spritz e Frittura a tutto il gruppo${label}!`
            );
            this.roundStatus = '🍾 Annuncio DORATO VIP pubblicato in Bacheca Amici!';
          } else {
            this.roundStatus = '🍾 Giro offerto (+5% oggi)! Accedi al Cloud per pubblicare l’annuncio dorato in Bacheca.';
          }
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

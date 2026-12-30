import { JEEP_PAINTS, JEEP_STICKERS } from '../game/AchievementsCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { JEEP_AVENGER } from '../game/ShopCatalog.js';
import {
  JEEP_CARWASH_PRICE,
  JEEP_PREMIUM_PAINTS,
  JEEP_TUNING_PARTS,
} from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

export class GarageModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenShop: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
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
    const jeep = gs.jeep;

    if (!jeep.owned) {
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Parcheggio Esterno</div>
              <h2 class="modal-title">🚙 Garage del Berò</h2>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            ${
              gs.scooterOwned
                ? `<button type="button" class="btn-primary" data-action="versilia" data-tab="q8">🗺️ Esci in Versilia col Liberty 150S (IP Marika · Sala VIP)</button>`
                : ''
            }
            <div class="morning-subcard">
              Il posto auto è pronto! Compra la <strong>Jeep Avenger</strong> al Negozio (${formatNum(gs.getScaledPrice(JEEP_AVENGER.cashPrice))} € cash oppure ${formatNum(gs.getScaledPrice(JEEP_AVENGER.financeTotal))} € a rate da ${formatNum(gs.getScaledPrice(JEEP_AVENGER.dailyRate))} €/giorno) per vederla parcheggiata qui e personalizzarla!
            </div>
            <button type="button" class="btn-secondary" data-action="shop">🛋️ Vai in Concessionaria</button>
          </div>
        </div>
      `;
    } else if (gs.isJeepAtMechanic()) {
      const remaining = gs.getJeepRemainingDebt();
      const jeepBill = gs.bills.jeepDue || 0;
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Officina & Riparazione</div>
              <h2 class="modal-title">🔧 Jeep Avenger dal Meccanico</h2>
              <div class="modal-sub">
                Rientro previsto tra <strong>${jeep.mechanicDaysLeft} ${jeep.mechanicDaysLeft === 1 ? 'giorno' : 'giorni'}</strong>
              </div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
          <div class="modal-body">
            <div class="result-banner loss">
              <div class="result-title">⚠️ ${jeep.mechanicReason || 'Guasto improvviso alla Jeep Avenger!'}</div>
              <div class="result-quote">
                La tua Jeep Avenger è sul ponte dal meccanico per ancora <strong>${jeep.mechanicDaysLeft} ${jeep.mechanicDaysLeft === 1 ? 'giorno' : 'giorni'}</strong>. Finché non rientra, i bonus Jeep (+15% e +${formatNum(gs.getScaledReward(30))} € serra) e il tuning 3D sono sospesi!
              </div>
            </div>
            ${
              jeepBill > 0
                ? `<div class="shop-item bill-due">
                    <div class="shop-item-left">
                      <span class="shop-icon">🧾</span>
                      <div>
                        <div class="shop-item-title">Fattura Officina & Spese Jeep</div>
                        <div class="shop-item-desc">Salda ora per riavere subito il bonus appena torna dal meccanico.</div>
                      </div>
                    </div>
                    <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-jeep-bill" ${gs.money >= jeepBill ? '' : 'disabled'}>${formatNum(jeepBill)} €</button>
                  </div>`
                : ''
            }
            ${
              remaining > 0
                ? `<button type="button" class="btn-secondary" data-action="pay-one" ${gs.money >= Math.min(jeep.dailyRate, remaining) ? '' : 'disabled'}>💵 Paga 1 rata anticipata (${formatNum(Math.min(jeep.dailyRate, remaining))} €)</button>`
                : ''
            }
            ${
              remaining > 0 && gs.hasMaffucciCard()
                ? `<button type="button" class="btn-secondary" data-action="maffucci-rate" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>💳 ${gs.canUseMaffucciCard() ? 'Carta del Maffucci: Paga rate a 0 € (Occhio al Babbo!)' : 'Carta del Maffucci — aspetta ancora qualche giorno'}</button>`
                : ''
            }
            <button type="button" class="btn-primary" data-action="versilia" data-tab="mechanic">
              🛠️ Vai in Officina a Contrattare (Dimezza i giorni!)
            </button>
            <button type="button" class="btn-secondary" data-action="close">Torna al Garage</button>
          </div>
        </div>
      `;
    } else {
      const remaining = gs.getJeepRemainingDebt();
      const colorsHtml = JEEP_PAINTS.map(
        (p) => `
          <button
            type="button"
            class="paint-chip ${jeep.colorHex === p.hex && !jeep.paintId ? 'active' : ''}"
            data-action="color"
            data-hex="${p.hex}"
          >
            <span class="paint-dot" style="background:${p.hex}"></span>
            <span>${p.name}</span>
          </button>
        `
      ).join('');

      const premiumPaintsHtml = JEEP_PREMIUM_PAINTS.map((p) => {
        const owned = gs.hasJeepPremiumPaint(p.id);
        const active = jeep.paintId === p.id;
        const prestigeLocked = Boolean(p.requiresPrestige && !gs.hasPrestige(p.requiresPrestige));
        const ascLocked = Boolean(p.requiresAscension && !gs.hasAscension?.(p.requiresAscension));
        const capoLocked = Boolean(p.requiresCapoSeason && !gs.hasCapoSeasonDone?.(p.requiresCapoSeason));
        const calLocked = Boolean(p.requiresCalendar && !gs.hasDailyReward?.(p.requiresCalendar));
        const price = gs.getJeepPaintPrice(p.price);
        const canBuy = !prestigeLocked && !ascLocked && !capoLocked && !calLocked && (owned || gs.money >= price);
        const tag = calLocked
          ? '🔒 📅 Calendario'
          : capoLocked
          ? '🔒 👑 Capo'
          : ascLocked
          ? `🔒 🔱 ${toRoman(p.requiresAscension)}`
          : prestigeLocked
            ? `🔒 P${p.requiresPrestige}`
            : owned
              ? '✓'
              : price === 0
                ? 'GRATIS'
                : `${formatNum(price)}€`;
        return `
          <button
            type="button"
            class="paint-chip ${active ? 'active' : ''}"
            data-action="premium-paint"
            data-id="${p.id}"
            ${canBuy ? '' : 'disabled'}
          >
            <span class="paint-dot" style="background:${p.hex}"></span>
            <span>${p.name} · ${tag}</span>
          </button>
        `;
      }).join('');

      const tuningHtml = JEEP_TUNING_PARTS.map((part) => {
        const owned = gs.hasJeepTuning(part.id);
        const scaledBase = gs.getScaledPrice(part.price);
        const price = gs.getTechPrice(part.price);
        const canBuy = !owned && gs.money >= price;
        return `
          <div class="shop-item ${owned ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${part.icon}</span>
              <div>
                <div class="shop-item-title">${part.name}${price < scaledBase ? ' <span class="shop-bonus">-30%!</span>' : ''}</div>
                <div class="shop-item-desc">${part.description}</div>
              </div>
            </div>
            ${
              owned
                ? `<span class="shop-badge-owned">MONTATO ✓</span>`
                : `<button type="button" class="shop-buy-btn trophy" data-action="buy-tuning" data-id="${part.id}" ${canBuy ? '' : 'disabled'}>${formatNum(price)} €</button>`
            }
          </div>
        `;
      }).join('');

      const jeepBill = gs.bills.jeepDue || 0;

      const stickersHtml = JEEP_STICKERS.map(
        (st) => `
          <button
            type="button"
            class="stake-btn ${jeep.sticker === st ? 'active' : ''}"
            data-action="sticker"
            data-val="${st}"
          >${st}</button>
        `
      ).join('');

      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Tuning in Tempo Reale 3D</div>
              <h2 class="modal-title">🚙 La tua Jeep Avenger</h2>
              <div class="modal-sub">
                Adesivo: <strong>${jeep.sticker}</strong>${remaining > 0 ? ` · Residuo rate: <strong>${formatNum(remaining)} €</strong>` : ' · 100% Pagata ✓'}
              </div>
            </div>
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>

          <div class="modal-body">
            <button type="button" class="btn-primary" data-action="versilia" data-tab="q8">
              🗺️ Esci in Versilia con la Jeep (IP Marika · Sala VIP · Torneo Polpo)
            </button>
            ${
              jeepBill > 0
                ? `<div class="shop-item bill-due">
                    <div class="shop-item-left">
                      <span class="shop-icon">⚠️</span>
                      <div>
                        <div class="shop-item-title">Bollo & Tagliando Scaduto!</div>
                        <div class="shop-item-desc">Bonus Jeep (+15%) in pausa finché non paghi.</div>
                      </div>
                    </div>
                    <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-jeep-bill" ${gs.money >= jeepBill ? '' : 'disabled'}>${formatNum(jeepBill)} €</button>
                  </div>`
                : ''
            }

            <div class="shop-item ${gs.todayFlags.jeepWashedToday ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon">🧼</span>
                <div>
                  <div class="shop-item-title">Autolavaggio & Pieno VIP <span class="shop-bonus">+5% oggi</span></div>
                  <div class="shop-item-desc">Jeep tirata a lucido e serbatoio pieno per girare con stile!${gs.hasMaffucciCard() ? ' (Oppure striscia la Carta del Maffucci...)' : ''}</div>
                </div>
              </div>
              ${
                gs.todayFlags.jeepWashedToday
                  ? `<span class="shop-badge-owned">LUCIDA ✓</span>`
                  : `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                      <button type="button" class="shop-buy-btn" data-action="wash-jeep" ${gs.money >= gs.getScaledPrice(JEEP_CARWASH_PRICE) ? '' : 'disabled'}>${formatNum(gs.getScaledPrice(JEEP_CARWASH_PRICE))} €</button>
                      ${
                        gs.hasMaffucciCard()
                          ? `<button type="button" class="shop-buy-btn maffucci" data-action="maffucci-fuel" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>${gs.canUseMaffucciCard() ? '💳 0€' : '💳 Attendi'}</button>`
                          : ''
                      }
                    </div>`
              }
            </div>

            <div class="shop-section-title">🎨 Colori Base (Gratis)</div>
            <div class="paint-grid">${colorsHtml}</div>

            <div class="shop-section-title">✨ Vernici VIP Metallizzate (3D!)</div>
            <div class="paint-grid">${premiumPaintsHtml}</div>

            <div class="shop-section-title">🔧 Tuning Estremo 3D</div>
            <div class="shop-list">${tuningHtml}</div>

            <div class="shop-section-title">🖤 Stile Tetto</div>
            <div class="jeep-actions">
              <button type="button" class="stake-btn ${jeep.roofHex === '#16161d' ? 'active' : ''}" data-action="roof" data-hex="#16161d">Bicolore Nero</button>
              <button type="button" class="stake-btn ${jeep.roofHex === jeep.colorHex ? 'active' : ''}" data-action="roof" data-hex="${jeep.colorHex}">Tetto in Tinta</button>
            </div>

            <div class="shop-section-title">🏷️ Adesivo Paraurti</div>
            <div class="sticker-grid">${stickersHtml}</div>

            ${
              remaining > 0
                ? `<button type="button" class="btn-secondary" data-action="pay-one" ${gs.money >= Math.min(jeep.dailyRate, remaining) ? '' : 'disabled'}>💵 Paga 1 rata anticipata (${formatNum(Math.min(jeep.dailyRate, remaining))} €)</button>`
                : ''
            }
            ${
              remaining > 0 && gs.hasMaffucciCard()
                ? `<button type="button" class="btn-secondary" data-action="maffucci-rate" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>💳 ${gs.canUseMaffucciCard() ? 'Carta del Maffucci: Paga rate a 0 € (Occhio al Babbo!)' : 'Carta del Maffucci — aspetta ancora qualche giorno'}</button>`
                : ''
            }
            <button type="button" class="btn-primary" data-action="close">✨ Ammira la Jeep in 3D</button>
          </div>
        </div>
      `;
    }

    // Il Maffucci (v5.35.0, dev): dopo la chiamata del Capo della Serra si parte da qui.
    if (gs.isMaffucciArcOpen?.()) {
      const body = this.root.querySelector('.modal-body');
      body?.insertAdjacentHTML(
        'afterbegin',
        `<button type="button" class="btn-primary big-tap-btn maffucci-go-btn" data-action="maffucci-trip">🌱 Vai al Maffucci (Serra & Uffici)</button>`
      );
    }

    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'maffucci-trip') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenMaffucci?.();
          return;
        }
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'shop') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenShop?.();
          return;
        }
        if (action === 'versilia') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenVersilia?.(btn.dataset.tab || 'q8');
          return;
        }
        if (action === 'color') {
          const hex = btn.dataset.hex;
          this.gameState.customizeJeep({ colorHex: hex });
          this.render();
          return;
        }
        if (action === 'premium-paint') {
          this.gameState.buyJeepPremiumPaint(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'buy-tuning') {
          this.gameState.buyJeepTuning(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'wash-jeep') {
          this.gameState.washJeepToday();
          this.render();
          return;
        }
        if (action === 'pay-jeep-bill') {
          this.gameState.payBill('jeep');
          this.render();
          return;
        }
        if (action === 'roof') {
          this.gameState.customizeJeep({ roofHex: btn.dataset.hex });
          this.render();
          return;
        }
        if (action === 'sticker') {
          this.gameState.customizeJeep({ sticker: btn.dataset.val });
          this.render();
          return;
        }
        if (action === 'pay-one') {
          this.gameState.payJeepInstallmentNow(false);
          this.render();
          return;
        }
        if (action === 'maffucci-fuel') {
          this.gameState.useMaffucciCardForFuel('garage');
          this.render();
          return;
        }
        if (action === 'maffucci-rate') {
          this.gameState.useMaffucciCardForJeepRate();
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

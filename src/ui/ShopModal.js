import {
  AC_HEATER_POWERUP,
  CONSOLES,
  CYCLIST_STANCE_POWERUP,
  GAMBLING_PITY_PERK,
  JEEP_AVENGER,
  LIBERTY_150S,
  POWERUPS,
  ROOM_UPGRADES,
  SPEED_SHOES_POWERUP,
  TROPHIES,
  WARDROBE_ITEM,
} from '../game/ShopCatalog.js';
import { ENDGAME_UPGRADES, GOURMET_TIERS } from '../game/MoneySinkCatalog.js';
import { RADIO_ITEM } from '../game/RadioCatalog.js';

export class ShopModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenMenu: () => void, onPlayConsole: (id: string) => void }} callbacks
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
    this.render(false);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevBody = preserveScroll ? this.root.querySelector('.modal-body') : null;
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    const gs = this.gameState;
    const money = gs.money;
    const passivePct = gs.getPassiveBonusPct();
    const econMult = gs.getPrestigeEconomyMultiplier();
    const econMultLabel = Number.isInteger(econMult) ? `×${econMult}` : `×${econMult.toFixed(1)}`;
    const pityPrice = gs.getScaledPrice(GAMBLING_PITY_PERK.price);
    const cyclistPrice = gs.getTechPrice(CYCLIST_STANCE_POWERUP.price);
    const speedPrice = gs.getTechPrice(SPEED_SHOES_POWERUP.price);
    const radioPrice = gs.getTechPrice(RADIO_ITEM.price);
    const acPrice = gs.getTechPrice(AC_HEATER_POWERUP.price);
    const wardrobePrice = gs.getTechPrice(WARDROBE_ITEM.price);
    const jeepCashPrice = gs.getScaledPrice(JEEP_AVENGER.cashPrice);
    const jeepFinanceTotal = gs.getScaledPrice(JEEP_AVENGER.financeTotal);
    const jeepDailyRate = gs.getScaledPrice(JEEP_AVENGER.dailyRate);
    const scooterPrice = gs.getScaledPrice(LIBERTY_150S.price);
    const minMealStake = gs.getMealBetPresets()[0];
    const allowanceThreshold = Math.max(20, Math.round(minMealStake * 0.4));

    // === 1. PERK CASINÒ & POWER-UP (SEMPRE IN CIMA! I perk già acquistati vengono nascosti) ===
    const permanentPerksHtml = [
      !gs.hasPityPerk
        ? `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${GAMBLING_PITY_PERK.icon}</span>
              <div>
                <div class="shop-item-title">${GAMBLING_PITY_PERK.name}</div>
                <div class="shop-item-desc">${GAMBLING_PITY_PERK.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-pity" ${money >= pityPrice ? '' : 'disabled'}>${pityPrice.toLocaleString('it-IT')} €</button>
          </div>
        `
        : '',
      !gs.hasCyclistStance
        ? `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${CYCLIST_STANCE_POWERUP.icon}</span>
              <div>
                <div class="shop-item-title">${CYCLIST_STANCE_POWERUP.name} <span class="shop-bonus">+15% Rocket League</span></div>
                <div class="shop-item-desc">${CYCLIST_STANCE_POWERUP.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-cyclist" ${money >= cyclistPrice ? '' : 'disabled'}>${cyclistPrice.toLocaleString('it-IT')} €</button>
          </div>
        `
        : '',
      !gs.hasSpeedShoes
        ? `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${SPEED_SHOES_POWERUP.icon}</span>
              <div>
                <div class="shop-item-title">${SPEED_SHOES_POWERUP.name} <span class="shop-bonus">+45% Velocità</span></div>
                <div class="shop-item-desc">${SPEED_SHOES_POWERUP.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-speed-shoes" ${money >= speedPrice ? '' : 'disabled'}>${speedPrice.toLocaleString('it-IT')} €</button>
          </div>
        `
        : '',
      !gs.hasRadio
        ? `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${RADIO_ITEM.icon}</span>
              <div>
                <div class="shop-item-title">${RADIO_ITEM.name} <span class="shop-bonus">+${RADIO_ITEM.bonusPct}% · Musica & MP3</span></div>
                <div class="shop-item-desc">${RADIO_ITEM.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-radio" ${money >= radioPrice ? '' : 'disabled'}>${radioPrice.toLocaleString('it-IT')} €</button>
          </div>
        `
        : '',
      !gs.hasAcHeater
        ? `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${AC_HEATER_POWERUP.icon}</span>
              <div>
                <div class="shop-item-title">${AC_HEATER_POWERUP.name} <span class="shop-bonus">+${AC_HEATER_POWERUP.bonusPct}% Camera (No Cap!)</span></div>
                <div class="shop-item-desc">${AC_HEATER_POWERUP.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-ac-heater" ${money >= acPrice ? '' : 'disabled'}>${acPrice.toLocaleString('it-IT')} €</button>
          </div>
        `
        : '',
    ]
      .filter(Boolean)
      .join('');

    const powerupsHtml = POWERUPS.map((pu) => {
      const owned = gs.inventory[pu.id] || 0;
      const price = gs.getScaledPrice(pu.price);
      const canBuy = money >= price;
      return `
        <div class="shop-item">
          <div class="shop-item-left">
            <span class="shop-icon">${pu.icon}</span>
            <div>
              <div class="shop-item-title">${pu.name} <span class="shop-owned">In tasca: ${owned}</span></div>
              <div class="shop-item-desc">${pu.description}</div>
            </div>
          </div>
          <button type="button" class="shop-buy-btn" data-action="buy-pu" data-id="${pu.id}" ${canBuy ? '' : 'disabled'}>
            ${price.toLocaleString('it-IT')} €
          </button>
        </div>
      `;
    }).join('');

    // === 2. CONCESSIONARIA & VEICOLI (mostra solo veicoli non ancora pagati al 100%) ===
    let jeepHtml = '';
    if (!gs.jeep.owned) {
      jeepHtml = `
        <div class="jeep-card">
          <div class="jeep-head">
            <span class="shop-icon">🚙</span>
            <div>
              <div class="shop-item-title">${JEEP_AVENGER.name} <span class="shop-bonus">+${JEEP_AVENGER.bonusPct}% · +${JEEP_AVENGER.workBonusEuro}€ serra</span></div>
              <div class="shop-item-desc">${JEEP_AVENGER.description}</div>
            </div>
          </div>
          <div class="jeep-actions">
            <button type="button" class="shop-buy-btn" data-action="jeep-cash" ${money >= jeepCashPrice ? '' : 'disabled'}>
              💵 Cash: ${jeepCashPrice.toLocaleString('it-IT')} €
            </button>
            <button type="button" class="shop-buy-btn finance" data-action="jeep-finance">
              📄 A Rate: ${jeepFinanceTotal.toLocaleString('it-IT')} € (${jeepDailyRate.toLocaleString('it-IT')} €/g)
            </button>
          </div>
        </div>
      `;
    } else if (gs.jeep.financed && gs.getJeepRemainingDebt() > 0) {
      const remaining = gs.getJeepRemainingDebt();
      const pctPaid = Math.min(100, Math.round((gs.jeep.paidAmount / gs.jeep.totalCost) * 100));
      jeepHtml = `
        <div class="jeep-card owned">
          <div class="jeep-head">
            <span class="shop-icon">🚙</span>
            <div>
              <div class="shop-item-title">Jeep Avenger (Finanziamento in corso)${gs.isJeepAtMechanic() ? ` <span class="shop-owned">🔧 Meccanico ${gs.jeep.mechanicDaysLeft}g</span>` : ''}</div>
              <div class="shop-item-desc">
                Pagati <strong>${gs.jeep.paidAmount.toLocaleString('it-IT')} €</strong> / ${gs.jeep.totalCost.toLocaleString('it-IT')} € (${pctPaid}%) · Residuo: <strong>${remaining.toLocaleString('it-IT')} €</strong>
                ${gs.jeep.missedPayments > 0 ? ` · ⚠️ Rate saltate: ${gs.jeep.missedPayments}` : ''}
                ${gs.isJeepAtMechanic() ? ` · 🔧 Dal meccanico (${gs.jeep.mechanicDaysLeft}g)` : ''}
              </div>
            </div>
          </div>
          <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${pctPaid}%"></div></div>
          <div class="jeep-actions">
            <button type="button" class="shop-buy-btn" data-action="jeep-pay-one" ${money >= Math.min(gs.jeep.dailyRate, remaining) ? '' : 'disabled'}>
              Paga 1 rata (${Math.min(gs.jeep.dailyRate, remaining).toLocaleString('it-IT')} €)
            </button>
            <button type="button" class="shop-buy-btn trophy" data-action="jeep-pay-all" ${money >= remaining ? '' : 'disabled'}>
              Estingui (${remaining.toLocaleString('it-IT')} €)
            </button>
          </div>
          ${
            gs.hasMaffucciCard()
              ? `<button type="button" class="shop-buy-btn maffucci" style="width:100%;margin-top:8px" data-action="jeep-pay-maffucci" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>
                  💳 ${gs.canUseMaffucciCard() ? 'Carta del Maffucci: Paga rate a 0 € (Occhio al Babbo!)' : 'Carta del Maffucci — aspetta ancora qualche giorno'}
                </button>`
              : ''
          }
        </div>
      `;
    }

    const scooterHtml = !gs.scooterOwned
      ? `
        <div class="shop-item">
          <div class="shop-item-left">
            <span class="shop-icon">${LIBERTY_150S.icon}</span>
            <div>
              <div class="shop-item-title">${LIBERTY_150S.name} <span class="shop-bonus">+${LIBERTY_150S.bonusPct}% · +${LIBERTY_150S.workBonusEuro}€ serra</span></div>
              <div class="shop-item-desc">${LIBERTY_150S.description}</div>
            </div>
          </div>
          <button type="button" class="shop-buy-btn trophy" data-action="buy-scooter" ${money >= scooterPrice ? '' : 'disabled'}>${scooterPrice.toLocaleString('it-IT')} €</button>
        </div>
      `
      : '';

    const vehiclesSectionHtml =
      jeepHtml || scooterHtml
        ? `
          <div class="shop-section-title">🚙 Concessionaria & Veicoli del Berò</div>
          ${jeepHtml}
          ${scooterHtml ? `<div class="shop-list">${scooterHtml}</div>` : ''}
        `
        : '';

    // === 3. CONSOLE NON ANCORA ACQUISTATE ===
    const consolesHtml = CONSOLES.filter((c) => !gs.hasConsole(c.id))
      .map((c) => {
        const scaledBase = gs.getScaledPrice(c.price);
        const price = gs.getTechPrice(c.price);
        const canBuy = money >= price;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${c.icon}</span>
              <div>
                <div class="shop-item-title">${c.name} <span class="shop-bonus">+${c.bonusPct}%${price < scaledBase ? ' · -30%!' : ''}</span></div>
                <div class="shop-item-desc">${c.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn" data-action="buy-console" data-id="${c.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>
          </div>
        `;
      })
      .join('');

    const consolesSectionHtml = consolesHtml
      ? `
        <div class="shop-section-title">🎮 Console & Mini-Giochi (visibili in 3D in Camera!)</div>
        <div class="shop-list">${consolesHtml}</div>
      `
      : '';

    // === 4. UPGRADE CAMERA 3D NON ANCORA ACQUISTATI ===
    const upgradesHtml = ROOM_UPGRADES.filter((u) => !gs.hasRoomUpgrade(u.id))
      .map((u) => {
        const scaledBase = gs.getScaledPrice(u.price);
        const price = gs.getTechPrice(u.price);
        const canBuy = money >= price;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${u.icon}</span>
              <div>
                <div class="shop-item-title">${u.name} <span class="shop-bonus">+${u.bonusPct}%${price < scaledBase ? ' · -30%!' : ''}</span></div>
                <div class="shop-item-desc">${u.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn" data-action="buy-upgrade" data-id="${u.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>
          </div>
        `;
      })
      .join('');

    const upgradesSectionHtml = upgradesHtml
      ? `
        <div class="shop-section-title">🛋️ Upgrade Camera dei Sogni (visibili in 3D!)</div>
        <div class="shop-list">${upgradesHtml}</div>
      `
      : '';

    // === 5. PREMI & TROFEI NON ANCORA ACQUISTATI ===
    const trophiesHtml = TROPHIES.filter((t) => !gs.hasTrophy(t.id))
      .map((trophy) => {
        const price = gs.getScaledPrice(trophy.price);
        const canBuy = money >= price;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${trophy.icon}</span>
              <div>
                <div class="shop-item-title">${trophy.name} <span class="shop-bonus">+${trophy.bonusPct}%</span></div>
                <div class="shop-item-desc">${trophy.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-trophy" data-id="${trophy.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>
          </div>
        `;
      })
      .join('');

    const trophiesSectionHtml = trophiesHtml
      ? `
        <div class="shop-section-title">🏆 Premi & Trofei del Berò</div>
        <div class="shop-list">${trophiesHtml}</div>
      `
      : '';

    // === 6. MEGA-ACQUISTI ENDGAME NON ANCORA ACQUISTATI ===
    const endgameHtml = ENDGAME_UPGRADES.filter((item) => !gs.hasEndgameUpgrade(item.id))
      .map((item) => {
        const scaledBase = gs.getScaledPrice(item.price);
        const price = item.room3d ? gs.getTechPrice(item.price) : scaledBase;
        const canBuy = money >= price;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${item.icon}</span>
              <div>
                <div class="shop-item-title">${item.name} <span class="shop-bonus">+${item.bonusPct}%${price < scaledBase ? ' · -30%!' : ''}</span></div>
                <div class="shop-item-desc">${item.description}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn trophy" data-action="buy-endgame" data-id="${item.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>
          </div>
        `;
      })
      .join('');

    const endgameSectionHtml = endgameHtml
      ? `
        <div class="shop-section-title">👑 Mega-Acquisti Endgame (Visibili in 3D!)</div>
        <div class="shop-list">${endgameHtml}</div>
      `
      : '';

    // === 7. MEGA-ACQUISTI DEL PATRON (MILIONARI — SBLOCCATI DA ASCENSIONE 🔱 I+) ===
    const patronMegaHtml = gs.hasAscension?.(1)
      ? gs
          .getPatronTrialStatuses()
          .filter((t) => !t.done)
          .map((t) => {
            const item = { ...t.item, price: t.price };
            const canBuy = t.allMet && money >= item.price;
            return `
              <div class="shop-item">
                <div class="shop-item-left">
                  <span class="shop-icon">${item.icon}</span>
                  <div>
                    <div class="shop-item-title">${item.name} <span class="shop-bonus">+${item.bonusPct}%</span></div>
                    <div class="shop-item-desc">${item.description}</div>
                    <div class="shop-item-desc">${t.allMet ? `${t.icon} ${t.name} pronta!` : `🔒 Completa prima ${t.icon} ${t.name} (Carriera → 🔱 Ascensione)`}</div>
                  </div>
                </div>
                <button type="button" class="shop-buy-btn trophy" data-action="buy-patron-mega" data-id="${item.id}" ${canBuy ? '' : 'disabled'}>${item.price.toLocaleString('it-IT')} €</button>
              </div>
            `;
          })
          .join('')
      : '';

    const patronMegaSectionHtml = patronMegaHtml
      ? `
        <div class="shop-section-title">🔱 Mega-Acquisti del Patron (Prove del Patron)</div>
        <div class="shop-list">${patronMegaHtml}</div>
      `
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Il Sogno di Vita del Berò</div>
            <h2 class="modal-title">🛋️ Negozio & Concessionaria</h2>
            <div class="modal-sub">
              Saldo: <strong>${money.toLocaleString('it-IT')} €</strong> · Bonus totale: <strong>+${passivePct}%</strong> <span style="opacity:0.78">(cap ${gs.getMaxPassiveBonusPct()}%)</span>${econMult > 1 ? ` · <span style="color:#fde047">⭐ Prezzi ${econMultLabel}</span>` : ''}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          ${
            money < allowanceThreshold
              ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Chiedi la Paghetta della Mamma (+${minMealStake.toLocaleString('it-IT')} €)</button>`
              : ''
          }

          ${
            gs.hasWardrobe
              ? `<div class="shop-item unlocked" style="margin-bottom:10px">
                  <div class="shop-item-left">
                    <span class="shop-icon">👔</span>
                    <div>
                      <div class="shop-item-title">Armadio & Stile Avatar 3D <span class="shop-owned">SBLOCCATO ✓</span></div>
                      <div class="shop-item-desc">Cambia outfit, cappelli, occhiali, capelli (anche Pelato!), aure 3D e pet sulla spalla!</div>
                    </div>
                  </div>
                  <button type="button" class="shop-buy-btn play" data-action="open-wardrobe">Apri 👔</button>
                </div>`
              : `<div class="shop-item" style="margin-bottom:10px">
                  <div class="shop-item-left">
                    <span class="shop-icon">${WARDROBE_ITEM.icon}</span>
                    <div>
                      <div class="shop-item-title">${WARDROBE_ITEM.name} <span class="shop-bonus">3D IN CAMERA</span></div>
                      <div class="shop-item-desc">${WARDROBE_ITEM.description}</div>
                    </div>
                  </div>
                  <button type="button" class="shop-buy-btn trophy" data-action="buy-wardrobe" ${money >= wardrobePrice ? '' : 'disabled'}>
                    ${wardrobePrice.toLocaleString('it-IT')} €
                  </button>
                </div>`
          }

          ${this._gourmetSectionHtml()}

          <div class="shop-section-title">🍀 Perk Casinò & Power-Up</div>
          <div class="shop-list">${permanentPerksHtml}${powerupsHtml}</div>

          ${vehiclesSectionHtml}
          ${consolesSectionHtml}
          ${upgradesSectionHtml}
          ${trophiesSectionHtml}
          ${endgameSectionHtml}
          ${patronMegaSectionHtml}

          <button type="button" class="btn-primary" data-action="open-menu">
            🍝 Torna al Menù del Giorno
          </button>
        </div>
      </div>
    `;

    this._bindEvents();

    if (preserveScroll) {
      const nextBody = this.root.querySelector('.modal-body');
      if (nextBody) {
        nextBody.scrollTop = savedScrollTop;
      }
    }
  }

  /** Spesa Gourmet della Friggitora (spostata qui dalle Spese, v5.18.0). */
  _gourmetSectionHtml() {
    const gs = this.gameState;
    const items = GOURMET_TIERS.map((g) => {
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
    return `
      <div class="shop-section-title">🍳 Spesa Gourmet per la Friggitora (Oggi)</div>
      <div class="shop-list">${items}</div>
    `;
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;

        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'buy-gourmet') {
          this.gameState.buyGourmetForToday(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'jeep-cash') {
          this.gameState.buyJeepCash();
          this.render(true);
          return;
        }
        if (action === 'jeep-finance') {
          this.gameState.buyJeepFinanced();
          this.render(true);
          return;
        }
        if (action === 'jeep-pay-one') {
          this.gameState.payJeepInstallmentNow(false);
          this.render(true);
          return;
        }
        if (action === 'jeep-pay-all') {
          this.gameState.payJeepInstallmentNow(true);
          this.render(true);
          return;
        }
        if (action === 'jeep-pay-maffucci') {
          this.gameState.useMaffucciCardForJeepRate();
          this.render(true);
          return;
        }
        if (action === 'buy-scooter') {
          this.gameState.buyScooter();
          this.render(true);
          return;
        }
        if (action === 'buy-pity') {
          this.gameState.buyPityPerk();
          this.render(true);
          return;
        }
        if (action === 'buy-cyclist') {
          this.gameState.buyCyclistStance();
          this.render(true);
          return;
        }
        if (action === 'buy-speed-shoes') {
          this.gameState.buySpeedShoes();
          this.render(true);
          return;
        }
        if (action === 'buy-radio') {
          const res = this.gameState.buyRadio();
          if (res.ok) {
            this.callbacks.onRadioBought?.();
          }
          this.render(true);
          return;
        }
        if (action === 'buy-ac-heater') {
          this.gameState.buyAcHeater();
          this.render(true);
          return;
        }
        if (action === 'buy-console') {
          this.gameState.buyConsole(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'buy-upgrade') {
          this.gameState.buyRoomUpgrade(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'play-console') {
          const consoleId = btn.dataset.id;
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onPlayConsole?.(consoleId);
          return;
        }
        if (action === 'buy-pu') {
          this.gameState.buyPowerUp(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'buy-trophy') {
          this.gameState.buyTrophy(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'buy-endgame') {
          this.gameState.buyEndgameUpgrade(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'buy-patron-mega') {
          this.gameState.buyPatronMegaItem(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'allowance') {
          this.gameState.refillEmergencyChips();
          this.render(true);
          return;
        }
        if (action === 'buy-wardrobe') {
          this.gameState.buyWardrobe();
          this.render(true);
          return;
        }
        if (action === 'open-wardrobe') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenWardrobe?.();
          return;
        }
        if (action === 'open-menu') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenMenu?.();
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

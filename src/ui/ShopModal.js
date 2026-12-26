import {
  CONSOLES,
  CYCLIST_STANCE_POWERUP,
  GAMBLING_PITY_PERK,
  JEEP_AVENGER,
  LIBERTY_150S,
  POWERUPS,
  ROOM_UPGRADES,
  SPEED_SHOES_POWERUP,
  TROPHIES,
} from '../game/ShopCatalog.js';
import { ENDGAME_UPGRADES } from '../game/MoneySinkCatalog.js';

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
    const money = gs.money;
    const passivePct = gs.getPassiveBonusPct();

    // === SEZIONE JEEP AVENGER ===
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
            <button type="button" class="shop-buy-btn" data-action="jeep-cash" ${money >= JEEP_AVENGER.cashPrice ? '' : 'disabled'}>
              💵 Cash: 27.000 €
            </button>
            <button type="button" class="shop-buy-btn finance" data-action="jeep-finance">
              📄 A Rate: 45.000 € (250 €/g)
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
                Pagati <strong>${gs.jeep.paidAmount.toLocaleString('it-IT')} €</strong> / 45.000 € (${pctPaid}%) · Residuo: <strong>${remaining.toLocaleString('it-IT')} €</strong>
                ${gs.jeep.missedPayments > 0 ? ` · ⚠️ Rate saltate: ${gs.jeep.missedPayments}` : ''}
                ${gs.isJeepAtMechanic() ? ` · 🔧 Dal meccanico (${gs.jeep.mechanicDaysLeft}g)` : ''}
              </div>
            </div>
          </div>
          <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${pctPaid}%"></div></div>
          <div class="jeep-actions">
            <button type="button" class="shop-buy-btn" data-action="jeep-pay-one" ${money >= Math.min(gs.jeep.dailyRate, remaining) ? '' : 'disabled'}>
              Paga 1 rata (${Math.min(gs.jeep.dailyRate, remaining)} €)
            </button>
            <button type="button" class="shop-buy-btn trophy" data-action="jeep-pay-all" ${money >= remaining ? '' : 'disabled'}>
              Estingui (${remaining.toLocaleString('it-IT')} €)
            </button>
          </div>
          ${
            gs.hasMaffucciCard()
              ? `<button type="button" class="shop-buy-btn maffucci" style="width:100%;margin-top:8px" data-action="jeep-pay-maffucci" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>
                  💳 ${gs.canUseMaffucciCard() ? `Carta del Maffucci: Paga rate a 0 € (Occhio al Babbo!)` : `Carta del Maffucci — aspetta ancora qualche giorno`}
                </button>`
              : ''
          }
        </div>
      `;
    } else {
      jeepHtml = `
        <div class="jeep-card owned">
          <div class="jeep-head">
            <span class="shop-icon">🚙</span>
            <div>
              <div class="shop-item-title">Jeep Avenger — TUA AL 100%! <span class="shop-bonus">+${JEEP_AVENGER.bonusPct}%</span></div>
              <div class="shop-item-desc">${gs.isJeepAtMechanic() ? `🔧 Attualmente dal meccanico (${gs.jeep.mechanicDaysLeft}g rimasti): ${gs.jeep.mechanicReason}` : 'Parcheggiata nel Garage VIP! Zero debiti, personalizzabile in 3D.'}</div>
            </div>
            <span class="shop-badge-owned">${gs.isJeepAtMechanic() ? `🔧 ${gs.jeep.mechanicDaysLeft}G` : 'TUA ✓'}</span>
          </div>
        </div>
      `;
    }

    // === SEZIONE MOTORINO LIBERTY 150S ===
    const scooterHtml = `
      <div class="shop-item ${gs.scooterOwned ? 'unlocked' : ''}">
        <div class="shop-item-left">
          <span class="shop-icon">${LIBERTY_150S.icon}</span>
          <div>
            <div class="shop-item-title">${LIBERTY_150S.name} <span class="shop-bonus">+${LIBERTY_150S.bonusPct}% · +${LIBERTY_150S.workBonusEuro}€ serra</span></div>
            <div class="shop-item-desc">${LIBERTY_150S.description}</div>
          </div>
        </div>
        ${
          gs.scooterOwned
            ? `<span class="shop-badge-owned">IN GARAGE ✓</span>`
            : `<button type="button" class="shop-buy-btn trophy" data-action="buy-scooter" ${money >= LIBERTY_150S.price ? '' : 'disabled'}>${LIBERTY_150S.price.toLocaleString('it-IT')} €</button>`
        }
      </div>
    `;

    // === PERK PIETÀ DELLA DEA BENDATA ===
    const pityHtml = `
      <div class="shop-item ${gs.hasPityPerk ? 'unlocked' : ''}">
        <div class="shop-item-left">
          <span class="shop-icon">${GAMBLING_PITY_PERK.icon}</span>
          <div>
            <div class="shop-item-title">${GAMBLING_PITY_PERK.name}</div>
            <div class="shop-item-desc">${GAMBLING_PITY_PERK.description}</div>
          </div>
        </div>
        ${
          gs.hasPityPerk
            ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
            : `<button type="button" class="shop-buy-btn trophy" data-action="buy-pity" ${money >= GAMBLING_PITY_PERK.price ? '' : 'disabled'}>${GAMBLING_PITY_PERK.price} €</button>`
        }
      </div>
      <div class="shop-item ${gs.hasCyclistStance ? 'unlocked' : ''}">
        <div class="shop-item-left">
          <span class="shop-icon">${CYCLIST_STANCE_POWERUP.icon}</span>
          <div>
            <div class="shop-item-title">${CYCLIST_STANCE_POWERUP.name} <span class="shop-bonus">+15% Rocket League</span></div>
            <div class="shop-item-desc">${CYCLIST_STANCE_POWERUP.description}</div>
          </div>
        </div>
        ${
          gs.hasCyclistStance
            ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
            : `<button type="button" class="shop-buy-btn trophy" data-action="buy-cyclist" ${money >= gs.getTechPrice(CYCLIST_STANCE_POWERUP.price) ? '' : 'disabled'}>${gs.getTechPrice(CYCLIST_STANCE_POWERUP.price)} €</button>`
        }
      </div>
      <div class="shop-item ${gs.hasSpeedShoes ? 'unlocked' : ''}">
        <div class="shop-item-left">
          <span class="shop-icon">${SPEED_SHOES_POWERUP.icon}</span>
          <div>
            <div class="shop-item-title">${SPEED_SHOES_POWERUP.name} <span class="shop-bonus">+45% Velocità</span></div>
            <div class="shop-item-desc">${SPEED_SHOES_POWERUP.description}</div>
          </div>
        </div>
        ${
          gs.hasSpeedShoes
            ? `<span class="shop-badge-owned">AI PIEDI ✓</span>`
            : `<button type="button" class="shop-buy-btn trophy" data-action="buy-speed-shoes" ${money >= gs.getTechPrice(SPEED_SHOES_POWERUP.price) ? '' : 'disabled'}>${gs.getTechPrice(SPEED_SHOES_POWERUP.price)} €</button>`
        }
      </div>
    `;

    // === SEZIONE CONSOLE ===
    const consolesHtml = CONSOLES.map((c) => {
      const owned = gs.hasConsole(c.id);
      const playsLeft = gs.getConsolePlaysLeft(c.id);
      const price = gs.getTechPrice(c.price);
      const canBuy = !owned && money >= price;
      return `
        <div class="shop-item ${owned ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${c.icon}</span>
            <div>
              <div class="shop-item-title">${c.name} <span class="shop-bonus">+${c.bonusPct}%${price < c.price ? ' · -30%!' : ''}</span></div>
              <div class="shop-item-desc">${c.description}</div>
            </div>
          </div>
          ${
            owned
              ? `<button type="button" class="shop-buy-btn play" data-action="play-console" data-id="${c.id}" ${playsLeft > 0 && !gs.isSleepyTime() ? '' : 'disabled'}>${gs.isSleepyTime() ? '😴' : `▶ ${playsLeft}/3`}</button>`
              : `<button type="button" class="shop-buy-btn" data-action="buy-console" data-id="${c.id}" ${canBuy ? '' : 'disabled'}>${price} €</button>`
          }
        </div>
      `;
    }).join('');

    // === SEZIONE UPGRADE CAMERA 3D ===
    const upgradesHtml = ROOM_UPGRADES.map((u) => {
      const owned = gs.hasRoomUpgrade(u.id);
      const price = gs.getTechPrice(u.price);
      const canBuy = !owned && money >= price;
      return `
        <div class="shop-item ${owned ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${u.icon}</span>
            <div>
              <div class="shop-item-title">${u.name} <span class="shop-bonus">+${u.bonusPct}%${price < u.price ? ' · -30%!' : ''}</span></div>
              <div class="shop-item-desc">${u.description}</div>
            </div>
          </div>
          ${
            owned
              ? `<span class="shop-badge-owned">IN CAMERA ✓</span>`
              : `<button type="button" class="shop-buy-btn" data-action="buy-upgrade" data-id="${u.id}" ${canBuy ? '' : 'disabled'}>${price} €</button>`
          }
        </div>
      `;
    }).join('');

    // === SEZIONE POWER-UP ===
    const powerupsHtml = POWERUPS.map((pu) => {
      const owned = gs.inventory[pu.id] || 0;
      const canBuy = money >= pu.price;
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
            ${pu.price} €
          </button>
        </div>
      `;
    }).join('');

    // === SEZIONE MEGA-ACQUISTI ENDGAME ===
    const endgameHtml = ENDGAME_UPGRADES.map((item) => {
      const unlocked = gs.hasEndgameUpgrade(item.id);
      const price = item.room3d ? gs.getTechPrice(item.price) : item.price;
      const canBuy = !unlocked && money >= price;
      return `
        <div class="shop-item ${unlocked ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${item.icon}</span>
            <div>
              <div class="shop-item-title">${item.name} <span class="shop-bonus">+${item.bonusPct}%${price < item.price ? ' · -30%!' : ''}</span></div>
              <div class="shop-item-desc">${item.description}</div>
            </div>
          </div>
          ${
            unlocked
              ? `<span class="shop-badge-owned">INSTALLATO ✓</span>`
              : `<button type="button" class="shop-buy-btn trophy" data-action="buy-endgame" data-id="${item.id}" ${canBuy ? '' : 'disabled'}>${price.toLocaleString('it-IT')} €</button>`
          }
        </div>
      `;
    }).join('');

    // === SEZIONE TROFEI ===
    const trophiesHtml = TROPHIES.map((trophy) => {
      const unlocked = gs.hasTrophy(trophy.id);
      const canBuy = !unlocked && money >= trophy.price;
      return `
        <div class="shop-item ${unlocked ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${trophy.icon}</span>
            <div>
              <div class="shop-item-title">${trophy.name} <span class="shop-bonus">+${trophy.bonusPct}%</span></div>
              <div class="shop-item-desc">${trophy.description}</div>
            </div>
          </div>
          ${
            unlocked
              ? `<span class="shop-badge-owned">TUO ✓</span>`
              : `<button type="button" class="shop-buy-btn trophy" data-action="buy-trophy" data-id="${trophy.id}" ${canBuy ? '' : 'disabled'}>${trophy.price} €</button>`
          }
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Il Sogno di Vita del Berò</div>
            <h2 class="modal-title">🛋️ Negozio & Concessionaria</h2>
            <div class="modal-sub">
              Saldo: <strong>${money.toLocaleString('it-IT')} €</strong> · Bonus totale: <strong>+${passivePct}%</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          ${
            money < 20
              ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Chiedi la Paghetta della Mamma (+50 €)</button>`
              : ''
          }

          <div class="shop-section-title">🚙 Concessionaria & Veicoli di Berò</div>
          ${jeepHtml}
          <div class="shop-list">${scooterHtml}</div>

          <div class="shop-section-title">🍀 Perk Casinò & Power-Up</div>
          <div class="shop-list">${pityHtml}${powerupsHtml}</div>

          <div class="shop-section-title">🎮 Console & Mini-Giochi (visibili in 3D in Camera!)</div>
          <div class="shop-list">${consolesHtml}</div>

          <div class="shop-section-title">🛋️ Upgrade Camera dei Sogni (visibili in 3D!)</div>
          <div class="shop-list">${upgradesHtml}</div>

          <div class="shop-section-title">🏆 Premi & Trofei del Berò</div>
          <div class="shop-list">${trophiesHtml}</div>

          <div class="shop-section-title">👑 Mega-Acquisti Endgame (Visibili in 3D!)</div>
          <div class="shop-list">${endgameHtml}</div>

          <button type="button" class="btn-primary" data-action="open-menu">
            🍝 Torna al Menù del Giorno
          </button>
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;

        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'jeep-cash') {
          this.gameState.buyJeepCash();
          this.render();
          return;
        }
        if (action === 'jeep-finance') {
          this.gameState.buyJeepFinanced();
          this.render();
          return;
        }
        if (action === 'jeep-pay-one') {
          this.gameState.payJeepInstallmentNow(false);
          this.render();
          return;
        }
        if (action === 'jeep-pay-all') {
          this.gameState.payJeepInstallmentNow(true);
          this.render();
          return;
        }
        if (action === 'jeep-pay-maffucci') {
          this.gameState.useMaffucciCardForJeepRate();
          this.render();
          return;
        }
        if (action === 'buy-scooter') {
          this.gameState.buyScooter();
          this.render();
          return;
        }
        if (action === 'buy-pity') {
          this.gameState.buyPityPerk();
          this.render();
          return;
        }
        if (action === 'buy-cyclist') {
          this.gameState.buyCyclistStance();
          this.render();
          return;
        }
        if (action === 'buy-speed-shoes') {
          this.gameState.buySpeedShoes();
          this.render();
          return;
        }
        if (action === 'buy-console') {
          this.gameState.buyConsole(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'buy-upgrade') {
          this.gameState.buyRoomUpgrade(btn.dataset.id);
          this.render();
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
          this.render();
          return;
        }
        if (action === 'buy-trophy') {
          this.gameState.buyTrophy(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'buy-endgame') {
          this.gameState.buyEndgameUpgrade(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'allowance') {
          this.gameState.refillEmergencyChips();
          this.render();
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

import { POWERUPS, TROPHIES } from '../game/ShopCatalog.js';

export class ShopModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenMenu: () => void }} callbacks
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
      if (e.target === this.root) {
        this.close();
      }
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
    if (typeof this.callbacks.onClose === 'function') {
      this.callbacks.onClose();
    }
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const money = this.gameState.money;
    const passivePct = this.gameState.getPassiveBonusPct();

    const powerupsHtml = POWERUPS.map((pu) => {
      const owned = this.gameState.inventory[pu.id] || 0;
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

    const trophiesHtml = TROPHIES.map((trophy) => {
      const unlocked = this.gameState.hasTrophy(trophy.id);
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
            <div class="modal-kicker">Anti-Lavoro Official Store</div>
            <h2 class="modal-title">🛋️ Negozio di Berò</h2>
            <div class="modal-sub">
              Saldo: <strong>${money} €</strong> · Bonus Premi: <strong>+${passivePct}%</strong>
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

          <div class="shop-section-title">⚡ Power-Up (usabili sulle scommesse)</div>
          <div class="shop-list">${powerupsHtml}</div>

          <div class="shop-section-title">🏆 Premi & Trofei Anti-Lavoro (esposti in 3D!)</div>
          <div class="shop-list">${trophiesHtml}</div>

          <button type="button" class="btn-primary" data-action="open-menu">
            🍝 Torna al Menù del Giorno
          </button>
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

        if (action === 'close') {
          this.close();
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
    }
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

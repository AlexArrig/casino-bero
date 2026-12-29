import { GAME_MINUTES } from '../game/GameBalance.js';
import { CONSOLES } from '../game/ShopCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

/** 🎮 Angolo Console (v5.66.0): la scrivania delle console in Camera, separata dal PC. */
export class ConsoleDeskModal {
  constructor(container, gameState, callbacks = {}) {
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
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.dataset.action;
      if (action === 'close') this.close();
      else if (action === 'play-console') {
        this._hide();
        this.callbacks.onPlayConsole?.(btn.dataset.id);
      } else if (action === 'shop') {
        this._hide();
        this.callbacks.onOpenShop?.();
      }
    });
    this.container.appendChild(this.root);
  }

  open() {
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  _hide() {
    this.isOpen = false;
    this.root.classList.add('hidden');
  }

  close() {
    if (!this.isOpen) return;
    this._hide();
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;
    const gs = this.gameState;
    const sleepy = gs.isSleepyTime();
    const cards = CONSOLES.map((c) => {
      const owned = gs.hasConsole(c.id);
      const isDeck = c.id === 'steamdeck';
      const left = isDeck ? Infinity : gs.getConsolePlaysLeft(c.id);
      let right;
      let sub;
      if (!owned) {
        sub = `Comprala al Negozio per giocare a "${c.gameTitle}"`;
        right = `<button type="button" class="shop-buy-btn" data-action="shop">🛒 ${formatNum(gs.getScaledPrice?.(c.price) ?? c.price)} €</button>`;
      } else if (sleepy) {
        sub = 'Troppo tardi: ora di dormire!';
        right = '<span class="shop-badge-owned">😴</span>';
      } else if (left <= 0) {
        sub = `${c.gameTitle} · partite di oggi finite (3/3). Torna domani!`;
        right = '<span class="shop-badge-owned">✓ Fatto</span>';
      } else {
        sub = isDeck ? `Aviator del Berò · partite illimitate · ⏱️ +${GAME_MINUTES.aviator}m` : `${c.gameTitle} · Partite oggi: ${left}/3 · ⏱️ +15m`;
        right = `<button type="button" class="shop-buy-btn play" data-action="play-console" data-id="${c.id}">▶ Gioca</button>`;
      }
      return `
        <div class="shop-item ${owned ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${c.icon}</span>
            <div>
              <div class="shop-item-title">${c.name}</div>
              <div class="shop-item-desc">${sub}</div>
            </div>
          </div>
          ${right}
        </div>
      `;
    }).join('');

    this.root.innerHTML = `
      <div class="modal-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Camera del Berò · Muro Est</div>
            <h2 class="modal-title">🎮 Angolo Console</h2>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>
        <div class="modal-body">
          <div class="shop-list">${cards}</div>
          <div class="result-actions">
            <button type="button" class="btn-secondary" data-action="close">💤 Vai AFK</button>
          </div>
        </div>
      </div>
    `;
  }
}

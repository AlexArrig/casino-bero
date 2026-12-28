import { BERO_CARDS, CARD_PACKS, CARD_RARITIES } from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

export class CardsModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'packs'; // 'packs' | 'album'
    this.lastPull = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(tab = 'packs') {
    this.tab = tab;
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
    const uniqueCount = gs.getUniqueCardsCount();
    const totalCards = BERO_CARDS.length;

    let bodyHtml = '';

    if (this.tab === 'packs') {
      const pullHtml = this.lastPull
        ? `
          <div class="shop-section-title">✨ Carte Trovate${this.lastPull.totalRefund > 0 ? ` · Rimborso doppioni: +${formatNum(this.lastPull.totalRefund)} €` : ''}</div>
          <div class="cards-pull-grid">
            ${this.lastPull.pulled
              .map(({ card, isDuplicate, refund }) => {
                const meta = CARD_RARITIES[card.rarity];
                return `
                  <div class="bero-card rarity-${card.rarity}">
                    <span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span>
                    <div class="card-big-icon">${card.icon}</div>
                    <div class="card-title">${card.name}</div>
                    <div class="card-quote">"${card.quote}"</div>
                    <div class="card-status ${isDuplicate ? 'dup' : 'new'}">
                      ${isDuplicate ? `Doppione +${formatNum(refund)} €` : '★ NUOVA!'}
                    </div>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
        : `<div class="morning-subcard">Colleziona tutte le ${totalCards} carte del mondo del Berò! A 6 carte diverse sblocchi l’<strong>Espositore Olografico 3D</strong> sulla mensola in Camera!</div>`;

      const packsHtml = CARD_PACKS.map((p) => {
        const price = gs.getScaledPrice(p.price);
        const canBuy = gs.money >= price;
        return `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${p.icon}</span>
              <div>
                <div class="shop-item-title">${p.name}</div>
                <div class="shop-item-desc">${p.description}</div>
              </div>
            </div>
            <button
              type="button"
              class="shop-buy-btn ${p.id === 'vip' ? 'trophy' : ''}"
              data-action="buy-pack"
              data-id="${p.id}"
              ${canBuy ? '' : 'disabled'}
            >${formatNum(price)} €</button>
          </div>
        `;
      }).join('');

      bodyHtml = `
        ${pullHtml}
        <div class="shop-section-title">📦 Bustine Disponibili</div>
        <div class="shop-list">${packsHtml}</div>
      `;
    } else {
      const pct = Math.round((uniqueCount / totalCards) * 100);
      const albumGrid = BERO_CARDS.map((card) => {
        const qty = gs.cardCollection[card.id] || 0;
        const meta = CARD_RARITIES[card.rarity];
        if (qty <= 0) {
          return `
            <div class="bero-card locked">
              <span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span>
              <div class="card-big-icon">❓</div>
              <div class="card-title">???</div>
            </div>
          `;
        }
        return `
          <div class="bero-card rarity-${card.rarity}">
            <span class="card-rarity-pill" style="color:${meta.color}">${meta.label} · x${qty}</span>
            <div class="card-big-icon">${card.icon}</div>
            <div class="card-title">${card.name}</div>
            <div class="card-quote">"${card.quote}"</div>
          </div>
        `;
      }).join('');

      bodyHtml = `
        <div class="morning-subcard">
          Completamento Album: <strong>${uniqueCount}/${totalCards}</strong> (${pct}%)
          ${uniqueCount >= 6 ? ' · ✨ Espositore 3D sbloccato in Camera!' : ' · A 6 carte sblocchi l’Espositore 3D in Camera!'}
        </div>
        <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${pct}%"></div></div>
        <div class="cards-album-grid">${albumGrid}</div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Collezionismo del Berò</div>
            <h2 class="modal-title">🃏 Bustine & Album Carte</h2>
            <div class="modal-sub">
              Saldo: <strong>${formatNum(gs.money)} €</strong> · Album: <strong>${uniqueCount}/${totalCards}</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'packs' ? 'active' : ''}" data-action="tab" data-tab="packs"><span>📦 Bustine</span></button>
          <button type="button" class="meal-tab ${this.tab === 'album' ? 'active' : ''}" data-action="tab" data-tab="album"><span>📖 Album (${uniqueCount}/${totalCards})</span></button>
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
        if (action === 'buy-pack') {
          const res = this.gameState.openCardPack(btn.dataset.id);
          if (res.ok) {
            this.lastPull = res;
            this.render();
          }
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

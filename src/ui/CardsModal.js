import { CARD_SETS, CARD_PACKS, CARD_RARITIES, CARD_MAX_STARS, CARD_STAR_COPIES, CARD_GOLD_SET_BONUS, BERO_CARDS, cardStars, getCardSetById } from '../game/CardCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

const starsHtml = (n) => `<span class="card-stars">${'★'.repeat(n)}<span class="off">${'★'.repeat(Math.max(0, CARD_MAX_STARS - n))}</span></span>`;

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
    this.albumSet = 'vita';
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
    this.lastPull = null;
    this.root.classList.remove('hidden');
    this.render();
    // Le Espansioni nuove restano evidenziate in questa apertura, poi non sono più "nuove".
    this.gameState.markCardSetsSeen?.();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _cardHtml(card, copies, extra = '', noStars = false) {
    const meta = CARD_RARITIES[card.rarity];
    const stars = noStars ? 0 : cardStars(copies);
    return `
      <div class="bero-card rarity-${card.rarity}${stars >= CARD_MAX_STARS ? ' maxed' : ''}">
        <span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span>
        <div class="card-big-icon">${card.icon}</div>
        <div class="card-title">${card.name}</div>
        <div class="card-quote">"${card.quote}"</div>
        ${noStars ? '' : starsHtml(stars)}
        ${extra}
      </div>
    `;
  }

  _nextStarText(copies) {
    const next = CARD_STAR_COPIES.find((n) => n > copies);
    return next ? `${copies}/${next} copie` : `${copies} copie`;
  }

  _pullHtml() {
    const pull = this.lastPull;
    if (!pull) return '';
    const set = getCardSetById(pull.set);
    return `
      <div class="cards-pull">
        <div class="shop-section-title">✨ ${set ? `${set.icon} ${set.name}` : 'Carte trovate'}${pull.totalRefund > 0 ? ` · Doppioni: +${formatNum(pull.totalRefund)} €` : ''}</div>
        <div class="cards-pull-grid">
          ${pull.pulled
            .map(({ card, isDuplicate, refund, starUp, copies, stars }) => {
              const status = !isDuplicate
                ? '<div class="card-status new">★ NUOVA!</div>'
                : starUp
                  ? `<div class="card-status new">⬆️ ${'★'.repeat(stars)}!</div>`
                  : refund > 0
                    ? `<div class="card-status dup">+${formatNum(refund)} €</div>`
                    : `<div class="card-status dup">${this._nextStarText(copies)}</div>`;
              return this._cardHtml(card, copies, status);
            })
            .join('')}
        </div>
      </div>
    `;
  }

  _setRowHtml(st) {
    const gs = this.gameState;
    const { set } = st;
    if (!st.unlocked) {
      return `
        <div class="card-set locked" style="--set-color:${set.color}">
          <div class="card-set-head">
            <span class="card-set-icon">🔒</span>
            <div class="card-set-info">
              <div class="card-set-name">${set.name}</div>
              <div class="card-set-sub">Nuova Espansione: si apre con ${st.unlockAt} Prestigi fatti${st.prestigesLeft > 0 ? ` (ne mancano ${st.prestigesLeft})` : ''}</div>
            </div>
          </div>
        </div>
      `;
    }
    const pct = Math.round((st.owned / st.total) * 100);
    if (set.noPacks) {
      return `
        <div class="card-set${st.complete ? ' complete' : ''}" style="--set-color:${set.color}">
          <div class="card-set-head">
            <span class="card-set-icon">${set.icon}</span>
            <div class="card-set-info">
              <div class="card-set-name">${set.name}</div>
              <div class="card-set-sub">${st.owned}/${st.total} carte · niente Bustine: te le danno gli amici</div>
            </div>
            <button type="button" class="card-set-album" data-action="album" data-set="${set.id}">📖</button>
          </div>
          <div class="card-set-bar"><div style="width:${pct}%"></div></div>
          <div class="card-set-perk ${st.complete ? 'on' : ''}">${st.complete ? '✅' : '🎁'} Set completo: ${set.perk.text}</div>
          <div class="card-set-perk">🤝 Ogni amico ti regala la sua Carta Rara al Lv.3 e la sua Carta Leggendaria al Lv.5 (Carriera › NPC).</div>
        </div>
      `;
    }
    const buttons = CARD_PACKS.map((p) => {
      const price = gs.getCardPackPrice(set.id, p.id);
      return `
        <button type="button" class="card-pack-btn ${p.id === 'vip' ? 'vip' : ''}" data-action="buy-pack" data-pack="${p.id}" data-set="${set.id}" ${gs.money >= price ? '' : 'disabled'}>
          <span class="card-pack-name">${p.icon} ${p.name}</span>
          <span class="card-pack-price">${formatNum(price)} €</span>
        </button>
      `;
    }).join('');
    return `
      <div class="card-set${st.complete ? ' complete' : ''}${st.isNew ? ' is-new' : ''}" style="--set-color:${set.color}">
        <div class="card-set-head">
          <span class="card-set-icon">${set.icon}</span>
          <div class="card-set-info">
            <div class="card-set-name">${set.name}${st.isNew ? ' <span class="card-set-new">NUOVA</span>' : ''}</div>
            <div class="card-set-sub">${st.owned}/${st.total} carte · ${st.stars}/${st.maxStars} ★${st.gold ? ' · 🌟 Set d’Oro' : ''}</div>
          </div>
          <button type="button" class="card-set-album" data-action="album" data-set="${set.id}">📖</button>
        </div>
        <div class="card-set-bar"><div style="width:${pct}%"></div></div>
        <div class="card-set-perk ${st.complete ? 'on' : ''}">${st.complete ? '✅' : '🎁'} Set completo: ${set.perk.text}</div>
        <div class="card-pack-row">${buttons}</div>
      </div>
    `;
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const sets = gs.getCardSetsStatus();
    const uniqueCount = gs.getUniqueCardsCount();
    const open = sets.filter((s) => s.unlocked);
    const openTotal = open.reduce((a, s) => a + s.total, 0);

    let bodyHtml = '';
    if (this.tab === 'packs') {
      const intro = this.lastPull
        ? ''
        : `<div class="cards-intro">Completa un’Espansione per attivare il suo premio per sempre. I doppioni danno le stelle (★★ a ${CARD_STAR_COPIES[1]} copie, ★★★ a ${CARD_STAR_COPIES[2]}): tutte le carte di un set a ★★★ = Set d’Oro, +${CARD_GOLD_SET_BONUS}% fisso. Una nuova Espansione ogni 2 Prestigi.</div>`;
      bodyHtml = `
        ${this._pullHtml()}
        ${intro}
        <div class="card-set-list">${sets.map((s) => this._setRowHtml(s)).join('')}</div>
      `;
    } else {
      const st = sets.find((s) => s.set.id === this.albumSet && s.unlocked) || sets[0];
      this.albumSet = st.set.id;
      const chips = open
        .map((s) => `<button type="button" class="card-album-chip ${s.set.id === st.set.id ? 'active' : ''}" data-action="album" data-set="${s.set.id}" style="--set-color:${s.set.color}">${s.set.icon} ${s.owned}/${s.total}${s.complete ? ' ✅' : ''}</button>`)
        .join('');
      const grid = st.set.cards
        .map((card) => {
          const copies = gs.getCardCopies(card.id);
          if (copies <= 0) {
            const meta = CARD_RARITIES[card.rarity];
            return `
              <div class="bero-card locked">
                <span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span>
                <div class="card-big-icon">❓</div>
                <div class="card-title">???</div>
              </div>
            `;
          }
          if (st.set.noPacks) return this._cardHtml(card, copies, '', true);
          return this._cardHtml(card, copies, `<div class="card-copies">${this._nextStarText(copies)}</div>`);
        })
        .join('');
      bodyHtml = `
        <div class="card-album-chips">${chips}</div>
        <div class="card-set-perk big ${st.complete ? 'on' : ''}" style="--set-color:${st.set.color}">
          <strong>${st.set.icon} ${st.set.name}</strong> · ${st.owned}/${st.total} carte · ${st.stars}/${st.maxStars} ★<br>
          ${st.complete ? '✅ Premio attivo' : '🎁 Premio del set completo'}: ${st.set.perk.text}${st.gold ? ` · 🌟 Set d’Oro +${CARD_GOLD_SET_BONUS}%` : ''}${st.set.noPacks ? '<br>🤝 Rara al Lv.3 e Leggendaria al Lv.5 di ogni amico.' : ''}
        </div>
        <div class="cards-album-grid">${grid}</div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet cards-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Collezionismo del Berò</div>
            <h2 class="modal-title">🃏 Carte del Berò</h2>
            <div class="modal-sub">Album: <strong>${uniqueCount}/${BERO_CARDS.length}</strong> · Espansioni aperte: <strong>${open.length}/${CARD_SETS.length}</strong> (${openTotal} carte)</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'packs' ? 'active' : ''}" data-action="tab" data-tab="packs"><span>📦 Espansioni</span></button>
          <button type="button" class="meal-tab ${this.tab === 'album' ? 'active' : ''}" data-action="tab" data-tab="album"><span>📖 Album</span></button>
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
        if (action === 'album') {
          this.tab = 'album';
          this.albumSet = btn.dataset.set;
          this.render();
          return;
        }
        if (action === 'buy-pack') {
          const res = this.gameState.openCardPack(btn.dataset.pack, btn.dataset.set);
          if (res.ok) {
            this.lastPull = res;
            this.render();
            this.root.querySelector('.modal-body')?.scrollTo({ top: 0 });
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

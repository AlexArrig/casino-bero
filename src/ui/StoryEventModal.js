import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// === EVENTI A SORPRESA (v5.59.0) ===
// Finestra unica per gli eventi della vita del Capo (RL2, pugno all'ascensore, statua, Juve) e per
// le visite degli amici, che hanno due scelte. Gli eventi in arrivo si mettono in coda.
export class StoryEventModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this._queue = [];
    this._current = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
      const btn = e.target.closest('[data-ev]');
      if (!btn) return;
      if (btn.dataset.ev === 'close') this.close();
      else if (btn.dataset.ev === 'choice') this._choose(btn.dataset.id);
    });
    this.container.appendChild(this.root);
  }

  /** Evento semplice: { icon, title, text }. Si apre appena stai giocando (niente altre schermate). */
  push(ev) {
    this._queue.push({ type: 'event', ...ev });
    this.flush();
  }

  /** Chiamato spesso da main.js: apre il prossimo evento in coda quando si torna a giocare. */
  flush() {
    if (!this.isOpen && this._queue.length && this.gameState.mode === 'PLAYING') this._next();
  }

  /** Visita di un amico: scelta con due bottoni. */
  openFriend() {
    const visit = this.gameState.getFriendVisit?.();
    if (!visit) {
      this.gameState.notify('🚪 Se n’è già andato…', 'info');
      return;
    }
    this._queue.unshift({ type: 'friend', visit });
    this._next(true);
  }

  _next(force = false) {
    if (this.isOpen && !force) return;
    const ev = this._queue.shift();
    if (!ev) return;
    this._current = ev;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.callbacks.onOpen?.();
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._current = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _choose(id) {
    const res = this.gameState.resolveFriendChoice(id);
    if (!res.ok) {
      if (res.message) this.gameState.notify(res.message, 'error');
      if (!this.gameState.getFriendVisit()) this.close();
      return;
    }
    this._current = { type: 'friendResult', res };
    this.render();
  }

  render() {
    const ev = this._current;
    if (!ev) return;
    let body = '';
    if (ev.type === 'event') {
      body = `
        <div class="life-ev-icon">${ev.icon || '✨'}</div>
        <h2 class="life-ev-title">${esc(ev.title)}</h2>
        <p class="life-ev-text">${esc(ev.text)}</p>
        <button type="button" class="btn-primary" data-ev="close">Ok</button>`;
    } else if (ev.type === 'friend') {
      const { friend, scene } = ev.visit;
      const gs = this.gameState;
      body = `
        <div class="life-ev-icon">🚪</div>
        <h2 class="life-ev-title">${friend.icon || ''} ${esc(friend.name)} è passato a trovarti</h2>
        ${(() => {
          const p = gs.getFriendProgress?.(friend.id);
          if (!p) return '';
          return p.level > 0
            ? `<div class="life-ev-friend">🤝 Lv.${p.level} · ${esc(p.title)} · ${esc(friend.role || '')}</div>`
            : `<div class="life-ev-friend">✨ Nuova conoscenza: ${esc(friend.role || '')}</div>`;
        })()}
        <p class="life-ev-text">${esc(scene.text)}</p>
        <div class="life-ev-choices">
          ${scene.choices
            .map((c) => {
              const tags = [];
              if (c.cost) tags.push(`−${formatNum(gs.getScaledPrice(c.cost))} €`);
              if (c.money) tags.push(`+${formatNum(gs.getScaledPrice(c.money))} €`);
              if (c.minutes) tags.push(`⏱️ ${c.minutes >= 60 ? `${Math.round((c.minutes / 60) * 10) / 10}h` : `${c.minutes}m`}`);
              if (c.morale > 0) tags.push(`+${c.morale}% oggi`);
              if (c.chance != null) tags.push('🎲 si vedrà');
              return `<button type="button" class="decision-card work" data-ev="choice" data-id="${c.id}">
                <div class="decision-head"><span>${esc(c.label)}</span><span class="decision-tag">${tags.join(' · ')}</span></div>
              </button>`;
            })
            .join('')}
        </div>`;
    } else if (ev.type === 'friendResult') {
      const r = ev.res;
      const parts = [];
      if (r.delta) parts.push(`${r.delta > 0 ? '+' : '−'}${formatNum(Math.abs(r.delta))} €`);
      if (r.morale) parts.push(`${r.morale > 0 ? '+' : ''}${r.morale}% morale oggi`);
      if (r.minutes) parts.push(`⏱️ ${r.minutes} minuti`);
      body = `
        <div class="life-ev-icon">${r.won === false || r.morale < 0 ? '😅' : '🍻'}</div>
        <h2 class="life-ev-title">${esc(r.friend.name)}</h2>
        <p class="life-ev-text">${esc(r.text)}</p>
        ${parts.length ? `<div class="life-ev-delta">${parts.join(' · ')}</div>` : ''}
        ${r.gift ? `<div class="life-ev-gift">🎁 <strong>${esc(r.gift.title)}!</strong> ${esc(r.gift.text)}${r.gift.cash ? ` <strong>+${formatNum(r.gift.cash)} €</strong>` : ''}${r.gift.morale ? ` · +${r.gift.morale}% oggi` : ''}</div>` : ''}
        <button type="button" class="btn-primary" data-ev="close">Ciao ${esc(r.friend.name)}!</button>`;
    }
    this.root.innerHTML = `<div class="modal-sheet life-ev-sheet">${body}</div>`;
  }
}

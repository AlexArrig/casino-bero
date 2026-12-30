import { CALENDAR_TOTAL, DAILY_REWARDS, DIFFICULTY_LABEL, CALENDAR_TITLES } from '../game/CalendarCatalog.js';
import { getVipTitleById } from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

/**
 * 📅 Oggi (v5.64.0): Calendario dei 30 giorni, 3 sfide del giorno, Banco dei Gettoni e Stile
 * (titolo, pioggia delle vincite, fiammella, cornice del Saldo, Hoverboard).
 */
const TABS = [
  ['calendar', '📅', 'Calendario'],
  ['challenges', '🎯', 'Sfide'],
  ['shop', '🎟️', 'Banco'],
  ['style', '🎨', 'Stile'],
];

const STYLE_DEFAULTS = {
  rain: { value: 'coins', icon: '🪙', name: 'Monete' },
  flame: { value: 'classic', icon: '🔥', name: 'Classica' },
  frame: { value: 'none', icon: '▫️', name: 'Nessuna' },
};

export class DailyModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.tab = 'calendar';
    this._justClaimed = null;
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
      if (btn && !btn.disabled) this._onAction(btn.dataset.action, btn.dataset);
    });
    this.container.appendChild(this.root);
    this.gameState.on?.('dailyChange', () => this.isOpen && this.render());
  }

  open(tab = null) {
    if (tab) this.tab = tab;
    this._justClaimed = null;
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

  _onAction(action, data) {
    const gs = this.gameState;
    if (action === 'close') return this.close();
    if (action === 'tab') {
      this.tab = data.tab;
      this._justClaimed = null;
      return this.render();
    }
    if (action === 'claim') {
      const r = gs.claimCalendarDay();
      if (!r.ok) {
        gs.notify(r.message, 'info');
        return;
      }
      this._justClaimed = r;
      return this.render();
    }
    if (action === 'reroll') {
      const r = gs.rerollDailyChallenge(Number(data.idx));
      if (!r.ok) gs.notify(r.message, 'info');
      return this.render();
    }
    if (action === 'buy') {
      const r = gs.buyTokenReward(data.id);
      if (!r.ok) gs.notify(r.message, 'info');
      return this.render();
    }
    if (action === 'style') {
      gs.setDailyStyle(data.kind, data.value);
      gs.emitSound?.('click');
      return this.render();
    }
    if (action === 'title') {
      gs.setCalendarTitle(data.id || null);
      gs.emitSound?.('click');
      return this.render();
    }
    if (action === 'hover') {
      const r = gs.toggleHoverboard();
      if (!r.ok) gs.notify(r.message, 'info');
      else gs.notify(r.on ? '🛹 Sei salito sull’Hoverboard RGB! (tasto H per scendere)' : '🛹 Sei sceso dall’Hoverboard.', 'info');
      return this.render();
    }
    if (action === 'wardrobe') {
      this.close();
      this.callbacks.onOpenWardrobe?.();
    }
  }

  _rewardCard(r, { state = '', day = null, big = false } = {}) {
    return `<div class="cal-cell ${state} ${r?.epic ? 'epic' : ''} ${big ? 'big' : ''}">
      ${day != null ? `<div class="cal-day">G${day}</div>` : ''}
      <div class="cal-icon">${r ? r.icon : '❓'}</div>
      <div class="cal-name">${r ? r.name : 'In arrivo'}</div>
    </div>`;
  }

  _calendarHtml() {
    const gs = this.gameState;
    const st = gs.getCalendarStatus();
    const cells = [];
    for (let i = 0; i < CALENDAR_TOTAL; i += 1) {
      const d = st.days[i];
      const state = d ? (d.claimed ? 'claimed' : d.next ? (st.canClaim ? 'ready' : 'next') : 'locked') : 'soon';
      cells.push(this._rewardCard(d?.reward || null, { state, day: i + 1 }));
    }
    const next = st.days[st.nextIdx];
    let head;
    if (this._justClaimed) {
      const r = this._justClaimed.reward;
      head = `<div class="cal-claimed-box ${r.epic ? 'epic' : ''}">
        <div class="cal-claimed-icon">${r.icon}</div>
        <div><div class="cal-claimed-title">Giorno ${this._justClaimed.day}: ${r.name}</div>
        <div class="shop-item-desc">${r.desc}</div>
        ${r.kind === 'avatar' ? '<button type="button" class="btn-secondary" data-action="wardrobe" style="margin-top:6px">👔 Mettilo nell’Armadio</button>' : ''}
        ${r.kind === 'hover' ? '<button type="button" class="btn-primary" data-action="hover" style="margin-top:6px">🛹 Sali sull’Hoverboard</button>' : ''}
        </div></div>`;
    } else if (st.canClaim && next) {
      head = `<div class="cal-claim-box">
        <div>Il premio di oggi è il <strong>giorno ${st.nextIdx + 1}</strong>: ${next.reward.icon} <strong>${next.reward.name}</strong></div>
        <button type="button" class="btn-primary big-tap-btn" data-action="claim">🎁 Ritira il premio di oggi</button>
      </div>`;
    } else if (!st.hasNext) {
      head = `<div class="morning-subcard">🎉 Hai preso tutti i premi usciti finora! I giorni dal ${st.days.length + 1} al ${CALENDAR_TOTAL} arrivano presto.</div>`;
    } else if (st.clockBack) {
      head = `<div class="morning-subcard">⏰ L’orologio del telefono sembra indietro: il premio torna disponibile alla data giusta.</div>`;
    } else {
      head = `<div class="morning-subcard">✅ Premio di oggi preso. Torna domani per il <strong>giorno ${st.nextIdx + 1}</strong>: ${next.reward.icon} ${next.reward.name}</div>`;
    }
    return `${head}
      <div class="morning-subcard cal-rules">Una casella per ogni giorno in cui entri: se salti un giorno non perdi niente, riprendi da dove eri.</div>
      <div class="cal-grid">${cells.join('')}</div>`;
  }

  _challengesHtml() {
    const dc = this.gameState.getDailyChallenges();
    const rows = dc.list
      .map(
        (c, i) => `<div class="shop-item ${c.done ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${c.done ? '✅' : '🎯'}</span>
            <div style="flex:1">
              <div class="shop-item-title">${c.text}</div>
              <div class="shop-item-desc">${DIFFICULTY_LABEL[c.difficulty]} · ${Math.min(c.p, c.n)}/${c.n} · +${c.tokens} 🎟️</div>
              <div class="jeep-progress" style="margin-top:5px"><div class="jeep-progress-bar" style="width:${c.pct}%"></div></div>
            </div>
          </div>
          ${c.done ? '<span class="shop-badge-owned">FATTA ✓</span>' : dc.rerolled ? '' : `<button type="button" class="stake-btn" data-action="reroll" data-idx="${i}" title="Cambia questa sfida (1 al giorno)">🔄</button>`}
        </div>`
      )
      .join('');
    const wk = this.gameState.getWeeklyChallenge();
    const weekHtml = `<div class="shop-section-title" style="margin-top:10px">📆 Sfida della settimana ${wk.done ? '✅' : ''}</div>
      <div class="morning-subcard">Uguale per tutti fino a domenica. Fatti tutti e 3 i passi: <strong>+${wk.reward.tokens} 🎟️</strong>, <strong>+${formatNum(wk.reward.euro)} €</strong>${wk.reward.points ? ` e <strong>+${wk.reward.points} 🪙</strong>` : ''}, e la 🏆 accanto al tuo nome nella classifica 📅 Settimana.</div>
      <div class="shop-list">${wk.steps
        .map((c) => `<div class="shop-item ${c.done ? 'unlocked' : ''}"><div class="shop-item-left"><span class="shop-icon">${c.done ? '✅' : '📆'}</span><div style="flex:1"><div class="shop-item-title">${c.text}</div><div class="shop-item-desc">${c.p}/${c.n}</div><div class="jeep-progress" style="margin-top:5px"><div class="jeep-progress-bar" style="width:${c.pct}%"></div></div></div></div></div>`)
        .join('')}</div>`;
    return `<div class="morning-subcard">🎯 Tre sfide nuove ogni giorno, uguali per tutti gli amici. Si completano da sole mentre giochi (anche con l’autoplay).
        Tutte e 3: <strong>+${dc.bonus} 🎟️</strong> di bonus${dc.allDone ? ' ✅' : ''}. ${dc.rerolled ? 'Cambio di oggi già usato.' : 'Puoi cambiare una sfida al giorno con 🔄.'}</div>
      <div class="cal-tokens">🎟️ Gettoni Sfida: <strong>${dc.tokens}</strong></div>
      <div class="shop-list">${rows}</div>${weekHtml}`;
  }

  _shopHtml() {
    const gs = this.gameState;
    const tokens = gs.getDailyChallenges().tokens;
    const rows = gs
      .getTokenShop()
      .map(
        (s) => `<div class="shop-item ${s.owned ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${s.reward.icon}</span>
            <div><div class="shop-item-title">${s.reward.name}</div><div class="shop-item-desc">${s.reward.desc}</div></div>
          </div>
          ${s.owned ? '<span class="shop-badge-owned">TUO ✓</span>' : `<button type="button" class="shop-buy-btn ${s.canBuy ? 'trophy' : ''}" data-action="buy" data-id="${s.id}" ${s.canBuy ? '' : 'disabled'}>${s.price} 🎟️</button>`}
        </div>`
      )
      .join('');
    return `<div class="cal-tokens">🎟️ Gettoni Sfida: <strong>${tokens}</strong> · si guadagnano solo con le sfide del giorno</div>
      <div class="shop-list">${rows}</div>`;
  }

  _styleHtml() {
    const gs = this.gameState;
    const st = gs.getDailyStyle();
    const owned = (gs.daily?.rewards || []).map((id) => DAILY_REWARDS[id]);
    const group = (kind, title) => {
      const opts = [STYLE_DEFAULTS[kind], ...owned.filter((r) => r.kind === kind).map((r) => ({ value: r.style, icon: r.icon, name: r.name }))];
      return `<div class="settings-box"><div class="shop-item-title">${title}</div><div class="stake-row">${opts
        .map((o) => `<button type="button" class="stake-btn ${st[kind] === o.value ? 'active' : ''}" data-action="style" data-kind="${kind}" data-value="${o.value}">${o.icon} ${o.name}</button>`)
        .join('')}</div></div>`;
    };
    const myTitles = (gs.vipTitles || []).map((id) => getVipTitleById(id)).filter(Boolean);
    const titleBox = `<div class="settings-box"><div class="shop-item-title">🏷️ Titolo sotto il nome</div><div class="stake-row">
      <button type="button" class="stake-btn ${!gs.activeVipTitle ? 'active' : ''}" data-action="title" data-id="">Nessuno</button>
      ${myTitles.map((t) => `<button type="button" class="stake-btn ${gs.activeVipTitle === t.id ? 'active' : ''}" data-action="title" data-id="${t.id}">${t.label}</button>`).join('')}
      </div>${myTitles.some((t) => CALENDAR_TITLES.includes(t)) ? '' : '<div class="shop-item-desc">I titoli del Calendario arrivano col 1° e il 14° giorno.</div>'}</div>`;
    const hoverBox = gs.hasHoverboard()
      ? `<div class="settings-box"><div class="shop-item-title">🛹 Hoverboard RGB</div>
          <div class="shop-item-desc" style="margin-bottom:6px">Giri la casa più veloce e gli amici ti vedono volare. Tasto H per salire e scendere.</div>
          <button type="button" class="${gs.daily?.hover ? 'btn-secondary' : 'btn-primary'}" data-action="hover">${gs.daily?.hover ? '⬇️ Scendi dall’Hoverboard' : '🛹 Sali sull’Hoverboard'}</button></div>`
      : '';
    return `${hoverBox}${titleBox}${group('rain', '🌧️ Pioggia delle vincite grosse')}${group('flame', '🔥 Fiammella della serie')}${group('frame', '🖼️ Cornice del Saldo')}
      <div class="shop-item-desc">Occhiali, berretto e Mini Friggitora si mettono dall’👔 Armadio.</div>`;
  }

  render() {
    if (!this.isOpen || !this.root) return;
    const gs = this.gameState;
    const st = gs.getCalendarStatus();
    const body =
      this.tab === 'challenges' ? this._challengesHtml() : this.tab === 'shop' ? this._shopHtml() : this.tab === 'style' ? this._styleHtml() : this._calendarHtml();
    this.root.innerHTML = `
      <div class="modal-sheet daily-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Ogni giorno qualcosa di nuovo · ${st.day}/${CALENDAR_TOTAL}</div>
            <h2 class="modal-title">📅 Oggi al Casinò Berò</h2>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="stake-row daily-tabs">${TABS.map(
          ([id, icon, label]) =>
            `<button type="button" class="stake-btn ${this.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}"><span class="daily-tab-ic">${icon}</span><span class="daily-tab-lbl">${label}${id === 'calendar' && st.canClaim ? ' 🎁' : ''}</span></button>`
        ).join('')}</div>
        <div class="modal-body">${body}</div>
      </div>`;
  }
}

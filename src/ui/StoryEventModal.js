import { formatNum } from '../game/utils/MoneyFormat.js';
import { FRIEND_PERKS, FRIEND_LEVELS } from '../game/FriendsCatalog.js';
import { KITCHEN_FAULT } from '../game/KitchenFaultCatalog.js';

const clock = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min % 60)).padStart(2, '0')}`;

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
    this.isLocked = false;
    this._onForceSleep = null;
    this._queue = [];
    this._current = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root && !this.isLocked) this.close();
      const btn = e.target.closest('[data-ev]');
      if (!btn) return;
      if (btn.dataset.ev === 'close' && !this.isLocked) this.close();
      else if (btn.dataset.ev === 'choice') this._choose(btn.dataset.id);
      else if (btn.dataset.ev === 'valerio-sleep') this._confirmValerioSleep();
      else if (btn.dataset.ev === 'marika-kiss') {
        const r = this.gameState.receiveMarikaVisit?.();
        if (r?.ok) {
          this._current = { type: 'marikaDone', ...r };
          this.render();
        } else this.close();
      }
      else if (btn.dataset.ev === 'sandro-pay') {
        const r = this.gameState.paySandroRepair?.();
        if (r?.ok) {
          this._current = { type: 'sandroDone', line: r.message, price: r.price };
          this.render();
        } else {
          if (r?.message) this.gameState.notify(`🔧 Sandro: ${r.message}`, 'error');
          this.close();
        }
      }
      else if (btn.dataset.ev === 'tommaso-kick' || btn.dataset.ev === 'tommaso-chill') {
        const mode = btn.dataset.ev === 'tommaso-kick' ? 'kick' : 'chill';
        const r = this.gameState.interactTommasoSofa?.(mode);
        if (!r?.ok && r?.message) this.gameState.notify(r.message, 'info');
        this.close();
      }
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

  /** Abuso di divano (v5.79.0): Tommaso accampato sul divano in Cucina per 2 giorni. */
  openTommasoSofa() {
    const status = this.gameState.getTommasoSofaStatus?.();
    if (!status?.active) {
      this.gameState.notify('🛋️ Il divano è libero!', 'info');
      return;
    }
    this._current = { type: 'tommasoSofa', status };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.callbacks.onOpen?.();
    this.render();
  }

  /** v5.85.0: il Sandro è in Cucina e aspetta di essere pagato per riparare la cucina. */
  openSandroRepair() {
    if (!this.gameState.isSandroRepairHere?.()) {
      this.gameState.notify('🔧 Il Sandro non è qui.', 'info');
      return;
    }
    this._current = { type: 'sandroRepair' };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.callbacks.onOpen?.();
    this.render();
  }

  /** v5.103.0: Marika sulla porta della Camera col Berò infortunato. */
  openMarikaVisit() {
    if (!this.gameState.isMarikaVisitHere?.()) return;
    this._current = { type: 'marikaVisit' };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.callbacks.onOpen?.();
    this.render();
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

  /** Visita obbligata di Valerio: chiude tutto e obbliga il Berò ad andare subito a letto. */
  openValerioSleep(payload, onForceSleep) {
    if (!payload?.friend) return;
    this._onForceSleep = onForceSleep || null;
    this.isLocked = true;
    this._current = { type: 'valerioSleep', payload };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.callbacks.onOpen?.();
    this.render();
  }

  _confirmValerioSleep() {
    const fn = this._onForceSleep;
    this._onForceSleep = null;
    this.isLocked = false;
    this.isOpen = false;
    this._current = null;
    this.root.classList.add('hidden');
    fn?.();
  }

  close() {
    if (!this.isOpen || this.isLocked) return;
    this.isOpen = false;
    this._current = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _choose(id) {
    const fid = this.gameState.getFriendVisit?.()?.friend?.id;
    const before = fid ? this.gameState.getFriendProgress(fid) : null;
    const res = this.gameState.resolveFriendChoice(id);
    if (!res.ok) {
      if (res.message) this.gameState.notify(res.message, 'error');
      if (!this.gameState.getFriendVisit()) this.close();
      return;
    }
    this._current = {
      type: 'friendResult',
      res,
      before,
      after: this.gameState.getFriendProgress(res.friend.id),
      xp: res.xpGain ?? (id === 'no' ? FRIEND_LEVELS.declineXp : FRIEND_LEVELS.visitXp),
    };
    this.render();
  }

  _sheet(kind, kicker, title, body, { hideClose = false } = {}) {
    this.root.innerHTML = `
      <div class="modal-sheet friend-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${kicker}</div>
            <h2 class="modal-title">${title}</h2>
          </div>
          ${hideClose ? '' : '<button type="button" class="modal-close" data-ev="close">✕</button>'}
        </div>
        <div class="modal-body">${body}</div>
      </div>`;
  }

  /** Riquadro con avatar, mestiere e livello dell'amicizia (o "Nuova conoscenza"). */
  _friendHero(friend, p, before = null, xpGain = 0) {
    const isNew = !p || p.level === 0;
    const max = p && p.level >= FRIEND_LEVELS.max;
    const next = p ? FRIEND_PERKS.find((pk) => pk.lv > p.level) : FRIEND_PERKS[0];
    // barra: parte da dove era prima (stesso livello) e si riempie
    const from = before && p && before.level === p.level ? before.pct : 0;
    const bar = isNew
      ? ''
      : `<div class="friend-xp-bar"><div style="width:${before ? from : p.pct}%" data-to="${p.pct}"></div></div>
         <div class="friend-xp-text">${max ? '🌟 Livello massimo' : `${p.intoLevel}/${p.needed} XP`}${xpGain && !max ? ` <strong class="xp">+${xpGain} XP</strong>` : ''}</div>`;
    const lvPips = isNew
      ? ''
      : `<div class="friend-pips">${[1, 2, 3, 4, 5].map((lv) => `<span class="${p.level >= lv ? 'on' : ''}">${lv}</span>`).join('')}</div>`;
    return `
      <div class="friend-hero ${isNew ? 'is-new' : ''}">
        <div class="friend-avatar">${friend.icon || '🤝'}</div>
        <div class="friend-hero-info">
          <div class="friend-role">${esc(friend.role || '')}</div>
          ${
            isNew
              ? `<div class="friend-new-badge">✨ NUOVA CONOSCENZA</div>
                 <div class="friend-xp-text">Fate qualcosa insieme per diventare amici: al Lv.3 arriva la sua carta Rara, al Lv.5 la Leggendaria.</div>`
              : `<div class="friend-lv"><span class="friend-lv-badge">Lv.${p.level}</span>${esc(p.title)}</div>${lvPips}${bar}`
          }
          ${!max && next ? `<div class="friend-next">🎁 Lv.${next.lv}: ${esc(next.text(friend))}</div>` : ''}
        </div>
      </div>`;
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
      // v5.75.0: scheda della visita in stile gioco: chi è, a che livello siete, cosa ti propone.
      const { friend, scene, leavesAt } = ev.visit;
      const gs = this.gameState;
      const p = gs.getFriendProgress?.(friend.id);
      const xpFor = (c) => {
        if (p && p.level >= FRIEND_LEVELS.max) return '';
        const gain = c.id === 'no' ? FRIEND_LEVELS.declineXp : friend.id === 'gabnat' ? Math.round(FRIEND_LEVELS.visitXp * 1.5) : FRIEND_LEVELS.visitXp;
        return `+${gain} XP`;
      };
      this._sheet(
        'friend',
        `🚪 In visita · se ne va alle ${clock(leavesAt)}`,
        `${friend.icon || '🤝'} ${esc(friend.name)}`,
        `${this._friendHero(friend, p)}
        <div class="friend-bubble"><span class="friend-bubble-who">${esc(friend.name)}</span>${esc(scene.text)}</div>
        <div class="friend-choices">
          ${scene.choices
            .map((c) => {
              const tags = [];
              if (c.cost) tags.push(`−${formatNum(gs.getScaledPrice(c.cost))} €`);
              if (c.money) tags.push(`+${formatNum(gs.getScaledPrice(c.money))} €`);
              if (c.minutes) tags.push(`⏱️ ${c.minutes >= 60 ? `${Math.round((c.minutes / 60) * 10) / 10}h` : `${c.minutes}m`}`);
              if (c.morale > 0) tags.push(`+${c.morale}% oggi`);
              if (c.chance != null) tags.push('🎲 si vedrà');
              const xp = xpFor(c);
              return `<button type="button" class="friend-choice ${c.id === 'no' ? 'no' : ''}" data-ev="choice" data-id="${c.id}">
                <span class="friend-choice-label">${esc(c.label)}</span>
                <span class="friend-choice-tags">${tags.map((t) => `<span>${t}</span>`).join('')}${xp ? `<span class="xp">${xp}</span>` : ''}</span>
              </button>`;
            })
            .join('')}
        </div>
        <div class="friend-foot">Puoi anche chiudere: resta in casa fino alle ${clock(leavesAt)}.</div>`
      );
      return;
    } else if (ev.type === 'marikaVisit' || ev.type === 'marikaDone') {
      const done = ev.type === 'marikaDone';
      const lv = this.gameState.getNpcLevel?.('marika') || 1;
      const hero = `
        <div class="friend-hero marika-hero">
          <div class="friend-avatar">👱‍♀️</div>
          <div class="friend-hero-info">
            <div class="friend-role">La ragazza dell’IP · l’amore del Berò</div>
            <div class="friend-lv"><span class="friend-lv-badge">Lv.${lv}</span>💖 Marika</div>
          </div>
        </div>`;
      this._sheet(
        'friend',
        done ? '💋 Un bacino e via' : '🚑 Sei a casa infortunato',
        done ? '💖 Marika è passata da te' : '💖 Marika è alla porta',
        done
          ? `${hero}
            <div class="friend-bubble"><span class="friend-bubble-who">Marika</span>${esc(ev.line)}</div>
            <div class="result-banner win"><div class="result-title">☕ Colazione dell’IP a domicilio</div><div class="result-quote">Ti lascia cappuccino e cornetto, ti dà un bacino sulla guancia e torna al lavoro. +${ev.bonus}% morale oggi, conta come un passaggio all’IP.</div></div>
            <button type="button" class="btn-primary" data-ev="close">💖 Ciao Marika!</button>`
          : `${hero}
            <div class="friend-bubble"><span class="friend-bubble-who">Marika</span>«Toc toc! Ho saputo del motorino… Visto che non puoi venire tu all’IP, sono venuta io.»</div>
            <button type="button" class="btn-primary" data-ev="marika-kiss">☕ Prendi la colazione</button>
            <div class="friend-foot">Finché è sulla porta non si esce dalla Camera.</div>`,
        { hideClose: !done }
      );
      return;
    } else if (ev.type === 'sandroRepair' || ev.type === 'sandroDone') {
      const friend = { id: 'sandro', name: 'Sandro', icon: '🔧', role: 'Riparatore di Elettrodomestici' };
      const p = this.gameState.getFriendProgress?.('sandro');
      const st = this.gameState.getKitchenFaultStatus?.();
      const done = ev.type === 'sandroDone';
      const price = done ? ev.price : st?.price || 0;
      const canPay = this.gameState.money >= price;
      this._sheet(
        'friend',
        done ? '🔧 Cucina riparata' : '🔧 Riparazione della cucina',
        done ? '✅ La cucina è come nuova!' : '🔧 Il Sandro è in Cucina',
        `${this._friendHero(friend, p)}
        <div class="friend-bubble"><span class="friend-bubble-who">Sandro</span>${esc(done ? ev.line : KITCHEN_FAULT.payLine)}</div>
        ${
          done
            ? `<div class="result-banner win"><div class="result-title">🍳 La Friggitora torna ai fornelli</div><div class="result-quote">Pagati ${formatNum(price)} €. Da adesso si torna a indovinare cosa si mangia!</div></div>
               <button type="button" class="btn-primary" data-ev="close">👋 Ciao Sandro!</button>`
            : `<div class="friend-choices">
                <button type="button" class="friend-choice" data-ev="sandro-pay" ${canPay ? '' : 'disabled'}>
                  <span class="friend-choice-label">💶 Paga ${formatNum(price)} € in contanti</span>
                  <span class="friend-choice-tags"><span>Ripara la cucina</span><span>${KITCHEN_FAULT.repairMinutes} min</span><span class="xp">+${KITCHEN_FAULT.repairXp} XP</span></span>
                </button>
                <button type="button" class="friend-choice no" data-ev="close">
                  <span class="friend-choice-label">⏳ Non adesso</span>
                  <span class="friend-choice-tags"><span>Resta in Cucina fino a stasera</span></span>
                </button>
              </div>
              ${canPay ? '' : `<div class="friend-foot">${esc(KITCHEN_FAULT.poorLine)}</div>`}`
        }`
      );
      return;
    } else if (ev.type === 'tommasoSofa') {
      const st = this.gameState.getTommasoSofaStatus?.() || ev.status;
      const friend = { id: 'tommaso', name: 'Tommaso', icon: '🛋️', role: 'L’amico che abusa del divano' };
      const p = this.gameState.getFriendProgress?.('tommaso');
      this._sheet(
        'friend',
        `🛋️ Abuso di divano · ${st.daysLeft} ${st.daysLeft === 1 ? 'giorno rimasto' : 'giorni rimasti'}`,
        '🛋️ Tommaso sul tuo divano',
        `${this._friendHero(friend, p)}
        <div class="friend-bubble"><span class="friend-bubble-who">Tommaso</span>«Oh, sto solo riposando un attimo… non ti do fastidio mica, vero? C’è qualcosa in frigo?»</div>
        <div class="friend-choices">
          ${
            !st.chilledToday
              ? `<button type="button" class="friend-choice" data-ev="tommaso-chill">
                  <span class="friend-choice-label">😴 Non fare niente con lui (20m)</span>
                  <span class="friend-choice-tags"><span>+4% oggi</span><span>−8 Sospetto Capo</span><span class="xp">+15 XP</span></span>
                </button>`
              : ''
          }
          <button type="button" class="friend-choice no" data-ev="tommaso-kick">
            <span class="friend-choice-label">🚪 Mandalo via dal divano</span>
            <span class="friend-choice-tags"><span>Libera il divano</span><span class="xp">+10 XP</span></span>
          </button>
        </div>
        <div class="friend-foot">Se non lo mandi via, resta sul divano a non fare niente per altri ${st.daysLeft} ${st.daysLeft === 1 ? 'giorno' : 'giorni'}.</div>`
      );
      return;
    } else if (ev.type === 'valerioSleep') {
      const p = ev.payload;
      const up = p.before && p.after && p.after.level > Math.max(1, p.before.level);
      this._sheet(
        'friend',
        '🚨 EMERGENZA IN CASA · FINE GIORNATA OBBLIGATA',
        `${p.friend.icon || '🥕'} È arrivato ${esc(p.friend.name)}!`,
        `${this._friendHero(p.friend, p.after, p.before, p.xp)}
        ${up ? `<div class="friend-levelup">🎉 Siete saliti al <strong>Lv.${p.after.level}</strong> · ${esc(p.after.title)}!</div>` : ''}
        <div class="friend-bubble"><span class="friend-bubble-who">${esc(p.friend.name)}</span>${esc(p.text)}</div>
        <div class="result-banner loss">
          <div class="result-title">🛏️ Il Berò molla tutto e scappa subito a letto!</div>
          <div class="result-quote">Qualsiasi cosa stessi facendo o volessi fare oggi finisce qui: pur di non sentire Valerio, ti infili sotto le coperte fino a domani.</div>
        </div>
        ${p.gift ? `<div class="life-ev-gift">🎁 <strong>${esc(p.gift.title)}!</strong> ${esc(p.gift.text)}${p.gift.cash ? ` <strong>+${formatNum(p.gift.cash)} €</strong>` : ''}</div>` : ''}
        <button type="button" class="btn-primary" data-ev="valerio-sleep">🛏️ Vai subito a letto (finisci la giornata)</button>`,
        { hideClose: true }
      );
      requestAnimationFrame(() => {
        const bar = this.root.querySelector('.friend-xp-bar > div');
        if (bar && bar.dataset.to) bar.style.width = `${bar.dataset.to}%`;
      });
      return;
    } else if (ev.type === 'friendResult') {
      const r = ev.res;
      const parts = [];
      if (r.delta) parts.push(`${r.delta > 0 ? '+' : '−'}${formatNum(Math.abs(r.delta))} €`);
      if (r.morale) parts.push(`${r.morale > 0 ? '+' : ''}${r.morale}% morale oggi`);
      if (r.minutes) parts.push(`⏱️ ${r.minutes} minuti`);
      const up = ev.before && ev.after && ev.after.level > Math.max(1, ev.before.level);
      this._sheet(
        'friend',
        r.met ? '✨ Nuova conoscenza' : '🍻 Com’è andata',
        `${r.friend.icon || '🤝'} ${esc(r.friend.name)}`,
        `${this._friendHero(r.friend, ev.after, ev.before, ev.xp)}
        ${up ? `<div class="friend-levelup">🎉 Siete saliti al <strong>Lv.${ev.after.level}</strong> · ${esc(ev.after.title)}!</div>` : ''}
        <div class="friend-bubble result">${esc(r.text)}</div>
        ${parts.length ? `<div class="friend-delta">${parts.map((t) => `<span>${t}</span>`).join('')}</div>` : ''}
        ${r.gift ? `<div class="life-ev-gift">🎁 <strong>${esc(r.gift.title)}!</strong> ${esc(r.gift.text)}${r.gift.cash ? ` <strong>+${formatNum(r.gift.cash)} €</strong>` : ''}${r.gift.morale ? ` · +${r.gift.morale}% oggi` : ''}</div>` : ''}
        <button type="button" class="btn-primary" data-ev="close">👋 Ciao ${esc(r.friend.name)}!</button>`
      );
      requestAnimationFrame(() => {
        const bar = this.root.querySelector('.friend-xp-bar > div');
        if (bar && bar.dataset.to) bar.style.width = `${bar.dataset.to}%`;
      });
      return;
    }
    this.root.innerHTML = `<div class="modal-sheet life-ev-sheet">${body}</div>`;
  }
}

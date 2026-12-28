import { EXCUSE_CARDS, EXCUSE_TYPES, EXCUSE_FAMILIES, EXCUSE_MAX_LEVEL, excuseValue } from '../game/CapoCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === IL MAZZO DELLE SCUSE (v5.47.0, Capo della Serra) ===
// Il Consiglio della Domenica: 3 domande, una mano da 6 carte, 1 o 2 carte per domanda.
// Tipo giusto = forza piena, tipo sbagliato = metà, 2 carte della stessa famiglia = combo.
// Non si punta niente: è progressione (Sospetto e Medaglie), non azzardo.

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => String(v).replace('.', ',');

export class ScuseModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'council';
    this.selected = [];
    this.lastAnswer = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      this._onAction(btn.dataset.action, btn.dataset);
    });
  }

  open(view = 'council') {
    this.view = view;
    this.selected = [];
    this.lastAnswer = null;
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
    if (action === 'deck') {
      this.view = 'deck';
      return this.render();
    }
    if (action === 'council') {
      this.view = 'council';
      return this.render();
    }
    if (action === 'serra') {
      this.close();
      this.callbacks.onOpenSerra?.();
      return;
    }
    if (action === 'pick') {
      const id = data.id;
      if (this.selected.includes(id)) this.selected = this.selected.filter((x) => x !== id);
      else if (this.selected.length < 2) this.selected.push(id);
      else this.selected = [this.selected[1], id];
      return this.render();
    }
    if (action === 'answer' || action === 'silent') {
      const r = gs.answerCapoCouncil(action === 'silent' ? [] : this.selected);
      if (!r.ok) {
        if (r.message) gs.notify(r.message, 'error');
        return;
      }
      this.lastAnswer = r;
      this.selected = [];
      return this.render();
    }
    if (action === 'upgrade') {
      const r = gs.upgradeCapoExcuse(data.id);
      if (!r.ok && r.message) gs.notify(r.message, 'error');
      return this.render();
    }
    if (action === 'buy') {
      const r = gs.buyCapoExcuse();
      if (!r.ok && r.message) gs.notify(r.message, 'error');
      return this.render();
    }
  }

  _cardHtml(card, { selectable = false, selected = false, used = false, extra = '' } = {}) {
    const t = EXCUSE_TYPES[card.type];
    const f = EXCUSE_FAMILIES[card.family];
    const stars = '★'.repeat(card.level) + '☆'.repeat(Math.max(0, EXCUSE_MAX_LEVEL - card.level));
    const tag = selectable && !used ? 'button' : 'div';
    return `<${tag} ${tag === 'button' ? 'type="button"' : ''} class="excuse-card type-${card.type} ${selected ? 'selected' : ''} ${used ? 'used' : ''}" ${selectable && !used ? `data-action="pick" data-id="${card.id}"` : ''}>
        <div class="excuse-top"><span>${t.icon} ${t.name}</span><span title="${esc(f.name)}">${f.icon}</span></div>
        <div class="excuse-name">${esc(card.name)}</div>
        <div class="excuse-bottom"><span class="excuse-power">💪 ${num(card.powerNow)}</span><span class="excuse-stars">${stars}</span></div>
        ${extra}
      </${tag}>`;
  }

  render() {
    if (this.view === 'deck') return this._renderDeck();
    return this._renderCouncil();
  }

  _sheet(kicker, title, body) {
    this.root.innerHTML = `
      <div class="modal-sheet scuse-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${kicker}</div>
            <h2 class="modal-title">${title}</h2>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">${body}</div>
      </div>`;
  }

  _renderCouncil() {
    const gs = this.gameState;
    const k = gs.getCapoCouncil();
    if (!k) {
      this._sheet(
        '🃏 Consiglio della settimana',
        'Il Consiglio non è riunito',
        `<div class="morning-subcard">Il Consiglio si riunisce la Domenica sera, dopo il bilancio della settimana. Intanto prepara il tuo Mazzo delle Scuse.</div>
         <button type="button" class="btn-primary big-tap-btn" data-action="deck">🃏 Il mio Mazzo delle Scuse</button>
         <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`
      );
      return;
    }
    const members = k.members;
    const qHtml = k.questions
      .map((q, i) => {
        const m = members.find((x) => x.id === q.member) || members[i];
        const log = k.log.find((l) => l.idx === i);
        const state = log ? (log.win ? 'win' : 'loss') : i === k.idx && !k.done ? 'current' : '';
        const t = EXCUSE_TYPES[q.type];
        return `<div class="council-q ${state}">
          <div class="council-who">${m.icon} <strong>${esc(m.name)}</strong></div>
          <div class="council-text">“${esc(q.text)}”</div>
          <div class="council-meta"><span>${t.icon} ${t.name}</span><span>Forza ${num(q.power)}</span></div>
          ${log ? `<div class="council-res">${log.win ? '✅ Convinto' : '❌ Non ci crede'} · la tua risposta: ${num(log.value)}${log.combo ? ' · combo!' : ''}</div>` : ''}
        </div>`;
      })
      .join('');
    const hand = k.hand;
    const selCards = this.selected.map((id) => hand.find((c) => c.id === id)).filter(Boolean);
    const q = k.question;
    const preview = q && selCards.length ? excuseValue(selCards.map((c) => ({ id: c.id, level: c.level })), q.type) : null;
    const handHtml = hand.length
      ? hand.map((c) => this._cardHtml(c, { selectable: !k.done, selected: this.selected.includes(c.id), used: c.used })).join('')
      : '<div class="morning-subcard">Nessuna carta in mano: tutte le Scuse sono bruciate!</div>';
    const last = this.lastAnswer;
    const lastLine = last
      ? `<div class="result-banner ${last.win ? 'win' : 'loss'}"><div class="result-title">${last.win ? '✅ Il consigliere annuisce.' : '❌ Il consigliere alza un sopracciglio.'}</div>
          <div class="result-quote">${last.cards.length ? `La tua scusa vale ${num(last.value)} contro ${num(last.power)}${last.combo ? ' (combo della stessa famiglia!)' : ''}.` : 'Hai taciuto.'} ${last.win ? 'Il Sospetto scende, +1 🎖️.' : 'Il Sospetto sale e le carte usate saltano il prossimo Consiglio.'}</div></div>`
      : '';
    const body = k.done
      ? `${qHtml ? `<div class="council-row">${qHtml}</div>` : ''}
         ${lastLine}
         <div class="morning-subcard">${k.wins === k.questions.length ? '🏆 Tre risposte su tre: il Consiglio se ne va convinto. Medaglie extra e una carta nuova!' : `Il Consiglio è finito: ${k.wins} ${k.wins === 1 ? 'risposta buona' : 'risposte buone'} su ${k.questions.length}.`}</div>
         <button type="button" class="btn-primary big-tap-btn" data-action="deck">🃏 Il mio Mazzo delle Scuse</button>
         <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`
      : `<div class="council-row">${qHtml}</div>
         ${lastLine}
         <div class="council-hand-head"><strong>🃏 La tua mano</strong><span>Scegli 1 o 2 carte per la domanda di turno</span></div>
         <div class="excuse-hand">${handHtml}</div>
         <div class="morning-subcard council-preview">${
           preview ? `La tua risposta vale <strong>${num(preview.value)}</strong> contro una domanda di forza <strong>${num(q.power)}</strong>${preview.combo ? ' · 🔗 combo!' : ''}` : 'Tipo giusto = forza piena · tipo sbagliato = metà · 2 carte della stessa famiglia = combo'
         }</div>
         <div class="sort-row" style="grid-template-columns:2fr 1fr">
           <button type="button" class="btn-primary big-tap-btn" data-action="answer" ${this.selected.length ? '' : 'disabled'}>🗣️ Rispondi</button>
           <button type="button" class="btn-secondary" data-action="silent">🤐 Taci</button>
         </div>`;
    this._sheet(`🃏 Consiglio della settimana · Settimana ${Math.max(1, k.week)}`, k.done ? 'Il Consiglio si è sciolto' : `Domanda ${k.idx + 1} di ${k.questions.length}`, body);
  }

  _renderDeck() {
    const gs = this.gameState;
    const d = gs.getCapoExcuses();
    if (!d) return this.close();
    const council = gs.getCapoCouncil();
    const cards = d.cards
      .sort((a, b) => a.type.localeCompare(b.type) || b.powerNow - a.powerNow)
      .map((c) =>
        this._cardHtml(c, {
          extra: `${c.burned ? '<div class="excuse-burn">🔥 Salta il prossimo Consiglio</div>' : ''}${
            c.upgradeCost ? `<button type="button" class="stake-btn excuse-up" data-action="upgrade" data-id="${c.id}" ${d.medals >= c.upgradeCost ? '' : 'disabled'}>⬆️ Lv.${c.level + 1} · ${c.upgradeCost} 🎖️</button>` : '<div class="excuse-max">Livello massimo</div>'
          }`,
        })
      )
      .join('');
    this._sheet(
      '🃏 Mazzo delle Scuse',
      `Le tue Scuse (${d.cards.length}/${d.cards.length + d.missing})`,
      `<div class="capo-dudus-head"><strong>🎖️ ${formatNum(d.medals)} Medaglie del Consiglio</strong><span>${d.missing ? `Ti mancano ${d.missing} Scuse` : 'Le hai tutte!'}</span></div>
       <div class="excuse-hand deck">${cards}</div>
       <button type="button" class="btn-primary big-tap-btn" data-action="buy" ${d.missing && d.medals >= d.newCardCost ? '' : 'disabled'}>🆕 Compra una Scusa nuova · ${d.newCardCost} 🎖️</button>
       <div class="sort-row" style="grid-template-columns:1fr 1fr">
         ${council && !council.done ? '<button type="button" class="btn-primary" data-action="council">🏛️ Torna al Consiglio</button>' : '<button type="button" class="btn-secondary" data-action="serra">🌿 App Serra</button>'}
         <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
       </div>
       <small class="capo-legend">Le carte doppie salgono di livello da sole. ${Object.keys(EXCUSE_CARDS).length} Scuse in tutto: arrivano dai capitoli, dai Consigli vinti 3 su 3 e da qui.</small>`
    );
  }
}

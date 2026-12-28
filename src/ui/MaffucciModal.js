import { MAFFUCCI_CALL, MAFFUCCI_COUNCIL_SPEECH, MAFFUCCI_CHAPTERS, MAFFUCCI_TRAVEL_MIN } from '../game/MaffucciCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === MAFFUCCI (v5.35.0, DEV): chiamata, viaggio, dialoghi, lavori, reception e Consiglio ===

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class MaffucciModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onTravel: (vehicle: string) => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = null;
    this._timer = null;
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

  /** view: { type: 'call' | 'travel' | 'talk' | 'task' | 'reception' | 'council' | 'chapter' | 'info', ... } */
  open(view) {
    this.view = { step: 0, ...view };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
    if (this.view.type === 'task') this._runTask();
  }

  close() {
    if (!this.isOpen) return;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    const v = this.view;
    this.isOpen = false;
    this.root.classList.add('hidden');
    if (v?.type === 'call') this.gameState.markMaffucciCallSeen();
    this.callbacks.onClose?.();
  }

  _sheet(kicker, title, body) {
    this.root.innerHTML = `
      <div class="modal-sheet maffucci-sheet">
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

  /** Simulazione della cucina del Prestigio (v5.44.0): solo grafica, non tocca i progressi. */
  _kitchenSimHtml() {
    const gs = this.gameState;
    const cur = Number.isFinite(gs.devKitchenPrestige) ? gs.devKitchenPrestige : 'real';
    const btn = (lv, label) =>
      `<button type="button" class="stake-btn ${cur === lv ? 'active' : ''}" data-action="dev-kitchen" data-level="${lv}">${label}</button>`;
    return `<div class="morning-subcard"><strong>🏠 Simula la cucina del Prestigio</strong><br><small>Cambia solo la grafica della cucina. "Vera" torna a quella del tuo Prestigio.</small></div>
      <div class="sort-row" style="grid-template-columns:repeat(4,1fr)">
        ${btn('real', '🔄 Vera')}${[0, 1, 2, 3, 4, 5].map((lv) => btn(lv, `⭐ P${lv}`)).join('')}
      </div>`;
  }

  _chapterBox() {
    const st = this.gameState.getMaffucciStatus();
    if (!st) return '';
    if (st.done) return `<div class="maffucci-chapter done">👔 Sei il <strong>Capo della Serra</strong>!</div>`;
    const ch = st.data;
    return `
      <div class="maffucci-chapter">
        <div class="maffucci-ch-title">🌱 Maffucci · Cap.${ch.num}/${st.total} · ${ch.icon} ${esc(ch.name)}</div>
        ${st.reqs.map((r) => `<div class="maffucci-req ${r.done ? 'done' : ''}">${r.done ? '✅' : '⬜'} ${esc(r.label)} <span>(${r.progress})</span></div>`).join('')}
      </div>`;
  }

  render() {
    if (!this.isOpen) return;
    const gs = this.gameState;
    const v = this.view;
    if (v.type === 'call') {
      const lines = MAFFUCCI_CALL.text;
      const shown = lines.slice(0, v.step + 1);
      const last = v.step >= lines.length - 1;
      this._sheet(
        '📞 Chiamata in arrivo · Il Capo della Serra',
        '📞 Il Capo della Serra',
        `${shown.map((l) => `<div class="maffucci-line">“${esc(l)}”</div>`).join('')}
         ${last ? `<div class="morning-subcard">🌱 <strong>Nuovo: il Maffucci.</strong> Vai in <strong>Garage</strong> e prendi il Liberty o la Jeep per andare alla serra.</div>` : ''}
         <button type="button" class="btn-primary big-tap-btn" data-action="${last ? 'close' : 'next'}">${last ? '👍 Arrivo, Capo!' : '…'}</button>`
      );
      return;
    }
    if (v.type === 'dev') {
      const st = gs.getMaffucciStatus();
      this._sheet(
        '🧪 Contenuti in sviluppo · solo dev',
        '🧪 Pannello Dev',
        `<div class="morning-subcard">Qui provi quello che non è ancora uscito. I tuoi progressi veri (Prestigio, Ascensione, soldi) non cambiano.</div>
         ${this._chapterBox()}
         <button type="button" class="btn-primary big-tap-btn" data-action="dev-sim">📞 Simula l’Ascensione V (chiamata del Capo della Serra)</button>
         ${st ? '<button type="button" class="btn-primary" data-action="dev-travel">🌱 Vai al Maffucci adesso</button>' : ''}
         ${st && !st.done ? '<button type="button" class="btn-secondary" data-action="dev-skip">⏭️ Completa il capitolo in corso</button>' : ''}
         ${st ? '<button type="button" class="btn-secondary" data-action="dev-reset">♻️ Ricomincia l’arco del Maffucci</button>' : ''}
         ${this._kitchenSimHtml()}
         <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`
      );
      return;
    }
    if (v.type === 'travel') {
      const chk = gs.canTravelToMaffucci();
      const vehicles = gs.getMaffucciVehicles();
      const names = { scooter: '🛵 Liberty 150S', jeep: '🚙 Jeep Avenger' };
      this._sheet(
        '🌱 Il Maffucci · Serre & Uffici',
        '🌱 Vai al Maffucci',
        `${this._chapterBox()}
         <div class="morning-subcard">Il viaggio dura circa <strong>${MAFFUCCI_TRAVEL_MIN} minuti</strong> (andata). Si torna dal parcheggio della serra.</div>
         ${chk.ok ? vehicles.map((id) => `<button type="button" class="btn-primary big-tap-btn" data-action="go" data-vehicle="${id}">${names[id]} · Parti</button>`).join('') : `<div class="result-banner loss"><div class="result-title">${esc(chk.message)}</div></div>`}
         <button type="button" class="btn-secondary" data-action="close">Non ora</button>`
      );
      return;
    }
    if (v.type === 'talk') {
      const r = v.result;
      this._sheet(
        `🗣️ ${esc(r.person.role)}`,
        `🗣️ ${esc(r.person.name)}`,
        `<div class="maffucci-line">“${esc(r.line)}”</div>
         ${r.newInfo ? `<div class="result-banner win"><div class="result-title">🗂️ Hai scoperto qualcosa sul Consiglio!</div></div>` : ''}
         ${this._chapterBox()}
         <button type="button" class="btn-primary big-tap-btn" data-action="close">Ci vediamo!</button>`
      );
      return;
    }
    if (v.type === 'task') {
      const t = gs.getMaffucciTaskState(v.id);
      const pct = Math.round((v.progress || 0) * 100);
      this._sheet(
        '🌱 Lavoro in serra',
        `${t.icon} ${esc(t.name)}`,
        v.result
          ? `${v.result.ok ? `<div class="result-banner win"><div class="result-title">✅ Fatto! +${formatNum(v.result.pay)} €</div></div>` : `<div class="result-banner loss"><div class="result-title">${esc(v.result.message)}</div></div>`}
             ${this._chapterBox()}
             <button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>`
          : `<div class="morning-subcard">${esc(t.verb)}…</div>
             <div class="maffucci-bar"><div style="width:${pct}%"></div></div>`
      );
      return;
    }
    if (v.type === 'reception') {
      this._sheet(
        '🏢 Uffici del Maffucci',
        '🛎️ Reception',
        `<div class="maffucci-line">${esc(v.result.message)}</div>
         ${this._chapterBox()}
         <button type="button" class="btn-primary big-tap-btn" data-action="close">${v.result.ok ? 'Grazie!' : 'Va bene…'}</button>`
      );
      return;
    }
    if (v.type === 'council') {
      const lines = MAFFUCCI_COUNCIL_SPEECH;
      const shown = lines.slice(0, v.step + 1);
      const last = v.step >= lines.length - 1;
      this._sheet(
        '👔 Sala del Consiglio · 20 posti',
        '👔 Il Capo del Maffucci',
        `${shown.map((l) => `<div class="maffucci-line">“${esc(l)}”</div>`).join('')}
         <button type="button" class="btn-primary big-tap-btn" data-action="${last ? 'accept' : 'next'}">${last ? '🤝 Accetto: sono il Capo della Serra!' : '…'}</button>`
      );
      return;
    }
    if (v.type === 'chapter') {
      const ch = MAFFUCCI_CHAPTERS.find((c) => c.num === v.num);
      const next = MAFFUCCI_CHAPTERS.find((c) => c.num === v.num + 1);
      this._sheet(
        `🌱 Maffucci · Capitolo ${v.num} completato`,
        `${ch.icon} ${esc(ch.name)}`,
        `<div class="result-banner win"><div class="result-title">+${formatNum(v.reward)} €</div></div>
         ${
           v.isCapo
             ? `<div class="maffucci-line">👔 Da oggi sei il <strong>Capo della Serra</strong> del Maffucci. Il tuo nuovo lavoro comincia domani mattina.</div>
                <div class="morning-subcard">🚧 Il gioco da Capo della Serra è in arrivo (contenuto dev).</div>`
             : next
               ? `<div class="maffucci-line">Prossimo: <strong>${next.icon} ${esc(next.name)}</strong> — ${esc(next.story)}</div>`
               : ''
         }
         <button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>`
      );
    }
  }

  _runTask() {
    const t = this.gameState.getMaffucciTaskState(this.view.id);
    if (!t || t.doneToday) {
      this.view.result = { ok: false, message: t ? `${t.icon} L’hai già fatto oggi: torna domani.` : 'Niente da fare.' };
      this.render();
      return;
    }
    const start = performance.now();
    const ms = t.secs * 1000;
    this._timer = setInterval(() => {
      if (!this.isOpen) return;
      this.view.progress = Math.min(1, (performance.now() - start) / ms);
      const bar = this.root.querySelector('.maffucci-bar > div');
      if (bar) bar.style.width = `${Math.round(this.view.progress * 100)}%`;
      if (this.view.progress >= 1) {
        clearInterval(this._timer);
        this._timer = null;
        this.view.result = this.gameState.doMaffucciTask(this.view.id);
        this.render();
      }
    }, 50);
  }

  _onAction(action, data) {
    if (action === 'close') {
      this.close();
      return;
    }
    if (action === 'next') {
      this.view.step += 1;
      this.render();
      return;
    }
    if (action === 'go') {
      const vehicle = data.vehicle || 'scooter';
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onTravel?.(vehicle);
      return;
    }
    if (action === 'dev-sim') {
      this.gameState.devSimulateMaffucci();
      this.open({ type: 'call' });
      return;
    }
    if (action === 'dev-travel') {
      this.open({ type: 'travel' });
      return;
    }
    if (action === 'dev-skip') {
      this.gameState.devSkipMaffucciChapter();
      this.render();
      return;
    }
    if (action === 'dev-kitchen') {
      const lv = data.level === 'real' ? null : Number(data.level);
      this.gameState.devKitchenPrestige = lv;
      this.callbacks.onKitchenPreview?.();
      this.gameState.notify(lv == null ? '🏠 Cucina vera (del tuo Prestigio).' : `🏠 Simulazione: cucina del Prestigio ${lv}.`, 'info');
      this.close();
      return;
    }
    if (action === 'dev-reset') {
      this.gameState.devResetMaffucci();
      this.gameState.notify('♻️ Arco del Maffucci ricominciato.', 'info');
      this.render();
      return;
    }
    if (action === 'accept') {
      this.gameState.maffucciCouncil();
      // Il popup del capitolo arriva dall'evento maffucciChapter.
      if (this.isOpen) this.close();
    }
  }
}

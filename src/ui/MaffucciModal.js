import { MAFFUCCI_CALL, MAFFUCCI_COUNCIL_SPEECH, MAFFUCCI_CHAPTERS, MAFFUCCI_TRAVEL_MIN } from '../game/MaffucciCatalog.js';
import { capoRecallText } from './CapoText.js';
import { empireViewHtml } from './EmpireView.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { rebellionBoxHtml, picketViewHtml } from './RebellionView.js';
import { spaViewHtml } from './SpaView.js';
import { lunarViewHtml } from './LunarView.js';
import { dreamViewHtml, lucidDoneHtml } from './DreamView.js';
import { CAPO_TASKS, CAPO_NEXT_SEASON_TEXT, CAPO_SEASONS, EXCUSE_CARDS, duduName, getCapoSeason, DUDU_LEVELS, duduLevelCost, capoRankFor } from '../game/CapoCatalog.js';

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
    if (this.view.type === 'moon') this.gameState.enterMoonApp?.(); // 🌕 conta «guarda la classifica» (v6.4.0)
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
    // Popup aperto dall'app Serra: si torna lì.
    if (v?.back) {
      this.open({ type: v.back });
      return;
    }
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
    if (st.done) return `<div class="maffucci-chapter done">👔 Sei <strong>${esc(this.gameState.getCapoTitle())}</strong> al Maffucci!</div>`;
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
    if (v.type === 'empire') {
      // 🏛️ App Impero (v5.118.0)
      const cur = gs.getEmpireCurrentAcquisition?.();
      this._sheet('🏛️ Impero del Maffucci', cur ? `${cur.icon} ${esc(cur.name)}` : '🏛️ Impero del Maffucci', empireViewHtml(gs));
      return;
    }
    if (v.type === 'call') {
      const lines = MAFFUCCI_CALL.text;
      const shown = lines.slice(0, v.step + 1);
      const last = v.step >= lines.length - 1;
      this._sheet(
        '📞 Chiamata in arrivo · Maffucci',
        `📞 ${esc(MAFFUCCI_CALL.from)}`,
        `${shown.map((l) => `<div class="maffucci-line">“${esc(l)}”</div>`).join('')}
         ${last && gs.dejaLine?.('maffucciCall') ? `<div class="morning-subcard">💭 ${esc(gs.dejaLine('maffucciCall'))}</div>` : ''}
         ${last ? `<div class="morning-subcard">🌱 <strong>Nuovo: il Maffucci.</strong> Vai in <strong>Garage</strong> e prendi il Liberty o la Jeep per andare alla serra.</div>` : ''}
         <button type="button" class="btn-primary big-tap-btn" data-action="${last ? 'close' : 'next'}">${last ? '👍 Arrivo subito (più o meno)!' : '…'}</button>`
      );
      return;
    }
    if (v.type === 'dream') {
      // 🌅 Il Risveglio (v6.9.0): Sala dei Sogni, riepilogo e conferma
      const step = v.dreamStep || (gs.getLucidStatus?.().open ? 'lucid' : gs.getDreamStatus().count ? 'deja' : 'hall');
      if (v.lucidChoice) {
        this._sheet('💭 Sogni del Berò', '✨ Il Sogno Lucido', lucidDoneHtml(v.lucidChoice));
        return;
      }
      const sub = step === 'hall' ? '🔮 Sala dei Sogni' : step === 'deja' ? '💭 Déjà‑vu' : step === 'lucid' ? '✨ Il Sogno Lucido' : '🌅 Il Risveglio';
      this._sheet('💭 Sogni del Berò', sub, dreamViewHtml(gs, step, v.dreamMuts || []));
      return;
    }
    if (v.type === 'moon') {
      // 🌕 Maffucci Lunare (v6.4.0): classifica dei più ricchi
      this._sheet('🚀 Luna · Maffucci Lunare', '💰 La classifica dei più ricchi del mondo', lunarViewHtml(gs));
      return;
    }
    if (v.type === 'spa') {
      // 📈 Borsa di Maffucci S.p.A. (v5.128.0)
      this._sheet('📈 Borsa · Maffucci S.p.A.', '🔔 Wall Street, New York', spaViewHtml(gs));
      return;
    }
    if (v.type === 'picket') {
      // ✊ Picchetto davanti alla serra (v5.123.0)
      this._sheet('✊ Picchetto dei Dudu', '📣 Davanti alla serra', picketViewHtml(gs));
      return;
    }
    if (v.type === 'serra') {
      this._renderSerra();
      return;
    }
    if (v.type === 'capoHire') {
      const r = v.data;
      this._sheet(
        '🤝 Nuovo Dudu in serra',
        `🎉 Benvenuto ${esc(r.name)}!`,
        `<div class="capo-dudu-hero">${this._duduBadge(r.dudu.n)}<div><strong>${r.trait.icon} ${esc(r.trait.name)}</strong><br><small>${esc(r.trait.desc)}</small></div></div>
         ${r.retired ? `<div class="maffucci-line">👋 ${esc(r.retired.text)}</div>` : ''}
         <div class="morning-subcard">Il sogno del Berò si avvicina: una serra con soli Dudu.</div>
         <button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>`
      );
      return;
    }
    if (v.type === 'capoWeek') {
      const w = v.data;
      this._sheet(
        `🌿 Bilancio della settimana ${w.week}`,
        w.ok ? '🌿 Settimana in quota!' : '🥀 Quota mancata',
        `<div class="result-banner ${w.ok ? 'win' : 'loss'}"><div class="result-title">${formatNum(w.prod)} / ${formatNum(w.quota)} piante</div>
           ${w.ok ? `<div class="result-quote">Utili della Serra +${formatNum(w.profit)} €${w.medals ? ` · +${w.medals} 🎖️ Medaglie del Consiglio` : ''}</div>` : '<div class="result-quote">Il Consiglio non è contento: il Sospetto sale.</div>'}</div>
         ${w.recall ? '<div class="maffucci-line">⚠️ <strong>Richiamo del Consiglio:</strong> ti hanno visto troppo poco. Utili dimezzati e niente Medaglie.</div>' : ''}
         ${w.calm ? '<div class="maffucci-line">😌 Il Consiglio è tranquillo: non ha capito niente. Perfetto.</div>' : ''}
         ${w.council && gs.getCapoCouncil?.() && !gs.getCapoCouncil().done ? '<div class="maffucci-line">🏛️ Il Consiglio ti aspetta per le domande della settimana. Prepara le tue Scuse!</div><button type="button" class="btn-primary big-tap-btn" data-action="open-council">🃏 Vai al Consiglio</button><button type="button" class="btn-secondary" data-action="close">Dopo</button>' : '<button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>'}`
      );
      return;
    }
    if (v.type === 'capoChapter' && v.finale) {
      const rare = gs.getCapoRareDudus?.().slice(-1)[0];
      // v5.101.0: chiudere un Mandato fa salire di un gradino (Capo Operaio → Capo della Serra → Il Maffucci).
      const closed = Math.max(1, v.mandate || 1);
      const was = capoRankFor(closed - 1);
      const now = capoRankFor(closed);
      const promoted = now.rank > was.rank;
      const rankBox = promoted
        ? now.rank >= 3
          ? '<div class="morning-subcard"><strong>👑 Sei IL MAFFUCCI</strong><small>Hai comprato il Maffucci: sopra di te non c’è più nessuno. Il trono della Reggia diventa quello massimo e il titolo compare accanto al tuo nome.</small></div>'
          : `<div class="morning-subcard"><strong>${now.icon} Promosso: ${esc(now.name)}</strong><small>Da ${esc(was.name)} a ${esc(now.name)}. Sopra di te resta solo Il Maffucci: chiudi il prossimo Mandato per prendere il suo posto.</small></div>`
        : '<div class="morning-subcard"><strong>👑 Il Maffucci sei sempre tu</strong><small>Il padrone non si promuove: si allarga. Serre nuove, Dudu nuovi.</small></div>';
      const finaleLine = now.rank >= 3 && promoted
        ? 'Venti Dudu in serra e nessun altro. Il Maffucci è del Berò, e il Berò è sul trono di casa: la serra va avanti da sola.'
        : now.rank >= 3
          ? 'Altre serre, altri Dudu, sempre nessun altro. Il Maffucci cresce da solo e il suo padrone non si alza dall’amaca.'
          : 'Venti Dudu in serra e nessun altro. Il Berò è il nuovo Capo della Serra e la serra va avanti da sola.';
      this._sheet(
        `${now.icon} ${esc(was.name)} · Mandato ${toRoman(closed)} chiuso`,
        '🌿 La Serra dei Dudu',
        `<div class="result-banner win"><div class="result-title">+${formatNum(v.reward)} €${v.medals ? ` · +${v.medals} 🎖️` : ''}</div></div>
         <div class="capo-finale">
           <div class="capo-finale-dudus">${Array.from({ length: 20 }, (_, i) => `<span style="animation-delay:${i * 0.06}s">${i + 1}</span>`).join('')}</div>
           <div class="maffucci-line">${esc(finaleLine)}</div>
           <div class="maffucci-line">Dudu Uno passa a salutare: “Capo, oggi non serve che vieni. Neanche domani. Mai più, se vuoi.”</div>
           ${rankBox}
           <div class="morning-subcard"><strong>🔱 E adesso?</strong><small>Si apre il Mandato ${toRoman((v.mandate || 1) + 1)}: le 5 Stagioni da capo, con richieste e premi più alti e un Dudu raro nuovo (+10% di produzione a tutta la serra). Dudu, Medaglie e Scuse restano.${rare ? ` Hai già il ${esc(rare.icon)} ${esc(rare.name)}.` : ''}</small></div>
         </div>
         <button type="button" class="btn-primary big-tap-btn" data-action="close">${now.rank >= 3 ? 'Viva Il Maffucci!' : 'Avanti, Capo!'}</button>`
      );
      return;
    }
    if (v.type === 'capoChapter') {
      const season = getCapoSeason(v.seasonId, v.mandate || gs.capo?.mandate || 1) || gs.getCapoStatus()?.season;
      const ch = season?.chapters.find((c) => c.num === v.num);
      const nextSeason = v.seasonDone ? getCapoSeason((season?.id || 0) + 1, v.mandate || gs.capo?.mandate || 1) : null;
      const next = season?.chapters.find((c) => c.num === v.num + 1);
      this._sheet(
        `${gs.getCapoRank()?.icon || '👷'} ${esc(gs.getCapoTitle())} · ${season ? `${season.icon} ${esc(season.name)}` : ''} · Cap.${v.num} completato`,
        `${ch?.icon || '👑'} ${esc(ch?.name || '')}`,
        `<div class="result-banner win"><div class="result-title">+${formatNum(v.reward)} €${v.medals ? ` · +${v.medals} 🎖️` : ''}</div></div>
         ${v.card ? `<div class="maffucci-line">🃏 Nuova Scusa nel mazzo: <strong>${esc(EXCUSE_CARDS[v.card]?.name || '')}</strong></div>` : ''}
         ${next ? `<div class="maffucci-line">Prossimo: <strong>${next.icon} ${esc(next.name)}</strong> — ${esc(next.story)}</div>` : nextSeason ? `<div class="maffucci-line">${season?.icon || ''} Hai finito la ${esc(season?.name || '')}! Comincia l’<strong>${nextSeason.icon} ${esc(nextSeason.name)}</strong>.</div><div class="morning-subcard">${esc(nextSeason.intro)}</div>` : `<div class="maffucci-line">${season?.icon || ''} Hai finito la ${esc(season?.name || '')}!</div><div class="morning-subcard">${esc(CAPO_NEXT_SEASON_TEXT)}</div>`}
         <button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>`
      );
      return;
    }
    if (v.type === 'dev') {
      const st = gs.getMaffucciStatus();
      const hasAnyDevSim = Boolean(
        gs.maffucci?.devSim ||
        Number.isFinite(gs.devKitchenPrestige) ||
        gs.getCourtHost?.()?.id === 'dev-re' ||
        ((gs.ascensionLevel || 0) < 5 && (gs.maffucci?.isCapo || gs.capo?.started))
      );
      this._sheet(
        '🧪 Contenuti in sviluppo · solo dev',
        '🧪 Pannello Dev',
        `<div class="morning-subcard">Qui provi quello che non è ancora uscito. I tuoi progressi veri (Prestigio, Ascensione, soldi) non cambiano.</div>
         <button type="button" class="btn-danger strong big-tap-btn" data-action="dev-disable-all" ${hasAnyDevSim ? '' : 'disabled'}>
           🧹 Disattiva tutte le funzioni Dev attive${hasAnyDevSim ? '' : ' (nessuna attiva)'}
         </button>
         <div class="morning-subcard"><strong>🔧 Cucina della Friggitora</strong> (${this.gameState.isKitchenBroken?.() ? 'rotta' : 'funziona'})
           <div class="stake-row" style="margin-top:6px">
             <button type="button" class="stake-btn" data-action="dev-kitchen-break">🔧 Rompi la cucina</button>
             <button type="button" class="stake-btn" data-action="dev-kitchen-fix">✅ Aggiustala</button>
           </div>
         </div>
         <div class="morning-subcard"><strong>🎉 Prova le vincite a livelli</strong> (solo grafica, il saldo non cambia)
           <div class="stake-row" style="margin-top:6px">
             <button type="button" class="stake-btn" data-action="dev-wintier" data-tier="nice">🙂 Bella</button>
             <button type="button" class="stake-btn" data-action="dev-wintier" data-tier="big">💰 Grande</button>
             <button type="button" class="stake-btn" data-action="dev-wintier" data-tier="huge">🤑 Enorme</button>
             <button type="button" class="stake-btn" data-action="dev-wintier" data-tier="legend">👑 Leggendaria</button>
             <button type="button" class="stake-btn" data-action="dev-streak">🔥 Serie +1</button>
           </div>
         </div>
         ${this._chapterBox()}
         <button type="button" class="btn-primary big-tap-btn" data-action="dev-sim">📞 Simula l’Ascensione V (chiamata del Maffucci)</button>
         ${st ? '<button type="button" class="btn-primary" data-action="dev-travel">🌱 Vai al Maffucci adesso</button>' : ''}
         ${st && !st.done ? '<button type="button" class="btn-secondary" data-action="dev-skip">⏭️ Completa il capitolo in corso</button>' : ''}
         ${st ? '<button type="button" class="btn-secondary" data-action="dev-reset">♻️ Ricomincia l’arco del Maffucci</button>' : ''}
         <div class="morning-subcard"><strong>👷 Capo Operaio (Fase 1)</strong><br><small>Prova la Primavera del Capo senza rifare l’arco.</small></div>
         <div class="sort-row" style="grid-template-columns:repeat(2,1fr)">
           <button type="button" class="btn-primary" data-action="dev-capo">👑 Diventa subito Capo</button>
           ${gs.isCapoActive() ? '<button type="button" class="btn-primary" data-action="dev-serra">🌿 Apri l’app Serra</button>' : ''}
           ${gs.isCapoActive() ? '<button type="button" class="btn-secondary" data-action="dev-capo-skip">⏭️ Completa capitolo del Capo</button>' : ''}
           ${gs.isCapoActive() ? '<button type="button" class="btn-secondary" data-action="dev-capo-mandate">🔱 Apri il Mandato dopo</button>' : ''}
           ${gs.isCapoActive() ? '<button type="button" class="btn-secondary" data-action="dev-capo-week">📅 Chiudi la settimana in quota</button>' : ''}
           ${gs.isCapoActive() ? '<button type="button" class="btn-secondary" data-action="dev-capo-medals">🎖️ +5 Medaglie</button>' : ''}
           ${gs.isCapoActive() ? '<button type="button" class="btn-secondary" data-action="dev-capo-reset">♻️ Ricomincia il Capo</button>' : ''}
         </div>
         ${gs.isCapoActive() ? `<div class="sort-row" style="grid-template-columns:repeat(${CAPO_SEASONS.length},1fr)">${CAPO_SEASONS.map((se) => `<button type="button" class="stake-btn ${gs.capo.season === se.id ? 'active' : ''}" data-action="dev-capo-season" data-season="${se.id}">${se.icon} ${esc(se.name)}</button>`).join('')}</div>
         <div class="sort-row" style="grid-template-columns:1fr 1fr"><button type="button" class="btn-secondary" data-action="dev-capo-council">🏛️ Consiglio adesso</button><button type="button" class="btn-secondary" data-action="dev-capo-inspector">🕵️ Manda l’Ispettore</button></div>
         <button type="button" class="btn-secondary" data-action="dev-dudu-strike">✊ Sciopero dei Dudu adesso (dal XVI)</button>` : ''}
         <button type="button" class="btn-secondary" data-action="dev-court-guest">🎩 ${gs.getCourtHost?.() ? 'Ferma la Corte simulata' : 'Simula un Re con la Corte aperta'}</button>
         ${gs.isCapoActive() ? `<div class="sort-row" style="grid-template-columns:repeat(3,1fr)">${[0, 50, 90].map((x) => `<button type="button" class="stake-btn" data-action="dev-capo-susp" data-v="${x}">👁️ Sospetto ${x}</button>`).join('')}</div>` : ''}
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
         <div class="morning-subcard">Il viaggio dura circa <strong>${this.gameState.getMaffucciTravelMin()} minuti</strong> (andata). Si torna dal parcheggio della serra.</div>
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
        '👔 Il Maffucci in persona',
        `${shown.map((l) => `<div class="maffucci-line">“${esc(l)}”</div>`).join('')}
         <button type="button" class="btn-primary big-tap-btn" data-action="${last ? 'accept' : 'next'}">${last ? '🤝 Accetto: sono il Capo Operaio!' : '…'}</button>`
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
             ? `<div class="maffucci-line">👷 Da oggi sei il <strong>Capo Operaio</strong> del Maffucci. Al mattino scegli tra 🏢 ufficio e 📵 “riunione” a casa. Chiudi un Mandato per diventare Capo della Serra, poi Il Maffucci in persona.</div>
                ${gs.dejaLine?.('capo') ? `<div class="maffucci-line">💭 ${esc(gs.dejaLine('capo'))}</div>` : ''}
                <div class="morning-subcard">🧑‍🌾 Dudu Uno è il tuo primo operaio. Apri l’app 🌿 Serra dal telefono per dargli un lavoro, e scopri l’👑 Ala Reale in Cucina (il portone d’oro).</div>`
             : next
               ? `<div class="maffucci-line">Prossimo: <strong>${next.icon} ${esc(next.name)}</strong> — ${esc(next.story)}</div>`
               : ''
         }
         <button type="button" class="btn-primary big-tap-btn" data-action="close">Avanti</button>`
      );
    }
  }

  /** Tondo col numero del Dudu (come la maglia sulla schiena). */
  _duduBadge(n) {
    return `<span class="dudu-badge"><span>${n}</span></span>`;
  }

  /** App 🌿 Serra (v5.46.0): capitolo, settimana, Sospetto, passaggio del Consiglio e Dudu. */
  _renderSerra() {
    const gs = this.gameState;
    const st = gs.getCapoStatus();
    if (!st) {
      this._sheet('🌿 Serra', '🌿 Serra del Maffucci', '<div class="morning-subcard">Diventa Capo Operaio al Maffucci per usare quest’app.</div><button type="button" class="btn-secondary" data-action="close">Chiudi</button>');
      return;
    }
    const pct = Math.min(100, Math.round((st.weekProd / Math.max(1, st.quota)) * 100));
    const t = st.today;
    const todayLine = t.office
      ? '🏢 Oggi sei in ufficio: il Consiglio ti vede.'
      : t.hit
        ? '👀 Oggi il Consiglio ti ha visto in serra. Bravo, giusto il minimo.'
        : t.visited
          ? '🌱 Oggi sei passato in serra, ma il Consiglio non c’era.'
          : '🛋️ Oggi non ti sei ancora fatto vedere.';
    const chapterBox = st.chapter
      ? `<div class="maffucci-chapter">
          <div class="maffucci-ch-title">${st.season.icon} ${esc(st.season.name)} · Cap.${st.chapter.num}/${st.chapters.length} · ${st.chapter.icon} ${esc(st.chapter.name)}</div>
          <div class="capo-story">${esc(st.chapter.story)}</div>
          ${st.reqs.map((r) => `<div class="maffucci-req ${r.done ? 'done' : ''}">${r.done ? '✅' : '⬜'} ${esc(r.label)} <span>(${r.progress})</span>${r.done ? '' : `<small class="capo-hint">👉 ${esc(r.hint)}</small>`}</div>`).join('')}
        </div>`
      : st.mandateDone
        ? `<div class="maffucci-chapter done">${st.rank?.icon || '👑'} Mandato ${toRoman(st.mandate)} chiuso: sei ${esc(st.rank?.name || '')}!<br><small>${esc(CAPO_NEXT_SEASON_TEXT)} La serra intanto va avanti: quota, Consiglio e Dudu continuano.</small></div>`
        : `<div class="maffucci-chapter done">🌷 ${esc(st.season.name)} completata!</div>`;
    const planBox = st.seasonPlan?.length
      ? `<details class="capo-plan"><summary>${st.season.icon} Tutta la Stagione · ${st.seasonPlan.filter((p) => p.state === 'done').length}/${st.seasonPlan.length} capitoli</summary>
          ${st.seasonPlan
            .map(
              (p) => `<div class="capo-plan-row ${p.state}"><span>${p.state === 'done' ? '✅' : p.state === 'now' ? '▶️' : '🔒'} Cap.${p.num} · ${p.icon} ${esc(p.name)}</span><small>+${formatNum(p.reward)} €${p.medals ? ` · +${p.medals} 🎖️` : ''}</small></div>`
            )
            .join('')}
        </details>`
      : '';
    const deck = gs.getCapoExcuses?.();
    const cheapUp = deck?.cards.filter((x) => x.upgradeCost).reduce((m, x) => Math.min(m, x.upgradeCost), Infinity);
    const medalsLeft = (st.seasonPlan || []).filter((p) => p.state !== 'done').reduce((a, p) => a + p.medals, 0);
    const medalBits = [];
    if (st.dudus.length < 20) medalBits.push(st.medals >= st.hireCost ? `🤝 prossimo Dudu: ${st.hireCost} 🎖️ (puoi già assumerlo)` : `🤝 prossimo Dudu: ${st.hireCost} 🎖️ (te ne mancano ${st.hireCost - st.medals})`);
    if (Number.isFinite(cheapUp)) medalBits.push(`🃏 Scusa da potenziare: da ${cheapUp} 🎖️`);
    if (medalsLeft) medalBits.push(`🎁 ancora ${medalsLeft} 🎖️ dai capitoli di questa Stagione`);
    const medalLine = medalBits.length ? `<small class="capo-medal-line">${medalBits.join(' · ')}</small>` : '';
    const privBox = `<details class="capo-plan capo-priv" ${this._privOpen ? 'open' : ''}><summary>🏛️ Privilegi del Capo · vantaggi permanenti con le Medaglie</summary>
        ${st.privileges
          .map(
            (p) => `<div class="capo-priv-row">
              <div><strong>${p.icon} ${esc(p.name)}</strong> <small>${p.level ? `Lv.${p.level}/${p.max}` : 'da comprare'}</small>
                <small class="capo-priv-text">${p.level ? `✅ ${esc(p.now)}` : ''}${p.next ? `${p.level ? '<br>' : ''}⬆️ ${esc(p.next)}` : ''}</small></div>
              ${p.cost != null ? `<button type="button" class="stake-btn" data-action="capo-priv" data-id="${p.id}" ${st.medals >= p.cost ? '' : 'disabled'}>${p.cost} 🎖️</button>` : '<span class="capo-dudu-lv max">MAX</span>'}
            </div>`
          )
          .join('')}
        ${st.stampsLeft ? `<small>🗂️ Timbri ancora da usare questa settimana: ${st.stampsLeft}</small>` : ''}
      </details>`;
    const historyBox = st.weekHistory?.length
      ? `<details class="capo-plan capo-history"><summary>📜 Le ultime settimane</summary>
          ${st.weekHistory
            .map(
              (w) => `<div class="capo-plan-row ${w.ok ? 'done' : 'miss'}"><span>${w.ok ? '✅' : '❌'} Settimana ${w.week} · ${formatNum(w.prod)}/${formatNum(w.quota)} piante</span><small>${w.ok ? `+${formatNum(w.profit || 0)} €${w.medals ? ` · +${w.medals} 🎖️` : ''}` : 'niente utili'}${w.recall ? ' · ⚠️ Richiamo' : ''}</small></div>`
            )
            .join('')}
        </details>`
      : '';
    const reached = st.mandate > 1 || st.mandateDone ? 99 : st.season.id; // dal Mandato II tutto resta aperto
    const rareLine = st.rares.length ? `<div class="maffucci-line">✨ Dudu rari: ${st.rares.map((r) => `<strong>${esc(r.icon)} ${esc(r.name)}</strong>`).join(', ')} · +${st.rares.length * 10}% di produzione</div>` : '';
    const taskBtns = (d) =>
      CAPO_TASKS.map(
        (task) =>
          `<button type="button" class="stake-btn ${d.task === task.id ? 'active' : ''} ${d.trait.bestTask === task.id ? 'capo-best' : ''}" data-action="capo-assign" data-n="${d.n}" data-task="${task.id}" title="${esc(task.name)}">${task.icon}</button>`
      ).join('');
    const duduUp = (d) => {
      const lv = d.level || 1;
      const cost = lv < DUDU_LEVELS.max ? duduLevelCost(lv) : null;
      return cost == null
        ? '<span class="capo-dudu-lv max" title="Livello massimo">Lv.3</span>'
        : `<button type="button" class="stake-btn capo-dudu-lv" data-action="capo-dudu-up" data-n="${d.n}" ${st.medals >= cost ? '' : 'disabled'} title="Porta ${esc(d.name)} al Lv.${lv + 1} (+15% di produzione)">Lv.${lv} ⬆️ ${cost}🎖️</button>`;
    };
    const duduRows = st.dudus
      .map(
        (d) => `<div class="capo-dudu">
          ${this._duduBadge(d.n)}
          <div class="capo-dudu-info"><strong>${esc(d.name)}</strong><small>${d.trait.icon} ${esc(d.trait.name)}</small></div>
          <div class="capo-dudu-tasks">${taskBtns(d)}${duduUp(d)}</div>
        </div>`
      )
      .join('');
    const next = st.dudus.length + 1;
    const fc = st.forecast;
    const forecastLine = !fc
      ? ''
      : fc.missing <= 0
        ? `🔮 A questo ritmo chiudi a ${formatNum(fc.atHome)}/${formatNum(fc.quota)}: in quota anche restando a casa.`
        : fc.enough
          ? `🔮 A questo ritmo chiudi a ${formatNum(fc.atHome)}/${formatNum(fc.quota)}: ti mancano ${formatNum(fc.missing)} piante, circa ${fc.officeDays} ${fc.officeDays === 1 ? 'giorno' : 'giorni'} in ufficio.`
          : `🔮 A questo ritmo chiudi a ${formatNum(fc.atHome)}/${formatNum(fc.quota)}: anche andando sempre in ufficio non basta${fc.notBest ? ', metti i Dudu al loro lavoro preferito' : ''}.`;
    this._sheet(
      `${st.rank?.icon || '👷'} ${esc(st.rank?.name || 'Capo Operaio')} · Mandato ${toRoman(st.mandate)}`,
      '🌿 Serra del Maffucci',
      `${chapterBox}
       ${rebellionBoxHtml(gs)}
       ${(() => { const sp = gs.getSpaStatus?.(); return sp ? `<button type="button" class="btn-secondary" data-action="open-spa">📈 Borsa · ${sp.listed ? `MAFF ${formatNum(Math.round(sp.price))} · il Berò ${sp.shares}%` : '🔔 MAFF da quotare'}</button>` : ''; })()}
       ${st.influence || st.rank?.rank >= 3 ? `<div class="morning-subcard">👔 Influenza: <strong>${formatNum(st.influence || 0)}</strong> · ogni Stagione chiusa da Il Maffucci ne dà ancora. Si spende nell’app 🏛️ Impero.</div>` : ''}
       ${planBox}
       ${st.recallRisk ? `<div class="morning-subcard capo-recall">${capoRecallText(st.recallRisk)}</div>` : ''}
       ${st.canTravel ? `<button type="button" class="${st.windowNow || st.recallRisk?.fixable ? 'btn-primary' : 'btn-secondary'}" data-action="capo-travel">🚙 Vai al Maffucci</button>` : ''}
       <div class="capo-grid">
         <div class="morning-subcard capo-week">
           <strong>🌿 Settimana ${st.week}</strong> · quota ${formatNum(st.weekProd)}/${formatNum(st.quota)} piante
           <div class="maffucci-bar"><div style="width:${pct}%"></div></div>
           <small>I Dudu fanno circa ${formatNum(st.duduProd)} piante al giorno · bilancio ${st.daysLeft ? `tra ${st.daysLeft} ${st.daysLeft === 1 ? 'giorno' : 'giorni'}` : 'stasera'}</small>
           ${forecastLine ? `<small class="capo-forecast">${forecastLine}</small>` : ''}
         </div>
         <div class="morning-subcard capo-eye ${st.eye.tone}">
           <span class="capo-eye-icon">${st.eye.icon}</span>
           <div><strong>${esc(st.eye.label)}</strong><small>Sospetto del Consiglio</small></div>
         </div>
       </div>
       ${st.windowNow ? `<div class="maffucci-line capo-window-now">👀 <strong>${esc(st.messenger)}:</strong> “Capo, il Consiglio è in serra ADESSO! Vieni al Maffucci.”</div>` : `<div class="maffucci-line">💬 <strong>${esc(st.messenger)}:</strong> “Capo, oggi il Consiglio passa ${esc(st.windowHint)}.”${gs.atMaffucci && !t.hit ? ' <small>(in ufficio c’è la poltrona per aspettarlo)</small>' : ''}</div>`}
       <div class="morning-subcard">${todayLine}</div>
       <div class="capo-dudus-head"><strong>🧑‍🌾 I tuoi Dudu (${st.dudus.length})</strong><span>🎖️ ${formatNum(st.medals)} Medaglie</span></div>
       ${medalLine}
       ${fc?.notBest ? `<button type="button" class="btn-secondary" data-action="capo-best">⭐ Metti tutti al lavoro preferito (${fc.notBest} Dudu da spostare)</button>` : ''}
       <div class="capo-dudus">${duduRows}</div>
       ${rareLine}
       <small class="capo-legend">Tocca un lavoro per assegnarlo: 💧 annaffiare · 🚜 bancali · 🪟 finestre · 🏷️ cartellini. Il bordo giallo è il lavoro preferito di quel Dudu.</small>
       <button type="button" class="btn-primary big-tap-btn" data-action="capo-hire" ${st.canHire ? '' : 'disabled'}>${st.dudus.length >= 20 ? '🌿 La serra è piena: 20 Dudu su 20' : `🤝 Assumi ${esc(duduName(next))}${st.nextTrait ? ` · ${st.nextTrait.icon} ${esc(st.nextTrait.name)}` : ''} · ${st.hireCost} 🎖️`}</button>
       ${reached >= 2 ? `<div class="sort-row" style="grid-template-columns:1fr 1fr">
         <button type="button" class="${st.councilPending ? 'btn-primary' : 'btn-secondary'}" data-action="open-council">🏛️ Consiglio${st.councilPending ? (st.daysLeft ? ` · entro ${st.daysLeft} ${st.daysLeft === 1 ? 'giorno' : 'giorni'}` : ' · scade stasera!') : ''}</button>
         <button type="button" class="btn-secondary" data-action="open-deck">🃏 Mazzo delle Scuse (${st.excuseCount})</button>
       </div>` : ''}
       ${reached >= 4 ? `<div class="morning-subcard"><strong>${gs.isCapoCourtOpen() ? '👑 La Corte è aperta' : '🚪 La Corte è chiusa'}</strong><small>${gs.isCapoCourtOpen() ? 'Gli amici online entrano nell’Ala Reale come ospiti: si fanno la foto sul trono e giocano al tuo Banco del Re (a te va la commissione).' : 'Aprila e gli amici online potranno entrare nell’Ala Reale come ospiti.'}</small>
         ${gs.isCapoCourtForced?.() ? '<small style="display:block;margin-top:6px">👑 Epoca del Re: la Corte resta aperta tutti i giorni e ogni giorno conta per i capitoli.</small>' : `<button type="button" class="${gs.isCapoCourtOpen() ? 'btn-secondary' : 'btn-primary'}" data-action="capo-court" style="margin-top:6px">${gs.isCapoCourtOpen() ? '🚪 Chiudi la Corte' : '👑 Apri la Corte'}</button>`}</div>` : ''}
       ${privBox}
       ${historyBox}
       <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`
    );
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
    if (action === 'empire-buy' || action === 'empire-invest' || action === 'empire-dev-skip') {
      const gs = this.gameState;
      const r = action === 'empire-buy' ? gs.buyEmpireAcquisition() : action === 'empire-invest' ? gs.investEmpire(data.id) : (gs.devEmpireSkipChapter(), { ok: true });
      if (r?.message && !r.ok) gs.notify(r.message, 'error');
      this.callbacks.onCapoChanged?.();
      this.render();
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
    if (action === 'dev-kitchen-break' || action === 'dev-kitchen-fix') {
      this.gameState.devSetKitchenBroken?.(action === 'dev-kitchen-break');
      this.render();
      return;
    }
    if (action === 'dev-disable-all') {
      this.gameState.devDisableAll?.();
      this.callbacks.onKitchenPreview?.();
      this.callbacks.onCapoChanged?.();
      this.gameState.notify('🧹 Tutte le simulazioni Dev disattivate! Sei tornato al tuo stato vero.', 'win');
      this.render();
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
    if (action === 'dev-capo') {
      this.gameState.devBecomeCapo();
      this.callbacks.onCapoChanged?.();
      this.gameState.notify('👷 Sei Capo Operaio (simulazione dev).', 'info');
      this.open({ type: 'serra' });
      return;
    }
    if (action === 'dev-serra') {
      this.open({ type: 'serra' });
      return;
    }
    if (action === 'dev-capo-mandate') {
      this.gameState.devCapoNextMandate();
      if (this.isOpen) this.render();
      return;
    }
    if (action === 'dev-capo-skip') {
      this.gameState.devSkipCapoChapter();
      if (this.isOpen) this.render();
      return;
    }
    if (action === 'dev-capo-week') {
      this.gameState.devCapoCloseWeek();
      if (this.isOpen) this.render();
      return;
    }
    if (action === 'dev-capo-medals') {
      this.gameState.devAddCapoMedals(5);
      this.render();
      return;
    }
    if (action === 'dev-capo-susp') {
      this.gameState.devSetCapoSuspicion(Number(data.v));
      this.gameState.notify(`👁️ Sospetto del Consiglio a ${data.v} (dev).`, 'info');
      this.render();
      return;
    }
    if (action === 'dev-capo-reset') {
      this.gameState.devResetCapo();
      this.gameState.notify('♻️ Carriera in serra ricominciata.', 'info');
      this.render();
      return;
    }
    if (action === 'capo-court') {
      const r = this.gameState.setCapoCourt(!this.gameState.isCapoCourtOpen());
      if (r.ok) this.gameState.notify(r.open ? '👑 Corte aperta: il portone d’oro è aperto agli amici online.' : '🚪 Corte chiusa: l’Ala Reale torna tutta tua.', 'info');
      this.open({ type: 'serra' });
      return;
    }
    if (action === 'dev-court-guest') {
      const gs = this.gameState;
      gs.setCourtHost(gs.getCourtHost() ? null : { id: 'dev-re', name: 'Re di prova' });
      gs.notify(gs.getCourtHost() ? '🎩 Simulazione: un Re online ha aperto la Corte (prova da ospite, senza essere Capo).' : '🎩 Simulazione della Corte finita.', 'info');
      this.open({ type: 'dev' });
      return;
    }
    if (action === 'open-council' || action === 'open-deck') {
      this.callbacks.onOpenScuse?.(action === 'open-council' ? 'council' : 'deck');
      return;
    }
    if (action === 'dev-capo-season') {
      this.gameState.devCapoSeason(Number(data.season));
      this.gameState.notify(`🗓️ Stagione del Capo: ${getCapoSeason(Number(data.season))?.name} (dev).`, 'info');
      this.render();
      return;
    }
    if (action === 'dev-capo-council') {
      this.gameState.devCapoCouncil();
      this.callbacks.onOpenScuse?.('council');
      return;
    }
    if (action === 'dev-capo-inspector') {
      const r = this.gameState.devCapoInspector();
      if (!r.ok && r.message) this.gameState.notify(r.message, 'error');
      if (r.ok) this.close();
      return;
    }
    if (action === 'dream-step') {
      this.view.dreamStep = data.id;
      this.view.lucidChoice = null;
      this.render();
      return;
    }
    if (action === 'dream-lucid') {
      const r = this.gameState.chooseLucid(data.id);
      if (r.ok) this.view.lucidChoice = r.choice;
      this.render();
      return;
    }
    if (action === 'dream-mut') {
      const sel = new Set(this.view.dreamMuts || []);
      if (sel.has(data.id)) sel.delete(data.id);
      else sel.add(data.id);
      this.view.dreamMuts = [...sel];
      this.render();
      return;
    }
    if (action === 'dream-buy') {
      this.gameState.buyDejaVu(data.id);
      this.render();
      return;
    }
    if (action === 'dream-awaken') {
      const muts = [...(this.view.dreamMuts || [])];
      this.close();
      this.callbacks.onAwaken?.(muts);
      return;
    }
    if (action === 'open-moon' || action === 'dev-moon-week' || action === 'moon-part' || action === 'dev-moon-part' || action === 'moon-interview' || action === 'moon-crew' || action === 'moon-train' || action === 'dev-moon-train' || action === 'moon-trip' || action === 'dev-moon-launch') {
      // 🌕 Maffucci Lunare (v6.4.0)
      if (action === 'open-moon') {
        this.open({ type: 'moon' });
        return;
      }
      const gs = this.gameState;
      const r = action === 'moon-trip' ? gs.startMoonTrip() : action === 'dev-moon-launch' ? gs.devMoonLaunch() : action === 'moon-crew' ? gs.setAstroCrew(data.id) : action === 'moon-train' ? gs.trainAstronaut({ remote: data.id === 'remote' }) : action === 'dev-moon-train' ? gs.devAstroTrain() : action === 'moon-interview' ? gs.giveRichInterview() : action === 'moon-part' ? gs.buildMissilePart({ remote: data.id === 'remote' }) : action === 'dev-moon-part' ? gs.devMissilePart() : gs.devMoonWeek();
      if (r?.message && !r.ok) this.gameState.notify(r.message, 'error');
      this.render();
      return;
    }
    if (action === 'spa-bell' || action === 'spa-buy' || action === 'spa-sell' || action === 'dev-spa-day' || action === 'open-spa' || action === 'spa-assembly' || action === 'spa-campaign' || action === 'spa-pact') {
      // 📈 Maffucci S.p.A. (v5.128.0)
      const gs = this.gameState;
      if (action === 'open-spa') {
        this.view = { type: 'spa' };
        this.render();
        return;
      }
      const r = action === 'spa-pact' ? gs.signSpaPact() : action === 'spa-campaign' ? gs.doSpaCampaign(data.id) : action === 'spa-assembly' ? gs.holdSpaAssembly({ remote: data.id === 'remote' }) : action === 'spa-bell' ? gs.ringSpaBell() : action === 'spa-buy' ? gs.buySpaShare() : action === 'spa-sell' ? gs.sellSpaShare() : gs.devSpaDay();
      if (r?.message && !r.ok) gs.notify(r.message, 'error');
      this.callbacks.onCapoChanged?.();
      if (action === 'spa-bell' && r?.ok) this.close();
      else this.render();
      return;
    }
    if (action === 'reb-action' || action === 'reb-strike' || action === 'reb-demand' || action === 'reb-leaflet' || action === 'reb-refuse' || action === 'reb-united' || action === 'dev-dudu-strike') {
      // ✊ Ribellione dei Dudu (v5.123.0)
      const gs = this.gameState;
      const r = action === 'reb-action' ? gs.doDuduMoraleAction(data.id) : action === 'reb-strike' ? gs.resolveDuduStrike(data.id, { byPhone: data.phone === '1' }) : action === 'reb-demand' ? gs.answerDuduDemand(data.id === 'yes') : action === 'reb-leaflet' ? gs.answerGiantLeaflet() : action === 'reb-refuse' ? gs.refuseGiantOffer() : action === 'reb-united' ? gs.joinUnitedPicket({ remote: data.id === 'remote' }) : gs.devDuduStrike();
      if (r?.message && !r.ok) gs.notify(r.message, 'error');
      this.callbacks.onCapoChanged?.();
      if (action === 'reb-strike' && r?.ok && this.view.type === 'picket') this.close();
      else this.render();
      return;
    }
    if (action === 'capo-priv') {
      this._privOpen = true;
      const r = this.gameState.buyCapoPrivilege(data.id);
      if (!r.ok && r.message) this.gameState.notify(r.message, 'error');
      this.render();
      return;
    }
    if (action === 'capo-dudu-up') {
      const r = this.gameState.upgradeCapoDudu(Number(data.n));
      if (!r.ok && r.message) this.gameState.notify(r.message, 'error');
      this.render();
      return;
    }
    if (action === 'capo-travel') {
      this.open({ type: 'travel' });
      return;
    }
    if (action === 'capo-best') {
      const r = this.gameState.assignCapoBestTasks();
      if (r.changed) this.gameState.notify(`⭐ ${r.changed} Dudu spostati al loro lavoro preferito.`, 'win');
      this.render();
      return;
    }
    if (action === 'capo-assign') {
      this.gameState.assignCapoDudu(Number(data.n), data.task);
      this.render();
      return;
    }
    if (action === 'capo-hire') {
      this._hiring = true;
      const r = this.gameState.hireCapoDudu();
      this._hiring = false;
      if (!r.ok) {
        if (r.message) this.gameState.notify(r.message, 'error');
        return;
      }
      const st = this.gameState.getCapoStatus();
      const d = st?.dudus.find((x) => x.n === r.dudu.n);
      this.open({ type: 'capoHire', back: 'serra', data: { dudu: r.dudu, name: d?.name, trait: d?.trait, retired: r.retired } });
      return;
    }
    if (action === 'dev-wintier') {
      this.gameState.devTestWinTier(data.tier);
      return;
    }
    if (action === 'dev-streak') {
      this.gameState.devTestWinTier('nice', { streak: true });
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

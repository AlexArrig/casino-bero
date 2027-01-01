// 🌕 Maffucci Lunare (v6.4.0): vista 'moon' del MaffucciModal (app 🚀 Luna). Per ora la classifica dei più ricchi.
// Nomi e cifre della classifica sono inventati: niente persone vere, niente probabilità.
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function missileHtml(m) {
  if (!m) return '';
  const list = m.parts
    .map((p) => `<span title="${esc(p.line)}" style="display:inline-block;margin:2px 4px 2px 0;opacity:${p.built ? 1 : 0.45}">${p.built ? '✅' : '⬜'} ${p.icon} ${esc(p.name)}</span>`)
    .join('');
  let body = '';
  if (!m.next) body = '<small>🚀 Il Missile Maffucci è completo, pronto sulla rampa.</small>';
  else {
    const c = m.cost;
    const extra = c.minutes ? ` + ${c.minutes} min di lavoro` : '';
    body = `<small>Prossimo pezzo: <strong>${m.next.icon} ${esc(m.next.name)}</strong> · ${formatNum(c.euro)} € e ${c.medals} 🎖️${extra}.<br>${m.done ? 'Il pezzo di questa settimana è fatto: il prossimo dalla settimana dopo.' : m.here ? 'Sei al Maffucci: il cantiere è nella baracca gialla della base di lancio.' : m.remote ? 'Oggi non puoi andare al Maffucci: segui il cantiere in videochiamata.' : 'Un pezzo a settimana, al cantiere della base di lancio al Maffucci, accanto al parcheggio.'}</small>
      ${m.can ? `<button type="button" class="stake-btn active" data-action="moon-part" data-id="${m.here ? 'here' : 'remote'}" style="width:100%;margin-top:6px">${m.here ? '🔧 Costruisci il pezzo' : '📱 Costruisci in videochiamata'}</button>` : m.done ? '' : `<br><small>Per ora ${esc(m.why)}.</small>`}`;
  }
  return `<div class="morning-subcard">🚀 <strong>Il Missile Maffucci</strong> · ${formatNum(m.built)}/${formatNum(m.total)} pezzi<br><small>Ogni pezzo fa valere di più Maffucci S.p.A., e quindi il patrimonio del Berò.</small><div style="margin-top:4px;font-size:.85em">${list}</div>${body}</div>`;
}

function astroHtml(a, dev) {
  if (!a) return '';
  const crew = a.crew
    .map((x) => `<span style="display:inline-block;margin:2px 8px 2px 0">🧑‍🚀 <strong>${esc(x.name)}</strong> · Lv.${x.level}/${a.maxLevel}</span>`)
    .join('');
  const pick = a.candidates
    .map((d) => `<button type="button" class="stake-btn${d.picked ? ' active' : ''}" data-action="moon-crew" data-id="${d.n}" style="margin:2px;padding:4px 8px;font-size:.85em">${d.picked ? '✅' : '➕'} ${esc(d.name)}${d.level ? ` · Lv.${d.level}` : ''}</button>`)
    .join('');
  let train = '';
  if (a.can) train = `<button type="button" class="stake-btn active" data-action="moon-train" data-id="${a.here ? 'here' : 'remote'}" style="width:100%;margin-top:6px">${a.here ? '🌀 Addestra' : '📱 Addestra in videochiamata'} ${esc(a.next.name)} (+${a.step} · ${a.minutes} min)</button>`;
  else train = `<br><small>Per ora ${esc(a.why)}.</small>`;
  return `<div class="morning-subcard">🧑‍🚀 <strong>Gli astronauti</strong> · +${a.bonusPct}% di piante<br>
    <small>Dudu Uno più 2 Dudu della Serra. Una sessione al giorno al centro di addestramento della base di lancio: sale l’astronauta più indietro. Ogni livello dà +1% di piante.</small>
    <div style="margin-top:4px">${crew}</div>
    <details${a.full ? '' : ' open'} style="margin-top:4px"><summary><small>Scegli l’equipaggio (${a.crew.length}/3)</small></summary><div>${pick}</div></details>
    ${train}
    ${dev && a.next ? '<button type="button" class="btn-secondary" data-action="dev-moon-train" style="margin-top:4px">🧪 Una sessione subito</button>' : ''}</div>`;
}

function interviewHtml(iv) {
  if (!iv) return '';
  return `<div class="morning-subcard">📰 <strong>Intervista in copertina</strong> · ${formatNum(iv.brand)} fatte<br>
    <small>Una a settimana, dal telefono: ${formatNum(iv.euro)} € e ${iv.minutes} minuti. Ogni intervista fa valere di più il marchio Maffucci, e quindi il patrimonio del Berò.</small>
    ${iv.can ? '<button type="button" class="stake-btn active" data-action="moon-interview" style="width:100%;margin-top:6px">🎤 Rilascia l’intervista</button>' : `<br><small>Per ora ${esc(iv.why)}.</small>`}</div>`;
}

/** 🌕 Dopo il finale: la gita sulla Luna di oggi (v6.8.0). */
function tripHtml(t) {
  if (!t) return '';
  return `<div class="morning-subcard" style="border:1px solid #e2e8f0">🌕 <strong>Il Berò della Luna</strong> · ${formatNum(t.trips)} viaggi<br>
    <small>Una gita sulla Luna al giorno dalla rampa del Maffucci: ${t.minutes / 60} ore, salti lunghi e niente Babbo. Si parte anche da qui, col telefono.</small>
    ${t.can ? '<button type="button" class="stake-btn active" data-action="moon-trip" style="width:100%;margin-top:6px">🚀 Parti per la Luna</button>' : `<br><small>Per ora ${esc(t.why)}.</small>`}</div>`;
}

export function lunarViewHtml(gs) {
  const s = gs.getMoonStatus?.();
  if (!s) return '<div class="maffucci-line">🌕 Maffucci Lunare comincia dal grado 🔱 XXVI, da Presidente di Maffucci S.p.A.</div><button type="button" class="btn-secondary" data-action="close">Chiudi</button>';
  const w = s.worth;
  const rows = s.rows
    .map((r) =>
      r.gap
        ? '<div style="text-align:center;opacity:.5;font-size:.85em">· · ·</div>'
        : `<div style="display:flex;gap:8px;align-items:center;padding:4px 6px;border-radius:8px;${r.me ? 'background:rgba(250,204,21,.18);border:1px solid #facc15' : ''}">
            <strong style="width:3.2em;text-align:right">${formatNum(r.pos)}°</strong>
            <span style="font-size:1.2em">${r.icon}</span>
            <div style="flex:1;min-width:0"><strong>${esc(r.name)}</strong><br><small style="opacity:.8">${esc(r.line)}</small></div>
            <small style="white-space:nowrap">${formatNum(Math.round(r.worth))} €</small>
          </div>`,
    )
    .join('');
  const paperoni = gs.hasEpochRule?.('paperoni') ? ' 💰 Epoca dei Paperoni: gli scandali dei rivali pesano il doppio, ma la Domenica crescono il doppio.' : gs.hasEpochRule?.('addestramento') ? ' 🧑‍🚀 Epoca dell’Addestramento: ogni sessione vale due livelli, ma dura il doppio.' : gs.hasEpochRule?.('copertina') ? ' 📰 Epoca della Copertina: ogni rivale superato vale +1 👔 in più, ma la Domenica i rivali crescono il doppio.' : gs.hasEpochRule?.('luna') ? ' 🌕 Epoca della Luna: i Dudu fanno +10% di piante, ma i pezzi del missile costano una volta e mezza.' : gs.hasEpochRule?.('gita') ? ' 🛸 La Gita: ogni gita sulla Luna vale +1 👔 (fino a 2 a settimana), ma dura il doppio.' : '';
  return `<div class="morning-subcard">💰 <strong>La posizione del Berò</strong>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px">
        <span style="font-size:1.6em;font-weight:800">${formatNum(s.rank)}° posto</span>
        <small>Il tuo meglio: ${formatNum(s.best)}°</small>
      </div>
      <small>${s.rank > 1 ? `Per salire di un posto mancano ${formatNum(Math.round(s.toNext))} € di patrimonio.` : '🥇 Il Berò è l’uomo più ricco del mondo: in cima alla classifica, davanti al Sultano dei Parcheggi.'}</small>
      ${s.news ? `<br><small>${esc(s.news)}</small>` : ''}
    </div>
    <div class="morning-subcard">🧾 <strong>Il patrimonio del Berò</strong>: ${formatNum(Math.round(w.total))} €<br>
      <small>💶 Saldo ${formatNum(Math.round(w.liquid))} € · 📈 Quote di MAFF ${formatNum(Math.round(w.stake))} € · 🏛️ Acquisti e firme ${formatNum(Math.round(w.assets))} €.${paperoni}</small><br>
      <small>Sale con MAFF, con le quote comprate e con ogni firma. Spendere abbassa il patrimonio, ma il tuo meglio in classifica resta.</small>
    </div>
    ${tripHtml(s.trip)}
    ${astroHtml(s.astro, gs.devMode)}
    ${interviewHtml(s.interview)}
    ${missileHtml(s.missile)}
    <div class="morning-subcard">${rows}</div>
    <small class="capo-legend">👔 A ogni rivale superato +${gs.hasEpochRule?.('copertina') ? 2 : 1} Influenza, fino a ${gs.hasEpochRule?.('copertina') ? 4 : 2} a settimana (ancora ${formatNum(s.passLeft)} questa settimana). La Domenica i rivali crescono un poco.</small>
    ${gs.isSpaOpen?.() ? '<button type="button" class="btn-secondary" data-action="open-spa">📈 Apri la Borsa di MAFF</button>' : ''}
    ${gs.devMode ? '<button type="button" class="btn-secondary" data-action="dev-moon-week">🧪 Simula una settimana della classifica</button>' : ''}
    ${gs.devMode && s.missile ? '<button type="button" class="btn-secondary" data-action="dev-moon-part">🧪 Un pezzo del missile subito</button>' : ''}
    ${gs.devMode && s.missile ? '<button type="button" class="btn-secondary" data-action="dev-moon-launch">🧪 Prova il lancio e la Luna</button>' : ''}
    <small class="capo-legend">ℹ️ È un gioco: la classifica, i nomi e le cifre sono inventati.</small>
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

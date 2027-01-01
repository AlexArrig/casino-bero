// 🌕 Maffucci Lunare (v6.4.0): vista 'moon' del MaffucciModal (app 🚀 Luna). Per ora la classifica dei più ricchi.
// Nomi e cifre della classifica sono inventati: niente persone vere, niente probabilità.
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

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
  const paperoni = gs.hasEpochRule?.('paperoni') ? ' 💰 Epoca dei Paperoni: gli scandali dei rivali pesano il doppio, ma la Domenica crescono il doppio.' : '';
  return `<div class="morning-subcard">💰 <strong>La posizione del Berò</strong>
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:4px">
        <span style="font-size:1.6em;font-weight:800">${formatNum(s.rank)}° posto</span>
        <small>Il tuo meglio: ${formatNum(s.best)}°</small>
      </div>
      <small>${s.rank > 1 ? `Per salire di un posto mancano ${formatNum(Math.round(s.toNext))} € di patrimonio.` : '🥇 Il Berò è l’uomo più ricco del mondo.'}</small>
      ${s.news ? `<br><small>${esc(s.news)}</small>` : ''}
    </div>
    <div class="morning-subcard">🧾 <strong>Il patrimonio del Berò</strong>: ${formatNum(Math.round(w.total))} €<br>
      <small>💶 Saldo ${formatNum(Math.round(w.liquid))} € · 📈 Quote di MAFF ${formatNum(Math.round(w.stake))} € · 🏛️ Acquisti e firme ${formatNum(Math.round(w.assets))} €.${paperoni}</small><br>
      <small>Sale con MAFF, con le quote comprate e con ogni firma. Spendere abbassa il patrimonio, ma il tuo meglio in classifica resta.</small>
    </div>
    <div class="morning-subcard">${rows}</div>
    <small class="capo-legend">👔 A ogni rivale superato +1 Influenza, fino a 2 a settimana (ancora ${formatNum(s.passLeft)} questa settimana). La Domenica i rivali crescono un poco.</small>
    ${gs.isSpaOpen?.() ? '<button type="button" class="btn-secondary" data-action="open-spa">📈 Apri la Borsa di MAFF</button>' : ''}
    ${gs.devMode ? '<button type="button" class="btn-secondary" data-action="dev-moon-week">🧪 Simula una settimana della classifica</button>' : ''}
    <small class="capo-legend">ℹ️ È un gioco: la classifica, i nomi e le cifre sono inventati.</small>
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

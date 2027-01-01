// 🌅 Il Risveglio (v6.9.0): viste `dream` del MaffucciModal. step 'hall' = Sala dei Sogni, 'awaken' = riepilogo,
// 'confirm' = ultima conferma. Il reset lo fa main.js (dissolvenza, poi gameState.triggerAwakening()).
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function playText(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${formatNum(h)} h ${m} min` : `${m} min`;
}

function hallHtml(gs) {
  const st = gs.getDreamStatus();
  const rows = st.hall.length
    ? st.hall
        .map(
          (h) => `<div class="morning-subcard" style="display:flex;gap:10px;align-items:center">
            <span style="font-size:1.6em">🔮</span>
            <div style="flex:1"><strong>${formatNum(h.n)}° sogno</strong>${h.at ? ` · <small>${esc(h.at.split('-').reverse().join('/'))}</small>` : ''}<br>
            <small>${formatNum(h.days)} giorni · ${playText(h.play)} di gioco · arrivato al grado 🔱 ${formatNum(h.asc)} · +${formatNum(h.mem)} 💭</small></div>
          </div>`,
        )
        .join('')
    : '<div class="maffucci-line">Ancora nessun sogno finito. Il primo si chiude sulla Luna, dopo l’Ascensione XXX: sul lettino accanto al modulo del Missile Maffucci.</div>';
  return `<div class="morning-subcard">💭 <strong>Ricordi</strong>: ${formatNum(st.memories)}<br>
      <small>Si guadagnano a ogni Risveglio. Presto serviranno per i déjà‑vu: piccoli vantaggi che restano per sempre.</small></div>
    <div class="morning-subcard">🛏️ <strong>Questo sogno</strong>: ${formatNum(st.runDays)} giorni finora</div>
    ${rows}
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

function awakenHtml(gs) {
  const p = gs.getAwakeningPreview();
  const list = (items) => items.map((t) => `<li>${esc(t)}</li>`).join('');
  return `<div class="morning-subcard" style="border:1px solid #fbbf24">🌅 <strong>Il Risveglio</strong><br>
      <small>Il Berò si addormenta sotto la Terra… e si sveglia nel suo letto, al giorno 1. Era tutto un sogno. È facoltativo: se non ti svegli, continui coi gradi come adesso.</small></div>
    <div class="morning-subcard">🔮 <strong>Questo sogno</strong>: ${formatNum(p.days)} giorni · ${formatNum(p.playMin)} minuti di gioco<br>
      <small>Finisce nella Sala dei Sogni in Camera. Ricordi che guadagni: <strong>+${formatNum(p.memories)} 💭</strong> (ne hai ${formatNum(p.totalMemories)}).</small></div>
    <div class="morning-subcard">✅ <strong>Resta</strong><ul style="margin:4px 0 0 18px;padding:0">${list(p.keeps)}</ul></div>
    <div class="morning-subcard">🔄 <strong>Si azzera</strong><ul style="margin:4px 0 0 18px;padding:0">${list(p.loses)}</ul></div>
    ${p.can.ok ? '<button type="button" class="stake-btn active" data-action="dream-step" data-id="confirm" style="width:100%">🌅 Voglio svegliarmi</button>' : `<div class="maffucci-line">${esc(p.can.why)}</div>`}
    <button type="button" class="btn-secondary" data-action="close">Resto nel sogno</button>`;
}

function confirmHtml(gs) {
  const p = gs.getAwakeningPreview();
  return `<div class="morning-subcard" style="border:1px solid #ef4444">⚠️ <strong>Sicuro?</strong><br>
      <small>Si riparte dal giorno 1 con 150 €: gradi, Maffucci, Impero, S.p.A. e Luna si azzerano. Restano i Ricordi, la Sala dei Sogni, obiettivi, titoli e Armadio. Non si torna indietro dal gioco.</small></div>
    <button type="button" class="stake-btn active" data-action="dream-awaken" style="width:100%">🌅 Sì, mi sveglio (${formatNum(p.next)}° risveglio)</button>
    <button type="button" class="btn-secondary" data-action="dream-step" data-id="awaken">↩️ Ci ripenso</button>`;
}

export function dreamViewHtml(gs, step = 'hall') {
  if (step === 'awaken') return awakenHtml(gs);
  if (step === 'confirm') return confirmHtml(gs);
  return hallHtml(gs);
}

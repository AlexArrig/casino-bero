// ✊ Ribellione dei Dudu (v5.123.0): riquadro del Morale nell'app 🌿 Serra e vista del picchetto (MaffucciModal).
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function offersHtml(list, byPhone) {
  return list
    .map(
      (o) => `<button type="button" class="decision-card" data-action="reb-strike" data-id="${o.id}" data-phone="${byPhone ? 1 : 0}" ${o.can ? '' : 'disabled'}>
        <div class="decision-head"><span>${o.icon} ${esc(o.name)}</span><span class="decision-tag">${esc(o.costLabel)}</span></div>
        <div class="decision-desc">${esc(o.text)}</div>
      </button>`
    )
    .join('');
}

/** Riquadro 😊 Morale dei Dudu (vuoto se la Ribellione non è aperta). */
export function rebellionBoxHtml(gs) {
  const r = gs.getRebellionStatus?.();
  if (!r) return '';
  const strike = r.strike
    ? `<div class="morning-subcard capo-recall">✊ <strong>Sciopero in serra!</strong> ${esc(r.leader)}: “${esc(r.strike.reason)}”<br><small>I Dudu non lavorano, ma la quota della settimana scende degli stessi giorni.</small></div>
       ${
         gs.atMaffucci
           ? `<div class="maffucci-line">📣 Il picchetto è davanti all’ingresso della serra: parla con <strong>${esc(r.leader)}</strong> al megafono.</div>`
           : `<div class="maffucci-line">📣 Al picchetto, davanti alla serra del Maffucci, ${esc(r.leader)} ti aspetta in persona. Se non puoi andare, chiamalo: le condizioni sono peggiori.</div>
              <details class="capo-plan"><summary>📞 Chiama ${esc(r.leader)} e tratta per telefono</summary>${offersHtml(r.strike.phone, true)}</details>`
       }`
    : '';
  const acts = r.actions
    .map(
      (a) => `<button type="button" class="stake-btn ${a.done ? 'active' : ''}" data-action="reb-action" data-id="${a.id}" ${a.can ? '' : 'disabled'} title="${esc(a.text)}">
        ${a.icon} ${esc(a.name)}${a.id === 'raise' ? ` Lv.${a.level}/${a.max}` : ''}<br><small>${esc(a.why || a.cost)}</small>
      </button>`
    )
    .join('');
  return `<div class="morning-subcard reb-morale">
      <div class="capo-eye ${r.mood.tone}"><span class="capo-eye-icon">${r.mood.icon}</span><div><strong>${esc(r.mood.label)}</strong><small>Morale dei Dudu</small></div></div>
      <div class="maffucci-bar"><div style="width:${r.morale}%"></div></div>
      ${r.coop ? `<small>🌿 <strong>Cooperativa dei Dudu:</strong> niente più scioperi e +${r.coop.prodPct}% di piante per sempre.</small><br>` : ''}<small>${r.happy ? `😊 Contenti: +${r.happyPct}% di piante. ` : ''}${r.fatigue > 0 ? 'Ogni giorno si stancano un po’.' : 'Con l’Aumento non si stancano più.'}${r.raise ? ` 💶 Aumento Lv.${r.raise}: utili della settimana un po’ più bassi.` : ''}</small>
    </div>
    ${strike}
    ${r.giant?.offer ? `<div class="morning-subcard capo-recall">💼 <strong>L’offerta di ${esc(r.giant.name)}:</strong> ${formatNum(r.giant.offer.amount)} € per il Maffucci, i Dudu compresi.<br><small>Dudu Uno guarda il Berò. Nessuno dice niente.</small>
        <button type="button" class="stake-btn active" data-action="reb-refuse" style="width:100%;margin-top:6px">✋ Il Maffucci non è in vendita</button></div>` : ''}
    ${r.united ? `<div class="morning-subcard reb-united">🪧 <strong>Picchetto davanti a ${esc(r.giant?.name || 'Serre Globali')}</strong><br><small>${r.united.done ? 'Fatto oggi: domani i Dudu ti aspettano di nuovo.' : r.united.here ? 'Sei al Maffucci: l’ufficio vendite è davanti al parcheggio, verso gli uffici.' : r.united.remote ? 'Oggi non puoi andare al Maffucci: manda un vocale di sostegno ai Dudu.' : 'Uno al giorno, al Maffucci: vai al parcheggio e poi all’ufficio vendite di Serre Globali.'}</small>
        ${r.united.can ? `<button type="button" class="stake-btn active" data-action="reb-united" data-id="${r.united.here ? 'here' : 'remote'}" style="width:100%;margin-top:6px">${r.united.here ? '🪧 Mettiti in fila con i Dudu' : '📱 Manda un vocale ai Dudu'}</button>` : r.united.done ? '' : `<small>Per ora ${esc(r.united.why)}.</small>`}</div>` : ''}
    ${r.giant?.leaflet ? `<div class="morning-subcard reb-leaflet">📄 <strong>Volantino di ${esc(r.giant.name)}:</strong> “${esc(r.giant.leaflet.text)}”
        <button type="button" class="stake-btn active" data-action="reb-leaflet" style="width:100%;margin-top:6px">🗣️ Spiega ai Dudu cosa c’è dietro</button></div>` : ''}
    ${
      r.demand
        ? `<div class="morning-subcard reb-demand">📝 <strong>Richiesta di ${esc(r.leader)}:</strong> ${r.demand.icon} ${esc(r.demand.name)}<br><small>${esc(r.demand.text)}</small>
            <div class="sort-row" style="grid-template-columns:1fr 1fr;margin-top:6px">
              <button type="button" class="stake-btn active" data-action="reb-demand" data-id="yes" ${r.demand.can ? '' : 'disabled'}>✅ Accogli · ${esc(r.demand.costLabel)}</button>
              <button type="button" class="stake-btn" data-action="reb-demand" data-id="no">❌ Rifiuta</button>
            </div>${r.demand.can ? '' : `<small>Per ora ${esc(r.demand.why)}.</small>`}</div>`
        : '<small class="capo-legend">📝 Nessuna richiesta dei Dudu: la prossima arriva domani.</small>'
    }
    <div class="reb-actions" style="display:grid;grid-template-columns:1fr 1fr;gap:6px">${acts}</div>`;
}

/** Vista del picchetto, davanti alla serra (da Dudu Uno in 3D). */
export function picketViewHtml(gs) {
  const r = gs.getRebellionStatus?.();
  if (!r?.strike) {
    return `<div class="maffucci-line">🧑‍🌾 ${esc(r?.leader || 'Dudu Uno')}: “Tutto a posto, Capo. Per ora.”</div><button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
  }
  return `<div class="maffucci-line">📣 <strong>${esc(r.leader)}</strong>, al megafono: “${esc(r.strike.reason)}”</div>
    <div class="maffucci-line">🪧 Dietro di lui i Dudu alzano i cartelli. Nessuno urla: aspettano che il Berò dica qualcosa.</div>
    <div class="morning-subcard">Scegli una proposta. Qualunque sia, i Dudu tornano in serra contenti${gs.hasEpochRule?.('sindacato') ? ' e, in quest’Epoca, guadagni 👔 Influenza' : ''}.</div>
    ${offersHtml(r.strike.picket, false)}
    <small>Hai ${formatNum(gs.money)} € e ${formatNum(gs.getEmpireInfluence?.() || 0)} 👔</small>
    <button type="button" class="btn-secondary" data-action="close">Ci penso</button>`;
}

// 🌅 Il Risveglio (v6.9.0): viste `dream` del MaffucciModal. step 'hall' = Sala dei Sogni, 'awaken' = riepilogo,
// 'confirm' = ultima conferma. Il reset lo fa main.js (dissolvenza, poi gameState.triggerAwakening()).
import { formatNum } from '../game/utils/MoneyFormat.js';
import { DREAM_MUTATORS, dreamMutatorById, dreamMutatorMult, DREAM_LUCID } from '../game/DreamCatalog.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function playText(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${formatNum(h)} h ${m} min` : `${m} min`;
}

const multText = (m) => `×${String(Math.round(m * 100) / 100).replace('.', ',')}`;
const mutIcons = (ids) => ids.map((id) => dreamMutatorById(id)?.icon || '').join('');

/** Riga coi Sogni strani del sogno in corso (v6.11.0). */
function currentMutsHtml(gs) {
  const m = gs.getDreamMutators?.();
  if (!m?.ids.length) return '';
  return `<div class="morning-subcard">🌀 <strong>Sogni strani di questo sogno</strong> · Ricordi ${multText(m.mult)}<br><small>${m.list.map((x) => `${x.icon} ${esc(x.name)}`).join(' · ')}</small></div>`;
}

/** ✨ Sogno Lucido (v6.13.0): invito in cima, scelta, e poi il ricordo della scelta. */
function lucidCardHtml(gs) {
  const l = gs.getLucidStatus?.();
  if (!l) return '';
  if (l.open) return `<button type="button" class="stake-btn active" data-action="dream-step" data-id="lucid" style="width:100%;margin-bottom:8px">✨ C’è qualcosa di strano in questo sogno…</button>`;
  if (l.choice) return `<div class="morning-subcard">✨ <strong>Sogno Lucido</strong>: ${l.choice.icon} ${esc(l.choice.label)}</div>`;
  return '';
}

function lucidHtml(gs) {
  const l = gs.getLucidStatus();
  if (!l.open) return hallHtml(gs);
  return `<div class="morning-subcard" style="border:1px solid #a78bfa">✨ <strong>Il Sogno Lucido</strong><br><small>${esc(DREAM_LUCID.intro)}</small></div>
    ${DREAM_LUCID.choices.map((c) => `<button type="button" class="stake-btn" data-action="dream-lucid" data-id="${c.id}" style="width:100%;margin:4px 0">${c.icon} ${esc(c.label)}</button>`).join('')}
    <small style="opacity:.75">Si sceglie una volta sola. Non cambia il gioco: è come finisce la storia.</small>
    <button type="button" class="btn-secondary" data-action="dream-step" data-id="deja">↩️ Non ancora</button>`;
}

export function lucidDoneHtml(choice) {
  return `<div class="morning-subcard" style="border:1px solid #a78bfa">${choice.icon} <strong>${esc(choice.label)}</strong><br><small>${esc(choice.text)}</small></div>
    <div class="morning-subcard">✨ Titolo <strong>${esc(DREAM_LUCID.label)}</strong></div>
    <button type="button" class="btn-secondary" data-action="dream-step" data-id="hall">🔮 Alla Sala dei Sogni</button>`;
}

const tabsHtml = (step) => `<div class="stake-row" style="margin-bottom:8px">
    <button type="button" class="stake-btn ${step === 'deja' ? 'active' : ''}" data-action="dream-step" data-id="deja">💭 Déjà‑vu</button>
    <button type="button" class="stake-btn ${step === 'hall' ? 'active' : ''}" data-action="dream-step" data-id="hall">🔮 Sala dei Sogni</button>
  </div>`;

function dejaHtml(gs) {
  const st = gs.getDreamStatus();
  const list = gs.getDejaVuList();
  const early = st.count > 0 && list.some((d) => d.early);
  const rows = list
    .map((d) => {
      const stars = `${'●'.repeat(d.level)}${'○'.repeat(d.max - d.level)}`;
      const btn = d.cost == null
        ? '<small>✔️ Al massimo</small>'
        : `<button type="button" class="stake-btn ${d.can ? 'active' : ''}" data-action="dream-buy" data-id="${d.id}" ${d.can ? '' : 'disabled'}>${d.level ? 'Potenzia' : 'Ricorda'} · ${formatNum(d.cost)} 💭</button>`;
      return `<div class="morning-subcard">
        <div style="display:flex;gap:8px;align-items:center"><span style="font-size:1.5em">${d.icon}</span>
          <div style="flex:1"><strong>${esc(d.name)}</strong> <small>${stars}</small>
          ${d.now ? `<br><small>Ora: ${esc(d.now)}</small>` : ''}
          ${d.next ? `<br><small>${d.level ? 'Poi' : 'Dà'}: ${esc(d.next)}</small>` : ''}
          ${d.start ? `<br><small style="opacity:.75">${d.early ? '⚡ Comprato adesso vale già da questo sogno' : '🌅 Vale dal prossimo Risveglio'}</small>` : ''}</div>
          <div>${btn}</div></div></div>`;
    })
    .join('');
  return `${lucidCardHtml(gs)}${tabsHtml('deja')}
    <div class="morning-subcard">💭 <strong>Ricordi</strong>: ${formatNum(st.memories)}${st.spent ? ` <small>(spesi ${formatNum(st.spent)})</small>` : ''}<br>
      <small>Il Berò si ricorda delle cose del sogno. I déjà‑vu restano per sempre e accorciano la strada; le quote dei giochi non cambiano.${early ? ' Nella prima settimana di un sogno quelli d’inizio giro valgono subito.' : ''}</small></div>
    ${currentMutsHtml(gs)}
    ${rows}
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

function hallHtml(gs) {
  const st = gs.getDreamStatus();
  const rows = st.hall.length
    ? st.hall
        .map(
          (h) => `<div class="morning-subcard" style="display:flex;gap:10px;align-items:center">
            <span style="font-size:1.6em">🔮</span>
            <div style="flex:1"><strong>${formatNum(h.n)}° sogno</strong>${h.at ? ` · <small>${esc(h.at.split('-').reverse().join('/'))}</small>` : ''}<br>
            <small>${formatNum(h.days)} giorni · ${playText(h.play)} di gioco · arrivato al grado 🔱 ${formatNum(h.asc)} · +${formatNum(h.mem)} 💭${h.mut?.length ? ` · 🌀 ${mutIcons(h.mut)}` : ''}</small></div>
          </div>`,
        )
        .join('')
    : '<div class="maffucci-line">Ancora nessun sogno finito. Il primo si chiude sulla Luna, dopo l’Ascensione XXX: sul lettino accanto al modulo del Missile Maffucci.</div>';
  return `${lucidCardHtml(gs)}${tabsHtml('hall')}<div class="morning-subcard">💭 <strong>Ricordi</strong>: ${formatNum(st.memories)}<br>
      <small>Si guadagnano a ogni Risveglio e si spendono nei déjà‑vu.</small></div>
    <div class="morning-subcard">🛏️ <strong>Questo sogno</strong>: ${formatNum(st.runDays)} giorni finora</div>
    ${currentMutsHtml(gs)}
    ${rows}
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

function mutPickHtml(sel) {
  const rows = DREAM_MUTATORS.map((m) => {
    const on = sel.includes(m.id);
    return `<button type="button" class="stake-btn ${on ? 'active' : ''}" data-action="dream-mut" data-id="${m.id}" style="width:100%;text-align:left;margin:3px 0">${on ? '☑️' : '⬜'} ${m.icon} <strong>${esc(m.name)}</strong> <small>+${Math.round(m.weight * 100)}% 💭</small><br><small>${esc(m.text)}</small></button>`;
  }).join('');
  return `<div class="morning-subcard">🌀 <strong>Sogni strani del prossimo sogno</strong> · Ricordi ${multText(dreamMutatorMult(sel))}<br>
      <small>Facoltativi: cambiano le regole per tutto il sogno dopo (mai le quote dei giochi) e alzano i Ricordi che porterai al Risveglio dopo.</small>${rows}</div>`;
}

function awakenHtml(gs, sel = []) {
  const p = gs.getAwakeningPreview();
  const list = (items) => items.map((t) => `<li>${esc(t)}</li>`).join('');
  return `<div class="morning-subcard" style="border:1px solid #fbbf24">🌅 <strong>Il Risveglio</strong><br>
      <small>Il Berò si addormenta sotto la Terra… e si sveglia nel suo letto, al giorno 1. Era tutto un sogno. È facoltativo: se non ti svegli, continui coi gradi come adesso.</small></div>
    <div class="morning-subcard">🔮 <strong>Questo sogno</strong>: ${formatNum(p.days)} giorni · ${formatNum(p.playMin)} minuti di gioco<br>
      <small>Finisce nella Sala dei Sogni in Camera. Ricordi che guadagni: <strong>+${formatNum(p.memories)} 💭</strong> (ne hai ${formatNum(p.totalMemories)}).</small></div>
    <div class="morning-subcard">✅ <strong>Resta</strong><ul style="margin:4px 0 0 18px;padding:0">${list(p.keeps)}</ul></div>
    <div class="morning-subcard">🔄 <strong>Si azzera</strong><ul style="margin:4px 0 0 18px;padding:0">${list(p.loses)}</ul></div>
    ${p.can.ok ? mutPickHtml(sel) : ''}
    ${p.can.ok ? '<button type="button" class="stake-btn active" data-action="dream-step" data-id="confirm" style="width:100%">🌅 Voglio svegliarmi</button>' : `<div class="maffucci-line">${esc(p.can.why)}</div>`}
    <button type="button" class="btn-secondary" data-action="close">Resto nel sogno</button>`;
}

function confirmHtml(gs, sel = []) {
  const p = gs.getAwakeningPreview();
  const mutLine = sel.length ? `<br><small>🌀 Sogni strani: ${sel.map((id) => dreamMutatorById(id)?.name).join(', ')} (Ricordi ${multText(dreamMutatorMult(sel))}).</small>` : '';
  return `<div class="morning-subcard" style="border:1px solid #ef4444">⚠️ <strong>Sicuro?</strong><br>
      <small>Si riparte dal giorno 1 con 150 €: gradi, Maffucci, Impero, S.p.A. e Luna si azzerano. Restano i Ricordi, la Sala dei Sogni, obiettivi, titoli e Armadio. Non si torna indietro dal gioco.</small>${mutLine}</div>
    <button type="button" class="stake-btn active" data-action="dream-awaken" style="width:100%">🌅 Sì, mi sveglio (${formatNum(p.next)}° risveglio)</button>
    <button type="button" class="btn-secondary" data-action="dream-step" data-id="awaken">↩️ Ci ripenso</button>`;
}

export function dreamViewHtml(gs, step = 'hall', sel = []) {
  if (step === 'awaken') return awakenHtml(gs, sel);
  if (step === 'confirm') return confirmHtml(gs, sel);
  if (step === 'deja') return dejaHtml(gs);
  if (step === 'lucid') return lucidHtml(gs);
  return hallHtml(gs);
}

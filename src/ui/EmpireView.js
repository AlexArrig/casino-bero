// 🏛️ App Impero (v5.118.0): vista 'empire' del MaffucciModal (dati da gameState.getEmpireStatus()).
import { formatNum } from '../game/utils/MoneyFormat.js';
import { toRoman, ASCENSION_MIN_PRESTIGE } from '../game/AscensionCatalog.js';
import { EMPIRE_MIN_ASCENSION, EMPIRE_TRIAL_POINTS, empireArcText } from '../game/EmpireCatalog.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function empireViewHtml(gs) {
  const st = gs.getEmpireStatus?.();
  const influence = gs.getEmpireInfluence?.() || 0;
  if (!st) {
    return `<div class="morning-subcard">🏛️ L’Impero del Maffucci si apre al grado 🔱 ${toRoman(EMPIRE_MIN_ASCENSION)}: da Il Maffucci allarghi l’impero, un acquisto per grado.</div>
      <div class="morning-subcard">👔 Influenza: <strong>${formatNum(influence)}</strong> · la danno le Stagioni chiuse da Il Maffucci.</div>
      <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
  }
  const cur = st.current;
  let curHtml = gs.isEmpireDreamDone?.()
    ? '<div class="morning-subcard">🌅 Il sogno è compiuto: a questo grado non c’è un acquisto nuovo. L’Influenza fa crescere i rami della Plancia, e nuove storie sono in arrivo.</div>'
    : '<div class="morning-subcard">Nessun acquisto a questo grado: l’Impero cresce col grado dopo.</div>';
  if (cur) {
    const arc = empireArcText(cur.acq);
    const plan = `<details class="capo-plan"><summary>${cur.acq.icon} Tutto l’acquisto · ${cur.plan.filter((c) => c.state === 'done').length}/${cur.plan.length} capitoli</summary>${cur.plan.map((c) => `<div class="capo-plan-row ${c.state}"><span>${c.state === 'done' ? '✅' : c.state === 'now' ? '▶️' : '🔒'} Cap.${c.num} · ${c.icon} ${esc(c.name)}</span></div>`).join('')}</details>`;
    const nx = cur.done ? gs.getEmpireNextStep?.() : null;
    const nextHtml = nx
      ? `<div class="maffucci-chapter"><div class="maffucci-ch-title">🧭 E adesso?</div>
          <div class="maffucci-req ${nx.stars >= ASCENSION_MIN_PRESTIGE ? 'done' : ''}">${nx.stars >= ASCENSION_MIN_PRESTIGE ? '✅' : '⬜'} Porta il Prestigio fino al ${ASCENSION_MIN_PRESTIGE} <span>(${nx.stars}/${ASCENSION_MIN_PRESTIGE})</span><br><small>📱 Capitoli: chiudi gli Atti e prendi le stelle</small></div>
          <div class="maffucci-req ${nx.trials ? '' : 'done'}">${nx.trials ? '⬜' : '✅'} Chiudi le Prove del Patron <span>(${nx.trials ? `ne mancano ${nx.trials}` : 'fatte'})</span><br><small>📱 Capitoli › Ascensione › Prove</small></div>
          <div class="maffucci-req ${nx.canAscend ? 'done' : ''}">${nx.canAscend ? '✅' : '⬜'} Sali al grado 🔱 ${toRoman(nx.level)}${nx.next ? `: lì comincia ${nx.next.icon} ${esc(nx.next.name)}` : ': le Epoche tornano a giro e l’Influenza fa crescere i rami della Plancia'}</div>
        </div>`
      : '';
    const chapter = cur.done
      ? `<div class="maffucci-chapter done">${cur.acq.icon} <strong>${esc(cur.acq.owned || `${cur.acq.name} è tuo`)}</strong>! ${cur.acq.arc === 'spa' ? 'Pezzo nuovo nella Sede della S.p.A.' : cur.acq.arc === 'rebellion' ? 'Pezzo nuovo nella Casa dei Dudu' : 'Trofeo nell’Attico'} e +${EMPIRE_TRIAL_POINTS} 🪙 presi.</div>${nextHtml}`
      : `<div class="maffucci-chapter">
          <div class="maffucci-ch-title">${arc.icon} Cap.${cur.chapter.num}/${cur.total} · ${cur.chapter.icon} ${esc(cur.chapter.name)}</div>
          <div class="maffucci-line">${esc(cur.chapter.story)}</div>
          ${cur.reqs.map((r) => `<div class="maffucci-req ${r.done ? 'done' : ''}">${r.done ? '✅' : '⬜'} ${esc(r.label)} <span>(${esc(r.progress)})</span>${!r.done && r.hint ? `<br><small>${esc(r.hint)}</small>` : ''}</div>`).join('')}
        </div>`;
    const buy = cur.buyReady
      ? `<button type="button" class="btn-primary big-tap-btn" data-action="empire-buy" ${cur.canBuy ? '' : 'disabled'}>${cur.acq.icon} ${arc.verb} · ${esc(cur.acq.name)} · ${formatNum(cur.price)} € + ${cur.acq.influence} 👔</button>
         ${cur.canBuy ? '' : `<small style="display:block;text-align:center">Hai ${formatNum(gs.money)} € e ${formatNum(influence)} 👔</small>`}`
      : '';
    curHtml = `<div class="morning-subcard"><strong>${cur.acq.icon} ${esc(cur.acq.name)}</strong> · ${arc.prova} del grado<br><small>${esc(cur.acq.story)}</small></div>${plan}${chapter}${buy}`;
  }
  const branches = st.branches
    .map(
      (b) => `<div class="morning-subcard capo-priv">
        <div><strong>${b.icon} ${esc(b.name)}</strong> · Lv.${b.level}/${b.max}<br><small>+${b.perLevel}% ${esc(b.text)} a livello · ora +${b.pct}%</small></div>
        ${b.level >= b.max ? '<span class="capo-dudu-lv max">MAX</span>' : `<button type="button" class="stake-btn" data-action="empire-invest" data-id="${b.id}" ${b.canInvest ? '' : 'disabled'}>${b.open ? '1 👔' : '🔒'}</button>`}
      </div>`
    )
    .join('');
  const rent = gs.getIpRent?.() || 0;
  const rentHtml = rent ? `<div class="morning-subcard">⛽ Rendita dell’IP: <strong>+${formatNum(rent)} €</strong> ogni Lunedì (Pompe dell’IP comprese).</div>` : '';
  const fr = gs.getFranchiseIncome?.() || 0;
  const frHtml = fr ? `<div class="morning-subcard">🍳 Incasso delle Friggitorie: <strong>+${formatNum(fr)} €</strong> per piatto indovinato, fino a 3 al giorno (Locali in Versilia compresi).</div>` : '';
  const juMult = gs.getEmpireJuveDividendMult?.() || 1;
  const juHtml = juMult > 1 ? `<div class="morning-subcard">⭐ Dividendi della Juve: <strong>×${formatNum(Math.round(juMult * 100) / 100)}</strong> (Champions e Curva Sud).</div>` : '';
  const dreamHtml = gs.isEmpireDreamDone?.() ? `<div class="morning-subcard">🌅 <strong>Il Sogno di Vita del Berò</strong> è compiuto: titolo Il Berò dei Sogni e +${gs.getEmpireFinalePassivePct()}% di bonus passivo per sempre.</div>` : '';
  const owned = st.owned.length ? `<div class="morning-subcard">🏛️ Acquisti fatti: ${st.places.filter((p) => p.lit).map((p) => `${p.icon} ${esc(p.name)}`).join(' · ')}</div>` : '';
  const dev = gs.devMode && cur && !cur.done ? '<button type="button" class="btn-secondary" data-action="empire-dev-skip">🧪 Dev: completa il capitolo dell’Impero</button>' : '';
  const spaBtn = (gs.isSpaOpen?.() ? '<button type="button" class="btn-secondary" data-action="open-spa">📈 Apri la Borsa di MAFF</button>' : '') + (gs.isMoonOpen?.() ? '<button type="button" class="btn-secondary" data-action="open-moon">🚀 Apri la classifica dei più ricchi</button>' : ''); // 📈 Maffucci S.p.A. (v5.128.0)
  return `${spaBtn}<div class="morning-subcard">👔 Influenza: <strong>${formatNum(influence)}</strong> · la danno le Stagioni chiuse da Il Maffucci${gs.hasEpochRule?.('padrone') ? ' e, in quest’Epoca, ogni settimana in quota' : ''}${gs.hasEpochRule?.('ip') ? ' e, in quest’Epoca, le colazioni da Marika (fino a 2 a settimana)' : ''}${gs.hasEpochRule?.('franchising') ? ' e, in quest’Epoca, i piatti indovinati (fino a 2 a settimana)' : ''}${gs.hasEpochRule?.('juve') ? ' e, in quest’Epoca, le vittorie della Juve (fino a 2 a settimana)' : ''}${gs.hasEpochRule?.('versilia') ? ' e, in quest’Epoca, gite e vacanze (fino a 2 a settimana)' : ''}.</div>
    ${curHtml}
    <div class="morning-subcard"><strong>🗺️ Rami della Plancia</strong><br><small>L’Influenza investita resta per sempre.</small></div>
    ${branches}
    ${rentHtml}
    ${frHtml}
    ${juHtml}
    ${dreamHtml}
    ${owned}
    ${dev}
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

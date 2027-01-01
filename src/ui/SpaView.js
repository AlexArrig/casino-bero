// 📈 Maffucci S.p.A. (v5.128.0): vista 'spa' del MaffucciModal (app 📈 Borsa del telefono e tabellone della Sede).
// Solo il prezzo inventato di MAFF: niente valori veri di Borsa, niente probabilità.
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pts = (v) => formatNum(Math.round(Number(v) * 10) / 10);

/** Grafico dei prezzi (SVG, senza librerie). */
function chartHtml(history) {
  const W = 300;
  const H = 90;
  const h = history.length > 1 ? history : [history[0] || 100, history[0] || 100];
  const min = Math.min(...h);
  const max = Math.max(...h);
  const span = Math.max(4, max - min);
  const lo = min - span * 0.15;
  const hi = max + span * 0.15;
  const x = (i) => 6 + (i * (W - 12)) / (h.length - 1);
  const y = (v) => H - 8 - ((v - lo) / (hi - lo)) * (H - 16);
  const line = h.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const up = h[h.length - 1] >= h[0];
  const col = up ? '#22c55e' : '#ef4444';
  const area = `6,${H - 4} ${line} ${x(h.length - 1).toFixed(1)},${H - 4}`;
  return `<svg class="spa-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:90px;display:block;background:#0b1220;border-radius:8px" role="img" aria-label="Andamento di MAFF negli ultimi giorni">
      <polygon points="${area}" fill="${col}" opacity="0.15"></polygon>
      <polyline points="${line}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"></polyline>
      <circle cx="${x(h.length - 1).toFixed(1)}" cy="${y(h[h.length - 1]).toFixed(1)}" r="3.4" fill="${col}"></circle>
    </svg>`;
}

/** ⚔️ Scalata di Serre Globali e patto dei soci (XXIV, v6.2.0). */
function takeoverHtml(k) {
  if (!k || (!k.active && !k.pact)) return '';
  const head = k.active
    ? k.safe
      ? `🛡️ <strong>Maggioranza tenuta</strong>: Berò + Cooperativa ${k.ours}% (ne serve almeno ${k.majority}).`
      : `⚔️ <strong style="color:#f87171">La maggioranza è a rischio</strong>: Berò + Cooperativa ${k.ours}%, ne serve almeno ${k.majority}. Compra quote.`
    : '🛡️ <strong>Scalata respinta</strong>: Serre Globali ha rivenduto le sue quote.';
  const pact = k.pact
    ? '<br><small>🤝 Patto dei soci firmato: la Cooperativa non vende a Serre Globali.</small>'
    : k.active
      ? `<br><small>🤝 Patto dei soci: la Cooperativa non vende a Serre Globali, nemmeno quando i Dudu sono stanchi.</small>
        <button type="button" class="stake-btn${k.canPact ? ' active' : ''}" data-action="spa-pact" style="width:100%;margin-top:6px" ${k.canPact ? '' : 'disabled'}>🤝 Firma il patto · ${k.pactCost} 👔</button>${k.canPact ? '' : `<small>Per ora ${esc(k.pactWhy)}.</small>`}`
      : '';
  return `<div style="margin-top:6px;padding:6px 8px;border-radius:8px;background:${k.active && !k.safe ? 'rgba(220,38,38,.15)' : 'rgba(34,197,94,.12)'}">${head}${k.active ? '<br><small>Ogni giorno Serre Globali compra qualche quota libera, di nascosto.</small>' : ''}${pact}</div>`;
}

/** 📊 Quota di mercato contro Serre Globali e campagne (dal XXIII, v6.1.0). */
function marketHtml(gs, s) {
  if (s.market == null) return '';
  const low = s.market < s.marketLow;
  const camps = (s.campaigns || [])
    .map(
      (c) => `<div class="spa-camp" style="display:flex;gap:8px;align-items:center;margin-top:6px">
        <span style="font-size:1.3em">${c.icon}</span>
        <div style="flex:1"><strong>${esc(c.name)}</strong> <small>· +${c.gain} di quota</small><br><small>${c.done ? '✔️ Fatta questa settimana' : c.can ? esc(c.text) : `Per ora ${esc(c.why)}`}</small></div>
        ${c.done ? '' : `<button type="button" class="stake-btn${c.can ? ' active' : ''}" data-action="spa-campaign" data-id="${c.id}" ${c.can ? '' : 'disabled'}>${esc(c.cost)}</button>`}
      </div>`,
    )
    .join('');
  return `<div class="morning-subcard spa-market">📊 <strong>Quota di mercato in Versilia</strong>${low ? ' <span style="color:#f87171">· Serre Globali avanza!</span>' : ''}
      <div style="display:flex;height:16px;border-radius:8px;overflow:hidden;margin:6px 0;background:#334155">
        <div style="width:${s.market}%;background:#16a34a" title="Maffucci S.p.A."></div><div style="flex:1;background:#64748b" title="Serre Globali"></div>
      </div>
      <small>🌿 Maffucci S.p.A. ${s.market} · 🏢 ${s.president ? 'piccoli vivai' : 'Serre Globali'} ${100 - s.market}. ${s.president ? 'Serre Globali ora è del Maffucci: niente più attacchi.' : 'Ogni Domenica Serre Globali attacca; una settimana in quota e i Dudu contenti riprendono mercato.'}${gs.hasEpochRule?.('gruppo') ? ' 🏙️ Epoca del Gruppo: campagne ×1,5, attacchi più forti.' : ''}${gs.hasEpochRule?.('mercato') ? ' 📊 Epoca del Mercato: campagne a metà prezzo, attacchi più forti.' : ''}</small>
      ${s.attack ? `<br><small>Ultima Domenica: ${esc(s.attack)} (−${s.attackLoss}${s.marketGain ? `, +${s.marketGain}` : ''})</small>` : ''}
      ${camps}
    </div>`;
}

export function spaViewHtml(gs) {
  const s = gs.getSpaStatus?.();
  if (!s) return '<div class="maffucci-line">📈 Maffucci S.p.A. nasce dal grado 🔱 XXI, da Il Maffucci.</div><button type="button" class="btn-secondary" data-action="close">Chiudi</button>';
  const foot = '<small class="capo-legend">ℹ️ È un gioco: MAFF, i prezzi e i dividendi sono inventati. Wall Street e l’S&amp;P 500 sono solo lo sfondo.</small>';
  if (!s.listed) {
    const b = s.bell;
    return `<div class="maffucci-line">🏢 Maffucci S.p.A. è pronta: manca solo la quotazione. A Wall Street, a New York, si entra in Borsa suonando la campanella.</div>
      <div class="morning-subcard">🔔 <strong>La campanella di Wall Street</strong><br><small>Volo per New York, la cerimonia e il ritorno: mezza giornata. Si suona una volta sola.</small>
        <button type="button" class="stake-btn active" data-action="spa-bell" style="width:100%;margin-top:6px" ${b?.can ? '' : 'disabled'}>✈️ Vola a New York · ${formatNum(b?.price || 0)} €</button>
        ${b && !b.can ? `<small>Per ora ${esc(b.why)}.</small>` : ''}</div>
      ${foot}
      <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
  }
  const t = s.trade;
  const pres = s.president ? `<div class="morning-subcard" style="border:1px solid #facc15">🏙️ <strong>Presidente di Maffucci S.p.A.</strong>: MAFF è nell’S&amp;P 500 e Serre Globali è del Maffucci. Dividendo della Domenica ×${s.president.dividendMult} e +${s.president.passivePct}% di bonus passivo per sempre.</div>` : '';
  const arrow = s.change > 0 ? '▲' : s.change < 0 ? '▼' : '■';
  const tone = s.change > 0 ? '#22c55e' : s.change < 0 ? '#ef4444' : '#94a3b8';
  return `${pres}<div class="morning-subcard spa-quote">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
        <strong style="font-size:1.15em">📈 ${esc(s.ticker)} · Maffucci S.p.A.</strong>
        <span style="font-size:1.35em;font-weight:800">${pts(s.price)} <small style="color:${tone}">${arrow} ${s.change > 0 ? '+' : ''}${pts(s.change)}%</small></span>
      </div>
      ${chartHtml(s.history)}
      <small>📰 ${esc(s.news || 'Wall Street apre tranquilla.')}</small>
    </div>
    <div class="morning-subcard">
      <strong>🤝 Chi ha Maffucci S.p.A.</strong>
      <div class="maffucci-bar" style="display:flex;overflow:hidden"><div style="width:${s.shares}%;background:#facc15"></div><div style="width:${s.coop}%;background:#22c55e"></div><div style="flex:1;background:#475569"></div>${s.takeover?.sg ? `<div style="width:${s.takeover.sg}%;background:#dc2626"></div>` : ''}</div>
      <small>🟨 Il Berò ${s.shares}% · 🟩 Cooperativa dei Dudu ${s.coop}% · ⬜ mercato ${t.market}%${s.takeover?.sg ? ` · 🟥 Serre Globali ${s.takeover.sg}%` : ''}</small>
      ${takeoverHtml(s.takeover)}
      <div class="sort-row" style="grid-template-columns:1fr 1fr;margin-top:6px">
        <button type="button" class="stake-btn active" data-action="spa-buy" ${t.canBuy ? '' : 'disabled'}>📈 Compra 1%<br><small>${formatNum(t.buyCost)} €</small></button>
        <button type="button" class="stake-btn" data-action="spa-sell" ${t.canSell ? '' : 'disabled'}>📉 Vendi 1%<br><small>${formatNum(t.sellGain)} €</small></button>
      </div>
      <small>${t.traded ? '✔️ Operazione di oggi fatta: la prossima domani.' : `Un’operazione al giorno, commissione del ${s.fee}% compresa. Il prezzo cambia a ogni nuovo giorno.`}${!t.canBuy && !t.traded && t.whyBuy ? ` Comprare: ${esc(t.whyBuy)}.` : ''}</small>
    </div>
    <div class="morning-subcard">💶 <strong>Dividendo della Domenica</strong>: ${formatNum(s.dividend)} € se la settimana della Serra chiude in quota.<br>
      <small>Più quote hai e più sale MAFF, più è alto. Settimane in quota di fila: ${s.okStreak} · dividendi incassati: ${s.dividends}.${gs.hasEpochRule?.('borsa') ? ' 🔔 Epoca della Borsa: dividendi ×1,5.' : ''}${s.coopDiv ? ` 🤝 Anche la Cooperativa incassa il suo: Morale dei Dudu +${gs.hasEpochRule?.('soci') ? 6 : 3}.` : ''}</small></div>
    ${s.assembly ? `<div class="morning-subcard">🪑 <strong>Assemblea dei soci</strong><br><small>${s.assembly.done ? 'Tenuta questa settimana: la prossima dalla settimana dopo.' : s.assembly.here ? 'Sei al Maffucci: la sala dei soci è nella Sede della S.p.A., al tavolo lungo.' : s.assembly.remote ? 'Oggi non puoi andare al Maffucci: tienila in videochiamata.' : 'Una a settimana, nella sala dei soci della Sede, al Maffucci.'}</small>
        ${s.assembly.can ? `<button type="button" class="stake-btn active" data-action="spa-assembly" data-id="${s.assembly.here ? 'here' : 'remote'}" style="width:100%;margin-top:6px">${s.assembly.here ? '🪑 Apri l’assemblea' : '📱 Assemblea in videochiamata'}</button>` : s.assembly.done ? '' : `<small>Per ora ${esc(s.assembly.why)}.</small>`}</div>` : ''}
    ${marketHtml(gs, s)}
    <small class="capo-legend">📊 MAFF sale con le settimane in quota di fila e con i Dudu contenti${s.market != null ? ' e con la quota di mercato' : ''}, e scende quando la Serra va male.</small>
    ${gs.isMoonOpen?.() ? '<button type="button" class="btn-secondary" data-action="open-moon">🚀 Apri la classifica dei più ricchi</button>' : ''}
    ${gs.devMode ? '<button type="button" class="btn-secondary" data-action="dev-spa-day">🧪 Simula un giorno di Borsa</button>' : ''}
    ${foot}
    <button type="button" class="btn-secondary" data-action="close">Chiudi</button>`;
}

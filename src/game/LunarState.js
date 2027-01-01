// 🌕 Maffucci Lunare (v6.4.0): la classifica dei più ricchi del mondo (XXVI). Dalle Fasi dopo: missile, astronauti, Luna.
// Mescolato in GameState con Object.assign. Dati in LunarCatalog.js, progetto in docs/maffucci-lunare.md.
// `gameState.moon` = { bestRank, lastRank, heat, passWeek { w, n }, news, seen, parts, partWeek, siteSeen, brand, interviewWeek, first } (salvato, tenuto tra Prestigio e Ascensione).
import { formatNum } from './utils/MoneyFormat.js';
import { MOON_MIN_ASCENSION, RICH_LIST, RICH_RIVALS, RICH_SCANDALS, MISSILE, MISSILE_PARTS, RICH_INTERVIEW, RICH_FIRST, RICH_INTERVIEW_LINES } from './LunarCatalog.js';
import { ALL_EMPIRE_TRIALS } from './EmpireCatalog.js';
import { MAFF_STOCK } from './SpaCatalog.js';

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
function toRomanLocal(n) {
  return 'X'.repeat(Math.floor(n / 10)) + ROMAN[n % 10];
}

export function sanitizeMoon(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const heat = Number(src.heat);
  const pw = src.passWeek && typeof src.passWeek === 'object' ? src.passWeek : {};
  return {
    bestRank: Math.min(RICH_LIST.maxRank, int(src.bestRank)), // 0 = mai vista
    lastRank: Math.min(RICH_LIST.maxRank, int(src.lastRank)),
    heat: Number.isFinite(heat) && heat > 0 ? Math.max(RICH_LIST.heatMin, Math.min(10, heat)) : RICH_LIST.heatStart,
    passWeek: { w: Number.isFinite(Number(pw.w)) ? Math.floor(Number(pw.w)) : -1, n: int(pw.n) },
    news: typeof src.news === 'string' ? src.news.slice(0, 160) : '',
    seen: Boolean(src.seen),
    parts: Math.min(MISSILE_PARTS.length, int(src.parts)), // 🚀 pezzi del missile costruiti, in fila (v6.5.0)
    partWeek: Number.isFinite(Number(src.partWeek)) ? Math.floor(Number(src.partWeek)) : -1,
    siteSeen: Boolean(src.siteSeen),
    brand: int(src.brand), // 📰 interviste fatte: ognuna alza il valore del marchio (v6.6.0)
    interviewWeek: Number.isFinite(Number(src.interviewWeek)) ? Math.floor(Number(src.interviewWeek)) : -1,
    first: Boolean(src.first), // 🥇 il 1° posto raggiunto almeno una volta (titolo per sempre)
  };
}

export const moonMethods = {
  /** Dal grado XXVI, da Presidente di Maffucci S.p.A. */
  isMoonOpen() {
    return (this.ascensionLevel || 0) >= MOON_MIN_ASCENSION && Boolean(this.isSpaOpen?.()) && Boolean(this.isSpaPresident?.());
  },

  _moon() {
    if (!this.moon || typeof this.moon !== 'object') this.moon = sanitizeMoon(null);
    return this.moon;
  },

  /** Un'«unità» di patrimonio: segue la scala del grado. */
  _moonUnit() {
    return Math.max(1, this.getScaledPrice(RICH_LIST.unitBase));
  },

  /** 💰 Patrimonio del Berò: saldo, quote di MAFF e acquisti fatti (in unità e in euro). */
  getRichWorth() {
    const U = this._moonUnit();
    const s = this._spa?.();
    const liquid = Math.max(0, this.money || 0) / U;
    const price = s?.bellRung ? s.price : 0;
    const m = this._moon();
    const company = RICH_LIST.companyValue + (m.parts || 0) * MISSILE.companyValuePerPart + (m.brand || 0) * RICH_INTERVIEW.brandValue; // 🚀 pezzi del missile (v6.5.0) e 📰 marchio (v6.6.0)
    const stake = ((s?.shares || 0) / 100) * company * (price / MAFF_STOCK.start);
    const acq = this.empire?.acq || {};
    const assets = ALL_EMPIRE_TRIALS.reduce((t, a) => t + (acq[a.id]?.done ? a.price / RICH_LIST.unitBase : 0), 0);
    const total = liquid + stake + assets;
    return { units: { liquid, stake, assets, total }, euro: { liquid: liquid * U, stake: stake * U, assets: assets * U, total: total * U } };
  },

  _richRankFor(units) {
    const L = RICH_LIST;
    const heat = this._moon().heat;
    if (units <= 0) return L.maxRank;
    return Math.max(1, Math.min(L.maxRank, Math.ceil(Math.pow((L.top * heat) / units, 1 / L.alpha))));
  },

  /** Patrimonio (in euro) di chi sta al posto p. */
  _richWorthAt(p) {
    const L = RICH_LIST;
    return L.top * this._moon().heat * Math.pow(Math.max(1, p), -L.alpha) * this._moonUnit();
  },

  /** Posizione di adesso; se migliora la migliore: sorpassi, 👔 (con il tetto della settimana) e capitoli. */
  _moonRankSync({ quiet = false } = {}) {
    if (!this.isMoonOpen()) return 0;
    const L = RICH_LIST;
    const m = this._moon();
    const rank = this._richRankFor(this.getRichWorth().units.total);
    m.lastRank = rank;
    if (!m.bestRank) {
      m.bestRank = rank;
      return rank;
    }
    if (rank >= m.bestRank) return rank;
    const old = m.bestRank;
    let passes = 0;
    for (let p = rank; p < old; p++) if (p <= RICH_RIVALS.length) passes++;
    passes += L.milestones.filter((x) => old > x && rank <= x).length;
    m.bestRank = rank;
    const w = this.capo?.weekIndex || 0;
    if (m.passWeek.w !== w) m.passWeek = { w, n: 0 };
    const per = L.passInfluence + (this._epochRule?.('copertina')?.passInfluenceExtra || 0);
    const inf = Math.max(0, Math.min(passes * per, L.passWeekMax * per - m.passWeek.n));
    if (inf && this.capo) {
      this.capo.influence = (this.capo.influence || 0) + inf;
      m.passWeek.n += inf;
    }
    if (!quiet) {
      const who = rank <= RICH_RIVALS.length ? RICH_RIVALS[rank - 1] : null;
      this.notify(`💰 Classifica dei più ricchi: il Berò sale al ${formatNum(rank)}° posto${who ? `, davanti a ${who.icon} ${who.name}` : ''}${inf ? ` · +${inf} 👔` : ''}.`, 'win');
    }
    if (rank === 1 && !m.first) this._moonFirst();
    this._checkEmpireChapter?.();
    return rank;
  },

  /** 🥇 La prima volta al 1° posto (v6.6.0): titolo per sempre e la scena. */
  _moonFirst() {
    const m = this._moon();
    m.first = true;
    if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
    if (!this.vipTitles.includes(RICH_FIRST.titleId)) this.vipTitles.push(RICH_FIRST.titleId);
    this.activeVipTitle = RICH_FIRST.titleId;
    this._logProgress?.('richFirst');
    this._emit('sound', 'champions');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'richFirst',
      icon: '🥇',
      title: 'L’uomo più ricco del mondo',
      text: 'Alle sette di mattina squilla il telefono, e il Berò non risponde: dorme. Alle undici lo sveglia la Friggitora con il giornale in mano. In prima pagina c’è lui, primo nella classifica dei più ricchi del mondo, davanti al Sultano dei Parcheggi. «Adesso almeno ti fai la barba», dice lei, e gli prepara la colazione come tutte le mattine. Titolo 🥇 L’uomo più ricco del mondo, per sempre.',
    });
  },

  /** 📰 Intervista in copertina (dal XXVIII): una a settimana dall'app, mai al mattino. */
  _interviewStatus() {
    if (!this.isMoonOpen() || (this.ascensionLevel || 0) < RICH_INTERVIEW.minAscension) return null;
    const m = this._moon();
    const done = m.interviewWeek === (this.capo?.weekIndex || 0);
    const euro = this.getScaledPrice(RICH_INTERVIEW.euro);
    let why = '';
    if (done) why = 'l’intervista di questa settimana l’hai già fatta';
    else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if ((this.money || 0) < euro) why = `servono ${formatNum(euro)} €`;
    return { done, euro, minutes: RICH_INTERVIEW.minutes, brand: m.brand || 0, value: RICH_INTERVIEW.brandValue, can: !why, why };
  },

  giveRichInterview() {
    const st = this._interviewStatus();
    if (!st) return { ok: false, message: 'Le interviste arrivano dal grado XXVIII.' };
    if (!st.can) return { ok: false, message: `Per ora no: ${st.why}.` };
    const m = this._moon();
    this.money -= st.euro;
    m.brand = (m.brand || 0) + 1;
    m.interviewWeek = this.capo?.weekIndex || 0;
    this.advanceClock?.(st.minutes);
    this.trackEmpire?.('interview');
    const line = RICH_INTERVIEW_LINES[(m.brand - 1) % RICH_INTERVIEW_LINES.length];
    m.news = `📰 Intervista in copertina: ${line}`;
    this._emit('sound', 'win');
    this.notify(`📰 Intervista in copertina: ${line} Il marchio Maffucci vale di più.`, 'win');
    this._moonRankSync();
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Nuovo giorno: con una missione sulla classifica, uno scandalo fa scendere i rivali; poi la posizione. */
  _moonNewDay() {
    if (!this.isMoonOpen()) return;
    const L = RICH_LIST;
    const m = this._moon();
    if (this.questNeeds?.('moon_rank')) {
      m.heat = Math.max(L.heatMin, m.heat * (1 - L.questHeatDay * (this._epochRule?.('paperoni')?.scandalMult || 1)));
      const ahead = Math.max(1, Math.min(RICH_RIVALS.length, (m.lastRank || L.maxRank) - 1));
      const r = RICH_RIVALS[ahead - 1];
      m.news = RICH_SCANDALS[Math.floor(Math.random() * RICH_SCANDALS.length)].replace('{n}', `${r.icon} ${r.name}`);
    }
    this._moonRankSync();
  },

  /** Bilancio della Domenica (da _capoCloseWeek): i rivali crescono un poco. */
  _moonCloseWeek() {
    if (!this.isMoonOpen()) return;
    const m = this._moon();
    m.heat = Math.min(10, m.heat * (1 + RICH_LIST.weekGrowth * (this._epochRule?.('copertina')?.rivalGrowthMult || 1) * (this._epochRule?.('paperoni')?.rivalGrowthMult || 1)));
    this._moonRankSync();
  },

  /** Righe della classifica: i primi 3, chi hai davanti e dietro, e il Berò (gap = posti saltati). */
  _richListRows(rank) {
    const N = RICH_RIVALS.length;
    const last = Math.max(N + 1, rank);
    const show = [...new Set([1, 2, 3, rank - 2, rank - 1, rank, rank + 1, rank + 2])].filter((p) => p >= 1 && p <= last).sort((x, y) => x - y);
    const rows = [];
    let prev = 0;
    for (const pos of show) {
      // prima del Berò i rivali stanno al loro posto; dopo, scalano di uno; dal 21° in su non hanno un nome
      const idx = pos < rank ? pos - 1 : pos - 2;
      const me = pos === rank;
      if (!me && (idx < 0 || idx >= N)) continue;
      if (prev && pos > prev + 1) rows.push({ gap: true });
      prev = pos;
      if (me) rows.push({ pos, icon: '🌿', name: 'Il Berò', line: 'Presidente di Maffucci S.p.A.', worth: this.getRichWorth().euro.total, me: true });
      else rows.push({ pos, icon: RICH_RIVALS[idx].icon, name: RICH_RIVALS[idx].name, line: RICH_RIVALS[idx].line, worth: this._richWorthAt(pos), me: false });
    }
    return rows;
  },

  getMoonStatus() {
    if (!this.isMoonOpen()) return null;
    const rank = this._moonRankSync({ quiet: true }) || this._moon().lastRank;
    const m = this._moon();
    const w = this.getRichWorth();
    const next = rank > 1 ? this._richWorthAt(rank - 1) : 0;
    const wk = this.capo?.weekIndex || 0;
    const per = RICH_LIST.passInfluence + (this._epochRule?.('copertina')?.passInfluenceExtra || 0);
    return {
      rank,
      best: m.bestRank,
      worth: w.euro,
      toNext: next ? Math.max(0, next - w.euro.total) : 0,
      rows: this._richListRows(rank),
      news: m.news,
      passLeft: Math.max(0, RICH_LIST.passWeekMax * per - (m.passWeek.w === wk ? m.passWeek.n : 0)),
      missile: this._missileStatus(),
      interview: this._interviewStatus(),
      first: m.first,
    };
  },

  /** 🚀 Missile Maffucci (dal XXVII): stato del prossimo pezzo, «qui o in videochiamata» come l'assemblea. */
  _missileStatus() {
    if (!this.isMoonOpen() || (this.ascensionLevel || 0) < MISSILE.minAscension) return null;
    const m = this._moon();
    const built = m.parts || 0;
    const next = MISSILE_PARTS[built] || null;
    const done = m.partWeek === (this.capo?.weekIndex || 0);
    const here = Boolean(this.atMaffucci);
    const remote = !here && Boolean(this.isHouseboundByCrash?.() || this.isOnMedicalLeave?.() || !this.getMaffucciVehicles?.().length);
    const cost = next ? this._missilePartCost(next) : null;
    let why = '';
    if (!next) why = 'il Missile Maffucci è completo';
    else if ((this.ascensionLevel || 0) < next.minAscension) why = `il pezzo dopo si costruisce dal grado 🔱 ${toRomanLocal(next.minAscension)}`;
    else if (done) why = 'il pezzo di questa settimana l’hai già costruito';
    else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if (!here && !remote) why = 'vai alla base di lancio al Maffucci, accanto al parcheggio';
    else if ((this.money || 0) < cost.euro) why = `servono ${formatNum(cost.euro)} €`;
    else if ((this.capo?.medals || 0) < cost.medals) why = `servono ${cost.medals} 🎖️ Medaglie`;
    return { built, total: MISSILE_PARTS.length, next, cost, done, here, remote, can: !why, why, parts: MISSILE_PARTS.map((p, i) => ({ ...p, built: i < built })) };
  },

  _missilePartCost(part) {
    const r = this._epochRule?.('cantiere');
    return {
      euro: this.getScaledPrice(part.euro),
      medals: Math.max(1, Math.ceil(part.medals * (r?.partMedalsMult || 1))),
      minutes: (r?.partExtraMinutes || 0),
    };
  },

  buildMissilePart({ remote = false } = {}) {
    const st = this._missileStatus();
    if (!st) return { ok: false, message: 'Il Missile Maffucci si costruisce dal grado XXVII.' };
    if (!st.can || (remote && !st.remote) || (!remote && !st.here)) return { ok: false, message: `Per ora no: ${st.why || 'non si può'}.` };
    const m = this._moon();
    const part = st.next;
    this.money -= st.cost.euro;
    this.capo.medals -= st.cost.medals;
    m.parts = (m.parts || 0) + 1;
    m.partWeek = this.capo?.weekIndex || 0;
    this.advanceClock?.((remote ? MISSILE.remoteMinutes : MISSILE.minutes) + st.cost.minutes);
    this._emit('sound', 'win');
    this.notify(`🚀 ${part.icon} ${part.name}${remote ? ' (in videochiamata col cantiere)' : ''}: ${part.line} Missile Maffucci ${m.parts}/${MISSILE_PARTS.length}.`, 'win');
    this._moonRankSync();
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** 3D: entrando nella base di lancio al Maffucci. */
  enterLunarBase() {
    if (!this._missileStatus()) return;
    const m = this._moon();
    m.siteSeen = true;
    this.trackEmpire?.('moonSite');
    this._saveLocal?.();
  },

  /** 🧪 Dev: un pezzo del missile subito (non costa, ignora la settimana). */
  devMissilePart() {
    if (!this._missileStatus()) return { ok: false, message: 'Il Missile Maffucci si costruisce dal grado XXVII.' };
    const m = this._moon();
    if (m.parts >= MISSILE_PARTS.length) return { ok: false, message: 'Il missile è completo.' };
    m.parts += 1;
    this._moonRankSync({ quiet: true });
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Apertura dell'app 🚀 Luna. */
  enterMoonApp() {
    if (!this.isMoonOpen()) return;
    const m = this._moon();
    m.seen = true;
    this.trackEmpire?.('richSeen');
    this._saveLocal?.();
  },

  /** 🧪 Dev: una settimana della classifica (i rivali crescono). */
  devMoonWeek() {
    if (!this.isMoonOpen()) return { ok: false, message: 'La classifica si apre dal grado XXVI, da Presidente di Maffucci S.p.A.' };
    this._moonCloseWeek();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },
};

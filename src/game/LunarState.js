// 🌕 Maffucci Lunare (v6.4.0): la classifica dei più ricchi del mondo (XXVI). Dalle Fasi dopo: missile, astronauti, Luna.
// Mescolato in GameState con Object.assign. Dati in LunarCatalog.js, progetto in docs/maffucci-lunare.md.
// `gameState.moon` = { bestRank, lastRank, heat, passWeek { w, n }, news, seen, parts, partWeek, siteSeen, brand, interviewWeek, first, crew, astro, trainDay, lvWeek, centerSeen, finale, tripDay, trips } (salvato, tenuto tra Prestigio e Ascensione).
import { formatNum } from './utils/MoneyFormat.js';
import { MOON_MIN_ASCENSION, RICH_LIST, RICH_RIVALS, RICH_SCANDALS, MISSILE, MISSILE_PARTS, RICH_INTERVIEW, RICH_FIRST, RICH_INTERVIEW_LINES, ASTRO, ASTRO_DRILLS, MOON_FINALE, MOON_TRIP } from './LunarCatalog.js';
import { duduName } from './CapoCatalog.js';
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
    // 🧑‍🚀 astronauti (v6.7.0): crew = i 2 Dudu scelti (Dudu Uno c'è sempre), astro = { numero: livello }
    crew: Array.isArray(src.crew) ? [...new Set(src.crew.map((n) => Math.floor(Number(n) || 0)).filter((n) => n > 1))].slice(0, 2) : [],
    astro: src.astro && typeof src.astro === 'object' ? Object.fromEntries(Object.entries(src.astro).map(([k, v]) => [String(Math.floor(Number(k) || 0)), Math.min(ASTRO.maxLevel, int(v))]).filter(([k]) => Number(k) > 0)) : {},
    trainDay: Number.isFinite(Number(src.trainDay)) ? Math.floor(Number(src.trainDay)) : -1,
    lvWeek: { w: Number.isFinite(Number(src.lvWeek?.w)) ? Math.floor(Number(src.lvWeek.w)) : -1, n: int(src.lvWeek?.n) },
    centerSeen: Boolean(src.centerSeen),
    finale: Boolean(src.finale), // 🌕 il Missile Maffucci è partito (v6.8.0)
    tripDay: Number.isFinite(Number(src.tripDay)) ? Math.floor(Number(src.tripDay)) : -1,
    trips: int(src.trips),
    tripWeek: { w: int(src.tripWeek?.w), n: int(src.tripWeek?.n) },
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
    this._moonRankSync({ quiet: true });
    let cover = 0;
    if (m.bestRank === 1 && (this.ascensionLevel || 0) >= ASTRO.minAscension && this.capo) {
      cover = ASTRO.coverInfluence; // 🥇 da primo in classifica la copertina vale anche Influenza (v6.7.0)
      this.capo.influence = (this.capo.influence || 0) + cover;
    }
    this.notify(`📰 Intervista in copertina: ${line} Il marchio Maffucci vale di più.${cover ? ` Da primo in classifica: +${cover} 👔.` : ''}`, 'win');
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** 🌕 Finale (da buyEmpireAcquisition, arc 'moon'): titolo, bonus e il via al lancio. La scena arriva sulla Luna. */
  _moonFinale() {
    const m = this._moon();
    m.finale = true;
    m.tripDay = this.dayNumber || 0; // la prima gita, oggi, è il lancio del finale
    if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
    if (!this.vipTitles.includes(MOON_FINALE.titleId)) this.vipTitles.push(MOON_FINALE.titleId);
    this.activeVipTitle = MOON_FINALE.titleId;
    m.news = '🚀 Il Missile Maffucci è partito dalla Versilia.';
    this._logProgress?.('moonFinale');
    this._emit('moonLaunch', { finale: true });
  },

  /** 🌕 Bonus passivo del finale, fuori dal tetto (in getPassiveBonusPct). */
  getMoonFinalePassivePct() {
    return this._moon?.().finale ? MOON_FINALE.passivePct : 0;
  },

  isMoonFinaleDone() {
    return Boolean(this.moon?.finale);
  },

  /** 🌕 Gita sulla Luna (dopo il finale): una al giorno, partenza entro le 18:00, +3 ore. */
  _moonTripStatus() {
    const m = this._moon();
    if (!m.finale) return null;
    let why = '';
    if (this.onMoon) why = 'sei già sulla Luna';
    else if (m.tripDay === (this.dayNumber || 0)) why = 'la gita di oggi l’hai già fatta: il Missile Maffucci riparte domani';
    else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if (this.isJuventusMatchActive?.()) why = 'gioca la Juve';
    else if ((this.currentMinutes || 0) > MOON_TRIP.lastDeparture) why = 'l’ultimo lancio è alle 18:00';
    return { can: !why, why, minutes: MOON_TRIP.minutes * (this._epochRule?.('gita')?.tripMinutesMult || 1), trips: m.trips || 0 };
  },

  startMoonTrip() {
    const st = this._moonTripStatus();
    if (!st) return { ok: false, message: 'Prima il Missile Maffucci deve partire la prima volta (grado XXX).' };
    if (!st.can) return { ok: false, message: `Per ora no: ${st.why}.` };
    const m = this._moon();
    m.tripDay = this.dayNumber || 0;
    this.advanceClock?.(st.minutes);
    this._saveLocal?.();
    this._emit('moonLaunch', { finale: false });
    return { ok: true };
  },

  /** Atterraggio (da main.js, dopo la sequenza del lancio). Sulla Luna niente Babbo, INPS né eventi: come al Maffucci. */
  landOnMoon({ finale = false } = {}) {
    const m = this._moon();
    this.onMoon = true;
    this.atMaffucci = true;
    m.trips = (m.trips || 0) + 1;
    // 🛸 regola «La Gita»: +1 👔 a gita, fino a 2 a settimana
    const gita = !finale && this._epochRule?.('gita');
    let gitaInf = 0;
    if (gita && this.capo) {
      const w = this.capo.weekIndex || 0;
      if (!m.tripWeek || m.tripWeek.w !== w) m.tripWeek = { w, n: 0 };
      gitaInf = Math.max(0, Math.min(gita.tripInfluence, gita.tripWeekMax - m.tripWeek.n));
      this.capo.influence = (this.capo.influence || 0) + gitaInf;
      m.tripWeek.n += gitaInf;
    }
    this._emit('sound', finale ? 'champions' : 'win');
    if (finale) {
      this._emit('confetti');
      this._lifeEvent?.({
        kind: 'moonFinale',
        icon: '🌕',
        title: 'Il Berò sulla Luna',
        text: `Il portellone si apre sul Mare della Tranquillità. Silenzio, polvere grigia, e in alto la Terra, blu e piccola: da qualche parte, lì sopra, c’è la Versilia. ${duduName(1)} pianta la bandiera del Maffucci, gli altri due astronauti il primo geranio lunare, sotto una cupola di vetro. In Cucina, a casa, la Friggitora guarda il lancio in TV con la vestaglia buona, e quando il Berò saluta la telecamera alza il mestolo. Il Berò fa un salto, poi un altro, più alto: «Qui il Babbo non arriva.» Titolo ${MOON_FINALE.label} e +${MOON_FINALE.passivePct}% di bonus passivo per sempre. Da domani, una gita sulla Luna al giorno dalla rampa del Maffucci.`,
      });
    } else {
      this.notify(`🌕 Sulla Luna: salti lunghi e niente Babbo.${gitaInf ? ` La Gita: +${gitaInf} 👔.` : ''} Per tornare, la capsula del Missile Maffucci.`, 'info');
    }
    this._saveLocal?.();
    this._emit('stateChange');
  },

  /** 🧪 Dev: lancio e Luna subito, senza contare la gita. */
  devMoonLaunch() {
    if (this.onMoon) return { ok: false, message: 'Sei già sulla Luna.' };
    this._emit('moonLaunch', { finale: false });
    return { ok: true };
  },

  leaveMoon() {
    if (!this.onMoon) return { ok: false };
    this.onMoon = false;
    this.atMaffucci = true; // la capsula atterra sul piazzale della base di lancio
    this.notify('🚀 La capsula rientra al Maffucci, sul piazzale della base di lancio. Il Missile Maffucci torna sulla rampa, pronto per la prossima gita.', 'info');
    this._emit('stateChange');
    return { ok: true };
  },

  /** 🧑‍🚀 Equipaggio e addestramento (dal XXIX). */
  _astroStatus() {
    if (!this.isMoonOpen() || (this.ascensionLevel || 0) < ASTRO.minAscension) return null;
    const m = this._moon();
    const dudus = this.capo?.dudus || [];
    const has = (n) => dudus.some((d) => d.n === n);
    m.crew = m.crew.filter((n) => has(n));
    const nums = [1, ...m.crew].filter((n) => n === 1 || has(n));
    const lv = (n) => m.astro[String(n)] || 0;
    const crew = nums.map((n) => ({ n, name: duduName(n), level: lv(n) }));
    const full = crew.length >= ASTRO.crewSize;
    const minLevel = full ? Math.min(...crew.map((x) => x.level)) : 0;
    const next = full ? crew.filter((x) => x.level < ASTRO.maxLevel).sort((a, b) => a.level - b.level)[0] || null : null;
    const rule = this._epochRule?.('addestramento');
    const step = rule?.trainLevels || 1;
    const mult = rule?.trainMinutesMult || 1;
    const done = m.trainDay === (this.dayNumber || 0);
    const here = Boolean(this.atMaffucci) && !this.onMoon;
    const remote = !here && Boolean(this.isHouseboundByCrash?.() || this.isOnMedicalLeave?.() || !this.getMaffucciVehicles?.().length);
    let why = '';
    if (!full) why = 'prima scegli l’equipaggio';
    else if (!next) why = 'gli astronauti sono tutti al livello massimo';
    else if (done) why = 'l’addestramento di oggi è fatto: il prossimo domani';
    else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if (!here && !remote) why = 'vai al centro di addestramento alla base di lancio al Maffucci';
    const candidates = dudus.filter((d) => d.n !== 1).map((d) => ({ n: d.n, name: duduName(d.n), level: lv(d.n), picked: m.crew.includes(d.n) }));
    return {
      crew, full, minLevel, next, step, done, here, remote, can: !why, why,
      minutes: (here ? ASTRO.minutes : ASTRO.remoteMinutes) * mult,
      maxLevel: ASTRO.maxLevel,
      candidates,
      bonusPct: this.getAstroProdPct(),
    };
  },

  /** +1% di piante a livello degli astronauti in equipaggio (solo con `levels`, fuori dalla quota). */
  getAstroProdPct() {
    if (!this.isMoonOpen?.() || (this.ascensionLevel || 0) < ASTRO.minAscension) return 0;
    const m = this._moon();
    return [1, ...m.crew].reduce((t, n) => t + (m.astro[String(n)] || 0), 0) * ASTRO.prodPerLevel;
  },

  /** Sceglie o toglie un Dudu dall'equipaggio (Dudu Uno c'è sempre). I livelli restano al Dudu. */
  setAstroCrew(n) {
    const st = this._astroStatus();
    if (!st) return { ok: false, message: 'Gli astronauti arrivano dal grado XXIX.' };
    const m = this._moon();
    const k = Math.floor(Number(n) || 0);
    if (k <= 1 || !(this.capo?.dudus || []).some((d) => d.n === k)) return { ok: false };
    if (m.crew.includes(k)) m.crew = m.crew.filter((x) => x !== k);
    else if (m.crew.length >= ASTRO.crewSize - 1) return { ok: false, message: 'L’equipaggio è già al completo: togli prima qualcuno.' };
    else {
      m.crew.push(k);
      if (m.crew.length === ASTRO.crewSize - 1) {
        this.trackEmpire?.('crew');
        this.notify(`🧑‍🚀 Equipaggio del Missile Maffucci: ${[1, ...m.crew].map((x) => duduName(x)).join(', ')}.`, 'win');
      }
    }
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  trainAstronaut({ remote = false } = {}) {
    const st = this._astroStatus();
    if (!st) return { ok: false, message: 'Gli astronauti arrivano dal grado XXIX.' };
    if (!st.can || (remote && !st.remote) || (!remote && !st.here)) return { ok: false, message: `Per ora no: ${st.why || 'non si può'}.` };
    const m = this._moon();
    const who = st.next;
    const before = m.astro[String(who.n)] || 0;
    const after = Math.min(ASTRO.maxLevel, before + st.step);
    m.astro[String(who.n)] = after;
    m.trainDay = this.dayNumber || 0;
    this.advanceClock?.(st.minutes);
    this.trackEmpire?.('train');
    const w = this.capo?.weekIndex || 0;
    if (m.lvWeek.w !== w) m.lvWeek = { w, n: 0 };
    const inf = Math.max(0, Math.min((after - before) * ASTRO.levelInfluence, ASTRO.levelWeekMax - m.lvWeek.n));
    if (inf && this.capo) {
      this.capo.influence = (this.capo.influence || 0) + inf;
      m.lvWeek.n += inf;
    }
    const drill = ASTRO_DRILLS[Math.floor(Math.random() * ASTRO_DRILLS.length)].replace('{n}', who.name);
    this._emit('sound', 'win');
    this.notify(`${drill}${remote ? ' (in videochiamata)' : ''} ${who.name} sale al livello ${after}.${inf ? ` +${inf} 👔` : ''}`, 'win');
    this._checkEmpireChapter?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** 3D: entrando nel centro di addestramento. */
  enterAstroCenter() {
    if (!this._astroStatus()) return;
    this._moon().centerSeen = true;
    this.trackEmpire?.('astroSite');
    this._saveLocal?.();
  },

  /** 🧪 Dev: una sessione subito (ignora il giorno e il posto). */
  devAstroTrain() {
    const st = this._astroStatus();
    if (!st?.next) return { ok: false, message: st ? st.why : 'Gli astronauti arrivano dal grado XXIX.' };
    const m = this._moon();
    m.astro[String(st.next.n)] = Math.min(ASTRO.maxLevel, (m.astro[String(st.next.n)] || 0) + st.step);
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
      astro: this._astroStatus(),
      trip: this._moonTripStatus(),
      finale: m.finale,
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
    const here = Boolean(this.atMaffucci) && !this.onMoon;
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
      euro: this.getScaledPrice(part.euro) * (this._epochRule?.('luna')?.partEuroMult || 1),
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

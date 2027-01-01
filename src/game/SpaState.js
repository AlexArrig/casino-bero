// 📈 Maffucci S.p.A. (v5.128.0): il titolo MAFF, la campanella di Wall Street, quote e dividendi.
// Mescolato in GameState con Object.assign. Dati in SpaCatalog.js, progetto in docs/maffucci-spa.md.
// `gameState.spa` = { bellRung, bellDay, price, history[], shares, okStreak, hqSeen, news } (salvato, tenuto tra
// Prestigio e Ascensione). Un'operazione al giorno in todayFlags.spaTrade. Il prezzo cambia solo a nuovo giorno.
import { formatNum } from './utils/MoneyFormat.js';
import { MAFF_STOCK, SPA_BELL, SPA_NEWS, SPA_MIN_ASCENSION, SPA_COOP_DIV, SPA_ASSEMBLY } from './SpaCatalog.js';
import { duduName } from './CapoCatalog.js';

const round1 = (v) => Math.round(v * 10) / 10;

export function sanitizeSpa(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const price = Number(src.price);
  const bellRung = Boolean(src.bellRung);
  const history = Array.isArray(src.history) ? src.history.map(Number).filter((v) => Number.isFinite(v) && v > 0).slice(-MAFF_STOCK.historyDays) : [];
  return {
    bellRung,
    bellDay: int(src.bellDay),
    price: Number.isFinite(price) && price > 0 ? round1(Math.max(MAFF_STOCK.floor, price)) : MAFF_STOCK.start,
    history: history.length ? history : [MAFF_STOCK.start],
    shares: bellRung ? Math.max(MAFF_STOCK.minShares, Math.min(100 - MAFF_STOCK.coopShares, int(src.shares))) : MAFF_STOCK.beroStart,
    okStreak: Math.min(MAFF_STOCK.weekMax, int(src.okStreak)),
    hqSeen: Boolean(src.hqSeen),
    news: typeof src.news === 'string' ? src.news.slice(0, 120) : '',
    dividends: int(src.dividends),
    assemblyWeek: Number.isFinite(Number(src.assemblyWeek)) ? Math.floor(Number(src.assemblyWeek)) : -1, // 🪑 v6.0.0
  };
}

export const spaMethods = {
  /** Dal grado XXI, da Il Maffucci (come l'Impero e la Ribellione). */
  isSpaOpen() {
    return (this.ascensionLevel || 0) >= SPA_MIN_ASCENSION && Boolean(this.isCapoActive?.()) && Boolean(this.isCapoKing?.());
  },

  _spa() {
    if (!this.spa || typeof this.spa !== 'object') this.spa = sanitizeSpa(null);
    return this.spa;
  },

  /** MAFF è in Borsa (dopo la campanella). */
  isSpaListed() {
    return this.isSpaOpen() && this._spa().bellRung;
  },

  _spaRule(key, fallback = 1) {
    return this._epochRule?.('borsa')?.[key] ?? fallback;
  },

  /** Commissione di compra e vendita (doppia nell’Epoca dei Soci). */
  _spaFee() {
    return MAFF_STOCK.fee * (this._epochRule?.('soci')?.feeMult || 1);
  },

  /** Valore giusto del titolo: settimane in quota di fila e Morale dei Dudu. */
  _spaFairValue() {
    const S = MAFF_STOCK;
    const s = this._spa();
    let fair = S.start * (1 + S.weekStep * Math.min(S.weekMax, s.okStreak));
    const morale = this.isRebellionOpen?.() ? this.getDuduMorale() : 60;
    if (morale >= S.moraleHigh) fair *= S.moraleHighMult;
    else if (morale < S.moraleLow) fair *= S.moraleLowMult;
    return fair;
  },

  /** Prezzo chiesto da una missione (0 se nessuna). */
  _spaQuestPrice() {
    const cur = this.getEmpireCurrentAcquisition?.();
    if (!cur || this.isEmpireAcquired?.(cur.id)) return 0;
    const st = this.empire?.acq?.[cur.id];
    const ch = cur.chapters.find((c) => c.num === (st?.ch || 1));
    const req = ch?.reqs.find((r) => r.kind === 'spaPrice');
    return req && this._spa().price < req.n ? req.n : 0;
  },

  /** Nuovo giorno: il prezzo si avvicina al valore giusto, con un po' di rumore e un tetto. */
  _spaNewDay() {
    if (!this.isSpaListed()) return;
    const S = MAFF_STOCK;
    const s = this._spa();
    const prev = s.price;
    let fair = this._spaFairValue();
    const quest = this._spaQuestPrice();
    if (quest) fair = Math.max(fair, quest + S.questMargin);
    let pct = ((fair - prev) / prev) * S.pull + (Math.random() * 2 - 1) * S.noise * this._spaRule('noiseMult');
    if (quest) pct += S.questPush;
    const cap = S.dayCap * this._spaRule('dayCapMult');
    pct = Math.max(-cap, Math.min(cap, pct));
    s.price = round1(Math.max(S.floor, prev * (1 + pct)));
    s.history.push(s.price);
    if (s.history.length > S.historyDays) s.history = s.history.slice(-S.historyDays);
    const kind = s.price > prev * 1.005 ? 'up' : s.price < prev * 0.995 ? 'down' : 'flat';
    const list = SPA_NEWS[kind];
    s.news = list[Math.floor(Math.random() * list.length)];
  },

  /** Bilancio della Domenica (da _capoCloseWeek): settimane in quota di fila e dividendo. */
  _spaCloseWeek(ok) {
    if (!this.isSpaOpen()) return;
    const s = this._spa();
    s.okStreak = ok ? Math.min(MAFF_STOCK.weekMax, s.okStreak + 1) : 0;
    if (!ok || !s.bellRung) return;
    const div = this._spaDividend();
    if (div <= 0) return;
    this.money += div;
    this.totalWon += div;
    s.dividends += 1;
    this._emit('chipsChange', { chips: this.money, delta: div });
    this.trackEmpire?.('dividend');
    let coop = '';
    if ((this.ascensionLevel || 0) >= SPA_COOP_DIV.minAscension && this.isRebellionOpen?.()) {
      // 🤝 dal XXII anche la Cooperativa incassa il suo dividendo (v6.0.0)
      const gain = Math.round(SPA_COOP_DIV.morale * (this._epochRule?.('soci')?.coopMoraleMult || 1));
      this.rebellion.morale = Math.min(100, (this.rebellion.morale || 0) + gain);
      coop = ` · la Cooperativa dei Dudu incassa il suo, Morale +${gain}`;
    }
    this.notify(`💶 Dividendo di ${MAFF_STOCK.ticker}: la settimana è in quota e Maffucci S.p.A. paga i soci · +${formatNum(div)} €${coop}`, 'win');
  },

  _spaDividend() {
    const S = MAFF_STOCK;
    const s = this._spa();
    return Math.round(this.getScaledReward(S.dividendBase) * (s.shares / S.beroStart) * (s.price / S.start) * this._spaRule('dividendMult'));
  },

  _spaSharePrice() {
    return Math.max(1, Math.round(this.getScaledPrice(MAFF_STOCK.shareBase) * (this._spa().price / MAFF_STOCK.start)));
  },

  _spaBellStatus() {
    const s = this._spa();
    if (s.bellRung) return null;
    const price = this.getScaledPrice(SPA_BELL.flightBase);
    let why = '';
    if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if (this.isJuventusMatchActive?.()) why = 'c’è la Juve in TV';
    else if (this.isSleepyTime?.() || (this.currentMinutes || 0) > SPA_BELL.lastDepartureMin) why = 'è tardi: il volo per New York parte entro le 15:00';
    else if (!this.canAfford(price)) why = `ti servono ${formatNum(price)} € per il volo`;
    return { price, can: !why, why };
  },

  /** 🔔 Vola a New York e suona la campanella di Wall Street: MAFF è quotato (una volta sola). */
  ringSpaBell() {
    if (!this.isSpaOpen()) return { ok: false, message: 'Maffucci S.p.A. nasce dal grado XXI, da Il Maffucci.' };
    const b = this._spaBellStatus();
    if (!b) return { ok: false, message: 'La campanella l’hai già suonata: MAFF è in Borsa.' };
    if (!b.can) return { ok: false, message: `Per ora no: ${b.why}.` };
    const s = this._spa();
    this.money -= b.price;
    this._emit('chipsChange', { chips: this.money, delta: -b.price });
    s.bellRung = true;
    s.bellDay = this.dayNumber || 1;
    s.price = MAFF_STOCK.start;
    s.history = [MAFF_STOCK.start];
    s.shares = MAFF_STOCK.beroStart;
    s.news = 'MAFF debutta a Wall Street.';
    this.trackEmpire?.('bell');
    this.advanceClock?.(SPA_BELL.minutes);
    this._emit('sound', 'champions');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'spaBell',
      icon: '🔔',
      title: 'La campanella di Wall Street',
      text: `New York, nove e mezza del mattino. Il Berò, in giacca e coi capelli ancora schiacciati dal volo, sale sul palco della Borsa con ${duduName(1)} accanto. Dlin dlin dlin! Sul tabellone compare una sigla nuova: ${MAFF_STOCK.ticker}, 100 punti. Fuori, davanti al toro di Bowling Green, i Dudu si fanno una foto tutti insieme. Il Berò ha il ${MAFF_STOCK.beroStart}% di Maffucci S.p.A., la Cooperativa il ${MAFF_STOCK.coopShares}%, il resto è del mercato. Le quote si comprano dall’app 📈 Borsa.`,
    });
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  _spaTradeStatus() {
    const S = MAFF_STOCK;
    const s = this._spa();
    const traded = Boolean(this.todayFlags?.spaTrade);
    const unit = this._spaSharePrice();
    const buyCost = Math.round(unit * (1 + this._spaFee()));
    const sellGain = Math.round(unit * (1 - this._spaFee()));
    const market = Math.max(0, 100 - S.coopShares - s.shares);
    let whyBuy = '';
    if (!s.bellRung) whyBuy = 'prima suona la campanella di Wall Street';
    else if (traded) whyBuy = 'un’operazione al giorno: domani';
    else if (market <= 0) whyBuy = 'sul mercato non ci sono quote libere';
    else if (!this.canAfford(buyCost)) whyBuy = `ti servono ${formatNum(buyCost)} €`;
    let whySell = '';
    if (!s.bellRung) whySell = 'prima suona la campanella di Wall Street';
    else if (traded) whySell = 'un’operazione al giorno: domani';
    else if (s.shares <= S.minShares) whySell = `il ${S.minShares}% della quotazione resta del Berò: si vendono solo le quote comprate`;
    return { traded, unit, buyCost, sellGain, market, canBuy: !whyBuy, whyBuy, canSell: !whySell, whySell };
  },

  /** Compra una quota dell'1% (una operazione al giorno, commissione compresa). */
  buySpaShare() {
    if (!this.isSpaListed()) return { ok: false, message: 'Prima suona la campanella di Wall Street.' };
    const t = this._spaTradeStatus();
    if (!t.canBuy) return { ok: false, message: `Per ora no: ${t.whyBuy}.` };
    const s = this._spa();
    this.money -= t.buyCost;
    s.shares += 1;
    this.todayFlags.spaTrade = true;
    this._emit('chipsChange', { chips: this.money, delta: -t.buyCost });
    this.trackEmpire?.('spaBuy');
    this._emit('sound', 'win');
    this.notify(`📈 Comprata una quota di ${MAFF_STOCK.ticker}: ora il Berò ha il ${s.shares}% di Maffucci S.p.A. · −${formatNum(t.buyCost)} €`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Vendi una quota dell'1%. */
  sellSpaShare() {
    if (!this.isSpaListed()) return { ok: false, message: 'Prima suona la campanella di Wall Street.' };
    const t = this._spaTradeStatus();
    if (!t.canSell) return { ok: false, message: `Per ora no: ${t.whySell}.` };
    const s = this._spa();
    this.money += t.sellGain;
    s.shares -= 1;
    this.todayFlags.spaTrade = true;
    this._emit('chipsChange', { chips: this.money, delta: t.sellGain });
    this.notify(`📉 Venduta una quota di ${MAFF_STOCK.ticker}: il Berò ha il ${s.shares}% · +${formatNum(t.sellGain)} €`, 'info');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  getSpaStatus() {
    if (!this.isSpaOpen()) return null;
    const s = this._spa();
    const h = s.history;
    const prev = h.length > 1 ? h[h.length - 2] : s.price;
    const change = prev ? round1(((s.price - prev) / prev) * 100) : 0;
    return {
      ticker: MAFF_STOCK.ticker,
      listed: s.bellRung,
      bell: this._spaBellStatus(),
      price: s.price,
      change,
      history: h.slice(),
      shares: s.shares,
      coop: MAFF_STOCK.coopShares,
      news: s.news,
      okStreak: s.okStreak,
      dividend: s.bellRung ? this._spaDividend() : 0,
      dividends: s.dividends,
      trade: this._spaTradeStatus(),
      fee: Math.round(this._spaFee() * 100),
      coopDiv: (this.ascensionLevel || 0) >= SPA_COOP_DIV.minAscension,
      assembly: this._spaAssemblyStatus(),
      hqSeen: s.hqSeen,
    };
  },

  /** 🪑 Assemblea dei soci (dal XXII): una a settimana, nella Sede o da casa se oggi non si può viaggiare. */
  _spaAssemblyStatus() {
    if ((this.ascensionLevel || 0) < SPA_ASSEMBLY.minAscension || !this.isSpaListed()) return null;
    const done = this._spa().assemblyWeek === (this.capo?.weekIndex || 0);
    const here = Boolean(this.atMaffucci);
    const remote = !here && Boolean(this.isHouseboundByCrash?.() || this.isOnMedicalLeave?.() || !this.getMaffucciVehicles?.().length);
    let why = '';
    if (done) why = 'l’assemblea di questa settimana l’hai già tenuta';
    else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
    else if (!here && !remote) why = 'vai al Maffucci, nella sala dei soci della Sede';
    return { done, here, remote, can: !why, why };
  },

  holdSpaAssembly({ remote = false } = {}) {
    const a = this._spaAssemblyStatus();
    if (!a) return { ok: false, message: 'L’assemblea dei soci si tiene dal grado XXII, dopo la quotazione.' };
    if (!a.can || (remote && !a.remote) || (!remote && !a.here)) return { ok: false, message: `Per ora no: ${a.why || 'non si può'}.` };
    const s = this._spa();
    s.assemblyWeek = this.capo?.weekIndex || 0;
    if (this.isRebellionOpen?.()) this.rebellion.morale = Math.min(100, (this.rebellion.morale || 0) + SPA_ASSEMBLY.morale);
    this.trackEmpire?.('assembly');
    this.advanceClock?.(remote ? SPA_ASSEMBLY.remoteMinutes : SPA_ASSEMBLY.minutes);
    const line = SPA_ASSEMBLY.lines[(this.capo?.weekIndex || 0) % SPA_ASSEMBLY.lines.length];
    this._emit('sound', 'win');
    this.notify(`🪑 Assemblea dei soci${remote ? ' in videochiamata' : ''}: ${line} Morale dei Dudu +${SPA_ASSEMBLY.morale}.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Entrare nella Sede della S.p.A. (3D). */
  enterSpaHq() {
    if (!this.isSpaOpen()) return;
    const s = this._spa();
    if (!s.hqSeen) {
      s.hqSeen = true;
      this.notify(`🏢 La Sede di Maffucci S.p.A.: vetro, moquette e un tabellone enorme. ${duduName(1)} ha già messo una pianta in ogni angolo.`, 'info');
    }
    this.trackEmpire?.('hq');
    this._saveLocal?.();
    this._emit('stateChange');
  },

  /** 🧪 Dev: simula un giorno di Borsa. */
  devSpaDay() {
    if (!this.isSpaListed()) return { ok: false, message: 'Prima suona la campanella di Wall Street.' };
    this._spaNewDay();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },
};

// 📈 Maffucci S.p.A. (v5.128.0): il titolo MAFF, la campanella di Wall Street, quote e dividendi.
// Mescolato in GameState con Object.assign. Dati in SpaCatalog.js, progetto in docs/maffucci-spa.md.
// `gameState.spa` = { bellRung, bellDay, price, history[], shares, okStreak, hqSeen, news } (salvato, tenuto tra
// Prestigio e Ascensione). Un'operazione al giorno in todayFlags.spaTrade. Il prezzo cambia solo a nuovo giorno.
import { formatNum } from './utils/MoneyFormat.js';
import { MAFF_STOCK, SPA_BELL, SPA_NEWS, SPA_MIN_ASCENSION, SPA_COOP_DIV, SPA_ASSEMBLY, MARKET_SHARE, SPA_CAMPAIGNS, SG_ATTACKS, SPA_TAKEOVER, SPA_FINALE } from './SpaCatalog.js';
import { duduName } from './CapoCatalog.js';

const round1 = (v) => Math.round(v * 10) / 10;

export function sanitizeSpa(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const price = Number(src.price);
  const bellRung = Boolean(src.bellRung);
  // ⚔️ v6.2.0: dopo l'aumento di capitale del XXIV la Cooperativa e la base del Berò pesano meno; Serre Globali ha le sue quote
  const coop = src.coop == null ? MAFF_STOCK.coopShares : Math.max(1, Math.min(MAFF_STOCK.coopShares, int(src.coop)));
  const base = src.base == null ? MAFF_STOCK.minShares : Math.max(1, Math.min(MAFF_STOCK.minShares, int(src.base)));
  const sg = Math.min(SPA_TAKEOVER.sgMax, int(src.sg));
  const history = Array.isArray(src.history) ? src.history.map(Number).filter((v) => Number.isFinite(v) && v > 0).slice(-MAFF_STOCK.historyDays) : [];
  return {
    bellRung,
    bellDay: int(src.bellDay),
    price: Number.isFinite(price) && price > 0 ? round1(Math.max(MAFF_STOCK.floor, price)) : MAFF_STOCK.start,
    history: history.length ? history : [MAFF_STOCK.start],
    shares: bellRung ? Math.max(base, Math.min(100 - coop - sg, int(src.shares))) : MAFF_STOCK.beroStart,
    coop,
    base,
    sg,
    diluted: Boolean(src.diluted),
    pact: Boolean(src.pact),
    okStreak: Math.min(MAFF_STOCK.weekMax, int(src.okStreak)),
    hqSeen: Boolean(src.hqSeen),
    news: typeof src.news === 'string' ? src.news.slice(0, 120) : '',
    dividends: int(src.dividends),
    assemblyWeek: Number.isFinite(Number(src.assemblyWeek)) ? Math.floor(Number(src.assemblyWeek)) : -1, // 🪑 v6.0.0
    // 📊 v6.1.0: quota di mercato (null finché non arriva il XXIII), campagne della settimana, ultimo attacco
    market: Number.isFinite(Number(src.market)) && src.market !== null ? Math.max(MARKET_SHARE.min, Math.min(MARKET_SHARE.max, Math.round(Number(src.market)))) : null,
    campWeek: src.campWeek && typeof src.campWeek === 'object' ? Object.fromEntries(SPA_CAMPAIGNS.map((c) => [c.id, Number.isFinite(Number(src.campWeek[c.id])) ? Math.floor(Number(src.campWeek[c.id])) : -1])) : {},
    attack: typeof src.attack === 'string' ? src.attack.slice(0, 160) : '',
    attackLoss: int(src.attackLoss),
    marketGain: int(src.marketGain),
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
    const market = this.getSpaMarket();
    if (market != null) fair *= 1 + MARKET_SHARE.priceWeight * (market - MARKET_SHARE.start);
    fair *= this._epochRule?.('scalata')?.fairMult || 1;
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
    this._spaTakeoverDay();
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
    this._spaMarketWeek(ok);
    this._spaTakeoverWeek();
    if (!ok || !s.bellRung) return;
    const div = this._spaDividend();
    if (div <= 0) return;
    this.money += div;
    this.totalWon += div;
    s.dividends += 1;
    // 👔 v6.3.1: il dividendo dà anche Influenza, l’unica fonte nuova della S.p.A.
    const inf = MAFF_STOCK.dividendInfluence || 0;
    if (inf && this.capo) this.capo.influence = (this.capo.influence || 0) + inf;
    this._emit('chipsChange', { chips: this.money, delta: div });
    this.trackEmpire?.('dividend');
    let coop = '';
    if ((this.ascensionLevel || 0) >= SPA_COOP_DIV.minAscension && this.isRebellionOpen?.()) {
      // 🤝 dal XXII anche la Cooperativa incassa il suo dividendo (v6.0.0)
      const gain = Math.round(SPA_COOP_DIV.morale * (this._epochRule?.('soci')?.coopMoraleMult || 1));
      this.rebellion.morale = Math.min(100, (this.rebellion.morale || 0) + gain);
      coop = ` · la Cooperativa dei Dudu incassa il suo, Morale +${gain}`;
    }
    this.notify(`💶 Dividendo di ${MAFF_STOCK.ticker}: la settimana è in quota e Maffucci S.p.A. paga i soci · +${formatNum(div)} €${inf ? ` e +${inf} 👔` : ''}${coop}`, 'win');
  },

  _spaDividend() {
    const S = MAFF_STOCK;
    const s = this._spa();
    return Math.round(this.getScaledReward(S.dividendBase) * (s.shares / (s.base || S.beroStart)) * (s.price / S.start) * this._spaRule('dividendMult') * (this.isSpaPresident() ? SPA_FINALE.dividendMult : 1));
  },

  _spaSharePrice() {
    return Math.max(1, Math.round(this.getScaledPrice(MAFF_STOCK.shareBase) * (this._spa().price / MAFF_STOCK.start) * (this._epochRule?.('scalata')?.sharePriceMult || 1)));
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
    s.base = MAFF_STOCK.minShares;
    s.coop = MAFF_STOCK.coopShares;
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
    const market = Math.max(0, 100 - s.coop - s.shares - s.sg);
    let whyBuy = '';
    if (!s.bellRung) whyBuy = 'prima suona la campanella di Wall Street';
    else if (traded) whyBuy = 'un’operazione al giorno: domani';
    else if (market <= 0) whyBuy = 'sul mercato non ci sono quote libere';
    else if (!this.canAfford(buyCost)) whyBuy = `ti servono ${formatNum(buyCost)} €`;
    let whySell = '';
    if (!s.bellRung) whySell = 'prima suona la campanella di Wall Street';
    else if (traded) whySell = 'un’operazione al giorno: domani';
    else if (s.shares <= s.base) whySell = `il ${s.base}% della quotazione resta del Berò: si vendono solo le quote comprate`;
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
    this._spaTakeoverSync();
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
      coop: s.coop,
      takeover: this._spaTakeoverStatus(),
      president: this.isSpaPresident() ? { dividendMult: SPA_FINALE.dividendMult, passivePct: SPA_FINALE.passivePct } : null,
      news: s.news,
      okStreak: s.okStreak,
      dividend: s.bellRung ? this._spaDividend() : 0,
      dividends: s.dividends,
      trade: this._spaTradeStatus(),
      fee: Math.round(this._spaFee() * 100),
      coopDiv: (this.ascensionLevel || 0) >= SPA_COOP_DIV.minAscension,
      assembly: this._spaAssemblyStatus(),
      market: this.getSpaMarket(),
      marketLow: MARKET_SHARE.lowWarn,
      attack: this._spa().attack,
      attackLoss: this._spa().attackLoss,
      marketGain: this._spa().marketGain,
      campaigns: this._spaCampaignsStatus(),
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

  /** 📊 Quota di mercato contro Serre Globali (dal XXIII, dopo la quotazione); null prima. */
  getSpaMarket() {
    if ((this.ascensionLevel || 0) < MARKET_SHARE.minAscension || !this.isSpaListed()) return null;
    const s = this._spa();
    if (s.market == null) s.market = MARKET_SHARE.start;
    return s.market;
  },

  /** Punti che entrano: più la quota è alta, meno rende conquistarne altra. */
  _spaMarketAdd(points) {
    const M = MARKET_SHARE;
    const s = this._spa();
    const slow = Math.max(0.4, 1 - Math.max(0, s.market - M.start) / 60);
    const before = s.market;
    s.market = Math.min(M.max, s.market + Math.max(1, Math.round(points * slow)));
    return s.market - before; // v6.3.1: il guadagno vero (al massimo non si sale più)
  },

  /** Bilancio della Domenica: Serre Globali attacca, la Serra in quota e i Dudu contenti riprendono mercato. */
  _spaMarketWeek(ok) {
    if (this.getSpaMarket() == null || this.isSpaPresident()) return; // 🏙️ Serre Globali ora è del Maffucci
    const M = MARKET_SHARE;
    const s = this._spa();
    const [lo, hi] = M.attack;
    let loss = lo + Math.random() * (hi - lo);
    loss *= (this._epochRule?.('mercato')?.attackMult || 1) * (this._epochRule?.('gruppo')?.attackMult || 1);
    if (this.questNeeds?.('spa_market')) loss *= M.questAttackMult;
    loss = Math.max(1, Math.round(loss));
    s.market = Math.max(M.min, s.market - loss);
    let gain = 0;
    if (ok) gain += M.weekGain;
    if (this.isRebellionOpen?.() && this.getDuduMorale() >= 70) gain += M.moraleGain;
    const added = gain ? this._spaMarketAdd(gain) : 0;
    s.attack = SG_ATTACKS[Math.floor(Math.random() * SG_ATTACKS.length)];
    s.attackLoss = loss;
    s.marketGain = added;
    this.notify(`🏢 ${s.attack} Quota di mercato −${loss}${added ? `, la Serra ne riprende +${added}` : ''}: ora ${s.market} su 100.`, s.market < M.lowWarn ? 'warn' : 'info');
  },

  _spaCampaignCost(c) {
    const mult = this._epochRule?.('mercato')?.campaignCostMult || 1;
    if (c.euro) return { euro: Math.round(this.getScaledPrice(c.euro) * mult), label: `${formatNum(Math.round(this.getScaledPrice(c.euro) * mult))} €` };
    if (c.medals) { const n = Math.max(1, Math.ceil(c.medals * mult)); return { medals: n, label: `${n} 🎖️` }; }
    const n = Math.max(1, Math.ceil(c.influence * mult));
    return { influence: n, label: `${n} 👔` };
  },

  _spaCampaignsStatus() {
    if (this.getSpaMarket() == null || this.isSpaPresident()) return null; // 🏙️ da Presidente non servono più (v6.3.1)
    const s = this._spa();
    const w = this.capo?.weekIndex || 0;
    return SPA_CAMPAIGNS.map((c) => {
      const cost = this._spaCampaignCost(c);
      const done = s.campWeek?.[c.id] === w;
      let why = '';
      if (done) why = 'fatta questa settimana';
      else if (this.dayPhase === 'MORNING') why = 'prima finisci la routine del mattino';
      else if (cost.euro && !this.canAfford(cost.euro)) why = 'non hai abbastanza soldi';
      else if (cost.medals && (this.capo?.medals || 0) < cost.medals) why = 'non hai abbastanza Medaglie';
      else if (cost.influence && (this.capo?.influence || 0) < cost.influence) why = 'non hai abbastanza Influenza';
      return { id: c.id, icon: c.icon, name: c.name, text: c.text, gain: Math.round(c.gain * (this._epochRule?.('gruppo')?.campaignGainMult || 1)), cost: cost.label, done, can: !why, why };
    });
  },

  /** 📣 Una campagna: una a settimana per tipo, punti di quota subito. */
  doSpaCampaign(id) {
    const c = SPA_CAMPAIGNS.find((x) => x.id === id);
    const st = this._spaCampaignsStatus()?.find((x) => x.id === id);
    if (!c || !st) return { ok: false, message: 'Le campagne contro Serre Globali si aprono dal grado XXIII, dopo la quotazione.' };
    if (!st.can) return { ok: false, message: `Per ora no: ${st.why}.` };
    const cost = this._spaCampaignCost(c);
    if (cost.euro) {
      this.money -= cost.euro;
      this._emit('chipsChange', { chips: this.money, delta: -cost.euro });
    }
    if (cost.medals) this.capo.medals -= cost.medals;
    if (cost.influence) this.capo.influence -= cost.influence;
    const s = this._spa();
    if (!s.campWeek || typeof s.campWeek !== 'object') s.campWeek = {};
    s.campWeek[c.id] = this.capo?.weekIndex || 0;
    const add = this._spaMarketAdd(Math.round(c.gain * (this._epochRule?.('gruppo')?.campaignGainMult || 1)));
    this.trackEmpire?.('campaign');
    this._emit('sound', 'win');
    this.notify(`${c.icon} ${c.name} · ${c.text} ${add ? `Quota di mercato +${add}` : 'Quota di mercato già al massimo'}: ora ${s.market} su 100.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** ⚔️ La scalata di Serre Globali è in corso (XXIV, dopo la quotazione, finché non è respinta). */
  _spaTakeoverActive() {
    // v6.3.1: solo al grado XXIV (chi era già oltre quando è uscita la S.p.A. non ha la Prova della scalata)
    return (this.ascensionLevel || 0) === SPA_TAKEOVER.minAscension && this.isSpaListed() && !this.isEmpireAcquired?.('scalata');
  },

  /** Aumento di capitale (una volta, al primo sguardo dal XXIV) e quote di Serre Globali tornate al mercato a scalata respinta. */
  _spaTakeoverSync() {
    if (!this.isSpaListed() || (this.ascensionLevel || 0) < SPA_TAKEOVER.minAscension) return;
    const s = this._spa();
    if (!s.diluted) {
      const d = SPA_TAKEOVER.dilution;
      s.diluted = true;
      s.base = Math.round(s.base * d);
      s.coop = Math.round(s.coop * d);
      s.shares = Math.max(s.base, Math.round(s.shares * d));
      this.notify(`⚔️ Aumento di capitale: Maffucci S.p.A. mette azioni nuove sul mercato per comprare le serre della Versilia. Ora il Berò ha il ${s.shares}%, la Cooperativa il ${s.coop}% (il dividendo resta uguale). Attenti: qualcuno sta comprando.`, 'warn');
    }
    if (s.sg > 0 && (this.isEmpireAcquired?.('scalata') || (this.ascensionLevel || 0) > SPA_TAKEOVER.minAscension)) s.sg = 0;
  },

  /** Nuovo giorno: Serre Globali compra qualche quota libera, fino al tetto. */
  _spaTakeoverDay() {
    this._spaTakeoverSync();
    if (!this._spaTakeoverActive()) return;
    const T = SPA_TAKEOVER;
    const s = this._spa();
    const free = Math.max(0, 100 - s.shares - s.coop - s.sg);
    const want = T.sgDaily[0] + Math.floor(Math.random() * (T.sgDaily[1] - T.sgDaily[0] + 1));
    s.sg += Math.max(0, Math.min(want, free, T.sgMax - s.sg));
  },

  /** Bilancio della Domenica: senza patto un Dudu stanco vende a Serre Globali; conta le settimane con la maggioranza. */
  _spaTakeoverWeek() {
    this._spaTakeoverSync();
    if (!this._spaTakeoverActive()) return;
    const T = SPA_TAKEOVER;
    const s = this._spa();
    let sold = '';
    if (!s.pact && this.isRebellionOpen?.() && this.getDuduMorale() < T.coopSellMorale && s.sg < T.sgMax && s.coop > 1) {
      s.coop -= 1;
      s.sg += 1;
      sold = ' Un Dudu stanco ha venduto una quota a Serre Globali: il patto dei soci lo eviterebbe.';
    }
    const ours = s.shares + s.coop;
    if (ours >= T.majority) {
      this.trackEmpire?.('majority');
      this.notify(`🛡️ Maggioranza tenuta: il Berò e la Cooperativa hanno il ${ours}% di Maffucci S.p.A., Serre Globali il ${s.sg}%.${sold}`, 'win');
    } else {
      this.notify(`⚔️ La maggioranza è a rischio: il Berò e la Cooperativa hanno solo il ${ours}%, Serre Globali il ${s.sg}%. Compra quote dall’app 📈 Borsa.${sold}`, 'warn');
    }
  },

  _spaTakeoverStatus() {
    if (!this.isSpaListed() || (this.ascensionLevel || 0) < SPA_TAKEOVER.minAscension) return null;
    const T = SPA_TAKEOVER;
    const s = this._spa();
    const active = this._spaTakeoverActive();
    const ours = s.shares + s.coop;
    let pactWhy = '';
    if (s.pact) pactWhy = 'il patto è firmato';
    else if (!active) pactWhy = 'la scalata è respinta';
    else if (this.dayPhase === 'MORNING') pactWhy = 'prima finisci la routine del mattino';
    else if ((this.capo?.influence || 0) < T.pactInfluence) pactWhy = `servono ${T.pactInfluence} 👔 Influenza`;
    return { active, sg: s.sg, ours, majority: T.majority, safe: ours >= T.majority, pact: s.pact, pactCost: T.pactInfluence, canPact: !pactWhy, pactWhy };
  },

  /** 🤝 Patto dei soci: la Cooperativa non vende a Serre Globali (una volta, 👔). */
  signSpaPact() {
    const t = this._spaTakeoverStatus();
    if (!t) return { ok: false, message: 'Il patto dei soci serve dal grado XXIV, con la scalata di Serre Globali.' };
    if (!t.canPact) return { ok: false, message: `Per ora no: ${t.pactWhy}.` };
    const s = this._spa();
    s.pact = true;
    this.capo.influence -= SPA_TAKEOVER.pactInfluence;
    if (this.isRebellionOpen?.()) this.rebellion.morale = Math.min(100, (this.rebellion.morale || 0) + SPA_TAKEOVER.pactMorale);
    this.trackEmpire?.('pact');
    this._emit('sound', 'win');
    this.notify(`🤝 Patto dei soci firmato su un foglio a quadretti: la Cooperativa non venderà mai a Serre Globali. ${duduName(1)} lo appende in serra. Morale dei Dudu +${SPA_TAKEOVER.pactMorale}.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** 🏙️ Finale della S.p.A. fatto (XXV): per sempre. */
  isSpaPresident() {
    return Boolean(this.isEmpireAcquired?.('gruppo'));
  },

  /** 🏙️ Bonus passivo del finale, fuori dal tetto (in getPassiveBonusPct). */
  getSpaFinalePassivePct() {
    return this.isSpaPresident() ? SPA_FINALE.passivePct : 0;
  },

  /** 🏙️ Finale (da buyEmpireAcquisition, arc 'spa'): Serre Globali è del Maffucci, MAFF entra nell'S&P 500. */
  _spaFinale() {
    if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
    if (!this.vipTitles.includes(SPA_FINALE.titleId)) this.vipTitles.push(SPA_FINALE.titleId);
    this.activeVipTitle = SPA_FINALE.titleId;
    const s = this._spa();
    s.sg = 0;
    if (s.market != null) s.market = MARKET_SHARE.max;
    s.news = 'MAFF entra nell’S&P 500. Serre Globali non c’è più.';
    this._logProgress?.('spaFinale');
    this._emit('sound', 'champions');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'spaFinale',
      icon: '🏙️',
      title: 'Maffucci S.p.A. nell’S&P 500',
      text: `New York, Times Square, le dieci di sera. Su tutti i maxischermi, uno dopo l’altro, compare la stessa scritta verde: MAFFUCCI S.p.A. · S&P 500. Sotto, tra i taxi gialli, venti Dudu in polo della serra si abbracciano. La Friggitora, venuta apposta in aereo con la vestaglia buona, sale sul palco di Wall Street e suona la campanella così forte che si stacca il batacchio. Serre Globali adesso è del Maffucci: il suo direttore ha chiesto un posto, e ${duduName(1)} lo ha messo ad annaffiare i gerani, con calma, uno alla volta. Il Berò guarda i maxischermi, poi il telefono: la Juve ha pareggiato. “Va bene lo stesso.” Titolo 🏙️ Presidente di Maffucci S.p.A., dividendo della Domenica ×${SPA_FINALE.dividendMult} e +${SPA_FINALE.passivePct}% di bonus passivo per sempre.`,
    });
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

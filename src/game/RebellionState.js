// ✊ La Ribellione dei Dudu (v5.123.0): Morale dei Dudu, azioni, sciopero e picchetto.
// Mescolato in GameState con Object.assign. Dati in RebellionCatalog.js, progetto in docs/ribellione-dei-dudu.md.
// `gameState.rebellion` = { morale, raise, strike: { reason, days } | null, partyWeek, raiseWeek, strikeWeek, strikeDays }
// (salvato, tenuto tra Prestigio e Ascensione). I limiti di un giorno stanno in todayFlags (rebPizza, rebPause),
// quelli di una settimana usano capo.weekIndex, che continua anche dopo un Prestigio.
import { formatNum } from './utils/MoneyFormat.js';
import { DUDU_MORALE, DUDU_STRIKE, DUDU_DEMAND, GIANT, UNITED_PICKET, COOP_FINALE, REBELLION_MIN_ASCENSION, moraleLabel } from './RebellionCatalog.js';
import { duduName } from './CapoCatalog.js';

const clamp = (v) => Math.max(0, Math.min(100, Math.round(v)));

export function sanitizeRebellion(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const morale = Number.isFinite(Number(src.morale)) ? clamp(Number(src.morale)) : DUDU_MORALE.start;
  const s = src.strike && typeof src.strike === 'object' ? src.strike : null;
  return {
    morale,
    raise: Math.min(DUDU_MORALE.actions.raise.max, int(src.raise)),
    strike: s ? { reason: String(s.reason || DUDU_STRIKE.reasons[0]).slice(0, 160), days: int(s.days) } : null,
    partyWeek: Number.isFinite(Number(src.partyWeek)) ? Math.floor(Number(src.partyWeek)) : -1,
    raiseWeek: Number.isFinite(Number(src.raiseWeek)) ? Math.floor(Number(src.raiseWeek)) : -1,
    strikeWeek: Number.isFinite(Number(src.strikeWeek)) ? Math.floor(Number(src.strikeWeek)) : -1,
    strikeDays: int(src.strikeDays),
    houseSeen: Boolean(src.houseSeen),
    // 📝 Richiesta in attesa (v5.124.0)
    demand: src.demand && typeof src.demand === 'object' && DUDU_DEMAND.list.some((d) => d.id === src.demand.id) ? { id: src.demand.id, day: int(src.demand.day) } : null,
    demandDay: int(src.demandDay),
    lastDemand: typeof src.lastDemand === 'string' ? src.lastDemand.slice(0, 16) : '',
    // 🏢 Serre Globali (v5.125.0): volantino e offerta in attesa
    leaflet: src.leaflet && typeof src.leaflet === 'object' ? { i: int(src.leaflet.i) % GIANT.leaflets.length, day: int(src.leaflet.day) } : null,
    offer: src.offer && typeof src.offer === 'object' ? { day: int(src.offer.day) } : null,
    offersRefused: int(src.offersRefused),
    leafletDay: int(src.leafletDay),
  };
}

export const rebellionMethods = {
  /** Dal grado XVI, da Il Maffucci. */
  isRebellionOpen() {
    return (this.ascensionLevel || 0) >= REBELLION_MIN_ASCENSION && Boolean(this.isCapoActive?.()) && Boolean(this.isCapoKing?.());
  },

  _reb() {
    if (!this.rebellion || typeof this.rebellion !== 'object') this.rebellion = sanitizeRebellion(null);
    return this.rebellion;
  },

  getDuduMorale() {
    return this._reb().morale;
  },

  isDuduStrike() {
    return this.isRebellionOpen() && Boolean(this._reb().strike);
  },

  _weekIdx() {
    return this.capo?.weekIndex || 0;
  },

  /** Piante in più con i Dudu contenti (in getCapoDuduProduction, solo con `levels`: fuori dalla quota). */
  _rebProdMult() {
    if (!this.isRebellionOpen()) return 1;
    const rival = this._epochRule?.('concorrenza')?.duduProdMult || 1; // 🏢 Epoca della Concorrenza (v5.125.0)
    const coop = this.isDuduCoop() ? 1 + COOP_FINALE.prodPct / 100 : 1; // 🌿 Cooperativa per sempre (v5.127.0)
    return (this._reb().morale >= DUDU_MORALE.happyAt ? 1 + DUDU_MORALE.happyProd : 1) * rival * coop;
  },

  /** Produzione dei Dudu di oggi (in _capoDayDelta): 0 in sciopero, metà con la pausa. */
  _rebDayProdMult() {
    if (!this.isRebellionOpen()) return 1;
    if (this._reb().strike) return this._epochRule?.('tutti')?.strikeProdMult || 0; // ✊ Tutti Insieme (v5.126.0)
    return this.todayFlags?.rebPause ? DUDU_MORALE.actions.pause.prodMult : 1;
  },

  /** Quota della settimana meno i giorni di sciopero (in _capoCloseWeek): la settimana non si perde per lo sciopero. */
  _rebQuotaScale() {
    const r = this._reb();
    if (r.strikeWeek !== this._weekIdx() || !r.strikeDays) return 1;
    return Math.max(1, 7 - Math.min(6, r.strikeDays)) / 7;
  },

  /** Utili della settimana meno l'Aumento dei Dudu. */
  _rebProfitMult() {
    if (!this.isRebellionOpen()) return 1;
    const cut = DUDU_MORALE.actions.raise.profitCut * (this._epochRule?.('contratto')?.raiseCutMult || 1);
    return Math.max(0.5, 1 - cut * this._reb().raise);
  },

  /** Dopo il bilancio della settimana (weekIndex è già quello nuovo). */
  _rebWeekReset() {
    const r = this._reb();
    if (this.isRebellionOpen() && r.morale >= DUDU_MORALE.happyAt) this.trackEmpire?.('happyWeek'); // 😊 settimana serena (v5.124.0)
    if (this.isRebellionOpen() && r.morale >= 60) this.trackEmpire?.('steadyWeek'); // 🧱 settimana salda (v5.125.0)
    r.strikeWeek = this._weekIdx();
    r.strikeDays = 0;
  },

  _rebFatigue() {
    const extra = (this._epochRule?.('sindacato')?.fatigueExtra || 0) + (this._epochRule?.('concorrenza')?.fatigueExtra || 0) + (this._dreamRule?.('dudu')?.fatigueExtra || 0);
    return DUDU_MORALE.fatigue + extra - DUDU_MORALE.actions.raise.perDay * this._reb().raise;
  },

  /** A ogni giorno chiuso (da _capoCloseDay, prima del bilancio della settimana). */
  _rebellionCloseDay() {
    if (!this.isRebellionOpen()) return;
    const r = this._reb();
    if (r.strike) {
      if (r.strikeWeek !== this._weekIdx()) {
        r.strikeWeek = this._weekIdx();
        r.strikeDays = 0;
      }
      r.strikeDays += 1;
      r.strike.days += 1;
      if (r.strike.days >= DUDU_STRIKE.autoEndDays) {
        r.strike = null;
        r.morale = Math.max(r.morale, DUDU_STRIKE.autoEndMorale);
        this.notify(`✊ Dopo ${DUDU_STRIKE.autoEndDays} giorni i Dudu tornano in serra da soli, ma mugugnano: nessuno è venuto a parlare con loro.`, 'info');
      }
      return;
    }
    r.morale = clamp(r.morale - this._rebFatigue());
  },

  /** Nuovo giorno: con il Morale basso (o una missione che lo chiede) può partire uno sciopero. */
  _rebellionNewDay() {
    if (!this.isRebellionOpen()) return;
    const r = this._reb();
    if (r.strike) return;
    this._rollDuduDemand();
    this._rollGiant();
    if (this.isDuduCoop()) return; // 🌿 con la Cooperativa niente più scioperi
    const m = r.morale;
    let chance = m <= 0 ? 1 : m < DUDU_MORALE.strikeBelow ? (1 - m / DUDU_MORALE.strikeBelow) * DUDU_MORALE.strikeChanceMax : 0;
    if (this.questNeeds?.('reb_picket', 'reb_strike')) chance = Math.max(chance, DUDU_STRIKE.questChance);
    if (chance > 0 && Math.random() < chance) this._startDuduStrike();
  },

/** 📝 Nuova richiesta dei Dudu: una alla volta, al massimo una al giorno, mai la stessa di fila. */
  _rollDuduDemand() {
    const r = this._reb();
    const day = this.dayNumber || 1;
    if (r.demand || r.demandDay === day) return;
    const pool = DUDU_DEMAND.list.filter((d) => d.id !== r.lastDemand);
    const d = pool[Math.floor(Math.random() * pool.length)];
    r.demand = { id: d.id, day };
    r.demandDay = day;
  },

  _demandCost(d) {
    if (d.base) return { money: this.getScaledPrice(d.base), label: `${formatNum(this.getScaledPrice(d.base))} €` };
    if (d.medals) return { medals: d.medals, label: `${d.medals} 🎖️` };
    if (d.influence) return { influence: d.influence, label: `${d.influence} 👔` };
    if (d.kind === 'pause') return { label: 'metà piante oggi' };
    return { label: 'gratis' };
  },

  _demandStatus() {
    const r = this._reb();
    if (!r.demand) return null;
    const d = DUDU_DEMAND.list.find((x) => x.id === r.demand.id);
    if (!d) return null;
    const cost = this._demandCost(d);
    let can = true;
    let why = '';
    if (cost.money && !this.canAfford(cost.money)) (can = false), (why = 'non hai abbastanza soldi');
    if (cost.medals && (this.capo?.medals || 0) < cost.medals) (can = false), (why = 'non hai abbastanza Medaglie');
    if (cost.influence && this.getEmpireInfluence() < cost.influence) (can = false), (why = 'non hai abbastanza 👔');
    if (d.kind === 'pause' && (this.todayFlags.rebPause || r.strike)) (can = false), (why = r.strike ? 'sono in sciopero' : 'la pausa di oggi c’è già: domani');
    return { ...d, costLabel: cost.label, can, why };
  },

  /** Accogli (true) o rifiuta (false) la richiesta in attesa. */
  answerDuduDemand(accept) {
    if (!this.isRebellionOpen()) return { ok: false };
    const r = this._reb();
    const d = this._demandStatus();
    if (!d) return { ok: false, message: 'Nessuna richiesta in attesa.' };
    if (accept) {
      if (!d.can) return { ok: false, message: `Non puoi accoglierla adesso: ${d.why}.` };
      const cost = this._demandCost(d);
      if (cost.money) {
        this.money -= cost.money;
        this._emit('chipsChange', { chips: this.money, delta: -cost.money });
      }
      if (cost.medals) this.capo.medals -= cost.medals;
      if (cost.influence) this.capo.influence -= cost.influence;
      if (d.kind === 'pause') this.todayFlags.rebPause = true;
      if (d.kind === 'best') this.assignCapoBestTasks?.();
      r.morale = clamp(r.morale + Math.round(DUDU_DEMAND.acceptGain * (this._epochRule?.('cooperativa')?.demandGainMult || 1)));
      this.trackEmpire?.('demand');
      this._emit('sound', 'win');
      this.notify(`📝 ${d.icon} ${d.name}: richiesta accolta. ${duduName(1)} la segna sul quaderno con un sorriso.`, 'win');
    } else {
      r.morale = clamp(r.morale - DUDU_DEMAND.refuseLoss);
      this.notify(`📝 ${d.name}: richiesta rifiutata. I Dudu ci restano male.`, 'info');
    }
    r.lastDemand = d.id;
    r.demand = null;
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

/** 🏢 Serre Globali: volantini e offerta (dal XVIII). */
  isGiantHere() {
    return this.isRebellionOpen() && (this.ascensionLevel || 0) >= GIANT.minAscension && !this.isDuduCoop();
  },

  /** 🌿 La Cooperativa dei Dudu è nata (finale del XX, v5.127.0): vale per sempre. */
  isDuduCoop() {
    return Boolean(this.empire?.acq?.cooperativa?.done);
  },

  _rebPartyMedals() {
    return DUDU_MORALE.actions.party.medals + (this._epochRule?.('cooperativa')?.partyMedalsExtra || 0);
  },

  /** 🌿 Finale della Ribellione: titolo per sempre, fine degli scioperi e la scena della Cooperativa. */
  _rebellionFinale() {
    if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
    if (!this.vipTitles.includes(COOP_FINALE.titleId)) this.vipTitles.push(COOP_FINALE.titleId);
    this.activeVipTitle = COOP_FINALE.titleId;
    const r = this._reb();
    r.strike = null;
    r.leaflet = null;
    r.offer = null;
    this._logProgress?.('rebellionFinale');
    this._emit('sound', 'champions');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'rebellionFinale',
      icon: '🌿',
      title: 'La Cooperativa dei Dudu',
      text: `Nella Casa dei Dudu non c’è più posto nemmeno in piedi. ${duduName(1)}, presidente, legge lo statuto col megafono, anche se sono tutti a due metri. Il Berò firma per ultimo, socio alla pari, e venti Dudu applaudono. Dalla porta entra la Friggitora con una torta a tre piani: “Per i miei ragazzi. E per te, Berò.” Titolo 🌿 Socio della Cooperativa, niente più scioperi e +${COOP_FINALE.prodPct}% di piante per sempre. Sul tavolo, sotto la torta, c’è una lettera con un logo che conoscete: Serre Globali S.p.A. “Ci rivedremo. Il mercato è grande.” Dudu Uno la piega in quattro e sorride: “Che vengano. Stavolta siamo una società anche noi.”`,
    });
  },

  _rollGiant() {
    if (!this.isGiantHere()) return;
    const r = this._reb();
    const day = this.dayNumber || 1;
    if (!r.leaflet && r.leafletDay !== day && (this.questNeeds?.('reb_leaflet') || Math.random() < GIANT.leafletChance)) {
      r.leaflet = { i: Math.floor(Math.random() * GIANT.leaflets.length), day };
      r.leafletDay = day;
      r.morale = clamp(r.morale - Math.round(GIANT.leafletLoss * (this._epochRule?.('tutti')?.leafletLossMult || 1)));
      this.notify(`📄 Un volantino di ${GIANT.name} gira tra i Dudu: il Morale scende. Rispondi dall’app 🌿 Serra.`, 'info');
    }
    if (!r.offer && this.questNeeds?.('reb_refuse')) {
      r.offer = { day };
      this._lifeEvent?.({
        kind: 'giantOffer',
        icon: '💼',
        title: `L’offerta di ${GIANT.name}`,
        text: `Il direttore di ${GIANT.name} scende dal furgone nero con un assegno: ${formatNum(this.getScaledPrice(GIANT.offer.base))} € per il Maffucci, i Dudu compresi. “Li teniamo tutti, promesso.” Dudu Uno guarda il Berò. La risposta si dà dall’app 🌿 Serra.`,
      });
    }
  },

  _giantStatus() {
    if (!this.isGiantHere()) return null;
    const r = this._reb();
    return {
      name: GIANT.name,
      leaflet: r.leaflet ? { text: GIANT.leaflets[r.leaflet.i] || GIANT.leaflets[0] } : null,
      offer: r.offer ? { amount: this.getScaledPrice(GIANT.offer.base) } : null,
    };
  },

  /** Rispondi al volantino: il Berò spiega ai Dudu cosa c'è dietro. */
  answerGiantLeaflet() {
    const r = this._reb();
    if (!this.isGiantHere() || !r.leaflet) return { ok: false, message: 'Nessun volantino da smontare.' };
    const answer = GIANT.answers[(r.leaflet.i + (this.dayNumber || 0)) % GIANT.answers.length];
    r.leaflet = null;
    r.morale = clamp(r.morale + GIANT.leafletAnswerGain);
    this.trackEmpire?.('leaflet');
    this._emit('sound', 'win');
    this.notify(`📄 Il Berò legge il volantino ad alta voce e dice: “${answer}” I Dudu lo strappano.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Rifiuta l'offerta di Serre Globali (non si può accettare: il Berò sta con i Dudu). */
  refuseGiantOffer() {
    const r = this._reb();
    if (!this.isGiantHere() || !r.offer) return { ok: false, message: 'Nessuna offerta sul tavolo.' };
    r.offer = null;
    r.offersRefused += 1;
    r.morale = clamp(r.morale + GIANT.offer.refuseGain);
    this.capo.influence = (this.capo.influence || 0) + GIANT.offer.refuseInfluence;
    this.trackEmpire?.('refuse');
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this.notify(`💼 “Il Maffucci non è in vendita.” Il Berò strappa l’assegno di ${GIANT.name} e venti Dudu applaudono · +${GIANT.offer.refuseInfluence} 👔`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  _startDuduStrike() {
    const r = this._reb();
    const reason = DUDU_STRIKE.reasons[Math.floor(Math.random() * DUDU_STRIKE.reasons.length)];
    r.strike = { reason, days: 0 };
    this._emit('sound', 'error');
    this.notify(`✊ Sciopero in serra! ${duduName(1)}: “${reason}”`, 'error');
    this._lifeEvent?.({
      kind: 'duduStrike',
      icon: '✊',
      title: 'Sciopero dei Dudu!',
      text: `Cancelli chiusi, cartelli fuori, ${duduName(1)} al megafono: “${reason}” Finché non si tratta i Dudu non lavorano (la quota della settimana scende degli stessi giorni). Vai al picchetto davanti alla serra del Maffucci, o chiama ${duduName(1)} dall’app 🌿 Serra.`,
    });
    this._saveLocal?.();
    this._emit('stateChange');
  },

  _rebPizzaPrice() {
    return Math.round(this.getScaledPrice(DUDU_MORALE.actions.pizza.base) * (this._epochRule?.('contratto')?.pizzaPriceMult || 1));
  },

  _rebStrikeOptionCost(opt, byPhone) {
    const mult = byPhone ? DUDU_STRIKE.phoneMult : 1;
    if (opt.id === 'party') return { money: Math.round(this.getScaledPrice(opt.base) * mult) };
    if (opt.id === 'word') return { influence: Math.ceil(opt.influence * mult) };
    return {};
  },

  getRebellionStatus() {
    if (!this.isRebellionOpen()) return null;
    const r = this._reb();
    if (!r.demandDay && !r.strike) this._rollDuduDemand(); // la prima richiesta arriva subito
    // il volantino della missione arriva subito (uno al giorno), l'offerta appena il capitolo la chiede
    if (this.isGiantHere() && ((!r.leaflet && r.leafletDay !== (this.dayNumber || 1) && this.questNeeds?.('reb_leaflet')) || (!r.offer && this.questNeeds?.('reb_refuse')))) this._rollGiant();
    const A = DUDU_MORALE.actions;
    const w = this._weekIdx();
    const mood = moraleLabel(r.morale);
    const strike = Boolean(r.strike);
    const actions = [
      { ...A.pizza, cost: `${formatNum(this._rebPizzaPrice())} €`, can: !this.todayFlags.rebPizza && this.canAfford(this._rebPizzaPrice()), done: Boolean(this.todayFlags.rebPizza), why: this.todayFlags.rebPizza ? 'già offerta oggi' : '' },
      { ...A.pause, cost: 'metà piante oggi', can: !strike && !this.todayFlags.rebPause, done: Boolean(this.todayFlags.rebPause), why: this.todayFlags.rebPause ? 'già data oggi' : strike ? 'sono in sciopero' : '' },
      { ...A.raise, cost: `utili −${Math.round(A.raise.profitCut * (this._epochRule?.('contratto')?.raiseCutMult || 1) * 100)}%`, can: r.raise < A.raise.max && r.raiseWeek !== w, done: r.raiseWeek === w, why: r.raise >= A.raise.max ? 'al massimo' : r.raiseWeek === w ? 'uno a settimana' : '', level: r.raise },
      { ...A.party, cost: `${this._rebPartyMedals()} 🎖️`, can: r.partyWeek !== w && (this.capo?.medals || 0) >= this._rebPartyMedals(), done: r.partyWeek === w, why: r.partyWeek === w ? 'una a settimana' : '' },
    ];
    const opt = (byPhone) =>
      DUDU_STRIKE.options.map((o) => {
        const cost = this._rebStrikeOptionCost(o, byPhone);
        const can = o.id === 'raise' ? r.raise < A.raise.max : cost.money ? this.canAfford(cost.money) : cost.influence ? (this.getEmpireInfluence?.() || 0) >= cost.influence : true;
        const costLabel = o.id === 'raise' ? (r.raise < A.raise.max ? `Aumento Lv.${r.raise + 1}` : 'al massimo') : cost.money ? `${formatNum(cost.money)} €` : `${cost.influence} 👔`;
        return { ...o, costLabel, can };
      });
    return {
      morale: r.morale,
      mood,
      happy: r.morale >= DUDU_MORALE.happyAt,
      happyPct: Math.round(DUDU_MORALE.happyProd * 100),
      raise: r.raise,
      raiseMax: A.raise.max,
      fatigue: this._rebFatigue(),
      actions,
      strike: strike ? { ...r.strike, picket: opt(false), phone: opt(true) } : null,
      demand: this._demandStatus(),
      giant: this._giantStatus(),
      coop: this.isDuduCoop() ? { prodPct: COOP_FINALE.prodPct } : null,
      united: this._unitedStatus(),
      leader: duduName(1),
    };
  },

  doDuduMoraleAction(id) {
    if (!this.isRebellionOpen()) return { ok: false };
    const r = this._reb();
    const A = DUDU_MORALE.actions;
    const w = this._weekIdx();
    const a = A[id];
    if (!a) return { ok: false };
    if (id === 'pizza') {
      if (this.todayFlags.rebPizza) return { ok: false, message: 'La pizza l’hai già offerta oggi.' };
      const price = this._rebPizzaPrice();
      if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
      this.money -= price;
      this.todayFlags.rebPizza = true;
      this._emit('chipsChange', { chips: this.money, delta: -price });
    } else if (id === 'pause') {
      if (r.strike) return { ok: false, message: 'Sono già fermi: sono in sciopero.' };
      if (this.todayFlags.rebPause) return { ok: false, message: 'La pausa l’hai già data oggi.' };
      this.todayFlags.rebPause = true;
    } else if (id === 'raise') {
      if (r.raise >= a.max) return { ok: false, message: 'Aumento già al massimo.' };
      if (r.raiseWeek === w) return { ok: false, message: 'Un Aumento a settimana: il prossimo dalla settimana dopo.' };
      r.raise += 1;
      r.raiseWeek = w;
    } else if (id === 'party') {
      if (r.partyWeek === w) return { ok: false, message: 'Una Festa a settimana.' };
      const pm = this._rebPartyMedals();
      if ((this.capo?.medals || 0) < pm) return { ok: false, message: `Servono ${pm} 🎖️ Medaglie.` };
      this.capo.medals -= pm;
      r.partyWeek = w;
    }
    r.morale = clamp(r.morale + a.gain);
    this.trackEmpire?.(id);
    this._emit('sound', 'win');
    const mood = moraleLabel(r.morale);
    this.notify(`${a.icon} ${a.name}: i Dudu sono ${mood.icon} ${mood.label.toLowerCase()}.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Chiude lo sciopero con una proposta: al picchetto in persona, o per telefono (costa di più). */
  resolveDuduStrike(optionId, { byPhone = false } = {}) {
    if (!this.isDuduStrike()) return { ok: false, message: 'Nessuno sciopero in corso.' };
    if (!byPhone && !this.atMaffucci) return { ok: false, message: 'Al picchetto si va in persona: vai al Maffucci.' };
    const r = this._reb();
    const o = DUDU_STRIKE.options.find((x) => x.id === optionId);
    if (!o) return { ok: false };
    const cost = this._rebStrikeOptionCost(o, byPhone);
    if (o.id === 'raise') {
      if (r.raise >= DUDU_MORALE.actions.raise.max) return { ok: false, message: 'Aumento già al massimo: scegli un’altra proposta.' };
      r.raise += 1;
    } else if (cost.money) {
      if (!this.canAfford(cost.money)) return { ok: false, message: `Ti servono ${formatNum(cost.money)} €.` };
      this.money -= cost.money;
      this._emit('chipsChange', { chips: this.money, delta: -cost.money });
    } else if (cost.influence) {
      if ((this.getEmpireInfluence?.() || 0) < cost.influence) return { ok: false, message: `Servono ${cost.influence} 👔 Influenza.` };
      this.capo.influence -= cost.influence;
    }
    r.strike = null;
    r.morale = Math.max(r.morale, byPhone ? DUDU_STRIKE.phoneMorale : DUDU_STRIKE.picketMorale);
    this.trackEmpire?.('strike');
    let extra = '';
    if (!byPhone) {
      this.trackEmpire?.('picket');
      const rule = this._epochRule?.('sindacato');
      if (rule) {
        this.capo.influence = (this.capo.influence || 0) + rule.picketInfluence;
        extra = ` · +${rule.picketInfluence} 👔`;
      }
    }
    this.advanceClock?.(byPhone ? 10 : 20);
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this.notify(`${o.icon} ${o.name}: ${duduName(1)} stringe la mano al Berò e i Dudu tornano in serra${extra}.`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** Entrare nella Casa dei Dudu (3D). */
/** ✊ Picchetto del Berò davanti a Serre Globali (dal XIX, v5.126.0). */
  isUnitedPicketOpen() {
    return this.isGiantHere() && (this.ascensionLevel || 0) >= UNITED_PICKET.minAscension && !this.empire?.acq?.unita?.done; // con lo striscione Serre Globali se ne va
  },

  _unitedStatus() {
    if (!this.isUnitedPicketOpen()) return null;
    const done = Boolean(this.todayFlags?.rebUnited);
    const here = Boolean(this.atMaffucci);
    // da casa solo se oggi non si può proprio viaggiare (incidente, malattia, niente mezzi)
    const remote = !here && Boolean(this.isHouseboundByCrash?.() || this.isOnMedicalLeave?.() || !this.getMaffucciVehicles?.().length);
    const strike = Boolean(this._reb().strike);
    let why = '';
    if (done) why = 'oggi il picchetto l’hai già fatto';
    else if (strike) why = 'prima chiudi lo sciopero dei Dudu';
    else if (!here && !remote) why = 'vai al Maffucci: l’ufficio di Serre Globali è davanti al parcheggio';
    return { done, here, remote, can: !why, why, total: this.empire?.acq?.unita?.stats?.unitedPicket || 0 };
  },

  /** In persona al Maffucci, o da casa con un messaggio se oggi non ci si può andare. */
  joinUnitedPicket({ remote = false } = {}) {
    const u = this._unitedStatus();
    if (!u) return { ok: false, message: 'Serre Globali non è ancora alle porte.' };
    if (!u.can || (remote && !u.remote) || (!remote && !u.here)) return { ok: false, message: `Per ora ${u.why || 'non si può'}.` };
    const r = this._reb();
    this.todayFlags.rebUnited = true;
    const gain = remote ? UNITED_PICKET.remoteGain : UNITED_PICKET.gain;
    r.morale = clamp(r.morale + gain);
    this.trackEmpire?.('unitedPicket');
    this.advanceClock?.(remote ? UNITED_PICKET.remoteMinutes : UNITED_PICKET.minutes);
    const chant = UNITED_PICKET.chants[(this.dayNumber || 0) % UNITED_PICKET.chants.length];
    this._emit('sound', 'win');
    this._emit('confetti');
    this.notify(
      remote
        ? `📱 Il Berò manda un vocale al gruppo dei Dudu: “${chant}” Dudu Uno lo fa sentire col megafono davanti a Serre Globali.`
        : `🪧 Il Berò prende un cartello e si mette in fila con i Dudu: “${chant}” Dall’ufficio di Serre Globali nessuno esce.`,
      'win'
    );
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  enterDuduHouse() {
    if (!this.isRebellionOpen()) return;
    const r = this._reb();
    if (!r.houseSeen) {
      r.houseSeen = true;
      this.notify(`🏚️ La Casa dei Dudu: panche, la bacheca del Morale e ${duduName(1)} che prende appunti. Qui si decide tutto.`, 'info');
    }
    this.trackEmpire?.('house');
    this._saveLocal?.();
    this._emit('stateChange');
  },

  devDuduStrike() {
    if (!this.isRebellionOpen()) return { ok: false, message: 'La Ribellione si apre dal grado XVI, da Il Maffucci.' };
    if (!this._reb().strike) this._startDuduStrike();
    return { ok: true };
  },
};

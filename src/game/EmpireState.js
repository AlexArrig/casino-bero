// 🏛️ L'Impero del Maffucci (v5.118.0): stato e logica, mescolati in GameState con Object.assign.
// Dati in EmpireCatalog.js, progetto in docs/impero-del-maffucci.md.
// `gameState.empire` = { acq: { <id>: { ch, stats, done, doneAsc } }, invest: { <ramo>: livello } }
// (salvato, tenuto tra Prestigio e Ascensione). L'Influenza 👔 sta in capo.influence (v5.117.0).

import { formatNum } from './utils/MoneyFormat.js';
import { questHintFor } from './QuestHints.js';
import {
  EMPIRE_MIN_ASCENSION,
  EMPIRE_TRIAL_POINTS,
  EMPIRE_BRANCHES,
  EMPIRE_ACQUISITIONS,
  PLANCIA_PLACES,
  IP_RENT,
  FRANCHISE_INCOME,
  JUVE_CHAMPIONS,
  EMPIRE_FINALE,
  empireAcquisitionFor,
  getEmpireAcquisition,
  empireArcText,
  ALL_EMPIRE_TRIALS,
} from './EmpireCatalog.js';
import { toRoman } from './AscensionCatalog.js';

/** Contatori che arrivano da trackStory (gli altri li conta trackEmpire dove serve). */
const STORY_STATS = new Set(['ipVisit', 'mealWin', 'triplete', 'juve', 'juveWin']);

export function createDefaultEmpire() {
  return { acq: {}, invest: {} };
}

export function sanitizeEmpire(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const out = createDefaultEmpire();
  const acq = src.acq && typeof src.acq === 'object' ? src.acq : {};
  for (const a of ALL_EMPIRE_TRIALS) {
    const s = acq[a.id];
    if (!s || typeof s !== 'object') continue;
    const stats = {};
    if (s.stats && typeof s.stats === 'object') for (const [k, v] of Object.entries(s.stats)) if (int(v)) stats[String(k).slice(0, 24)] = int(v);
    out.acq[a.id] = {
      ch: Math.max(1, Math.min(a.chapters.length, int(s.ch) || 1)),
      stats,
      done: Boolean(s.done),
      doneAsc: int(s.doneAsc),
    };
  }
  // Epoca dell'IP (v5.119.0): 👔 dalle colazioni, al massimo `weekInfluenceMax` a settimana
  if (src.ipWeek && typeof src.ipWeek === 'object') out.ipWeek = { w: int(src.ipWeek.w), n: int(src.ipWeek.n) };
  if (src.vsWeek && typeof src.vsWeek === 'object') out.vsWeek = { w: int(src.vsWeek.w), n: int(src.vsWeek.n) }; // Epoca del Sogno (v5.122.0)
  if (src.juWeek && typeof src.juWeek === 'object') out.juWeek = { w: int(src.juWeek.w), n: int(src.juWeek.n) }; // Epoca della Juve (v5.121.0)
  if (src.frWeek && typeof src.frWeek === 'object') out.frWeek = { w: int(src.frWeek.w), n: int(src.frWeek.n) }; // Epoca del Franchising (v5.120.0)
  const inv = src.invest && typeof src.invest === 'object' ? src.invest : {};
  for (const b of Object.values(EMPIRE_BRANCHES)) if (int(inv[b.id])) out.invest[b.id] = Math.min(b.max, int(inv[b.id]));
  return out;
}

export const empireMethods = {
  /** L'Impero si apre dal grado XI. */
  isEmpireOpen() {
    return (this.ascensionLevel || 0) >= EMPIRE_MIN_ASCENSION;
  },

  /** Acquisto del grado in corso (null se il grado non ne ha uno). */
  getEmpireCurrentAcquisition() {
    return this.isEmpireOpen() ? empireAcquisitionFor(this.ascensionLevel || 0) : null;
  },

  _empireAcq(id) {
    if (!this.empire || typeof this.empire !== 'object') this.empire = createDefaultEmpire();
    if (!this.empire.acq[id]) this.empire.acq[id] = { ch: 1, stats: {}, done: false, doneAsc: 0 };
    return this.empire.acq[id];
  },

  isEmpireAcquired(id) {
    return Boolean(this.empire?.acq?.[id]?.done);
  },

  getEmpireInfluence() {
    return Math.max(0, Math.floor(this.capo?.influence || 0));
  },

  _empireReq(req, st, acq) {
    if (req.kind === 'king') {
      const done = Boolean(this.isCapoKing?.());
      return { key: req.key, label: req.label, progress: done ? '1/1' : '0/1', done };
    }
    if (req.kind === 'npc') {
      const lv = this.getNpcLevel?.(req.npc) || 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `Lv.${Math.min(lv, req.n)}/${req.n}`, done: lv >= req.n };
    }
    if (req.kind === 'morale') {
      // ✊ Morale dei Dudu (v5.123.0): conta il valore di adesso
      const have = this.isRebellionOpen?.() ? this.getDuduMorale() : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'raise') {
      const have = this.rebellion?.raise || 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `Lv.${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'spaPrice') {
      // 📈 prezzo di MAFF adesso (v5.128.0)
      const have = this.isSpaListed?.() ? this._spa().price : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${formatNum(Math.floor(Math.min(have, req.n)))}/${formatNum(req.n)}`, done: have >= req.n };
    }
    if (req.kind === 'spaShares') {
      // ⚔️ quote del Berò in MAFF (v6.2.0)
      const have = this.isSpaListed?.() ? this._spa().shares : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}%/${req.n}%`, done: have >= req.n };
    }
    if (req.kind === 'missile') {
      // 🚀 pezzi del Missile Maffucci costruiti (v6.5.0)
      const have = this.isMoonOpen?.() ? this._moon().parts || 0 : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'crew') {
      // 🧑‍🚀 livello dell'astronauta più indietro, a equipaggio completo (v6.7.0)
      const st = this._astroStatus?.();
      const have = st?.full ? st.minLevel : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'richRank') {
      // 💰 posizione migliore nella classifica dei più ricchi (v6.4.0): non peggiora mai
      const best = this.isMoonOpen?.() ? this._moon().bestRank || 0 : 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: best ? `${formatNum(best)}°/${formatNum(req.n)}°` : '—', done: best > 0 && best <= req.n };
    }
    if (req.kind === 'market') {
      // 📊 quota di mercato contro Serre Globali (v6.1.0)
      const have = this.getSpaMarket?.() || 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'dudus') {
      const have = this.capo?.dudus?.length || 0;
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${Math.min(have, req.n)}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'juveStake' || req.kind === 'juveStadium') {
      const j = this.life?.juve;
      const have = req.kind === 'juveStake' ? Number(j?.stake) || 0 : Number(j?.stadium) || 0;
      const shown = Math.min(have, req.n);
      return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: req.kind === 'juveStake' ? `${shown}%/${req.n}%` : `${shown}/${req.n}`, done: have >= req.n };
    }
    if (req.kind === 'buy') {
      const done = Boolean(st.done);
      return { key: req.key, label: req.label, progress: done ? '1/1' : `${formatNum(this.getScaledPrice(acq.price))} € + ${acq.influence} 👔`, done };
    }
    const have = Math.min(req.n, Number(st.stats?.[req.stat]) || 0);
    return { key: req.key, label: req.label.replace('{n}', formatNum(req.n)), progress: `${formatNum(have)}/${formatNum(req.n)}`, done: have >= req.n };
  },

  /** Stato di un acquisto: capitolo in corso, requisiti, prezzo. */
  getEmpireAcquisitionStatus(id) {
    const acq = getEmpireAcquisition(id);
    if (!acq) return null;
    const st = this.empire?.acq?.[id] || { ch: 1, stats: {}, done: false };
    const chapter = acq.chapters.find((c) => c.num === st.ch) || acq.chapters[acq.chapters.length - 1];
    const reqs = chapter.reqs.map((r) => ({ ...this._empireReq(r, st, acq), hint: questHintFor(r.key)?.hint || '' }));
    const last = chapter.num === acq.chapters.length;
    const price = this.getScaledPrice(acq.price);
    const influence = this.getEmpireInfluence();
    return {
      acq,
      chapter,
      total: acq.chapters.length,
      reqs,
      done: Boolean(st.done),
      price,
      canBuy: !st.done && last && this.money >= price && influence >= acq.influence,
      buyReady: !st.done && last,
      plan: acq.chapters.map((c) => ({ num: c.num, icon: c.icon, name: c.name, state: st.done || c.num < st.ch ? 'done' : c.num === st.ch ? 'now' : 'next' })),
    };
  },

  /** Tutto quello che serve all'app 🏛️ Impero e alla Plancia. */
  getEmpireStatus() {
    if (!this.isEmpireOpen()) return null;
    const cur = this.getEmpireCurrentAcquisition();
    const influence = this.getEmpireInfluence();
    const branches = Object.values(EMPIRE_BRANCHES).map((b) => {
      const lv = this.empire?.invest?.[b.id] || 0;
      const open = Boolean(this.empire?.acq?.[b.id]) || cur?.id === b.id;
      return { ...b, level: lv, open, pct: lv * b.perLevel, canInvest: open && lv < b.max && influence >= 1 };
    });
    return {
      current: cur ? this.getEmpireAcquisitionStatus(cur.id) : null,
      influence,
      branches,
      owned: EMPIRE_ACQUISITIONS.filter((a) => this.isEmpireAcquired(a.id)).map((a) => a.id),
      places: PLANCIA_PLACES.map((p) => ({ ...p, lit: this.isEmpireAcquired(p.acq), now: cur?.id === p.acq && !this.isEmpireAcquired(p.acq) })),
    };
  },

  /** Conta un'azione per l'acquisto del grado (solo mentre è in corso). */
  trackEmpire(stat, n = 1) {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur || this.isEmpireAcquired(cur.id)) return;
    const st = this._empireAcq(cur.id);
    st.stats[stat] = (Number(st.stats[stat]) || 0) + Math.max(0, Math.floor(n) || 0);
    this._checkEmpireChapter();
    this._saveLocal?.();
  },

  /** Dai contatori della storia (trackStory): conta le chiavi che l'acquisto in corso usa come `stat`. */
  _empireOnStory(key, amount = 1) {
    const cur = this.getEmpireCurrentAcquisition();
    if (cur && !this.isEmpireAcquired(cur.id) && STORY_STATS.has(key) && cur.chapters.some((c) => c.reqs.some((r) => r.stat === key))) this.trackEmpire(key, amount);
    // Gite e vacanze (v5.122.0): contano come `trip` e nell'Epoca del Sogno danno 👔
    if (key === 'vacTrip' || key === 'dayTrip') {
      if (cur && !this.isEmpireAcquired(cur.id) && cur.chapters.some((c) => c.reqs.some((r) => r.stat === 'trip'))) this.trackEmpire('trip', 1);
      const dream = this._epochRule?.('versilia');
      if (dream) {
        const w = this.getWeekNumber?.() || 0;
        if (!this.empire.vsWeek || this.empire.vsWeek.w !== w) this.empire.vsWeek = { w, n: 0 };
        if (this.empire.vsWeek.n < dream.weekInfluenceMax) {
          this.empire.vsWeek.n += 1;
          this.capo.influence = (this.capo.influence || 0) + dream.tripInfluence;
          this.notify(`🌅 Epoca del Sogno: la Versilia ti riconosce, +${dream.tripInfluence} 👔 Influenza (${this.empire.vsWeek.n}/${dream.weekInfluenceMax} questa settimana).`, 'win');
        }
      }
    }
    // Epoca della Juve: ogni vittoria guardata dà 👔 Influenza
    const curva = key === 'juveWin' ? this._epochRule?.('juve') : null;
    if (curva) {
      const w = this.getWeekNumber?.() || 0;
      if (!this.empire.juWeek || this.empire.juWeek.w !== w) this.empire.juWeek = { w, n: 0 };
      if (this.empire.juWeek.n < curva.weekInfluenceMax) {
        this.empire.juWeek.n += 1;
        this.capo.influence = (this.capo.influence || 0) + curva.winInfluence;
        this.notify(`📣 Epoca della Juve: la Curva canta il tuo nome, +${curva.winInfluence} 👔 Influenza (${this.empire.juWeek.n}/${curva.weekInfluenceMax} questa settimana).`, 'win');
      }
    }
    // Epoca dell'IP: la colazione da Marika dà 👔 Influenza
    const rule = key === 'ipVisit' ? this._epochRule?.('ip') : null;
    if (rule) {
      const w = this.getWeekNumber?.() || 0;
      if (!this.empire.ipWeek || this.empire.ipWeek.w !== w) this.empire.ipWeek = { w, n: 0 };
      if (this.empire.ipWeek.n < rule.weekInfluenceMax) {
        this.empire.ipWeek.n += 1;
        this.capo.influence = (this.capo.influence || 0) + rule.coffeeInfluence;
        this.notify(`⛽ Epoca dell’IP: Marika ti racconta gli affari della pompa, +${rule.coffeeInfluence} 👔 Influenza (${this.empire.ipWeek.n}/${rule.weekInfluenceMax} questa settimana).`, 'win');
      }
    }
  },

  /** 🍳 Piatto indovinato (da placeMealBet): incasso dei locali e 👔 dell'Epoca del Franchising. */
  _empireOnMealWin() {
    if (this.isEmpireAcquired('friggitoria')) {
      const done = this.todayFlags.franchiseToday || 0;
      if (done < FRANCHISE_INCOME.perDay) {
        const cash = this.getFranchiseIncome();
        this.todayFlags.franchiseToday = done + 1;
        this.money += cash;
        this.totalWon += cash;
        this._emit('chipsChange', { chips: this.money, delta: cash });
        this.notify(`🍳 Le Friggitorie del Berò servono lo stesso piatto in tutta la Versilia: +${formatNum(cash)} € di incasso (${done + 1}/${FRANCHISE_INCOME.perDay} oggi).`, 'win');
      }
    }
    const rule = this._epochRule?.('franchising');
    if (rule) {
      const w = this.getWeekNumber?.() || 0;
      if (!this.empire.frWeek || this.empire.frWeek.w !== w) this.empire.frWeek = { w, n: 0 };
      if (this.empire.frWeek.n < rule.weekInfluenceMax) {
        this.empire.frWeek.n += 1;
        this.capo.influence = (this.capo.influence || 0) + rule.dishInfluence;
        this.notify(`🍳 Epoca del Franchising: il piatto giusto è la prova per i soci, +${rule.dishInfluence} 👔 Influenza (${this.empire.frWeek.n}/${rule.weekInfluenceMax} questa settimana).`, 'win');
      }
    }
  },
  /** ⭐ Dividendi della Juve: × Champions dopo l'acquisto e × Curva Sud (chiamato da _juveDividendFor). */
  getEmpireJuveDividendMult() {
    const champ = this.isEmpireAcquired('juve') ? JUVE_CHAMPIONS.dividendMult : 1;
    return champ * (1 + this.getEmpireBranchPct('juveDividend') / 100) * this._empireIncomeMult();
  },
  /** Epoca della Juve: mercato e stadio costano di più. */
  getEmpireJuveCostMult() {
    return this._epochRule?.('juve')?.clubCostMult || 1;
  },

  /** 🏖️ Stabilimenti della Versilia: su tutte le entrate dell'Impero. */
  _empireIncomeMult() {
    return 1 + this.getEmpireBranchPct('empireIncome') / 100;
  },
  /** 🌅 Bonus passivo del finale, fuori dal tetto (in getPassiveBonusPct). */
  getEmpireFinalePassivePct() {
    return this.isEmpireAcquired('versilia') ? EMPIRE_FINALE.passivePct : 0;
  },
  isEmpireDreamDone() {
    return this.isEmpireAcquired('versilia');
  },

  getFranchiseIncome() {
    if (!this.isEmpireAcquired('friggitoria')) return 0;
    return Math.round(this.getScaledReward(FRANCHISE_INCOME.base) * (1 + this.getEmpireBranchPct('franchise') / 100) * this._empireIncomeMult());
  },

  /** ⛽ Rendita dell'IP: dal nuovo giorno, ogni Lunedì, se l'IP è tuo. */
  getIpRent() {
    if (!this.isEmpireAcquired('ip')) return 0;
    return Math.round(this.getScaledReward(IP_RENT.base) * (1 + this.getEmpireBranchPct('ipRent') / 100) * this._empireIncomeMult());
  },
  _empireNewDay() {
    if (!this.isEmpireAcquired('ip') || this.weekdayName !== IP_RENT.weekday) return;
    const rent = this.getIpRent();
    if (rent <= 0) return;
    this.money += rent;
    this.totalWon += rent;
    this._emit('chipsChange', { chips: this.money, delta: rent });
    this.notify(`⛽ Rendita dell’IP: Marika ti ha girato la tua parte della settimana, +${formatNum(rent)} €.`, 'win');
  },

  /** Epoca dell'IP: ogni viaggio al Maffucci costa il pieno. */
  _empireFuelFee() {
    const rule = this._epochRule?.('ip');
    if (!rule) return 0;
    const fee = Math.min(this.money, this.getScaledPrice(rule.fuelBase));
    if (fee <= 0) return 0;
    this.money -= fee;
    this._emit('chipsChange', { chips: this.money, delta: -fee });
    this.notify(`⛽ Epoca dell’IP: il pieno per il Maffucci lo paghi tu, −${formatNum(fee)} €.`, 'info');
    return fee;
  },

  /** Passa i capitoli fatti (l'ultimo si chiude solo comprando). */
  _checkEmpireChapter() {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur || this.isEmpireAcquired(cur.id)) return false;
    const st = this._empireAcq(cur.id);
    let advanced = false;
    for (let guard = 0; guard < 8; guard += 1) {
      const ch = cur.chapters.find((c) => c.num === st.ch);
      if (!ch || ch.num >= cur.chapters.length) break;
      if (!ch.reqs.every((r) => this._empireReq(r, st, cur).done)) break;
      const reward = ch.rewardEuro ? this.getScaledReward(ch.rewardEuro) : 0;
      if (reward) {
        this.money += reward;
        this.totalWon += reward;
        this._emit('chipsChange', { chips: this.money, delta: reward });
      }
      st.ch += 1;
      advanced = true;
      this._emit('sound', 'missionPassed');
      this.notify(`${empireArcText(cur).tag} · ${cur.icon} ${cur.name} · Cap.${ch.num}: ${ch.icon} ${ch.name}${reward ? ` (+${formatNum(reward)} €)` : ''}!`, 'win');
    }
    if (advanced) {
      this._saveLocal?.();
      this._emit('stateChange');
    }
    return advanced;
  },

  /** L'acquisto vero: soldi + Influenza, chiude la Prova dell'Impero del grado. */
  buyEmpireAcquisition() {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur) return { ok: false, message: 'Non c’è niente da comprare a questo grado.' };
    if (this.isEmpireAcquired(cur.id)) return { ok: false, message: `${cur.name} è già tuo.` };
    const s = this.getEmpireAcquisitionStatus(cur.id);
    if (!s.buyReady) return { ok: false, message: 'Prima chiudi i capitoli della Prova.' };
    const arc = empireArcText(cur);
    if (this.money < s.price) return { ok: false, message: `Servono ${formatNum(s.price)} €.` };
    if (this.getEmpireInfluence() < cur.influence) return { ok: false, message: `Servono ${cur.influence} 👔 Influenza.` };
    this.money -= s.price;
    this.capo.influence -= cur.influence;
    const st = this._empireAcq(cur.id);
    st.done = true;
    st.doneAsc = this.ascensionLevel || 0;
    this.patronPoints = (this.patronPoints || 0) + EMPIRE_TRIAL_POINTS;
    this._logProgress?.('empire', { id: cur.id });
    this._emit('chipsChange', { chips: this.money, delta: -s.price });
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'empire',
      icon: cur.icon,
      title: `${cur.owned || `${cur.name} è tuo`}!`,
      text: `${cur.chapters[cur.chapters.length - 1].story} ${arc.prova} completata: +${EMPIRE_TRIAL_POINTS} 🪙 Punti Patron e ${cur.perk || arc.trophy}.${arc.plancia ? ' Sulla Plancia dell’Attico si accende un punto nuovo.' : ''}${this._empireNextText()}`,
    });
    this.notify(`${cur.icon} ${cur.owned || `${cur.name} è tuo`}! ${arc.prova} completata: +${EMPIRE_TRIAL_POINTS} 🪙`, 'win');
    if (cur.finale) (cur.arc === 'rebellion' ? this._rebellionFinale?.() : cur.arc === 'spa' ? this._spaFinale?.() : cur.arc === 'moon' ? this._moonFinale?.() : this._empireFinale());
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** 🌅 Finale dell'Impero (v5.122.0): titolo per sempre, bonus passivo e la scena del sogno. */
  _empireFinale() {
    if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
    if (!this.vipTitles.includes(EMPIRE_FINALE.titleId)) this.vipTitles.push(EMPIRE_FINALE.titleId);
    this.activeVipTitle = EMPIRE_FINALE.titleId;
    this._logProgress?.('empireFinale');
    this._emit('sound', 'champions');
    this._emit('confetti');
    this._lifeEvent?.({
      kind: 'empireFinale',
      icon: '🌅',
      title: 'Il Sogno di Vita del Berò',
      text: 'Ti svegli alle undici, senza sveglia. Nessuna chiamata dal Capo, nessun Sospetto, nessun cartellino: la serra la mandano avanti i Dudu, e dal Maffucci arriva solo il rapporto della settimana, già in quota. Colazione all’IP da socio, pranzo in una delle tue Friggitorie, la sera la Juve in Champions dalla Sky Box. La Friggitora ti guarda dal bancone e dice solo: “Te l’avevo detto, che ce la facevi.” Il sogno è compiuto. Titolo 🌅 Il Berò dei Sogni e +5% di bonus passivo per sempre. Dal grado XVI, però, i Dudu hanno qualcosa da dirti.',
    });
  },

  /** Investe un 👔 in un ramo della Plancia. */
  investEmpire(branchId) {
    const b = EMPIRE_BRANCHES[branchId];
    if (!b || !this.isEmpireOpen()) return { ok: false };
    const cur = this.getEmpireCurrentAcquisition();
    const open = Boolean(this.empire?.acq?.[b.id]) || cur?.id === b.id;
    if (!open) return { ok: false, message: 'Questo ramo si apre con il suo acquisto.' };
    const lv = this.empire?.invest?.[b.id] || 0;
    if (lv >= b.max) return { ok: false, message: 'Ramo al massimo.' };
    if (this.getEmpireInfluence() < 1) return { ok: false, message: 'Serve 1 👔 Influenza: chiudi Stagioni e settimane in quota.' };
    this.capo.influence -= 1;
    this._empireAcq(b.id);
    this.empire.invest[b.id] = lv + 1;
    this.notify(`👔 Investito nella Plancia: ${b.icon} ${b.name} Lv.${lv + 1} (+${(lv + 1) * b.perLevel}% ${b.text}).`, 'win');
    this.trackEmpire('invest');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
  },

  /** % dei rami della Plancia per tipo di effetto (es. 'dudu'). */
  getEmpireBranchPct(effect) {
    let pct = 0;
    for (const b of Object.values(EMPIRE_BRANCHES)) if (b.effect === effect) pct += (this.empire?.invest?.[b.id] || 0) * b.perLevel;
    return pct;
  },

  /** Attico e Plancia (dalla zona 3D e dall'app). */
  enterEmpireAttic() {
    this.trackEmpire('attic');
  },
  markPlanciaSeen() {
    this.trackEmpire('plancia');
  },

  /** 🧭 Cosa fare dopo l'acquisto del grado (v5.121.1): Prestigio fino al 5, Prove del Patron, poi il grado dopo. */
  _empireNextText() {
    const n = this.getEmpireNextStep();
    if (!n.next) return ` Adesso: porta il Prestigio fino al ${n.maxStars} e chiudi le Prove del Patron quando vuoi. Dal grado 🔱 ${toRoman(n.level)} le Epoche tornano a giro e l’Influenza fa crescere i rami della Plancia: nuove storie in arrivo.`;
    const what = `${n.next.icon} ${n.next.name}`;
    return n.canAscend ? ` Adesso puoi salire al grado 🔱 ${toRoman(n.level)}: lì ti aspetta ${what}.` : ` Adesso: porta il Prestigio fino al ${n.maxStars} (sei al ${n.stars}) e chiudi le Prove del Patron, poi sali al grado 🔱 ${toRoman(n.level)}, dove ti aspetta ${what}.`;
  },
  getEmpireNextStep() {
    const lv = this.ascensionLevel || 0;
    const next = empireAcquisitionFor(lv + 1);
    const stars = this.prestigeStars || 0;
    const trials = (this.getPatronTrialStatuses?.() || []).filter((t) => !this.hasPatronPurchase?.(t.itemId)).length;
    return { level: lv + 1, next, stars, maxStars: 5, trials, canAscend: Boolean(this.canAscend?.()) };
  },

  /** 🏛️ Prova dell'Impero: stessa forma della Prova della Serra (HUD e Carriera la mostrano uguale). */
  getEmpireTrialStatus() {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur) return null;
    const s = this.getEmpireAcquisitionStatus(cur.id);
    const arc = empireArcText(cur);
    const reqs = s.done ? [{ key: 'emp_buy', label: cur.owned || `${cur.name} è tuo`, progress: '1/1', done: true }] : s.reqs.map((r) => ({ ...r, label: `Cap.${s.chapter.num}/${s.total} · ${r.label}`, place: null }));
    return {
      id: `trial_empire_${cur.id}`,
      name: `La ${arc.prova} · ${cur.name}`,
      icon: arc.icon,
      story: cur.story,
      perk: !arc.plancia ? `+${EMPIRE_TRIAL_POINTS} 🪙 e ${cur.perk || arc.trophy}` : `+${EMPIRE_TRIAL_POINTS} 🪙, ${cur.perk || 'il trofeo nell’Attico'} e un punto acceso sulla Plancia`,
      reqs,
      done: s.done,
      allMet: s.done,
      virtual: true,
    };
  },

  /** Dev: chiude il capitolo in corso dell'acquisto (simulazione). */
  devEmpireSkipChapter() {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur || this.isEmpireAcquired(cur.id)) return;
    const st = this._empireAcq(cur.id);
    const ch = cur.chapters.find((c) => c.num === st.ch);
    if (!ch || ch.num >= cur.chapters.length) return;
    for (const r of ch.reqs) if (r.stat) st.stats[r.stat] = Math.max(Number(st.stats[r.stat]) || 0, r.n);
    if (ch.reqs.some((r) => r.kind === 'king')) st.ch += 1;
    this._checkEmpireChapter();
    this._saveLocal?.();
    this._emit('stateChange');
  },
};

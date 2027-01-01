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
  empireAcquisitionFor,
  getEmpireAcquisition,
} from './EmpireCatalog.js';

export function createDefaultEmpire() {
  return { acq: {}, invest: {} };
}

export function sanitizeEmpire(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const out = createDefaultEmpire();
  const acq = src.acq && typeof src.acq === 'object' ? src.acq : {};
  for (const a of EMPIRE_ACQUISITIONS) {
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
      this.notify(`🏛️ Impero · ${cur.icon} ${cur.name} · Cap.${ch.num}: ${ch.icon} ${ch.name}${reward ? ` (+${formatNum(reward)} €)` : ''}!`, 'win');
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
    if (!s.buyReady) return { ok: false, message: 'Prima chiudi i capitoli dell’acquisto.' };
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
      title: `${cur.name} è tuo!`,
      text: `${cur.chapters[cur.chapters.length - 1].story} Prova dell’Impero completata: +${EMPIRE_TRIAL_POINTS} 🪙 Punti Patron e il trofeo nell’Attico. Sulla Plancia dell’Attico si accende un punto nuovo.`,
    });
    this.notify(`${cur.icon} ${cur.name} è tuo! Prova dell’Impero completata: +${EMPIRE_TRIAL_POINTS} 🪙`, 'win');
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true };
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

  /** 🏛️ Prova dell'Impero: stessa forma della Prova della Serra (HUD e Carriera la mostrano uguale). */
  getEmpireTrialStatus() {
    const cur = this.getEmpireCurrentAcquisition();
    if (!cur) return null;
    const s = this.getEmpireAcquisitionStatus(cur.id);
    const reqs = s.done ? [{ key: 'emp_buy', label: `${cur.name} è tuo`, progress: '1/1', done: true }] : s.reqs.map((r) => ({ ...r, label: `Cap.${s.chapter.num}/${s.total} · ${r.label}`, place: null }));
    return {
      id: `trial_empire_${cur.id}`,
      name: `La Prova dell’Impero · ${cur.name}`,
      icon: '🏛️',
      story: cur.story,
      perk: `+${EMPIRE_TRIAL_POINTS} 🪙, il trofeo nell’Attico e un punto acceso sulla Plancia`,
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

import {
  todayKeyRome,
  DAILY_REWARDS,
  CALENDAR_DAYS,
  TOKEN_SHOP,
  CHALLENGE_TOKENS,
  CHALLENGE_ALL_BONUS,
  challengesForDate,
  weeklyChallengeFor,
  WEEKLY_CHALLENGE_REWARD,
  pickChallenge,
  rewardForEmote,
} from './CalendarCatalog.js';
import { getIsoWeekId } from './ExpansionCatalog.js';
import { formatNum } from './utils/MoneyFormat.js';

/**
 * 📅 Calendario e sfide del giorno (v5.64.0), mescolato in GameState con Object.assign.
 * Stato `gameState.daily` (salvato, conservato tra Prestigio e Ascensione):
 * { calDay, lastClaim, maxDate, rewards[], style{rain,flame,frame}, hover, date, ch[{...,p,done}], rerolled, tokens, allDone, autoShown }
 */
export function createDefaultDaily() {
  return {
    calDay: 0,
    lastClaim: null,
    maxDate: null,
    rewards: [],
    style: { rain: 'coins', flame: 'classic', frame: 'none' },
    hover: false,
    date: null,
    ch: [],
    rerolled: false,
    tokens: 0,
    allDone: false,
    autoShown: null,
    seen: {},
  };
}

const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export const dailyMethods = {
  _sanitizeDaily(raw) {
    const d = createDefaultDaily();
    if (!raw || typeof raw !== 'object') return d;
    d.calDay = Math.max(0, Math.min(CALENDAR_DAYS.length, Math.round(Number(raw.calDay) || 0)));
    d.lastClaim = isDate(raw.lastClaim) ? raw.lastClaim : null;
    d.maxDate = isDate(raw.maxDate) ? raw.maxDate : null;
    d.rewards = Array.isArray(raw.rewards) ? raw.rewards.filter((id) => DAILY_REWARDS[id]) : [];
    const st = raw.style && typeof raw.style === 'object' ? raw.style : {};
    d.style = {
      rain: typeof st.rain === 'string' ? st.rain : 'coins',
      flame: typeof st.flame === 'string' ? st.flame : 'classic',
      frame: typeof st.frame === 'string' ? st.frame : 'none',
    };
    d.hover = Boolean(raw.hover);
    d.date = isDate(raw.date) ? raw.date : null;
    d.ch = Array.isArray(raw.ch)
      ? raw.ch.slice(0, 3).map((c) => ({ ...c, p: Math.max(0, Number(c?.p) || 0), done: Boolean(c?.done) })).filter((c) => c.id)
      : [];
    d.rerolled = Boolean(raw.rerolled);
    d.tokens = Math.max(0, Math.round(Number(raw.tokens) || 0));
    d.allDone = Boolean(raw.allDone);
    d.autoShown = isDate(raw.autoShown) ? raw.autoShown : null;
    d.seen = raw.seen && typeof raw.seen === 'object' ? { games: Array.isArray(raw.seen.games) ? raw.seen.games.slice(0, 20) : [] } : {};
    const w = raw.week;
    if (w && typeof w === 'object' && typeof w.id === 'string' && /^\d{4}-W\d{2}$/.test(w.id)) {
      d.week = { id: w.id, p: (Array.isArray(w.p) ? w.p : []).slice(0, 3).map((v) => Math.max(0, Number(v) || 0)), done: Boolean(w.done) };
    }
    return d;
  },

  _dailyState() {
    if (!this.daily || typeof this.daily !== 'object') this.daily = createDefaultDaily();
    return this.daily;
  },

  /** La data di oggi, senza tornare indietro se l'orologio è stato spostato. */
  _dailyToday() {
    const d = this._dailyState();
    const real = todayKeyRome();
    if (!d.maxDate || real > d.maxDate) d.maxDate = real;
    return d.maxDate;
  },

  /** Rinnova le sfide quando cambia la data. */
  _dailyEnsure() {
    const d = this._dailyState();
    const today = this._dailyToday();
    if (d.date !== today) {
      d.date = today;
      d.ch = challengesForDate(today).map((c) => ({ ...c, p: 0, done: false }));
      d.rerolled = false;
      d.allDone = false;
      d.seen = { games: [] };
    }
    return d;
  },

  hasDailyReward(id) {
    return this._dailyState().rewards.includes(id);
  },

  // --- Calendario --------------------------------------------------------------
  getCalendarStatus() {
    const d = this._dailyEnsure();
    const today = d.date;
    const claimedToday = d.lastClaim === today;
    const nextIdx = d.calDay; // indice della prossima casella
    const hasNext = nextIdx < CALENDAR_DAYS.length;
    // L'orologio spostato indietro: lastClaim nel "futuro" rispetto alla data vera.
    const clockBack = Boolean(d.lastClaim && todayKeyRome() < d.lastClaim);
    return {
      day: d.calDay,
      today,
      claimedToday,
      canClaim: hasNext && !claimedToday && !clockBack,
      nextIdx,
      hasNext,
      clockBack,
      days: CALENDAR_DAYS.map((id, i) => ({ idx: i, id, reward: DAILY_REWARDS[id], claimed: i < d.calDay, next: i === nextIdx })),
    };
  },

  canClaimCalendar() {
    return this.getCalendarStatus().canClaim;
  },

  claimCalendarDay() {
    const st = this.getCalendarStatus();
    if (!st.canClaim) return { ok: false, message: st.claimedToday ? 'Il premio di oggi l’hai già preso: torna domani!' : 'Niente da ritirare adesso.' };
    const d = this._dailyState();
    const id = CALENDAR_DAYS[st.nextIdx];
    d.calDay += 1;
    d.lastClaim = st.today;
    this._grantDailyReward(id);
    const r = DAILY_REWARDS[id];
    this._emit('sound', r.epic ? 'jackpot' : 'missionPassed');
    this._emit('confetti');
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('stateChange');
    return { ok: true, id, reward: r, day: d.calDay };
  },

  _grantDailyReward(id) {
    const d = this._dailyState();
    const r = DAILY_REWARDS[id];
    if (!r || d.rewards.includes(id)) return;
    d.rewards.push(id);
    if (r.titleId) {
      if (!Array.isArray(this.vipTitles)) this.vipTitles = [];
      if (!this.vipTitles.includes(r.titleId)) this.vipTitles.push(r.titleId);
    }
    // Uno stile nuovo si mette subito: si vede alla prossima vincita.
    if (r.kind === 'rain') d.style.rain = r.style;
    if (r.kind === 'flame') d.style.flame = r.style;
    if (r.kind === 'frame') d.style.frame = r.style;
  },

  // --- Stili e oggetti ---------------------------------------------------------
  getDailyStyle() {
    return { ...this._dailyState().style };
  },

  setDailyStyle(kind, value) {
    const d = this._dailyState();
    if (!['rain', 'flame', 'frame'].includes(kind)) return { ok: false };
    const defaults = { rain: 'coins', flame: 'classic', frame: 'none' };
    const owned = value === defaults[kind] || d.rewards.some((id) => DAILY_REWARDS[id].kind === kind && DAILY_REWARDS[id].style === value);
    if (!owned) return { ok: false };
    d.style[kind] = value;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  isEmoteUnlocked(emoteId) {
    const rid = rewardForEmote(emoteId);
    return !rid || this.hasDailyReward(rid);
  },

  hasCalendarDecor(decor) {
    return this._dailyState().rewards.some((id) => DAILY_REWARDS[id].kind === 'decor' && DAILY_REWARDS[id].decor === decor);
  },

  isCalendarAvatarItem(item) {
    return Boolean(item?.reqCalendar);
  },

  hasHoverboard() {
    return this.hasDailyReward('hoverboard');
  },

  isHoverboardOn() {
    return this.hasHoverboard() && Boolean(this._dailyState().hover) && !this.atMaffucci;
  },

  toggleHoverboard(force) {
    if (!this.hasHoverboard()) return { ok: false, message: '🛹 L’Hoverboard RGB si sblocca al 7° giorno del Calendario.' };
    const d = this._dailyState();
    d.hover = typeof force === 'boolean' ? force : !d.hover;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, on: d.hover };
  },

  /** Titoli del Calendario e della Sala VIP che hai: mette quello scelto (null = nessuno). */
  setCalendarTitle(id) {
    if (id && !(this.vipTitles || []).includes(id)) return { ok: false };
    this.activeVipTitle = id || null;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  // --- Sfide -------------------------------------------------------------------
  getDailyChallenges() {
    const d = this._dailyEnsure();
    return {
      date: d.date,
      list: d.ch.map((c) => ({ ...c, tokens: CHALLENGE_TOKENS[c.difficulty] || 1, pct: Math.min(100, Math.round((Math.min(c.p, c.n) / c.n) * 100)) })),
      rerolled: d.rerolled,
      allDone: d.allDone,
      tokens: d.tokens,
      bonus: CHALLENGE_ALL_BONUS,
    };
  },

  rerollDailyChallenge(index) {
    const d = this._dailyEnsure();
    const c = d.ch[index];
    if (!c || c.done) return { ok: false, message: 'Questa sfida non si può cambiare.' };
    if (d.rerolled) return { ok: false, message: 'Hai già cambiato una sfida oggi.' };
    const next = pickChallenge(d.date, c.difficulty, 1 + index, c.id);
    d.ch[index] = { ...next, p: 0, done: false };
    d.rerolled = true;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  /**
   * v5.68.0: controllo a ogni dormita (e all'avvio): chiude le sfide già arrivate in fondo
   * e conta per la missione quelle fatte prima che contassero (c.q = già contata).
   */
  dailyQuestSweep() {
    const d = this._dailyEnsure();
    for (const c of d.ch) {
      if (!c.done && c.p >= c.n) {
        c.done = true;
        d.tokens += CHALLENGE_TOKENS[c.difficulty] || 1;
      }
    }
    if (!d.allDone && d.ch.length && d.ch.every((c) => c.done)) {
      d.allDone = true;
      d.tokens += CHALLENGE_ALL_BONUS;
    }
    let credited = 0;
    for (const c of d.ch) {
      if (c.done && !c.q) {
        c.q = true;
        credited += 1;
      }
    }
    if (credited > 0) this.trackStory?.('weekly', credited);
    return credited;
  },

  /** v5.73.3: sfide del giorno già completate oggi (data vera), per le missioni del giro. */
  getDailyChallengesDoneToday() {
    const d = this._dailyEnsure();
    return d.ch.filter((c) => c.done).length;
  },

  /** Avanza le sfide: fn(c) restituisce il nuovo progresso o null se non riguarda quella sfida. */
  _dailyBump(fn) {
    const d = this._dailyEnsure();
    let changed = false;
    for (const c of d.ch) {
      if (c.done) continue;
      const np = fn(c);
      if (np == null || np === c.p) continue;
      c.p = np;
      changed = true;
      if (c.p >= c.n) {
        c.done = true;
        const tk = CHALLENGE_TOKENS[c.difficulty] || 1;
        d.tokens += tk;
        c.q = true; // contata per la missione
        this.trackStory?.('weekly'); // v5.67.0: le sfide del giorno valgono per le missioni delle vecchie Sfide Settimanali
        this.notify(`🎯 Sfida del giorno completata: ${c.text}! +${tk} 🎟️`, 'win');
        this._emit('sound', 'missionPassed');
      }
    }
    if (changed && !d.allDone && d.ch.length && d.ch.every((c) => c.done)) {
      d.allDone = true;
      d.tokens += CHALLENGE_ALL_BONUS;
      this.notify(`🏆 Tutte e 3 le sfide di oggi fatte! Bonus +${CHALLENGE_ALL_BONUS} 🎟️ Gettoni Sfida.`, 'win');
      this._emit('confetti');
    }
    if (this._weeklyBump(fn)) changed = true;
    if (changed) this._emit('dailyChange');
    return changed;
  },

  // --- Sfida della settimana (v5.99.0) ---------------------------------------------
  _weekState() {
    const d = this._dailyState();
    const id = getIsoWeekId(new Date());
    if (!d.week || d.week.id !== id) d.week = { id, p: [0, 0, 0], done: false };
    return d.week;
  },

  getWeeklyChallenge() {
    const w = this._weekState();
    const steps = weeklyChallengeFor(w.id).map((c, i) => {
      const p = Math.min(c.n, w.p[i] || 0);
      return { ...c, p, done: p >= c.n, pct: Math.round((p / c.n) * 100) };
    });
    const asc = this.ascensionLevel || 0;
    return {
      week: w.id,
      steps,
      done: w.done,
      reward: { tokens: WEEKLY_CHALLENGE_REWARD.tokens, euro: this.getScaledReward(WEEKLY_CHALLENGE_REWARD.euroBase), points: asc >= 1 ? WEEKLY_CHALLENGE_REWARD.patronPoints : 0 },
    };
  },

  _weeklyBump(fn) {
    const w = this._weekState();
    if (w.done) return false;
    const list = weeklyChallengeFor(w.id);
    let changed = false;
    list.forEach((c, i) => {
      const cur = w.p[i] || 0;
      if (cur >= c.n) return;
      const np = fn({ ...c, p: cur, done: false });
      if (np == null || np === cur) return;
      w.p[i] = np;
      changed = true;
      if (np >= c.n) this.notify(`📆 Sfida della settimana: ${c.text} ✓`, 'win');
    });
    if (changed && list.every((c, i) => (w.p[i] || 0) >= c.n)) {
      w.done = true;
      const r = this.getWeeklyChallenge().reward;
      this._dailyState().tokens += r.tokens;
      this.money += r.euro;
      if (r.points) this.patronPoints = (this.patronPoints || 0) + r.points;
      this._emit('chipsChange', { chips: this.money, delta: r.euro });
      this._emit('confetti');
      this._emit('sound', 'missionPassed');
      this.notify(`🏆 Sfida della settimana completata! +${r.tokens} 🎟️, +${formatNum(r.euro)} €${r.points ? `, +${r.points} 🪙` : ''}. Lo vedono tutti nella classifica 📅 Settimana.`, 'win');
      this._saveLocal?.();
      this._emit('stateChange');
    }
    return changed;
  },

  /** Un colpo finito (da _flushWinBatch): { category, net, tier, mult, streak }. */
  _dailyOnResult({ category, net, tier, mult, streak }) {
    const d = this._dailyEnsure();
    const games = d.seen.games || (d.seen.games = []);
    if (category && category !== 'meals' && !games.includes(category)) games.push(category);
    const won = net > 0;
    const tierRank = { none: 0, nice: 1, big: 2, huge: 3, legend: 4 };
    this._dailyBump((c) => {
      switch (c.type) {
        case 'play':
          if (category === 'meals') return null;
          return !c.game || c.game === category ? c.p + 1 : null;
        case 'win':
          if (!won || category === 'meals') return null;
          return !c.game || c.game === category ? c.p + 1 : null;
        case 'distinct':
          return games.length;
        case 'streak':
          return Math.max(c.p, streak || 0);
        case 'tier':
          return won && (tierRank[tier] || 0) >= (tierRank[c.tier] || 9) ? c.p + 1 : null;
        case 'mult':
          return won && mult >= c.n ? c.n : null;
        case 'meal':
          return won && category === 'meals' ? c.p + 1 : null;
        default:
          return null;
      }
    });
  },

  _dailyOnStory(key) {
    this._dailyBump((c) => (c.type === 'story' && c.key === key ? c.p + 1 : null));
  },

  // --- Banco dei Gettoni ---------------------------------------------------------
  getTokenShop() {
    const d = this._dailyState();
    return TOKEN_SHOP.map((s) => ({ ...s, reward: DAILY_REWARDS[s.id], owned: d.rewards.includes(s.id), canBuy: !d.rewards.includes(s.id) && d.tokens >= s.price }));
  },

  buyTokenReward(id) {
    const d = this._dailyState();
    const s = TOKEN_SHOP.find((x) => x.id === id);
    if (!s || d.rewards.includes(id)) return { ok: false, message: 'Già tuo.' };
    if (d.tokens < s.price) return { ok: false, message: `Ti servono ${s.price} 🎟️ Gettoni Sfida.` };
    d.tokens -= s.price;
    this._grantDailyReward(id);
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`🎟️ ${DAILY_REWARDS[id].icon} ${DAILY_REWARDS[id].name} è tuo!`, 'win');
    return { ok: true };
  },

  /** Il riquadro del Calendario si apre da solo una volta al giorno. */
  shouldAutoShowCalendar() {
    if (this.isGuideActive?.()) return false; // v5.65.0: prima finisce il primo giorno guidato
    const d = this._dailyState();
    const st = this.getCalendarStatus();
    return st.canClaim && d.autoShown !== st.today;
  },

  markCalendarAutoShown() {
    const d = this._dailyState();
    d.autoShown = this._dailyToday();
    this._saveLocal();
  },
};

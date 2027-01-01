// 🌅 Il Risveglio (v6.9.0): stato e metodi, mescolati in GameState come moonMethods.
// `gameState.dream` = { count, memories, spent, perks, hall [giri], runDays, runPlay0 } (salvato, dentro ogni `kept`).
import { DREAM_MIN_ASCENSION, DREAM_BACKUP_KEY, DREAM_MEMORIES, DREAM_TITLE, DREAM_KEEPS, DREAM_LOSES, DREAM_WAKE_LINES, DEJA_VU, DEJA_EARLY_DAYS, dejaVuById, dreamMutatorById, dreamMutatorMult, DEJA_LINES, DREAM_LUCID } from './DreamCatalog.js';
import { FRIENDS, FRIEND_LEVELS } from './FriendsCatalog.js';

const HALL_MAX = 30;

/** Quello che il sogno prima lascia ai déjà‑vu (rank, carte, piatti). */
function sanitizeLast(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const map = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).map(([k, v]) => [k, Math.max(0, Math.floor(Number(v) || 0))]).filter(([, v]) => v));
  return { rankXp: map(src.rankXp), cards: map(src.cards), dishes: Array.isArray(src.dishes) ? src.dishes.filter((x) => typeof x === 'string').slice(0, 400) : [] };
}

const cleanMuts = (a) => [...new Set((Array.isArray(a) ? a : []).filter((id) => dreamMutatorById(id)))];

export function sanitizeDream(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const perks = {};
  for (const [k, v] of Object.entries(src.perks || {})) if (int(v)) perks[k] = int(v);
  const hall = (Array.isArray(src.hall) ? src.hall : [])
    .filter((h) => h && typeof h === 'object')
    .slice(-HALL_MAX)
    .map((h) => ({ n: int(h.n), days: int(h.days), play: int(h.play), asc: int(h.asc), mem: int(h.mem), at: typeof h.at === 'string' ? h.at.slice(0, 10) : '', mut: cleanMuts(h.mut) }));
  return {
    count: int(src.count),
    memories: int(src.memories),
    spent: int(src.spent),
    perks,
    hall,
    runDays: int(src.runDays),
    runPlay0: int(src.runPlay0),
    applied: Object.fromEntries(Object.entries(src.applied || {}).map(([k, v]) => [k, int(v)]).filter(([, v]) => v)),
    last: sanitizeLast(src.last),
    mutators: cleanMuts(src.mutators),
    lucid: DREAM_LUCID.choices.some((c) => c.id === src.lucid) ? src.lucid : null,
  };
}

export const dreamMethods = {
  _dream() {
    if (!this.dream) this.dream = sanitizeDream(null);
    return this.dream;
  },

  /** Un giorno in più nel giro (dal nuovo giorno). */
  _dreamNewDay() {
    this._dream().runDays += 1;
  },

  getDreamMemoriesForRun() {
    const over = Math.max(0, (this.ascensionLevel || 0) - DREAM_MIN_ASCENSION);
    const base = DREAM_MEMORIES.base + Math.min(DREAM_MEMORIES.overMax, over) * DREAM_MEMORIES.perAscensionOver;
    return Math.round(base * dreamMutatorMult(this._dream().mutators)); // 🌀 Sogni strani (v6.11.0)
  },

  /** Si può svegliarsi: grado XXX, Missile partito, e si è sulla Luna. */
  canAwaken() {
    if ((this.ascensionLevel || 0) < DREAM_MIN_ASCENSION) return { ok: false, why: 'Il Risveglio arriva dopo l’Ascensione XXX.' };
    if (!this.moon?.finale) return { ok: false, why: 'Prima il Missile Maffucci deve arrivare sulla Luna.' };
    if (!this.onMoon) return { ok: false, why: 'Il Risveglio si fa sulla Luna, dal lettino accanto al modulo.' };
    return { ok: true };
  },

  /** Riepilogo per la schermata del Risveglio. */
  getAwakeningPreview() {
    const d = this._dream();
    return {
      can: this.canAwaken(),
      count: d.count,
      next: d.count + 1,
      memories: this.getDreamMemoriesForRun(),
      totalMemories: d.memories,
      days: d.runDays,
      playMin: Math.round(Math.max(0, (this.playtimeSeconds || 0) - d.runPlay0) / 60),
      keeps: DREAM_KEEPS,
      loses: DREAM_LOSES,
    };
  },

/** 🌀 Dati del Sogno strano se è attivo in questo sogno, sennò null (v6.11.0). */
  _dreamRule(id) {
    return this.dream?.mutators?.includes(id) ? dreamMutatorById(id) : null;
  },

  getDreamMutators() {
    const ids = this._dream().mutators;
    return { ids, list: ids.map((id) => dreamMutatorById(id)), mult: dreamMutatorMult(ids) };
  },

/** 🧠 Riga déjà‑vu per una scena (v6.12.0): vuota prima del primo Risveglio. */
  dejaLine(key) {
    const n = this.dream?.count || 0;
    const lines = DEJA_LINES[key];
    if (!n || !lines) return '';
    return lines[Math.min(n, lines.length) - 1].replace('{n}', String(n + 1));
  },

/** ✨ Sogno Lucido (v6.13.0): aperto dal terzo risveglio, finché non si sceglie. */
  getLucidStatus() {
    const d = this._dream();
    return { open: d.count >= DREAM_LUCID.minCount && !d.lucid, done: d.lucid, choice: DREAM_LUCID.choices.find((c) => c.id === d.lucid) || null };
  },

  chooseLucid(id) {
    const d = this._dream();
    const choice = DREAM_LUCID.choices.find((c) => c.id === id);
    if (!choice || d.count < DREAM_LUCID.minCount || d.lucid) return { ok: false };
    d.lucid = id;
    this.vipTitles = [...new Set([...(this.vipTitles || []), DREAM_LUCID.titleId])];
    this.activeVipTitle = DREAM_LUCID.titleId;
    this._logProgress?.('lucid', { c: id });
    this.notify?.(`✨ Il Sogno Lucido: ${choice.icon} ${choice.label}. Titolo ${DREAM_LUCID.label}.`, 'win');
    this._emit('unlocksChanged');
    this._checkAchievements?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true, choice };
  },

  getDejaLevel(id) {
    return this._dream().perks[id] || 0;
  },

  /** Valore del déjà‑vu al livello comprato (0 se non c'è). */
  getDejaValue(id) {
    const def = dejaVuById(id);
    const lv = this.getDejaLevel(id);
    return def && lv ? def.values[Math.min(lv, def.values.length) - 1] : 0;
  },

  getDejaVuList() {
    const d = this._dream();
    const early = d.count > 0 && d.runDays < DEJA_EARLY_DAYS;
    return DEJA_VU.map((def) => {
      const lv = d.perks[def.id] || 0;
      const max = def.costs.length;
      const cost = lv < max ? def.costs[lv] : null;
      return {
        id: def.id,
        icon: def.icon,
        name: def.name,
        level: lv,
        max,
        now: lv ? def.text(def.values[lv - 1]) : null,
        next: lv < max ? def.text(def.values[lv]) : null,
        cost,
        can: cost != null && d.memories >= cost,
        start: Boolean(def.start),
        early: early && Boolean(def.start),
      };
    });
  },

  buyDejaVu(id) {
    const def = dejaVuById(id);
    if (!def) return { ok: false, message: 'Déjà‑vu sconosciuto.' };
    const d = this._dream();
    const lv = d.perks[id] || 0;
    if (lv >= def.costs.length) return { ok: false, message: 'È già al massimo.' };
    const cost = def.costs[lv];
    if (d.memories < cost) return { ok: false, message: `Servono ${cost} 💭 Ricordi.` };
    d.memories -= cost;
    d.spent += cost;
    d.perks[id] = lv + 1;
    let now = false;
    if (def.start && d.count > 0 && d.runDays < DEJA_EARLY_DAYS) now = this._applyDejaVu(id);
    if (id === 'serra') this._emit?.('unlocksChanged');
    this._saveLocal?.();
    this._emit('stateChange');
    const msg = `${def.icon} ${def.name} Lv.${lv + 1}: ${def.text(def.values[lv])}.${def.start ? (now ? ' Vale già da questo sogno.' : ' Vale dal prossimo Risveglio.') : ''}`;
    this.notify?.(msg, 'success');
    return { ok: true, message: msg, now };
  },

  _applyAllDejaVu() {
    for (const def of DEJA_VU) if (def.start) this._applyDejaVu(def.id);
  },

  /** Applica un déjà‑vu d'inizio giro (una volta per livello in ogni giro). */
  _applyDejaVu(id) {
    const d = this._dream();
    const lv = d.perks[id] || 0;
    if (!lv || (d.applied[id] || 0) >= lv) return false;
    const prevLv = d.applied[id] || 0;
    const v = this.getDejaValue(id);
    const last = d.last || { rankXp: {}, cards: {}, dishes: [] };
    if (id === 'salvadanaio') {
      const def = dejaVuById(id);
      const before = prevLv ? def.values[prevLv - 1] : 0;
      this.money = Math.round((this.money || 0) + 150 * (v - before) / 100);
    } else if (id === 'mani') {
      if (!this.gameRankXp || typeof this.gameRankXp !== 'object') this.gameRankXp = {};
      for (const [g, xp] of Object.entries(last.rankXp)) this.gameRankXp[g] = Math.max(this.gameRankXp[g] || 0, Math.floor(xp * v / 100));
    } else if (id === 'chiavi') {
      this.scooterOwned = true;
    } else if (id === 'facce') {
      const f = this.life?.friends;
      if (f) {
        for (const fr of FRIENDS) {
          f.met[fr.id] = Math.max(1, f.met[fr.id] || 0);
          if (v > 1) f.xp[fr.id] = Math.max(f.xp[fr.id] || 0, FRIEND_LEVELS.xpPerLevel);
        }
      }
    } else if (id === 'ricette') {
      this.discoveredDishes = [...new Set([...(this.discoveredDishes || []), ...last.dishes])];
    } else if (id === 'carte') {
      if (!this.cardCollection || typeof this.cardCollection !== 'object') this.cardCollection = {};
      for (const [c, n] of Object.entries(last.cards)) this.cardCollection[c] = Math.max(this.cardCollection[c] || 0, Math.min(n, v));
    }
    d.applied[id] = lv;
    return true;
  },

  getDreamStatus() {
    const d = this._dream();
    return { count: d.count, memories: d.memories, spent: d.spent, hall: [...d.hall].reverse(), runDays: d.runDays, open: d.count > 0 || (this.ascensionLevel || 0) >= DREAM_MIN_ASCENSION };
  },

  /** 🌅 Il Risveglio: copia di sicurezza, voce nella Sala dei Sogni, Ricordi, reset col kept minimo. */
  triggerAwakening(mutators = []) {
    const can = this.canAwaken();
    if (!can.ok) return { ok: false, message: can.why };
    try {
      window.localStorage.setItem(DREAM_BACKUP_KEY, JSON.stringify(this.exportSaveData()));
    } catch {
      // niente spazio: si va avanti lo stesso
    }
    const d = this._dream();
    const mem = this.getDreamMemoriesForRun();
    const n = d.count + 1;
    const playtime = Math.floor(this.playtimeSeconds || 0);
    const entry = {
      n,
      days: d.runDays,
      play: Math.max(0, playtime - d.runPlay0),
      asc: this.ascensionLevel || 0,
      mem,
      at: new Date().toISOString().slice(0, 10),
      mut: [...d.mutators],
    };
    const dream = sanitizeDream({
      ...d,
      count: n,
      memories: d.memories + mem,
      hall: [...d.hall, entry],
      runDays: 0,
      runPlay0: playtime,
      applied: {},
      mutators: cleanMuts(mutators),
      last: { rankXp: { ...(this.gameRankXp || {}) }, cards: { ...(this.cardCollection || {}) }, dishes: [...(this.discoveredDishes || [])] },
    });
    const titles = [...new Set([...(this.vipTitles || []), DREAM_TITLE.titleId])];
    this._logProgress?.('awakening', { n });
    const kept = {
      dream,
      achievements: [...(this.achievements || [])],
      vipTitles: titles,
      activeVipTitle: DREAM_TITLE.titleId,
      avatarOwned: [...(this.avatarOwned || [])],
      avatarEquipped: { ...(this.avatarEquipped || {}) },
      hasWardrobe: Boolean(this.hasWardrobe),
      personalRecords: { ...(this.personalRecords || {}) },
      playtimeSeconds: playtime,
      bestWinStreak: this.bestWinStreak || 0,
      progressLog: [...(this.progressLog || [])],
      daily: this.daily,
      mailRead: [...(this.mailRead || [])],
      radioBlockedTracks: [...(this.radioBlockedTracks || [])],
      radioExtendedTracks: [...(this.radioExtendedTracks || [])],
      storyVersion: this._storyVersionNow?.(),
      progressionVersion: this._progressionVersionNow?.(),
      economyVersion: this._economyVersionNow?.(),
    };
    for (const k of ['storyVersion', 'progressionVersion', 'economyVersion']) if (kept[k] == null) delete kept[k];
    this.onMoon = false;
    this.atMaffucci = false;
    this._applySaveObject(kept, true);
    this._applyAllDejaVu();
    this._emit('unlocksChanged');
    const line = DREAM_WAKE_LINES[(n - 1) % DREAM_WAKE_LINES.length];
    this._lifeEvent?.({
      kind: 'awakening',
      icon: '🌅',
      title: n === 1 ? 'Era tutto un sogno' : `Il ${n}° risveglio`,
      text:
        n === 1
          ? `Il soffitto della Camera, il PC ancora acceso. Dalla Cucina, la voce della Friggitora: ${line} Il Berò si tocca la faccia: niente casco, niente polvere grigia. Il Maffucci, i Dudu, la Borsa, la Luna… era tutto un sogno. Eppure se li ricorda. +${mem} 💭 Ricordi, e il titolo ${DREAM_TITLE.label}. Sulla mensola della Camera c’è una palla di neve che ieri non c’era. Nell’app 💭 Sogni i Ricordi diventano déjà‑vu: se li compri in questa prima settimana, valgono già da adesso.`
          : `Di nuovo il soffitto della Camera, di nuovo la Friggitora: ${line} Il Berò sorride: stavolta lo sapeva. +${mem} 💭 Ricordi. Sulla mensola della Sala dei Sogni c’è una palla di neve in più, e i déjà‑vu sono già al loro posto.${n === DREAM_LUCID.minCount ? ' Ma qualcosa è diverso: il Berò si pizzica il braccio, e non fa male. Apri l’app 💭 Sogni.' : ''}`,
    });
    this._checkAchievements?.();
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true, n, memories: mem };
  },
};

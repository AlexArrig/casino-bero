// 🌅 Il Risveglio (v6.9.0): stato e metodi, mescolati in GameState come moonMethods.
// `gameState.dream` = { count, memories, spent, perks, hall [giri], runDays, runPlay0 } (salvato, dentro ogni `kept`).
import { DREAM_MIN_ASCENSION, DREAM_BACKUP_KEY, DREAM_MEMORIES, DREAM_TITLE, DREAM_KEEPS, DREAM_LOSES, DREAM_WAKE_LINES } from './DreamCatalog.js';

const HALL_MAX = 30;

export function sanitizeDream(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const int = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const perks = {};
  for (const [k, v] of Object.entries(src.perks || {})) if (int(v)) perks[k] = int(v);
  const hall = (Array.isArray(src.hall) ? src.hall : [])
    .filter((h) => h && typeof h === 'object')
    .slice(-HALL_MAX)
    .map((h) => ({ n: int(h.n), days: int(h.days), play: int(h.play), asc: int(h.asc), mem: int(h.mem), at: typeof h.at === 'string' ? h.at.slice(0, 10) : '' }));
  return {
    count: int(src.count),
    memories: int(src.memories),
    spent: int(src.spent),
    perks,
    hall,
    runDays: int(src.runDays),
    runPlay0: int(src.runPlay0),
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
    return DREAM_MEMORIES.base + Math.min(DREAM_MEMORIES.overMax, over) * DREAM_MEMORIES.perAscensionOver;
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

  getDreamStatus() {
    const d = this._dream();
    return { count: d.count, memories: d.memories, spent: d.spent, hall: [...d.hall].reverse(), runDays: d.runDays, open: d.count > 0 || (this.ascensionLevel || 0) >= DREAM_MIN_ASCENSION };
  },

  /** 🌅 Il Risveglio: copia di sicurezza, voce nella Sala dei Sogni, Ricordi, reset col kept minimo. */
  triggerAwakening() {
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
    };
    const dream = sanitizeDream({
      ...d,
      count: n,
      memories: d.memories + mem,
      hall: [...d.hall, entry],
      runDays: 0,
      runPlay0: playtime,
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
    this._emit('unlocksChanged');
    const line = DREAM_WAKE_LINES[(n - 1) % DREAM_WAKE_LINES.length];
    this._lifeEvent?.({
      kind: 'awakening',
      icon: '🌅',
      title: n === 1 ? 'Era tutto un sogno' : `Il ${n}° risveglio`,
      text:
        n === 1
          ? `Il soffitto della Camera, il PC ancora acceso. Dalla Cucina, la voce della Friggitora: ${line} Il Berò si tocca la faccia: niente casco, niente polvere grigia. Il Maffucci, i Dudu, la Borsa, la Luna… era tutto un sogno. Eppure se li ricorda. +${mem} 💭 Ricordi, e il titolo ${DREAM_TITLE.label}. Sulla mensola della Camera c’è una palla di neve che ieri non c’era.`
          : `Di nuovo il soffitto della Camera, di nuovo la Friggitora: ${line} Il Berò sorride: stavolta lo sapeva. +${mem} 💭 Ricordi. Sulla mensola della Sala dei Sogni c’è una palla di neve in più.`,
    });
    this._saveLocal?.();
    this._emit('stateChange');
    return { ok: true, n, memories: mem };
  },
};

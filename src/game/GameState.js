import { BERO_QUOTES, MEAL_SLOTS } from './data/menuCatalog.js';
import {
  generateGameDayMenu,
  getWeekdayIndex,
  getWeekdayName,
} from './DailyMenuSystem.js';
import {
  getConsoleById,
  getPowerUpById,
  getRoomUpgradeById,
  getTrophyById,
  JEEP_AVENGER,
} from './ShopCatalog.js';
import { ACHIEVEMENTS } from './AchievementsCatalog.js';

export const GameMode = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  MODAL: 'MODAL',
  PAUSED: 'PAUSED',
});

export const DayPhase = Object.freeze({
  MORNING: 'MORNING',
  HOME_LUNCH: 'HOME_LUNCH',
  AFTER_WORK: 'AFTER_WORK',
  EVENING: 'EVENING',
});

const STORAGE_KEY = 'casino_bero_life_v3';
const INITIAL_MONEY = 150;
export const MAX_PLAYS_PER_CONSOLE_DAY = 3;
export const MAX_PASSIVE_BONUS_PCT = 75;
export const MAX_MEAL_BET = 300;
export const MAX_ROULETTE_BET = 150;
export const MAX_BLACKJACK_BET = 200;

export const WEEKDAY_BEDTIME_MIN = 23 * 60; // 23:00 (Lunedì–Venerdì)
export const WEEKEND_BEDTIME_MIN = 26 * 60; // 02:00 (Sabato & Domenica)

function parseClockToMinutes(clockText) {
  if (typeof clockText !== 'string' || !clockText.includes(':')) return 7 * 60 + 30;
  const [hStr, mStr] = clockText.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 7 * 60 + 30;
  // 00:00..03:00 rappresentano la notte dopo mezzanotte (24:00..27:00)
  return (h < 5 ? h + 24 : h) * 60 + m;
}

function formatMinutesToClock(totalMinutes) {
  const normalized = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

function createEmptyMealProgress() {
  const out = {};
  for (const slot of MEAL_SLOTS) {
    out[slot.id] = {
      resolved: false,
      skippedByWork: false,
      pickedId: null,
      won: false,
      refunded: false,
      bet: 0,
      payout: 0,
      eliminatedIds: [],
      hintRevealed: false,
      activeOil2x: false,
      activeShield: false,
    };
  }
  return out;
}

function createDefaultJeepState() {
  return {
    owned: false,
    financed: false,
    paidAmount: 0,
    totalCost: 0,
    dailyRate: JEEP_AVENGER.dailyRate,
    missedPayments: 0,
    colorHex: '#f4c430',
    roofHex: '#16161d',
    sticker: 'VITA DA SOGNO',
  };
}

function createDefaultTodayFlags() {
  return {
    scrolledInsta: false,
    watchedDonnine: false,
    nerdedPc: false,
    checkedDiscord: false,
    dailyBonusPct: 0,
    morningOutcome: null,
    discordRumor: null,
    inpsTriggeredToday: false,
    scratchedToday: false,
    consolePlays: { switch: 0, ps5: 0, steamdeck: 0 },
  };
}

function computeDailyEvent(dayNumber, runSeed) {
  if (getWeekdayIndex(dayNumber) === 6) {
    return {
      id: 'domenica_nonna',
      title: '👵 Domenica dalla Nonna!',
      desc: 'Tavola imbandita speciale: +20% su tutte le vincite del menù oggi (e si fa fino alle 02:00!).',
      bonusPct: 20,
    };
  }
  const hash = (dayNumber * 37 + runSeed * 13) % 10;
  if (hash < 3) {
    return {
      id: 'offerta_finocchini',
      title: '🥬 Offerta Finocchini & Patate!',
      desc: 'La Friggitora ha fatto scorta al mercato: +20% extra se vinci con Finocchini o Patate Novelle!',
      bonusPct: 20,
    };
  }
  return null;
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export class GameState {
  constructor() {
    this.mode = GameMode.MENU;
    this._listeners = new Map();

    // Evento live temporaneo (Visita Fiscale INPS)
    this.inpsAlert = { active: false, timeLeft: 0 };

    const saved = this._loadLocalSave();
    this._applySaveObject(saved, false);
    this._saveLocal();
  }

  get chips() {
    return this.money;
  }

  get weekdayName() {
    return getWeekdayName(this.dayNumber);
  }

  _applySaveObject(saved, emitEvents = true) {
    this.runSeed = saved?.runSeed ?? Math.floor(Math.random() * 1000000);
    this.dayNumber = saved?.dayNumber ?? 1;
    this.currentMinutes = Number.isFinite(saved?.currentMinutes)
      ? saved.currentMinutes
      : parseClockToMinutes(saved?.clockText || '07:30');
    this.clockText = formatMinutesToClock(this.currentMinutes);
    this.dayPhase = saved?.dayPhase ?? DayPhase.MORNING;

    this.money = Number.isFinite(saved?.money) && saved.money >= 0 ? saved.money : INITIAL_MONEY;
    this.totalWon = saved?.totalWon ?? 0;

    this.leaveType = saved?.leaveType ?? null;
    this.leaveDaysLeft = saved?.leaveDaysLeft ?? 0;
    this.daysWorked = saved?.daysWorked ?? 0;
    this.giaguaroCount = saved?.giaguaroCount ?? 0;
    this.totalDaysOff = saved?.totalDaysOff ?? 0;
    this.totalMealWins = saved?.totalMealWins ?? 0;
    this.finocchiniWins = saved?.finocchiniWins ?? 0;
    this.inpsSurvived = saved?.inpsSurvived ?? 0;

    this.todayFlags = {
      ...createDefaultTodayFlags(),
      ...(saved?.todayFlags || {}),
      consolePlays: {
        switch: 0,
        ps5: 0,
        steamdeck: 0,
        ...(saved?.todayFlags?.consolePlays || {}),
      },
    };

    this.inventory = {
      sniff: 1,
      whatsapp: 0,
      oil2x: 0,
      sofaShield: 0,
      ...(saved?.inventory || {}),
    };

    this.trophies = Array.isArray(saved?.trophies) ? [...saved.trophies] : [];
    this.consoles = Array.isArray(saved?.consoles) ? [...saved.consoles] : [];
    this.roomUpgrades = Array.isArray(saved?.roomUpgrades) ? [...saved.roomUpgrades] : [];
    this.achievements = Array.isArray(saved?.achievements) ? [...saved.achievements] : [];
    this.jeep = {
      ...createDefaultJeepState(),
      ...(saved?.jeep || {}),
    };

    this.mealProgress = {
      ...createEmptyMealProgress(),
      ...(saved?.mealProgress || {}),
    };
    this.tripleteClaimed = Boolean(saved?.tripleteClaimed);
    this.dayMenu = generateGameDayMenu(this.dayNumber, this.runSeed);
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);
    this.inpsAlert = { active: false, timeLeft: 0 };

    if (emitEvents) {
      this._saveLocal();
      this._emit('inpsChange', { active: false, timeLeft: 0 });
      this._emit('chipsChange', { chips: this.money, delta: 0 });
      this._emit('unlocksChanged');
      this._emit('stateChange');
    }
  }

  resetProgress() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora errori storage
    }
    this._applySaveObject(null, true);
    this._emit('sound', 'click');
    this.notify('🔄 Partita resettata! Si riparte dal Giorno 1 con 150 €!', 'info');
  }

  exportSaveData() {
    return {
      version: 5,
      runSeed: this.runSeed,
      dayNumber: this.dayNumber,
      currentMinutes: this.currentMinutes,
      clockText: this.clockText,
      dayPhase: this.dayPhase,
      money: this.money,
      totalWon: this.totalWon,
      leaveType: this.leaveType,
      leaveDaysLeft: this.leaveDaysLeft,
      daysWorked: this.daysWorked,
      giaguaroCount: this.giaguaroCount,
      totalDaysOff: this.totalDaysOff,
      totalMealWins: this.totalMealWins,
      finocchiniWins: this.finocchiniWins,
      inpsSurvived: this.inpsSurvived,
      todayFlags: this.todayFlags,
      inventory: this.inventory,
      trophies: this.trophies,
      consoles: this.consoles,
      roomUpgrades: this.roomUpgrades,
      achievements: this.achievements,
      jeep: this.jeep,
      mealProgress: this.mealProgress,
      tripleteClaimed: this.tripleteClaimed,
    };
  }

  importCloudSave(cloudSave) {
    if (!cloudSave || typeof cloudSave !== 'object') return false;
    this._applySaveObject(cloudSave, true);
    return true;
  }

  _loadLocalSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  _saveLocal() {
    const payload = this.exportSaveData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora errori storage
    }
    this._emit('saveDirty', payload);
  }

  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => this._listeners.get(event)?.delete(handler);
  }

  _emit(event, payload) {
    const handlers = this._listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  setMode(nextMode) {
    if (this.mode === nextMode) return;
    const prevMode = this.mode;
    this.mode = nextMode;
    this._emit('modeChange', { mode: nextMode, prevMode });
  }

  canAfford(amount) {
    return this.money >= amount;
  }

  isWeekend() {
    const idx = getWeekdayIndex(this.dayNumber);
    return idx === 5 || idx === 6; // Sabato (5) o Domenica (6)
  }

  getBedtimeMinutes() {
    return this.isWeekend() ? WEEKEND_BEDTIME_MIN : WEEKDAY_BEDTIME_MIN;
  }

  getBedtimeLabel() {
    return this.isWeekend() ? '02:00' : '23:00';
  }

  isSleepyTime() {
    return this.dayPhase !== DayPhase.MORNING && this.currentMinutes >= this.getBedtimeMinutes();
  }

  setClockMinutes(minutes) {
    this.currentMinutes = Math.max(0, Math.round(minutes));
    this.clockText = formatMinutesToClock(this.currentMinutes);
  }

  /**
   * Fa avanzare l'orologio di `deltaMinutes` minuti (es. ad ogni puntata/giro/mano).
   * Alle 23:00 (02:00 Sabato e Domenica) il Berò ha sonno e deve andare a letto!
   */
  advanceClock(deltaMinutes) {
    if (this.dayPhase === DayPhase.MORNING) return false;
    const wasSleepy = this.isSleepyTime();
    const bedtime = this.getBedtimeMinutes();
    this.currentMinutes = Math.min(bedtime, this.currentMinutes + Math.max(0, Math.round(deltaMinutes)));
    this.clockText = formatMinutesToClock(this.currentMinutes);
    if (this.currentMinutes >= 20 * 60) {
      this.dayPhase = DayPhase.EVENING;
    }

    const nowSleepy = this.isSleepyTime();
    this._saveLocal();
    this._emit('stateChange');

    if (!wasSleepy && nowSleepy) {
      this._emit('sound', 'alarm');
      this.notify(
        `😴 Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a letto per iniziare il Giorno ${this.dayNumber + 1}!`,
        'error'
      );
      return true;
    }
    return false;
  }

  getPassiveBonusPct() {
    let pct = 0;
    for (const id of this.trophies) {
      const trophy = getTrophyById(id);
      if (trophy) pct += trophy.bonusPct;
    }
    for (const id of this.consoles) {
      const c = getConsoleById(id);
      if (c) pct += c.bonusPct;
    }
    for (const id of this.roomUpgrades) {
      const u = getRoomUpgradeById(id);
      if (u) pct += u.bonusPct;
    }
    if (this.jeep.owned) {
      pct += JEEP_AVENGER.bonusPct;
    }
    if (this.dailyEvent?.id === 'domenica_nonna') {
      pct += this.dailyEvent.bonusPct;
    }
    return Math.min(MAX_PASSIVE_BONUS_PCT, pct + (this.todayFlags.dailyBonusPct || 0));
  }

  getPassiveMultiplier() {
    return 1 + this.getPassiveBonusPct() / 100;
  }

  hasTrophy(trophyId) {
    return this.trophies.includes(trophyId);
  }

  hasConsole(consoleId) {
    return this.consoles.includes(consoleId);
  }

  hasRoomUpgrade(upgradeId) {
    return this.roomUpgrades.includes(upgradeId);
  }

  buyRoomUpgrade(upgradeId) {
    const item = getRoomUpgradeById(upgradeId);
    if (!item) return { ok: false, reason: 'Upgrade non trovato' };
    if (this.hasRoomUpgrade(upgradeId)) return { ok: false, reason: 'Già installato' };
    if (!this.canAfford(item.price)) {
      this.notify(`Ti servono ${item.price} € per ${item.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= item.price;
    this.roomUpgrades.push(upgradeId);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -item.price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`${item.icon} ${item.name} installato in Camera! (+${item.bonusPct}% vincite)`, 'win');
    return { ok: true };
  }

  claimScratchCardPrize() {
    if (this.todayFlags.scratchedToday) {
      return { ok: false, reason: 'Hai già grattato il biglietto gratis di oggi!' };
    }
    this.todayFlags.scratchedToday = true;

    const r = Math.random();
    let prize;
    const debt = this.getJeepRemainingDebt();

    if (r < 0.2 && debt > 0) {
      const discount = Math.min(500, debt);
      this.jeep.paidAmount += discount;
      if (this.getJeepRemainingDebt() <= 0) this.jeep.financed = false;
      prize = {
        icon: '🚙',
        title: `SCONTO RATA JEEP -${discount} €!`,
        desc: 'La finanziaria ha perso una fattura: debito ridotto!',
      };
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else if (r < 0.42) {
      const puPool = [
        { id: 'sniff', name: 'Annusa il Corridoio', icon: '👃' },
        { id: 'whatsapp', name: 'WhatsApp a Berò', icon: '📱' },
        { id: 'oil2x', name: 'Olio Bollente 2x', icon: '🍳' },
        { id: 'sofaShield', name: 'Polizza Divano', icon: '🛋️' },
      ];
      const picked = puPool[Math.floor(Math.random() * puPool.length)];
      this.inventory[picked.id] = (this.inventory[picked.id] || 0) + 1;
      prize = {
        icon: picked.icon,
        title: `POWER-UP GRATIS: ${picked.name}!`,
        desc: 'Aggiunto subito al tuo inventario per le prossime scommesse.',
      };
      this._emit('sound', 'win');
    } else if (r < 0.72) {
      this.money += 60;
      this.totalWon += 60;
      prize = { icon: '💶', title: 'HAI VINTO +60 €!', desc: 'Ottimo colpo al bar sotto casa!' };
      this._emit('sound', 'win');
    } else if (r < 0.92) {
      this.money += 120;
      this.totalWon += 120;
      prize = { icon: '💰', title: 'SUPER PREMIO +120 €!', desc: 'Oggi la fortuna gira dalla tua parte!' };
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      this.money += 250;
      this.totalWon += 250;
      prize = { icon: '🌟', title: 'JACKPOT DEL BAR +250 €!', desc: 'Colpaccio leggendario sul Gratta & Vinci!' };
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: 0 });
    this._emit('stateChange');
    this.notify(`🎟️ Gratta & Vinci: ${prize.title}`, 'win');
    return { ok: true, prize };
  }

  refreshDayMenu() {
    // Rigenera il menù solo se nessun pasto è stato ancora giocato oggi
    const anyPlayed = MEAL_SLOTS.some((s) => this.mealProgress[s.id]?.resolved);
    if (!anyPlayed) {
      this.dayMenu = generateGameDayMenu(this.dayNumber, this.runSeed);
      this._emit('stateChange');
    }
  }

  hasAchievement(achId) {
    return this.achievements.includes(achId);
  }

  getConsolePlaysLeft(consoleId) {
    const used = this.todayFlags.consolePlays?.[consoleId] || 0;
    return Math.max(0, MAX_PLAYS_PER_CONSOLE_DAY - used);
  }

  getJeepRemainingDebt() {
    if (!this.jeep.owned || !this.jeep.financed) return 0;
    return Math.max(0, this.jeep.totalCost - this.jeep.paidAmount);
  }

  _checkAchievements() {
    const checks = [
      ['first_win', this.totalMealWins >= 1],
      ['finocchini_king', this.finocchiniWins >= 1],
      ['giaguaro_3', this.giaguaroCount >= 3],
      ['sick_week', this.totalDaysOff >= 7],
      ['inps_survivor', this.inpsSurvived >= 1],
      ['console_gamer', this.consoles.length >= 2],
      ['jeep_owner', this.jeep.owned],
      ['jeep_paid', this.jeep.owned && this.getJeepRemainingDebt() === 0],
    ];

    let unlockedAny = false;
    for (const [id, met] of checks) {
      if (met && !this.achievements.includes(id)) {
        this.achievements.push(id);
        const meta = ACHIEVEMENTS.find((a) => a.id === id);
        if (meta) {
          this.money += meta.reward;
          this.totalWon += meta.reward;
          this.notify(`🏅 Obiettivo: ${meta.icon} ${meta.name} (+${meta.reward} €)!`, 'win');
          this._emit('sound', 'jackpot');
          this._emit('confetti');
        }
        unlockedAny = true;
      }
    }

    if (unlockedAny) {
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: 0 });
      this._emit('stateChange');
    }
  }

  // === JEEP AVENGER & CONSOLE ===

  buyJeepCash() {
    if (this.jeep.owned) return { ok: false, reason: 'Hai già la Jeep Avenger!' };
    if (!this.canAfford(JEEP_AVENGER.cashPrice)) {
      this.notify(`Servono ${JEEP_AVENGER.cashPrice.toLocaleString('it-IT')} € in contanti!`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= JEEP_AVENGER.cashPrice;
    this.jeep = {
      ...createDefaultJeepState(),
      owned: true,
      financed: false,
      paidAmount: JEEP_AVENGER.cashPrice,
      totalCost: JEEP_AVENGER.cashPrice,
      dailyRate: 0,
    };
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -JEEP_AVENGER.cashPrice });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify('🚙 JEEP AVENGER PRESA IN CONTANTI (27.000 €)! Vai a vederla nel Garage!', 'win');
    this._checkAchievements();
    return { ok: true };
  }

  buyJeepFinanced() {
    if (this.jeep.owned) return { ok: false, reason: 'Hai già la Jeep Avenger!' };
    this.jeep = {
      ...createDefaultJeepState(),
      owned: true,
      financed: true,
      paidAmount: 0,
      totalCost: JEEP_AVENGER.financeTotal,
      dailyRate: JEEP_AVENGER.dailyRate,
    };
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      `🚙 JEEP AVENGER PRESA A RATE! Totale 45.000 € (${JEEP_AVENGER.dailyRate} €/g). È già nel Garage!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  customizeJeep({ colorHex, roofHex, sticker }) {
    if (!this.jeep.owned) return false;
    if (colorHex) this.jeep.colorHex = colorHex;
    if (roofHex) this.jeep.roofHex = roofHex;
    if (sticker) this.jeep.sticker = sticker;
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this._emit('sound', 'click');
    this.notify(`🚙 Jeep Avenger personalizzata (${this.jeep.sticker})!`, 'win');
    return true;
  }

  payJeepInstallmentNow(payFull = false) {
    const remaining = this.getJeepRemainingDebt();
    if (remaining <= 0) return { ok: false };

    const amount = payFull ? remaining : Math.min(this.jeep.dailyRate, remaining);
    if (!this.canAfford(amount)) {
      this.notify(`Ti servono ${amount.toLocaleString('it-IT')} € per questo pagamento.`, 'error');
      return { ok: false };
    }

    this.money -= amount;
    this.jeep.paidAmount += amount;
    if (this.jeep.missedPayments > 0) {
      this.jeep.missedPayments = Math.max(0, this.jeep.missedPayments - 1);
    }

    const left = this.getJeepRemainingDebt();
    if (left <= 0) {
      this.jeep.financed = false;
      this.jeep.missedPayments = 0;
      this.notify('🎉 JEEP AVENGER ESTINTA AL 100%! Zero debiti, tutta tua!', 'win');
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      this.notify(
        `🚙 Pagati ${amount.toLocaleString('it-IT')} € di rata Jeep (residuo: ${left.toLocaleString('it-IT')} €)`,
        'info'
      );
      this._emit('sound', 'click');
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -amount });
    this._emit('stateChange');
    this._checkAchievements();
    return { ok: true };
  }

  buyConsole(consoleId) {
    const consoleItem = getConsoleById(consoleId);
    if (!consoleItem) return { ok: false, reason: 'Console non trovata' };
    if (this.hasConsole(consoleId)) return { ok: false, reason: 'Già acquistata' };
    if (!this.canAfford(consoleItem.price)) {
      this.notify(`Ti servono ${consoleItem.price} € per ${consoleItem.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= consoleItem.price;
    this.consoles.push(consoleId);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -consoleItem.price });
    this._emit('unlocksChanged');
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify(
      `${consoleItem.icon} ${consoleItem.name} acquistata! Mini-gioco "${consoleItem.gameTitle}" sbloccato!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  recordConsoleMiniGame(consoleId, earnedEuro, label) {
    if (!this.hasConsole(consoleId)) return { ok: false, reason: 'Console non posseduta' };
    if (this.isSleepyTime()) {
      return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}, hai sonno! Vai a letto.` };
    }
    if (this.getConsolePlaysLeft(consoleId) <= 0) {
      return { ok: false, reason: 'Hai già giocato 3 volte oggi su questa console!' };
    }

    this.todayFlags.consolePlays[consoleId] = (this.todayFlags.consolePlays[consoleId] || 0) + 1;
    const reward = Math.max(0, Math.min(110, Math.round(earnedEuro)));
    if (reward > 0) {
      this.money += reward;
      this.totalWon += reward;
      this._emit('sound', 'win');
    }

    if (this.dayPhase !== DayPhase.MORNING) {
      this.advanceClock(25);
    }
    this._saveLocal();
    if (reward > 0) {
      this._emit('chipsChange', { chips: this.money, delta: reward });
    }
    this._emit('stateChange');
    if (label) {
      this.notify(label, reward > 0 ? 'win' : 'info');
    }
    return { ok: true, reward };
  }

  // === MATTINA, LAVORO IN SERRA & CHIAMATA DEL CAPO ===

  doScrollInstagram() {
    if (this.todayFlags.scrolledInsta) {
      return { ok: false, text: 'Hai già scrollato 40 reel stamattina!' };
    }
    this.todayFlags.scrolledInsta = true;
    this.setClockMinutes(7 * 60 + 50);
    this.todayFlags.dailyBonusPct += 3;
    this._emit('sound', 'click');
    this._saveLocal();
    this._emit('stateChange');
    const quotes = [
      'Hai scrollato Instagram per 20 minuti sotto le coperte. (+3% bonus menù oggi!)',
      'Reel di ricette toscane alle 7:45: ti è già venuta fame! (+3% bonus menù oggi!)',
      'Hai mandato 6 meme nel gruppo mentre tutti sono già in ufficio. (+3% bonus menù oggi!)',
    ];
    return { ok: true, text: randomFrom(quotes) };
  }

  doWatchDonnine() {
    if (this.todayFlags.watchedDonnine) {
      return { ok: false, text: 'Basta per stamattina, altrimenti ti si scalda il telefono!' };
    }
    this.todayFlags.watchedDonnine = true;
    this.setClockMinutes(8 * 60 + 5);
    this.todayFlags.dailyBonusPct += 7;
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    this._emit('stateChange');
    return {
      ok: true,
      text: 'Like tattici delle 8 di mattina: morale di Berò alle stelle! (+7% bonus menù oggi!)',
    };
  }

  chooseGiaguaro(excuseResult = null) {
    this.giaguaroCount += 1;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);

    let extraText = '';
    if (excuseResult) {
      if (excuseResult.delta > 0) {
        this.money += excuseResult.delta;
        this.totalWon += excuseResult.delta;
        extraText = ` ${excuseResult.message}`;
        this._emit('chipsChange', { chips: this.money, delta: excuseResult.delta });
      } else if (excuseResult.delta < 0) {
        const fine = Math.min(this.money, Math.abs(excuseResult.delta));
        this.money -= fine;
        extraText = ` ${excuseResult.message}`;
        this._emit('chipsChange', { chips: this.money, delta: -fine });
      } else {
        extraText = ` ${excuseResult.message}`;
      }
    }

    this.todayFlags.morningOutcome = {
      type: 'giaguaro',
      title: '🐆 MOSSA DEL GIAGUARO RIUSCITA!',
      description: `Hai ignorato 7 sveglie di fila saltando il lavoro! Ti svegli alle 12:30 pronto per il Pranzo della Friggitora.${extraText}`,
    };
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify('🐆 Mossa del Giaguaro! Ti svegli alle 12:30, Pranzo salvo!', 'win');
    this._checkAchievements();
    return this.todayFlags.morningOutcome;
  }

  /**
   * Applica l'esito del mini-gioco lampo in Serra di Fiori.
   * outcome: 'worked' | 'sick' | 'injury' | 'fake_caught'
   */
  applyWorkShiftOutcome(outcome, bonusFromDrive = 0) {
    if (outcome === 'injury') {
      this.leaveType = 'injury';
      this.leaveDaysLeft = 14;
      this.totalDaysOff += 1;
      const inail = 45;
      this.money += inail;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.setClockMinutes(12 * 60 + 30);
      this.todayFlags.morningOutcome = {
        type: 'injury',
        title: '🩹 INFORTUNIO COL MULETTO! (14 GIORNI A CASA)',
        description: `Capriola memorabile tra i vasi di ficus! Sei in infortunio per 2 settimane (+${inail} € INAIL oggi). Tornato a casa in tempo per il Pranzo!`,
      };
      this._emit('sound', 'jackpot');
      this._emit('confetti');
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: inail });
      this._emit('stateChange');
      this._checkAchievements();
      return this.todayFlags.morningOutcome;
    }

    if (outcome === 'sick') {
      const weekdayIdx = getWeekdayIndex(this.dayNumber);
      const daysUntilSunday = 7 - weekdayIdx;
      this.leaveType = 'sick';
      this.leaveDaysLeft = daysUntilSunday;
      this.totalDaysOff += 1;
      const mutua = 35;
      this.money += mutua;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.setClockMinutes(12 * 60 + 30);
      this.todayFlags.morningOutcome = {
        type: 'sick',
        title: `🤒 MALATTIA PER IL RESTO DELLA SETTIMANA! (${daysUntilSunday}g)`,
        description: `Colpo d'aria tra i gerani! Riposo fino a Domenica (+${mutua} € mutua oggi). Attento alla Visita Fiscale INPS mentre giri in cucina!`,
      };
      this._emit('sound', 'win');
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: mutua });
      this._emit('stateChange');
      this._checkAchievements();
      return this.todayFlags.morningOutcome;
    }

    // Turno completato (o finta caduta scoperta dal capo -> paga ridotta)
    const jeepExtra = this.jeep.owned ? JEEP_AVENGER.workBonusEuro : 0;
    const basePay = outcome === 'fake_caught' ? 45 : 80 + bonusFromDrive;
    const pay = basePay + jeepExtra;
    this.daysWorked += 1;
    this.money += pay;
    this.dayPhase = DayPhase.AFTER_WORK;
    this.setClockMinutes(16 * 60 + 30);

    this.mealProgress.pranzo.resolved = true;
    this.mealProgress.pranzo.skippedByWork = true;

    this.todayFlags.morningOutcome = {
      type: 'worked',
      title:
        outcome === 'fake_caught'
          ? `🤨 FINTA SCOPERTA DAL CAPO! (+${pay} €)`
          : `🚜 TURNO IN SERRA COMPLETATO (+${pay} €)`,
      description:
        outcome === 'fake_caught'
          ? `Il Capo ti ha visto buttarti a rallentatore sui fiori: ti ha fatto finire il turno! Pranzo saltato (dato dal lavoro), torni alle 16:30.`
          : `Ottima guida sul muletto${jeepExtra > 0 ? ` (+${jeepExtra} € arrivando con la Jeep Avenger!)` : ''}. Il pranzo te l'ha dato il lavoro (Pranzo saltato). Sei a casa alle 16:30!`,
    };
    this._emit('sound', outcome === 'fake_caught' ? 'loss' : 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: pay });
    this._emit('stateChange');
    return this.todayFlags.morningOutcome;
  }

  chooseStayHomeOnLeave() {
    const isInjury = this.leaveType === 'injury';
    const allowance = isInjury ? 45 : 35;
    this.money += allowance;
    this.totalDaysOff += 1;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);
    this.todayFlags.morningOutcome = {
      type: this.leaveType,
      title: isInjury
        ? `🩹 INFORTUNIO IN CORSO (${this.leaveDaysLeft}g rimasti)`
        : `🤒 MALATTIA IN CORSO (${this.leaveDaysLeft}g rimasti)`,
      description: isInjury
        ? `Niente muletto oggi! Indennità INAIL +${allowance} € accreditata. Tutta la giornata libera tra PC, Console e Cucina!`
        : `Riposo fino a Domenica! Mutua +${allowance} € accreditata. Occhio a eventuali Visite Fiscali INPS!`,
    };
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: allowance });
    this._emit('stateChange');
    this._checkAchievements();
    return this.todayFlags.morningOutcome;
  }

  // === VISITA FISCALE INPS (EVENTO 3D A TEMPO!) ===

  triggerInpsVisit() {
    if (this.inpsAlert.active || this.todayFlags.inpsTriggeredToday) return false;
    this.todayFlags.inpsTriggeredToday = true;
    this.inpsAlert = { active: true, timeLeft: 13 };
    this._emit('sound', 'alert');
    this._emit('inpsChange', this.inpsAlert);
    this.notify('🚨 VISITA FISCALE INPS! Corri al LETTO in Camera di Berò entro 13s!', 'error');
    return true;
  }

  surviveInpsVisit() {
    if (!this.inpsAlert.active) return;
    this.inpsAlert = { active: false, timeLeft: 0 };
    this.inpsSurvived += 1;
    const bonus = 100;
    this.money += bonus;
    this.totalWon += bonus;
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('inpsChange', this.inpsAlert);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._emit('stateChange');
    this.notify(`🛏️ MEDICO INPS FREGATO! Ti ha trovato sotto le coperte (+${bonus} €)!`, 'win');
    this._checkAchievements();
  }

  failInpsVisit() {
    if (!this.inpsAlert.active) return;
    this.inpsAlert = { active: false, timeLeft: 0 };
    const fine = Math.min(this.money, 60);
    this.money -= fine;
    this._emit('sound', 'loss');
    this._emit('inpsChange', this.inpsAlert);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -fine });
    this._emit('stateChange');
    this.notify(`🚨 BECCATO FUORI DAL LETTO! Multa INPS -${fine} €!`, 'error');
  }

  // === PC GAMING ===

  doNerdAtPc() {
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a dormire.` };
    }
    if (this.todayFlags.nerdedPc) {
      return { ok: false, message: 'Hai già fatto la tua sessione ranked di oggi!' };
    }
    this.todayFlags.nerdedPc = true;
    const dropMoney = 20;
    this.money += dropMoney;
    this.todayFlags.dailyBonusPct += 8;
    this.advanceClock(60);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: dropMoney });
    this._emit('stateChange');
    this.notify(`🖥️ Sessione nerd sul triplo monitor (+1h)! +${dropMoney} € e +8% bonus menù oggi!`, 'win');
    return {
      ok: true,
      message: `Partita epica sul setup a 3 schermi (+60 min)! Hai guadagnato +${dropMoney} € vendendo skin e +8% sulle vincite del menù.`,
    };
  }

  doCheckDiscord() {
    if (this.todayFlags.checkedDiscord) {
      return { ok: false, message: 'Hai già spulciato Discord oggi!' };
    }
    const openSlot = MEAL_SLOTS.find((s) => !this.mealProgress[s.id].resolved);
    if (!openSlot) {
      return { ok: false, message: 'Hai già svelato tutti i pasti di oggi! Vai a dormire per il giorno dopo.' };
    }
    this.todayFlags.checkedDiscord = true;
    const meal = this.dayMenu.meals[openSlot.id];
    const rumor = `Gli amici su Discord scommettono che a ${openSlot.label} ci sarà qualcosa di tipo "${meal.winner.tag}"... (${meal.winner.hint})`;
    this.todayFlags.discordRumor = rumor;
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`💬 Indizio da Discord su ${openSlot.label}!`, 'info');
    return { ok: true, message: rumor };
  }

  // === PASSAGGIO AL GIORNO SUCCESSIVO ===

  advanceToNextDay() {
    this.inpsAlert = { active: false, timeLeft: 0 };
    this._emit('inpsChange', this.inpsAlert);

    if (this.leaveType && this.leaveDaysLeft > 0) {
      this.leaveDaysLeft -= 1;
      if (this.leaveDaysLeft <= 0) {
        this.leaveType = null;
        this.leaveDaysLeft = 0;
      }
    }

    let jeepRateMsg = null;
    const remaining = this.getJeepRemainingDebt();
    if (remaining > 0) {
      const due = Math.min(this.jeep.dailyRate, remaining);
      if (this.money >= due) {
        this.money -= due;
        this.jeep.paidAmount += due;
        const leftAfter = this.getJeepRemainingDebt();
        if (leftAfter <= 0) {
          this.jeep.financed = false;
          this.jeep.missedPayments = 0;
          jeepRateMsg = '🎉 Ultima rata della Jeep Avenger pagata! Ora è 100% tua!';
        } else {
          jeepRateMsg = `🚙 Rata Jeep Avenger: -${due} € (residuo: ${leftAfter.toLocaleString('it-IT')} €)`;
        }
      } else {
        this.jeep.missedPayments += 1;
        jeepRateMsg = `⚠️ Rata Jeep (${due} €) saltata! Finanziaria furiosa (arretrati: ${this.jeep.missedPayments})`;
      }
    }

    this.dayNumber += 1;
    this.setClockMinutes(7 * 60 + 30);
    this.dayPhase = DayPhase.MORNING;
    this.todayFlags = createDefaultTodayFlags();
    this.mealProgress = createEmptyMealProgress();
    this.tripleteClaimed = false;
    this.dayMenu = generateGameDayMenu(this.dayNumber, this.runSeed);
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: 0 });
    this._emit('dayChanged', { dayNumber: this.dayNumber });
    this._emit('stateChange');
    this._checkAchievements();

    if (jeepRateMsg) {
      this.notify(jeepRateMsg, jeepRateMsg.startsWith('⚠️') ? 'error' : 'info');
    }
  }

  // === ECONOMIA, SHOP & SCOMMESSE ===

  spendChips(amount) {
    if (!this.canAfford(amount)) return false;
    this.money -= amount;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -amount });
    this._emit('stateChange');
    return true;
  }

  addChips(amount) {
    if (amount <= 0) return;
    this.money += amount;
    this.totalWon += amount;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: amount });
    this._emit('stateChange');
  }

  refillEmergencyChips() {
    if (this.money >= 20) {
      this.notify('Hai ancora soldi! La Friggitora non apre il portafoglio.', 'info');
      return false;
    }
    const bonus = 50;
    this.money += bonus;
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._emit('stateChange');
    this.notify(`Paghetta della Mamma: +${bonus} € accreditati!`, 'win');
    return true;
  }

  buyPowerUp(powerUpId) {
    const item = getPowerUpById(powerUpId);
    if (!item) return { ok: false, reason: 'Oggetto non trovato' };
    if (!this.canAfford(item.price)) {
      this.notify(`Ti servono ${item.price} € per ${item.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= item.price;
    this.inventory[powerUpId] = (this.inventory[powerUpId] || 0) + 1;
    this._emit('sound', 'click');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -item.price });
    this._emit('stateChange');
    this.notify(`Acquistato: ${item.icon} ${item.name}!`, 'win');
    return { ok: true };
  }

  buyTrophy(trophyId) {
    const trophy = getTrophyById(trophyId);
    if (!trophy) return { ok: false, reason: 'Premio non trovato' };
    if (this.hasTrophy(trophyId)) return { ok: false, reason: 'Già sbloccato' };
    if (!this.canAfford(trophy.price)) {
      this.notify(`Ti servono ${trophy.price} € per sbloccare ${trophy.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= trophy.price;
    this.trophies.push(trophyId);
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -trophy.price });
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this.notify(`Premio sbloccato! ${trophy.icon} ${trophy.name} (+${trophy.bonusPct}% vincite)`, 'win');
    return { ok: true };
  }

  getMealData(mealId) {
    return {
      menu: this.dayMenu.meals[mealId],
      progress: this.mealProgress[mealId],
    };
  }

  usePowerUpOnMeal(mealId, powerUpId) {
    const meal = this.dayMenu.meals[mealId];
    const progress = this.mealProgress[mealId];
    if (!meal || !progress || progress.resolved) {
      return { ok: false, message: 'Questo pasto non è più giocabile oggi.' };
    }

    const owned = this.inventory[powerUpId] || 0;
    if (owned <= 0) {
      return { ok: false, message: 'Non ne hai nell’inventario! Compralo al Negozio di Berò.' };
    }

    if (powerUpId === 'sniff') {
      const removable = meal.candidates.filter(
        (c) => c.id !== meal.winnerId && !progress.eliminatedIds.includes(c.id)
      );
      if (removable.length < 2) {
        return { ok: false, message: 'Hai già scremato quasi tutto questo menù!' };
      }
      progress.eliminatedIds = [...progress.eliminatedIds, ...removable.slice(0, 2).map((c) => c.id)];
      this.inventory.sniff -= 1;
      this._emit('sound', 'sizzle');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('👃 Annusato il corridoio: 2 piatti sbagliati eliminati!', 'win');
      return { ok: true };
    }

    if (powerUpId === 'whatsapp') {
      if (progress.hintRevealed) {
        return { ok: false, message: 'Berò ti ha già mandato l’indizio per questo pasto!' };
      }
      progress.hintRevealed = true;
      this.inventory.whatsapp -= 1;
      this._emit('sound', 'whatsapp');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('📱 Berò ha risposto su WhatsApp! Leggi l’indizio.', 'win');
      return { ok: true };
    }

    if (powerUpId === 'oil2x') {
      if (progress.activeOil2x) {
        return { ok: false, message: 'Olio Bollente 2x già attivo su questo pasto!' };
      }
      progress.activeOil2x = true;
      this.inventory.oil2x -= 1;
      this._emit('sound', 'sizzle');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('🍳 Olio Bollente attivo: vincita raddoppiata (2x)!', 'win');
      return { ok: true };
    }

    if (powerUpId === 'sofaShield') {
      if (progress.activeShield) {
        return { ok: false, message: 'Polizza Divano già attiva su questo pasto!' };
      }
      progress.activeShield = true;
      this.inventory.sofaShield -= 1;
      this._emit('sound', 'click');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('🛋️ Polizza Divano attiva: rimborso garantito se sbagli!', 'win');
      return { ok: true };
    }

    return { ok: false, message: 'Power-up sconosciuto.' };
  }

  placeMealBet(mealId, dishId, betAmount) {
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! Hai sonno, vai a letto!` };
    }
    const meal = this.dayMenu.meals[mealId];
    const progress = this.mealProgress[mealId];
    if (!meal || !progress) return { ok: false, message: 'Pasto non valido.' };
    if (progress.skippedByWork) return { ok: false, message: 'Pranzo saltato: oggi hai pranzato al lavoro!' };
    if (progress.resolved) return { ok: false, message: 'Hai già scommesso su questo pasto.' };
    const cappedBet = Math.min(betAmount, MAX_MEAL_BET);
    if (cappedBet <= 0 || !this.canAfford(cappedBet)) {
      return { ok: false, message: 'Fondi insufficienti per questa puntata.' };
    }

    const picked = meal.candidates.find((c) => c.id === dishId);
    if (!picked) return { ok: false, message: 'Seleziona un piatto valido.' };

    this.money -= cappedBet;
    progress.resolved = true;
    progress.pickedId = dishId;
    progress.bet = cappedBet;

    // Ogni pasto fa avanzare il tempo (almeno +35 min, rispettando gli orari del pasto)
    if (mealId === 'pranzo') {
      this.setClockMinutes(Math.max(this.currentMinutes + 35, 13 * 60 + 45));
    } else if (mealId === 'merenda') {
      this.setClockMinutes(Math.max(this.currentMinutes + 35, 17 * 60 + 15));
    } else if (mealId === 'cena') {
      this.setClockMinutes(Math.max(this.currentMinutes + 40, 20 * 60 + 45));
    }
    this.advanceClock(0);

    const won = dishId === meal.winnerId;
    progress.won = won;

    let quote = '';
    let tripleteBonus = 0;

    if (won) {
      const oilMult = progress.activeOil2x ? 1.5 : 1;
      const finocchiniEventMult =
        this.dailyEvent?.id === 'offerta_finocchini' && picked.isSignature ? 1.2 : 1;
      const passiveMult = this.getPassiveMultiplier();
      const payout = Math.round(cappedBet * picked.odds * oilMult * passiveMult * finocchiniEventMult);

      progress.payout = payout;
      this.money += payout;
      this.totalWon += payout;
      this.totalMealWins += 1;
      if (picked.isSignature) this.finocchiniWins += 1;
      quote = randomFrom(BERO_QUOTES.win);

      const allWon = MEAL_SLOTS.every((s) => this.mealProgress[s.id].won);
      if (allWon && !this.tripleteClaimed) {
        this.tripleteClaimed = true;
        tripleteBonus = 100;
        this.money += tripleteBonus;
        this.totalWon += tripleteBonus;
      }

      this._emit('sound', tripleteBonus > 0 ? 'jackpot' : 'win');
      this._emit('confetti');

      this.notify(
        tripleteBonus > 0
          ? `TRIPLETE DELLA MAMMA! +${payout} € (+${tripleteBonus} € bonus)!`
          : `PRESO! ${meal.winner.icon} ${meal.winner.name} — Hai vinto +${payout} €!`,
        'win'
      );
    } else if (progress.activeShield) {
      progress.refunded = true;
      progress.payout = cappedBet;
      this.money += cappedBet;
      quote = randomFrom(BERO_QUOTES.refund);
      this._emit('sound', 'click');
      this.notify(
        `🛋️ Polizza Divano! Era ${meal.winner.name}, ma ti rimborsiamo ${cappedBet} €!`,
        'info'
      );
    } else {
      progress.payout = 0;
      quote = randomFrom(BERO_QUOTES.loss);
      this._emit('sound', 'loss');
      this.notify(`Era ${meal.winner.icon} ${meal.winner.name}!`, 'loss');
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: won ? progress.payout - cappedBet : -cappedBet });
    this._emit('stateChange');
    this._checkAchievements();

    return {
      ok: true,
      won,
      refunded: progress.refunded,
      payout: progress.payout,
      tripleteBonus,
      winner: meal.winner,
      quote,
    };
  }

  areAllMealsResolved() {
    return MEAL_SLOTS.every((s) => this.mealProgress[s.id].resolved);
  }

  notify(message, tone = 'info') {
    this._emit('notification', { message, tone });
  }

  emitSound(name) {
    this._emit('sound', name);
  }

  emitConfetti() {
    this._emit('confetti');
  }

  dispose() {
    this._listeners.clear();
  }
}

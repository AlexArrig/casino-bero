import { BERO_QUOTES, MEAL_SLOTS } from './data/menuCatalog.js';
import {
  generateGameDayMenu,
  getWeekdayIndex,
  getWeekdayName,
} from './DailyMenuSystem.js';
import { getPowerUpById, getTrophyById, TROPHIES } from './ShopCatalog.js';

export const GameMode = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  MODAL: 'MODAL',
  PAUSED: 'PAUSED',
});

export const DayPhase = Object.freeze({
  MORNING: 'MORNING',       // 07:30 a letto in Camera di Berò
  HOME_LUNCH: 'HOME_LUNCH', // 12:30 a casa (Mossa del Giaguaro / Malattia / Infortunio)
  AFTER_WORK: 'AFTER_WORK', // 16:30 tornato dal lavoro in serra (pranzo saltato)
  EVENING: 'EVENING',       // 20:30 sera / cena / pronto per dormire
});

const STORAGE_KEY = 'casino_bero_life_v3';
const INITIAL_MONEY = 150;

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

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export class GameState {
  constructor() {
    this.mode = GameMode.MENU;
    this._listeners = new Map();

    const saved = this._loadSave();

    this.runSeed = saved?.runSeed ?? Math.floor(Math.random() * 1000000);
    this.dayNumber = saved?.dayNumber ?? 1;
    this.clockText = saved?.clockText ?? '07:30';
    this.dayPhase = saved?.dayPhase ?? DayPhase.MORNING;

    this.money = saved?.money ?? INITIAL_MONEY;
    this.totalWon = saved?.totalWon ?? 0;

    // Stato lavoro / malattia / infortunio
    this.leaveType = saved?.leaveType ?? null; // null | 'sick' | 'injury'
    this.leaveDaysLeft = saved?.leaveDaysLeft ?? 0;
    this.daysWorked = saved?.daysWorked ?? 0;
    this.giaguaroCount = saved?.giaguaroCount ?? 0;

    // Azioni mattutine & buff giornalieri
    this.todayFlags = {
      scrolledInsta: false,
      watchedDonnine: false,
      nerdedPc: false,
      checkedDiscord: false,
      dailyBonusPct: 0,
      morningOutcome: null,
      ...(saved?.todayFlags || {}),
    };

    this.inventory = {
      sniff: 1,
      whatsapp: 0,
      oil2x: 0,
      sofaShield: 0,
      ...(saved?.inventory || {}),
    };
    this.trophies = Array.isArray(saved?.trophies) ? [...saved.trophies] : [];

    this.mealProgress = {
      ...createEmptyMealProgress(),
      ...(saved?.mealProgress || {}),
    };
    this.tripleteClaimed = Boolean(saved?.tripleteClaimed);

    this.dayMenu = generateGameDayMenu(this.dayNumber, this.runSeed);
    this._save();
  }

  get chips() {
    return this.money;
  }

  get weekdayName() {
    return getWeekdayName(this.dayNumber);
  }

  _loadSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      if (!Number.isFinite(parsed.money) || parsed.money < 0) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  _save() {
    try {
      const payload = {
        runSeed: this.runSeed,
        dayNumber: this.dayNumber,
        clockText: this.clockText,
        dayPhase: this.dayPhase,
        money: this.money,
        totalWon: this.totalWon,
        leaveType: this.leaveType,
        leaveDaysLeft: this.leaveDaysLeft,
        daysWorked: this.daysWorked,
        giaguaroCount: this.giaguaroCount,
        todayFlags: this.todayFlags,
        inventory: this.inventory,
        trophies: this.trophies,
        mealProgress: this.mealProgress,
        tripleteClaimed: this.tripleteClaimed,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora errori localStorage
    }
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

  getPassiveBonusPct() {
    let pct = 0;
    for (const id of this.trophies) {
      const trophy = getTrophyById(id);
      if (trophy) pct += trophy.bonusPct;
    }
    return pct + (this.todayFlags.dailyBonusPct || 0);
  }

  getTrophyOnlyBonusPct() {
    let pct = 0;
    for (const id of this.trophies) {
      const trophy = getTrophyById(id);
      if (trophy) pct += trophy.bonusPct;
    }
    return pct;
  }

  getPassiveMultiplier() {
    return 1 + this.getPassiveBonusPct() / 100;
  }

  hasTrophy(trophyId) {
    return this.trophies.includes(trophyId);
  }

  getStatusBadgeText() {
    if (this.leaveType === 'injury') {
      return `🩹 Infortunio (${this.leaveDaysLeft}g)`;
    }
    if (this.leaveType === 'sick') {
      return `🤒 Malattia (${this.leaveDaysLeft}g)`;
    }
    return `🚜 Turno Serra`;
  }

  // === AZIONI MATTUTINE A LETTO (07:30) ===

  doScrollInstagram() {
    if (this.todayFlags.scrolledInsta) {
      return { ok: false, text: 'Hai già scrollato 40 reel stamattina!' };
    }
    this.todayFlags.scrolledInsta = true;
    this.clockText = '07:50';
    this.todayFlags.dailyBonusPct += 5;
    this._save();
    this._emit('stateChange');
    const quotes = [
      'Hai scrollato Instagram per 20 minuti sotto le coperte. (+5% bonus vincite oggi!)',
      'Reel di ricette toscane alle 7:45: ti è già venuta fame! (+5% bonus vincite oggi!)',
      'Hai mandato 6 meme nel gruppo mentre tutti sono già in ufficio. (+5% bonus oggi!)',
    ];
    return { ok: true, text: randomFrom(quotes) };
  }

  doWatchDonnine() {
    if (this.todayFlags.watchedDonnine) {
      return { ok: false, text: 'Basta per stamattina, altrimenti ti si scalda il telefono!' };
    }
    this.todayFlags.watchedDonnine = true;
    this.clockText = '08:05';
    this.todayFlags.dailyBonusPct += 15;
    this._save();
    this._emit('stateChange');
    return {
      ok: true,
      text: 'Like tattici delle 8 di mattina: morale di Berò alle stelle! (+15% bonus vincite oggi!)',
    };
  }

  /**
   * Scelta "Mossa del Giaguaro": fai finta di non sentire le sveglie e salti il lavoro!
   */
  chooseGiaguaro() {
    this.giaguaroCount += 1;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.clockText = '12:30';
    this.todayFlags.morningOutcome = {
      type: 'giaguaro',
      title: '🐆 MOSSA DEL GIAGUARO RIUSCITA!',
      description:
        'Hai ignorato 7 sveglie di fila e finto di non sentire nulla. Zero lavoro oggi: ti svegli alle 12:30 pronto per il Pranzo della Friggitora!',
    };
    this._save();
    this._emit('stateChange');
    this.notify('🐆 Mossa del Giaguaro! Ti svegli alle 12:30, Pranzo salvo!', 'win');
    return this.todayFlags.morningOutcome;
  }

  /**
   * Scelta "Vai a Lavoro" (Operatore di muletto in serra di fiori, 7/7).
   * Probabilità:
   * - 20%: Malattia per il resto della settimana
   * - 12%: Infortunio per 2 settimane (14 giorni)
   * - 68%: Lavori, guadagni soldi (+80 €), Pranzo saltato (dato dal lavoro), torni alle 16:30
   */
  chooseGoToWork() {
    if (this.leaveType) {
      return this.chooseStayHomeOnLeave();
    }

    const roll = Math.random();

    if (roll < 0.12) {
      // INFORTUNIO: 2 settimane (14 giorni)
      this.leaveType = 'injury';
      this.leaveDaysLeft = 14;
      const inail = 45;
      this.money += inail;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.clockText = '12:30';
      this.todayFlags.morningOutcome = {
        type: 'injury',
        title: '🩹 INFORTUNIO COL MULETTO! (14 GIORNI A CASA)',
        description: `Retromarcia eroica tra i vasi di ficus nella serra! Sei in infortunio per 2 settimane intere (+${inail} € INAIL oggi). Tornato a casa in tempo anche per il Pranzo!`,
      };
      this._save();
      this._emit('chipsChange', { chips: this.money, delta: inail });
      this._emit('stateChange');
      this.notify(`🩹 Infortunio in serra! 14 giorni a casa +${inail} € INAIL!`, 'win');
      return this.todayFlags.morningOutcome;
    }

    if (roll < 0.32) {
      // MALATTIA: per il resto della settimana (fino a Domenica inclusa)
      const weekdayIdx = getWeekdayIndex(this.dayNumber);
      const daysUntilSunday = 7 - weekdayIdx; // Lunedì=7, ..., Domenica=1
      this.leaveType = 'sick';
      this.leaveDaysLeft = daysUntilSunday;
      const mutua = 35;
      this.money += mutua;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.clockText = '12:30';
      this.todayFlags.morningOutcome = {
        type: 'sick',
        title: `🤒 MALATTIA PER IL RESTO DELLA SETTIMANA! (${daysUntilSunday}g)`,
        description: `Colpo d'aria tra i gerani della serra! Il medico ti manda a casa fino a Domenica (+${mutua} € di mutua oggi). Pranzo della Friggitora salvo!`,
      };
      this._save();
      this._emit('chipsChange', { chips: this.money, delta: mutua });
      this._emit('stateChange');
      this.notify(`🤒 Malattia fino a Domenica! +${mutua} € mutua`, 'win');
      return this.todayFlags.morningOutcome;
    }

    // LAVORO NORMALE: guadagni soldi, ma il pranzo si salta (dato dal lavoro)
    const pay = 80;
    this.daysWorked += 1;
    this.money += pay;
    this.dayPhase = DayPhase.AFTER_WORK;
    this.clockText = '16:30';

    // Il pranzo si salta ed è dato dal lavoro
    this.mealProgress.pranzo.resolved = true;
    this.mealProgress.pranzo.skippedByWork = true;

    this.todayFlags.morningOutcome = {
      type: 'worked',
      title: `🚜 TURNO IN SERRA COMPLETATO (+${pay} €)`,
      description: `Hai scaricato bancali di fiori sul muletto tutto il giorno! Il pranzo te l'ha dato il lavoro (Pranzo saltato). Ora sei tornato a casa alle 16:30: puoi nerdare al PC o andare in Cucina per Merenda e Cena!`,
    };
    this._save();
    this._emit('chipsChange', { chips: this.money, delta: pay });
    this._emit('stateChange');
    this.notify(`🚜 Paga della serra: +${pay} €! (Pranzo saltato)`, 'win');
    return this.todayFlags.morningOutcome;
  }

  /**
   * Mattina quando sei già in Malattia o Infortunio: prendi l'indennità e resti a casa!
   */
  chooseStayHomeOnLeave() {
    const isInjury = this.leaveType === 'injury';
    const allowance = isInjury ? 45 : 35;
    this.money += allowance;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.clockText = '12:30';
    this.todayFlags.morningOutcome = {
      type: this.leaveType,
      title: isInjury
        ? `🩹 INFORTUNIO IN CORSO (${this.leaveDaysLeft}g rimasti)`
        : `🤒 MALATTIA IN CORSO (${this.leaveDaysLeft}g rimasti)`,
      description: isInjury
        ? `Niente muletto oggi! Indennità INAIL +${allowance} € accreditata. Hai tutta la giornata libera tra PC e Cucina della Friggitora!`
        : `Riposo assoluto sul divano fino a Domenica! Mutua +${allowance} € accreditata. Pronto per il Pranzo della Friggitora!`,
    };
    this._save();
    this._emit('chipsChange', { chips: this.money, delta: allowance });
    this._emit('stateChange');
    this.notify(
      isInjury
        ? `🩹 Indennità infortunio: +${allowance} €!`
        : `🤒 Indennità malattia: +${allowance} €!`,
      'win'
    );
    return this.todayFlags.morningOutcome;
  }

  // === ATTIVITÀ PC DA GAMING IN CAMERA DI BERÒ ===

  doNerdAtPc() {
    if (this.todayFlags.nerdedPc) {
      return { ok: false, message: 'Hai già fatto la tua sessione ranked di oggi!' };
    }
    this.todayFlags.nerdedPc = true;
    const dropMoney = 20;
    this.money += dropMoney;
    this.todayFlags.dailyBonusPct += 15;
    if (this.clockText === '12:30') {
      this.clockText = '15:30';
    } else if (this.clockText === '16:30') {
      this.clockText = '19:15';
    }
    this._save();
    this._emit('chipsChange', { chips: this.money, delta: dropMoney });
    this._emit('stateChange');
    this.notify(`🖥️ Sessione nerd sul triplo monitor! +${dropMoney} € e +15% vincite oggi!`, 'win');
    return {
      ok: true,
      message: `Partita epica sul setup a 3 schermi! Hai vinto +${dropMoney} € vendendo skin e ottenuto +15% sulle vincite di oggi.`,
    };
  }

  doCheckDiscord() {
    if (this.todayFlags.checkedDiscord) {
      return { ok: false, message: 'Hai già spulciato Discord oggi!' };
    }
    // Scegli un pasto ancora non risolto per dare un rumor gratuito
    const openSlot = MEAL_SLOTS.find((s) => !this.mealProgress[s.id].resolved);
    if (!openSlot) {
      return { ok: false, message: 'Hai già svelato tutti i pasti di oggi! Vai a dormire per il giorno dopo.' };
    }
    this.todayFlags.checkedDiscord = true;
    const meal = this.dayMenu.meals[openSlot.id];
    const rumor = `Gli amici su Discord scommettono che a ${openSlot.label} ci sarà qualcosa di tipo "${meal.winner.tag}"... (${meal.winner.hint})`;
    this.todayFlags.discordRumor = rumor;
    this._save();
    this._emit('stateChange');
    this.notify(`💬 Indizio da Discord su ${openSlot.label}!`, 'info');
    return { ok: true, message: rumor };
  }

  // === PASSAGGIO AL GIORNO SUCCESSIVO (VAI A DORMIRE) ===

  advanceToNextDay() {
    // Decrementa eventuale malattia / infortunio alla fine della giornata
    if (this.leaveType && this.leaveDaysLeft > 0) {
      this.leaveDaysLeft -= 1;
      if (this.leaveDaysLeft <= 0) {
        this.leaveType = null;
        this.leaveDaysLeft = 0;
      }
    }

    this.dayNumber += 1;
    this.clockText = '07:30';
    this.dayPhase = DayPhase.MORNING;
    this.todayFlags = {
      scrolledInsta: false,
      watchedDonnine: false,
      nerdedPc: false,
      checkedDiscord: false,
      dailyBonusPct: 0,
      morningOutcome: null,
      discordRumor: null,
    };
    this.mealProgress = createEmptyMealProgress();
    this.tripleteClaimed = false;
    this.dayMenu = generateGameDayMenu(this.dayNumber, this.runSeed);

    this._save();
    this._emit('dayChanged', { dayNumber: this.dayNumber });
    this._emit('stateChange');
  }

  // === ECONOMIA, SHOP & SCOMMESSE ===

  spendChips(amount) {
    if (!this.canAfford(amount)) return false;
    this.money -= amount;
    this._save();
    this._emit('chipsChange', { chips: this.money, delta: -amount });
    this._emit('stateChange');
    return true;
  }

  addChips(amount) {
    if (amount <= 0) return;
    this.money += amount;
    this.totalWon += amount;
    this._save();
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
    this._save();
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
    this._save();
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
    this._save();
    this._emit('chipsChange', { chips: this.money, delta: -trophy.price });
    this._emit('trophyUnlocked', { trophy });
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
      this._save();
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
      this._save();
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
      this._save();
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
      this._save();
      this._emit('stateChange');
      this.notify('🛋️ Polizza Divano attiva: rimborso garantito se sbagli!', 'win');
      return { ok: true };
    }

    return { ok: false, message: 'Power-up sconosciuto.' };
  }

  placeMealBet(mealId, dishId, betAmount) {
    const meal = this.dayMenu.meals[mealId];
    const progress = this.mealProgress[mealId];
    if (!meal || !progress) return { ok: false, message: 'Pasto non valido.' };
    if (progress.skippedByWork) return { ok: false, message: 'Pranzo saltato: oggi hai pranzato al lavoro!' };
    if (progress.resolved) return { ok: false, message: 'Hai già scommesso su questo pasto.' };
    if (betAmount <= 0 || !this.canAfford(betAmount)) {
      return { ok: false, message: 'Fondi insufficienti per questa puntata.' };
    }

    const picked = meal.candidates.find((c) => c.id === dishId);
    if (!picked) return { ok: false, message: 'Seleziona un piatto valido.' };

    this.money -= betAmount;
    progress.resolved = true;
    progress.pickedId = dishId;
    progress.bet = betAmount;

    // Aggiorna l'orario della giornata man mano che si mangia
    if (mealId === 'pranzo') this.clockText = '14:15';
    else if (mealId === 'merenda') this.clockText = '17:30';
    else if (mealId === 'cena') {
      this.clockText = '21:15';
      this.dayPhase = DayPhase.EVENING;
    }

    const won = dishId === meal.winnerId;
    progress.won = won;

    let quote = '';
    let tripleteBonus = 0;

    if (won) {
      const oilMult = progress.activeOil2x ? 2 : 1;
      const passiveMult = this.getPassiveMultiplier();
      const payout = Math.round(betAmount * picked.odds * oilMult * passiveMult);

      progress.payout = payout;
      this.money += payout;
      this.totalWon += payout;
      quote = randomFrom(BERO_QUOTES.win);

      const allWon = MEAL_SLOTS.every((s) => this.mealProgress[s.id].won);
      if (allWon && !this.tripleteClaimed) {
        this.tripleteClaimed = true;
        tripleteBonus = 150;
        this.money += tripleteBonus;
        this.totalWon += tripleteBonus;
      }

      this.notify(
        tripleteBonus > 0
          ? `TRIPLETE DELLA MAMMA! +${payout} € (+${tripleteBonus} € bonus)!`
          : `PRESO! ${meal.winner.icon} ${meal.winner.name} — Hai vinto +${payout} €!`,
        'win'
      );
    } else if (progress.activeShield) {
      progress.refunded = true;
      progress.payout = betAmount;
      this.money += betAmount;
      quote = randomFrom(BERO_QUOTES.refund);
      this.notify(
        `🛋️ Polizza Divano! Era ${meal.winner.name}, ma ti rimborsiamo ${betAmount} €!`,
        'info'
      );
    } else {
      progress.payout = 0;
      quote = randomFrom(BERO_QUOTES.loss);
      this.notify(`Era ${meal.winner.icon} ${meal.winner.name}!`, 'loss');
    }

    this._save();
    this._emit('chipsChange', { chips: this.money, delta: won ? progress.payout - betAmount : -betAmount });
    this._emit('stateChange');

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

  dispose() {
    this._listeners.clear();
  }
}

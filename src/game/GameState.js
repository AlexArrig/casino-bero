import { BERO_QUOTES, MEAL_SLOTS } from './data/menuCatalog.js';
import { generateDayMenu, getTodayItalyDateKey } from './DailyMenuSystem.js';
import { getPowerUpById, getTrophyById, TROPHIES } from './ShopCatalog.js';

export const GameMode = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  MODAL: 'MODAL',
  PAUSED: 'PAUSED',
});

const STORAGE_KEY = 'casino_bero_save_v2';
const INITIAL_MONEY = 150;

function createEmptyMealProgress() {
  const out = {};
  for (const slot of MEAL_SLOTS) {
    out[slot.id] = {
      resolved: false,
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

    const todayKey = getTodayItalyDateKey();
    const saved = this._loadSave();

    this.money = saved?.money ?? INITIAL_MONEY;
    this.totalWon = saved?.totalWon ?? 0;
    this.dailyStreak = saved?.dailyStreak ?? 0;
    this.lastOfficialDate = saved?.lastOfficialDate ?? null;
    this.inventory = {
      sniff: 1,
      whatsapp: 0,
      oil2x: 0,
      sofaShield: 0,
      ...(saved?.inventory || {}),
    };
    this.trophies = Array.isArray(saved?.trophies) ? [...saved.trophies] : [];

    // Se è iniziato un nuovo giorno reale, riparti dal Menù Ufficiale di oggi (round 0)
    if (saved && saved.currentDateKey === todayKey) {
      this.currentDateKey = todayKey;
      this.roundIndex = Number.isInteger(saved.roundIndex) ? saved.roundIndex : 0;
      this.mealProgress = {
        ...createEmptyMealProgress(),
        ...(saved.mealProgress || {}),
      };
      this.tripleteClaimed = Boolean(saved.tripleteClaimed);
    } else {
      this.currentDateKey = todayKey;
      this.roundIndex = 0;
      this.mealProgress = createEmptyMealProgress();
      this.tripleteClaimed = false;
    }

    this.dayMenu = generateDayMenu(this.currentDateKey, this.roundIndex);
    this._save();
  }

  // Alias compatibile con SlotMachine / vecchi riferimenti
  get chips() {
    return this.money;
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
        money: this.money,
        totalWon: this.totalWon,
        dailyStreak: this.dailyStreak,
        lastOfficialDate: this.lastOfficialDate,
        inventory: this.inventory,
        trophies: this.trophies,
        currentDateKey: this.currentDateKey,
        roundIndex: this.roundIndex,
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
    return pct;
  }

  getPassiveMultiplier() {
    return 1 + this.getPassiveBonusPct() / 100;
  }

  hasTrophy(trophyId) {
    return this.trophies.includes(trophyId);
  }

  getUnlockedTrophiesCount() {
    return this.trophies.length;
  }

  getTotalTrophiesCount() {
    return TROPHIES.length;
  }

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
      this.notify('Hai ancora abbastanza soldi! La Friggitora non apre il portafoglio.', 'info');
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
    if (this.hasTrophy(trophyId)) {
      return { ok: false, reason: 'Già sbloccato' };
    }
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
      return { ok: false, message: 'Questo pasto è già stato svelato.' };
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
      // Elimina 2 candidati sbagliati
      const toRemove = removable.slice(0, 2).map((c) => c.id);
      progress.eliminatedIds = [...progress.eliminatedIds, ...toRemove];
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
        return { ok: false, message: 'Olio Bollente 2x è già attivo su questo pasto!' };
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

    const won = dishId === meal.winnerId;
    progress.won = won;

    let quote = '';
    let tripleteBonus = 0;

    if (won) {
      const dailyMult = this.dayMenu.isOfficialDaily ? 1.25 : 1;
      const oilMult = progress.activeOil2x ? 2 : 1;
      const passiveMult = this.getPassiveMultiplier();
      const payout = Math.round(betAmount * picked.odds * oilMult * passiveMult * dailyMult);

      progress.payout = payout;
      this.money += payout;
      this.totalWon += payout;
      quote = randomFrom(BERO_QUOTES.win);

      // Aggiorna streak giornaliero sul menù reale di oggi
      if (this.dayMenu.isOfficialDaily && this.lastOfficialDate !== this.currentDateKey) {
        this.dailyStreak += 1;
        this.lastOfficialDate = this.currentDateKey;
      }

      // Verifica Triplete della Mamma (tutti e 3 i pasti indovinati!)
      const allWon = MEAL_SLOTS.every((s) => this.mealProgress[s.id].won);
      if (allWon && !this.tripleteClaimed) {
        this.tripleteClaimed = true;
        tripleteBonus = this.dayMenu.isOfficialDaily ? 200 : 80;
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
      this.notify(`Era ${meal.winner.icon} ${meal.winner.name}! Ritenta al prossimo pasto.`, 'loss');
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

  startNextExtraRound() {
    this.roundIndex += 1;
    this.mealProgress = createEmptyMealProgress();
    this.tripleteClaimed = false;
    this.dayMenu = generateDayMenu(this.currentDateKey, this.roundIndex);
    this._save();
    this._emit('stateChange');
    this.notify(`Nuova Giornata Extra #${this.roundIndex}: la Friggitora è ai fornelli!`, 'info');
  }

  notify(message, tone = 'info') {
    this._emit('notification', { message, tone });
  }

  dispose() {
    this._listeners.clear();
  }
}

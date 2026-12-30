import { formatNum } from './utils/MoneyFormat.js';
import { getPowerUpById } from './ShopCatalog.js';
import {
  GUIDE_STEPS,
  GUIDE_FREE_SPINS,
  GAME_UNLOCK_DAY,
  GRADUAL_LAST_DAY,
  GUIDE_MAX_DAY,
  GAME_LOCK_NAMES,
  GUIDE_MIN_MONEY,
} from './GuideCatalog.js';

/** Stato della guida per una partita nuova (nessun salvataggio). */
export function createNewGuide() {
  return { active: true, step: 0, introSeen: false, gradual: true, freeSpins: GUIDE_FREE_SPINS, shopFree: true, narrowed: [] };
}

/** Stato della guida per chi aveva già un salvataggio (o l'ha finita / saltata). */
function closedGuide() {
  return { active: false, step: GUIDE_STEPS.length, introSeen: true, gradual: false, freeSpins: 0, shopFree: false, narrowed: [] };
}

const KITCHEN = { minX: -8.5, maxX: 11.5, minZ: -9.5, maxZ: 6.5 };

/** Metodi mescolati in GameState (Object.assign). */
export const guideMethods = {
  _sanitizeGuide(g) {
    if (!g || typeof g !== 'object') return closedGuide();
    return {
      active: Boolean(g.active),
      step: Math.max(0, Math.min(GUIDE_STEPS.length, Math.floor(Number(g.step) || 0))),
      introSeen: Boolean(g.introSeen),
      gradual: Boolean(g.gradual),
      freeSpins: Math.max(0, Math.floor(Number(g.freeSpins) || 0)),
      shopFree: Boolean(g.shopFree),
      narrowed: Array.isArray(g.narrowed) ? g.narrowed.filter((x) => typeof x === 'string').slice(0, 3) : [],
    };
  },

  isGuideActive() {
    return Boolean(this.guide?.active);
  },

  needsGuideIntro() {
    return this.isGuideActive() && !this.guide.introSeen;
  },

  markGuideIntroSeen() {
    if (!this.guide) return;
    this.guide.introSeen = true;
    this._saveLocal();
  },

  getGuideStep() {
    if (!this.isGuideActive()) return null;
    const step = GUIDE_STEPS[this.guide.step];
    if (!step) return null;
    return { ...step, index: this.guide.step, total: GUIDE_STEPS.length, freeSpins: this.guide.freeSpins };
  },

  /** v5.87.0: primo giorno della guida (piatto sempre giusto, niente Power-Up al tavolo). */
  isGuideFirstDay() {
    return this.isGuideActive() && (this.dayNumber || 1) === 1;
  },

  /** v5.87.0: durante la guida non si resta mai senza soldi per provare i giochi. */
  _guideMoneyFloor() {
    if (!this.isGuideActive()) return false;
    const floor = this.getScaledPrice(GUIDE_MIN_MONEY);
    if ((this.money || 0) >= floor) return false;
    const gift = Math.round(floor - (this.money || 0));
    this.money += gift;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: gift });
    this._emit('stateChange');
    this.notify(`👩‍🍳 La Friggitora ti allunga la paghetta (+${formatNum(gift)} €): durante la guida non resti mai a secco!`, 'win');
    return true;
  },

  isGuideStep(id) {
    return this.getGuideStep()?.id === id;
  },

  /** Passa al passo dopo se quello in corso è `id`. */
  guideAdvance(id) {
    if (!this.isGuideStep(id)) return false;
    this.guide.step += 1;
    if (this.guide.step >= GUIDE_STEPS.length) {
      this._finishGuide();
      return true;
    }
    const next = GUIDE_STEPS[this.guide.step];
    this._emit('sound', 'missionPassed');
    this.notify(`✅ Fatto! Prossimo passo: ${next.icon} ${next.title}`, 'win');
    this._saveLocal();
    this._emit('stateChange');
    this._emit('guideChange');
    return true;
  },

  _finishGuide() {
    this.guide.active = false;
    this.guide.step = GUIDE_STEPS.length;
    this.guide.freeSpins = 0;
    this.guide.shopFree = false;
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('stateChange');
    this._emit('guideChange');
    this._emit('guideDone');
  },

  /** "Salta la guida": niente passi, e tutti i giochi aperti subito. */
  skipGuide() {
    this.guide = closedGuide();
    this._saveLocal();
    this._emit('stateChange');
    this._emit('guideChange');
    this.notify('🧭 Guida saltata: tutti i giochi sono già aperti. Buon divertimento!', 'info');
  },

  /** Ogni frame: controlla i passi che dipendono da dove sei o dalla fase del giorno. */
  guideTick(pos) {
    const step = this.getGuideStep();
    if (!step) return;
    if (this.mode === 'PLAYING' && (this.money || 0) < this.getScaledPrice(GUIDE_MIN_MONEY)) this._guideMoneyFloor();
    if (step.id === 'morning' && this.dayPhase !== 'MORNING') {
      this.guideAdvance('morning');
      return;
    }
    if (step.id === 'kitchen' && pos && this.mode === 'PLAYING' && !this.atMaffucci) {
      if (pos.x > KITCHEN.minX && pos.x < KITCHEN.maxX && pos.z > KITCHEN.minZ && pos.z < KITCHEN.maxZ) this.guideAdvance('kitchen');
    }
  },

  /** Pasto su cui puntare la freccia: il primo ancora giocabile oggi. */
  getGuideMealId() {
    for (const id of ['pranzo', 'merenda', 'cena']) {
      const p = this.mealProgress?.[id];
      if (p && !p.resolved && !p.skippedByWork) return id;
    }
    return null;
  },

  /** Al passo del piatto la Friggitora "si fa scappare" un indizio: restano 2 piatti, uno è quello giusto. */
  guideNarrowMeal(mealId) {
    if (!this.isGuideStep('dish')) return false;
    if (this.guide.narrowed.includes(mealId)) return false;
    const meal = this.dayMenu?.meals?.[mealId];
    const progress = this.mealProgress?.[mealId];
    if (!meal || !progress || progress.resolved || progress.skippedByWork) return false;
    const eaten = this.getAlreadyEatenDishNamesToday?.(mealId) || new Set();
    const others = meal.candidates.filter(
      (c) => c.id !== meal.winnerId && !eaten.has(String(c.canonicalName || c.name).trim().toLowerCase())
    );
    if (others.length < 2) return false;
    const keep = others[Math.floor(Math.random() * others.length)];
    progress.eliminatedIds = [...new Set([...progress.eliminatedIds, ...others.filter((c) => c.id !== keep.id).map((c) => c.id)])];
    this.guide.narrowed.push(mealId);
    this._saveLocal();
    this._emit('stateChange');
    this.notify('🧭 La Friggitora si è fatta scappare un indizio: restano solo 2 piatti. Scegli bene!', 'win');
    return true;
  },

  // === Sblocchi graduali ===

  _gradualOn() {
    if (!this.guide?.gradual) return false;
    if ((this.prestigeStars || 0) > 0 || (this.ascensionLevel || 0) > 0) return false;
    return (this.dayNumber || 1) < GRADUAL_LAST_DAY;
  },

  /** Il gioco è aperto oggi? (sempre sì per chi non è una partita nuova) */
  isGameOpen(id) {
    if (!this._gradualOn()) return true;
    const day = GAME_UNLOCK_DAY[id];
    return !day || (this.dayNumber || 1) >= day;
  },

  /** Giorni che mancano all'apertura (0 = aperto). */
  gameOpensIn(id) {
    if (this.isGameOpen(id)) return 0;
    return Math.max(1, GAME_UNLOCK_DAY[id] - (this.dayNumber || 1));
  },

  /** { idGioco: giorni che mancano } dei giochi ancora chiusi (per i cartelli 3D). */
  getGameLockMap() {
    const map = {};
    if (!this._gradualOn()) return map;
    for (const id of Object.keys(GAME_UNLOCK_DAY)) {
      const n = this.gameOpensIn(id);
      if (n > 0) map[id] = n;
    }
    return map;
  },

  /** Avviso quando si prova ad aprire un gioco ancora chiuso. Restituisce true se è chiuso. */
  blockLockedGame(id) {
    if (this.isGameOpen(id)) return false;
    const n = this.gameOpensIn(id);
    const name = GAME_LOCK_NAMES[id] || 'Questo gioco';
    this.notify(`🔒 ${name} apre ${n === 1 ? 'domani' : `tra ${n} giorni`}! Intanto prova gli altri giochi della Sala.`, 'info');
    return true;
  },

  /** Nuovo giorno: guida scaduta, giochi che aprono oggi. */
  _guideNewDay() {
    if (!this.guide) return;
    if (this.guide.active && (this.dayNumber || 1) > GUIDE_MAX_DAY) {
      this.guide = { ...closedGuide(), gradual: this.guide.gradual };
    }
    if (!this.guide.gradual) return;
    const today = this.dayNumber || 1;
    const opened = Object.keys(GAME_UNLOCK_DAY).filter((id) => GAME_UNLOCK_DAY[id] === today);
    if (today >= GRADUAL_LAST_DAY) this.guide.gradual = false;
    if (opened.length && today > 1) {
      const names = opened.map((id) => GAME_LOCK_NAMES[id]).join(', ');
      this.notify(`🔓 Oggi in Sala Giochi aprono: ${names}!`, 'win');
    }
  },

  /** Agganci: piatto, Slot gratis, primo acquisto, letto. Chiamato dal costruttore. */
  _installGuideHooks() {
    const wrap = (name, fn) => {
      const orig = this[name]?.bind(this);
      if (!orig) return;
      this[name] = (...args) => fn(orig, ...args);
    };

    wrap('placeMealBet', (orig, ...args) => {
      const res = orig(...args);
      if (res?.ok) this.guideAdvance('dish');
      return res;
    });

    // 3 giri offerti dalla casa al passo della Slot.
    wrap('spinSlotBatch', (orig, betAmount, count = 1, opts = {}) => {
      if (!this.isGuideStep('slot')) return orig(betAmount, count, opts);
      const free = this.guide.freeSpins > 0;
      const bet = Math.max(1, Math.min(Math.floor(Number(betAmount) || 0), this.getMaxGameBet()));
      const loan = free ? bet * Math.max(1, Math.floor(count) || 1) : 0;
      this.money += loan;
      const res = orig(betAmount, count, opts);
      if (!res?.ok) {
        this.money -= loan;
        return res;
      }
      if (free) {
        this.money -= Math.max(0, loan - res.totalBet); // restituisce solo quello che non è stato giocato
        this.guide.freeSpins -= 1;
        this.notify(
          this.guide.freeSpins > 0
            ? `🎁 Giro offerto dalla casa! Ne restano ${this.guide.freeSpins}.`
            : '🎁 Ultimo giro offerto: la Slot ti aspetta quando vuoi!',
          'info'
        );
      }
      if (this.guide.freeSpins <= 0) this.guideAdvance('slot');
      this._saveLocal();
      this._emit('stateChange');
      return res;
    });

    // Primo potenziamento offerto.
    wrap('buyPowerUp', (orig, id) => {
      if (!this.guide?.shopFree || !this.isGuideStep('shop')) return orig(id);
      const item = getPowerUpById(id);
      const price = item ? this.getScaledPrice(item.price) : 0;
      this.money += price;
      const res = orig(id);
      if (!res?.ok) {
        this.money -= price;
        return res;
      }
      this.guide.shopFree = false;
      this.notify(`🎁 ${item.name} offerto dalla casa (${formatNum(price)} € risparmiati)! Usalo al prossimo pasto.`, 'win');
      this.guideAdvance('shop');
      return res;
    });

    // Durante la guida le ⭐ indicano solo il passo (il Negozio nel telefono), non le missioni.
    wrap('getQuestTargets', (orig, ...args) => {
      if (!this.isGuideActive()) return orig(...args);
      return new Set(this.isGuideStep('shop') || this.isGuideStep('phone') ? ['app:shop'] : []);
    });

    wrap('advanceToNextDay', (orig, ...args) => {
      const sleeping = this.isGuideStep('sleep');
      const res = orig(...args);
      if (res) {
        if (sleeping) this.guideAdvance('sleep');
        this._guideNewDay();
        this._saveLocal();
      }
      return res;
    });
  },
};

import { DISH_CATALOG, JUNK_FOOD_CATALOG, MEAL_SLOTS } from './data/menuCatalog.js';

const CANDIDATES_PER_MEAL = 5;
const ODDS_TIERS = [2.0, 2.3, 2.7, 3.2, 3.8];
const TIER_WEIGHTS = [30, 25, 20, 15, 10];

// Piatti iconici sempre presenti nel menù giornaliero della Friggitora
const SIGNATURE_DISH_IDS = {
  pranzo: ['pollo-patate-p', 'finocchini-p'],
  merenda: ['merenda-q8-marika'],
  cena: ['pollo-patate-c', 'finocchini-c'],
};

const customDishPools = {
  pranzo: [],
  merenda: [],
  cena: [],
};

export function registerCustomDishes(dishes = []) {
  customDishPools.pranzo = [];
  customDishPools.merenda = [];
  customDishPools.cena = [];
  for (const d of dishes) {
    if (d && customDishPools[d.mealSlot]) {
      customDishPools[d.mealSlot].push({
        id: d.id,
        name: d.name,
        icon: d.icon || '🍽️',
        tag: d.tag || 'Amici',
        hint: d.hint || `Proposto da @${d.author || 'amico'}!`,
        author: d.author || null,
      });
    }
  }
}

export const WEEKDAYS_IT = [
  'Lunedì',
  'Martedì',
  'Mercoldì',
  'Giovedì',
  'Venerdì',
  'Sabato',
  'Domenica',
];

export function getWeekdayName(dayNumber) {
  const index = (Math.max(1, dayNumber) - 1) % 7;
  return WEEKDAYS_IT[index];
}

export function getWeekdayIndex(dayNumber) {
  return (Math.max(1, dayNumber) - 1) % 7;
}

function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i += 1) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng(array, rng) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickWeightedIndex(weights, rng) {
  const total = weights.reduce((acc, w) => acc + w, 0);
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return weights.length - 1;
}

function normalizeDishName(name) {
  return String(name || '').trim().toLowerCase();
}

function pickWeightedWithoutReplacement(items, weights, count, rng) {
  const pool = items.map((item, idx) => ({ item, weight: Math.max(0.01, weights[idx] ?? 1) }));
  const picked = [];
  const limit = Math.min(count, pool.length);
  for (let n = 0; n < limit; n += 1) {
    const total = pool.reduce((acc, entry) => acc + entry.weight, 0);
    let roll = rng() * total;
    let chosenIdx = pool.length - 1;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].weight;
      if (roll <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(pool[chosenIdx].item);
    pool.splice(chosenIdx, 1);
  }
  return picked;
}

/**
 * Genera il menù di Pranzo, Merenda e Cena per il Giorno in-game `dayNumber` + `runSeed`.
 * - Se `momAway` è false: menù della Friggitora (sempre con Finocchini & Pollo con patate novelle).
 * - Se `momAway` è true: Berò cucina da solo — tutto Cibo Spazzatura!
 * - Se `discoveredDishes` è passato (e non siamo in SameSeed): i piatti non ancora scoperti
 *   nel Ricettario ricevono peso molto più alto sia come candidati (5x) sia come piatto del giorno (4.5x)!
 * Garantisce che lo stesso piatto NON venga mai mangiato due volte nello stesso giorno!
 */
export function generateGameDayMenu(dayNumber, runSeed = 1, momAway = false, discoveredDishes = null) {
  const seedString = `CASINO-BERO-RUN-${runSeed}-DAY-${dayNumber}-${momAway ? 'JUNK' : 'MOM'}`;
  const rng = mulberry32(hashSeed(seedString)());
  const discoveredSet =
    !momAway && Array.isArray(discoveredDishes) ? new Set(discoveredDishes) : null;
  const meals = {};
  const usedWinnerNames = new Set();

  for (const slot of MEAL_SLOTS) {
    const basePool = momAway ? JUNK_FOOD_CATALOG[slot.id] : DISH_CATALOG[slot.id];
    const extraPool = momAway ? [] : customDishPools[slot.id] || [];
    const pool = [...basePool, ...extraPool];
    const mandatoryIds = momAway ? [] : SIGNATURE_DISH_IDS[slot.id] || [];

    const mandatoryDishes = pool.filter((d) => mandatoryIds.includes(d.id));
    const optionalDishes = pool.filter((d) => !mandatoryIds.includes(d.id));

    const remainingSlots = Math.max(0, CANDIDATES_PER_MEAL - mandatoryDishes.length);
    let pickedOptional;
    if (discoveredSet) {
      const optWeights = optionalDishes.map((d) => (discoveredSet.has(d.id) ? 1 : 5));
      pickedOptional = pickWeightedWithoutReplacement(optionalDishes, optWeights, remainingSlots, rng);
    } else {
      pickedOptional = shuffleWithRng(optionalDishes, rng).slice(0, remainingSlots);
    }
    const picked = shuffleWithRng([...mandatoryDishes, ...pickedOptional], rng);

    const orderedOdds = shuffleWithRng(ODDS_TIERS, rng);
    const candidates = picked.map((dish, idx) => {
      const hasAlts = Array.isArray(dish.altNames) && dish.altNames.length > 0;
      const useAlt = hasAlts && rng() < 0.55;
      const displayName = useAlt
        ? dish.altNames[Math.floor(rng() * dish.altNames.length)]
        : dish.name;
      return {
        ...dish,
        canonicalName: dish.name,
        name: displayName,
        odds: orderedOdds[idx],
        isSignature: mandatoryIds.includes(dish.id),
        isJunk: Boolean(momAway),
      };
    });

    const sortedForWeight = [...candidates].sort((a, b) => a.odds - b.odds);
    const eligibleForWin = sortedForWeight.filter(
      (c) => !usedWinnerNames.has(normalizeDishName(c.canonicalName || c.name))
    );
    const winPool = eligibleForWin.length > 0 ? eligibleForWin : sortedForWeight;
    const winWeights = winPool.map((c, idx) => {
      const baseW = TIER_WEIGHTS[idx] ?? 10;
      if (discoveredSet && !discoveredSet.has(c.id)) {
        return baseW * 4.5;
      }
      return baseW;
    });
    const winIdx = pickWeightedIndex(winWeights, rng);
    const winner = winPool[winIdx];
    usedWinnerNames.add(normalizeDishName(winner.canonicalName || winner.name));

    meals[slot.id] = {
      slotId: slot.id,
      candidates,
      winnerId: winner.id,
      winner,
      isJunkMenu: Boolean(momAway),
    };
  }

  return {
    dayNumber,
    weekday: getWeekdayName(dayNumber),
    title: `Giorno ${dayNumber} · ${getWeekdayName(dayNumber)}`,
    isJunkMenu: Boolean(momAway),
    meals,
  };
}

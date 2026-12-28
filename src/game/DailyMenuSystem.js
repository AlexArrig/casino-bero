import { DISH_CATALOG, JUNK_FOOD_CATALOG, MEAL_SLOTS } from './data/menuCatalog.js';

const CANDIDATES_PER_MEAL = 5;
const ODDS_TIERS = [2.0, 2.3, 2.7, 3.2, 3.8];
const TIER_WEIGHTS = [30, 25, 20, 15, 10];

// Piatti molto comuni (probabilità alta, ma NON più fissi ogni singolo giorno!)
const POPULAR_DISH_IDS = {
  pranzo: new Set(['pollo-patate-p', 'finocchini-p', 'pasta-tonno-p']),
  merenda: new Set(['merenda-q8-marika']),
  cena: new Set(['pollo-patate-c', 'finocchini-c', 'pasta-tonno-c']),
};

// Piatti "classici" per bonus evento Offerta Finocchini & Patate e achievement
const SIGNATURE_DISH_IDS = {
  pranzo: new Set(['pollo-patate-p', 'finocchini-p']),
  merenda: new Set(['merenda-q8-marika']),
  cena: new Set(['pollo-patate-c', 'finocchini-c']),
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
        hint: d.hint || `Proposto da ${d.author || 'amico'}!`,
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
 * Determina se Sabato (5) o Domenica (6) sera la Friggitora ordina a sorpresa
 * la Pizza da asporto (pagata da lei!). Non succede tutte le settimane (~50%)
 * e mai sia Sabato che Domenica nella stessa settimana.
 */
export function isSurprisePizzaDinnerDay(dayNumber, runSeed = 1, boostChance = false) {
  const weekday = getWeekdayIndex(dayNumber);
  if (weekday !== 5 && weekday !== 6) return false;
  const weekNum = Math.floor((Math.max(1, dayNumber) - 1) / 7) + 1;
  const h = hashSeed(`PIZZA-SURPRISE-${runSeed}-W-${weekNum}`)();
  const threshold = boostChance ? 85 : 55;
  if (h % 100 >= threshold) return false;
  const targetWeekday = (h >>> 8) % 2 === 0 ? 5 : 6;
  return weekday === targetWeekday;
}

/**
 * Matuffi della Friggitora (v5.31.0): una volta ogni due settimane, a pranzo o a cena.
 * Restituisce 'pranzo' | 'cena' per il giorno giusto, altrimenti null.
 */
export function matuffiSlotForDay(dayNumber, runSeed = 1) {
  const period = Math.floor((Math.max(1, dayNumber) - 1) / 14);
  const h = hashSeed(`MATUFFI-${runSeed}-P-${period}`)();
  const targetDay = period * 14 + 1 + (h % 14);
  if (dayNumber !== targetDay) return null;
  return (h >>> 8) % 2 === 0 ? 'pranzo' : 'cena';
}

/**
 * Genera il menù di Pranzo, Merenda e Cena per il Giorno in-game `dayNumber` + `runSeed`.
 * - Se `momAway` è false: menù della Friggitora (150 piatti totali).
 *   - Patate novelle, Finocchini gratinati, Pasta al tonno e Merenda all'IP sono comuni (peso alto),
 *     ma NON fissi ogni singolo giorno.
 *   - Domenica a Pranzo: Spaghetti alle vongole ha probabilità molto alta!
 *   - I piatti non ancora scoperti nel Ricettario mantengono sempre alta priorità (5x candidati / 4.5x vincitore).
 *   - Sabato o Domenica sera (non tutte le settimane): può scattare la Pizza da asporto a sorpresa!
 * - Se `momAway` è true: Berò cucina da solo — tutto Cibo Spazzatura!
 * Garantisce che lo stesso piatto NON venga mai mangiato due volte nello stesso giorno!
 */
export function generateGameDayMenu(
  dayNumber,
  runSeed = 1,
  momAway = false,
  discoveredDishes = null,
  options = {}
) {
  const seedString = `CASINO-BERO-RUN-${runSeed}-DAY-${dayNumber}-${momAway ? 'JUNK' : 'MOM'}`;
  const rng = mulberry32(hashSeed(seedString)());
  const weekday = getWeekdayIndex(dayNumber);
  const discoveredSet =
    !momAway && Array.isArray(discoveredDishes) ? new Set(discoveredDishes) : null;
  const boostPizza = Boolean(options?.boostSurprisePizza);
  const extraCandidate = Boolean(options?.extraCandidate);
  // v5.45.7: con la missione "Indovina i piatti" il vincitore non preferisce più i piatti mai visti,
  // così tornano i piatti che il giocatore conosce (restano però tra i candidati).
  const favorNewWinner = options?.favorNewWinner !== false;
  const candidateCount = extraCandidate ? CANDIDATES_PER_MEAL + 1 : CANDIDATES_PER_MEAL;
  const oddsBonusMult = extraCandidate ? 1.4 : 1;
  const surprisePizzaTonight = !momAway && isSurprisePizzaDinnerDay(dayNumber, runSeed, boostPizza);
  // Matuffi: mai insieme alla Pizza a sorpresa (se capita la stessa sera, si spostano a pranzo).
  let matuffiSlot = momAway ? null : matuffiSlotForDay(dayNumber, runSeed);
  if (matuffiSlot === 'cena' && surprisePizzaTonight) matuffiSlot = 'pranzo';
  const meals = {};
  const usedWinnerNames = new Set();

  for (const slot of MEAL_SLOTS) {
    const basePool = momAway ? JUNK_FOOD_CATALOG[slot.id] : DISH_CATALOG[slot.id];
    const extraPool = momAway ? [] : customDishPools[slot.id] || [];
    const pool = [...basePool, ...extraPool];
    const popularSet = POPULAR_DISH_IDS[slot.id] || new Set();
    const signatureSet = SIGNATURE_DISH_IDS[slot.id] || new Set();

    let picked;
    if (momAway) {
      picked = shuffleWithRng(pool, rng).slice(0, candidateCount);
    } else {
      const weights = pool.map((d) => {
        let w = 1;
        if (popularSet.has(d.id)) {
          w *= d.id === 'merenda-q8-marika' ? 3.2 : 2.8;
        }
        // Domenica a Pranzo: Spaghetti alle vongole ha probabilità alta!
        if (weekday === 6 && slot.id === 'pranzo' && d.id === 'spaghetti-vongole-p') {
          w *= 7.0;
        }
        // Regola: alta probabilità di piatti ancora non scoperti nel Ricettario
        if (discoveredSet && !discoveredSet.has(d.id)) {
          w *= favorNewWinner ? 5.0 : 1.5;
        }
        return w;
      });
      picked = shuffleWithRng(
        pickWeightedWithoutReplacement(pool, weights, candidateCount, rng),
        rng
      );
    }

    const baseOddsPool = extraCandidate ? [...ODDS_TIERS, 6.2] : ODDS_TIERS;
    const orderedOdds = shuffleWithRng(baseOddsPool, rng);
    const candidates = picked.map((dish, idx) => {
      const hasAlts = Array.isArray(dish.altNames) && dish.altNames.length > 0;
      const useAlt = hasAlts && rng() < 0.55;
      const displayName = useAlt
        ? dish.altNames[Math.floor(rng() * dish.altNames.length)]
        : dish.name;
      const baseOdds = orderedOdds[idx] ?? 4.0;
      const finalOdds = +(baseOdds * oddsBonusMult).toFixed(1);
      return {
        ...dish,
        canonicalName: dish.name,
        name: displayName,
        odds: finalOdds,
        isSignature: !momAway && signatureSet.has(dish.id),
        isJunk: Boolean(momAway),
      };
    });

    const sortedForWeight = [...candidates].sort((a, b) => a.odds - b.odds);
    const eligibleForWin = sortedForWeight.filter(
      (c) => !usedWinnerNames.has(normalizeDishName(c.canonicalName || c.name))
    );
    const winPool = eligibleForWin.length > 0 ? eligibleForWin : sortedForWeight;
    const winWeights = winPool.map((c, idx) => {
      let w = TIER_WEIGHTS[idx] ?? 10;
      if (!momAway && weekday === 6 && slot.id === 'pranzo' && c.id === 'spaghetti-vongole-p') {
        w *= 3.2;
      }
      if (favorNewWinner && discoveredSet && !discoveredSet.has(c.id)) {
        w *= 4.5;
      }
      return w;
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
      isSurprisePizza: slot.id === 'cena' && surprisePizzaTonight,
      isMatuffi: slot.id === matuffiSlot,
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

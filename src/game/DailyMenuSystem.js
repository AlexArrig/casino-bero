import { DISH_CATALOG, MEAL_SLOTS } from './data/menuCatalog.js';

const CANDIDATES_PER_MEAL = 5;
const ODDS_TIERS = [2.4, 2.8, 3.3, 3.9, 4.8];
const TIER_WEIGHTS = [30, 25, 20, 15, 10]; // Più probabile quota bassa, colpaccio su quota alta

/**
 * Restituisce la data reale corrente nel fuso orario italiano (YYYY-MM-DD).
 */
export function getTodayItalyDateKey() {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Rome',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function formatItalianDate(dateKey) {
  const [year, month, day] = dateKey.split('-');
  if (!year || !month || !day) return dateKey;
  return `${day}/${month}/${year}`;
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

/**
 * Genera in modo deterministico il Menù del Giorno (o di una giornata extra).
 * roundIndex === 0 corrisponde sempre al Menù Reale di Oggi (uguale per tutti).
 */
export function generateDayMenu(dateKey, roundIndex = 0) {
  const isOfficialDaily = roundIndex === 0;
  const seedString = isOfficialDaily
    ? `CASINO-BERO-DAILY-${dateKey}`
    : `CASINO-BERO-DAILY-${dateKey}-EXTRA-${roundIndex}`;

  const rng = mulberry32(hashSeed(seedString)());
  const meals = {};

  for (const slot of MEAL_SLOTS) {
    const pool = DISH_CATALOG[slot.id];
    const picked = shuffleWithRng(pool, rng).slice(0, CANDIDATES_PER_MEAL);
    const orderedOdds = shuffleWithRng(ODDS_TIERS, rng);

    const candidates = picked.map((dish, idx) => ({
      ...dish,
      odds: orderedOdds[idx],
    }));

    // Ordina le quote per selezionare il vincitore in modo pesato
    const sortedForWeight = [...candidates].sort((a, b) => a.odds - b.odds);
    const winIdx = pickWeightedIndex(TIER_WEIGHTS, rng);
    const winner = sortedForWeight[winIdx];

    meals[slot.id] = {
      slotId: slot.id,
      candidates,
      winnerId: winner.id,
      winner,
    };
  }

  return {
    dateKey,
    roundIndex,
    isOfficialDaily,
    title: isOfficialDaily
      ? `Menù Reale del ${formatItalianDate(dateKey)}`
      : `Giornata Extra #${roundIndex} (Simulata)`,
    meals,
  };
}

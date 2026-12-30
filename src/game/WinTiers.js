// Vincite a livelli e serie 🔥 (v5.63.0): solo come si vede e si sente una vincita.
// Non cambia quote né probabilità. Il livello si calcola dal moltiplicatore (vinto ÷ puntato)
// con soglie per gioco: un ×2,5 nel Blackjack vale quanto un ×10 alla Slot.

export const WIN_TIERS = ['none', 'nice', 'big', 'huge', 'legend'];

export const WIN_TIER_INFO = {
  nice: { label: 'Bella vincita', icon: '🙂' },
  big: { label: 'GRANDE VINCITA!', icon: '💰' },
  huge: { label: 'VINCITA ENORME!', icon: '🤑' },
  legend: { label: 'LEGGENDARIA!', icon: '👑' },
};

// Soglie (moltiplicatore minimo) di Grande, Enorme e Leggendaria.
// v5.74.1: la Leggendaria solo per colpi davvero rari ma possibili (×100 di base).
const DEFAULT_THRESHOLDS = { big: 3, huge: 8, legend: 100 };
// Giochi a quote basse: per loro anche un ×2–4 è tanto.
const LOW_ODDS = { big: 2, huge: 4, legend: 15 };
export const WIN_TIER_THRESHOLDS = {
  blackjack: { big: 2.4, huge: 4, legend: 15 },
  briscola: LOW_ODDS,
  foosball: { big: 2.5, huge: 5, legend: 15 },
  kingBank: { big: 1.5, huge: 2.5, legend: 10 },
  palletTower: LOW_ODDS,
  poker: { big: 2, huge: 5, legend: 25 }, // per mano: 1 + guadagno / (10 big blind)
  meals: { big: 3, huge: 6, legend: 40 },
  darts: { big: 3, huge: 8, legend: 50 },
  plinko: { big: 3, huge: 8, legend: 40 }, // bordo della Follia
  slots: { big: 3, huge: 10, legend: 100 }, // tris di Padelle d'Oro
};

// Categorie del registro che non sono giocate d'azzardo: niente feste né serie.
const NOT_A_GAME = new Set(['friends', 'juveClub', 'sim', 'shooter', 'work', 'polpocoin', 'tvQuiz']);

export function isCelebratedCategory(category) {
  return Boolean(category) && !NOT_A_GAME.has(category);
}

export function winTierThresholds(category) {
  return WIN_TIER_THRESHOLDS[category] || DEFAULT_THRESHOLDS;
}

/** Livello della vincita: 'none' (pari o persa), 'nice', 'big', 'huge', 'legend'. */
export function winTierFor(category, spent, won) {
  if (!(spent > 0) || !(won > spent)) return 'none';
  const mult = won / spent;
  const t = winTierThresholds(category);
  if (mult >= t.legend) return 'legend';
  if (mult >= t.huge) return 'huge';
  if (mult >= t.big) return 'big';
  return 'nice';
}

/** Gradino della fiammella della serie: 0 niente, 1 piccola (3–4), 2 arancione (5–9), 3 blu (10–19), 4 viola (20+). */
export function streakLevel(streak) {
  if (streak >= 20) return 4;
  if (streak >= 10) return 3;
  if (streak >= 5) return 2;
  if (streak >= 3) return 1;
  return 0;
}

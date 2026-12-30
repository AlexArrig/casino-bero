import { formatNum } from './utils/MoneyFormat.js';
import { LIFE_GAMES_OPEN, LIFE_GAMES_RECORDS } from './LifeCatalog.js';
// Catalogo condiviso dei Record di Gruppo (Hall of Fame su D1) e delle categorie Estratto Conto

const ALL_RECORD_GAMES = [
  { id: 'plinko', icon: '🟡', name: 'Plinko Patate', metric: 'Miglior vincita singola', unit: '€' },
  { id: 'mines', icon: '💣', name: 'Padella Bomba', metric: 'Miglior incasso', unit: '€' },
  { id: 'briscola', icon: '🃏', name: 'Briscola del Bar', metric: 'Miglior vincita', unit: '€' },
  { id: 'race', icon: '🐎', name: 'Corsa dei Mezzi', metric: 'Miglior vincita', unit: '€' },
  { id: 'dice', icon: '🎲', name: 'Dadi da Bancone', metric: 'Miglior tiro', unit: '€' },
  { id: 'foosball', icon: '⚽', name: 'Calcio Balilla', metric: 'Miglior vincita', unit: '€' },
  { id: 'darts', icon: '🎯', name: 'Freccette da Bar', metric: 'Miglior punteggio (3 frecce)', unit: 'pt' },
  { id: 'slots', icon: '🎰', name: 'Slot Friggitora', metric: 'Miglior Jackpot', unit: '€' },
  { id: 'roulette', icon: '🎡', name: 'Roulette del Berò', metric: 'Miglior vincita', unit: '€' },
  { id: 'blackjack', icon: '🃏', name: 'Blackjack 21', metric: 'Miglior mano', unit: '€' },
  { id: 'poker', icon: '♠️', name: 'Texas Hold’em', metric: 'Miglior piatto vinto', unit: '€' },
  { id: 'aviator', icon: '✈️', name: 'Aviator del Berò', metric: 'Miglior incasso', unit: '€' },
  { id: 'scratch', icon: '🎟️', name: 'Gratta e Vinci IP', metric: 'Miglior biglietto', unit: '€' },
  { id: 'meals', icon: '🍝', name: 'Piatti Friggitora', metric: 'Miglior vincita pasto', unit: '€' },
  { id: 'polpocoin', icon: '🐙', name: 'PolpoCoin', metric: 'Miglior profitto vendita', unit: '€' },
  // v5.59.0: giro più veloce al Simulatore di Guida (score = LAP_TIME_BASE − millisecondi) e Commando Versilia
  { id: 'sim_versilia', icon: '🌊', name: 'Circuito della Versilia', metric: 'Giro più veloce', unit: 'time' },
  { id: 'sim_apuane', icon: '⛰️', name: 'Anello delle Apuane', metric: 'Giro più veloce', unit: 'time' },
  { id: 'sim_forte', icon: '🏁', name: 'Gran Premio del Forte', metric: 'Giro più veloce', unit: 'time' },
  { id: 'shooter', icon: '🎯', name: 'Commando Versilia', metric: 'Ondate superate', unit: 'wave' },
];

export const RECORD_GAMES = LIFE_GAMES_OPEN ? ALL_RECORD_GAMES : ALL_RECORD_GAMES.filter((g) => !LIFE_GAMES_RECORDS.includes(g.id));

/** I tempi sul giro si salvano come LAP_TIME_BASE − ms, così il server tiene il più alto = il più veloce. */
export const LAP_TIME_BASE = 10000000;

export function formatLapTime(ms) {
  const t = Math.max(0, Math.round(ms));
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const mm = t % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(mm).padStart(3, '0')}`;
}

export const RECORD_GAME_IDS = new Set(RECORD_GAMES.map((g) => g.id));

export function getRecordGameMeta(gameId) {
  return RECORD_GAMES.find((g) => g.id === gameId) || { id: gameId, icon: '🏆', name: gameId, metric: 'Record', unit: '€' };
}

export function formatRecordScore(gameId, score) {
  const meta = getRecordGameMeta(gameId);
  const val = Math.round(Number(score) || 0);
  if (meta.unit === 'pt') return `${formatNum(val)} pt`;
  if (meta.unit === 'time') return formatLapTime(LAP_TIME_BASE - Number(score));
  if (meta.unit === 'wave') return `${formatNum(val)} ondate`;
  if (meta.unit === 'x') return `${Number(score).toFixed(2)}x`;
  return `${formatNum(val)} €`;
}

export const LEDGER_CATEGORIES = [
  { id: 'meals', icon: '🍝', label: 'Piatti Friggitora' },
  { id: 'polpocoin', icon: '🐙', label: 'PolpoCoin' },
  { id: 'plinko', icon: '🟡', label: 'Plinko Patate' },
  { id: 'mines', icon: '💣', label: 'Padella Bomba' },
  { id: 'briscola', icon: '🃏', label: 'Briscola' },
  { id: 'race', icon: '🐎', label: 'Corsa dei Mezzi' },
  { id: 'dice', icon: '🎲', label: 'Dadi da Bancone' },
  { id: 'foosball', icon: '⚽', label: 'Calcio Balilla' },
  { id: 'darts', icon: '🎯', label: 'Freccette da Bar' },
  { id: 'slots', icon: '🎰', label: 'Slot Friggitora' },
  { id: 'roulette', icon: '🎡', label: 'Roulette' },
  { id: 'blackjack', icon: '🃏', label: 'Blackjack' },
  { id: 'poker', icon: '♠️', label: 'Texas Hold’em' },
  { id: 'aviator', icon: '✈️', label: 'Aviator' },
  { id: 'kingBank', icon: '♠️', label: 'Banco del Re' },
  { id: 'palletTower', icon: '🚜', label: 'Torre di Bancali' },
  { id: 'capoDice', icon: '🎲', label: 'Dice del Re' },
  { id: 'limbo', icon: '🚀', label: 'Limbo del Re' },
  { id: 'keno', icon: '🔢', label: 'Keno della Serra' },
  { id: 'scratch', icon: '🎟️', label: 'Gratta e Vinci IP' },
  { id: 'vipWheel', icon: '🎡', label: 'Ruota VIP' },
  { id: 'vipHighRoller', icon: '💎', label: 'Tavolo High-Roller' },
  { id: 'juve', icon: '⚫', label: 'Scommesse Juventus' },
  { id: 'console', icon: '🎮', label: 'PC & Console' },
  { id: 'work', icon: '🚜', label: 'Lavoro & Indennità' },
  { id: 'friends', icon: '🍻', label: 'Uscite con gli amici' },
  { id: 'juveClub', icon: '⚫', label: 'Juventus del Berò' },
  { id: 'sim', icon: '🏎️', label: 'Simulatore di Guida' },
  { id: 'shooter', icon: '🎯', label: 'Commando Versilia' },
  { id: 'tvQuiz', icon: '📺', label: 'Quiz in TV' },
];

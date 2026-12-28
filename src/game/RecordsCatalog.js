import { formatNum } from './utils/MoneyFormat.js';
// Catalogo condiviso dei Record di Gruppo (Hall of Fame su D1) e delle categorie Estratto Conto

export const RECORD_GAMES = [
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
];

export const RECORD_GAME_IDS = new Set(RECORD_GAMES.map((g) => g.id));

export function getRecordGameMeta(gameId) {
  return RECORD_GAMES.find((g) => g.id === gameId) || { id: gameId, icon: '🏆', name: gameId, metric: 'Record', unit: '€' };
}

export function formatRecordScore(gameId, score) {
  const meta = getRecordGameMeta(gameId);
  const val = Math.round(Number(score) || 0);
  if (meta.unit === 'pt') return `${formatNum(val)} pt`;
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
  { id: 'nap', icon: '😴', label: 'Pisolino Furtivo' },
  { id: 'fakeWork', icon: '🕵️', label: 'Fingi di Lavorare' },
  { id: 'kingBank', icon: '♠️', label: 'Banco del Re' },
  { id: 'palletTower', icon: '🚜', label: 'Torre di Bancali' },
  { id: 'liar', icon: '🎲', label: 'Il Bugiardo del Consiglio' },
  { id: 'scratch', icon: '🎟️', label: 'Gratta e Vinci IP' },
  { id: 'vipWheel', icon: '🎡', label: 'Ruota VIP' },
  { id: 'vipHighRoller', icon: '💎', label: 'Tavolo High-Roller' },
  { id: 'juve', icon: '⚫', label: 'Scommesse Juventus' },
  { id: 'console', icon: '🎮', label: 'PC & Console' },
  { id: 'work', icon: '🚜', label: 'Lavoro & Indennità' },
];

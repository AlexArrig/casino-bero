// Prove del Patron (v5.13.0).
// In ogni grado di Ascensione ci sono 4 Prove, una per Mega-Acquisto. Ogni Prova chiede di
// arrivare a un certo Prestigio e di fare cose lungo tutta l'Ascensione (i contatori in
// gs.ascStats sopravvivono ai Prestigi e si azzerano solo ad Ascensione). L'ultimo passo è
// comprare il Mega-Acquisto, che ha un prezzo scalato con l'economia e un vantaggio vero.
// Per ascendere di nuovo (dal grado I in su) servono tutte e 4 le Prove.

import { RANKED_GAMES } from './GameBalance.js';
import { storyScale } from './StoryCatalog.js';
import { legacyAscension } from './AscensionCatalog.js';
import { formatNum } from './utils/MoneyFormat.js';

const fmt = (v) => formatNum(Math.round(v));

function prestigeAt(stars) {
  return {
    key: `prestige_${stars}`,
    label: () => `Raggiungi il Prestigio ⭐${stars} in questa Ascensione`,
    progress: (gs) => `${Math.min(stars, gs.prestigeStars || 0)}/${stars}`,
    check: (gs) => (gs.prestigeStars || 0) >= stars,
  };
}

/** Contatore su tutta l'Ascensione. weekly = quantità fissa (eventi settimanali). */
function asc(key, label, base, { weekly = false } = {}) {
  const target = (gs) => (weekly ? base : Math.ceil(base * storyScale(gs.ascensionLevel || 0)));
  return {
    key: `asc_${key}`,
    label: (gs) => label.replace('{n}', fmt(target(gs))),
    progress: (gs) => `${fmt(Math.min(target(gs), gs.getAscStat(key)))}/${fmt(target(gs))}`,
    check: (gs) => gs.getAscStat(key) >= target(gs),
  };
}

function ranks(baseRank, count, maxRank = 9) {
  const r = (gs) => Math.min(gs.getMaxGameRank(), maxRank, baseRank + Math.floor(legacyAscension(gs.ascensionLevel || 0) / 2));
  const read = (gs) => RANKED_GAMES.filter((g) => gs.getGameRank(g.key) >= r(gs)).length;
  return {
    key: `ranks_${baseRank}_${count}`,
    label: (gs) => `Arriva al Rank ${r(gs)} in ${count} giochi diversi`,
    progress: (gs) => `${Math.min(count, read(gs))}/${count}`,
    check: (gs) => read(gs) >= count,
  };
}

function trialsDone(ids) {
  return {
    key: 'trials_done',
    label: () => 'Completa le altre 3 Prove del Patron',
    progress: (gs) => `${ids.filter((id) => gs.hasPatronPurchase(id)).length}/${ids.length}`,
    check: (gs) => ids.every((id) => gs.hasPatronPurchase(id)),
  };
}

export const PATRON_TRIALS = [
  {
    id: 'trial_sea',
    itemId: 'viareggio_yacht',
    name: 'La Prova del Mare',
    icon: '🌊',
    story: 'Al porto di Viareggio ti aspetta un panfilo. Ma il mare si guadagna: vacanze, Jeep lucida e strada fatta.',
    basePrice: 15000,
    perk: 'Ogni nuovo Prestigio di questa Ascensione parte col Liberty 150S e la Jeep Avenger già pagata.',
    reqs: [
      prestigeAt(1),
      asc('vacation', 'Fai {n} Vacanze da Sogno in questa Ascensione', 3, { weekly: true }),
      asc('wash', 'Lava la Jeep {n} volte in questa Ascensione', 4),
    ],
  },
  {
    id: 'trial_kitchen',
    itemId: 'friggitora_michelin',
    name: 'La Prova della Cucina',
    icon: '🍳',
    story: 'Tre stelle Michelin per la Friggitora: prima però devi conoscere la sua cucina meglio di chiunque.',
    basePrice: 30000,
    perk: 'Le vincite sui piatti della Friggitora pagano ×1,25.',
    reqs: [
      prestigeAt(2),
      asc('mealWin', 'Indovina {n} piatti in questa Ascensione (di fila valgono di più)', 24),
      asc('triplete', 'Fai il Triplete {n} volte in questa Ascensione', 2, { weekly: true }),
    ],
  },
  {
    id: 'trial_stadium',
    itemId: 'juve_shares',
    name: 'La Prova dello Stadium',
    icon: '⚫',
    story: 'Un posto in tribuna autorità non si compra e basta: bisogna esserci, partita dopo partita.',
    basePrice: 60000,
    perk: 'Le scommesse sulla Juventus e la Schedina del weekend pagano il doppio.',
    reqs: [
      prestigeAt(3),
      asc('juve', 'Guarda {n} partite della Juventus in questa Ascensione', 3, { weekly: true }),
      asc('schedina', 'Gioca {n} Schedine del weekend in questa Ascensione', 2, { weekly: true }),
      ranks(6, 3, 8),
    ],
  },
  {
    id: 'trial_versilia',
    itemId: 'versilia_keys',
    name: 'La Prova della Versilia',
    icon: '👑',
    story: 'Le Chiavi della Versilia vanno a chi ha superato tutte le prove e domina la Sala Giochi.',
    basePrice: 120000,
    perk: 'Nella storia gli Atti chiedono il 30% di giorni in meno e i premi dei capitoli raddoppiano.',
    reqs: [
      prestigeAt(4),
      trialsDone(['viareggio_yacht', 'friggitora_michelin', 'juve_shares']),
      ranks(7, 6, 9),
    ],
  },
];

export function getPatronTrialByItem(itemId) {
  return PATRON_TRIALS.find((t) => t.itemId === itemId) || null;
}

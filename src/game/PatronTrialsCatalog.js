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

/** Contatore su tutta l'Ascensione. weekly = quantità fissa (eventi settimanali); maxScale = tetto alla crescita col grado (v5.102.0). */
/** free(gs) = requisito già fatto (es. bollette con l'Esenzione Fiscale, v5.106.0). */
function asc(key, label, base, { weekly = false, maxScale = Infinity, free = null } = {}) {
  const target = (gs) => (weekly ? base : Math.ceil(base * Math.min(maxScale, storyScale(gs.ascensionLevel || 0))));
  const stat = (gs) => (free?.(gs) ? target(gs) : gs.getAscStat(key));
  return {
    key: `asc_${key}`,
    label: (gs) => label.replace('{n}', fmt(target(gs))),
    progress: (gs) => `${fmt(Math.min(target(gs), stat(gs)))}/${fmt(target(gs))}`,
    check: (gs) => stat(gs) >= target(gs),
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
      asc('mealWin', 'Indovina {n} piatti in questa Ascensione (di fila valgono di più)', 24, { maxScale: 1.5 }),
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

// === v5.96+ · Fase 3 del piano endgame: Prove a rotazione dal grado VI (v5.97.0) ===
// Dal VI: 2 Prove fisse (Cucina e Versilia) + 2 pescate a ogni Ascensione. Una delle due pescate
// è sempre la Prova della Varietà (i 3 giochi che hai giocato meno). Ogni slot si chiude con un
// Mega-Acquisto di secondo livello, che vale anche come il primo (vedi PATRON_MEGA_UPGRADES).

export const TRIAL_ROTATION_MIN = 6;

/** Giochi che la Prova della Varietà può chiedere (Sala Giochi, Camera e casinò; niente Sala VIP né Gratta). */
export const VARIETY_GAMES = ['slots', 'race', 'foosball', 'mines', 'plinko', 'darts', 'briscola', 'dice', 'roulette', 'blackjack', 'aviator'];

/** Contatore che conta il massimo (non la somma), es. la serie 🔥. */
function ascMax(key, label, base) {
  const target = (gs) => Math.ceil(base * Math.min(1.6, 1 + 0.05 * Math.max(0, (gs.ascensionLevel || 0) - 6)));
  return {
    key: `asc_${key}`,
    label: (gs) => label.replace('{n}', fmt(target(gs))),
    progress: (gs) => `${fmt(Math.min(target(gs), gs.getAscStat(key)))}/${fmt(target(gs))}`,
    check: (gs) => gs.getAscStat(key) >= target(gs),
  };
}

/** Elenco delle Prove che si possono pescare. available(gs) = si può pescare per questo giocatore. */
export const ROTATING_TRIALS = [
  {
    id: 'rot_friends',
    icon: '🤝',
    name: 'La Prova degli Amici',
    story: 'Il Patron non sale da solo: gli amici devono vederti spesso, e al bancone.',
    reqs: () => [asc('friendXp', 'Guadagna {n} XP con gli amici in questa Ascensione', 180), asc('drink', 'Bevi {n} volte con un amico', 2)],
  },
  {
    id: 'rot_cards',
    icon: '🃏',
    name: 'La Prova delle Carte',
    story: 'Nell’album del Patron mancano ancora delle pagine.',
    reqs: () => [asc('pack', 'Apri {n} bustine o Box di Carte del Berò', 8)],
  },
  {
    id: 'rot_quiz',
    icon: '📺',
    name: 'La Prova del Quiz',
    story: 'Il giovedì sera la Versilia guarda la TV: fatti vedere preparato.',
    reqs: () => [asc('tvQuiz', 'Partecipa a {n} quiz della sera', 2, { weekly: true }), asc('quizCorrect', 'Rispondi giusto a {n} domande nei quiz', 8, { weekly: true })],
  },
  {
    id: 'rot_schedina',
    icon: '⚽',
    name: 'La Prova della Schedina',
    story: 'Al bar si parla solo di calcio: serve una Schedina vincente da appendere.',
    reqs: () => [asc('schedina', 'Gioca {n} Schedine del weekend', 2, { weekly: true }), asc('tg', 'Guarda il TG della Versilia {n} volte', 3)],
  },
  {
    id: 'rot_juve',
    icon: '⚫',
    name: 'La Prova della Curva',
    story: 'La Curva ti riconosce solo se ci sei quando la Juve vince.',
    reqs: () => [asc('juve', 'Guarda {n} partite della Juventus', 2, { weekly: true }), asc('juveWin', 'Guarda {n} vittorie della Juventus', 1, { weekly: true })],
  },
  {
    id: 'rot_gaming',
    icon: '🚀',
    name: 'La Prova del Ranked',
    story: 'Al PC del Berò si gioca sul serio: Rocket League e raid di WoW.',
    reqs: () => [asc('rl', 'Gioca {n} partite di Rocket League al PC', 6), asc('wow', 'Fai {n} raid di World of Warcraft', 2, { weekly: true })],
  },
  {
    id: 'rot_ranks',
    icon: '🎖️',
    name: 'La Prova del Gran Maestro',
    story: 'Il Patron deve migliorare, non solo vincere: sali di rank nei giochi.',
    reqs: () => [asc('rankUp', 'Sali di rank {n} volte nei giochi', 2)],
  },
  {
    id: 'rot_streak',
    icon: '🔥',
    name: 'La Prova della Serie',
    story: 'Una serie di vittorie di fila che si racconti al bar per settimane.',
    reqs: () => [ascMax('streak', 'Fai una serie 🔥 di {n} vittorie di fila', 10)],
  },
  {
    id: 'rot_crazy',
    icon: '🎡',
    name: 'La Prova del Crazy Time',
    story: 'La ruota gira per tutti, ma solo il Patron la sfrutta fino in fondo.',
    reqs: () => [asc('crazySpin', 'Gira il Crazy Time {n} volte', 3), asc('crazyWin', 'Incassa {n} vincite potenziate dal Crazy Time', 6)],
  },
  {
    id: 'rot_ip',
    icon: '🎟️',
    name: 'La Prova dell’IP',
    story: 'Da Marika all’IP ti conoscono tutti: caffè e Gratta, tutti i giorni.',
    reqs: () => [asc('freeScratch', 'Gratta {n} Gratta e Vinci giornalieri', 5), asc('ipVisit', 'Prendi {n} caffè all’IP da Marika', 3)],
  },
  {
    id: 'rot_polpo',
    icon: '🐙',
    name: 'La Prova del Polpo',
    story: 'Il Polpo rispetta solo chi lo batte sul suo terreno.',
    reqs: () => [asc('coinProfit', 'Vendi PolpoCoin in guadagno {n} volte', 2), asc('invitational', 'Gioca {n} volte al Torneo del Polpo', 1, { weekly: true })],
  },
  {
    id: 'rot_house',
    icon: '🏠',
    name: 'La Prova della Casa',
    story: 'Un Patron paga i conti e aiuta la famiglia.',
    reqs: () => [asc('bill', 'Paga {n} bollette', 3, { weekly: true, free: (gs) => Boolean(gs.hasPatronTalent?.('tax_exempt')) }), asc('maffucci', 'Usa la Carta del Maffucci o paga la benzina {n} volte', 3)],
  },
  {
    id: 'rot_council',
    icon: '🏛️',
    name: 'La Prova del Consiglio',
    story: 'Il Consiglio del Maffucci deve uscire convinto, e l’Ispettore a mani vuote.',
    available: (gs) => Boolean(gs.isCapoActive?.()),
    reqs: () => [asc('councilWin', 'Vinci {n} Consigli della settimana', 2, { weekly: true }), asc('inspectorEscape', 'Sfuggi all’Ispettore {n} volta', 1, { weekly: true })],
  },
  {
    id: 'rot_console',
    icon: '🎮',
    name: 'La Prova della Console',
    story: 'Switch, PS5 e Steam Deck non si prendono la polvere.',
    available: (gs) => Boolean(gs.ownedConsoles?.length || gs.consoles?.length),
    reqs: () => [asc('consoleGame', 'Gioca {n} partite alle console', 6), asc('nerd', 'Fai {n} sessioni nerd al PC', 3)],
  },
  {
    id: 'rot_life',
    icon: '💃',
    name: 'La Prova della Bella Vita',
    story: 'Mattine sotto le coperte e balli in Cucina: il Patron se la gode.',
    reqs: () => [asc('insta', 'Fai {n} cose sotto le coperte la mattina', 6), asc('emote', 'Fai {n} emote', 10)],
  },
  {
    id: 'rot_records',
    icon: '🏆',
    name: 'La Prova dei Record',
    story: 'Il tuo nome deve salire nei Record del Gruppo.',
    reqs: () => [asc('recordUp', 'Migliora {n} tuoi Record personali', 3, { weekly: true })],
  },
];

/** La Prova della Varietà: i giochi li sceglie il pescaggio (i 3 che hai giocato meno). */
export function varietyTrial(games = []) {
  return {
    id: 'rot_variety',
    icon: '🎲',
    name: 'La Prova della Varietà',
    story: 'Il Patron non vive di un solo gioco: tocca a quelli che hai lasciato indietro.',
    reqs: () =>
      games.map((key) => {
        const meta = RANKED_GAMES.find((g) => g.key === key);
        return asc(`p_${key}`, `Gioca {n} partite a ${meta?.icon || ''} ${meta?.name || key}`, 6);
      }),
  };
}

export function getRotatingTrial(id, games) {
  if (id === 'rot_variety') return varietyTrial(games);
  return ROTATING_TRIALS.find((t) => t.id === id) || null;
}

/** Mega-Acquisti di secondo livello (dal VI): ognuno vale anche come quello di primo livello. */
export const PATRON_MEGA_UPGRADES = {
  viareggio_fleet: 'viareggio_yacht',
  friggitora_chain: 'friggitora_michelin',
  juve_curva: 'juve_shares',
  versilia_crown: 'versilia_keys',
};

const SLOT_PERKS = {
  viareggio_fleet: 'Come lo Yacht (Liberty e Jeep già pagati a ogni Prestigio) e in più Vacanze e gite costano la metà.',
  friggitora_chain: 'Le vincite sui piatti della Friggitora pagano ×1,4.',
  juve_curva: 'Le scommesse sulla Juventus e la Schedina del weekend pagano ×2,5.',
  versilia_crown: 'Nella storia gli Atti chiedono il 40% di giorni in meno e i premi dei capitoli valgono ×2,5.',
};

/** Prove del grado in corso: fino al V le 4 di sempre, dal VI 2 fisse + 2 pescate (draw = gs.getTrialDraw()). */
export function patronTrialsFor(gs) {
  const lv = gs.ascensionLevel || 0;
  if (lv < TRIAL_ROTATION_MIN) return PATRON_TRIALS;
  const draw = gs.getTrialDraw();
  const kitchen = PATRON_TRIALS[1];
  const versilia = PATRON_TRIALS[3];
  const slot = (rotId, itemId, stars, basePrice) => {
    const t = getRotatingTrial(rotId, draw.games);
    return {
      id: t.id,
      itemId,
      name: t.name,
      icon: t.icon,
      story: t.story,
      basePrice,
      perk: SLOT_PERKS[itemId],
      drawn: true,
      reqs: [prestigeAt(stars), ...t.reqs(gs)],
    };
  };
  const list = [
    slot(draw.a, 'viareggio_fleet', 1, 30000),
    { ...kitchen, id: 'trial_kitchen2', itemId: 'friggitora_chain', basePrice: 60000, perk: SLOT_PERKS.friggitora_chain },
    slot(draw.b, 'juve_curva', 3, 120000),
    {
      ...versilia,
      id: 'trial_versilia2',
      itemId: 'versilia_crown',
      basePrice: 240000,
      perk: SLOT_PERKS.versilia_crown,
      reqs: [prestigeAt(4), trialsDone(['viareggio_yacht', 'friggitora_michelin', 'juve_shares']) /* valgono anche i secondi livelli */, ranks(7, 6, 9)],
    },
  ];
  // Niente blocchi retroattivi: uno slot già chiuso col Mega-Acquisto di primo livello in questo giro resta quello.
  const owned = Array.isArray(gs.patronPurchases) ? gs.patronPurchases : [];
  return list.map((t, i) => (owned.includes(PATRON_TRIALS[i].itemId) ? PATRON_TRIALS[i] : t));
}

export function getPatronTrialForItem(itemId, gs) {
  return patronTrialsFor(gs).find((t) => t.itemId === itemId) || PATRON_TRIALS.find((t) => t.itemId === itemId) || null;
}

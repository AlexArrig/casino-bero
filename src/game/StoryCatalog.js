// Storia del Berò a Atti (v5.12.0; dalla v5.38.0 5 Atti, ognuno unione di due dei 10 Atti di prima).
// Ogni Prestigio (0–4) è un Atto diverso con 5 capitoli: il Cap.1 è la scena d'apertura,
// i Cap.2–5 chiedono di fare cose (non solo di comprarle) in parti diverse del gioco.
// Completare il Cap.5 sblocca il Prestigio successivo.
// In Ascensione gli Atti si rifanno in versione Patron: le quantità crescono con il grado.
// Tutti i contatori sono "di questo giro": si azzerano a ogni Prestigio (Estratto Conto,
// giorni, livelli NPC, storyStats). Fanno eccezione i Rank, che sono permanenti.

import { RANKED_GAMES } from './GameBalance.js';
import { legacyAscension, toRoman } from './AscensionCatalog.js';
import { MAX_RECIPE_BOOK_DISHES } from './ExpansionCatalog.js';
import { formatNum } from './utils/MoneyFormat.js';

export const STORY_VERSION = 2;

/** Quanto crescono le quantità nella versione Patron (Ascensione). */
export function storyScale(ascensionLevel = 0) {
  // v5.97.0: oltre il V sale ancora piano (+5% a grado, al massimo +50%), così il giro non si accorcia.
  const lv = Math.max(0, Math.floor(Number(ascensionLevel) || 0));
  const late = Math.min(1.5, 1 + 0.05 * Math.max(0, lv - 5));
  return (1 + 0.25 * Math.min(6, legacyAscension(ascensionLevel))) * late;
}

// --- Costruttori di requisiti -------------------------------------------------
// Ogni requisito: { key, label(gs, s), progress(gs, s), check(gs, s) } con s = storyScale.

// Capitoli più corti (v5.45.7): le quantità oltre 2 valgono il 70% (arrotondate, minimo 2),
// i giorni minimi l'80%, le vincite del giro il 70%, i giochi da provare l'80%.
const STORY_EFFORT = 0.7;
const STORY_DAYS_EFFORT = 0.8;
const n = (base, s) => {
  const t = base * s;
  return t <= 2 ? Math.max(1, Math.ceil(t)) : Math.max(2, Math.round(t * STORY_EFFORT));
};
const fmt = (v) => formatNum(Math.round(v));

// Le etichette si scrivono al plurale: con quantità 1 passano al singolare.
const SINGULAR = [
  ['Sfide Settimanali', 'Sfida Settimanale'],
  ['grattini gratis giornalieri', 'grattino gratis giornaliero'],
  ['Carte uniche', 'Carta unica'],
  ['Vacanze', 'Vacanza'],
  ['compleanni', 'compleanno'],
  ['Schedine', 'Schedina'],
  ['volte', 'volta'],
  ['bollette', 'bolletta'],
  ['partite', 'partita'],
  ['mani', 'mano'],
  ['giri', 'giro'],
  ['turni', 'turno'],
  ['bustine', 'bustina'],
  ['lanci', 'lancio'],
  ['voli', 'volo'],
  ['colpi', 'colpo'],
  ['mattine', 'mattina'],
  ['giorni', 'giorno'],
  ['pezzi', 'pezzo'],
  ['piatti', 'piatto'],
];
function withCount(label, value) {
  let out = label.replace('{n}', fmt(value));
  if (value === 1) {
    for (const [pl, sg] of SINGULAR) out = out.replace(new RegExp(`(\\b1\\b[^0-9]*?)\\b${pl}\\b`), `$1${sg}`);
  }
  return out;
}

function counter(key, label, base, read, { scaled = true, maxScale = Infinity } = {}) {
  // v5.101.0: `maxScale` = tetto alla crescita con l'Ascensione (giochi lenti come il Poker).
  const target = (s) => (scaled ? n(base, Math.min(s, maxScale)) : base);
  return {
    key,
    label: (gs, s) => withCount(label, target(s)),
    progress: (gs, s) => `${fmt(Math.min(target(s), read(gs)))}/${fmt(target(s))}`,
    check: (gs, s) => read(gs) >= target(s),
  };
}

function flag(key, label, read) {
  return { key, label: () => label, progress: () => '', check: (gs) => Boolean(read(gs)) };
}

/** Partite di questo giro a un gioco col rank (Plinko: lanci, Poker: mani). */
// v5.101.0: una mano di Poker vale 5 minuti di gioco: con l'Ascensione 9 il vecchio capitolo chiedeva 105 mani.
const POKER_PLAYS = { maxScale: 1.5 };
const plays = (game, label, base, opts) => counter(`plays_${game}`, label, base, (gs) => gs.getStoryPlays(game), opts);
// Eventi settimanali (torneo, Ruota VIP, Raid, Juve, Schedina, sfide, compleanni):
// quantità fisse anche nella versione Patron, altrimenti servirebbero mesi.
const WEEKLY = { scaled: false };
/** Azioni contate dalla storia (vedi STORY_HOOKS in GameState). */
const story = (key, label, base, opts) => counter(`story_${key}`, label, base, (gs) => gs.getStoryStat(key), opts);
// v5.73.3: le Sfide del giorno seguono la data vera, il contatore del giro si azzera col Prestigio.
// Contano anche quelle già completate oggi, così un Prestigio a metà giornata non blocca la missione.
const dailyChallenges = (label, base) =>
  counter('story_weekly', label, base, (gs) => Math.max(gs.getStoryStat('weekly'), gs.getDailyChallengesDoneToday?.() || 0), WEEKLY);
// Bollette: con l'Esenzione Totale del Patron non arrivano più, quindi il requisito è già fatto.
const bills = (label, base) =>
  counter('story_bill', label, base, (gs) => (gs.hasPatronTalent?.('tax_exempt') ? Infinity : gs.getStoryStat('bill')));
// Vacanze da Sogno: contano anche le gite in giornata.
// Vacanze da Sogno fatte nel giro (anche la stessa più volte); i vecchi salvataggi contano i timbri.
const vacTrips = (gs) => Math.max(gs.vacations?.length || 0, gs.getStoryStat?.('vacTrip') || 0);
const vacOrTrips = (gs) => vacTrips(gs) + (gs.getStoryStat?.('dayTrip') || 0);
// Le Chiavi della Versilia (Prova del Patron) riducono i giorni del 30%.
const days = (base) => {
  const target = (gs) => Math.max(1, Math.ceil(base * STORY_DAYS_EFFORT * (gs.getStoryDaysMultiplier?.() ?? 1)));
  return {
    key: 'days',
    base,
    label: (gs) => `Vivi almeno ${target(gs)} giorni in questo giro`,
    progress: (gs) => `${Math.min(target(gs), gs.dayNumber || 1)}/${target(gs)}`,
    check: (gs) => (gs.dayNumber || 1) >= target(gs),
  };
};
const npc = (id, name, lv) =>
  counter(`npc_${id}`, `Porta ${name} al Lv.{n}`, lv, (gs) => gs.getNpcLevel(id), { scaled: false });
const mealWins = (base) =>
  counter('meal_wins', 'Indovina {n} piatti della Friggitora', base, (gs) => gs.totalMealWins || 0);
const newDishes = (base) => {
  const target = (gs, s) =>
    Math.max(0, Math.min(n(base, s), MAX_RECIPE_BOOK_DISHES - (gs.storyStats?.dishesAtStart ?? 0)));
  const read = (gs) => (gs.discoveredDishes?.length || 0) - (gs.storyStats?.dishesAtStart ?? 0);
  return {
    key: 'new_dishes',
    label: (gs, s) =>
      target(gs, s) > 0 ? `Scopri ${target(gs, s)} piatti nuovi nel Ricettario` : 'Ricettario completo (150/150) ✨',
    progress: (gs, s) => `${Math.min(target(gs, s), Math.max(0, read(gs)))}/${target(gs, s)}`,
    check: (gs, s) => read(gs) >= target(gs, s),
  };
};
const ranks = (rank, count) => {
  const r = (gs, s) => Math.min(gs.getMaxGameRank(), rank + Math.floor((s - 1) / 0.5));
  const read = (gs, s) => RANKED_GAMES.filter((g) => gs.getGameRank(g.key) >= r(gs, s)).length;
  return {
    key: `ranks_${rank}_${count}`,
    label: (gs, s) => `Arriva al Rank ${r(gs, s)} in ${count} giochi diversi`,
    progress: (gs, s) => `${Math.min(count, read(gs, s))}/${count}`,
    check: (gs, s) => read(gs, s) >= count,
  };
};
const gamesTried = (baseCount) => {
  const count = Math.max(2, Math.round(baseCount * 0.8));
  const read = (gs) => RANKED_GAMES.filter((g) => gs.getStoryPlays(g.key) > 0).length;
  // v5.45.7: l'indizio dice quali giochi mancano ancora.
  const missing = (gs) => RANKED_GAMES.filter((g) => !(gs.getStoryPlays(g.key) > 0));
  return {
    key: `tried_${count}`,
    hint: (gs) => {
      const m = missing(gs);
      return m.length ? `Mancano: ${m.map((g) => `${g.icon} ${g.name}`).join(' · ')}` : '';
    },
    label: () => `Prova ${count} giochi diversi della Sala Giochi`,
    progress: (gs) => `${Math.min(count, read(gs))}/${count}`,
    check: (gs) => read(gs) >= count,
  };
};
const won = (baseEuro) => {
  const target = (gs) => Math.round(gs.getScaledPrice(baseEuro) * STORY_EFFORT);
  return {
    key: `won_${baseEuro}`,
    label: (gs) => `Vinci almeno ${fmt(target(gs))} € in questo giro`,
    progress: (gs) => `${fmt(Math.min(target(gs), gs.totalWon || 0))}/${fmt(target(gs))} €`,
    check: (gs) => (gs.totalWon || 0) >= target(gs),
  };
};

// --- Gli Atti ---------------------------------------------------------------------

/** I 10 Atti di prima: dalla v5.38.0 si uniscono a coppie in STORY_ACTS. */
const LEGACY_ACTS = [
  {
    act: 1,
    prestige: 0,
    name: 'Il Divano',
    icon: '🛋️',
    intro:
      'Camera del Berò, sveglia ignorata per la settima volta. Il muletto in serra aspetta, la Friggitora frigge, e il sogno di vita è ancora tutto da scrivere.',
    chapters: [
      {
        name: 'Re del Mercoldì',
        icon: '🛵',
        rewardEuro: 500,
        unlockText: "Sblocca il Gratta e Vinci d’Oro all'IP da Marika!",
        story: 'Prima regola del Berò: un mezzo per scappare dalla serra e qualcosa da giocare quando si torna.',
        reqs: [
          flag('scooter', 'Possiedi il Liberty 150S', (gs) => gs.scooterOwned),
          counter('console', 'Possiedi almeno {n} Console', 1, (gs) => gs.consoles?.length || 0, { scaled: false }),
          counter('work', 'Fai {n} giorni in serra (anche in malattia o infortunio)', 3, (gs) => gs.getStorySerraDays()),
          mealWins(3),
          gamesTried(3),
        ],
      },
      {
        name: 'Signore della Versilia',
        icon: '🚙',
        rewardEuro: 1500,
        unlockText: 'Sblocca la Sala VIP High-Roller in Versilia!',
        story: 'Il Liberty non basta più: in Versilia si arriva in Jeep, con le carte giuste in tasca.',
        reqs: [
          flag('jeep', 'Possiedi la Jeep Avenger', (gs) => gs.jeep?.owned),
          counter('cards', 'Colleziona {n} Carte uniche', 8, (gs) => gs.getUniqueCardsCount(), { scaled: false }),
          story('ipVisit', "Passa {n} volte all'IP da Marika", 2),
          won(6000),
          days(5),
        ],
      },
      {
        name: 'Magnate della Frittura',
        icon: '👑',
        rewardEuro: 3500,
        unlockText: 'Sblocca il Torneo "Il Polpo Invitational"!',
        story: 'La Jeep va pagata fino all’ultima rata, il PC va pompato e una vacanza te la meriti.',
        reqs: [
          flag('jeepPaid', 'Jeep Avenger 100% pagata', (gs) => gs.jeep?.owned && gs.getJeepRemainingDebt() <= 0),
          counter('endgame', 'Almeno {n} Upgrade PC Endgame', 1, (gs) => gs.endgameUpgrades?.length || 0, {
            scaled: false,
          }),
          counter('vac', 'Fai almeno {n} Vacanza da Sogno o Gita in giornata', 1, vacOrTrips, { scaled: false }),
          npc('marika', 'Marika', 2),
          days(8),
        ],
      },
      {
        name: 'Leggenda Assoluta del Berò',
        icon: '🌟',
        rewardEuro: 10000,
        unlockText: 'Sblocca il Prestigio ⭐1 e l’Atto II: la 💳 Carta del Maffucci!',
        story: 'Una statua d’oro in salotto, tre vacanze sul diario e il Ricettario che si riempie: è ora di salire di livello.',
        reqs: [
          flag('statue', 'Costruisci la Statua d’Oro', (gs) => gs.hasEndgameUpgrade('gold_statue')),
          counter('vacAll', 'Fai {n} Vacanze o Gite in giornata', 3, vacOrTrips, {
            scaled: false,
          }),
          newDishes(25),
          days(12),
        ],
      },
    ],
  },
  {
    act: 2,
    prestige: 1,
    name: 'La Carta del Maffucci',
    icon: '💳',
    intro:
      'Nel portafoglio c’è una carta che non dovrebbe esserci. Paga benzina e rate a 0 €… finché il Babbo non legge l’estratto conto.',
    chapters: [
      {
        name: 'Il Primo Strisciamento',
        icon: '💳',
        rewardEuro: 800,
        unlockText: 'Il Babbo non sospetta ancora niente.',
        story: 'Una strisciata per la benzina, una bolletta pagata per non dare nell’occhio.',
        reqs: [
          story('maffucci', 'Usa la Carta del Maffucci o paga la benzina alla famiglia {n} volte', 2),
          bills('Paga {n} bollette', 1),
          counter('work', 'Fai {n} giorni in serra (anche in malattia o infortunio)', 2, (gs) => gs.getStorySerraDays()),
          days(3),
        ],
      },
      {
        name: 'Caffè da Marika',
        icon: '⛽',
        rewardEuro: 1500,
        unlockText: 'Marika ti tiene da parte il biglietto migliore.',
        story: 'All’IP si sa tutto di tutti: un caffè, un grattino, due chiacchiere con Marika.',
        reqs: [
          npc('marika', 'Marika', 2),
          plays('scratch', "Gratta {n} Gratta e Vinci d’Oro all'IP", 3),
          story('freeScratch', 'Ritira {n} grattini gratis giornalieri', 3),
          days(5),
        ],
      },
      {
        name: 'L’Album del Berò',
        icon: '🃏',
        rewardEuro: 2500,
        unlockText: 'Le carte rare iniziano a girare.',
        story: 'Bustine, doppioni e la Padella Bomba: il Berò scopre la passione del rischio calcolato.',
        reqs: [
          story('pack', 'Apri {n} bustine di carte', 3),
          plays('mines', 'Gioca {n} partite a Padella Bomba', 8),
          plays('slots', 'Fai {n} giri alla Slot Friggitora', 15),
          mealWins(6),
        ],
      },
      {
        name: 'L’Erede del Maffucci',
        icon: '🏦',
        rewardEuro: 6000,
        unlockText: 'Sblocca il Prestigio ⭐2 e l’Atto III: il Socio del Polpo!',
        story: 'Bollette in ordine, carta usata con giudizio, e il Babbo ancora all’oscuro. Quasi.',
        reqs: [
          bills('Paga {n} bollette', 4),
          story('maffucci', 'Usa la Carta del Maffucci o paga la benzina alla famiglia {n} volte', 4),
          ranks(3, 2),
          newDishes(10),
          days(9),
        ],
      },
    ],
  },
  {
    act: 3,
    prestige: 2,
    name: 'Il Socio del Polpo',
    icon: '🐙',
    intro:
      'Il Polpo ti ha notato. Parla di PolpoCoin, di soffiate al TG e di un tavolo verde dove si fanno i soldi veri.',
    chapters: [
      {
        name: 'La Soffiata',
        icon: '📺',
        rewardEuro: 1000,
        unlockText: 'Il TG della Versilia diventa la tua Borsa.',
        story: 'Il TG della Versilia dice più di quanto sembri. Il Polpo lo sa, e adesso anche tu.',
        reqs: [
          story('tg', 'Guarda {n} volte il TG della Versilia', 3),
          story('coinBuy', 'Compra PolpoCoin {n} volte', 2),
          days(3),
        ],
      },
      {
        name: 'Il Tavolo Verde',
        icon: '♠️',
        rewardEuro: 2000,
        unlockText: 'Il Polpo ti fa sedere al suo tavolo.',
        story: 'Il BeròStars apre le porte: mani su mani contro il Polpo e la Friggitora.',
        reqs: [
          plays('poker', 'Gioca {n} mani a Texas Hold’em', 20, POKER_PLAYS),
          npc('polpo', 'Il Polpo', 3),
          story('coinProfit', 'Vendi PolpoCoin in guadagno {n} volte', 1),
        ],
      },
      {
        name: 'Casinò di Famiglia',
        icon: '🎰',
        rewardEuro: 3500,
        unlockText: 'Il Polpo ti presenta al banco.',
        story: 'Roulette, Blackjack e il torneo del Polpo: è il suo mondo, e adesso è anche il tuo.',
        reqs: [
          plays('roulette', 'Gioca {n} giri di Roulette', 10),
          plays('blackjack', 'Gioca {n} mani a Blackjack', 10),
          story('invitational', 'Partecipa al Polpo Invitational {n} volte', 1, WEEKLY),
          days(7),
        ],
      },
      {
        name: 'Socio del Polpo',
        icon: '🤝',
        rewardEuro: 8000,
        unlockText: 'Sblocca il Prestigio ⭐3 e l’Atto IV: la Serra!',
        story: 'Stretta di tentacolo: da oggi sei socio. Ma la serra, laggiù, ti chiama ancora.',
        reqs: [plays('poker', 'Gioca {n} mani a Texas Hold’em', 30, POKER_PLAYS), ranks(3, 4), won(25000), days(10)],
      },
    ],
  },
  {
    act: 4,
    prestige: 3,
    name: 'La Serra',
    icon: '🌷',
    intro:
      'Il Capo chiama, il Monty scrive su Discord, il PC reclama la sua sessione. La vita in serra non è mai stata così piena.',
    chapters: [
      {
        name: 'Turno Pieno',
        icon: '🚜',
        rewardEuro: 1200,
        unlockText: 'Il Capo ti guarda con rispetto.',
        story: 'Muletto, fiori e una pausa su Discord: il turno perfetto ha il suo ritmo.',
        reqs: [
          counter('work', 'Fai {n} giorni in serra (anche in malattia o infortunio)', 4, (gs) => gs.getStorySerraDays()),
          story('discord', 'Controlla Discord {n} volte', 3),
          days(3),
        ],
      },
      {
        name: 'La Sessione',
        icon: '🖥️',
        rewardEuro: 2200,
        unlockText: 'Il PC del Berò torna a ruggire.',
        story: 'Quattro schermi, una sedia e tutta la notte davanti: Rocket League, WoW e chi più ne ha.',
        reqs: [
          story('nerd', 'Nerda al PC {n} volte', 3),
          story('rl', 'Gioca {n} partite a Rocket League', 5),
          story('wow', 'Completa {n} Raid di WoW', 1, WEEKLY),
        ],
      },
      {
        name: 'Il Giaguaro',
        icon: '🐆',
        rewardEuro: 3500,
        unlockText: 'La Mossa del Giaguaro non ha più segreti.',
        story: 'Certe mattine il letto vince. Il Berò lo chiama strategia.',
        reqs: [
          counter('giaguaro', 'Fai la Mossa del Giaguaro {n} volte', 2, (gs) => gs.giaguaroCount || 0),
          story('insta', 'Fai {n} cose sotto le coperte la mattina', 3),
          counter('daysOff', 'Prenditi {n} giorni di ferie', 1, (gs) => gs.totalDaysOff || 0),
          days(7),
        ],
      },
      {
        name: 'Intoccabile della Serra',
        icon: '🔇',
        rewardEuro: 9000,
        unlockText: 'Sblocca il Prestigio ⭐4 e l’Atto V: Mercoldì!',
        story: 'In serra ormai sei un’istituzione. Freccette e Balilla al bar per festeggiare.',
        reqs: [
          plays('darts', 'Gioca {n} partite a Freccette', 8),
          plays('foosball', 'Gioca {n} partite a Calcio Balilla', 5),
          counter('work', 'Fai {n} giorni in serra (anche in malattia o infortunio)', 8, (gs) => gs.getStorySerraDays()),
          days(10),
        ],
      },
    ],
  },
  {
    act: 5,
    prestige: 4,
    name: 'Mercoldì',
    icon: '🎺',
    intro:
      'Il Mercoldì non è un giorno, è uno stato mentale. Piatti, partite della Juve e la Schedina del weekend: è la settimana perfetta.',
    chapters: [
      {
        name: 'Il Giorno Sacro',
        icon: '🎺',
        rewardEuro: 1500,
        unlockText: 'Il Mercoldì ti sorride.',
        story: 'Il Mercoldì moltiplica tutto, anche la fame: tre piatti indovinati, almeno.',
        reqs: [
          counter('mercoldi', 'Vinci {n} volte di Mercoldì', 3, (gs) => gs.mercoldiWins || 0),
          mealWins(8),
          days(4),
        ],
      },
      {
        name: 'Fino alla Fine',
        icon: '⚫',
        rewardEuro: 2500,
        unlockText: 'Allo Stadium col cuore.',
        story: 'Divano, TV del Berò e la Juve in campo: la Schedina è già giocata.',
        reqs: [
          counter('juve', 'Guarda {n} partite della Juventus', 1, (gs) => gs.juveMatchesWatched || 0, WEEKLY),
          story('schedina', 'Gioca {n} Schedine del weekend', 1, WEEKLY),
          days(7),
        ],
      },
      {
        name: 'Il Triplete',
        icon: '🏆',
        rewardEuro: 4000,
        unlockText: 'Pranzo, Merenda e Cena: tutti tuoi.',
        story: 'La Friggitora non ha più segreti: pranzo, merenda e cena indovinati nello stesso giorno.',
        reqs: [
          story('triplete', 'Fai il Triplete (tutti i pasti indovinati in un giorno) {n} volte', 1),
          plays('slots', 'Fai {n} giri alla Slot Friggitora', 20),
          dailyChallenges('Completa {n} Sfide del giorno', 2),
        ],
      },
      {
        name: 'Imperatore del Mercoldì',
        icon: '👑',
        rewardEuro: 10000,
        unlockText: 'Sblocca il Prestigio ⭐5 e l’Atto VI: la Versilia!',
        story: 'Corse, dadi e Mercoldì: il bar del Berò ha un nuovo imperatore.',
        reqs: [
          plays('race', 'Scommetti {n} volte alla Corsa dei Mezzi', 10),
          plays('dice', 'Lancia {n} volte ai Dadi', 10),
          newDishes(10),
          days(10),
        ],
      },
    ],
  },
  {
    act: 6,
    prestige: 5,
    name: 'La Versilia',
    icon: '🌊',
    intro:
      'La Jeep è lucida, il mare è a due passi e la Sala VIP aspetta solo te. La Versilia diventa casa.',
    chapters: [
      {
        name: 'Jeep da Sogno',
        icon: '🚙',
        rewardEuro: 2000,
        unlockText: 'La Jeep del Berò fa girare la testa.',
        story: 'Vernice nuova, un pezzo di tuning e una lavata: la Jeep è pronta per il lungomare.',
        reqs: [
          flag('jeep', 'Possiedi la Jeep Avenger', (gs) => gs.jeep?.owned),
          story('tuning', 'Monta {n} pezzi di tuning sulla Jeep', 1),
          story('paint', 'Vernicia la Jeep {n} volte', 1),
          story('wash', 'Lava la Jeep {n} volte', 2),
        ],
      },
      {
        name: 'Sala VIP',
        icon: '💎',
        rewardEuro: 3500,
        unlockText: 'Il buttafuori ti saluta per nome.',
        story: 'Ruota della Fortuna, Tavolo High-Roller e Gratta e Vinci d’Oro: la Versilia gioca forte.',
        reqs: [
          plays('vipWheel', 'Gira {n} volte la Ruota VIP', 1, WEEKLY),
          plays('vipHighRoller', 'Gioca {n} colpi al Tavolo High-Roller', 2),
          plays('scratch', "Gratta {n} Gratta e Vinci d’Oro all'IP", 2),
          days(5),
        ],
      },
      {
        name: 'Estate Infinita',
        icon: '🏝️',
        rewardEuro: 5000,
        unlockText: 'Ibiza, Giappone, Maldive: scegli tu.',
        story: 'Due vacanze da sogno e un torneo del Polpo al ritorno: l’estate del Berò non finisce mai.',
        reqs: [
          counter('vac', 'Fai {n} Vacanze da Sogno o Gite in giornata', 2, vacOrTrips, { scaled: false }),
          story('invitational', 'Partecipa al Polpo Invitational {n} volte', 1, WEEKLY),
          npc('marika', 'Marika', 3),
        ],
      },
      {
        name: 'Leggenda della Versilia',
        icon: '👑',
        rewardEuro: 12000,
        unlockText: 'Sblocca il Prestigio ⭐6 e l’Atto VII: lo Stile del Berò!',
        story: 'Dalla Camera del Berò al lungomare: tutti sanno chi sei.',
        reqs: [ranks(4, 4), won(60000), days(11)],
      },
    ],
  },
  {
    act: 7,
    prestige: 6,
    name: 'Lo Stile del Berò',
    icon: '🕺',
    intro:
      'Ricco sì, ma con stile. Armadio, emote, musica e la Stanza Condivisa: il Berò diventa un personaggio.',
    chapters: [
      {
        name: 'Davanti allo Specchio',
        icon: '👔',
        rewardEuro: 2500,
        unlockText: 'L’Armadio del Berò si riempie.',
        story: 'Un outfit nuovo, un cappello, magari il Pelato Testa Lucida: lo specchio non mente.',
        reqs: [
          flag('wardrobe', 'Possiedi l’Armadio del Berò', (gs) => gs.hasWardrobe),
          story('equip', 'Cambia {n} volte il tuo stile all’Armadio', 3),
          days(3),
        ],
      },
      {
        name: 'Colonna Sonora',
        icon: '📻',
        rewardEuro: 3500,
        unlockText: 'La Radio del Berò non si spegne più.',
        story: 'Radio accesa, TV del Berò sul calcio e un balletto in mezzo alla Camera.',
        reqs: [
          story('radio', 'Ascolta la Radio del Berò {n} volte', 2),
          story('tv', 'Guarda la TV del Berò {n} volte', 3),
          story('emote', 'Usa {n} Emote (Stanza Condivisa)', 5),
        ],
      },
      {
        name: 'Serata al Bar',
        icon: '🍻',
        rewardEuro: 5000,
        unlockText: 'Il bar del Berò fa il pienone.',
        story: 'Briscola col Polpo, Aviator in Camera e un giro di Plinko per chiudere.',
        reqs: [
          plays('briscola', 'Gioca {n} partite a Briscola', 4),
          plays('aviator', 'Fai {n} voli ad Aviator', 15),
          plays('plinko', 'Fai {n} lanci a Plinko', 15),
          days(7),
        ],
      },
      {
        name: 'Icona di Stile',
        icon: '✨',
        rewardEuro: 14000,
        unlockText: 'Sblocca il Prestigio ⭐7 e l’Atto VIII: il Banco!',
        story: 'Uno stile tutto tuo e un Ricettario che cresce ancora.',
        reqs: [story('equip', 'Cambia {n} volte il tuo stile all’Armadio', 6), newDishes(10), days(10)],
      },
    ],
  },
  {
    act: 8,
    prestige: 7,
    name: 'Il Banco',
    icon: '🏛️',
    intro:
      'Per vincere sempre bisogna conoscere ogni gioco. Il Berò studia, prova, ripete: diventa il banco.',
    chapters: [
      {
        name: 'Lo Studente',
        icon: '📚',
        rewardEuro: 3000,
        unlockText: 'Ogni gioco ha il suo trucco.',
        story: 'Tutti i giochi della Sala, almeno una volta. Poi si vede dove sei forte.',
        reqs: [gamesTried(10), days(3)],
      },
      {
        name: 'Lo Specialista',
        icon: '🎯',
        rewardEuro: 5000,
        unlockText: 'I Rank iniziano a pesare.',
        story: 'Tre giochi da maestro: il moltiplicatore lo senti in tasca.',
        reqs: [ranks(5, 3), plays('mines', 'Gioca {n} partite a Padella Bomba', 15)],
      },
      {
        name: 'La Settimana Perfetta',
        icon: '📅',
        rewardEuro: 7000,
        unlockText: 'Le Sfide Settimanali non fanno più paura.',
        story: 'Una settimana senza sbavature: sfide, bollette e un piatto dopo l’altro.',
        reqs: [dailyChallenges('Completa {n} Sfide del giorno', 3), bills('Paga {n} bollette', 3), days(8)],
      },
      {
        name: 'Il Banco',
        icon: '🏛️',
        rewardEuro: 16000,
        unlockText: 'Sblocca il Prestigio ⭐8 e l’Atto IX: la Famiglia!',
        story: 'Il banco vince sempre. E adesso il banco sei tu.',
        reqs: [ranks(5, 5), won(150000), days(11)],
      },
    ],
  },
  {
    act: 9,
    prestige: 8,
    name: 'La Famiglia',
    icon: '👨‍👩‍👦',
    intro:
      'Babbo, Mamma, la Friggitora, il Polpo, Marika: dietro il Berò c’è una famiglia, e ognuno vuole la sua parte.',
    chapters: [
      {
        name: 'La Friggitora',
        icon: '👩',
        rewardEuro: 3500,
        unlockText: 'La Friggitora ti mette da parte il piatto migliore.',
        story: 'Indovinare i suoi piatti è un atto d’amore. Lei lo sa.',
        reqs: [npc('friggitora', 'La Friggitora', 4), mealWins(15), days(4)],
      },
      {
        name: 'Il Polpo',
        icon: '🐙',
        rewardEuro: 5500,
        unlockText: 'Il Polpo ti racconta i suoi segreti.',
        story: 'Il socio di sempre: poker, crypto e un torneo da vincere insieme.',
        reqs: [
          npc('polpo', 'Il Polpo', 4),
          story('invitational', 'Partecipa al Polpo Invitational {n} volte', 2, WEEKLY),
          story('coinProfit', 'Vendi PolpoCoin in guadagno {n} volte', 2),
        ],
      },
      {
        name: 'Marika',
        icon: '⛽',
        rewardEuro: 7500,
        unlockText: 'All’IP sei di casa.',
        story: 'Un caffè al giorno, per tutta la vita.',
        reqs: [npc('marika', 'Marika', 4), story('ipVisit', "Passa {n} volte all'IP da Marika", 6), days(8)],
      },
      {
        name: 'Casa del Berò',
        icon: '🏠',
        rewardEuro: 18000,
        unlockText: 'Sblocca il Prestigio ⭐9 e l’Atto X: la Soglia!',
        story: 'Il Babbo ha smesso di urlare, la Mamma è fiera. La Camera del Berò è un regno.',
        reqs: [
          counter('dad', 'Sfuggi al Babbo o all’INPS {n} volte', 2, (gs) => (gs.dadSurvived || 0) + (gs.inpsSurvived || 0)),
          story('birthday', 'Festeggia (o schiva) il compleanno di un amico {n} volte', 1, WEEKLY),
          days(12),
        ],
      },
    ],
  },
  {
    act: 10,
    prestige: 9,
    name: 'La Soglia',
    icon: '🔱',
    intro:
      'Hai visto tutto, giocato a tutto, conosciuto tutti. Oltre la soglia c’è l’Ascensione del Patron: serve un’ultima prova.',
    chapters: [
      {
        name: 'Ricordi',
        icon: '📜',
        rewardEuro: 5000,
        unlockText: 'Ogni pezzo del sogno, di nuovo.',
        story: 'Serra, PC, Versilia e cucina: un giorno per ognuno, come ai vecchi tempi.',
        reqs: [
          counter('work', 'Fai {n} giorni in serra (anche in malattia o infortunio)', 3, (gs) => gs.getStorySerraDays()),
          story('nerd', 'Nerda al PC {n} volte', 2),
          story('ipVisit', "Passa {n} volte all'IP da Marika", 2),
          mealWins(6),
        ],
      },
      {
        name: 'Maestro di Tutto',
        icon: '🎓',
        rewardEuro: 8000,
        unlockText: 'Nessun gioco ti è estraneo.',
        story: 'Dieci giochi provati in un giro solo, sei da maestro.',
        reqs: [gamesTried(10), ranks(6, 3), days(6)],
      },
      {
        name: 'Il Tesoro',
        icon: '💰',
        rewardEuro: 12000,
        unlockText: 'Il Patron si prepara.',
        story: 'Statua d’oro e vacanze: il lusso è un dovere, alla soglia.',
        reqs: [
          flag('statue', 'Costruisci la Statua d’Oro', (gs) => gs.hasEndgameUpgrade('gold_statue')),
          counter('vacAll', 'Fai {n} Vacanze o Gite in giornata', 3, vacOrTrips, {
            scaled: false,
          }),
          won(300000),
        ],
      },
      {
        name: 'Soglia dell’Ascensione',
        icon: '🔱',
        rewardEuro: 25000,
        unlockText: 'Sblocca il Prestigio ⭐10 e il portale dell’Ascensione del Patron!',
        story: 'Dieci Atti, un solo Berò. Il portale si apre.',
        reqs: [ranks(6, 6), gamesTried(12), days(14)],
      },
    ],
  },
];

/** Requisiti non di giorni presi per capitolo, più i giorni. */
const MAX_REQS_PER_CHAPTER = 5;

/**
 * Unisce due capitoli nella stessa posizione: requisiti dell'Atto più avanti (B) per primi,
 * poi quelli del primo Atto (A) non già presenti, fino a 5; giorni = il massimo dei due;
 * premio = somma dei due.
 */
/**
 * Requisiti che chiedono una cosa sbloccata da un Prestigio (v5.40.1): negli Atti prima di quel
 * Prestigio non si mettono. La Carta del Maffucci (e la benzina alla famiglia, che si paga
 * con la Carta) arriva al Prestigio 1.
 */
const REQ_MIN_PRESTIGE = { story_maffucci: 1 };

function mergeChapters(a, b, actPrestige = 0) {
  const reqs = [];
  const keys = new Set();
  for (const r of [...b.reqs, ...a.reqs]) {
    if (r.key === 'days' || keys.has(r.key) || reqs.length >= MAX_REQS_PER_CHAPTER) continue;
    if ((REQ_MIN_PRESTIGE[r.key] || 0) > actPrestige) continue;
    keys.add(r.key);
    reqs.push(r);
  }
  const dayReqs = [...a.reqs, ...b.reqs].filter((r) => r.key === 'days');
  if (dayReqs.length) reqs.push(dayReqs.reduce((m, r) => (r.base > m.base ? r : m)));
  return { ...a, rewardEuro: (a.rewardEuro || 0) + (b.rewardEuro || 0), reqs };
}

export const STORY_ACTS = [];
for (let i = 0; i < LEGACY_ACTS.length; i += 2) {
  const A = LEGACY_ACTS[i];
  const B = LEGACY_ACTS[i + 1] || A;
  const num = i / 2 + 1;
  const last = i + 2 >= LEGACY_ACTS.length;
  const nextA = LEGACY_ACTS[i + 2];
  const chapters = A.chapters.map((ch, j) => mergeChapters(ch, B.chapters[j] || ch, num - 1));
  const final = chapters[chapters.length - 1];
  final.unlockText = last
    ? `Sblocca il Prestigio ⭐${num} e il portale dell’Ascensione del Patron!`
    : `Sblocca il Prestigio ⭐${num} e l’Atto ${toRoman(num + 1)}: ${nextA.name}!`;
  if (last) {
    final.name = B.chapters[B.chapters.length - 1].name;
    final.icon = B.chapters[B.chapters.length - 1].icon;
    final.story = B.chapters[B.chapters.length - 1].story;
  }
  STORY_ACTS.push({
    act: num,
    prestige: num - 1,
    name: last ? B.name : A.name,
    icon: last ? B.icon : A.icon,
    intro: last ? B.intro : A.intro,
    chapters,
  });
}

/** Atto del giro corrente: Prestigio 0–4, oltre il 4 si ripete l’ultimo. */
export function getStoryAct(prestigeStars = 0) {
  const p = Math.max(0, Math.floor(prestigeStars || 0));
  return STORY_ACTS[Math.min(STORY_ACTS.length - 1, p)];
}

/**
 * Capitoli dell'Atto nel formato dei vecchi LIFE_CHAPTERS (id cap1..cap5).
 * Cap.1 = scena d'apertura (già sbloccata), Cap.2–5 = i capitoli dell'Atto.
 */
export function getStoryChapters(prestigeStars = 0, ascensionLevel = 0) {
  const act = getStoryAct(prestigeStars);
  const s = storyScale(ascensionLevel);
  const patron = ascensionLevel > 0;
  const intro = {
    id: 'cap1',
    num: 1,
    name: act.name,
    icon: act.icon,
    rewardEuro: 0,
    unlockText: patron ? `Versione Patron 🔱: obiettivi ×${s.toFixed(2)}` : 'Si apre il sipario.',
    story: act.intro,
    reqs: [],
  };
  const rest = act.chapters.map((ch, i) => ({
    ...ch,
    id: `cap${i + 2}`,
    num: i + 2,
    reqs: ch.reqs.map((r) => ({
      key: r.key,
      label: (gs) => r.label(gs, s),
      progress: (gs) => r.progress(gs, s),
      check: (gs) => r.check(gs, s),
      hint: r.hint ? (gs) => r.hint(gs, s) : undefined,
    })),
  }));
  return { act, scale: s, patron, chapters: [intro, ...rest] };
}

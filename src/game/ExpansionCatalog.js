// Catalogo Espansione v2.0.0: Capitoli di Vita, NPC, Calendario Mensile, Ricettario, Schedina & Versilia
import { TOTAL_CATALOG_DISHES } from './data/menuCatalog.js';

export const MAX_RECIPE_BOOK_DISHES = TOTAL_CATALOG_DISHES;

/**
 * Numero di piatti nel Ricettario richiesti per completare il Capitolo 5:
 * 25 piatti per il 1° Prestigio, 35 per il 2°, 45 per il 3° (+10 ogni prestigio, max 150).
 */
export function getChapter5RecipeTarget(prestigeStars = 0) {
  const p = Math.max(0, Math.floor(Number(prestigeStars) || 0));
  return Math.min(MAX_RECIPE_BOOK_DISHES, 25 + p * 10);
}

export const PRESTIGE_TIERS = [
  {
    stars: 1,
    title: "L'Erede del Maffucci",
    icon: '💳',
    shortUnlock: 'Carta del Maffucci (benzina & rate Jeep a 0 €)',
    perks: [
      '+10% permanente sulle vincite (un quinto nei minigiochi)',
      'Sblocca la 💳 Carta del Maffucci (benzina/autolavaggio e rate Jeep a 0 € ogni 3 giorni, occhio al Babbo!)',
    ],
  },
  {
    stars: 2,
    title: 'Socio del Polpo',
    icon: '🐙',
    shortUnlock: '0% commissioni PolpoCoin + Max 500€ al Bar + Polpo d’Oro 3D',
    perks: [
      '+20% permanente totale sulle vincite (un quinto nei minigiochi)',
      '0% commissioni su PolpoCoin per sempre (acquisto e vendita)',
      'Puntata massima raddoppiata a 500 € nella Sala Giochi del Bar',
      'Statuetta 3D del Polpo d’Oro nella tua Camera!',
    ],
  },
  {
    stars: 3,
    title: 'Intoccabile della Serra',
    icon: '🔇',
    shortUnlock: 'Monty silenziato + Ferie x2 + Meccanico -50% + Start 1.500€ & Scarpe',
    perks: [
      '+30% permanente totale sulle vincite (un quinto nei minigiochi)',
      'Debuff Monty su Discord disattivato per sempre!',
      'Ferie x2 in serra (+0.50g/turno) e guasti Jeep dal meccanico dimezzati in automatico',
      'Ogni nuova run parte già con 1.500 € e le 👟 Scarpe da Corsa Turbo!',
    ],
  },
  {
    stars: 4,
    title: 'Imperatore del Mercoldì',
    icon: '🎺',
    shortUnlock: 'Mercoldì 1.40x + Venerdì 1.25x + Indizio gratis/giorno + Sabbia Diamante',
    perks: [
      '+40% permanente totale sulle vincite (un quinto nei minigiochi)',
      'Il Mercoldì sale a 1.40x e anche il Venerdì diventa Mercoldì Bis (1.25x)!',
      '1 indizio gratuito garantito al giorno sui pasti della Friggitora!',
      'Vernice esclusiva Jeep Avenger 3D: ✨ Sabbia Diamante (gratis in Garage!)',
    ],
  },
  {
    stars: 5,
    title: 'Leggenda Assoluta della Versilia',
    icon: '👑',
    shortUnlock: '02:00 sempre + Nottata 05:00 senza malus + Babbo arreso + Corona 3D',
    perks: [
      '+50% permanente totale sulle vincite (un quinto nei minigiochi)',
      'Coprifuoco alle 02:00 tutta la settimana e Nottata fino alle 05:00 senza malus morale!',
      'Il Babbo si arrende (niente più irruzioni) e Carta del Maffucci ricaricabile ogni giorno!',
      'Badge dorato 👑 LEGGENDA P5 in Classifica Amici + Corona Reale 3D in Camera!',
    ],
  },
  {
    stars: 10,
    title: 'Soglia dell’Ascensione',
    icon: '🔱',
    shortUnlock: 'Sblocca l’ASCENSIONE DEL PATRON (Albero Talenti, Temi 3D, Patti & ×10 Economia!)',
    perks: [
      'A Prestigio 10+ si apre il portale dell’Ascensione del Patron (🔱 I, 🔱 II, 🔱 III...)',
      'Economia ×10 di base, Punti Patron permanenti, Albero Talenti "Il Codice del Berò", Temi 3D della Casa, Patti del Polpo e Mega-Acquisti da Milionari!',
    ],
  },
];

export function getPrestigeTierByStars(stars) {
  return PRESTIGE_TIERS.find((t) => t.stars === stars) || null;
}

export const LIFE_CHAPTERS = [
  {
    id: 'cap1',
    num: 1,
    name: 'Matricola del Divano',
    icon: '🛋️',
    rewardEuro: 0,
    unlockText: 'Sblocca tutte le basi della casa del Berò',
    reqs: [],
  },
  {
    id: 'cap2',
    num: 2,
    name: 'Re del Mercoldì',
    icon: '🛵',
    rewardEuro: 500,
    unlockText: "Sblocca il Grattino d’Oro VIP all'IP da Marika!",
    reqs: [
      { key: 'scooter', label: 'Possiedi il Liberty 150S', check: (gs) => Boolean(gs.scooterOwned) },
      {
        key: 'console',
        label: 'Possiedi almeno 1 Console',
        progress: (gs) => `${Math.min(1, gs.consoles?.length || 0)}/1`,
        check: (gs) => (gs.consoles?.length || 0) >= 1,
      },
      {
        key: 'won3k',
        label: 'Vinci almeno 3.000 € totali',
        progress: (gs) => `${Math.min(3000, Math.round(gs.totalWon || 0)).toLocaleString('it-IT')}/3.000 €`,
        check: (gs) => (gs.totalWon || 0) >= 3000,
      },
    ],
  },
  {
    id: 'cap3',
    num: 3,
    name: 'Signore della Versilia',
    icon: '🚙',
    rewardEuro: 1500,
    unlockText: 'Sblocca la Sala VIP High-Roller in Versilia!',
    reqs: [
      { key: 'jeep', label: 'Possiedi la Jeep Avenger', check: (gs) => Boolean(gs.jeep?.owned) },
      {
        key: 'cards8',
        label: 'Colleziona 8 Carte uniche',
        progress: (gs) => `${Math.min(8, gs.getUniqueCardsCount())}/8`,
        check: (gs) => gs.getUniqueCardsCount() >= 8,
      },
      {
        key: 'won12k',
        label: 'Vinci almeno 12.000 € totali',
        progress: (gs) => `${Math.min(12000, Math.round(gs.totalWon || 0)).toLocaleString('it-IT')}/12.000 €`,
        check: (gs) => (gs.totalWon || 0) >= 12000,
      },
    ],
  },
  {
    id: 'cap4',
    num: 4,
    name: 'Magnate della Frittura',
    icon: '👑',
    rewardEuro: 3500,
    unlockText: 'Sblocca il Torneo Sit&Go "Il Polpo Invitational"!',
    reqs: [
      {
        key: 'jeepPaid',
        label: 'Jeep Avenger 100% pagata',
        check: (gs) => Boolean(gs.jeep?.owned) && gs.getJeepRemainingDebt() <= 0,
      },
      {
        key: 'pcEndgame',
        label: 'Almeno 1 Upgrade PC Endgame',
        progress: (gs) => `${Math.min(1, gs.endgameUpgrades?.length || 0)}/1`,
        check: (gs) => (gs.endgameUpgrades?.length || 0) >= 1,
      },
      {
        key: 'vac1',
        label: 'Fai almeno 1 Vacanza da Sogno',
        progress: (gs) => `${Math.min(1, gs.vacations?.length || 0)}/1`,
        check: (gs) => (gs.vacations?.length || 0) >= 1,
      },
    ],
  },
  {
    id: 'cap5',
    num: 5,
    name: 'Leggenda Assoluta del Berò',
    icon: '🌟',
    rewardEuro: 10000,
    unlockText: 'Sblocca Prestigio ⭐ (+10% permanente) e al Prestigio 1 la 💳 Carta del Maffucci!',
    reqs: [
      {
        key: 'statue',
        label: 'Costruisci la Statua d’Oro (55.000 €)',
        check: (gs) => gs.hasEndgameUpgrade('gold_statue'),
      },
      {
        key: 'vacAll',
        label: 'Fai tutte e 3 le Vacanze da Sogno',
        progress: (gs) => `${Math.min(3, gs.vacations?.length || 0)}/3`,
        check: (gs) => (gs.vacations?.length || 0) >= 3,
      },
      {
        key: 'recipes30',
        label: (gs) => `Scopri ${getChapter5RecipeTarget(gs.prestigeStars)} Piatti nel Ricettario`,
        progress: (gs) => {
          const target = getChapter5RecipeTarget(gs.prestigeStars);
          return `${Math.min(target, gs.discoveredDishes?.length || 0)}/${target}`;
        },
        check: (gs) => (gs.discoveredDishes?.length || 0) >= getChapter5RecipeTarget(gs.prestigeStars),
      },
    ],
  },
];

export const NPC_PROFILES = [
  {
    id: 'friggitora',
    name: 'La Friggitora',
    icon: '👩',
    role: 'Regina dei Fornelli',
    xpPerLevel: 100,
    perks: [
      { lv: 2, text: 'Quando si assenta, torna 1 giorno prima!' },
      { lv: 3, text: 'Indizio WhatsApp gratis sul Pranzo ogni 2 giorni!' },
      { lv: 5, text: '+10% permanente sulle vincite dei suoi piatti!' },
    ],
  },
  {
    id: 'polpo',
    name: 'Il Polpo',
    icon: '🐙',
    role: 'Squalo del Poker & Crypto',
    xpPerLevel: 90,
    perks: [
      { lv: 2, text: 'Soffiate extra su PolpoCoin al TG!' },
      { lv: 3, text: 'TELL AL POKER: capisci quando Il Polpo sta bluffando (👁️)!' },
      { lv: 5, text: '+15% premio extra al Torneo Il Polpo Invitational!' },
    ],
  },
  {
    id: 'marika',
    name: 'Marika (IP)',
    icon: '⛽',
    role: 'Barista della Stazione IP',
    xpPerLevel: 85,
    perks: [
      { lv: 2, text: "Caffè & Brioche all'IP GRATIS ogni giorno!" },
      { lv: 3, text: 'Sconto -20% sul Grattino d’Oro VIP (80 € invece di 100 €)!' },
      { lv: 5, text: '+8% bonus fortuna permanente su Grattini e Merenda!' },
    ],
  },
];

export const RECIPE_MILESTONES = [
  { count: 15, rewardEuro: 350, title: 'Assaggiatore Curioso', icon: '🍽️' },
  { count: 40, rewardEuro: 1000, title: 'Forchetta d’Argento', icon: '🥈' },
  { count: 75, rewardEuro: 2500, title: 'Critico della Friggitora', icon: '👨‍🍳' },
  { count: 110, rewardEuro: 5500, title: 'Gourmet della Versilia', icon: '🌟' },
  { count: 150, rewardEuro: 15000, title: 'Enciclopedia Toscana 150/150', icon: '👑' },
];

export const SERIE_A_TEAMS = [
  'Juventus',
  'Inter',
  'Milan',
  'Napoli',
  'Roma',
  'Lazio',
  'Atalanta',
  'Fiorentina',
  'Bologna',
  'Torino',
  'Empoli',
  'Pisa',
];

/**
 * Calcola l'evento del Calendario Mensile (ciclo di 28 giorni = 4 settimane) per `dayNumber`.
 */
export function getMonthlyCalendarEvent(dayNumber) {
  const dayInMonth = ((Math.max(1, dayNumber) - 1) % 28) + 1;
  if (dayInMonth >= 8 && dayInMonth <= 10) {
    return {
      id: 'sagra_versilia',
      title: '🍤 Sagra della Versilia (Giorni 8–10)',
      shortLabel: '🍤 Sagra 1.45x',
      desc: 'Festa paesana in Versilia! Tutti i piatti Fritti e Toscani al menù pagano 1.45x!',
      dayInMonth,
    };
  }
  if (dayInMonth === 14 || dayInMonth === 28) {
    return {
      id: 'black_friday_tech',
      title: '⚡ Black Friday Tech (-30% Shop!)',
      shortLabel: '⚡ -30% Tech',
      desc: 'Solo oggi: -30% di sconto su Console, Upgrade Camera, PC NASA e Tuning Jeep!',
      dayInMonth,
    };
  }
  if (dayInMonth === 21) {
    return {
      id: 'polpo_invitational',
      title: '🐙 Torneo "Il Polpo Invitational"!',
      shortLabel: '🐙 Torneo Poker',
      desc: 'Domenica speciale: sfida Il Polpo in Sala VIP o al Garage per vincere fino a +2.200 €!',
      dayInMonth,
    };
  }
  if (dayInMonth >= 25 && dayInMonth <= 27) {
    return {
      id: 'polpo_fever',
      title: '📈 Febbre PolpoCoin (Volatilità 2x)',
      shortLabel: '📈 Polpo 2x',
      desc: 'Mercato crypto impazzito! Guarda il TG alla TV per scoprire il trend di domani!',
      dayInMonth,
    };
  }
  return null;
}

export function getNextCalendarHighlight(dayNumber) {
  const dayInMonth = ((Math.max(1, dayNumber) - 1) % 28) + 1;
  const schedule = [
    { start: 8, label: 'Giorno 8–10: 🍤 Sagra della Versilia (Fritti 1.45x)' },
    { start: 14, label: 'Giorno 14: ⚡ Black Friday Tech (-30% sconto)' },
    { start: 21, label: 'Giorno 21: 🐙 Torneo Il Polpo Invitational' },
    { start: 25, label: 'Giorno 25–27: 📈 Febbre PolpoCoin' },
    { start: 28, label: 'Giorno 28: ⚡ Black Friday Tech (-30% sconto)' },
  ];
  const next = schedule.find((s) => s.start > dayInMonth) || schedule[0];
  return next.label;
}

/**
 * Genera 3 partite deterministiche per la Schedina del Weekend della settimana `weekNum`.
 */
export function generateWeekendSchedinaFixtures(weekNum, runSeed = 1) {
  const seed = Math.abs((weekNum * 131 + runSeed * 47) | 0);
  const pool = [...SERIE_A_TEAMS];
  // Shuffle deterministico
  let s = seed || 17;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  const fixtures = [];
  for (let m = 0; m < 3; m += 1) {
    const home = pool[m * 2];
    const away = pool[m * 2 + 1];
    const o1 = +(1.65 + rand() * 0.85).toFixed(2);
    const ox = +(2.55 + rand() * 0.75).toFixed(2);
    const o2 = +(1.85 + rand() * 1.15).toFixed(2);
    // Risultato deterministico segreto pesato sulle quote
    const r = rand();
    const p1 = 1 / o1;
    const px = 1 / ox;
    const p2 = 1 / o2;
    const norm = p1 + px + p2;
    const result = r < p1 / norm ? '1' : r < (p1 + px) / norm ? 'X' : '2';
    fixtures.push({ id: `m${m}`, home, away, odds: { 1: o1, X: ox, 2: o2 }, result });
  }
  return fixtures;
}

/**
 * Calcola l'ID della settimana ISO corrente (es. "2026-W52") per la modalità "Settimana Uguale" D1.
 */
export function getIsoWeekId(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getIsoWeekSeed(weekId = getIsoWeekId()) {
  let h = 2166136261;
  for (let i = 0; i < weekId.length; i += 1) {
    h ^= weekId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.max(100, (h >>> 0) % 900000);
}

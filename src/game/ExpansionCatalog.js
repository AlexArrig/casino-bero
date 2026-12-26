// Catalogo Espansione v2.0.0: Capitoli di Vita, NPC, Calendario Mensile, Ricettario, Schedina & Versilia

export const MAX_RECIPE_BOOK_DISHES = 71;

/**
 * Numero di piatti nel Ricettario richiesti per completare il Capitolo 5:
 * 25 piatti per il 1° Prestigio, 30 per il 2°, 35 per il 3° (+5 ogni prestigio, max 71).
 */
export function getChapter5RecipeTarget(prestigeStars = 0) {
  const p = Math.max(0, Math.floor(Number(prestigeStars) || 0));
  return Math.min(MAX_RECIPE_BOOK_DISHES, 25 + p * 5);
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
  { count: 10, rewardEuro: 300, title: 'Assaggiatore Curioso', icon: '🍽️' },
  { count: 25, rewardEuro: 800, title: 'Forchetta d’Argento', icon: '🥈' },
  { count: 45, rewardEuro: 2000, title: 'Critico della Friggitora', icon: '👨‍🍳' },
  { count: 71, rewardEuro: 6000, title: 'Enciclopedia Toscana 71/71', icon: '👑' },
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

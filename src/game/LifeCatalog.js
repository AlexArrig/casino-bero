// v5.60.1: Simulatore di Guida e Commando Versilia spenti finché non sono rifatti.
// Gli acquisti restano nel salvataggio: rimettendo true tornano a chi li aveva.
export const LIFE_GAMES_OPEN = false;
/** Obiettivi, premi dell'Armadio e Record legati ai due giochi spenti. */
export const LIFE_GAMES_ACHIEVEMENTS = ['sim_first_win', 'sim_all_tracks', 'shooter_10'];
export const LIFE_GAMES_AVATAR_ITEMS = ['racing_helmet', 'camo_suit'];
export const LIFE_GAMES_RECORDS = ['sim_versilia', 'sim_apuane', 'sim_forte', 'shooter'];

// === LA VITA DEL CAPO (v5.59.0) ===
// Eventi a sorpresa della storia del Capo della Serra, amici che passano a trovarti, la Juventus da
// dirigere, il Letto King, il Simulatore di Guida e lo sparatutto al PC. Solo dati: la logica sta in
// LifeState.js (metodi di GameState). Le cifre sono in euro "base": il gioco le scala con
// getScaledPrice (Prestigio/Ascensione).

// ---------------------------------------------------------------------------------------------
// Eventi del Capo
// ---------------------------------------------------------------------------------------------

/** Scivolata sulle carte di plastica dei fiori andando in ufficio. */
export const CAPO_SLIP = { chance: 0.04, days: 10 };
/** Pugno all'ascensore (mano rotta). */
export const ELEVATOR_PUNCH = { chance: 0.05, days: 21 };

/** RLCS su Rocket League 2: un torneo a settimana, 3 turni. */
export const RLCS_RL2 = {
  minutes: 60,
  rounds: [
    { id: 'quarti', name: 'Quarti di finale', prize: 80 },
    { id: 'semi', name: 'Semifinale', prize: 200 },
    { id: 'finale', name: 'Finale', prize: 600 },
  ],
  /** Possibilità di vincere un turno: base + a ogni rank di Rocket League (Gold I = 0, SSL = 15). */
  baseWin: 0.42,
  perRank: 0.03,
  maxWin: 0.88,
};

/** Discorsi degli operai sulle carte di plastica (fumetto sopra la testa in serra). */
export const SLEEVE_TALK = [
  ['Gino', 'Queste carte di plastica sono peggio del ghiaccio!'],
  ['Ivo', 'Ieri il Dudu Tre ha fatto una spaccata da ballerino.'],
  ['Gino', 'Le butti per terra e poi chi le raccoglie? Il Capo?'],
  ['Ivo', 'Una volta ci ho visto volare un vaso di gerani.'],
  ['Gino', 'Scivoli, fai un volo e ti ritrovi in mutua.'],
  ['Ivo', 'Mettiamo il cartello: “Pavimento a rischio carta”.'],
];

// ---------------------------------------------------------------------------------------------
// Gli amici del Berò
// ---------------------------------------------------------------------------------------------
// Effetti di una scelta: minutes (tempo che passa), morale (% di oggi), money (+€ base),
// cost (−€ base, serve averli), chance (0–1: se c'è, win*/lose* scelgono l'esito).

export const FRIENDS = [
  {
    id: 'alex',
    name: 'Alex',
    look: { shirt: 0x1d4ed8, pants: 0x1f2937, hair: 0x3f2a1d },
    hello: 'Alex è passato a trovarti!',
    scenes: [
      {
        id: 'rl1v1',
        text: 'Alex entra già col controller in mano: «Un 1v1 a Rocket League. Chi perde paga la pizza.»',
        choices: [
          { id: 'yes', label: '🚗 Accetta la sfida', minutes: 25, chance: 0.5, winMoney: 25, winMorale: 6, winText: 'Gol all’ultimo secondo: la pizza la paga Alex!', loseCost: 25, loseMorale: -2, loseText: 'Alex ti ha fatto un flip reset in faccia. Pizza a carico tuo.' },
          { id: 'no', label: '😴 Oggi no, Alex', morale: -2, text: 'Alex se ne va borbottando che hai paura.' },
        ],
      },
      {
        id: 'pizza',
        text: 'Alex arriva con due pizze calde dal forno sotto casa.',
        choices: [
          { id: 'eat', label: '🍕 Mangiate insieme', minutes: 30, morale: 8, text: 'Margherita, due chiacchiere e la serata gira subito meglio.' },
          { id: 'diet', label: '🥗 Sono a dieta', morale: -1, text: 'Alex se le mangia tutte e due davanti a te.' },
        ],
      },
      {
        id: 'torneo',
        text: 'Alex ha un’idea: un torneo di briscola tra amici, con un piccolo montepremi.',
        choices: [
          { id: 'play', label: '🃏 Partecipa', minutes: 45, cost: 20, chance: 0.45, winMoney: 70, winMorale: 6, winText: 'Briscola d’asso all’ultima mano: montepremi tuo!', loseMorale: -1, loseText: 'Eliminato in semifinale da un carico di troppo.' },
          { id: 'ref', label: '🧑‍⚖️ Fai l’arbitro', minutes: 20, morale: 4, text: 'Nessuno ti contesta niente. Quasi.' },
        ],
      },
    ],
  },
  {
    id: 'diego',
    name: 'Diego',
    look: { shirt: 0xdc2626, pants: 0x111827, hair: 0x111827 },
    hello: 'Diego suona il campanello!',
    scenes: [
      {
        id: 'giro',
        text: 'Diego: «Andiamo a fare un giro sul lungomare di Viareggio? Il gelato lo prendiamo lì.»',
        choices: [
          { id: 'go', label: '🍦 Andiamo', minutes: 60, cost: 15, morale: 10, text: 'Vento, gelato al pistacchio e mezzo mondo da salutare.' },
          { id: 'stay', label: '🛋️ Resto a casa', morale: -2, text: 'Diego ti manda le foto del tramonto. Che rosicata.' },
        ],
      },
      {
        id: 'schedina',
        text: 'Diego ha una schedina «sicurissima» da giocare a metà.',
        choices: [
          { id: 'in', label: '🎟️ Metti la tua parte', cost: 30, chance: 0.3, winMoney: 120, winMorale: 8, winText: 'Incredibile: è entrata davvero! Diego ti abbraccia.', loseMorale: -2, loseText: 'Salta all’ultima partita. «Era sicura», dice Diego.' },
          { id: 'out', label: '🙅 Lascia stare', text: 'Diego la gioca da solo. Non ti dirà mai com’è finita.' },
        ],
      },
      {
        id: 'corsa',
        text: 'Diego in tuta: «Due giri di corsa sulla Passeggiata, dai!»',
        choices: [
          { id: 'run', label: '🏃 Corri con lui', minutes: 40, morale: 7, text: 'Al secondo giro cammini, ma ti senti un atleta.' },
          { id: 'no', label: '🥵 Stamina a zero', morale: -1, text: 'Diego parte da solo, tu torni a sederti.' },
        ],
      },
    ],
  },
  {
    id: 'sandro',
    name: 'Sandro',
    look: { shirt: 0x059669, pants: 0x374151, hair: 0x6b4423 },
    hello: 'Sandro è sulla porta!',
    scenes: [
      {
        id: 'paste',
        text: 'Sandro passa con un vassoio di paste ancora tiepide.',
        choices: [
          { id: 'one', label: '🥐 Un cannolo', minutes: 10, morale: 6, text: 'Ricotta e scorza d’arancia. Perfetto.' },
          { id: 'two', label: '🍩 Due bomboloni', minutes: 15, morale: 9, text: 'Crema dappertutto, felicità pure.' },
        ],
      },
      {
        id: 'trasloco',
        text: 'Sandro deve spostare un divano al terzo piano e ti chiede una mano.',
        choices: [
          { id: 'help', label: '💪 Lo aiuti', minutes: 90, money: 40, morale: 10, text: 'Divano su, schiena a pezzi, pranzo offerto da Sandro.' },
          { id: 'excuse', label: '🤥 Inventi una scusa', morale: -3, text: 'Sandro capisce benissimo che non hai la febbre.' },
        ],
      },
      {
        id: 'pesca',
        text: 'Sandro va a pescare al molo e ti invita.',
        choices: [
          { id: 'go', label: '🎣 Vai', minutes: 120, chance: 0.5, winMoney: 50, winMorale: 8, winText: 'Prendi una spigola enorme: la Friggitora te la compra!', loseMorale: 3, loseText: 'Niente pesce, ma il mare calma.' },
          { id: 'no', label: '🏠 No grazie', text: 'Sandro parte con due canne. Ne tornerà con zero pesci.' },
        ],
      },
    ],
  },
  {
    id: 'mauro',
    name: 'Mauro',
    look: { shirt: 0xf59e0b, pants: 0x1e3a8a, hair: 0x9ca3af },
    hello: 'Mauro bussa alla porta!',
    scenes: [
      {
        id: 'prestito',
        text: 'Mauro ha dimenticato il portafoglio e ti chiede qualcosa per la benzina.',
        choices: [
          { id: 'lend', label: '💶 Glieli presti', cost: 40, chance: 0.65, winMoney: 60, winMorale: 4, winText: 'Torna dopo un’ora e te li ridà con il caffè pagato.', loseMorale: -2, loseText: '«Te li rido la prossima volta.» Certo, Mauro.' },
          { id: 'no', label: '🤷 Non ho spicci', morale: -2, text: 'Mauro va dallo zio. Lo zio non è contento.' },
        ],
      },
      {
        id: 'partita',
        text: 'Mauro vuole vedere la partita da te, porta lui gli stuzzichini.',
        choices: [
          { id: 'yes', label: '📺 Accomodati', minutes: 60, cost: 15, morale: 8, text: 'Tu metti le birre, lui le patatine. Divano pieno.' },
          { id: 'later', label: '📅 Un’altra volta', morale: -1, text: 'Mauro la guarda al bar e ti manda vocali da 3 minuti.' },
        ],
      },
      {
        id: 'gioco',
        text: 'Mauro ti presta un gioco nuovo per la console.',
        choices: [
          { id: 'try', label: '🎮 Provalo subito', minutes: 30, morale: 6, text: 'Altri cinque minuti. Altri cinque. Altri…' },
          { id: 'give', label: '↩️ Ridaglielo', text: 'Mauro se lo riprende offeso.' },
        ],
      },
    ],
  },
  {
    id: 'tommaso',
    name: 'Tommaso',
    look: { shirt: 0x7c3aed, pants: 0x292524, hair: 0xa16207 },
    hello: 'Tommaso è passato a salutarti!',
    scenes: [
      {
        id: 'poker',
        text: 'Tommaso organizza una partita a poker tra amici in salotto.',
        choices: [
          { id: 'sit', label: '♠️ Siediti al tavolo', minutes: 45, cost: 30, chance: 0.45, winMoney: 75, winMorale: 6, winText: 'Full di re all’ultima mano: piatto tuo!', loseMorale: -1, loseText: 'Tommaso ha calato una scala dal nulla.' },
          { id: 'watch', label: '👀 Guardi soltanto', minutes: 20, morale: 3, text: 'Commenti ogni mano come un telecronista.' },
        ],
      },
      {
        id: 'racconto',
        text: 'Tommaso ti racconta l’ultima figuraccia del gruppo.',
        choices: [
          { id: 'listen', label: '😂 Ascolta', minutes: 30, morale: 7, text: 'Ridete per mezz’ora. Non la racconterai a nessuno (forse).' },
          { id: 'tell', label: '🗣️ Racconta la tua', minutes: 30, morale: 9, text: 'La tua è anche peggio. Tommaso piange dal ridere.' },
        ],
      },
      {
        id: 'cena',
        text: 'Tommaso propone una cena di pesce a Forte dei Marmi.',
        choices: [
          { id: 'go', label: '🦐 Vai a cena', minutes: 120, cost: 60, morale: 12, text: 'Frittura, vista mare e conto diviso alla romana.' },
          { id: 'mom', label: '🍳 Mangio dalla Friggitora', morale: 2, text: 'Tommaso capisce: la Friggitora non si tradisce.' },
        ],
      },
    ],
  },
];

export function getFriendById(id) {
  return FRIENDS.find((f) => f.id === id) || null;
}

/** Visite degli amici: una possibilità al giorno, finestra tra le 10:00 e le 20:00, restano 2 ore. */
export const FRIEND_VISIT = { chance: 0.35, fromMin: 10 * 60, toMin: 20 * 60, stayMin: 120 };

/** Amicizia (v5.60.0): regali alle visite 3, 6 e 10 con lo stesso amico (euro base, morale di oggi, +% fisso). */
export const FRIENDSHIP = [
  { visits: 3, title: 'Amico', cash: 150, morale: 5, text: 'ti lascia una busta: «Per la benzina, non dire niente a nessuno.»' },
  { visits: 6, title: 'Amico stretto', cash: 400, morale: 10, text: 'si presenta con un regalo incartato male e una busta dentro: «Te lo meriti, Berò.»' },
  { visits: 10, title: 'Amico per la vita', passive: 1, text: 'ti abbraccia: «Fratelli, per sempre.» Ogni giorno ti senti un po’ più forte: +1% fisso.' },
];

export function friendshipTitle(visits) {
  let t = 'Conoscente';
  for (const s of FRIENDSHIP) if (visits >= s.visits) t = s.title;
  return t;
}

// ---------------------------------------------------------------------------------------------
// Letto King
// ---------------------------------------------------------------------------------------------
export const KING_BED = {
  id: 'king_bed',
  icon: '🛏️',
  name: 'Letto King del Berò',
  price: 6000,
  bonusPct: 5,
  description: 'Due piazze e mezzo, testata imbottita d’oro e quattro cuscini: +5% fisso, che si somma anche oltre il tetto dei bonus. Resta tuo per sempre.',
};

// ---------------------------------------------------------------------------------------------
// Juventus del Berò
// ---------------------------------------------------------------------------------------------
export const JUVE_CLUB = {
  startStake: 10,
  sharePack: 5,
  shareBase: 20000,
  signAt: 25,
  presidentAt: 51,
  ownerAt: 100,
  /** Dividendi a settimana per il 100% delle quote, in euro base. */
  weekBase: 4000,
  winBonus: 0.15,
  ownerDividendMult: 1.5,
  maxStrength: 10,
  seasonMatches: 8,
  scudettoPoints: 17,
  scudettoBase: 60000,
};

export const JUVE_TACTICS = [
  { id: 'def', icon: '🧱', name: 'Catenaccio', desc: 'Si vince meno, ma si perde poco: più pareggi.' },
  { id: 'bal', icon: '⚖️', name: 'Equilibrata', desc: 'La Juve di sempre.' },
  { id: 'off', icon: '⚔️', name: 'Tutti all’attacco', desc: 'Più vittorie e più sconfitte, pochi pareggi.' },
];

export const JUVE_SIGNINGS = [
  { id: 'muro', icon: '🧱', name: 'Il Muro di Camaiore', role: 'Difensore', str: 1, base: 30000 },
  { id: 'saracinesca', icon: '🧤', name: 'La Saracinesca di Lucca', role: 'Portiere', str: 1, base: 35000 },
  { id: 'fenomeno', icon: '⚡', name: 'Il Fenomeno di Viareggio', role: 'Attaccante', str: 2, base: 55000 },
  { id: 'regista', icon: '🎼', name: 'Il Regista delle Apuane', role: 'Centrocampista', str: 2, base: 65000 },
  { id: 'treno', icon: '🚄', name: 'Il Treno della Versilia', role: 'Ala', str: 2, base: 75000 },
  { id: 'bomber', icon: '💥', name: 'Il Bomber del Forte', role: 'Centravanti', str: 3, base: 160000 },
];

export const JUVE_STADIUM = [
  { level: 1, name: 'Curve rifatte', base: 60000, pct: 25 },
  { level: 2, name: 'Maxischermi e luci LED', base: 150000, pct: 50 },
  { level: 3, name: 'Tetto e Sky Box del Berò', base: 400000, pct: 80 },
];

/** Probabilità di partenza della partita (come prima di questa versione). */
export const JUVE_BASE_PROBS = { win: 0.48, draw: 0.22, loss: 0.3 };

export function juveRoleFor(stake) {
  if (stake >= JUVE_CLUB.ownerAt) return { id: 'owner', icon: '👑', name: 'Proprietario' };
  if (stake >= JUVE_CLUB.presidentAt) return { id: 'president', icon: '🎩', name: 'Presidente' };
  return { id: 'director', icon: '💼', name: 'Dirigente da remoto' };
}

// ---------------------------------------------------------------------------------------------
// Simulatore di Guida
// ---------------------------------------------------------------------------------------------
export const DRIVING_SIM = {
  id: 'driving_sim',
  icon: '🏎️',
  name: 'Simulatore di Guida',
  price: 9000,
  description: 'Postazione con sedile da corsa, volante e tre schermi in Sala Giochi: gare da Formula su circuiti veri da guidare tu, con la classifica del gruppo per ogni tracciato.',
  minutes: 20,
  laps: 3,
  /** Premi a fine gara per posizione (1°–6°), in euro base, per le prime `paidRaces` gare del giorno. */
  prizes: [220, 140, 90, 50, 25, 10],
  paidRaces: 3,
};

/** Circuiti: punti di controllo in metri (chiusi), larghezza della pista. */
export const RACE_TRACKS = [
  {
    id: 'sim_versilia',
    name: 'Circuito della Versilia',
    icon: '🌊',
    width: 14,
    pts: [[0, 0], [120, 0], [190, 30], [210, 100], [170, 160], [90, 170], [40, 130], [-20, 150], [-90, 120], [-110, 50], [-70, 0]],
  },
  {
    id: 'sim_apuane',
    name: 'Anello delle Apuane',
    icon: '⛰️',
    width: 13,
    pts: [[0, 0], [160, -10], [230, 40], [220, 110], [150, 120], [120, 80], [60, 90], [40, 160], [-40, 170], [-100, 110], [-80, 40]],
  },
  {
    id: 'sim_forte',
    name: 'Gran Premio del Forte',
    icon: '🏁',
    width: 15,
    pts: [[0, 0], [260, 0], [300, 40], [260, 80], [120, 80], [90, 120], [130, 170], [60, 200], [-40, 170], [-60, 60]],
  },
];

// ---------------------------------------------------------------------------------------------
// Sparatutto al PC: Commando Versilia
// ---------------------------------------------------------------------------------------------
export const SHOOTER = {
  name: 'Commando Versilia',
  minutes: 20,
  /** Premio per ondata superata, in euro base, nelle prime `paidMatches` partite del giorno. */
  wavePrize: 30,
  paidMatches: 3,
  maxHp: 100,
};

export const SHOOTER_WEAPONS = [
  { id: 'pistol', icon: '🔫', name: 'Pistola d’ordinanza', price: 0, damage: 34, rate: 3.2, mag: 12, reload: 1.1, spread: 0.012, pellets: 1, range: 60, auto: false },
  { id: 'smg', icon: '💨', name: 'Mitraglietta “Libeccio”', price: 2500, damage: 20, rate: 11, mag: 30, reload: 1.6, spread: 0.03, pellets: 1, range: 45, auto: true },
  { id: 'shotgun', icon: '💥', name: 'Fucile a pompa “Scirocco”', price: 4000, damage: 16, rate: 1.3, mag: 6, reload: 2.2, spread: 0.08, pellets: 8, range: 22, auto: false },
  { id: 'rifle', icon: '🎯', name: 'Fucile d’assalto “Maestrale”', price: 7000, damage: 30, rate: 8, mag: 30, reload: 1.9, spread: 0.016, pellets: 1, range: 80, auto: true },
  { id: 'sniper', icon: '🔭', name: 'Precisione “Tramontana”', price: 12000, damage: 150, rate: 0.9, mag: 5, reload: 2.6, spread: 0.002, pellets: 1, range: 160, auto: false },
];

export function getShooterWeapon(id) {
  return SHOOTER_WEAPONS.find((w) => w.id === id) || SHOOTER_WEAPONS[0];
}

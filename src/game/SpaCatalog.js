// 📈 Maffucci S.p.A. (v5.128.0, Ascensione XXI–XXV): solo dati. Logica in SpaState.js, progetto in docs/maffucci-spa.md.
// Wall Street e l'S&P 500 sono solo la cornice: nessun valore vero, nessuna azienda vera. Il titolo MAFF è inventato.
// Niente percentuali di probabilità nei testi.

export const SPA_MIN_ASCENSION = 21;

/** Titolo MAFF: prezzo in punti (100 alla quotazione), quote in %. */
export const MAFF_STOCK = {
  ticker: 'MAFF',
  start: 100,
  floor: 40,
  historyDays: 14,
  // valore giusto = start × (1 + weekStep × settimane in quota di fila, fino a weekMax) × fattore del Morale
  weekStep: 0.04,
  weekMax: 10,
  moraleHigh: 70,
  moraleHighMult: 1.12,
  moraleLow: 40,
  moraleLowMult: 0.88,
  pull: 0.1, // quanto si avvicina al valore giusto in un giorno
  noise: 0.03, // rumore del giorno (± frazione)
  dayCap: 0.08, // movimento massimo del giorno
  questMargin: 6, // con una missione sul prezzo, valore giusto almeno prezzo chiesto + margine
  questPush: 0.02, // ... e una spinta in su al giorno
  // quote
  beroStart: 40,
  coopShares: 40,
  minShares: 40, // le quote della quotazione restano del Berò: si vendono solo quelle comprate (niente soldi gratis)
  shareBase: 200000, // prezzo base di una quota dell'1% (× getScaledPrice, × prezzo / 100)
  fee: 0.02,
  dividendBase: 20000,
  dividendInfluence: 1, // 👔 a ogni dividendo incassato (v6.3.1) // dividendo base della Domenica con il 40% e il titolo a 100
};

/** 🔔 La campanella di Wall Street: un volo a New York, una volta sola. */
export const SPA_BELL = {
  flightBase: 25000,
  minutes: 240,
  lastDepartureMin: 15 * 60,
};

/** 🤝 Dal XXII la Cooperativa dei Dudu incassa anche lei il suo dividendo: i Dudu sono più contenti. */
export const SPA_COOP_DIV = { minAscension: 22, morale: 3 };

/** 🪑 Assemblea dei soci nella Sede (dal XXII): una a settimana, in persona o da casa se oggi non si può viaggiare. */
export const SPA_ASSEMBLY = {
  minAscension: 22,
  minutes: 40,
  remoteMinutes: 15,
  morale: 4,
  lines: [
    'Dudu Uno legge il bilancio ad alta voce. Applausi a ogni cifra, anche a quelle piccole.',
    'Un Dudu chiede se con il dividendo si può comprare un’altra serra. Tutti votano sì, il Berò pure.',
    'La Friggitora porta i panini. L’assemblea dura il doppio, nessuno si lamenta.',
    'Si vota il colore della nuova moquette della Sede. Vince il verde serra, venti a uno.',
  ],
};

/**
 * 📊 Quota di mercato contro Serre Globali (dal XXIII, v6.1.0): punti su 100 del mercato delle piante della Versilia.
 * Sale con le settimane in quota e con le campagne, scende con gli attacchi della Domenica. Muove il valore giusto di MAFF.
 */
export const MARKET_SHARE = {
  minAscension: 23,
  start: 50,
  min: 20, // niente vicoli ciechi: sotto non scende
  max: 90,
  weekGain: 4, // settimana in quota
  moraleGain: 2, // Morale dei Dudu ≥ 70 al bilancio
  attack: [2, 5], // punti tolti da Serre Globali a ogni bilancio
  questAttackMult: 0.5, // con una missione sulla quota l'attacco è più debole
  priceWeight: 0.006, // valore giusto × (1 + 0,006 × (quota − 50))
  lowWarn: 30,
};

/** 📣 Campagne del Berò: una a settimana per tipo, punti di quota subito. */
export const SPA_CAMPAIGNS = [
  { id: 'ads', icon: '📣', name: 'Pubblicità in TV', text: 'Uno spot al TG Versilia: il Berò tra le piante, la Friggitora che dice «Maffucci, e basta».', euro: 80000, gain: 4 },
  { id: 'fast', icon: '🚚', name: 'Consegne veloci', text: 'I Dudu consegnano in giornata col Traigo e il furgone. Serre Globali ci mette una settimana.', medals: 2, gain: 3 },
  { id: 'bio', icon: '🌱', name: 'Piante bio', text: 'Niente concimi strani, solo piante vere. Un cartello nuovo in ogni vivaio della Versilia.', influence: 1, gain: 5 },
];

/** 🏢 Attacchi di Serre Globali al bilancio della Domenica (solo testo; i punti li dà MARKET_SHARE.attack). */
export const SG_ATTACKS = [
  'Serre Globali taglia i prezzi delle stelle di Natale: mezze piante, mezzo prezzo, mezze foglie.',
  'Un camion di Serre Globali gira per la Versilia con le casse a tutto volume e le piante di plastica.',
  'Serre Globali regala un vaso a chi compra tre gerani. I vasi si rompono al primo innaffio.',
  'Cartelloni di Serre Globali sull’Aurelia: «Perché annaffiare? Le nostre non muoiono mai». Sono finte.',
  'Serre Globali apre un punto vendita accanto all’IP. Marika dice che il caffè lì fa schifo.',
];

/**
 * ⚔️ La scalata (dal XXIV, v6.2.0). Per comprare le serre della Versilia Maffucci S.p.A. fa un aumento di capitale:
 * azioni nuove sul mercato, le quote del Berò e della Cooperativa pesano il 60% di prima (il dividendo resta uguale).
 * Serre Globali ne compra di nascosto ogni giorno, fino a un tetto: la maggioranza (Berò + Cooperativa ≥ 51%) si
 * riprende sempre comprando quote (niente vicoli ciechi).
 */
export const SPA_TAKEOVER = {
  minAscension: 24,
  dilution: 0.6,
  sgDaily: [1, 2], // quote comprate da Serre Globali a ogni nuovo giorno
  sgMax: 40, // tetto: restano sempre quote libere per riprendersi la maggioranza
  majority: 51,
  coopSellMorale: 70, // senza patto, con il Morale sotto, un Dudu stanco vende una quota la Domenica
  pactInfluence: 3,
  pactMorale: 5,
};

/** 🏙️ Finale (XXV, v6.3.0): Maffucci S.p.A. compra Serre Globali ed entra nell'S&P 500. Premi per sempre. */
export const SPA_FINALE = {
  titleId: 'spa_president',
  titleLabel: '🏙️ Presidente di Maffucci S.p.A.',
  dividendMult: 2,
  passivePct: 5, // fuori dal tetto, come il finale dell'Impero
};

/** Righe del TG della Borsa (niente cifre vere). */
export const SPA_NEWS = {
  up: ['A New York l’S&P 500 oggi sale e MAFF va dietro.', 'I Dudu festeggiano davanti al tabellone: MAFF verde.', 'Al bar di Times Square si parla di una serra italiana.'],
  down: ['Giornata storta a Wall Street: anche MAFF scende.', 'Il toro di Bowling Green oggi ha l’aria stanca.', 'Serre Globali manda un comunicato e MAFF rallenta.'],
  flat: ['Wall Street tranquilla, MAFF pure.', 'Il Nasdaq sbadiglia, i Dudu annaffiano.'],
};

/** Prove della S.p.A. (stessa forma degli acquisti dell'Impero, girano nel suo motore). */
export const SPA_TRIALS = [
  {
    level: 21,
    arc: 'spa',
    id: 'quotazione',
    icon: '🔔',
    name: 'La quotazione a Wall Street',
    title: 'Quotato a Wall Street',
    owned: 'Maffucci S.p.A. è quotata a Wall Street',
    buyVerb: 'Firma',
    perk: 'il tabellone di MAFF nella Sede della S.p.A.',
    story: 'Dudu Uno apre la lettera di Serre Globali sul tavolo della Cooperativa: “Il mercato è grande.” Allora ci si va, nel mercato. Il Maffucci diventa una S.p.A. e si quota a Wall Street, con i Dudu soci e il Berò in giacca.',
    price: 12000000,
    influence: 8, // v6.3.1: prima 15 (senza altre fonti di 👔 si restava fermi mesi)
    chapters: [
      {
        num: 1,
        icon: '🏢',
        name: 'La Sede',
        story: 'Dove c’era l’ufficio vendite di Serre Globali ora c’è un palazzo di vetro. Sulla porta: MAFFUCCI S.p.A.',
        rewardEuro: 40000,
        reqs: [{ key: 'spa_hq', stat: 'hq', n: 1, label: 'Entra nella Sede della S.p.A. al Maffucci' }],
      },
      {
        num: 2,
        icon: '🔔',
        name: 'La campanella di Wall Street',
        story: 'New York, nove e mezza del mattino. Il Berò suona la campanella e sul tabellone compare una sigla nuova: MAFF.',
        rewardEuro: 50000,
        reqs: [
          { key: 'spa_bell', stat: 'bell', n: 1, label: 'Vola a New York e suona la campanella di Wall Street (📱 📈 Borsa)' },
          { key: 'spa_buy', stat: 'spaBuy', n: 2, label: 'Compra {n} quote di MAFF (📱 📈 Borsa)' },
        ],
      },
      {
        num: 3,
        icon: '💶',
        name: 'Il primo bilancio',
        story: 'A Wall Street vogliono i numeri. I numeri li fanno i Dudu.',
        rewardEuro: 60000,
        reqs: [
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'spa_dividend', stat: 'dividend', n: 1, label: 'Incassa {n} dividendo di MAFF la Domenica' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'La quotazione',
        story: 'L’ultima firma, quella sul prospetto. Dudu Uno firma sotto, la Friggitora fa una foto col telefono.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma la quotazione di Maffucci S.p.A. (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 22,
    arc: 'spa',
    id: 'dividendo',
    icon: '💶',
    name: 'Il primo dividendo',
    owned: 'Maffucci S.p.A. ha pagato i suoi soci',
    buyVerb: 'Firma',
    perk: 'l’assegno gigante del primo dividendo nella sala dei soci',
    story: 'A Wall Street MAFF c’è, adesso deve crescere e pagare. Dudu Uno ha già fatto i conti: ogni Domenica in quota, una parte va ai soci. Anche alla Cooperativa.',
    price: 14000000,
    influence: 9, // v6.3.1: prima 15 (senza altre fonti di 👔 si restava fermi mesi)
    chapters: [
      {
        num: 1,
        icon: '📈',
        name: 'La cedola',
        story: 'Sul tabellone della Sede MAFF sale piano. I Dudu passano davanti e lo salutano.',
        rewardEuro: 45000,
        reqs: [
          { key: 'spa_price', kind: 'spaPrice', n: 110, label: 'Porta MAFF a {n} punti (📱 📈 Borsa)' },
          { key: 'reb_morale', kind: 'morale', n: 75, label: 'Porta il Morale dei Dudu a {n}' },
        ],
      },
      {
        num: 2,
        icon: '💶',
        name: 'Ai soci',
        story: 'Il primo bonifico della Cooperativa arriva di Domenica sera. Dudu Uno lo stampa e lo appende in serra.',
        rewardEuro: 55000,
        reqs: [
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
          { key: 'spa_buy', stat: 'spaBuy', n: 2, label: 'Compra {n} quote di MAFF (📱 📈 Borsa)' },
        ],
      },
      {
        num: 3,
        icon: '🪑',
        name: 'L’assemblea dei soci',
        story: 'Nella sala dei soci ci sono ventuno sedie. Ventuno soci, tutti alla pari.',
        rewardEuro: 65000,
        reqs: [
          { key: 'spa_assembly', stat: 'assembly', n: 2, label: 'Tieni {n} assemblee dei soci nella Sede (una a settimana)' },
          { key: 'reb_morale', kind: 'morale', n: 80, label: 'Porta il Morale dei Dudu a {n}' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Il bilancio',
        story: 'Il Berò firma il bilancio da mandare agli azionisti. In fondo, a penna, Dudu Uno aggiunge: “Grazie a tutti.”',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma il bilancio di Maffucci S.p.A. (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 23,
    arc: 'spa',
    id: 'prezzi',
    icon: '📊',
    name: 'La guerra dei prezzi',
    owned: 'Maffucci S.p.A. ha più mercato di Serre Globali',
    buyVerb: 'Firma',
    perk: 'la mappa del mercato della Versilia nella Sede',
    story: 'Serre Globali non ha dimenticato. Ogni Domenica manda un camion, un cartellone, uno sconto finto. Il Maffucci risponde con le piante vere.',
    price: 16000000,
    influence: 10, // v6.3.1: prima 15 (senza altre fonti di 👔 si restava fermi mesi)
    chapters: [
      {
        num: 1,
        icon: '📣',
        name: 'Il primo spot',
        story: 'Sulla mappa della Versilia metà dei vivai sono verdi, metà grigi. Dudu Uno prende un pennarello verde.',
        rewardEuro: 50000,
        reqs: [
          { key: 'spa_campaign', stat: 'campaign', n: 2, label: 'Fai {n} campagne (📱 📈 Borsa)' },
          { key: 'spa_market', kind: 'market', n: 55, label: 'Porta la quota di mercato a {n} su 100' },
        ],
      },
      {
        num: 2,
        icon: '🚚',
        name: 'Piante vere',
        story: 'I clienti tornano. Uno porta indietro una pianta di plastica di Serre Globali e chiede scusa al geranio.',
        rewardEuro: 60000,
        reqs: [
          { key: 'spa_campaign', stat: 'campaign', n: 5, label: 'Fai {n} campagne in tutto' },
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
        ],
      },
      {
        num: 3,
        icon: '🗺️',
        name: 'La Versilia è verde',
        story: 'Sulla mappa il grigio è quasi sparito. A Serre Globali restano i parcheggi.',
        rewardEuro: 70000,
        reqs: [
          { key: 'spa_market', kind: 'market', n: 70, label: 'Porta la quota di mercato a {n} su 100' },
          { key: 'spa_price', kind: 'spaPrice', n: 115, label: 'Porta MAFF a {n} punti' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Il bilancio della guerra',
        story: 'Il Berò firma il bilancio: più mercato, più piante, nessuna di plastica.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma il bilancio della guerra dei prezzi (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 24,
    arc: 'spa',
    id: 'scalata',
    icon: '⚔️',
    name: 'La scalata',
    owned: 'Maffucci S.p.A. ha respinto la scalata',
    buyVerb: 'Firma',
    perk: 'la cassaforte delle azioni nella Sede',
    story: 'L’aumento di capitale porta i soldi per le serre nuove, e azioni nuove sul mercato. Serre Globali le compra una a una, di nascosto, con società dai nomi strani.',
    price: 18000000,
    influence: 11, // v6.3.1: prima 15 (senza altre fonti di 👔 si restava fermi mesi)
    chapters: [
      {
        num: 1,
        icon: '🕵️',
        name: 'Qualcuno compra',
        story: 'Sul tabellone compare un compratore nuovo: «Serre Globali Holding Cayman Due». Dudu Uno alza un sopracciglio.',
        rewardEuro: 55000,
        reqs: [
          { key: 'spa_shares', kind: 'spaShares', n: 28, label: 'Porta le tue quote di MAFF al {n}% (📱 📈 Borsa)' },
          { key: 'spa_campaign', stat: 'campaign', n: 2, label: 'Fai {n} campagne contro Serre Globali' },
        ],
      },
      {
        num: 2,
        icon: '🤝',
        name: 'Il patto dei soci',
        story: 'Nella sala dei soci il Berò e i Dudu firmano su un foglio a quadretti: nessuno vende a Serre Globali. Mai.',
        rewardEuro: 65000,
        reqs: [
          { key: 'spa_pact', stat: 'pact', n: 1, label: 'Firma il patto dei soci con la Cooperativa (📱 📈 Borsa)' },
          { key: 'spa_assembly', stat: 'assembly', n: 1, label: 'Tieni {n} assemblea dei soci nella Sede' },
        ],
      },
      {
        num: 3,
        icon: '🛡️',
        name: 'La maggioranza',
        story: 'Serre Globali prova fino all’ultimo giorno. Il Berò e la Cooperativa tengono duro, quota dopo quota.',
        rewardEuro: 75000,
        reqs: [
          { key: 'spa_majority', stat: 'majority', n: 2, label: 'Chiudi {n} settimane con la maggioranza (Berò + Cooperativa almeno 51%)' },
          { key: 'spa_price', kind: 'spaPrice', n: 120, label: 'Porta MAFF a {n} punti' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Scalata respinta',
        story: 'Il Berò firma: la maggioranza resta in Versilia. Serre Globali rivende le sue quote sul mercato, con un biglietto: «Non finisce qui».',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma e respingi la scalata (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 25,
    arc: 'spa',
    id: 'gruppo',
    icon: '🏙️',
    name: 'Maffucci S.p.A. nell’S&P 500',
    owned: 'Maffucci S.p.A. è nell’S&P 500',
    buyVerb: 'Firma',
    finale: true,
    perk: 'il maxischermo di Times Square sul tetto della Sede',
    story: 'Serre Globali è in ginocchio: ha perso la Versilia, la scalata, perfino il camion con le casse. A New York si parla di un titolo piccolo e verde che non smette di salire.',
    price: 25000000,
    influence: 13, // v6.3.1: prima 20 (senza altre fonti di 👔 si restava fermi mesi)
    chapters: [
      {
        num: 1,
        icon: '🗺️',
        name: 'Tutta la Versilia',
        story: 'Sulla mappa della Sede il grigio resiste solo in un parcheggio di Massarosa.',
        rewardEuro: 80000,
        reqs: [
          { key: 'spa_market', kind: 'market', n: 75, label: 'Porta la quota di mercato a {n} su 100' },
          { key: 'spa_campaign', stat: 'campaign', n: 3, label: 'Fai {n} campagne' },
        ],
      },
      {
        num: 2,
        icon: '📈',
        name: 'Il titolo che vola',
        story: 'Al TG di Wall Street dicono “MAFF” due volte in una sera. Dudu Uno registra tutto.',
        rewardEuro: 90000,
        reqs: [
          { key: 'spa_price', kind: 'spaPrice', n: 140, label: 'Porta MAFF a {n} punti' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '🪑',
        name: 'L’ultima assemblea',
        story: 'I soci votano all’unanimità, con le mani sporche di terra: “Compriamo Serre Globali.”',
        rewardEuro: 100000,
        reqs: [
          { key: 'spa_assembly', stat: 'assembly', n: 2, label: 'Tieni {n} assemblee dei soci' },
          { key: 'reb_morale', kind: 'morale', n: 90, label: 'Porta il Morale dei Dudu a {n}' },
          { key: 'emp_council', stat: 'council', n: 3, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Times Square',
        story: 'L’ultima firma: Serre Globali diventa del Maffucci, e MAFF entra nell’S&P 500.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma l’acquisto di Serre Globali (app 🏛️ Impero)' }],
      },
    ],
  },
];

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
  dividendBase: 20000, // dividendo base della Domenica con il 40% e il titolo a 100
};

/** 🔔 La campanella di Wall Street: un volo a New York, una volta sola. */
export const SPA_BELL = {
  flightBase: 25000,
  minutes: 240,
  lastDepartureMin: 15 * 60,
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
    influence: 15,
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
];

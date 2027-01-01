// 🏛️ L'Impero del Maffucci (v5.118.0, Fase 1 di docs/impero-del-maffucci.md): solo dati.
// Fase 2 (v5.119.0): XII l'IP di Marika, con la rendita del Lunedì. Fase 3 (v5.120.0): XIII le Friggitorie, con l'incasso dei piatti.
// Dal grado XI il Berò, diventato Il Maffucci, allarga l'impero: un acquisto per grado (XI il Maffucci,
// XII l'IP, XIII le Friggitorie, XIV la Juve, XV la Versilia). Ogni acquisto è una fila di capitoli:
// chiuderli tutti è la Prova dell'Impero del grado. Gli id non si riusano mai.
// Niente percentuali di probabilità nei testi; cifre in euro a economia base (getScaledReward/getScaledPrice).

/** Primo grado con l'Impero. */
export const EMPIRE_MIN_ASCENSION = 11;

/** 🪙 Punti Patron alla fine di un acquisto (la Prova dell'Impero), come la Prova della Serra. */
export const EMPIRE_TRIAL_POINTS = 4;

/** 👔 Influenza data da una settimana in quota nell'Epoca del Padrone (vedi EPOCH_RULES.padrone). */
export const EMPIRE_WEEK_INFLUENCE = 1;

/**
 * Rami della Plancia dell'Impero: l'Influenza investita in un acquisto fatto (o in corso) dà un vantaggio
 * per sempre. `perLevel` = % a livello, `max` livelli, un 👔 a livello.
 */
export const EMPIRE_BRANCHES = {
  maffucci: { id: 'maffucci', icon: '🌿', name: 'Serre del Padrone', perLevel: 2, max: 10, effect: 'dudu', text: 'piante dei Dudu (fuori dalla quota)' },
  ip: { id: 'ip', icon: '⛽', name: 'Pompe dell’IP', perLevel: 10, max: 10, effect: 'ipRent', text: 'sulla rendita dell’IP del Lunedì' },
  friggitoria: { id: 'friggitoria', icon: '🍳', name: 'Locali in Versilia', perLevel: 10, max: 10, effect: 'franchise', text: 'sull’incasso dei locali' },
};

/** 🍳 Incasso delle Friggitorie (v5.120.0): per ogni piatto indovinato, fino a `perDay` al giorno, getScaledReward(base) × (1 + Locali in Versilia). */
export const FRANCHISE_INCOME = { base: 2500, perDay: 3 };

/** ⛽ Rendita dell'IP (v5.119.0): dal Lunedì dopo l'acquisto, ogni Lunedì getScaledReward(base) × (1 + Pompe dell'IP). */
export const IP_RENT = { base: 40000, weekday: 'Lunedì' };

/**
 * Requisiti dei capitoli: `stat` = contatore dell'acquisto (trackEmpire), `n` quantità;
 * `kind: 'king'` = essere Il Maffucci; `kind: 'npc'` = livello di un NPC (`npc`, `n`);
 * `kind: 'buy'` = l'acquisto vero (soldi + 👔 dal pulsante).
 */
export const EMPIRE_ACQUISITIONS = [
  {
    level: 11,
    id: 'maffucci',
    icon: '🏭',
    name: 'Il Maffucci',
    title: 'Padrone del Maffucci',
    story: 'Il Maffucci adesso sei tu, ma sulla carta l’azienda è ancora del vecchio padrone e del Consiglio d’Amministrazione. Per allargare l’impero prima va comprata tutta: serre, uffici, parcheggio e pure il muletto Traigo.',
    price: 5000000,
    influence: 5,
    perk: 'il trofeo nell’Attico',
    chapters: [
      {
        num: 1,
        icon: '👑',
        name: 'Il Padrone sei tu',
        story: 'Prima di comprare il Maffucci bisogna esserlo: due Mandati chiusi e tutta la serra dalla tua parte.',
        rewardEuro: 20000,
        reqs: [{ key: 'emp_king', kind: 'king', label: 'Diventa Il Maffucci (chiudi 2 Mandati da Capo)' }],
      },
      {
        num: 2,
        icon: '🗝️',
        name: 'Le chiavi dell’Attico',
        story: 'Il vecchio padrone lascia le chiavi dell’Attico sopra gli uffici. C’è un ascensore d’oro privato e una Plancia con tutta la Versilia: il Berò ci vede già il suo impero.',
        rewardEuro: 30000,
        reqs: [
          { key: 'emp_attic', stat: 'attic', n: 1, label: 'Sali all’Attico del Padrone (ascensore d’oro al 1° piano)' },
          { key: 'emp_plancia', stat: 'plancia', n: 1, label: 'Guarda la Plancia dell’Impero' },
        ],
      },
      {
        num: 3,
        icon: '📊',
        name: 'Il Bilancio del Padrone',
        story: 'Per comprare il Maffucci servono i conti in ordine: settimane in quota e Influenza investita nella Plancia, così la banca si fida.',
        rewardEuro: 40000,
        reqs: [
          { key: 'emp_weekOk', stat: 'weekOk', n: 3, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_invest', stat: 'invest', n: 3, label: 'Investi {n} 👔 Influenza nella Plancia' },
        ],
      },
      {
        num: 4,
        icon: '🏛️',
        name: 'Il Consiglio d’Amministrazione',
        story: 'Il Consiglio deve votare la vendita. Il Berò porta le sue Scuse migliori e una Stagione chiusa come biglietto da visita.',
        rewardEuro: 50000,
        reqs: [
          { key: 'emp_season', stat: 'season', n: 1, label: 'Chiudi {n} Stagione della Serra' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 5,
        icon: '🏭',
        name: 'Il Maffucci è tuo',
        story: 'Firma dal notaio, penna d’oro, Dudu in fila sul parcheggio. Il Maffucci è tuo, dal primo geranio all’ultimo bancale.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Compra il Maffucci dalla Plancia (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 12,
    id: 'ip',
    icon: '⛽',
    name: 'L’IP di Marika',
    title: 'Socio dell’IP',
    story: 'Dal benzinaio IP il Berò ci va da sempre: caffè, brioche e Gratta e Vinci d’Oro. Adesso che è Il Maffucci vuole il distributore intero, con Marika socia alla pari. Lei ci sta, ma prima vuole vedere che il Berò fa sul serio.',
    price: 5000000,
    influence: 6,
    perk: 'la rendita dell’IP ogni Lunedì, per sempre',
    owned: 'L’IP è vostro',
    chapters: [
      {
        num: 1,
        icon: '☕',
        name: 'La colazione del socio',
        story: 'Ogni accordo serio comincia con un caffè. Marika vuole vederti al bancone tutte le mattine, e vuole fidarsi di te.',
        rewardEuro: 20000,
        reqs: [
          { key: 'emp_ipVisit', stat: 'ipVisit', n: 3, label: 'Fai colazione all’IP da Marika {n} volte' },
          { key: 'emp_marika', kind: 'npc', npc: 'marika', n: 4, label: 'Porta Marika al Lv.{n}' },
        ],
      },
      {
        num: 2,
        icon: '🎟️',
        name: 'Gli affari della pompa',
        story: 'Il socio deve conoscere il negozio: il Gratta e Vinci d’Oro è il pezzo forte dell’IP, e la Plancia deve sapere dove mettere i soldi.',
        rewardEuro: 30000,
        reqs: [
          { key: 'emp_ipScratch', stat: 'ipScratch', n: 4, label: 'Gratta {n} Gratta e Vinci d’Oro all’IP' },
          { key: 'emp_invest', stat: 'invest', n: 2, label: 'Investi {n} 👔 Influenza nella Plancia' },
        ],
      },
      {
        num: 3,
        icon: '💼',
        name: 'Il socio di Marika',
        story: 'La banca dell’IP vuole i conti del Maffucci e il Consiglio deve dire di sì anche a questa. Marika intanto ha già scelto il colore delle nuove pompe.',
        rewardEuro: 40000,
        reqs: [
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '⛽',
        name: 'L’IP è vostro',
        story: 'Firma al bancone, con la penna della cassa. Sull’insegna adesso c’è scritto “IP · Marika & il Berò”, e il primo caffè da soci lo offre la casa.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Compra l’IP dalla Plancia (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 13,
    id: 'friggitoria',
    icon: '🍳',
    name: 'Le Friggitorie del Berò',
    title: 'Re del Fritto',
    owned: 'Le Friggitorie sono tue',
    perk: 'l’incasso dei locali per ogni piatto indovinato, per sempre',
    story: 'Tutta la Versilia parla dei piatti della Friggitora. Il Berò ha un’idea da padrone: aprire le Friggitorie del Berò in franchising, un locale per paese, con le ricette di casa. La Friggitora dice sì, ma a una condizione: che il Berò sappia ancora cosa cucina.',
    price: 5000000,
    influence: 7,
    chapters: [
      {
        num: 1,
        icon: '🍟',
        name: 'Il primo locale a Viareggio',
        story: 'Prima di mettere il nome sull’insegna, la Friggitora vuole vederti indovinare i suoi piatti come ai vecchi tempi.',
        rewardEuro: 20000,
        reqs: [
          { key: 'emp_mealWin', stat: 'mealWin', n: 8, label: 'Indovina {n} piatti della Friggitora (le serie contano di più)' },
          { key: 'emp_friggitora', kind: 'npc', npc: 'friggitora', n: 4, label: 'Porta la Friggitora al Lv.{n}' },
        ],
      },
      {
        num: 2,
        icon: '📜',
        name: 'La ricetta della casa',
        story: 'Un franchising vive di una ricetta che non sbaglia mai: pranzo, merenda e cena tutti giusti nello stesso giorno. Poi si decide dove mettere i soldi.',
        rewardEuro: 30000,
        reqs: [
          { key: 'emp_triplete', stat: 'triplete', n: 1, label: 'Fai {n} Triplete (tre piatti giusti in un giorno)' },
          { key: 'emp_invest', stat: 'invest', n: 2, label: 'Investi {n} 👔 Influenza nella Plancia' },
        ],
      },
      {
        num: 3,
        icon: '💼',
        name: 'Il franchising',
        story: 'Camaiore, Pietrasanta, Forte dei Marmi: i contratti sono pronti. Servono i conti della Serra e il sì del Consiglio.',
        rewardEuro: 40000,
        reqs: [
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '🍳',
        name: 'Le insegne si accendono',
        story: 'Taglio del nastro sul lungomare, la Friggitora con il grembiule d’oro e la fila fuori dalla porta. Le Friggitorie del Berò aprono in tutta la Versilia.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Compra le Friggitorie dalla Plancia (app 🏛️ Impero)' }],
      },
    ],
  },
];

/** Acquisto del grado (null se il grado non ne ha ancora uno: lì vale la Prova della Serra). */
export function empireAcquisitionFor(level = 0) {
  const lv = Math.floor(Number(level) || 0);
  return EMPIRE_ACQUISITIONS.find((a) => a.level === lv) || null;
}

export function getEmpireAcquisition(id) {
  return EMPIRE_ACQUISITIONS.find((a) => a.id === id) || null;
}

/** Punti sulla Plancia (Versilia stilizzata, coordinate 0–1). `acq` = acquisto che accende il punto. */
export const PLANCIA_PLACES = [
  { id: 'maffucci', acq: 'maffucci', icon: '🏭', name: 'Il Maffucci', x: 0.62, y: 0.6 },
  { id: 'ip', acq: 'ip', icon: '⛽', name: 'IP', x: 0.5, y: 0.44 },
  { id: 'friggitoria', acq: 'friggitoria', icon: '🍳', name: 'Friggitorie', x: 0.36, y: 0.66 },
  { id: 'juve', acq: 'juve', icon: '⚫', name: 'Juventus', x: 0.82, y: 0.2 },
  { id: 'versilia', acq: 'versilia', icon: '🏝️', name: 'Versilia', x: 0.3, y: 0.3 },
];

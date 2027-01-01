// ✊ La Ribellione dei Dudu (v5.123.0, Fase 1 di docs/ribellione-dei-dudu.md): solo dati.
// Le Prove hanno la stessa forma di EMPIRE_ACQUISITIONS (EmpireCatalog.js) e le gira lo stesso motore
// (EmpireState.js): `arc: 'rebellion'` cambia solo i nomi. Stato e logica in RebellionState.js.
// Tono: i Dudu sono simpatici e hanno ragione; lo sciopero è una vertenza giusta, si vince trattandoli bene.

/** La Ribellione si apre dal grado XVI, da Il Maffucci. */
export const REBELLION_MIN_ASCENSION = 16;

/** 😊 Morale dei Dudu (0–100). */
export const DUDU_MORALE = {
  start: 60,
  /** Fatica a ogni giorno chiuso. */
  fatigue: 3,
  /** Da qui in su +`happyProd` di piante (solo con `levels`, fuori dalla quota). */
  happyAt: 70,
  happyProd: 0.1,
  /** Sotto questa soglia ogni nuovo giorno può partire uno sciopero; a 0 parte di sicuro. */
  strikeBelow: 30,
  strikeChanceMax: 0.6,
  actions: {
    pizza: { id: 'pizza', icon: '🍕', name: 'Pizza per tutti', base: 800, gain: 8, text: 'Una pizza a testa per venti Dudu, portata in serra.' },
    pause: { id: 'pause', icon: '☕', name: 'Giornata di pausa', gain: 15, prodMult: 0.5, text: 'Oggi si lavora a metà: caffè, chiacchiere e piedi sul bancale.' },
    raise: { id: 'raise', icon: '💶', name: 'Aumento', max: 5, gain: 5, perDay: 1, profitCut: 0.06, text: 'Paghe più alte per sempre: il Morale sale un po’ ogni giorno, gli utili della settimana scendono un po’.' },
    party: { id: 'party', icon: '🎉', name: 'Festa in serra', medals: 3, gain: 20, text: 'Musica tra le file, grigliata vicino al pollaio, Dudu Uno al microfono.' },
  },
};

/** Come si dice il Morale a parole (niente percentuali in UI). */
export function moraleLabel(m) {
  if (m >= 85) return { icon: '😄', label: 'Felicissimi', tone: 'calm' };
  if (m >= 70) return { icon: '😊', label: 'Contenti', tone: 'calm' };
  if (m >= 50) return { icon: '🙂', label: 'Tranquilli', tone: 'calm' };
  if (m >= 30) return { icon: '😐', label: 'Mugugnano', tone: 'warn' };
  if (m > 0) return { icon: '😠', label: 'Aria di sciopero', tone: 'alarm' };
  return { icon: '✊', label: 'Pronti a scioperare', tone: 'alarm' };
}

/** ✊ Sciopero. */
export const DUDU_STRIKE = {
  /** Proposta accolta al picchetto: il Morale torna almeno qui. Per telefono un po' meno. */
  picketMorale: 55,
  phoneMorale: 45,
  /** Se nessuno tratta, dopo questi giorni i Dudu tornano da soli (mugugnando). */
  autoEndDays: 3,
  autoEndMorale: 40,
  /** Con una missione che chiede uno sciopero: probabilità a ogni nuovo giorno (entro ~2 giorni). */
  questChance: 0.6,
  /** Proposte del picchetto. `cost` dice cosa costa; per telefono × phoneMult (soldi e 👔). */
  options: [
    { id: 'raise', icon: '💶', name: 'Un Aumento subito', text: 'Un livello di Aumento, anche se questa settimana l’avevi già dato.' },
    { id: 'party', icon: '🎉', name: 'Festa pagata dal Berò', base: 6000, text: 'La Festa in serra, pagata in euro invece che in Medaglie.' },
    { id: 'word', icon: '🤝', name: 'La parola del Berò', influence: 2, text: 'Prometti davanti a tutti che nessuno verrà lasciato indietro. Costa 👔 Influenza.' },
  ],
  phoneMult: 1.5,
  reasons: [
    'Venti Dudu, venti file di vasi, e la macchinetta del caffè rotta da tre settimane.',
    'Il Berò sta in poltrona e i bancali li sposta il Re del muletto da solo.',
    'Nessuno ha detto grazie per la Stagione d’Oro. Nessuno.',
    'Le finestre del tetto si aprono a mano, e d’estate in serra si cuoce.',
    'Il Dormiglione si è addormentato sui cartellini e nessuno gli ha portato una coperta.',
  ],
};

/** 📝 Richieste dei Dudu (v5.124.0): una alla volta, al massimo una nuova al giorno, finché non rispondi. */
export const DUDU_DEMAND = {
  acceptGain: 10,
  refuseLoss: 8,
  list: [
    { id: 'coffee', icon: '☕', name: 'Macchinetta del caffè nuova', text: 'Quella vecchia fa il caffè che sa di ruggine. Venti Dudu chiedono un espresso decente.', base: 1500 },
    { id: 'shade', icon: '⛱️', name: 'Tende sul tetto della serra', text: 'D’estate tra le file si cuoce. Bastano due teli chiari sul tetto.', base: 2500 },
    { id: 'pause', icon: '☕', name: 'Una pausa vera, oggi', text: 'Oggi si lavora a metà: se lo chiedono tutti insieme, un motivo c’è.', kind: 'pause' },
    { id: 'best', icon: '⭐', name: 'Ognuno al suo lavoro', text: 'Chi ama annaffiare annaffia, chi ama il muletto guida il muletto. Tutti al lavoro preferito.', kind: 'best' },
    { id: 'bonus', icon: '🎖️', name: 'Premio di produzione', text: 'La quota la facciamo noi: due Medaglie per la cassa comune dei Dudu.', medals: 2 },
    { id: 'seat', icon: '👔', name: 'Un Dudu al Consiglio', text: 'Una sedia per Dudu Uno quando il Consiglio decide della serra.', influence: 1 },
    { id: 'lockers', icon: '🗄️', name: 'Armadietti con la chiave', text: 'Le giacche appese ai vasi si riempiono di terra. Servono armadietti veri.', base: 2000 },
  ],
};

/** 🏢 Serre Globali S.p.A. (v5.125.0, dal XVIII): azienda inventata che vuole comprare il Maffucci. */
export const GIANT = {
  name: 'Serre Globali S.p.A.',
  minAscension: 18,
  /** Volantini: a ogni nuovo giorno con questa probabilità (con la missione sempre), Morale −loss; rispondere lo rende. */
  leafletChance: 0.2,
  leafletLoss: 6,
  leafletAnswerGain: 6,
  leaflets: [
    'Cari operai, da noi il caffè è gratis e nessuno vi chiede la quota. Firmate qui.',
    'Perché lavorare per un Berò che dorme fino a mezzogiorno? Serre Globali vi offre un futuro.',
    'Premi di produzione, serre con l’aria condizionata e un bonus di benvenuto. Chiamateci.',
    'Il Maffucci è piccolo. Il mondo è grande. Serre Globali S.p.A.: pensate in grande.',
    'Chi passa con noi entro Domenica riceve un cappellino. E una stretta di mano dal direttore.',
  ],
  /** Il Berò risponde ai Dudu: la verità dietro il volantino. */
  answers: [
    'Il caffè è gratis perché la macchinetta la pagano togliendola dalla busta paga.',
    'Nelle loro serre ci sono i robot: gli operai li tengono sei mesi, poi li mandano a casa.',
    'Il bonus di benvenuto lo restituisci se te ne vai prima di cinque anni. È scritto piccolo, in fondo.',
  ],
  /** L'offerta per il Maffucci: si può solo rifiutare (il Berò sta con i Dudu). */
  offer: { base: 90000000, refuseGain: 15, refuseInfluence: 2 },
};

/** ✊ Picchetto del Berò davanti all'ufficio di Serre Globali (v5.126.0, dal XIX). Uno al giorno. */
export const UNITED_PICKET = {
  minAscension: 19,
  /** In persona, al Maffucci: minuti e Morale. */
  minutes: 60,
  gain: 5,
  /** Da casa, solo se oggi non si può andare al Maffucci (infortunio, niente mezzi): un messaggio di sostegno. */
  remoteMinutes: 20,
  remoteGain: 3,
  chants: [
    'La serra non si vende!',
    'Dudu e Berò, stessa serra!',
    'Serre Globali, tornate a casa!',
    'Venti Dudu, un Berò: nessuno passa!',
  ],
};

/** 🌿 Finale della Ribellione (v5.127.0): la Cooperativa dei Dudu. */
export const COOP_FINALE = {
  titleId: 'dudu_coop',
  titleLabel: '🌿 Socio della Cooperativa',
  /** Piante in più per sempre (solo con `levels`: fuori dalla quota). */
  prodPct: 10,
};

/** Prove della Ribellione: una per grado, stesso motore della Prova dell'Impero. */
export const REBELLION_TRIALS = [
  {
    level: 16,
    arc: 'rebellion',
    id: 'sciopero',
    icon: '📣',
    name: 'Il primo sciopero',
    title: 'Amico dei Dudu',
    owned: 'L’accordo è firmato',
    buyVerb: 'Firma',
    perk: 'la bacheca sindacale nella Casa dei Dudu',
    story: 'Il Berò si è seduto sulla poltrona del padrone e i Dudu, venti, lavorano da soli da mesi. Una mattina trova i cancelli della serra chiusi, i cartelli fuori e Dudu Uno al megafono. Il Berò è stato operaio: sa da che parte guardare.',
    price: 5000000,
    influence: 6,
    chapters: [
      {
        num: 1,
        icon: '🏚️',
        name: 'I cancelli chiusi',
        story: 'I Dudu hanno preso la vecchia rimessa oltre il furgone e l’hanno chiamata Casa dei Dudu. Lì si decide tutto. Prima di parlare, il Berò deve ascoltare.',
        rewardEuro: 20000,
        reqs: [
          { key: 'reb_house', stat: 'house', n: 1, label: 'Entra nella Casa dei Dudu (al Maffucci, la casetta rossa oltre il furgone)' },
          { key: 'reb_morale', kind: 'morale', n: 60, label: 'Porta il Morale dei Dudu a “Tranquilli” o più ({n})' },
        ],
      },
      {
        num: 2,
        icon: '📣',
        name: 'Il picchetto',
        story: 'Davanti alla serra c’è il picchetto. Dudu Uno aspetta il Berò in persona: niente telefonate, stavolta.',
        rewardEuro: 30000,
        reqs: [
          { key: 'reb_picket', stat: 'picket', n: 1, label: 'Risolvi uno sciopero al picchetto, davanti alla serra' },
          { key: 'reb_pizza', stat: 'pizza', n: 1, label: 'Offri {n} Pizza per tutti (📱 🌿 Serra)' },
        ],
      },
      {
        num: 3,
        icon: '🌿',
        name: 'Si torna a lavorare',
        story: 'I Dudu tornano tra le file. Il Consiglio vuole vedere che la serra regge anche così.',
        rewardEuro: 40000,
        reqs: [
          { key: 'emp_weekOk', stat: 'weekOk', n: 1, label: 'Chiudi {n} settimana della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'L’accordo',
        story: 'Nella Casa dei Dudu, sul tavolo delle panche, l’accordo è pronto: pause vere, un grazie a fine Stagione, la macchinetta del caffè nuova. Il Berò firma per primo.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma l’accordo con i Dudu (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 17,
    arc: 'rebellion',
    id: 'contratto',
    icon: '🤝',
    name: 'Il contratto',
    title: 'Socio in trattativa',
    owned: 'Il contratto è firmato',
    buyVerb: 'Firma',
    perk: 'il contratto incorniciato nella Casa dei Dudu',
    story: 'Lo sciopero è finito, ma un accordo a voce non basta. Dudu Uno arriva nella Casa dei Dudu con un quaderno pieno di richieste: paghe, pause, caffè, armadietti. Il Berò impara la parola più difficile per un padrone: sì.',
    price: 6000000,
    influence: 8,
    chapters: [
      {
        num: 1,
        icon: '📝',
        name: 'Il quaderno delle richieste',
        story: 'La prima pagina del quaderno di Dudu Uno. Ogni richiesta ha una firma sotto: tutti e venti.',
        rewardEuro: 25000,
        reqs: [
          { key: 'reb_raise', kind: 'raise', n: 2, label: 'Porta l’Aumento dei Dudu al Lv.{n} (📱 🌿 Serra)' },
          { key: 'reb_demand', stat: 'demand', n: 1, label: 'Accogli {n} richiesta dei Dudu (📱 🌿 Serra)' },
        ],
      },
      {
        num: 2,
        icon: '😊',
        name: 'La settimana serena',
        story: 'Una settimana senza mugugni: è la prova che il contratto può funzionare.',
        rewardEuro: 35000,
        reqs: [
          { key: 'reb_happyWeek', stat: 'happyWeek', n: 1, label: 'Chiudi {n} settimana della Serra con i Dudu “Contenti” (Morale 70 o più a fine settimana)' },
          { key: 'reb_party', stat: 'party', n: 1, label: 'Fai {n} Festa in serra (📱 🌿 Serra)' },
        ],
      },
      {
        num: 3,
        icon: '🪑',
        name: 'Il tavolo delle trattative',
        story: 'Il Consiglio non è contento: un contratto costa. Il Berò deve mostrare che la serra rende lo stesso.',
        rewardEuro: 45000,
        reqs: [
          { key: 'reb_demand', stat: 'demand', n: 3, label: 'Accogli {n} richieste dei Dudu in tutto' },
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Il contratto',
        story: 'Nella Casa dei Dudu, sulle panche, venti Dudu in piedi. Dudu Uno legge il contratto ad alta voce, il Berò firma, e per la prima volta la serra applaude il padrone.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma il contratto dei Dudu (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 18,
    arc: 'rebellion',
    id: 'gigante',
    icon: '🏢',
    name: 'Arriva il gigante',
    title: 'Scudo della Serra',
    owned: 'Il patto della serra è firmato',
    buyVerb: 'Firma',
    perk: 'il volantino strappato, incorniciato nella Casa dei Dudu',
    story: 'Una mattina sul cancello del Maffucci c’è un furgone nero lucido: Serre Globali S.p.A. Vogliono comprare tutto, la serra, il nome, i Dudu. Prima provano con i volantini, poi con un assegno. Il Berò deve tenere unita la serra.',
    price: 7000000,
    influence: 10,
    chapters: [
      {
        num: 1,
        icon: '📄',
        name: 'I volantini',
        story: 'Sotto ogni vaso c’è un volantino di Serre Globali. I Dudu li leggono in pausa, e qualcuno comincia a pensarci.',
        rewardEuro: 30000,
        reqs: [
          { key: 'reb_leaflet', stat: 'leaflet', n: 2, label: 'Rispondi a {n} volantini di Serre Globali (📱 🌿 Serra)' },
          { key: 'emp_dudus', kind: 'dudus', n: 20, label: 'Tieni la serra a {n} Dudu' },
        ],
      },
      {
        num: 2,
        icon: '🧱',
        name: 'Tenere duro',
        story: 'Serre Globali aspetta che i Dudu si stanchino. Il Berò deve fare in modo che non succeda.',
        rewardEuro: 40000,
        reqs: [
          { key: 'reb_steadyWeek', stat: 'steadyWeek', n: 2, label: 'Chiudi {n} settimane della Serra con il Morale a 60 o più' },
          { key: 'emp_season', stat: 'season', n: 1, label: 'Chiudi {n} Stagione da Il Maffucci' },
        ],
      },
      {
        num: 3,
        icon: '💼',
        name: 'L’offerta',
        story: 'Il direttore di Serre Globali arriva con un assegno da capogiro. Venti Dudu guardano il Berò in silenzio.',
        rewardEuro: 50000,
        reqs: [
          { key: 'reb_refuse', stat: 'refuse', n: 1, label: 'Rifiuta l’offerta di Serre Globali (📱 🌿 Serra)' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Il patto della serra',
        story: 'Nella Casa dei Dudu il Berò strappa l’assegno davanti a tutti. Dudu Uno attacca al muro il primo volantino, strappato anche lui. Sotto, venti firme e una in più: quella del Berò.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma il patto della serra (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 19,
    arc: 'rebellion',
    id: 'unita',
    icon: '✊',
    name: 'La serra unita',
    title: 'Berò dei Dudu',
    owned: 'La serra è unita',
    buyVerb: 'Firma',
    perk: 'lo striscione della serra unita nella Casa dei Dudu',
    story: 'Serre Globali non molla: ha aperto un ufficio vendite proprio davanti al Maffucci e chiama i Dudu uno per uno. Stavolta non sono i Dudu a scioperare da soli: il Berò prende un cartello e si mette in fila con loro.',
    price: 8000000,
    influence: 12,
    chapters: [
      {
        num: 1,
        icon: '🪧',
        name: 'Dalla stessa parte',
        story: 'Davanti all’ufficio di Serre Globali ci sono venti Dudu con i cartelli. Manca uno. Il Berò.',
        rewardEuro: 35000,
        reqs: [
          { key: 'reb_unitedPicket', stat: 'unitedPicket', n: 1, label: 'Fai {n} picchetto con i Dudu davanti a Serre Globali' },
          { key: 'reb_morale', kind: 'morale', n: 70, label: 'Porta il Morale dei Dudu a {n}' },
        ],
      },
      {
        num: 2,
        icon: '📣',
        name: 'Il secondo picchetto',
        story: 'Il direttore di Serre Globali guarda dalla finestra. I cartelli sono sempre lì, il Berò pure.',
        rewardEuro: 45000,
        reqs: [
          { key: 'reb_unitedPicket', stat: 'unitedPicket', n: 3, label: 'Fai {n} picchetti in tutto davanti a Serre Globali' },
          { key: 'reb_demand', stat: 'demand', n: 2, label: 'Accogli {n} richieste dei Dudu (📱 🌿 Serra)' },
        ],
      },
      {
        num: 3,
        icon: '🤝',
        name: 'La serra unita',
        story: 'I Dudu non rispondono più alle telefonate di Serre Globali. Rispondono al Berò.',
        rewardEuro: 55000,
        reqs: [
          { key: 'reb_morale', kind: 'morale', n: 80, label: 'Porta il Morale dei Dudu a {n}' },
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Lo striscione',
        story: 'Serre Globali chiude l’ufficio vendite e se ne va. Sul muro della Casa dei Dudu i Dudu appendono lo striscione, con la firma del Berò in mezzo alle loro.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma lo striscione della serra unita (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 20,
    arc: 'rebellion',
    id: 'cooperativa',
    icon: '🌿',
    name: 'La Cooperativa dei Dudu',
    title: 'Socio della Cooperativa',
    owned: 'La Cooperativa dei Dudu è nata',
    buyVerb: 'Firma',
    perk: 'la targa della Cooperativa sulla Casa dei Dudu',
    finale: true,
    story: 'Serre Globali se n’è andata, ma i Dudu hanno capito una cosa: la serra funziona meglio quando è anche loro. Dudu Uno arriva con un quaderno pieno di conti: una Cooperativa, venti soci e un Berò. Tutti alla pari.',
    price: 10000000,
    influence: 15,
    chapters: [
      {
        num: 1,
        icon: '🪑',
        name: 'L’assemblea',
        story: 'Nella Casa dei Dudu c’è una sedia in più, in prima fila. È per il Berò.',
        rewardEuro: 40000,
        reqs: [
          { key: 'reb_house', stat: 'house', n: 1, label: 'Vai all’assemblea nella Casa dei Dudu' },
          { key: 'reb_morale', kind: 'morale', n: 85, label: 'Porta il Morale dei Dudu a {n}' },
        ],
      },
      {
        num: 2,
        icon: '📜',
        name: 'Lo statuto',
        story: 'Ogni articolo dello statuto è una richiesta dei Dudu. Il Berò le legge tutte, una per una.',
        rewardEuro: 50000,
        reqs: [
          { key: 'reb_demand', stat: 'demand', n: 3, label: 'Accogli {n} richieste dei Dudu (📱 🌿 Serra)' },
          { key: 'reb_happyWeek', stat: 'happyWeek', n: 2, label: 'Chiudi {n} settimane con il Morale a 70 o più' },
        ],
      },
      {
        num: 3,
        icon: '🏛️',
        name: 'L’ultimo Consiglio',
        story: 'Il Consiglio del Maffucci si riunisce per l’ultima volta come lo conoscevano tutti. In fondo alla sala, venti Dudu in giacca.',
        rewardEuro: 60000,
        reqs: [
          { key: 'reb_morale', kind: 'morale', n: 90, label: 'Porta il Morale dei Dudu a {n}' },
          { key: 'emp_weekOk', stat: 'weekOk', n: 2, label: 'Chiudi {n} settimane della Serra in quota' },
          { key: 'emp_council', stat: 'council', n: 3, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'La firma',
        story: 'Ventuno firme in fondo allo statuto. Dudu Uno è il presidente, il Berò è socio alla pari, e la Friggitora arriva con la torta.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma la Cooperativa dei Dudu (app 🏛️ Impero)' }],
      },
    ],
  },
];

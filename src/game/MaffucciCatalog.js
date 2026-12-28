// === IL MAFFUCCI (v5.35.0, contenuto DEV) ===
// Dopo l'Ascensione V il Capo della Serra vuole licenziarsi e il Consiglio del Maffucci convoca il
// Berò per un colloquio di promozione. Si va alla serra con il Liberty o la Jeep e parte un arco
// di 5 capitoli: lavori in serra, chiacchiere con chi ci lavora, uffici e Consiglio.
// Finché il contenuto è in sviluppo lo vede solo chi ha il flag "dev" (pannello admin).

export const MAFFUCCI_MIN_ASCENSION = 5;
/** Minuti di viaggio casa → Maffucci (e ritorno). */
export const MAFFUCCI_TRAVEL_MIN = 25;
/** Minuti per un lavoro in serra. */
export const MAFFUCCI_TASK_MIN = 20;

/** Lavori in serra: uno per tipo conta per il capitolo; poi si possono rifare (uno al giorno ciascuno) per la paga. */
export const MAFFUCCI_TASKS = [
  { id: 'water', icon: '💧', name: 'Annaffia la fila dei gerani', verb: 'Annaffi', pay: 120, secs: 3.2 },
  { id: 'pallets', icon: '🚜', name: 'Sposta i bancali col muletto', verb: 'Sposti i bancali', pay: 160, secs: 3.8 },
  { id: 'vents', icon: '🪟', name: 'Apri le finestre del tetto', verb: 'Giri la manovella', pay: 90, secs: 2.6 },
  { id: 'labels', icon: '🏷️', name: 'Controlla i cartellini dei vasi', verb: 'Controlli i cartellini', pay: 100, secs: 3.0 },
];

/**
 * Chi lavora in serra. `info` = cosa sa del Consiglio (conta per il Cap.3); chi non ha `info` fa solo due chiacchiere.
 * Nomi inventati, nessuna persona reale.
 */
export const MAFFUCCI_PEOPLE = [
  {
    id: 'op_mirko',
    name: 'Mirko',
    role: 'Operatore del muletto',
    kind: 'operator',
    lines: [
      'Oh Berò! Allora è vero che ti hanno chiamato su in ufficio?',
      'Il Capo della Serra lo vediamo una volta a settimana, e quando c’è ci manda tutti a casa.',
    ],
    info: 'Il Consiglio si riunisce negli uffici, nella sala in fondo con il tavolo lungo. Venti sedie, sempre piene.',
  },
  {
    id: 'op_sandro',
    name: 'Sandro',
    role: 'Irrigazione',
    kind: 'operator',
    lines: ['Se ti fanno Capo, la prima cosa: sistemami l’impianto della fila 7, che perde da due anni.'],
    info: 'Al centro del tavolo siede il Capo del Maffucci. Parla poco, ma quando parla decidono tutti come lui.',
  },
  {
    id: 'op_gino',
    name: 'Gino',
    role: 'Magazzino',
    kind: 'operator',
    lines: ['Io qui ci sono da trent’anni. Capi della Serra ne ho visti passare sei.', 'Tu almeno i bancali li sai contare.'],
    info: 'Al Consiglio non piace chi arriva tardi: in sala si entra solo dopo essersi presentati alla reception.',
  },
  {
    id: 'inv_giulia',
    name: 'Giulia',
    role: 'Invasatura dei fiori',
    kind: 'potter',
    lines: ['Ciao Berò! Passami quel sacco di terriccio, dai.', 'Se diventi Capo ci metti la radio in serra? Quella col volume vero.'],
    info: 'Il Consiglio vuole qualcuno che faccia lavorare la gente, non che la mandi a casa. Per questo hanno pensato a te.',
  },
  {
    id: 'inv_sara',
    name: 'Sara',
    role: 'Invasatura dei fiori',
    kind: 'potter',
    lines: ['Guarda che bei ciclamini questa settimana. Li vendono tutti al mercato dei fiori.'],
    info: 'In ufficio la segretaria tiene l’agenda del Consiglio: senza il suo via libera la porta della sala resta chiusa.',
  },
  {
    id: 'inv_elena',
    name: 'Elena',
    role: 'Invasatura dei fiori',
    kind: 'potter',
    lines: ['Lo sai che il Capo del Maffucci ha cominciato anche lui qui, a invasare?', 'Dicono che si ricordi ancora il nome di tutti.'],
  },
];

/** Capitoli dell'arco. `reqs` usano i contatori di `gameState.getMaffucciProgress()`. */
export const MAFFUCCI_CHAPTERS = [
  {
    id: 'm1',
    num: 1,
    icon: '📞',
    name: 'La chiamata del Capo',
    story: 'Il Capo della Serra ha chiamato: vuole licenziarsi. Il Consiglio del Maffucci ti aspetta per un colloquio.',
    rewardEuro: 4000,
    reqs: [{ key: 'arrived', label: 'Vai al Maffucci con il Liberty o la Jeep', need: 1, hint: '🚙 Garage del Berò › Vai al Maffucci' }],
  },
  {
    id: 'm2',
    num: 2,
    icon: '🌱',
    name: 'Un turno da esempio',
    story: 'Prima del colloquio fatti vedere al lavoro: in serra tutti devono sapere chi è il Berò.',
    rewardEuro: 6000,
    reqs: [{ key: 'tasks', label: 'Fai {n} lavori diversi in serra', need: 4, hint: '🌱 Serra del Maffucci › i punti con il cartello [E]' }],
  },
  {
    id: 'm3',
    num: 3,
    icon: '🗣️',
    name: 'Le voci della serra',
    story: 'Operatori e ragazze dell’invasatura sanno tutto. Fatti raccontare chi c’è nel Consiglio.',
    rewardEuro: 8000,
    reqs: [
      { key: 'talks', label: 'Parla con {n} persone in serra', need: 5, hint: '🌱 Serra del Maffucci › operatori e invasatura' },
      { key: 'info', label: 'Scopri {n} cose sul Consiglio', need: 4, hint: '🗣️ Le scopri parlando con chi lavora in serra' },
    ],
  },
  {
    id: 'm4',
    num: 4,
    icon: '🏢',
    name: 'Gli uffici del Maffucci',
    story: 'Hai le informazioni giuste. È ora di salire negli uffici e farsi annunciare.',
    rewardEuro: 10000,
    reqs: [{ key: 'reception', label: 'Presentati alla reception degli uffici', need: 1, hint: '🏢 Uffici del Maffucci › Reception' }],
  },
  {
    id: 'm5',
    num: 5,
    icon: '👔',
    name: 'Il Consiglio del Maffucci',
    story: 'Venti sedie, un tavolo lunghissimo e il Capo del Maffucci al centro. Il colloquio della vita.',
    rewardEuro: 25000,
    reqs: [{ key: 'council', label: 'Siediti al tavolo del Consiglio', need: 1, hint: '🏢 Uffici del Maffucci › Sala del Consiglio' }],
  },
];

export function getMaffucciChapter(num) {
  return MAFFUCCI_CHAPTERS.find((c) => c.num === num) || null;
}

/** Messaggio del Capo della Serra che apre l'arco. */
export const MAFFUCCI_CALL = {
  from: 'Il Capo della Serra',
  title: '📞 Chiamata dal Capo della Serra',
  text: [
    'Berò, sono io. Ascoltami bene, che te lo dico una volta sola.',
    'Mi licenzio. Basta, non ce la faccio più: il Consiglio dice che mando sempre tutti a casa e ha ragione.',
    'Ma ho fatto il tuo nome. Il Consiglio del Maffucci ti convoca per un colloquio: cercano il nuovo Capo della Serra.',
    'Prendi il motorino o la Jeep e vieni su in serra. Non farti aspettare.',
  ],
};

/** Discorso del Capo del Maffucci al Consiglio (Cap.5). */
export const MAFFUCCI_COUNCIL_SPEECH = [
  'Siediti, Berò. Sai perché sei qui.',
  'In questa serra sei il lavoratore migliore che abbiamo: lo dicono i bancali, lo dicono le ragazze dell’invasatura, lo dice Gino, che non lo dice mai di nessuno.',
  'Il Capo della Serra di adesso manda tutti a casa. A noi non sta più bene.',
  'Ci serve una persona che la serra la faccia vivere. Il Consiglio ha deciso: da oggi il Capo della Serra sei tu.',
];

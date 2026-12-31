// === IL MAFFUCCI (v5.35.0, contenuto DEV) ===
// Dopo l'Ascensione V il Capo della Serra viene licenziato (mandava sempre tutti a casa e non
// controllava mai nessuno) e il Consiglio del Maffucci convoca il Berò, perché "almeno ogni tanto
// si presenta" (storia riscritta nella v5.46.0). Si va alla serra con il Liberty o la Jeep e parte un arco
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
 * Nomi inventati, tranne Dudu (il collega preferito del Berò, chiesto dall'utente: sempre in modo affettuoso).
 */
export const MAFFUCCI_PEOPLE = [
  {
    id: 'dudu',
    name: 'Dudu',
    role: 'Serra · il collega preferito del Berò',
    kind: 'operator',
    dudu: true,
    lines: [
      'Berò! Ciao fratello! Oggi i gerani sono bellissimi, guarda qua.',
      'A me la serra piace, sai? Si sta bene, c’è il sole, le piante crescono. Tu vieni ogni tanto, ma sei simpatico.',
      'Se un giorno fai il Capo, io lavoro anche per te, tranquillo!',
    ],
    info: 'L’Ex Capo veniva, diceva “andate a casa ragazzi” e se ne andava per primo. Io però restavo: le piante mica si annaffiano da sole!',
  },
  {
    id: 'op_mirko',
    name: 'Mirko',
    role: 'Operatore del muletto',
    kind: 'operator',
    lines: [
      'Oh Berò! Allora è vero che ti hanno chiamato su in ufficio?',
      'L’Ex Capo Operaio lo vedevamo una volta a settimana, e quando c’era ci mandava tutti a casa. Alla fine l’hanno cacciato.',
      'Il Traigo 48 15 però lo guidi meglio tu di me, Berò. Il muletto ti vuole bene.',
    ],
    info: 'Il Consiglio si riunisce negli uffici, nella sala in fondo con il tavolo lungo. Venti sedie, sempre piene.',
  },
  {
    id: 'op_sandro',
    name: 'Sandro',
    role: 'Irrigazione',
    kind: 'operator',
    lines: ['Se ti fanno Capo, la prima cosa: sistemami l’impianto della fila 7, che perde da due anni.'],
    info: 'Al centro del tavolo siede Il Maffucci in persona, il padrone di tutto. Sopra di lui non c’è nessuno: poi viene il Capo della Serra, poi il Capo Operaio, poi voi.',
  },
  {
    id: 'op_gino',
    name: 'Gino',
    role: 'Magazzino',
    kind: 'operator',
    lines: ['Io qui ci sono da trent’anni. Capi Operai ne ho visti passare sei.', 'Tu almeno i bancali li sai contare.'],
    info: 'Al Consiglio non piace chi arriva tardi: in sala si entra solo dopo essersi presentati alla reception.',
  },
  {
    id: 'inv_giulia',
    name: 'Giulia',
    role: 'Invasatura dei fiori',
    kind: 'potter',
    lines: ['Ciao Berò! Passami quel sacco di terriccio, dai.', 'Se diventi Capo ci metti la radio in serra? Quella col volume vero.'],
    info: 'L’Ex Capo non controllava mai niente: in un anno non ha mai aperto il registro delle presenze. Quando il Consiglio l’ha aperto, l’unico nome che compariva ogni tanto era il tuo.',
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
    lines: ['Lo sai che Il Maffucci ha cominciato anche lui qui, alla macchina dei vasi?', 'Dicono che si ricordi ancora il nome di tutti.'],
  },
];

/** Capitoli dell'arco. `reqs` usano i contatori di `gameState.getMaffucciProgress()`. */
export const MAFFUCCI_CHAPTERS = [
  {
    id: 'm1',
    num: 1,
    icon: '📞',
    name: 'Il Capo è stato licenziato',
    story: 'La segreteria del Maffucci ha chiamato: l’Ex Capo Operaio è stato licenziato in tronco e il Consiglio vuole vedere te.',
    rewardEuro: 4000,
    reqs: [{ key: 'arrived', label: 'Vai al Maffucci con il Liberty o la Jeep', need: 1, hint: '🚙 Garage del Berò › Vai al Maffucci' }],
  },
  {
    id: 'm2',
    num: 2,
    icon: '🌱',
    name: 'Ogni tanto si presenta',
    story: 'Il Consiglio vuole essere sicuro che tu sappia almeno dove sono le serre. Fatti vedere: non serve esagerare.',
    rewardEuro: 6000,
    reqs: [{ key: 'tasks', label: 'Fai {n} lavori diversi in serra', need: 4, hint: '🌱 Serra del Maffucci › i punti con il cartello [E]' }],
  },
  {
    id: 'm3',
    num: 3,
    icon: '🗣️',
    name: 'Le voci della serra',
    story: 'Operatori e ragazze dell’invasatura sanno tutto: perché hanno cacciato l’Ex Capo, chi comanda nel Consiglio e chi è Dudu, il collega più simpatico della serra.',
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
    name: 'Il colloquio',
    story: 'Negli uffici ti aspetta la segretaria del Consiglio. Ogni tua scusa, per lei, è "visione manageriale".',
    rewardEuro: 10000,
    reqs: [{ key: 'reception', label: 'Presentati alla reception degli uffici', need: 1, hint: '🏢 Uffici del Maffucci › Reception' }],
  },
  {
    id: 'm5',
    num: 5,
    icon: '👑',
    name: 'Promosso perché c’era',
    story: 'Venti sedie, un tavolo lunghissimo e Il Maffucci in persona al centro. L’Ex Capo Operaio esce con lo scatolone: tocca a te.',
    rewardEuro: 25000,
    reqs: [{ key: 'council', label: 'Siediti al tavolo del Consiglio', need: 1, hint: '🏢 Uffici del Maffucci › Sala del Consiglio' }],
  },
];

export function getMaffucciChapter(num) {
  return MAFFUCCI_CHAPTERS.find((c) => c.num === num) || null;
}

/** Chiamata della segreteria del Consiglio che apre l'arco (v5.46.0). */
export const MAFFUCCI_CALL = {
  from: 'Segreteria del Consiglio',
  title: '📞 Chiamata dal Maffucci',
  text: [
    'Pronto, parlo con il signor Berò? Qui la segreteria del Consiglio del Maffucci.',
    'Le comunico che l’Ex Capo Operaio è stato licenziato stamattina. Mandava sempre tutti a casa e non controllava mai nessuno.',
    'Il Consiglio ha aperto il registro delle presenze. L’unico nome che compare, ogni tanto, è il suo.',
    'La aspettiamo in serra con il motorino o con la Jeep. Si presenti: le viene così bene, ogni tanto.',
  ],
};

/** Discorso del Maffucci (il padrone) al Consiglio (Cap.5). v5.101.0: si diventa Capo Operaio. */
export const MAFFUCCI_COUNCIL_SPEECH = [
  'Siediti, Berò. Sai perché sei qui.',
  'L’Ex Capo Operaio è appena uscito con il suo scatolone. Mandava tutti a casa e non controllava mai nessuno.',
  'Abbiamo aperto il registro delle presenze. Non sei quello che c’è sempre… ma sei l’unico che ogni tanto si presenta.',
  'Per noi basta e avanza. Il Consiglio ha deciso: da oggi il Capo Operaio sei tu. Fai rispettare la quota e forse un giorno diventerai Capo della Serra.',
  'E chissà… magari un giorno ti siederai qui, al posto mio. Ma non montarti la testa.',
  '(Il Berò, tra sé: "Capo Operaio… poi Capo della Serra… poi Il Maffucci in persona. E se in serra ci fossero solo dei Dudu…")',
];

// === IL CAPO CHE NON C’È (v5.46.0, aperto a tutti dalla v5.50.0) ===
// Dopo il capitolo m5 del Maffucci il Berò è Capo Operaio (v5.101.0: gerarchia Berò < Capo Operaio <
// Capo della Serra < Il Maffucci, un gradino a Mandato chiuso, vedi CAPO_RANKS). L'Ex Capo Operaio è stato licenziato
// perché mandava tutti a casa; il Berò vuole fare lo stesso, ma senza farsi beccare.
// Due barre: 🌿 Produzione (quota della settimana) e 👁️ Sospetto del Consiglio.
// Il sogno del Berò: una serra con soli Dudu (Dudu Uno, Dudu Due, …). Progetto in docs/capo-della-serra.md.
// Fase 1: Primavera (5 capitoli). Le altre Stagioni arrivano nelle versioni dopo.

import { MAFFUCCI_TASKS } from './MaffucciCatalog.js';

/** Nomi dei Dudu: Dudu Uno, Dudu Due, … (oltre il venti con il numero). */
const NUMBER_WORDS = [
  '', 'Uno', 'Due', 'Tre', 'Quattro', 'Cinque', 'Sei', 'Sette', 'Otto', 'Nove', 'Dieci',
  'Undici', 'Dodici', 'Tredici', 'Quattordici', 'Quindici', 'Sedici', 'Diciassette', 'Diciotto', 'Diciannove', 'Venti',
];
export function duduName(n) {
  const k = Math.max(1, Math.floor(n || 1));
  return `Dudu ${NUMBER_WORDS[k] || k}`;
}
export const DUDU_MAX = 20;

/**
 * Caratteri dei Dudu. `prod` = piante al giorno, `bestTask` raddoppia se è il suo lavoro,
 * `suspicion` = quanto abbassa il Sospetto ogni giorno (racconta al Consiglio che il Berò c'era).
 */
export const DUDU_TRAITS = {
  original: { icon: '⭐', name: 'Il Dudu vero', desc: 'L’originale. Con lui in serra gli altri Dudu lavorano di più.', prod: 12, teamBonus: 0.1 },
  // v5.57.0: niente lavoro preferito, ma rende bene ovunque (prima 9 piante senza bonus: il peggiore).
  slow_precise: { icon: '🐢', name: 'Lento ma preciso', desc: 'Va piano, ma non sbaglia mai un vaso: rende bene in qualunque lavoro.', prod: 13 },
  forklift_king: { icon: '🚜', name: 'Re del muletto', desc: 'Sui bancali vale doppio.', prod: 9, bestTask: 'pallets' },
  // v5.57.0: prima 6 piante e basta.
  sleepy: { icon: '😴', name: 'Dormiglione', desc: 'Dorme in serra al posto tuo: nessuno nota che manchi, il Sospetto scende un po’ ogni giorno.', prod: 10, suspicion: 1 },
  chatty: { icon: '📣', name: 'Chiacchierone', desc: 'Racconta a tutti che il Berò c’era: il Sospetto scende un po’ ogni giorno.', prod: 8, suspicion: 2 },
  green_thumb: { icon: '🌸', name: 'Pollice verde', desc: 'Annaffiando vale doppio.', prod: 9, bestTask: 'water' },
  window_wizard: { icon: '🪟', name: 'Mago delle finestre', desc: 'Alle finestre del tetto vale doppio.', prod: 9, bestTask: 'vents' },
  label_master: { icon: '🏷️', name: 'Re dei cartellini', desc: 'Ai cartellini vale doppio.', prod: 9, bestTask: 'labels' },
};
/** Caratteri estratti alle assunzioni (l'originale è solo di Dudu Uno). */
export const HIRE_TRAITS = ['slow_precise', 'forklift_king', 'sleepy', 'chatty', 'green_thumb', 'window_wizard', 'label_master'];

/** Lavori a cui si assegna un Dudu (gli stessi della serra). */
export const CAPO_TASKS = MAFFUCCI_TASKS.map((t) => ({ id: t.id, icon: t.icon, name: t.name }));

/** Colleghi che lasciano la serra, uno a ogni Dudu assunto (in quest'ordine). */
export const CAPO_RETIREMENTS = [
  { id: 'op_sandro', text: 'Sandro va in pensione. Ultima frase: "La fila 7 perde ancora, eh."' },
  { id: 'inv_elena', text: 'Elena apre un chiosco di fiori sul lungomare. Vi manda una foto dei ciclamini.' },
  { id: 'op_gino', text: 'Gino, dopo trent’anni, si trasferisce in un vivaio a Pescia. "Sette Capi della Serra: basta così."' },
  { id: 'inv_sara', text: 'Sara vince al Gratta e Vinci d’Oro IP da Marika e parte per un giro del mondo.' },
  { id: 'inv_giulia', text: 'Giulia passa all’invasatura del vivaio di sua zia. Ti lascia la radio "col volume vero".' },
  { id: 'op_mirko', text: 'Mirko si prende il muletto più nuovo… e va a guidarlo in un altro magazzino. Da oggi i messaggi te li manda Dudu Uno.' },
];

/** Medaglie per assumere il prossimo Dudu (Dudu Due arriva gratis con il Cap.2). */
export function duduHireCost(currentCount) {
  // v5.50.0: dal decimo Dudu costa sempre 10 Medaglie (prima saliva fino a 19).
  // v5.57.0: tetto a 8 (Privilegi e livelli si contendono le Medaglie, e la Stagione d'Oro chiede 20 Dudu).
  return Math.min(8, Math.max(2, currentCount));
}

/** Effetti della giornata sul Sospetto (0–100). */
export const CAPO_SUSPICION = {
  start: 20,
  office: -25,
  visitWindow: -20,
  visit: -6,
  absent: 10,
  excused: 3,
  weekRecall: 75, // a fine settimana da qui in su arriva il Richiamo del Consiglio
  calm: 40, // settimana "tranquilla" se si chiude sotto questo
};

/** Occhio del Consiglio: 5 stati, mai il numero in UI. */
export const CAPO_EYE = [
  { max: 19, icon: '😌', label: 'Il Consiglio dorme', tone: 'win' },
  { max: 39, icon: '🙂', label: 'Il Consiglio è tranquillo', tone: 'win' },
  { max: 59, icon: '🤨', label: 'Il Consiglio si fa delle domande', tone: 'gold' },
  { max: 79, icon: '👀', label: 'Il Consiglio ti tiene d’occhio', tone: 'loss' },
  { max: 100, icon: '😳', label: 'Il Consiglio sta per scoprirti', tone: 'loss' },
];
export function capoEye(suspicion = 0) {
  const s = Math.max(0, Math.min(100, suspicion));
  return CAPO_EYE.find((e) => s <= e.max) || CAPO_EYE[CAPO_EYE.length - 1];
}

/**
 * Passaggio del Consiglio in serra: un'ora precisa dentro una fascia. L'indizio di Dudu Uno
 * (o di Mirko) dice solo la fascia.
 */
export const CAPO_WINDOW_BANDS = [
  { id: 'mattina', from: 9 * 60, to: 12 * 60, hint: 'in mattinata' },
  { id: 'pranzo', from: 12 * 60, to: 14 * 60 + 30, hint: 'verso l’ora di pranzo' },
  { id: 'pomeriggio', from: 14 * 60 + 30, to: 18 * 60, hint: 'nel pomeriggio' },
];
export const CAPO_WINDOW_MIN = 60;

/** Piante in più per il Berò: in ufficio supervisiona, in visita dà una mano. */
export const CAPO_BERO_PROD = { office: 25, visit: 10, officeShare: 0.12, visitShare: 0.05 };
/** Ufficio del Capo al Maffucci (v5.53.0): firmare le carte, una volta al giorno, toglie un po' di Sospetto. */
export const CAPO_SIGN_SUSPICION = 4;
/** Settimane tenute nello storico dell'app Serra (v5.55.0). */
export const CAPO_WEEK_HISTORY = 5;

/**
 * Privilegi del Capo (v5.56.0): vantaggi permanenti comprati con le Medaglie nell'app Serra.
 * Restano tra Prestigio, Ascensione e Mandati. Non toccano mai i minigiochi.
 * values[livello - 1] = effetto a quel livello, costs[livello - 1] = Medaglie per arrivarci.
 */
export const CAPO_PRIVILEGES = [
  { id: 'driver', icon: '🚗', name: 'Autista del Capo', costs: [3, 5, 8], values: [18, 12, 6], text: (v) => `viaggio al Maffucci in ${v} minuti invece di 25` },
  { id: 'informant', icon: '📞', name: 'Informatore', costs: [4], values: [1], text: () => 'il messaggero ti dice l’ora esatta in cui passa il Consiglio' },
  { id: 'stamp', icon: '🗂️', name: 'Timbro di presenza', costs: [5, 9], values: [1, 2], text: (v) => `${v} ${v === 1 ? 'giorno' : 'giorni'} a casa a settimana ${v === 1 ? 'conta' : 'contano'} come visita in serra` },
  { id: 'alibi', icon: '⏱️', name: 'Alibi pronto', costs: [2, 4, 6], values: [4, 8, 12], text: (v) => `+${v} secondi per scappare dall’Ispettore` },
  { id: 'expenses', icon: '💼', name: 'Rimborsi spese', costs: [4, 7, 10], values: [15, 30, 50], text: (v) => `utili della settimana +${v}%` },
  { id: 'coffee', icon: '☕', name: 'Caffè del Re', costs: [3, 5, 8], values: [3, 6, 10], text: (v) => `+${v}% morale ogni mattina da Capo` },
];
export const capoPrivilege = (id) => CAPO_PRIVILEGES.find((p) => p.id === id) || null;

/** Livelli dei Dudu (v5.56.0): Lv.1 di base, fino a Lv.3 con le Medaglie (+15% di produzione a livello). */
export const DUDU_LEVELS = { max: 3, prodPerLevel: 0.15, costs: [3, 6] };
export const duduLevelCost = (level) => DUDU_LEVELS.costs[level - 1] ?? null;

/**
 * Premi di fine Stagione (v5.56.0): la prima volta che chiudi una Stagione. Armadio (`reqCapoSeason` in
 * AvatarCatalog), vernice della Jeep (`requiresCapoSeason` in MoneySinkCatalog) e coppa sulla Bacheca della
 * Serra nella Sala del Trono.
 */
export const CAPO_SEASON_REWARDS = {
  1: { icon: '🧥', text: 'Completo da Capo nell’Armadio' },
  2: { icon: '🚙', text: 'vernice Verde Serra per la Jeep' },
  3: { icon: '🕶️', text: 'Occhiali da Capo nell’Armadio' },
  4: { icon: '🌿', text: 'Aura della Serra nell’Armadio' },
  5: { icon: '👑', text: 'Corona della Serra nell’Armadio' },
};

/**
 * Quota della settimana (v5.52.0): segue la squadra. bestDaily = piante al giorno dei Dudu se
 * fossero tutti al loro lavoro preferito (bonus di Dudu Uno e dei Dudu rari compresi). La quota
 * chiede il 90% di quella cifra, +2% a settimana fino al 102% (+1,5% a Mandato): all'inizio basta
 * mettere i Dudu al loro lavoro, poi serve anche farsi vedere in serra. Non cresce più all'infinito
 * con le settimane (prima la parte fissa saliva di 25 piante a settimana senza tetto).
 */
export const CAPO_QUOTA = { min: 70, share: 0.9, weekStep: 0.02, shareMax: 1.02, mandateStep: 0.015 };
export function capoWeekQuota(weekIndex = 0, mandate = 1, bestDaily = 0) {
  const q = CAPO_QUOTA;
  const m = Math.max(0, mandate - 1);
  const share = Math.min(q.shareMax, q.share + q.weekStep * Math.max(0, weekIndex)) + q.mandateStep * m;
  return Math.round(Math.max(q.min, 7 * bestDaily * share));
}

/** Utili della Serra (euro base, poi scalati) per una settimana in quota. */
export const CAPO_WEEK_PROFIT = 4000;
/** v5.57.0: gli utili crescono con la squadra (+8% a ogni Dudu oltre il primo) e con i Mandati (come i capitoli). */
export const CAPO_WEEK_PROFIT_PER_DUDU = 0.08;
export const CAPO_WEEK_MEDALS = 2;
/** Paga in più da Capo per un giorno in ufficio (euro base, poi scalati). */
export const CAPO_OFFICE_PAY = 300;

// --- Stagioni e capitoli ---------------------------------------------------------
// I requisiti leggono i contatori della Stagione in corso (`capo.season` stats) o lo stato.

export const CAPO_SEASONS = [
  {
    id: 1,
    icon: '🌱',
    name: 'Primavera',
    intro: 'Il primo giorno da Capo. Il Consiglio guarda tutto, Dudu sorride a tutti e il Berò ha già un piano: lavorare il meno possibile senza farsi beccare.',
    chapters: [
      {
        num: 1,
        icon: '🏢',
        name: 'Il primo giorno da Capo',
        story: 'Ufficio nuovo, poltrona nuova, nessuna voglia nuova. Fatti vedere una volta in ufficio e dai il primo ordine a Dudu.',
        rewardEuro: 5000,
        medals: 1,
        reqs: [
          { key: 'office', label: 'Vai in ufficio {n} volta', need: 1, hint: '☀️ Al risveglio · Routine del mattino › Vai in ufficio' },
          { key: 'assign', label: 'Dai {n} lavoro a Dudu dall’app Serra', need: 1, hint: '📱 Serra › scegli il lavoro di un Dudu' },
        ],
      },
      {
        num: 2,
        icon: '👋',
        name: 'Il trucco dell’orario',
        story: 'Il trucco del Berò: farsi vedere solo quando passa il Consiglio. Dudu ti manda l’orario (più o meno).',
        rewardEuro: 8000,
        medals: 2,
        hireFree: true,
        reqs: [
          { key: 'windowHits', label: 'Fatti vedere {n} volta quando passa il Consiglio', need: 1, hint: '📱 Serra › “Il Consiglio passa…” · poi 🚙 Garage › Vai al Maffucci in quell’orario (il giorno in ufficio non conta)' },
          { key: 'homeDays', label: 'Resta a casa {n} giorni da Capo', need: 2, hint: '☀️ Al risveglio › Resta a casa (il Capo è “in riunione”)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimana in quota', need: 1, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 3,
        icon: '👑',
        name: 'La Reggia del Berò',
        story: 'Un Capo non può vivere in una casa normale. La casa diventa una Reggia, e c’è anche un trono. Intanto in serra arrivano altri Dudu.',
        rewardEuro: 12000,
        medals: 2,
        reqs: [
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 3, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'throne', label: 'Siediti sul trono {n} volta', need: 1, hint: '👑 Sala del Trono (dalla Cucina, portone d’oro)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 2, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 4,
        icon: '📵',
        name: 'Il Capo è in riunione',
        story: 'Più stai a casa, più sale il Sospetto. Più ti presenti al momento giusto, più scende. È un’arte.',
        rewardEuro: 16000,
        medals: 3,
        reqs: [
          { key: 'homeDays', label: 'Resta a casa {n} giorni da Capo', need: 6, hint: '☀️ Al risveglio › Resta a casa (il Capo è “in riunione”)' },
          { key: 'windowHits', label: 'Fatti vedere {n} volte quando passa il Consiglio', need: 3, hint: '📱 Serra › “Il Consiglio passa…” · poi 🚙 Garage › Vai al Maffucci' },
          { key: 'weeksCalm', label: 'Chiudi {n} settimana con il Consiglio tranquillo', need: 1, hint: '👁️ Tieni basso il Sospetto entro la Domenica' },
        ],
      },
      {
        num: 5,
        icon: '🌷',
        name: 'Fine della Primavera',
        story: 'La serra fiorisce, i Dudu crescono di numero e il Berò si presenta sempre meno. Il Consiglio, incredibilmente, è contento.',
        rewardEuro: 25000,
        medals: 4,
        reqs: [
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 3, hint: '📱 Serra › la quota si chiude la Domenica sera' },
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 5, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 600, hint: '📱 Serra › i Dudu lavorano da soli ogni giorno' },
        ],
      },
    ],
  },
  {
    id: 2,
    icon: '☀️',
    name: 'Estate',
    intro: 'Caldo, turisti e la Fiera dei Fiori. Il Consiglio ha capito che qualcosa non torna e manda l’Ispettore. Il Berò risponde con il suo Mazzo delle Scuse.',
    chapters: [
      {
        num: 1,
        icon: '🍷',
        name: 'La Sala dei Banchetti',
        story: 'La Reggia si allarga: dopo la Sala del Trono c’è una sala intera per mangiare e dormire. In fondo alla sala c’è un cabinato d’oro tutto per il Capo: il Dice del Re.',
        rewardEuro: 15000,
        medals: 2,
        reqs: [
          { key: 'banquet', label: 'Entra nella Sala dei Banchetti', need: 1, hint: '👑 Ala Reale › dalla Sala del Trono, porta a Est' },
          { key: 'dice', label: 'Fai {n} giocate al Dice del Re', need: 5, hint: '🎲 Sala dei Banchetti › cabinato d’oro del Dice del Re' },
        ],
      },
      {
        num: 2,
        icon: '🕵️',
        name: 'L’Ispettore del Consiglio',
        story: 'Quando il Sospetto sale troppo, l’Ispettore arriva alla Reggia senza avvisare. Il Berò ha pronta la Scrivania dell’Alibi: un PC pieno di fogli Excel.',
        rewardEuro: 20000,
        medals: 3,
        reqs: [
          { key: 'inspectorEscapes', label: 'Fatti trovare {n} volta alla Scrivania dell’Alibi', need: 1, hint: '🕵️ L’Ispettore arriva a casa (non al Maffucci, non di notte): corri alla Scrivania nella Sala del Trono' },
          { key: 'windowHits', label: 'Fatti vedere {n} volte quando passa il Consiglio', need: 2, hint: '📱 Serra › “Il Consiglio passa…” · poi 🚙 Garage › Vai al Maffucci' },
        ],
      },
      {
        num: 3,
        icon: '🃏',
        name: 'Il Mazzo delle Scuse',
        story: 'La Domenica il Consiglio fa domande. Il Berò ha una scusa per tutto: basta giocarla al momento giusto.',
        rewardEuro: 25000,
        medals: 3,
        cardReward: 'formazione',
        reqs: [
          { key: 'councilWins', label: 'Rispondi bene a {n} domande del Consiglio', need: 2, hint: '🃏 Domenica sera › Consiglio della settimana (app 🌿 Serra)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimana in quota', need: 1, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 4,
        icon: '🌻',
        name: 'La Fiera dei Fiori',
        story: 'Alla Fiera dei Fiori servono piante, tante piante. I Dudu lavorano, il Berò passa le serate al Dice del Re: “è per finanziare lo stand”.',
        rewardEuro: 32000,
        medals: 4,
        reqs: [
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 900, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 7, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'diceWins', label: 'Vinci {n} giocate al Dice del Re', need: 3, hint: '🎲 Dice del Re › più grande la parte verde, più facile vincere (ma paga meno)' },
        ],
      },
      {
        num: 5,
        icon: '🏆',
        name: 'Re dell’Estate',
        story: 'Fine dell’Estate. Il Consiglio ha fatto mille domande e il Berò ha avuto mille risposte. La serra non è mai stata così bella.',
        rewardEuro: 45000,
        medals: 5,
        reqs: [
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 3, hint: '📱 Serra › la quota si chiude la Domenica sera' },
          { key: 'councilsClean', label: 'Vinci {n} Consiglio rispondendo bene a tutte le domande', need: 1, hint: '🃏 Consiglio della settimana › 3 domande su 3' },
          { key: 'inspectorEscapes', label: 'Fatti trovare {n} volte alla Scrivania dell’Alibi', need: 3, hint: '🕵️ Quando arriva l’Ispettore corri alla Scrivania nella Sala del Trono' },
        ],
      },
    ],
  },
  {
    id: 3,
    icon: '🍂',
    name: 'Autunno',
    intro: 'Il raccolto grosso. Il Consiglio non si fida più dei fogli Excel e l’Ispettore passa sempre più spesso. Il Berò risponde a modo suo: apre il Banco del Re e da Capo gioca solo alle versioni Reali.',
    chapters: [
      {
        num: 1,
        icon: '🌿',
        name: 'Il Giardino d’Inverno',
        story: 'Dalla Sala dei Banchetti si passa a una serra tutta per il Berò: vetri, fontana e un’amaca. Accanto al Dice si accende un altro cabinato: il Limbo del Re.',
        rewardEuro: 20000,
        medals: 3,
        reqs: [
          { key: 'garden', label: 'Entra nel Giardino d’Inverno', need: 1, hint: '👑 Ala Reale › Sala dei Banchetti, varco a Nord' },
          { key: 'limbo', label: 'Fai {n} giocate al Limbo del Re', need: 5, hint: '🚀 Sala dei Banchetti › cabinato d’oro del Limbo del Re' },
        ],
      },
      {
        num: 2,
        icon: '♠️',
        name: 'Il Banco del Re',
        story: 'Alla Reggia arrivano ospiti con il portafoglio pieno. Il Berò si mette dall’altra parte del tavolo: stavolta il banco è lui.',
        rewardEuro: 26000,
        medals: 3,
        reqs: [
          { key: 'kingBank', label: 'Fai il banco per {n} mani', need: 3, hint: '♠️ Sala dei Banchetti › Banco del Re' },
          { key: 'weeksOk', label: 'Chiudi {n} settimana in quota', need: 1, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 3,
        icon: '👑',
        name: 'I Giochi Reali',
        story: 'Slot, Roulette, Aviator e Poker: da Capo le macchine di sempre diventano Reali, con una puntata che solo un Re si può permettere.',
        rewardEuro: 32000,
        medals: 4,
        cardReward: 'dudu_formazione',
        reqs: [
          { key: 'royalTried', label: 'Prova {n} giochi Reali', need: 4, hint: '👑 Slot, Roulette, Aviator e Poker di sempre: da Capo si aprono nella versione Reale' },
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 1200, hint: '📱 Serra › più Dudu, più piante' },
        ],
      },
      {
        num: 4,
        icon: '🕵️',
        name: 'La Prima Ispezione Vera',
        story: 'L’Ispettore ha preso l’abitudine: passa alla Reggia, guarda dentro, prende appunti. Il Berò tiene la Scrivania dell’Alibi sempre accesa e, tra un’ispezione e l’altra, punta in alto al Limbo.',
        rewardEuro: 40000,
        medals: 4,
        reqs: [
          { key: 'limboHigh', label: 'Vinci {n} volte al Limbo puntando almeno ×3', need: 2, hint: '🚀 Limbo del Re › obiettivo ×3 o più' },
          { key: 'inspectorEscapes', label: 'Fatti trovare {n} volte alla Scrivania dell’Alibi', need: 2, hint: '🕵️ Quando arriva l’Ispettore corri alla Scrivania nella Sala del Trono' },
          { key: 'councilWins', label: 'Rispondi bene a {n} domande del Consiglio', need: 3, hint: '🃏 Domenica sera › Consiglio della settimana (app 🌿 Serra)' },
        ],
      },
      {
        num: 5,
        icon: '🎃',
        name: 'Il Raccolto Grosso',
        story: 'Le serre sono piene fino al tetto. Il Consiglio conta le piante tre volte e non trova niente da dire. Il Berò, dall’amaca, approva.',
        rewardEuro: 55000,
        medals: 5,
        reqs: [
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 2000, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 9, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 3, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
    ],
  },
  {
    id: 4,
    icon: '❄️',
    name: 'Inverno',
    intro: 'Le serre al freddo, la bolletta della serra alle stelle e i gerani che non vogliono saperne di fiorire. Il Berò risponde come sa: impila bancali, racconta frottole al Consiglio e apre la Corte agli amici.',
    chapters: [
      {
        num: 1,
        icon: '🚜',
        name: 'La Torre di Bancali',
        story: 'Nel Giardino d’Inverno arrivano i bancali della serra. Il Berò scopre che impilarli con il mini-muletto è molto più divertente che usarli.',
        rewardEuro: 60000,
        medals: 4,
        reqs: [
          { key: 'tower', label: 'Fai {n} partite alla Torre di Bancali', need: 3, hint: '🚜 Giardino d’Inverno › bancali vicino alla porta del Garage' },
          { key: 'towerHigh', label: 'Incassa {n} torre da almeno 6 piani', need: 1, hint: '🚜 Torre di Bancali › arriva al 6° piano e incassa' },
        ],
      },
      {
        num: 2,
        icon: '🔢',
        name: 'Il Keno della Serra',
        story: 'I consiglieri vengono a cena nella Sala dei Banchetti e trovano il terzo cabinato d’oro: 40 vasi, ne escono 10. Il Berò spiega che è “statistica agraria”.',
        rewardEuro: 70000,
        medals: 4,
        cardReward: 'verbale_perso',
        reqs: [
          { key: 'keno', label: 'Fai {n} giocate al Keno della Serra', need: 5, hint: '🔢 Sala dei Banchetti › cabinato d’oro del Keno della Serra' },
          { key: 'kenoBig', label: 'Prendi almeno 5 vasi in {n} giocata di Keno', need: 1, hint: '🔢 Keno della Serra › scegli tanti vasi (8-10) per avere più possibilità' },
          { key: 'councilWins', label: 'Rispondi bene a {n} domande del Consiglio', need: 3, hint: '🃏 Domenica sera › Consiglio della settimana (app 🌿 Serra)' },
        ],
      },
      {
        num: 3,
        icon: '🎩',
        name: 'La Corte Aperta',
        story: 'Il Berò apre il portone d’oro agli amici: chi passa entra come ospite, si fa la foto sul trono e si siede al Banco del Re. Le commissioni le incassa il Re.',
        rewardEuro: 80000,
        medals: 5,
        reqs: [
          { key: 'court', label: 'Apri la Corte in {n} giorni diversi', need: 2, hint: '📱 Serra › 👑 Apri la Corte' },
          { key: 'stakeWins', label: 'Vinci {n} volte ai giochi del Capo (Dice, Limbo, Keno)', need: 5, hint: '👑 Sala dei Banchetti › i 3 cabinati d’oro' },
          { key: 'kingBank', label: 'Fai il banco per {n} mani', need: 3, hint: '♠️ Sala dei Banchetti › Banco del Re' },
        ],
      },
      {
        num: 4,
        icon: '🥀',
        name: 'Lo Sciopero dei Gerani',
        story: 'Fa freddo, i gerani non fioriscono e il Consiglio vuole un colpevole. Il Berò ha già pronta la scusa giusta, e anche quella dopo.',
        rewardEuro: 90000,
        medals: 5,
        cardReward: 'sciopero_gerani',
        reqs: [
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 1500, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'inspectorEscapes', label: 'Fatti trovare {n} volte alla Scrivania dell’Alibi', need: 2, hint: '🕵️ Quando arriva l’Ispettore corri alla Scrivania nella Sala del Trono' },
          { key: 'stakeWins', label: 'Vinci {n} volte ai giochi del Capo (Dice, Limbo, Keno)', need: 8, hint: '👑 Sala dei Banchetti › i 3 cabinati d’oro' },
        ],
      },
      {
        num: 5,
        icon: '🎄',
        name: 'Il Natale del Re',
        story: 'Le serre sono calde, la Reggia è piena di luci e i Dudu cantano. Il Consiglio, per una volta, fa i complimenti al Capo. Il Berò li ringrazia dall’amaca.',
        rewardEuro: 120000,
        medals: 6,
        reqs: [
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 2500, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 10, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 3, hint: '📱 Serra › la quota si chiude la Domenica sera' },
          { key: 'towerHigh', label: 'Incassa {n} torri da almeno 6 piani', need: 3, hint: '🚜 Torre di Bancali › arriva al 6° piano e incassa' },
        ],
      },
    ],
  },
  {
    id: 5,
    icon: '👑',
    name: 'Stagione d’Oro',
    intro: 'Il Berò ha un piano: comprare il Maffucci. Non per lavorarci, ovviamente, ma per riempirlo di Dudu e governarlo dal trono di casa. Il Consiglio ride. Per ora.',
    // v5.101.0: testi diversi a seconda del Mandato (I = verso Capo della Serra, II = verso Il Maffucci, III+ = da padrone).
    introByMandate: [
      'Il Capo della Serra va in pensione e il Consiglio cerca chi prenderà il suo posto. Il Berò, Capo Operaio, si candida: sopra il Capo della Serra c’è solo Il Maffucci.',
      null,
      'Il Maffucci adesso è del Berò, ma il Consiglio d’Amministrazione vuole vedere che rende ancora. Il Berò risponde dall’amaca: altre serre, altri Dudu.',
    ],
    chapters: [
      {
        num: 1,
        icon: '💼',
        name: 'L’Offerta al Consiglio',
        story: 'Il Berò si presenta al Consiglio con una cartellina vuota e un sorriso pieno: “Vi compro la serra.” Prima però deve dimostrare che la serra rende.',
        byMandate: [{name: "La Candidatura",story: "Il Berò si candida a Capo della Serra con una cartellina vuota e un sorriso pieno. Prima però deve dimostrare che sotto di lui la serra rende."},null,{name: "I Conti del Padrone",story: "Il Maffucci adesso sei tu, ma il Consiglio d’Amministrazione vuole vedere i conti. Il Berò arriva con una cartellina vuota e un sorriso pieno."}],
        rewardEuro: 140000,
        medals: 8,
        hireFree: true,
        reqs: [
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 2500, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'councilWins', label: 'Rispondi bene a {n} domande del Consiglio', need: 3, hint: '🃏 Domenica sera › Consiglio della settimana (app 🌿 Serra)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimana in quota', need: 1, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 2,
        icon: '🏦',
        name: 'Il Prestito del Banco',
        story: 'Servono soldi, tanti. Il Berò apre il Banco del Re tutte le sere e passa le notti ai cabinati d’oro: ogni vincita è un mattone del Maffucci.',
        byMandate: [{name: "Le Cene del Consiglio",story: "Per convincere il Consiglio servono cene, regali e belle figure. Il Berò apre il Banco del Re tutte le sere: ogni vincita è una cena pagata ai consiglieri."},null,{story: "Per allargare il Maffucci servono soldi, tanti. Il Berò apre il Banco del Re tutte le sere: ogni vincita è una serra nuova."}],
        rewardEuro: 160000,
        medals: 8,
        hireFree: true,
        reqs: [
          { key: 'kingBank', label: 'Fai il banco per {n} mani', need: 5, hint: '♠️ Sala dei Banchetti › Banco del Re' },
          { key: 'kenoBig', label: 'Prendi almeno 5 vasi in {n} giocate di Keno', need: 2, hint: '🔢 Keno della Serra › scegli tanti vasi (8-10)' },
          { key: 'towerHigh', label: 'Incassa {n} torri da almeno 6 piani', need: 2, hint: '🚜 Giardino d’Inverno › Torre di Bancali' },
        ],
      },
      {
        num: 3,
        icon: '🕵️',
        name: 'L’Ultima Ispezione',
        story: 'Il Consiglio manda l’Ispettore per l’ultima volta: se trova il Berò a dormire, addio Maffucci. Il Berò dorme lo stesso, ma con un occhio aperto.',
        byMandate: [{story: "Prima della nomina il Consiglio manda l’Ispettore un’ultima volta: se trova il Capo Operaio a dormire, addio promozione. Il Berò dorme lo stesso, ma con un occhio aperto."},null,{story: "Anche il padrone ha chi lo controlla: arriva l’Ispettore della Regione. Il Berò dorme lo stesso, ma con un occhio aperto."}],
        rewardEuro: 180000,
        medals: 10,
        hireFree: true,
        cardReward: 'neve_liberty',
        reqs: [
          { key: 'inspectorEscapes', label: 'Fatti trovare {n} volte alla Scrivania dell’Alibi', need: 3, hint: '🕵️ Quando arriva l’Ispettore corri alla Scrivania nella Sala del Trono' },
          { key: 'diceWins', label: 'Vinci {n} giocate al Dice del Re', need: 5, hint: '🎲 Sala dei Banchetti › Dice del Re' },
          { key: 'limboHigh', label: 'Vinci {n} volte al Limbo puntando almeno ×3', need: 3, hint: '🚀 Limbo del Re › obiettivo ×3 o più' },
        ],
      },
      {
        num: 4,
        icon: '🖋️',
        name: 'La Firma',
        story: 'Il Consiglio, sfinito, accetta. Manca solo la firma: il Berò la mette con la penna d’oro, seduto sul trono, mentre i Dudu applaudono dal parcheggio.',
        byMandate: [{story: "Il Consiglio, sfinito, prepara la nomina a Capo della Serra. Manca solo la firma: il Berò la mette con la penna d’oro, seduto sul trono, mentre i Dudu applaudono dal parcheggio."},null,{story: "Il contratto per le serre nuove è pronto: il Berò lo firma con la penna d’oro, seduto sul trono, mentre i Dudu applaudono dal parcheggio."}],
        rewardEuro: 220000,
        medals: 10,
        hireFree: true,
        cardReward: 'spese_natale',
        reqs: [
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 16, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'production', label: 'Produci {n} piante in questa Stagione', need: 3000, hint: '📱 Serra › più Dudu, più piante' },
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 2, hint: '📱 Serra › la quota si chiude la Domenica sera' },
        ],
      },
      {
        num: 5,
        icon: '🌿',
        name: 'La Serra dei Dudu',
        story: 'Venti Dudu in serra, nessun altro. Il Maffucci è del Berò, il Berò è sul trono di casa e la serra va avanti da sola. Il sogno di una vita.',
        byMandate: [{story: "Venti Dudu in serra, nessun altro. Il Berò è il nuovo Capo della Serra: sopra di lui c’è solo Il Maffucci. Per ora."},{story: "Venti Dudu in serra, nessun altro. Il Maffucci è del Berò: da oggi Il Maffucci è lui, sul trono di casa, e la serra va avanti da sola. Il sogno di una vita."},{story: "Altre serre, altri Dudu, sempre nessun altro. Il Maffucci cresce da solo e il suo padrone non si alza dall’amaca."}],
        rewardEuro: 300000,
        medals: 12,
        finale: true,
        reqs: [
          { key: 'dudus', label: 'Abbi {n} Dudu in serra', need: 20, hint: '📱 Serra › Assumi un Dudu (Medaglie del Consiglio)' },
          { key: 'weeksOk', label: 'Chiudi {n} settimane in quota', need: 3, hint: '📱 Serra › la quota si chiude la Domenica sera' },
          { key: 'sign', label: 'Siediti sul trono a firmare', need: 1, hint: '👑 Sala del Trono › siediti sul trono (conta anche se oggi ti eri già seduto)' },
        ],
      },
    ],
  },
];

// === MANDATI (v5.50.0) ===
// Finita la Stagione d'Oro si chiude il Mandato. Il Mandato dopo si apre salendo di un grado di
// Ascensione: si rifanno le 5 Stagioni con richieste e premi più alti e arriva un Dudu raro.
export const CAPO_NEXT_SEASON_TEXT = '👑 Hai chiuso il Mandato: il prossimo si apre da solo, con richieste e premi più alti.';

/**
 * Gerarchia della serra (v5.101.0): Berò < Capo Operaio < Capo della Serra < Il Maffucci.
 * A fine arco del Maffucci si è Capo Operaio; ogni Mandato chiuso è un gradino, fino a Il Maffucci (il padrone).
 */
/** v5.117.0: Influenza 👔 = risorsa dell'Impero del Maffucci (docs/impero-del-maffucci.md), data dalle Stagioni chiuse da Il Maffucci. */
export const EMPIRE_INFLUENCE = { season: 1, gold: 3 };

export const CAPO_RANKS = [
  { rank: 1, id: 'operaio', icon: '👷', name: 'Capo Operaio', label: 'CAPO OPERAIO' },
  { rank: 2, id: 'serra', icon: '🌿', name: 'Capo della Serra', label: 'CAPO DELLA SERRA' },
  { rank: 3, id: 'maffucci', icon: '👑', name: 'Il Maffucci', label: 'IL MAFFUCCI' },
];
/** Gradino dai Mandati chiusi (0 = Capo Operaio, 1 = Capo della Serra, 2+ = Il Maffucci). */
export function capoRankFor(mandatesClosed = 0) {
  return CAPO_RANKS[Math.max(0, Math.min(CAPO_RANKS.length - 1, Math.floor(mandatesClosed) || 0))];
}
/** Vincita da cui Dice, Limbo e Keno danno la Scusa rara del giorno (v5.51.0). */
export const CAPO_STAKE_CARD_MULT = 10;
export const RARE_DUDUS = [
  { id: 'gold', icon: '✨', name: 'Dudu d’Oro' },
  { id: 'chrome', icon: '🪩', name: 'Dudu Cromato' },
  { id: 'diamond', icon: '💎', name: 'Dudu di Diamante' },
  { id: 'rainbow', icon: '🌈', name: 'Dudu Arcobaleno' },
  { id: 'cosmic', icon: '🌌', name: 'Dudu Cosmico' },
];
/** Il Dudu raro del Mandato n (dal II in poi): dopo il quinto ricominciano, con il numero. */
export function rareDuduFor(mandate) {
  const i = Math.max(0, mandate - 2);
  const base = RARE_DUDUS[i % RARE_DUDUS.length];
  const round = Math.floor(i / RARE_DUDUS.length);
  return { ...base, name: round ? `${base.name} ${round + 1}` : base.name };
}
/** Ogni Dudu raro: +10% alla produzione di tutta la serra. */
export const RARE_DUDU_PROD = 0.1;
/** Richieste dei capitoli e premi nei Mandati dopo il primo. */
export const mandateNeedScale = (mandate = 1) => 1 + 0.25 * Math.max(0, mandate - 1);
export const mandateRewardScale = (mandate = 1) => 1 + 0.5 * Math.max(0, mandate - 1);
/** Chiavi che non crescono col Mandato: azioni da fare una volta, settimane e numero di Dudu (max 20). */
export const MANDATE_FIXED_KEYS = ['dudus', 'weeksOk', 'garden', 'throne', 'banquet', 'court', 'sign', 'royalTried'];

/** Stagione; con `mandate` i testi dei capitoli e l'intro seguono il Mandato (`byMandate`, `introByMandate`). */
export function getCapoSeason(id = 1, mandate = 0) {
  const s = CAPO_SEASONS.find((x) => x.id === id) || null;
  if (!s || !mandate) return s;
  const i = Math.min(2, Math.max(1, mandate) - 1);
  const hasText = s.introByMandate || s.chapters.some((ch) => ch.byMandate);
  if (!hasText) return s;
  return {
    ...s,
    intro: s.introByMandate?.[i] || s.intro,
    chapters: s.chapters.map((ch) => (ch.byMandate?.[i] ? { ...ch, ...ch.byMandate[i] } : ch)),
  };
}

/** Frasi dei Dudu quando ci parli (la prima è per Dudu Uno). */
export const DUDU_LINES = [
  'Capo! Tranquillo, qui ci penso io. Tu vai pure a casa.',
  'Oggi ho annaffiato tutta la fila 3. Bellissima, guarda!',
  'Mi piace lavorare in serra. C’è il sole, si sta bene.',
  'Berò, quando vieni porti i cornetti? Quelli col cioccolato.',
  'Il Consiglio chiede sempre di te. Io dico che eri appena uscito.',
  'Ciao Capo! Siamo tanti Dudu adesso, eh? Che bello!',
  'Il muletto oggi va benissimo. Lo guido io, non ti preoccupare.',
];
export const DUDU_ONE_LINES = [
  'Fratello! Lo sapevo che ti facevano Capo. Adesso ci divertiamo!',
  'Tu stai a casa, io lavoro. Mi piace così, davvero!',
  'Ho detto agli altri Dudu di lavorare bene: il Capo è simpatico.',
];

// === FASE 2 (v5.47.0): Ispettore, Direttore dell'INPS, Mazzo delle Scuse ===

/** Ispettore del Consiglio: arriva alla Reggia quando il Sospetto è alto. */
export const CAPO_INSPECTOR = {
  minSuspicion: 60,
  seconds: 14,
  chancePerSec: 0.01,
  questChancePerSec: 0.2,
  // Con il capitolo che lo chiede arriva comunque, anche col Consiglio tranquillo (v5.52.0).
  questMinSuspicion: 0,
  escapeSuspicion: -15,
  caughtSuspicion: 12,
  fine: 400,
  escapeRadius: 1.4,
  lines: [
    'Buongiorno Capo. Passavo di qui… per caso.',
    'Il Consiglio vuole sapere cosa fa il Capo tutto il giorno.',
    'Ho solo due domande. Forse tre. Forse dieci.',
  ],
};
/** Scrivania dell'Alibi (coordinate mondo, Sala del Trono). */
export const ALIBI_DESK = { x: 12.3, z: 7.6 };

/** Da Capo la visita fiscale la fa di persona il Direttore dell'INPS. */
export const INPS_DIRECTOR = {
  banner: '🏛️ IL DIRETTORE DELL’INPS IN PERSONA! CORRI A LETTO IN CAMERA!',
  arrive: '🏛️ Arriva il DIRETTORE DELL’INPS in persona: “Un capo del Maffucci in malattia? Voglio vedere con i miei occhi.” Corri a LETTO entro 13s!',
  survive: '🛏️ Il Direttore dell’INPS ti trova sotto le coperte: “Mi scusi Capo, non volevo disturbare.”',
  fail: '🏛️ Il Direttore dell’INPS ti becca in piedi: “Capo, la malattia si fa a letto.” Multa salata!',
  bonus: 300,
  fine: 200,
};

export const EXCUSE_TYPES = {
  absence: { icon: '🕳️', name: 'Assenza' },
  production: { icon: '🌿', name: 'Produzione' },
  expenses: { icon: '💶', name: 'Spese' },
  delays: { icon: '⏰', name: 'Ritardi' },
};

export const EXCUSE_FAMILIES = {
  fake: { icon: '💼', name: 'Lavoro finto' },
  serra: { icon: '🪴', name: 'Serra' },
  mezzi: { icon: '🛵', name: 'Mezzi' },
  buro: { icon: '📎', name: 'Burocrazia' },
  dudu: { icon: '🧑‍🌾', name: 'Dudu' },
  family: { icon: '👨‍👩‍👦', name: 'Famiglia' },
};

/** Le carte Scusa: tipo, famiglia e forza al livello 1. */
export const EXCUSE_CARDS = {
  riunione_fornitore: { name: 'Riunione col fornitore', type: 'absence', family: 'fake', power: 4 },
  formazione: { name: 'Formazione obbligatoria online', type: 'absence', family: 'fake', power: 5 },
  serra4: { name: 'Ero in serra 4, non mi avete visto', type: 'absence', family: 'serra', power: 4 },
  gerani: { name: 'Stavo contando i gerani', type: 'production', family: 'serra', power: 3 },
  grandine: { name: 'È grandinato sulle serre', type: 'expenses', family: 'serra', power: 5 },
  liberty: { name: 'Il Liberty non parte', type: 'delays', family: 'mezzi', power: 4 },
  jeep_meccanico: { name: 'La Jeep dal meccanico', type: 'delays', family: 'mezzi', power: 5 },
  benzina_ip: { name: 'Ero da Marika all’IP', type: 'delays', family: 'mezzi', power: 3 },
  commercialista: { name: 'Visita del commercialista', type: 'expenses', family: 'buro', power: 4 },
  pec: { name: 'La PEC non è arrivata', type: 'delays', family: 'buro', power: 4 },
  fattura: { name: 'La fattura è in arrivo', type: 'expenses', family: 'buro', power: 3 },
  dudu_tutto: { name: 'Dudu ha fatto tutto lui', type: 'production', family: 'dudu', power: 5 },
  dudu_formazione: { name: 'Stavo formando i nuovi Dudu', type: 'production', family: 'dudu', power: 4 },
  dudu_pausa: { name: 'I Dudu erano in pausa', type: 'production', family: 'dudu', power: 3 },
  babbo_jeep: { name: 'Il Babbo aveva la Jeep', type: 'delays', family: 'family', power: 4 },
  nonno_benzina: { name: 'Ho portato il nonno a fare benzina', type: 'absence', family: 'family', power: 3 },
  // Rare (v5.49.0): dai capitoli e, dalla v5.51.0, dalla prima vincita del giorno da ×CAPO_STAKE_CARD_MULT in su
// a Dice, Limbo o Keno del Capo. Mai in vendita.
  sciopero_gerani: { name: 'Lo sciopero dei gerani', type: 'production', family: 'serra', power: 6, rare: true },
  verbale_perso: { name: 'Il verbale si è perso in posta', type: 'absence', family: 'buro', power: 6, rare: true },
  neve_liberty: { name: 'La neve sulla Liberty', type: 'delays', family: 'mezzi', power: 6, rare: true },
  spese_natale: { name: 'Erano le spese di Natale', type: 'expenses', family: 'family', power: 6, rare: true },
};
export const EXCUSE_RARE = Object.keys(EXCUSE_CARDS).filter((id) => EXCUSE_CARDS[id].rare);
export const EXCUSE_START_DECK = ['riunione_fornitore', 'serra4', 'gerani', 'liberty', 'commercialista', 'pec', 'dudu_tutto', 'nonno_benzina'];
export const EXCUSE_MAX_LEVEL = 3;
/** Carte in mano al Consiglio: 6, così ogni domanda può averne 2 (v5.52.0, prima 5). */
export const EXCUSE_HAND = 6;
/** Forza di una carta: +35% a livello. */
export function excusePower(id, level = 1) {
  const c = EXCUSE_CARDS[id];
  if (!c) return 0;
  return Math.round(c.power * (1 + 0.35 * (Math.max(1, level) - 1)) * 10) / 10;
}
export const excuseUpgradeCost = (level) => 2 * Math.max(1, level);
export const EXCUSE_NEW_CARD_COST = 3;

/**
 * Valore di 1 o 2 carte contro una domanda: tipo giusto = forza piena, sbagliato = metà;
 * 2 carte della stessa famiglia = combo ×1,5.
 */
export function excuseValue(cards, questionType) {
  const list = cards.filter((c) => EXCUSE_CARDS[c.id]).slice(0, 2);
  let v = list.reduce((s, c) => s + excusePower(c.id, c.level) * (EXCUSE_CARDS[c.id].type === questionType ? 1 : 0.5), 0);
  const combo = list.length === 2 && EXCUSE_CARDS[list[0].id].family === EXCUSE_CARDS[list[1].id].family;
  if (combo) v *= 1.5;
  return { value: Math.round(v * 10) / 10, combo };
}

/** I tre consiglieri della Domenica (facce inventate). */
export const COUNCIL_MEMBERS = [
  { id: 'anziano', icon: '👴', name: 'Il Consigliere Anziano' },
  { id: 'conti', icon: '👩‍💼', name: 'La Consigliera dei Conti' },
  { id: 'puntuale', icon: '🧑‍💼', name: 'Il Consigliere Puntuale' },
];
export const COUNCIL_QUESTIONS = {
  absence: ['Capo, martedì mattina dov’era?', 'In ufficio la sua poltrona era fredda. Come mai?', 'La segretaria dice di non averla vista da giorni.'],
  production: ['Mancano piante sulla fila 7. Ci spiega?', 'La quota è stata fatta… da chi, esattamente?', 'Perché i gerani sono ancora tutti in vaso?'],
  expenses: ['Cos’è questa spesa da 400 € alla voce “varie”?', 'Chi ha comprato tre poltrone massaggianti?', 'Perché la bolletta della serra è raddoppiata?'],
  delays: ['Alle 11 la serra era ancora chiusa. Perché?', 'Il camion dei vasi ha aspettato due ore.', 'La riunione delle 9 è iniziata alle 12.'],
};
/**
 * Forza delle domande: cresce con le settimane (fino a +3) e con il Sospetto. v5.52.0: più piano
 * di prima (4 + fino a 4 + Sospetto/30): dopo poche settimane 3 domande su 3 erano impossibili.
 */
export function councilQuestionPower(weekIndex = 0, suspicion = 20, random = Math.random) {
  const base = 3.5 + Math.min(3, weekIndex * 0.25) + suspicion / 40;
  return Math.max(3, Math.round((base + (random() * 2 - 1)) * 2) / 2);
}
export const COUNCIL_RESULT = {
  winSuspicion: -8,
  loseSuspicion: 6,
  winMedals: 1,
  cleanMedals: 2,
  skippedSuspicion: 10,
};

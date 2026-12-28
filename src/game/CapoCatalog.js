// === IL CAPO CHE NON C'È (v5.46.0, contenuto DEV) ===
// Dopo il capitolo m5 del Maffucci il Berò è il Capo della Serra. L'Ex Capo è stato licenziato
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
  slow_precise: { icon: '🐢', name: 'Lento ma preciso', desc: 'Va piano, ma non sbaglia mai un vaso.', prod: 9 },
  forklift_king: { icon: '🚜', name: 'Re del muletto', desc: 'Sui bancali vale doppio.', prod: 9, bestTask: 'pallets' },
  sleepy: { icon: '😴', name: 'Dormiglione', desc: 'Produce poco, ma dorme benissimo. Il Berò lo stima tantissimo.', prod: 6 },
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
  return Math.max(2, currentCount);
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
export const CAPO_BERO_PROD = { office: 25, visit: 10 };

/** Quota della settimana: cresce con la settimana della Stagione e con il Mandato. */
export function capoWeekQuota(weekIndex = 0, mandate = 1) {
  const base = 70 + 25 * Math.max(0, weekIndex);
  return Math.round(base * (1 + 0.3 * Math.max(0, mandate - 1)));
}

/** Utili della Serra (euro base, poi scalati) per una settimana in quota. */
export const CAPO_WEEK_PROFIT = 4000;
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
        name: 'Ogni tanto si presenta',
        story: 'Il trucco del Berò: farsi vedere solo quando passa il Consiglio. Dudu ti manda l’orario (più o meno).',
        rewardEuro: 8000,
        medals: 2,
        hireFree: true,
        reqs: [
          { key: 'windowHits', label: 'Fatti vedere {n} volta quando passa il Consiglio', need: 1, hint: '📱 Serra › “Il Consiglio passa…” · poi 🚙 Garage › Vai al Maffucci' },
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
];

export const CAPO_NEXT_SEASON_TEXT = '☀️ L’Estate del Capo arriva con il prossimo aggiornamento: Ispettore del Consiglio, Mazzo delle Scuse e Pisolino Furtivo.';

export function getCapoSeason(id = 1) {
  return CAPO_SEASONS.find((s) => s.id === id) || null;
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

/**
 * 🌅 Il Risveglio (v6.9.0, dopo l'Ascensione XXX): solo dati. Sulla Luna il Berò si addormenta sotto la Terra e si
 * sveglia nel suo letto al giorno 1: era tutto un sogno. Reset totale e facoltativo; restano la memoria del Berò
 * (`dream`: Ricordi e Sala dei Sogni) e i cosmetici. Piano completo in docs/il-risveglio.md.
 */
export const DREAM_MIN_ASCENSION = 30;

/** Copia di sicurezza del salvataggio, scritta prima di ogni Risveglio. */
export const DREAM_BACKUP_KEY = 'casino_bero_dream_backup_v1';

/** Ricordi del giro: base + un tanto per grado oltre il XXX (chi ha continuato un po' non ci perde). */
export const DREAM_MEMORIES = { base: 10, perAscensionOver: 2, overMax: 10 };

export const DREAM_TITLE = { titleId: 'dream_awake', label: '🌅 Il Berò che si è svegliato' };

/** Cosa resta a ogni Risveglio (mostrato nel riepilogo; il codice è in DreamState.triggerAwakening). */
export const DREAM_KEEPS = [
  '💭 I Ricordi, i déjà‑vu e la Sala dei Sogni',
  '🏆 Obiettivi e titoli',
  '👕 Armadio: tutto quello che hai e che indossi',
  '📊 Record personali e tempo di gioco',
  '📅 Calendario e sfide del giorno, Posta letta, preferenze della Radio',
];

/** Cosa si azzera (mostrato nel riepilogo). */
export const DREAM_LOSES = [
  '💶 Saldo (si riparte con 150 €) e giorno 1',
  '🔱 Gradi, Prestigio, Talenti, Punti Patron, Leggenda, Costellazione e Gran Maestro',
  '🌿 Il Maffucci, il Capo, l’Impero, la Ribellione, la S.p.A. e la Luna',
  '🤝 NPC e amici, Ricettario, Carte, rank dei giochi',
  '🚙 Mezzi, Perk, Temi della Casa',
];

/** Frasi della Friggitora al risveglio (una a caso; dal secondo giro se ne accorge). */
export const DREAM_WAKE_LINES = [
  '«Berò! Sono le sette e mezza! Alzati, che ti chiama il Capo!»',
  '«Ma che c’hai da ridere? Hai sognato la Luna un’altra volta?»',
  '«Berò, giù dal letto! E togliti quella faccia da astronauta!»',
];

/**
 * 💭 Déjà‑vu (v6.10.0): vantaggi permanenti pagati in Ricordi. Accorciano la strada, mai quote o soldi a ciclo.
 * `costs[i]` = Ricordi del livello i+1, `values[i]` = effetto a quel livello. `start: true` = si applica all'inizio
 * di ogni giro (Risveglio), e subito se comprato nella prima settimana del giro (`DEJA_EARLY_DAYS`).
 * id mai riusati.
 */
export const DEJA_EARLY_DAYS = 7;
export const DEJA_VU = [
  { id: 'salvadanaio', icon: '💶', name: 'Salvadanaio del sogno', costs: [3, 6, 10], values: [50, 100, 200], start: true,
    text: (v) => `+${v}% di soldi di partenza a ogni giro nuovo (Risveglio, Prestigio, Ascensione)` },
  { id: 'storia', icon: '📖', name: 'Storia già vista', costs: [4, 7, 11], values: [10, 20, 30],
    text: (v) => `Giorni minimi dei capitoli −${v}%` },
  { id: 'mani', icon: '🎮', name: 'Mani che ricordano', costs: [4, 7, 11], values: [10, 20, 30], start: true,
    text: (v) => `I rank dei giochi ripartono dal ${v}% delle partite del sogno prima` },
  { id: 'chiavi', icon: '🛵', name: 'Chiavi nel cassetto', costs: [4], values: [1], start: true,
    text: () => 'Il Liberty 150S in garage dal giorno 1 di ogni giro (anche dopo Prestigio e Ascensione)' },
  { id: 'facce', icon: '🤝', name: 'Facce note', costs: [5, 8], values: [1, 2], start: true,
    text: (v) => (v > 1 ? 'Gli amici ripartono al Lv.2, già conosciuti' : 'Gli amici ripartono già conosciuti (Lv.1)') },
  { id: 'ricette', icon: '📒', name: 'Sapori già sentiti', costs: [6], values: [1], start: true,
    text: () => 'Il Ricettario ricorda i piatti scoperti nel sogno prima' },
  { id: 'carte', icon: '🃏', name: 'Carte in tasca', costs: [5, 8], values: [1, 3], start: true,
    text: (v) => (v > 1 ? 'Tieni fino a 3 copie di ogni carta (★★)' : 'Tieni una copia di ogni carta') },
  { id: 'serra', icon: '🌿', name: 'La serra la conosco', costs: [8], values: [3],
    text: (v) => `L’arco del Maffucci apre al grado ${['', 'I', 'II', 'III'][v]} invece del V` },
];
export const dejaVuById = (id) => DEJA_VU.find((d) => d.id === id) || null;

/**
 * 🌀 Sogni strani (v6.11.0): si scelgono al Risveglio e valgono per tutto il sogno dopo. Cambiano le regole fuori dai
 * minigiochi (mai le quote) e alzano i Ricordi di quel sogno: × (1 + somma dei `weight`). id mai riusati.
 */
export const DREAM_MUTATORS = [
  { id: 'babbo', icon: '👨', name: 'Il Babbo sempre in casa', text: 'Il Babbo passa tre volte più spesso e non si arrende mai, neanche dal Prestigio 4', weight: 0.25, freqMult: 3 },
  { id: 'bollette', icon: '🧾', name: 'Bollette pazze', text: 'Bollette della corrente e bollo della Jeep doppi', weight: 0.2, billMult: 2 },
  { id: 'negozio', icon: '💸', name: 'Il Negozio caro', text: 'I Power-Up del Negozio costano una volta e mezza', weight: 0.15, priceMult: 1.5 },
  { id: 'sospetto', icon: '🕵️', name: 'Sospetto a mille', text: 'Il Sospetto del Capo sale una volta e mezza', weight: 0.2, suspicionMult: 1.5 },
  { id: 'polpo', icon: '🐙', name: 'Polpo nervoso', text: 'Il PolpoCoin si muove una volta e mezza', weight: 0.15, swingMult: 1.5 },
  { id: 'dudu', icon: '✊', name: 'Dudu permalosi', text: 'Dal grado XVI il Morale dei Dudu cala di più ogni giorno', weight: 0.2, fatigueExtra: 1 },
  { id: 'lungo', icon: '📖', name: 'Sogno lungo', text: 'Giorni minimi dei capitoli +25%', weight: 0.25, storyDaysMult: 1.25 },
  { id: 'vacanze', icon: '🏖️', name: 'Vacanze care', text: 'Vacanze e gite costano il doppio', weight: 0.15, vacationMult: 2 },
];
export const dreamMutatorById = (id) => DREAM_MUTATORS.find((m) => m.id === id) || null;
export const dreamMutatorMult = (ids = []) => 1 + ids.reduce((s, id) => s + (dreamMutatorById(id)?.weight || 0), 0);

/**
 * 🧠 Il mondo si ricorda (v6.12.0): righe in più nelle scene chiave dal secondo giro (dopo il primo Risveglio).
 * Per ogni chiave: [dopo 1 risveglio, dopo 2, dal 3 in poi]. `{n}` = numero del sogno in corso.
 * Le chiavi dei popup sono i `kind` di `_lifeEvent`; le altre sono lette dalle schermate.
 */
export const DEJA_LINES = {
  act: [
    'Il Berò ha la strana sensazione di aver già vissuto questo Atto.',
    'Questo Atto il Berò lo sa a memoria: sa già dove sono le bollette.',
    'Sogno n°{n}: il Berò recita le battute prima degli altri.',
  ],
  maffucciCall: [
    'Il Berò risponde al primo squillo: «Lo so, lo so. Arrivo.» Dall’altra parte, silenzio.',
    '«Capo, prima che me lo chiedi: sì, vengo, e sì, lo so dov’è la serra.»',
    'Il Berò ha già la giacca addosso prima che il telefono suoni.',
  ],
  capo: [
    'Dudu Uno lo guarda strano: «Capo, ma noi ci conosciamo? Mi sembra di averti già visto su un razzo.»',
    'Dudu Uno gli dà il cinque senza dire niente: anche lui se lo ricorda.',
    'Dudu Uno sussurra: «Stavolta fino alla Luna, vero Capo?»',
  ],
  duduStrike: [
    'Il Berò ha già in tasca le pizze: questo sciopero se lo ricordava.',
    'Dudu Uno, al megafono, fa l’occhiolino al Berò. Ormai è un rito.',
    'Anche i cartelli sono gli stessi dell’altro sogno.',
  ],
  spaBell: [
    'Il Berò suona la campanella con la mano giusta al primo colpo: l’aveva già sognato.',
    'Il broker accanto al Berò dice: «Lei sembra uno che l’ha già fatto.»',
    'Wall Street, sogno n°{n}: il Berò saluta le telecamere per nome.',
  ],
  richFirst: [
    'Primo al mondo. Di nuovo. Il Berò si chiede se la classifica si ricordi di lui.',
    'Il fotografo: «Stessa posa dell’altra volta?» Il Berò annuisce.',
    'Il Berò tiene già pronta la cornice per la copertina.',
  ],
  moonFinale: [
    'La Luna sembra la stessa del sogno. Anche le orme… sono le sue?',
    'Sulla polvere grigia ci sono già delle orme. Il Berò ci mette i piedi: combaciano.',
    'Dudu Uno pianta la bandiera accanto a un’altra, un po’ sbiadita. Sogno n°{n}.',
  ],
  empireFinale: [
    'Il Berò firma senza leggere: il foglio se lo ricordava parola per parola.',
    'La penna d’oro è la stessa del sogno. Ha ancora i segni dei denti.',
    'Il notaio sospira: «Lei firma come se lo facesse da sempre.»',
  ],
  rebellionFinale: [
    'Alla festa della Cooperativa i Dudu cantano una canzone che il Berò conosce già.',
    'Dudu Uno brinda «ai sogni che tornano».',
    'Stessa festa, stessa torta, stesse lacrime del Berò.',
  ],
  spaFinale: [
    'Times Square sembra più piccola dell’altra volta. O è il Berò che è cresciuto?',
    'Il Berò conosce già il cartellone a memoria: stavolta ci fa l’occhiolino.',
    'Sogno n°{n}: anche i tassisti di New York lo salutano.',
  ],
  friggitora: [
    '«Questa me l’hai già chiesta, Berò. O me lo sono sognato io?»',
    '«Ieri notte ho sognato che andavi sulla Luna. Mangia, va’.»',
    '«Lo so che lo sai. Ma indovina lo stesso.»',
  ],
};

/**
 * ✨ Il Sogno Lucido (v6.13.0): dal terzo risveglio il Berò capisce di sognare. Una scelta, una volta sola, nell'app
 * 💭 Sogni; dà il titolo `titleId`. Niente contenuti di gioco nuovi: è una chiusura di storia.
 */
export const DREAM_LUCID = {
  minCount: 3,
  titleId: 'dream_lucid',
  label: '✨ Il Berò Lucido',
  intro:
    'Il Berò si pizzica il braccio. Non fa male. La Friggitora in Cucina ripete la stessa frase del primo sogno, parola per parola. Dudu Uno, in un angolo della Camera che prima non c’era, lo saluta con la mano. Il Berò capisce: sta sognando. E stavolta può scegliere.',
  choices: [
    {
      id: 'stay',
      icon: '🌙',
      label: 'Resto nel sogno',
      text: 'Il Berò si risistema il cuscino. «Se è un sogno, è il mio. E me lo tengo.» Da qualche parte, sulla Luna, una bandiera sventola anche senza vento. I sogni continuano: la Sala dei Sogni si accende di una stella.',
    },
    {
      id: 'wake',
      icon: '☀️',
      label: 'Mi sveglio davvero',
      text: 'Il Berò apre gli occhi. Stesso soffitto, stesso PC acceso, stessa Friggitora che urla che è pronto. Forse non era un sogno. Forse era solo la vita, vista dalla Luna. Il Berò sorride, e va a vedere cosa c’è da mangiare.',
    },
    {
      id: 'friggi',
      icon: '🚀',
      label: 'Porto la Friggitora sulla Luna',
      text: 'Il Berò prende la Friggitora per mano: «Vieni, ti faccio vedere una cosa.» Il Missile Maffucci parte dalla Cucina, tra le padelle. Sulla Luna la Friggitora si guarda intorno, si sistema il grembiule e dice: «Bello. Ma chi cucina, quassù?»',
    },
  ],
};

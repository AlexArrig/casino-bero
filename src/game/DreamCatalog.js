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

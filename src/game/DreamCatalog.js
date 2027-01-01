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
  '💭 I Ricordi e la Sala dei Sogni',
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

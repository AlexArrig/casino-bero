// 📺 Quiz della sera in TV (v5.88.0, solo dati): "Saraberò" e "Chi vuol essere Berò?".
// Vanno in onda il Giovedì dalle 19:00, a settimane alterne (ognuno una volta ogni due settimane).
// Giocare porta via tutta la sera: a fine puntata l'orologio va all'ora della nanna.
// Id delle domande mai riusati (servono per non ripetere le domande già viste).

export const TV_QUIZ = {
  weekday: 3, // Giovedì (0 = Lunedì): giorno scarico, niente Mercoldì né weekend della Juve
  startMin: 19 * 60,
  minDay: 4, // mai durante i primi giorni della guida
  seenKeep: 600,
};

export const TV_QUIZ_SHOWS = {
  sara: {
    id: 'sara',
    icon: '🎤',
    name: 'Saraberò',
    host: 'Diego',
    tagline: 'Il quiz musicale sulla Soundtrack del Berò',
  },
  who: {
    id: 'who',
    icon: '💰',
    name: 'Chi vuol essere Berò?',
    host: 'Il Polpo',
    tagline: '15 domande, 3 aiuti e un montepremi da Re',
  },
};

/** Le settimane pari Saraberò, le dispari Chi vuol essere Berò? */
export function tvQuizKindForDay(dayNumber) {
  const d = Math.max(1, dayNumber | 0);
  if ((d - 1) % 7 !== TV_QUIZ.weekday || d < TV_QUIZ.minDay) return null;
  const week = Math.floor((d - 1) / 7);
  return week % 2 === 0 ? 'sara' : 'who';
}

// ===== Chi vuol essere Berò? =====
// Premi = getScaledReward(base) × moltiplicatore del gradino. Gradini sicuri dopo la 5ª e la 10ª.
export const WHO_QUIZ = {
  base: 100,
  ladder: [1, 2, 3, 5, 8, 12, 18, 25, 35, 50, 75, 110, 160, 230, 350],
  safe: [5, 10], // domande giuste che restano in tasca anche sbagliando dopo
  tierOf: (n) => (n < 5 ? 1 : n < 10 ? 2 : 3), // n = indice della domanda (0–14)
  phoneRight: { 1: 0.92, 2: 0.74, 3: 0.52 },
  audienceRight: { 1: 0.9, 2: 0.72, 3: 0.55 },
  revealMs: 1500,
};

// ===== Saraberò =====
// Tre manche ispirate ai quiz musicali: "La indovino con…" (poche note, più punti),
// "Il Medley" (3 canzoni mischiate) e la finale "7×30" (7 canzoni in 30 secondi).
// Premio = getScaledReward(base) × punti (il moltiplicatore); 7 su 7 in finale = punti × 2.
export const SARA_QUIZ = {
  base: 200,
  notes: [0.1, 0.5, 1, 2, 4, 8, 16], // secondi di ascolto, come i giochi "a poche note"
  notePoints: [7, 6, 5, 4, 3, 2, 1],
  roundOneSongs: 5,
  medleySongs: 3,
  medleyOptions: 8,
  medleyClipSec: 2.5, // pezzi corti e mischiati: A, B, C, B, A, C…
  medleySegments: 2, // pezzi per canzone, da punti diversi
  medleyHelpRemove: 3, // aiuto: toglie 3 titoli sbagliati…
  medleyHelpPoints: 1, // …e ogni canzone giusta vale 1 punto invece di 2
  medleyListens: 2,
  medleyPoints: 2,
  finalSongs: 7,
  finalSec: 30,
  finalPoints: 2,
  finalAllMult: 2,
  startFrac: [0.18, 0.62], // da che punto della canzone parte il pezzo (medley e finale)
};

// Le domande stanno in TvQuizQuestions.js (v5.91.0).


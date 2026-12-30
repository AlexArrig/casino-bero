// 🔧 Cucina rotta e Rubrica del telefono (v5.85.0), solo dati.
// Ogni tanto la cucina della Friggitora si rompe: finché non la ripara il Sandro non si indovina il piatto,
// si ordina solo da asporto. Il Sandro va chiamato dalla 📞 Rubrica: dice che viene in giornata,
// ma arriva solo alla terza chiamata, e poi va pagato profumatamente.

export const KITCHEN_FAULT = {
  chance: 0.07, // a ogni nuovo giorno
  questChance: 0.035, // con una missione dei piatti in corso
  minDay: 6, // mai nei primissimi giorni
  gapDays: 8, // giorni minimi dall'ultima riparazione
  callsToArrive: 3, // alla terza chiamata arriva davvero
  callGapMin: 45, // minuti di gioco tra due chiamate che contano
  callMinutes: 5,
  answerFrom: 8 * 60, // risponde dalle 08:00…
  answerTo: 21 * 60, // …alle 21:00
  arriveAfterMin: 20, // dopo la terza chiamata
  repairBase: 600, // prezzo base (scalato con getScaledPrice): profumatamente
  repairMinutes: 30,
  repairXp: 30,
  reasons: [
    'La piastra ha fatto un botto ed è morta sul colpo.',
    'Il forno sputa solo fumo nero e puzza di bruciato.',
    'La cappa fischia come un treno e i fornelli non si accendono più.',
    'Il fornello non dà più gas e la Friggitora è disperata.',
    'La friggitrice ha fatto saltare la corrente a tutta la cucina.',
  ],
  // Cosa risponde il Sandro alla 1ª, 2ª e 3ª chiamata.
  replies: [
    '«Pronto? Ah, la cucina… Tranquillo, passo in giornata!»',
    '«Sì sì, sono per strada! C’è un traffico sull’Aurelia che non hai idea…»',
    '«Va bene, va bene, ho capito! Arrivo adesso, metti su il caffè.»',
  ],
  tooSoon: [
    '«Te l’ho detto, vengo in giornata! Non mi stressare.»',
    '«Sto finendo un altro lavoro, ti richiamo io.» (Non ti richiamerà.)',
    '«Sì, sì… arrivo. Ciao ciao ciao.»',
  ],
  noAnswer: '📵 Il Sandro non risponde: a quest’ora sta dormendo (risponde dalle 08:00 alle 21:00).',
  allGood: '«Tutto a posto in cucina? Allora non mi disturbare, sto guardando la partita.»',
  onTheWay: '«Sto parcheggiando, due minuti e sono lì!»',
  alreadyHere: '«Sono già in cucina! Prima mi paghi, poi lavoro.»',
  arrived: '🔧 Il Sandro è arrivato in Cucina: vai a parlarci e pagalo per la riparazione!',
  leftUnpaid: '🔧 Ieri il Sandro è venuto ma non l’hai pagato, e se n’è andato. Richiamalo dalla Rubrica.',
  payLine: '«Allora: pezzo di ricambio, uscita, manodopera, il caffè… fa questo. Contanti, eh!»',
  poorLine: '«Senza contanti non si lavora. Torno quando hai i soldi.» (Resta in Cucina fino a stasera.)',
  doneLine: '«Ecco fatto, come nuova! E non toccare più la manopola del gas.»',
};

// Cosa rispondono gli altri amici quando li chiami (una chiamata al giorno a testa, +XP).
export const FRIEND_CALL = {
  xp: 5,
  minutes: 5,
  replies: [
    '«Oh! Che si dice? Ci si vede presto, eh!»',
    'Ti manda un vocale da quattro minuti per dirti che va tutto bene.',
    '«Scusa, sono un po’ preso… ma grazie della chiamata!»',
    '«Ehilà! Stasera passo, forse. Anzi no. Vediamo.»',
    '«Pronto? Pronto? Non ti sento… ah, ora sì! Tutto bene, te?»',
    'Risponde ridendo e ti racconta l’ultima disavventura della settimana.',
  ],
};

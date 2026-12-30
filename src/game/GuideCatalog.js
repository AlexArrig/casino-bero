/**
 * 🧭 Primo giorno guidato e sblocchi graduali dei giochi (v5.65.0). Solo dati.
 * Vale solo per le partite nuove: chi aveva già un salvataggio non vede niente di tutto questo.
 */

/** Scena d'apertura: tre schermate brevi prima del primo mattino. */
export const GUIDE_INTRO = [
  {
    icon: '🛌',
    title: 'Tu sei il Berò',
    text: 'Una camera da gaming, una cucina che profuma di fritto e un sogno di vita: vivere bene senza farsi travolgere dal lavoro in serra.',
  },
  {
    icon: '🍝',
    title: 'I soldi si fanno così',
    text: 'Indovina i piatti che cucina la Friggitora a pranzo, merenda e cena, e gioca in Sala Giochi. Con i soldi compri mezzi, console e potenziamenti.',
  },
  {
    icon: '⏰',
    title: 'Ogni mattina scegli tu',
    text: 'Vai in serra per una paga sicura, oppure fai la Mossa del Giaguaro: resti a casa a giocare, ma il Capo della Serra si insospettisce.',
  },
];

/** I passi del primo giorno. `target` = dove punta la freccia (calcolato in main.js). */
export const GUIDE_STEPS = [
  {
    id: 'morning',
    icon: '☀️',
    title: 'Scegli come iniziare',
    text: 'Serra o Mossa del Giaguaro: decidi tu come parte la giornata.',
  },
  {
    id: 'kitchen',
    icon: '🍳',
    title: 'Vai in Cucina',
    text: 'Segui la freccia: la Friggitora è ai fornelli.',
    target: 'kitchen',
  },
  {
    id: 'dish',
    icon: '🍝',
    title: 'Indovina cosa c’è da mangiare',
    text: 'Avvicinati al tavolo del pasto: devi indovinare quale piatto cucinerà la Friggitora! Oggi un indizio ti lascia solo 2 opzioni.',
    target: 'meal',
  },
  {
    id: 'slot',
    icon: '🎰',
    title: 'Prova la Slot',
    text: 'In Sala Giochi, in fondo a sinistra. Hai 3 giri offerti dalla casa.',
    target: 'slot',
  },
  {
    id: 'phone',
    icon: '📱',
    title: 'Apri il telefono',
    text: 'Tasto Tab o P, oppure il pulsante 📱: lì trovi Menù, Negozio e Dormi.',
  },
  {
    id: 'shop',
    icon: '🛋️',
    title: 'Primo acquisto',
    text: 'Vai al Divano del Negozio in Cucina (o aprilo dal Telefono) e prendi un potenziamento: il primo è offerto.',
    target: 'shop',
  },
  {
    id: 'sleep',
    icon: '🌙',
    title: 'Goditi la giornata',
    text: 'Scommetti su Merenda e Cena e gioca quanto vuoi. Quando hai finito vai a letto in Camera: domani arrivano il Calendario e giochi nuovi.',
    target: 'bed',
    /** La freccia verso il letto compare da quest'ora (o appena finiti tutti i pasti del giorno). */
    targetFromMinutes: 18 * 60,
  },
];

/** Giri della Slot offerti al passo della Slot. */
export const GUIDE_FREE_SPINS = 3;
// v5.87.0: soldi minimi durante la guida (sotto, la Friggitora ti rimette in pari)
export const GUIDE_MIN_MONEY = 100;

/** Giorno di gioco da cui si apre ciascun gioco (partite nuove). */
export const GAME_UNLOCK_DAY = {
  slots: 1,
  roulette: 1,
  plinko: 1,
  blackjack: 2,
  dice: 2,
  race: 2,
  mines: 3,
  darts: 3,
  foosball: 3,
  briscola: 4,
  poker: 4,
  aviator: 4,
  crazyWheel: 5,
};

/** Dal giorno 5 tutto è aperto e gli sblocchi graduali finiscono. */
export const GRADUAL_LAST_DAY = 5;

/** Dopo questo giorno la guida si chiude da sola anche se non è finita. */
export const GUIDE_MAX_DAY = 3;

export const GAME_LOCK_NAMES = {
  slots: '🎰 Slot della Friggitora',
  roulette: '🎡 Roulette',
  plinko: '🥔 Plinko',
  blackjack: '🃏 Blackjack',
  dice: '🎲 Dadi',
  race: '🏁 Corsa dei Mezzi',
  mines: '🍳 Padella Bomba',
  darts: '🎯 Freccette',
  foosball: '⚽ Calcio Balilla',
  briscola: '🂡 Briscola',
  poker: '♠️ Poker',
  aviator: '✈️ Aviator',
  crazyWheel: '🎡 Crazy Time',
};

/** stationType del mondo 3D → id del gioco. */
export const STATION_GAME = {
  bar_race: 'race',
  bar_foosball: 'foosball',
  bar_mines: 'mines',
  bar_plinko: 'plinko',
  bar_darts: 'darts',
  bar_briscola: 'briscola',
  bar_dice: 'dice',
  roulette: 'roulette',
  blackjack: 'blackjack',
  poker: 'poker',
  aviator: 'aviator',
  crazyWheel: 'crazyWheel',
};

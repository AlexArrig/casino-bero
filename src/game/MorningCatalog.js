/**
 * 🛏️ Sotto le coperte (v5.69.0): le cose da fare a letto appena sveglio.
 * Ogni giorno ne escono 2 a caso (seme = giorno + partita), ognuna con un bonus dall'1 al 5%
 * sulle vincite di oggi. Solo dati: la logica sta in GameState (getMorningActivities / doMorningActivity).
 * Gli id non vanno mai riusati.
 */
export const MORNING_ACTIVITIES = [
  {
    id: 'juve_news',
    icon: '⚫⚪',
    name: 'Aggiornati sulla Juventus',
    desc: 'Notizie, infortunati e formazione',
    lines: ['Hai letto tutte le notizie sulla Juve: sai già chi gioca stasera.', 'Conferenza stampa di Spalletti sotto le coperte: carico a mille.'],
  },
  {
    id: 'insta',
    icon: '📱',
    name: 'Scrolla Instagram',
    desc: 'Dai un’occhiata al feed',
    lines: ['Hai scrollato Instagram per 20 minuti sotto le coperte.', 'Hai mandato 6 meme nel gruppo mentre tutti sono già in ufficio.'],
  },
  {
    id: 'donnine',
    icon: '👀',
    name: 'Guarda le Donnine',
    desc: 'Un po’ di svago mattutino',
    lines: ['Like tattici delle 8 di mattina: morale del Berò alle stelle.'],
  },
  {
    id: 'f1',
    icon: '🏎️',
    name: 'Highlights della F1',
    desc: 'Il riassunto del Gran Premio',
    lines: ['Sorpasso all’ultimo giro rivisto 4 volte di fila.', 'Highlights del Gran Premio: ti senti già più veloce.'],
  },
  {
    id: 'motogp',
    icon: '🏍️',
    name: 'Highlights della MotoGP',
    desc: 'Pieghe e sorpassi della domenica',
    lines: ['Pieghe a 64 gradi: oggi anche tu vai di traverso.', 'Hai rivisto la caduta dell’ultimo giro: almeno non eri tu.'],
  },
  {
    id: 'whatsapp',
    icon: '💬',
    name: 'Rispondi al gruppo WhatsApp',
    desc: '147 messaggi non letti',
    lines: ['Hai risposto a 147 messaggi con un solo vocale da 4 minuti.', 'Un “raga stasera?” e il gruppo si è svegliato.'],
  },
  {
    id: 'wow_patch',
    icon: '📜',
    name: 'Patch Notes di WoW',
    desc: 'Cosa cambia nel prossimo aggiornamento',
    lines: ['La tua classe è stata potenziata: giornata partita bene.', 'Patch notes lette fino all’ultima riga: Giada sarà fiera di te.'],
  },
  {
    id: 'meteo_bicchio',
    icon: '🌦️',
    name: 'Meteo di Bicchio',
    desc: 'Che tempo fa oggi a Bicchio',
    lines: ['Sole su Bicchio tutto il giorno: niente scuse.', 'A Bicchio piove: ottimo motivo per restare in casa a giocare.'],
  },
  {
    id: 'amore_ottani',
    icon: '🎧',
    name: 'Ascolta "Amore e Ottani"',
    desc: 'La canzone giusta per svegliarsi',
    song: 'amore_ottani',
    lines: ['“Amore e Ottani” a palla sotto le coperte: si parte carichi.'],
  },
  {
    id: 'ricette',
    icon: '🍝',
    name: 'Reel di ricette toscane',
    desc: 'Ti verrà fame prima delle 8',
    lines: ['Reel di ricette toscane alle 7:45: ti è già venuta fame.', 'Hai salvato 3 ricette che non cucinerai mai.'],
  },
  {
    id: 'serie',
    icon: '📺',
    name: 'Un episodio della serie',
    desc: 'Solo uno, giuro',
    lines: ['“Solo un episodio” e il cliffhanger ti ha svegliato del tutto.'],
  },
  {
    id: 'bigwin',
    icon: '🎰',
    name: 'Video di big win al casinò',
    desc: 'Gente che vince x5000',
    lines: ['Un tizio ha preso x5000 alla slot: oggi tocca a te.', 'Tre video di big win: senti già il profumo del jackpot.'],
  },
  {
    id: 'giada_raid',
    icon: '🧙',
    name: 'Scrivi a Giada per il Raid',
    desc: 'La Raid Leader aspetta le conferme',
    lines: ['Giada: “Stasera alle 21 puntuale, niente scuse.” Confermato.', 'Hai confermato il Raid a Giada: ora sei nella formazione titolare.'],
  },
  {
    id: 'calciomercato',
    icon: '🔁',
    name: 'Guarda il Calciomercato',
    desc: 'Trattative e colpi dell’ultima ora',
    lines: ['Una trattativa “in chiusura” da tre settimane: stavolta è quella buona.', 'Hai letto 20 voci di mercato: 19 sono già smentite.'],
  },
  {
    id: 'moto_usate',
    icon: '🛵',
    name: 'Annunci di moto usate',
    desc: 'Si guarda e basta',
    lines: ['Hai trovato la moto dei sogni. Costa quanto una casa.'],
  },
  {
    id: 'cronaca',
    icon: '🗞️',
    name: 'Cronaca di Camaiore',
    desc: 'Le notizie di paese',
    lines: ['Hai letto tutta la cronaca di Camaiore: ora sai chi ha parcheggiato male.'],
  },
  {
    id: 'riposino',
    icon: '😴',
    name: 'Riposino extra ×3',
    desc: 'Altri 10 minuti… tre volte',
    lines: ['Tre riposini extra da 10 minuti: ti senti un uomo nuovo.'],
  },
  {
    id: 'stretching',
    icon: '🧘',
    name: 'Stretching… per finta',
    desc: 'Ti allunghi e torni sotto',
    lines: ['Hai allungato un braccio fuori dalle coperte. Basta così, è sport.'],
  },
  {
    id: 'scuse_capo',
    icon: '🐆',
    name: 'Ripassa le scuse per il Capo',
    desc: 'Meglio averle pronte',
    lines: ['Hai ripassato 5 scuse nuove: il Capo non ha scampo.', 'La scusa del “nonno al pronto soccorso” è pronta all’uso.'],
  },
  {
    id: 'conto',
    icon: '💸',
    name: 'Controlla il conto in banca',
    desc: 'Coraggio',
    lines: ['Hai controllato il conto: ottimo motivo per vincere qualcosa oggi.'],
  },
  {
    id: 'polpo_chart',
    icon: '🐙',
    name: 'Grafico del PolpoCoin',
    desc: 'Verde o rosso stamattina?',
    lines: ['Il grafico del PolpoCoin fa le montagne russe: tu resti calmo.', 'Hai fissato il grafico del PolpoCoin per 10 minuti. Saggezza.'],
  },
];

export const MORNING_PER_DAY = 2;
export const MORNING_BONUS_MIN = 1;
export const MORNING_BONUS_MAX = 5;
export const MORNING_MINUTES = 10;

export function getMorningActivityById(id) {
  return MORNING_ACTIVITIES.find((a) => a.id === id) || null;
}

/** Le cose di oggi: stesso giorno e stessa partita = stesse cose e stessi bonus. */
export function morningActivitiesFor(dayNumber, runSeed = 1) {
  let s = (Math.abs(Math.imul(dayNumber | 0, 2654435761) ^ Math.imul(runSeed | 0, 40503)) >>> 0) || 7;
  const rand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const pool = MORNING_ACTIVITIES.map((a) => a.id);
  const out = [];
  while (out.length < MORNING_PER_DAY && pool.length) {
    const id = pool.splice(Math.floor(rand() * pool.length), 1)[0];
    const bonus = MORNING_BONUS_MIN + Math.floor(rand() * (MORNING_BONUS_MAX - MORNING_BONUS_MIN + 1));
    out.push({ id, bonus });
  }
  return out;
}

/**
 * ✉️ Posta del PC (v5.66.0): mail di lore di NPC e storia. Solo dati.
 * Ogni mail arriva quando `when(gs)` è vero; letta = id in `gameState.mailRead`.
 * La PEC settimanale delle Donnine la costruisce PcModal (ha i pulsanti per prenotare).
 * Nuove mail: aggiungerle qui in fondo con un id nuovo (mai riusare un id).
 */
export const LORE_MAILS = [
  {
    id: 'spettri_1',
    from: '⚔️ GLI SPETTRI · Gilda',
    subject: 'Raid della settimana',
    when: (gs) => gs.dayNumber >= 1,
    body: [
      'Oh Berò, la gilda ti aspetta in vocale.',
      'Il raid si fa una volta a settimana, dopo cena: ci porta via tutta la sera, quindi mangia prima e avvisa che non ci sei per nessuno.',
      'Porta le pozioni. Stavolta il boss lo tiriamo giù.',
    ],
  },
  {
    id: 'friggitora_1',
    from: '👩‍🍳 La Friggitora',
    subject: 'Cosa si mangia oggi?',
    when: (gs) => gs.dayNumber >= 2,
    body: [
      'Smettila di chiedermi cosa cucino: lo scopri quando è in tavola, come tutti.',
      'Se però ti avvicini alla cucina e annusi bene, un’idea te la fai. E il gruppo su Discord a volte ci azzecca.',
      'P.S. L’olio nuovo è arrivato. Preparati.',
    ],
  },
  {
    id: 'capo_1',
    from: '🌿 Il Capo della Serra',
    subject: 'Il muletto non si guida da solo',
    when: (gs) => gs.dayNumber >= 3,
    body: [
      'Berò, ti ricordo che in serra si comincia la mattina, non quando ti svegli tu.',
      'Ogni volta che non ti presenti me lo segno. Ogni volta che vieni a lavorare, la lista si accorcia.',
      'Fai tu. Ma i fiori non si scaricano da soli.',
    ],
  },
  {
    id: 'marika_1',
    from: '⛽ Marika · IP',
    subject: 'Il caffè è pronto ☕',
    when: (gs) => gs.dayNumber >= 4,
    body: [
      'Ciao Berò! Passi dalla pompa oggi?',
      'Il caffè lo offro io, e ho appena preso i Gratta e Vinci d’Oro nuovi. Dicono che qualcuno in Versilia ci ha fatto il colpo.',
      'Ti aspetto, Marika.',
    ],
  },
  {
    id: 'polpo_1',
    from: '🐙 Il Polpo',
    subject: 'Opportunità imperdibile (davvero)',
    when: (gs) => gs.dayNumber >= 5,
    body: [
      'Caro investitore, il PolpoCoin non è una moneta: è uno stile di vita.',
      'Il TG Versilia ogni mattina dà qualche dritta, basta saperlo ascoltare. Compra quando tutti piangono, vendi quando tutti ballano.',
      'Non è un consiglio finanziario. È un consiglio del Polpo.',
    ],
  },
  {
    id: 'monty_1',
    from: '🎙️ Il Monty',
    subject: 'Ti ho visto in ranked',
    when: (gs) => gs.dayNumber >= 6,
    body: [
      'Ho visto la tua ultima partita a Rocket League. Interessante. Nel senso brutto.',
      'Quando vuoi una lezione, sai dove trovarmi. Io sono sempre in vocale.',
      'Saluti, il Monty.',
    ],
  },
  {
    id: 'inps_1',
    from: '🏛️ INPS · Ufficio Visite',
    subject: 'Comunicazione sulle visite fiscali',
    when: (gs) => gs.dayNumber >= 8,
    body: [
      'Gentile assistito, si ricorda che durante la malattia o l’infortunio possono essere disposte visite di controllo al domicilio.',
      'In caso di visita è necessario farsi trovare a letto, presso l’indirizzo comunicato.',
      'Questa è una comunicazione automatica. Non rispondere. Davvero, non rispondere.',
    ],
  },
  {
    id: 'babbo_1',
    from: '👨 Il Babbo',
    subject: 'Ma te...',
    when: (gs) => gs.dayNumber >= 10,
    body: [
      'Ho visto la luce del PC accesa alle tre di notte. Di nuovo.',
      'Io alla tua età avevo già fatto tre lavori e un trasloco. Poi ne parliamo.',
      'E chiudi la finestra che entra il freddo. Babbo.',
    ],
  },
  {
    id: 'juve_1',
    from: '⚫⚪ Club Bianconero Versilia',
    subject: 'Tessera rinnovata!',
    when: (gs) => gs.dayNumber >= 12,
    body: [
      'Caro socio, la tua tessera del Club Bianconero Versilia è stata rinnovata.',
      'Quando gioca la Juve, ricordati: si guarda dalla TV in Camera, e si guarda tutta. Niente scuse.',
      'Fino alla fine!',
    ],
  },
  {
    id: 'friggitora_2',
    from: '👩‍🍳 La Friggitora',
    subject: 'Il ricettario',
    when: (gs) => (gs.discoveredDishes?.length || 0) >= 20,
    body: [
      'Ho visto che ti stai segnando tutti i miei piatti nel Ricettario. Bravo, così almeno impari qualcosa.',
      'Ma sappi che ne ho ancora tanti che non hai mai visto. Alcuni li faccio solo quando ho voglia io.',
      'E i Matuffi... quelli arrivano quando arrivano.',
    ],
  },
  {
    id: 'maffucci_1',
    from: '🏢 Segreteria del Maffucci',
    subject: 'Convocazione',
    when: (gs) => (gs.prestigeStars || 0) >= 1 || (gs.ascensionLevel || 0) >= 1,
    body: [
      'Gentile signor Berò, il suo nome è circolato negli uffici.',
      'Non sappiamo ancora se sia un bene o un male. La invitiamo a presentarsi in reception quando avrà un mezzo per arrivare.',
      'Cordiali saluti, la Segreteria.',
    ],
  },
];

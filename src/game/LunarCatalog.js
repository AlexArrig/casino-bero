// 🌕 Maffucci Lunare (v6.4.0, Ascensione XXVI–XXX): solo dati. Logica in LunarState.js, progetto in docs/maffucci-lunare.md.
// La classifica dei più ricchi del mondo è inventata: nessuna persona, azienda, rivista o agenzia spaziale vera.
// La Luna, il Mare della Tranquillità e il primo allunaggio sono solo la cornice. Niente percentuali di probabilità.

export const MOON_MIN_ASCENSION = 26;

/**
 * 💰 Classifica dei più ricchi (dal XXVI). Patrimonio in «unità» = getScaledPrice(unitBase), così segue la scala del grado.
 * Patrimonio = saldo + quote di MAFF × valore di Maffucci S.p.A. + acquisti fatti (prezzo base / unitBase).
 * Posizione = ⌈(top × calore / patrimonio)^(1/alpha)⌉: il 1° posto vale `top` unità, il 100° top / 10.
 */
export const RICH_LIST = {
  unitBase: 1000000,
  companyValue: 800, // valore di Maffucci S.p.A. in unità, con MAFF a 100
  top: 4500,
  alpha: 0.5,
  maxRank: 999,
  heatStart: 1,
  heatMin: 0.4,
  weekGrowth: 0.01, // i rivali crescono un poco ogni Domenica
  questHeatDay: 0.008, // con una missione sulla classifica, ogni giorno uno scandalo fa scendere i rivali
  milestones: [95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25], // sorpassi sopra il 20° posto (dal 20° in su ogni posto è un rivale con un nome)
  passInfluence: 1,
  passWeekMax: 2,
};

/** 20 rivali inventati e comici, dal 1° al 20° posto. */
export const RICH_RIVALS = [
  { icon: '👑', name: 'Il Sultano dei Parcheggi', line: 'Possiede metà dei parcheggi a pagamento del pianeta e non ha mai pagato un parcheggio.' },
  { icon: '🛢️', name: 'Sir Reginald Pozzi-Profondi', line: 'Trova petrolio anche nella vasca da bagno.' },
  { icon: '💎', name: 'La Baronessa dei Tappi a Corona', line: 'Ogni bottiglia del mondo le manda un centesimo.' },
  { icon: '🏗️', name: 'Il Re del Cemento di Dubai', line: 'Costruisce grattacieli così alti che l’ultimo piano è in un altro fuso orario.' },
  { icon: '🪙', name: 'Mister Criptovaluta Junior', line: 'Ha inventato una moneta che vale solo il martedì.' },
  { icon: '🛳️', name: 'L’Armatore delle Crociere Infinite', line: 'Le sue navi non attraccano mai: costa troppo scendere.' },
  { icon: '🍫', name: 'La Contessa del Cioccolato Fondente', line: 'Il fondente al 99%: l’1% è il suo guadagno.' },
  { icon: '📱', name: 'Il Ragazzo delle App che Nessuno Usa', line: 'Cento app, zero utenti, miliardi di investitori.' },
  { icon: '🐄', name: 'Il Barone delle Mozzarelle Surgelate', line: 'La mozzarella in scatola per chi va di fretta.' },
  { icon: '✈️', name: 'La Duchessa dei Jet Privati', line: 'Prende il jet anche per andare in cucina.' },
  { icon: '🏨', name: 'Il Principe degli Hotel a Sette Stelle', line: 'La settima stella è il cuscino d’oro.' },
  { icon: '🧴', name: 'La Regina delle Creme Antirughe', line: 'Ha 90 anni e ne dimostra 91, ma vende benissimo.' },
  { icon: '🛴', name: 'Il Magnate dei Monopattini', line: 'Ne ha lasciati in ogni fosso d’Europa.' },
  { icon: '🍔', name: 'Mister Panino Globale', line: 'Lo stesso panino in ogni paese, tranne in Versilia.' },
  { icon: '🎰', name: 'Il Conte dei Casinò Galleggianti', line: 'Un casinò su una chiatta: se perdi, almeno c’è il mare.' },
  { icon: '⛳', name: 'Il Lord dei Campi da Golf', line: 'Ha comprato un deserto per farci un prato.' },
  { icon: '🧊', name: 'La Signora dei Ghiaccioli', line: 'Vende ghiaccioli anche al Polo Nord, d’inverno.' },
  { icon: '👟', name: 'Il Re delle Scarpe Fosforescenti', line: 'Le sue scarpe si vedono dallo spazio. Letteralmente.' },
  { icon: '🛋️', name: 'Il Barone dei Divani in Pelle', line: 'Un divano per ogni stanza di ogni suo castello.' },
  { icon: '🌵', name: 'Il Texano dei Cactus', line: 'Vende cactus in vaso a chi ha già un deserto.' },
];

/** Scandali dei rivali (solo testo), con una missione sulla classifica. {n} = nome del rivale davanti. */
export const RICH_SCANDALS = [
  '📰 Scandalo: {n} ha pagato gli invitati della sua festa per ridere alle sue battute.',
  '📰 {n} ha perso una scommessa con un pappagallo. I giornali non parlano d’altro.',
  '📰 Si scopre che i quadri di {n} sono disegnati col pennarello. Il patrimonio scende.',
  '📰 {n} ha comprato un’isola, ma era un banco di nebbia.',
  '📰 Gli yacht di {n} erano gonfiabili. Crolla la fiducia.',
];

/**
 * 🚀 Missile Maffucci (dal XXVII, v6.5.0): un pezzo a settimana, in fila, al cantiere della base di lancio al Maffucci
 * (+60 min) o in videochiamata (+15 min) solo con un incidente, in malattia o senza mezzi.
 * Ogni pezzo alza il valore di Maffucci S.p.A. nella classifica (`companyValuePerPart` unità).
 */
export const MISSILE = {
  minAscension: 27,
  minutes: 60,
  remoteMinutes: 15,
  companyValuePerPart: 220,
};

export const MISSILE_PARTS = [
  { id: 'rampa', icon: '🏗️', name: 'La rampa di lancio', line: 'Cemento armato e una targa: «Rampa del Berò».', minAscension: 27, euro: 3000000, medals: 2 },
  { id: 'torre', icon: '🗼', name: 'La torre di servizio', line: 'Bianca e rossa, con l’ascensore che i Dudu chiamano «l’ascensore del Maffucci 2».', minAscension: 27, euro: 4000000, medals: 2 },
  { id: 'motori', icon: '🔥', name: 'I motori del primo stadio', line: 'Quattro ugelli. La Friggitora chiede se friggono.', minAscension: 27, euro: 5000000, medals: 2 },
  { id: 'serbatoi', icon: '🛢️', name: 'I serbatoi', line: 'Pieni di carburante speciale, non quello dell’IP.', minAscension: 28, euro: 6000000, medals: 2 },
  { id: 'stadio1', icon: '🚀', name: 'Il primo stadio', line: 'Bianco, con MAFFUCCI scritto in verde serra.', minAscension: 28, euro: 7000000, medals: 2 },
  { id: 'stadio2', icon: '🚀', name: 'Il secondo stadio', line: 'Più piccolo, più veloce, più lucido.', minAscension: 28, euro: 8000000, medals: 2 },
  { id: 'computer', icon: '💻', name: 'Il computer di bordo', line: 'Lo ha montato Alex. Ha un solo bug, dice lui.', minAscension: 29, euro: 9000000, medals: 2 },
  { id: 'capsula', icon: '🛸', name: 'La capsula', line: 'Tre posti e un portabicchieri per il caffè dell’IP.', minAscension: 29, euro: 10000000, medals: 2 },
  { id: 'scudo', icon: '🛡️', name: 'Lo scudo termico', line: 'Per tornare a casa interi.', minAscension: 30, euro: 12000000, medals: 2 },
  { id: 'paracadute', icon: '🪂', name: 'I paracadute', line: 'Arancioni, come le boe della Versilia.', minAscension: 30, euro: 15000000, medals: 2 },
];

/**
 * 📰 Intervista in copertina (dal XXVIII, v6.6.0): una a settimana dall'app 🚀 Luna, mai al mattino.
 * Ogni intervista fa valere di più il marchio Maffucci: +`brandValue` unità al valore di Maffucci S.p.A. nel patrimonio.
 */
export const RICH_INTERVIEW = {
  minAscension: 28,
  euro: 1500000,
  minutes: 45,
  brandValue: 500,
};

/** 🥇 Il 1° posto (v6.6.0): titolo per sempre, la prima volta che il Berò arriva in cima alla classifica. */
export const RICH_FIRST = {
  titleId: 'rich_first',
  label: '🥇 L’uomo più ricco del mondo',
};

/** Domande dei giornalisti (solo testo). */
export const RICH_INTERVIEW_LINES = [
  '«Qual è il segreto della sua ricchezza?» «Alzarsi tardi e lasciar lavorare i gerani.»',
  '«Cosa farà sulla Luna?» «Un vivaio. E forse una friggitoria.»',
  '«È vero che non ha mai lavorato un giorno?» Il Berò guarda l’orologio: «Sono le undici, è presto per queste domande.»',
  '«Chi la consiglia negli affari?» «Dudu Uno. E la Friggitora, ma lei non lo sa.»',
  '«Cosa pensa dei suoi rivali?» «Il Sultano dei Parcheggi mi deve ancora cinque euro di sosta.»',
];

/**
 * 🧑‍🚀 Dudu astronauti (dal XXIX, v6.7.0): equipaggio di 3 = Dudu Uno + 2 Dudu della Serra scelti dal Berò.
 * Una sessione di addestramento al giorno al centro della base di lancio (+30 min), in videochiamata solo con un incidente,
 * in malattia o senza mezzi (+15 min): +1 livello all'astronauta più indietro, fino al 5.
 * Ogni livello = +1% di piante (solo con `levels`, fuori dalla quota). +1 👔 a livello salito, fino a 2 a settimana.
 */
export const ASTRO = {
  minAscension: 29,
  crewSize: 3,
  maxLevel: 5,
  minutes: 30,
  remoteMinutes: 15,
  prodPerLevel: 1,
  levelInfluence: 1,
  levelWeekMax: 2,
  coverInfluence: 1, // 📰 da primo in classifica, ogni intervista vale anche +1 👔
};

/** Esercizi dell'addestramento (solo testo). {n} = nome del Dudu. */
export const ASTRO_DRILLS = [
  '🌀 Centrifuga: {n} fa dieci giri e scende chiedendo se c’è ancora da annaffiare.',
  '🧑‍🚀 Prova della tuta: {n} entra nel casco con il cappellino della serra. Non si toglie.',
  '🪶 Gravità zero sull’aereo: {n} prova a piantare un geranio a mezz’aria.',
  '🛸 Simulatore della capsula: {n} trova il portabicchieri al primo colpo.',
  '🌊 Passeggiata lunare in piscina: {n} cammina sul fondo e saluta i bagnanti della Versilia.',
];

/**
 * 🌕 Finale (XXX, v6.8.0): la firma dell'ultima Prova dà il via al lancio dalla rampa del Maffucci, poi la Luna camminabile.
 * Titolo per sempre, +5% di bonus passivo fuori dal tetto, e una gita sulla Luna al giorno (partenza entro le 18:00, +3 ore).
 */
export const MOON_FINALE = {
  titleId: 'moon_bero',
  label: '🌕 Il Berò della Luna',
  passivePct: 5,
};

export const MOON_TRIP = {
  minutes: 180,
  lastDeparture: 18 * 60,
  gravity: 4, // sulla Terra 18: sulla Luna si salta più in alto e si resta di più a mezz'aria
};

/** Prove della Luna (stessa forma degli acquisti dell'Impero, girano nel suo motore). */
export const MOON_TRIALS = [
  {
    level: 26,
    arc: 'moon',
    id: 'classifica',
    icon: '💰',
    name: 'La classifica dei più ricchi',
    title: 'Miliardario del Mese',
    owned: 'Il Berò è sulla copertina della classifica dei più ricchi del mondo',
    buyVerb: 'Firma',
    perk: 'la copertina incorniciata nella Sede della S.p.A.',
    story: 'Una mattina arriva una busta da New York: la classifica dei più ricchi del mondo. Il Berò c’è, in fondo, dopo un sacco di nomi che non ha mai sentito. La Friggitora la attacca al frigo con una calamita.',
    price: 28000000,
    influence: 10,
    chapters: [
      {
        num: 1,
        icon: '📰',
        name: 'Sulla lista',
        story: 'Cento nomi, e in fondo il Berò. In cima, il Sultano dei Parcheggi.',
        rewardEuro: 100000,
        reqs: [
          { key: 'moon_list', stat: 'richSeen', n: 1, label: 'Guarda la classifica dei più ricchi (📱 🚀 Luna)' },
          { key: 'spa_buy', stat: 'spaBuy', n: 2, label: 'Compra {n} quote di MAFF (📱 📈 Borsa)' },
        ],
      },
      {
        num: 2,
        icon: '💰',
        name: 'I primi cinquanta',
        story: 'Il patrimonio del Berò è fatto di piante, quote e un po’ di fortuna. Soprattutto piante.',
        rewardEuro: 110000,
        reqs: [
          { key: 'moon_rank', kind: 'richRank', n: 50, label: 'Entra nei primi {n} della classifica dei più ricchi' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '📈',
        name: 'Il titolo d’oro',
        story: 'Più sale MAFF, più sale il Berò in classifica. Dudu Uno lo ha capito prima di tutti.',
        rewardEuro: 120000,
        reqs: [
          { key: 'spa_price', kind: 'spaPrice', n: 150, label: 'Porta MAFF a {n} punti' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'La copertina',
        story: 'Il fotografo chiede al Berò di sorridere. La Friggitora chiede al fotografo se ha mangiato.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma l’intervista per la copertina (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 27,
    arc: 'moon',
    id: 'lunare',
    icon: '🌕',
    name: 'Nasce Maffucci Lunare',
    title: 'Fondatore di Maffucci Lunare',
    owned: 'Maffucci Lunare ha la sua base di lancio in Versilia',
    buyVerb: 'Firma',
    perk: 'la rampa e la torre della base di lancio al Maffucci',
    story: 'Dalla copertina, il Berò guarda la Luna sopra la serra. «Lassù non c’è ancora un vivaio», dice Dudu Uno. Il giorno dopo, sul prato del Maffucci, arrivano le betoniere: nasce Maffucci Lunare.',
    price: 32000000,
    influence: 10,
    chapters: [
      {
        num: 1,
        icon: '🏗️',
        name: 'La base di lancio',
        story: 'Sul prato accanto al parcheggio, un cartello: MAFFUCCI LUNARE · BASE DI LANCIO. I Dudu hanno già piantato due gerani ai lati.',
        rewardEuro: 120000,
        reqs: [
          { key: 'moon_site', stat: 'moonSite', n: 1, label: 'Vai alla base di lancio al Maffucci, accanto al parcheggio' },
          { key: 'moon_missile', kind: 'missile', n: 1, label: 'Costruisci {n} pezzo del Missile Maffucci (📱 🚀 Luna)' },
        ],
      },
      {
        num: 2,
        icon: '💰',
        name: 'I primi dieci',
        story: 'Un’azienda che va sulla Luna vale di più. I giornali se ne accorgono, i rivali pure.',
        rewardEuro: 130000,
        reqs: [
          { key: 'moon_rank', kind: 'richRank', n: 10, label: 'Entra nei primi {n} della classifica dei più ricchi' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '🔥',
        name: 'Il cantiere',
        story: 'Rampa, torre, motori. Il Missile Maffucci comincia ad avere una forma, e la Friggitora un’opinione.',
        rewardEuro: 140000,
        reqs: [
          { key: 'moon_missile', kind: 'missile', n: 3, label: 'Costruisci {n} pezzi del Missile Maffucci (📱 🚀 Luna)' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'Maffucci Lunare',
        story: 'Lo statuto della società nuova. Sotto la firma del Berò, quella di Dudu Uno e un’impronta di geranio.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma lo statuto di Maffucci Lunare (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 28,
    arc: 'moon',
    id: 'primo',
    icon: '🥇',
    name: 'L’uomo più ricco del mondo',
    title: 'Primo della classifica',
    owned: 'Il Berò è l’uomo più ricco del mondo',
    buyVerb: 'Firma',
    perk: 'il cartellone d’oro alla base di lancio',
    story: 'Nella classifica dei più ricchi, sopra il Berò, restano pochi nomi. In cima, da vent’anni, il Sultano dei Parcheggi. «Si può superare?», chiede la Friggitora. Dudu Uno apre il quaderno dei conti: «Si può.»',
    price: 36000000,
    influence: 10,
    chapters: [
      {
        num: 1,
        icon: '🛢️',
        name: 'I serbatoi',
        story: 'Sulla rampa arrivano i serbatoi, e davanti al cancello i primi giornalisti. Vogliono sapere chi è il signore del missile in Versilia.',
        rewardEuro: 140000,
        reqs: [
          { key: 'moon_missile', kind: 'missile', n: 4, label: 'Costruisci {n} pezzi del Missile Maffucci (📱 🚀 Luna)' },
          { key: 'moon_interview', stat: 'interview', n: 1, label: 'Fai {n} intervista in copertina (📱 🚀 Luna)' },
        ],
      },
      {
        num: 2,
        icon: '📰',
        name: 'I primi cinque',
        story: 'Ogni intervista fa valere di più il marchio Maffucci. I rivali, invece, parlano male uno dell’altro.',
        rewardEuro: 150000,
        reqs: [
          { key: 'moon_rank', kind: 'richRank', n: 5, label: 'Entra nei primi {n} della classifica dei più ricchi' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '🥇',
        name: 'Il Sultano dei Parcheggi',
        story: 'L’ultimo nome sopra il Berò. Il Sultano manda un biglietto: «In vent’anni nessuno mi ha superato.» La Friggitora lo usa per accendere il fornello.',
        rewardEuro: 160000,
        reqs: [
          { key: 'moon_rank', kind: 'richRank', n: 1, label: 'Diventa il {n}° della classifica dei più ricchi' },
          { key: 'moon_missile', kind: 'missile', n: 6, label: 'Costruisci {n} pezzi del Missile Maffucci (📱 🚀 Luna)' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'La prima pagina',
        story: 'Prima pagina, foto grande: il Berò in polo della serra davanti al missile. Sotto, piccolo, Dudu Uno che saluta.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma la prima pagina dell’uomo più ricco del mondo (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 29,
    arc: 'moon',
    id: 'astronauti',
    icon: '🧑‍🚀',
    name: 'Gli astronauti',
    title: 'Comandante della Missione',
    owned: 'I Dudu astronauti sono pronti per la Luna',
    buyVerb: 'Firma',
    perk: 'il centro di addestramento con la centrifuga alla base di lancio',
    story: 'Il missile ha quasi tutti i pezzi, ma dentro non c’è nessuno. Dudu Uno alza la mano per primo. «Se va il Berò, vado anch’io. Qualcuno deve annaffiare il primo geranio.»',
    price: 40000000,
    influence: 10,
    chapters: [
      {
        num: 1,
        icon: '🧑‍🚀',
        name: 'L’equipaggio',
        story: 'Tre posti nella capsula. Uno è di Dudu Uno da sempre. Gli altri due, il Berò li sceglie tra i Dudu della Serra.',
        rewardEuro: 160000,
        reqs: [
          { key: 'moon_crew', stat: 'crew', n: 1, label: 'Scegli l’equipaggio: Dudu Uno e altri 2 Dudu (📱 🚀 Luna)' },
          { key: 'moon_center', stat: 'astroSite', n: 1, label: 'Vai al centro di addestramento alla base di lancio al Maffucci' },
        ],
      },
      {
        num: 2,
        icon: '🌀',
        name: 'La centrifuga',
        story: 'Dieci giri al minuto, poi venti. La Friggitora guarda da dietro il vetro con un panino pronto per quando scendono.',
        rewardEuro: 170000,
        reqs: [
          { key: 'moon_astro', kind: 'crew', n: 3, label: 'Porta tutti gli astronauti al livello {n}' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '💻',
        name: 'Il computer e la capsula',
        story: 'Alex monta il computer di bordo e giura che il bug è uno solo. In capsula, i tre astronauti provano i sedili: comodi, dice Dudu Uno, più del Letto del Berò.',
        rewardEuro: 180000,
        reqs: [
          { key: 'moon_missile', kind: 'missile', n: 8, label: 'Costruisci {n} pezzi del Missile Maffucci (📱 🚀 Luna)' },
          { key: 'emp_council', stat: 'council', n: 2, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '✍️',
        name: 'I contratti',
        story: 'Tre contratti da astronauta, firmati sul cofano della Jeep. Sotto, in piccolo: «Rientro garantito per cena».',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Firma i contratti degli astronauti (app 🏛️ Impero)' }],
      },
    ],
  },
  {
    level: 30,
    arc: 'moon',
    id: 'luna',
    icon: '🚀',
    name: 'Il Missile Maffucci',
    title: 'Il Berò della Luna',
    owned: 'Il Missile Maffucci è partito per la Luna',
    buyVerb: 'Lancia',
    perk: 'il lancio dalla rampa del Maffucci e la Luna',
    finale: true,
    story: 'Dieci pezzi, tre astronauti, una rampa in mezzo al prato del Maffucci. Sulla Versilia la sera è limpida, e la Luna sembra più vicina del solito. «Dai, che ci siamo», dice la Friggitora, e per una volta non aggiunge altro.',
    price: 50000000,
    influence: 6,
    chapters: [
      {
        num: 1,
        icon: '🛡️',
        name: 'Lo scudo e i paracadute',
        story: 'Gli ultimi due pezzi: uno per arrivare, uno per tornare. Il Berò chiede a Dudu Uno quale dei due è più importante. «Il secondo», risponde lui. «La cena è alle otto.»',
        rewardEuro: 190000,
        reqs: [
          { key: 'moon_missile', kind: 'missile', n: 10, label: 'Completa il Missile Maffucci: {n} pezzi (📱 🚀 Luna)' },
          { key: 'moon_astro', kind: 'crew', n: 5, label: 'Porta tutti gli astronauti al livello {n}' },
        ],
      },
      {
        num: 2,
        icon: '📰',
        name: 'Il mondo guarda',
        story: 'I giornali di tutto il mondo vogliono la data del lancio. Il Berò la dice a tutti, ma ogni volta diversa: così nessuno lo sveglia presto.',
        rewardEuro: 200000,
        reqs: [
          { key: 'moon_interview', stat: 'interview', n: 2, label: 'Fai {n} interviste in copertina (📱 🚀 Luna)' },
          { key: 'spa_dividend', stat: 'dividend', n: 2, label: 'Incassa {n} dividendi di MAFF la Domenica' },
        ],
      },
      {
        num: 3,
        icon: '🌿',
        name: 'Le prove generali',
        story: 'La Serra deve andare avanti anche senza il Berò e tre Dudu. Il Consiglio approva, i Dudu che restano promettono di annaffiare anche i gerani della rampa.',
        rewardEuro: 210000,
        reqs: [
          { key: 'reb_morale', kind: 'morale', n: 85, label: 'Porta il Morale dei Dudu a {n}' },
          { key: 'emp_council', stat: 'council', n: 3, label: 'Rispondi bene a {n} domande del Consiglio' },
        ],
      },
      {
        num: 4,
        icon: '🚀',
        name: 'Il lancio',
        story: 'Tre, due, uno. Dal prato del Maffucci il Missile Maffucci si alza su una colonna di fuoco, e la Versilia diventa piccola piccola.',
        rewardEuro: 0,
        reqs: [{ key: 'emp_buy', kind: 'buy', label: 'Dai il via al lancio del Missile Maffucci (app 🏛️ Impero)' }],
      },
    ],
  },
];

// 🤝 Gli amici del Berò (v5.79.0): 20 NPC con tratto, soprannome/nome vero, particolarità unica, visite, scambi e due carte (Rara al Lv.3, Leggendaria al Lv.5).
// Solo dati. Gli id sono salvati (life.friends, carte f3_/f5_): mai cambiarli.

// Scelte delle visite: bet = a fortuna, act = sicura, no = rifiuti.
const bet = (label, minutes, chance, winMoney, winMorale, winText, loseCost, loseMorale, loseText) => ({ id: 'yes', label, minutes, chance, winMoney, winMorale, winText, loseCost, loseMorale, loseText });
const act = (label, { minutes = 0, cost = 0, money = 0, morale = 0 }, text) => ({ id: 'yes', label, minutes, cost, money, morale, text });
const no = (label, morale, text) => ({ id: 'no', label, morale, text });

export function friendDisplayName(f) {
  if (!f) return '';
  return f.useNickname && f.nickname ? f.nickname : f.realName || f.name;
}

/** Menù vegano temporaneo di Sonia (v5.79.0): 5 piatti a pasto, tutti vincenti, sempre con Verdurine al forno e Pasta al Pomodoro. */
export const SONIA_VEGAN_MENU = {
  pranzo: [
    { id: 'sonia-verdurine-p', name: 'Verdurine al forno', icon: '🥦', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-pomodoro-p', name: 'Pasta al Pomodoro', icon: '🍝', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-burger-ceci-p', name: 'Burger di Ceci', icon: '🥬', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-quinoa-p', name: 'Quinoa e Avocado', icon: '🥗', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-tofu-p', name: 'Tofu alla Piastra', icon: '🌱', tag: 'Vegano', odds: 2.2 },
  ],
  merenda: [
    { id: 'sonia-verdurine-m', name: 'Verdurine al forno', icon: '🥦', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-pomodoro-m', name: 'Pasta al Pomodoro', icon: '🍝', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-hummus-m', name: 'Hummus e Carote', icon: '🥕', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-frullato-m', name: 'Frullato di Spinaci', icon: '🥤', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-gallette-m', name: 'Gallette di Soia Bio', icon: '🌾', tag: 'Vegano', odds: 2.2 },
  ],
  cena: [
    { id: 'sonia-verdurine-c', name: 'Verdurine al forno', icon: '🥦', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-pomodoro-c', name: 'Pasta al Pomodoro', icon: '🍝', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-vellutata-c', name: 'Vellutata di Zucca Bio', icon: '🎃', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-farro-c', name: 'Insalata di Farro', icon: '🥗', tag: 'Vegano', odds: 2.2 },
    { id: 'sonia-seitan-c', name: 'Seitan alle Erbe', icon: '🌱', tag: 'Vegano', odds: 2.2 },
  ],
};

export const FRIENDS = [
  {
    id: 'alex',
    realName: 'Alex',
    name: 'Alex',
    icon: '💻',
    role: 'Lo sviluppatore del gioco (Java & patch al volo)',
    trait: 'Patch al volo: +1 partita extra a Rocket League oggi (ma a volte lascia un bug comico fino a domani!)',
    look: { shirt: 0x1d4ed8, pants: 0x1f2937, hair: 0x3f2a1d },
    trade: 'Ho fatto refactoring anche della mia collezione: scambiamo?',
    cards: { rare: ['☕', 'Alex e il NullPointer', 'Funzionava sulla mia macchina.'], legend: ['💻', 'Alex, Creatore del Casinò', 'Public static void Berò.'] },
    scenes: [
      { id: 'bug', text: 'Alex entra col portatile aperto: «Ho un NullPointerException in produzione su Casinò Berò. Mi aiuti a patcharlo al volo?»', choices: [act('☕ Debug insieme', { minutes: 40, money: 40, morale: 4 }, 'Deploy riuscito! Alex ti sblocca una partita extra su Rocket League oggi.'), no('😴 Il Java non fa per me', -2, 'Alex torna al suo IDE borbottando di classi astratte.')] },
      { id: 'rl', text: 'Alex chiude il portatile: «Pausa dal codice del gioco. Un 1v1 a Rocket League, chi perde paga le pizze.»', choices: [bet('🚗 Accetta la sfida', 25, 0.5, 25, 6, 'Gol all’ultimo secondo: le pizze le paga Alex, più +1 partita bonus su Rocket League!', 25, -2, 'Alex ti fa un flip reset in faccia. Pizze a carico tuo, ma ti regala comunque +1 partita su Rocket League.'), no('😴 Oggi no', -2, 'Alex riapre il portatile: «Meglio, avevo un bug da sistemare.»')] },
    ],
  },
  {
    id: 'diego',
    realName: 'Diego',
    name: 'Diego',
    icon: '🎸',
    role: 'Chitarrista rock',
    trait: 'Volume al massimo: accende la Radio del Berò quando arriva e dà morale extra.',
    look: { shirt: 0x111827, pants: 0x1e293b, hair: 0x1f130b },
    trade: 'Ti do questo, tu mi dai qualcosa: è rock and roll.',
    cards: { rare: ['🎸', 'Diego e l’Assolo Infinito', 'Ancora un giro, raga.'], legend: ['🤘', 'Diego, Dio del Rock', 'Il volume giusto è il massimo.'] },
    scenes: [
      { id: 'prove', text: 'Diego ha la chitarra in spalla: «Stasera prove con la band in garage. Ci serve un pubblico: vieni?»', choices: [act('🤘 Vengo a sentirvi', { minutes: 60, morale: 10 }, 'Assolo di dieci minuti, un vicino chiama i vigili. Serata leggendaria.'), no('🙉 Ho mal di testa', -2, 'Diego se ne va con un assolo di delusione.')] },
      { id: 'note', text: 'Diego accorda la chitarra: «Scommettiamo che indovino ogni canzone dalle prime tre note?»', choices: [bet('🎵 Mettilo alla prova', 15, 0.5, 30, 5, 'Si pianta sulla sigla di un cartone animato: hai vinto!', 30, -2, 'Le indovina tutte, anche le pubblicità. Paghi tu.'), no('😴 Lascia stare', -1, 'Diego suona da solo sul divano per mezz’ora.')] },
    ],
  },
  {
    id: 'mauro',
    realName: 'Maurizio',
    nickname: 'Il Mauro',
    useNickname: true,
    name: 'Il Mauro',
    icon: '🎉',
    role: 'Il festaiolo',
    trait: 'After improvvisato: porta coriandoli, sposta la nanna avanti di +1 ora e ti regala la Nottata senza malus!',
    look: { shirt: 0xf97316, pants: 0x1f2937, hair: 0x2b1a10 },
    trade: 'A una festa ho vinto questa: te la cambio volentieri.',
    cards: { rare: ['🍹', 'Il Mauro all’Aperitivo', 'Uno e poi andiamo.'], legend: ['🪩', 'Il Mauro, Re della Festa', 'La festa inizia quando arrivo io.'] },
    scenes: [
      { id: 'spiaggia', text: 'Il Mauro ha una cassa bluetooth sotto il braccio: «Festa in spiaggia stasera, la musica la porto io. Ci sei?»', choices: [act('🪩 Andiamo!', { minutes: 90, cost: 30, morale: 10 }, 'Tramonto, musica e balli fino a tardi. Stasera Nottata senza malus!'), no('🛋️ Resto a casa', -3, 'Il Mauro ti manda video della festa per tutta la sera.')] },
      { id: 'aperitivo', text: 'Il Mauro ti trascina per un braccio: «Aperitivo lungo? Offri tu il primo giro, il secondo lo offro io.»', choices: [act('🍹 Primo giro mio', { minutes: 45, cost: 20, morale: 6 }, 'Il secondo giro non arriva mai, ma stasera hai +1 ora prima di dormire e Nottata senza malus!'), no('🙅 Stasera no', -2, 'Il Mauro trova altri tre amici in due minuti.')] },
    ],
  },
  {
    id: 'sandro',
    realName: 'Sandro',
    name: 'Sandro',
    icon: '🔧',
    role: 'Riparatore di Elettrodomestici',
    trait: 'Ripara tutto, ma con calma: quando si rompe la cucina della Friggitora va chiamato 3 volte e pagato profumatamente. In visita ti sistema la Jeep gratis e ti azzera una bolletta in scadenza!',
    look: { shirt: 0x2563eb, pants: 0x1e3a8a, hair: 0x5b3a1e, longHair: true },
    trade: 'Ho trovato questa dentro una lavatrice. Scambio?',
    cards: { rare: ['🔧', 'Sandro e la Chiave Inglese', 'Vengo in giornata. (Non viene.)'], legend: ['🦁', 'Sandro, Criniera d’Oro', 'Capelli mai tagliati, frigoriferi mai persi.'] },
    scenes: [
      { id: 'tubo', text: 'Sandro si lega i capelli: «Ti fa le bizze la lavatrice? Te la sistemo io, e già che ci sono do un’occhiata a Jeep e bollette.»', choices: [act('🔧 Grazie Sandro', { minutes: 30, money: 25, morale: 5 }, 'In dieci minuti è tutto sistemato a regola d’arte.'), no('🚿 Va bene così', -1, 'Sandro scuote la criniera e se ne va.')] },
      { id: 'capelli', text: 'Sandro si sistema la chioma: «Scommettiamo che non mi taglio i capelli finché la Juve non vince lo Scudetto?»', choices: [bet('🤝 Scommessa!', 10, 0.5, 20, 4, 'Stretta di mano. Per stavolta vinci tu (e ti dà pure una mano con i conti di casa)!', 20, -1, 'Ti fa notare che ha già vinto lui. Paghi la birra, ma ti sistema comunque casa.'), no('😅 Non scommetto', -1, 'Sandro ride e si rifà la coda.')] },
    ],
  },
  {
    id: 'paolo',
    realName: 'Paolo',
    name: 'Paolo',
    icon: '🤖',
    role: 'Informatico, esperto di AI',
    trait: 'Previsione dell’IA: prova a indovinare un piatto di oggi (a volte ci prende, a volte allucina!).',
    look: { shirt: 0x0f172a, pants: 0x334155, hair: 0x111111 },
    trade: 'Il mio modello dice che questo scambio ti conviene.',
    cards: { rare: ['🧠', 'Paolo e la Rete Neurale', 'Ha imparato a fare il caffè.'], legend: ['🤖', 'Paolo, Signore delle IA', 'Ho chiesto all’IA: dice che sei forte.'] },
    scenes: [
      { id: 'ai', text: 'Paolo ha un tablet in mano: «Ho addestrato un’IA che indovina il piatto della Friggitora. Scommettiamo che ci prende?»', choices: [bet('🧠 Proviamola', 20, 0.45, 35, 6, 'L’IA elabora la previsione del giorno! Paolo è commosso.', 20, -2, 'L’IA sputa fuori una previsione sul piatto di oggi, vediamo se ci ha preso davvero.'), no('🙄 Non mi fido', -1, 'Paolo prende appunti: «Dati di addestramento insufficienti.»')] },
      { id: 'server', text: 'Paolo: «Mi aiuti a montare un server in garage? In cambio faccio girare il modello sul menù di oggi!»', choices: [act('🖥️ Diamoci dentro', { minutes: 50, money: 30, morale: 3 }, 'Ventole al massimo e luci blu ovunque: il modello sputa la sua previsione!'), no('🔌 Oggi no', -1, 'Paolo lo monta da solo e ti manda le foto.')] },
    ],
  },
  {
    id: 'tommaso',
    realName: 'Tommaso',
    name: 'Tommaso',
    icon: '🛋️',
    role: 'Disoccupato senza uno scopo',
    trait: 'Abuso di divano: dopo la visita resta sul tuo divano per 2 giorni a non fare niente! Ogni giorno puoi parlarci o mandarlo via.',
    look: { shirt: 0x6b7280, pants: 0x374151, hair: 0x4a3222 },
    trade: 'Non so che farmene, magari a te serve.',
    cards: { rare: ['🛋️', 'Tommaso sul Divano', 'Domani cerco, giuro.'], legend: ['🌀', 'Tommaso, il Senza Meta', 'Dove vado? Boh, ma ci vado con stile.'] },
    scenes: [
      { id: 'niente', text: 'Tommaso si butta sul divano: «Non ho niente da fare. Tu? Facciamo niente insieme?»', choices: [act('😌 Facciamo niente', { minutes: 60, morale: 5 }, 'Un’ora a fissare il soffitto. Tommaso però decide di restare sul tuo divano per i prossimi 2 giorni!'), no('🏃 Ho da fare', -1, 'Tommaso fa finta di non sentirti e si piazza sul tuo divano per i prossimi 2 giorni.')] },
      { id: 'idea', text: 'Tommaso ha gli occhi che brillano: «Ho un’idea per fare soldi. Mi servono solo 50 euro.»', choices: [bet('💸 Ci sto', 10, 0.3, 80, 6, 'Incredibile: l’idea funziona! Per festeggiare si accampa sul tuo divano per 2 giorni.', 50, -3, 'L’idea era vendere ghiaccio d’inverno. Soldi persi, e resta pure sul tuo divano per 2 giorni.'), no('🙅 Neanche per sogno', 0, 'Tommaso si offende… e si piazza comunque sul tuo divano per 2 giorni.')] },
    ],
  },
  {
    id: 'adriano',
    realName: 'Adriano',
    nickname: 'Flanker',
    useNickname: true,
    name: 'Flanker',
    icon: '🌹',
    role: 'Gigolò, seduttore di professione',
    trait: 'Lista VIP: −50% sulla prossima serata PEC (anche se oggi non ne hai!) e sul conto della cena di compleanno di oggi!',
    look: { shirt: 0x7f1d1d, pants: 0x111827, hair: 0x0b0b0b, suit: true },
    trade: 'Una persona speciale mi ha regalato questo. Te lo cedo.',
    cards: { rare: ['🌹', 'Flanker e la Rosa', 'Una per ogni appuntamento.'], legend: ['💋', 'Flanker, Cuore Infranto', 'Non ho mai detto di no a nessuno.'] },
    scenes: [
      { id: 'lezione', text: 'Flanker si aggiusta il colletto: «Vuoi entrare in Lista VIP stasera? La prima lezione di seduzione è gratis.»', choices: [act('😏 Insegnami', { minutes: 30, morale: 6 }, 'Sei in Lista VIP! Oggi serate PEC e cene di compleanno a metà prezzo.'), no('🙈 No grazie', -1, 'Flanker ti fa l’occhiolino ed esce.')] },
      { id: 'jeep', text: 'Flanker: «Stasera ho tre appuntamenti. Mi presti la macchina? Ti metto in Lista VIP in cambio.»', choices: [bet('🔑 Prendila', 10, 0.5, 40, 4, 'Te la riporta col pieno, una mancia e la Lista VIP attiva oggi!', 30, -2, 'Torna che profuma di dieci profumi diversi, ma almeno ti ha messo in Lista VIP oggi.'), no('🚫 La macchina no', -1, 'Flanker chiama un taxi senza perdere il sorriso.')] },
    ],
  },
  {
    id: 'sonia',
    realName: 'Sonia',
    name: 'Sonia',
    icon: '🥦',
    role: 'Vegana, alta 1,20',
    trait: 'Invasione vegana: finché è in casa il menù diventa tutto vegano (Verdurine al forno, Pasta al Pomodoro e altri 3) e ogni scelta vince!',
    look: { shirt: 0x16a34a, pants: 0x14532d, hair: 0x7c2d12, longHair: true, scale: 0.64 },
    trade: 'Ti offro questo, solo se lo scambio è cruelty free.',
    cards: { rare: ['🥦', 'Sonia e il Burger di Ceci', 'Zero animali, tanta proteina.'], legend: ['🌱', 'Sonia, Gigante Verde', 'Piccola di statura, enorme di principi.'] },
    scenes: [
      { id: 'burger', text: 'Sonia appoggia una borsa di verdure: «Ho già cambiato il menù in Cucina: solo piatti vegani oggi! Assaggi il burger di ceci?»', choices: [act('🥦 Assaggio (a denti stretti)', { minutes: 30, morale: 5 }, 'Non è carne, ma almeno per oggi te la sei cavata senza litigare.'), no('🍗 Io voglio la carne!', -2, 'Sonia ti guarda dal basso con una severità enorme e se ne va.')] },
      { id: 'mensola', text: 'Sonia indica in alto: «Mi prendi quel barattolo di quinoa? Intanto ho preparato le verdurine al forno in cucina!»', choices: [act('🫙 Eccolo', { minutes: 15, money: 15, morale: 3 }, 'Le prendi il barattolo, lei ti lascia una busta e toglie finalmente il menù vegano.'), no('🙃 Sali sulla sedia', -2, 'Sonia sale sulla sedia, lo prende e se ne va offesa.')] },
    ],
  },
  {
    id: 'alessio',
    realName: 'Alessio',
    nickname: 'Il Cocco',
    useNickname: true,
    name: 'Il Cocco',
    icon: '♠️',
    role: 'Giocatore di poker, amico del Polpo',
    trait: 'Al tavolo del Polpo: quando è in casa siede al tavolo Poker, ti dà XP col Polpo e ti svela i suoi bluff oggi!',
    look: { shirt: 0x1e1b4b, pants: 0x111827, hair: 0x2a1a0e },
    trade: 'Al tavolo ho vinto questo. Scambiamo da gentiluomini?',
    cards: { rare: ['♠️', 'Il Cocco al River', 'Call. Sempre call.'], legend: ['🐙', 'Il Cocco, Allievo del Polpo', 'Otto tentacoli di esperienza in due mani.'] },
    scenes: [
      { id: 'headsup', text: 'Il Cocco mescola un mazzo: «Mi sono appena seduto al tavolo col Polpo. Un heads-up veloce prima?»', choices: [bet('🃏 Dai le carte', 30, 0.45, 45, 6, 'Lo leggi come un libro: +20 XP col Polpo e oggi vedi i suoi bluff al tavolo!', 40, -3, 'Full di donne contro la tua doppia coppia. Il Polpo applaude (+20 XP Polpo e tell attivi oggi).'), no('🙅 Non gioco con te', -1, 'Il Cocco sorride: «Saggio. Ci vediamo al tavolo del Polpo.»')] },
      { id: 'tell', text: 'Il Cocco abbassa la voce: «Ti spiego come capire quando il Polpo bluffa oggi. Mi offri il caffè?»', choices: [act('☕ Offro io', { minutes: 20, cost: 5, morale: 4 }, 'Adesso sai che quando bluffa muove il terzo tentacolo: tell del Polpo attivi oggi e +20 XP Polpo!'), no('🤐 Non voglio saperlo', -1, 'Il Cocco si stringe nelle spalle e torna al tavolo.')] },
    ],
  },
  {
    id: 'gabnat',
    realName: 'Gabriele e Natalia',
    name: 'Gabriele e Natalia',
    icon: '💑',
    role: 'Coppia inseparabile: non si staccano mai',
    trait: 'In due vale doppio: +50% XP amicizia e 2 Power-Up gratis se accetti, ma doppio malus morale se li rifiuti!',
    look: { shirt: 0x0f766e, pants: 0x1f2937, hair: 0x3b2412 },
    look2: { shirt: 0xdb2777, pants: 0x312e81, hair: 0x7c2d12, longHair: true },
    trade: 'Abbiamo deciso insieme: questo è per te, se ci dai qualcosa in cambio.',
    cards: { rare: ['💑', 'Gabriele e Natalia', 'Sempre in due, anche dal dentista.'], legend: ['💞', 'Gabriele e Natalia, Per Sempre', 'Due nomi, un solo cuore.'] },
    scenes: [
      { id: 'cena', text: 'Gabriele e Natalia, mano nella mano: «Ti invitiamo a cena da noi! Ti abbiamo preso pure due regalini.»', choices: [act('🍝 Vengo volentieri', { minutes: 60, cost: 15, morale: 7 }, 'Finiscono uno le frasi dell’altra per tutta la sera, e ti lasciano 2 Power-Up!'), no('🙏 Un’altra volta', -6, 'Si offendono entrambi all’unisono (doppio malus morale!).')] },
      { id: 'carte', text: 'Natalia: «Giochiamo a carte?» Gabriele: «Noi due contro te!»', choices: [bet('🃏 Due contro uno', 25, 0.4, 40, 6, 'Battuti in due! Litigano cinque secondi, poi si abbracciano e ti regalano 2 Power-Up.', 25, -2, 'Si fanno i segni sotto il tavolo, ma ti lasciano comunque 2 Power-Up di consolazione.'), no('😅 Non è giusto', -6, 'Si offendono entrambi (doppio malus morale!) e giocano tra di loro.')] },
    ],
  },
  {
    id: 'marco',
    realName: 'Marco',
    nickname: 'Marcino',
    useNickname: true,
    name: 'Marcino',
    icon: '👾',
    role: 'Nerd che non stacca mai',
    trait: 'Sessione in co-op: ricarica le partite giornaliere di una tua console e dà +25% sui drop del PC oggi!',
    look: { shirt: 0x581c87, pants: 0x1f2937, hair: 0x1c1917 },
    trade: 'Ho un doppione nella mia collezione: te lo scambio.',
    cards: { rare: ['🎧', 'Marcino alle 4 di Notte', 'Ancora una partita.'], legend: ['👾', 'Marcino, Leggenda Online', 'Sono offline solo quando dormo. Cioè mai.'] },
    scenes: [
      { id: 'maratona', text: 'Marcino ha le occhiaie fino al mento: «Sono a 47 ore di gioco. Mi fai compagnia per la quarantottesima?»', choices: [act('🎮 Ci sto', { minutes: 60, morale: 5 }, 'Dungeon epico! Marcino ti ricarica le partite su console e boosta i drop al PC oggi (+25%).'), no('😴 Vai a dormire, Marcino', -1, 'Marcino ti guarda come se avessi bestemmiato.')] },
      { id: 'quiz', text: 'Marcino: «Quiz di cultura nerd. Se sbagli paghi tu le bibite, ma ti sistemo le console.»', choices: [bet('🧠 Fammi la domanda', 15, 0.4, 30, 5, 'Sai il nome del cavallo dell’eroe di Hyrule: Marcino è sotto shock e ti ricarica console + PC!', 20, -2, 'Ti chiede la data di uscita di un gioco del 1994. Bibite tue, ma ti ricarica comunque console + PC.'), no('🙅 Perdo sicuro', -1, 'Marcino si risponde da solo, tutte giuste.')] },
    ],
  },
  {
    id: 'arianna',
    realName: 'Arianna',
    name: 'Arianna',
    icon: '💅',
    role: 'Estetista',
    trait: 'Ritocco da Campione: −25% sui vestiti dell’Armadio 3D e sulle vernici Jeep per tutto il giorno!',
    look: { shirt: 0xf472b6, pants: 0x4c1d95, hair: 0xfbbf24, longHair: true },
    trade: 'Una cliente mi ha lasciato questo: lo cambi con me?',
    cards: { rare: ['💅', 'Arianna e lo Smalto', 'Asciuga in tre minuti.'], legend: ['✨', 'Arianna, Fata della Bellezza', 'Nessun sopracciglio è perduto.'] },
    scenes: [
      { id: 'mani', text: 'Arianna apre la valigetta: «Siediti, ti sistemo le mani. Un Campione deve essere curato.»', choices: [act('💅 Fai pure', { minutes: 30, cost: 10, morale: 6 }, 'Mani perfette! Oggi hai −25% su Armadio 3D e vernici Jeep.'), no('🙅 Mani da lavoratore', -1, 'Arianna sospira: «Prima o poi cederai.»')] },
      { id: 'sopracciglia', text: 'Arianna ti fissa: «Quelle sopracciglia sono un crimine. Me le lasci sistemare?»', choices: [bet('😬 Va bene', 20, 0.65, 25, 6, 'Sembri un attore! E oggi hai −25% su Armadio 3D e vernici Jeep.', 15, -2, 'Ne è rimasto uno e mezzo, ma per farsi perdonare ti fa −25% su Armadio 3D e vernici Jeep oggi.'), no('🚫 Non si toccano', -1, 'Arianna se le segna in agenda per la prossima volta.')] },
    ],
  },
  {
    id: 'alberto',
    realName: 'Alberto',
    name: 'Alberto',
    icon: '🚬',
    role: 'Fuma una sigaretta dopo l’altra',
    trait: 'Pausa sigaretta: dura solo 5 minuti e dal balcone sente l’odore del piatto della Friggitora (indizio gratis!).',
    look: { shirt: 0x78716c, pants: 0x292524, hair: 0x57534e },
    trade: 'L’ho trovata nel pacchetto. Te la scambio.',
    cards: { rare: ['🚬', 'Alberto sul Balcone', 'Solo una, poi smetto.'], legend: ['🌫️', 'Alberto, Signore della Nebbia', 'Dove c’è fumo, c’è Alberto.'] },
    scenes: [
      { id: 'balcone', text: 'Alberto tira fuori il pacchetto: «Esco 5 minuti sul balcone. Mi fai compagnia? Da lì si sente cosa sta cucinando la Friggitora.»', choices: [act('🌬️ Ti tengo compagnia', { minutes: 5, morale: 2 }, 'Ti racconta mezza vita tra una nuvola e l’altra, e annusa il piatto dalla finestra!'), no('😷 Io sto dentro', 0, 'Alberto esce da solo. Torna dopo tre sigarette.')] },
      { id: 'smettere', text: 'Alberto: «Scommettiamo che smetto di fumare per una settimana intera?»', choices: [bet('🤝 Scommetto su di te', 5, 0.3, 50, 6, 'Una settimana senza! E intanto dal balcone ti ha pure passato un indizio sui piatti.', 25, -1, 'Dopo due ore era già sul balcone, ma almeno ti ha soffiato l’odore del piatto.'), no('😂 Non ci credo', 0, 'Alberto si offende e si accende una sigaretta.')] },
    ],
  },
  {
    id: 'matteo',
    realName: 'Matteo',
    nickname: 'Il Panta',
    useNickname: true,
    name: 'Il Panta',
    icon: '🏔️',
    role: 'L’eremita',
    trait: 'Benedizione della montagna: ti protegge dalla prossima visita del Babbo o dal prossimo guasto alla Jeep!',
    look: { shirt: 0x65a30d, pants: 0x3f6212, hair: 0x6b4f2a, longHair: true },
    trade: 'In montagna non mi serve. A te sì.',
    cards: { rare: ['🏔️', 'Il Panta sulla Vetta', 'Il WiFi qui non arriva.'], legend: ['🧘', 'Il Panta, il Saggio Eremita', 'Chi cerca il silenzio trova se stesso.'] },
    scenes: [
      { id: 'pane', text: 'Il Panta è sceso dalla montagna, la barba piena di foglie: «Passavo di qui. Hai del pane?»', choices: [act('🍞 Prendi pure', { minutes: 20, cost: 5, morale: 4 }, 'Ti benedice con un proverbio incomprensibile: oggi sei protetto da Babbo e guasti Jeep!'), no('🙅 Finito', -1, 'Il Panta annuisce e torna in montagna senza una parola.')] },
      { id: 'silenzio', text: 'Il Panta si siede a gambe incrociate: «Gara di silenzio. Chi parla per primo paga.»', choices: [bet('🤐 Accetto', 30, 0.35, 40, 5, 'Il Panta parla per primo, per dirti “bravo” e darti la sua benedizione contro Babbo e guasti!', 20, -2, 'Resisti venti minuti, poi starnutisci. Paghi, ma ti lascia comunque la benedizione della montagna.'), no('🗣️ Non ce la faccio', -1, 'Il Panta sorride in silenzio. Era già la gara.')] },
    ],
  },
  {
    id: 'guiscardo',
    realName: 'Guiscardo',
    name: 'Guiscardo',
    icon: '🍔',
    role: 'Dipendente del McDonald’s',
    trait: 'Fine turno al Mc: quando passa a trovarti porta un sacchetto di avanzi (2 Power-Up gratis!).',
    look: { shirt: 0xb91c1c, pants: 0x111827, hair: 0x4a3222 },
    trade: 'Me l’hanno lasciato sul vassoio al McDrive. Scambio?',
    cards: { rare: ['🍔', 'Guiscardo al McDrive', 'Vuole anche le patatine e la bibita?'], legend: ['🍟', 'Guiscardo, Dipendente del Mese', 'Il gelato è rotto, ma il sorriso mai.'] },
    scenes: [
      { id: 'avanzi', text: 'Guiscardo arriva ancora con la divisa del McDonald’s e un sacchetto caldissimo: «Fine turno! Sono avanzati Crispy e nuggets, li mangiamo?»', choices: [act('🍔 Assalto al sacchetto!', { minutes: 20, morale: 7 }, 'Festa di panini e salse! Dentro il sacchetto trovi anche 2 Power-Up a sorpresa.'), no('😐 Oggi niente Mc', -2, 'Guiscardo sospira: «La macchina del gelato era comunque rotta.»')] },
      { id: 'mcdrive', text: 'Guiscardo tira fuori il cronometro: «Scommettiamo che preparo un menù intero in 25 secondi netti?»', choices: [bet('🍟 Vai col cronometro!', 10, 0.5, 30, 6, 'Sbaglia a mettere la salsa agrodolce: vinci tu, più 2 Power-Up dal sacchetto!', 15, -2, 'Ventidue secondi e ti chiede pure “Vuole il McFlurry?”. Paghi, ma ti lascia 2 Power-Up.'), no('🏃 Passo', -1, 'Guiscardo si mangia le patatine fredde da solo.')] },
    ],
  },
  {
    id: 'giordano',
    realName: 'Giordano',
    name: 'Giordano',
    icon: '🍕',
    role: 'Il pizzaiolo',
    trait: 'Forno acceso: ti lascia +1 Annusa il Corridoio gratis e morale alto!',
    look: { shirt: 0xf8fafc, pants: 0x1f2937, hair: 0x1c1917, apron: 0xffffff },
    trade: 'Una pizza e questo, in cambio di qualcosa di tuo?',
    cards: { rare: ['🍕', 'Giordano e la Margherita', 'Ventiquattro ore di lievitazione.'], legend: ['🔥', 'Giordano, Maestro del Forno', 'Quattrocentocinquanta gradi di passione.'] },
    scenes: [
      { id: 'margherita', text: 'Giordano entra con un cartone fumante: «Ti ho portato una margherita appena sfornata. Assaggia!»', choices: [act('🍕 Che profumo', { minutes: 15, morale: 6 }, 'Cornicione perfetto! E col profumo del forno ti lascia pure +1 👃 Annusa il Corridoio.'), no('🙅 Sono a dieta', -2, 'Giordano se la mangia davanti a te, fetta dopo fetta.')] },
      { id: 'lancio', text: 'Giordano tira fuori un panetto: «Gara di impasto: chi fa volare la pizza più in alto vince.»', choices: [bet('🫓 Lancio!', 20, 0.35, 35, 6, 'La tua pizza sfiora il soffitto. Giordano applaude e ti regala +1 👃 Annusa il Corridoio!', 15, -2, 'La tua pizza finisce sul lampadario, ma ti lascia comunque +1 👃 Annusa il Corridoio.'), no('😅 Non ci provo', -1, 'Giordano fa tre giri e la riprende al volo. Applausi.')] },
    ],
  },
  {
    id: 'michele',
    realName: 'Michele',
    nickname: 'Il Billy',
    useNickname: true,
    name: 'Il Billy',
    icon: '🧢',
    role: 'Runner col cappellino blu, non smette mai di correre',
    trait: 'Scatto del Billy: corre a 1,9× per casa! Se lo acchiappi ti carica e ti muovi +20% più veloce per tutto il giorno!',
    look: { shirt: 0x22d3ee, pants: 0x0f172a, hair: 0x3f2a1d },
    trade: 'L’ho trovato correndo. Ti va uno scambio veloce?',
    cards: { rare: ['🧢', 'Il Billy in Allenamento', 'Ancora un chilometro col cappellino blu.'], legend: ['🏃', 'Il Billy, l’Inarrestabile', 'Non si è mai fermato, nemmeno per la foto.'] },
    scenes: [
      { id: 'corsa', text: 'Il Billy saltella sul posto sistemandosi il cappellino blu: «Facciamo un giro di corsa? Solo quindici chilometri.»', choices: [act('👟 Andiamo', { minutes: 60, morale: 8 }, 'Arrivi distrutto ma carico a molla: oggi ti muovi +20% più veloce per casa!'), no('🛋️ Corro col pensiero', -1, 'Il Billy è già sparito in fondo alla strada.')] },
      { id: 'isolato', text: 'Il Billy: «Scommettiamo che faccio il giro dell’isolato prima che tu finisca il caffè?»', choices: [bet('☕ Vai!', 5, 0.3, 30, 4, 'Si ferma a raccogliere il cappellino blu: vinci tu e prendi +20% velocità per oggi!', 15, -1, 'Torna prima che lo zucchero si sciolga, ma ti carica comunque: +20% velocità oggi!'), no('😂 Non ho chance', 0, 'Il Billy fa il giro lo stesso, per allenamento.')] },
    ],
  },
  {
    id: 'walter',
    realName: 'Walter',
    name: 'Walter',
    icon: '🛒',
    role: 'Cassiere della LIDL',
    trait: 'Sottocosto LIDL: −20% sui Consumabili del Negozio! Al Lv.2 sblocca la 🥫 Kong Strong al Minifrigo (+25% velocità tutto il giorno)!',
    look: { shirt: 0x1d4ed8, pants: 0x1e3a8a, hair: 0x9ca3af },
    trade: 'Era in offerta, ne ho presi due. Te ne cedo uno.',
    cards: { rare: ['🛒', 'Walter alla Cassa', 'Ha la tessera fedeltà?'], legend: ['🏷️', 'Walter, Re delle Offerte', 'Il prezzo più basso, sempre.'] },
    scenes: [
      { id: 'offerte', text: 'Walter, ancora con la divisa LIDL: «Oggi volantino sottocosto! Ti attivo lo sconto −20% sui Consumabili?»', choices: [act('🎁 Sì, grazie', { minutes: 10, money: 20, morale: 3 }, 'Volantino attivato! −20% sui Consumabili del Negozio per tutto il giorno.'), no('🙅 Non mi servono', -1, 'Walter li prende tutti lui.')] },
      { id: 'cassa', text: 'Walter: «Scommettiamo che passo cinquanta prodotti alla cassa in un minuto?»', choices: [bet('⏱️ Cronometro alla mano', 10, 0.55, 30, 5, 'Quarantanove secondi! Applausi dalla fila e sconto −20% sui Consumabili oggi.', 20, -1, 'Si blocca sul codice della frutta sfusa, ma ti lascia comunque il −20% sui Consumabili oggi.'), no('😴 Ci credo', -1, 'Walter lo fa lo stesso con la spesa di casa tua.')] },
    ],
  },
  {
    id: 'lelito',
    realName: 'Lelito',
    name: 'Lelito',
    icon: '🌿',
    role: 'Cugino del Berò, pelato, occhi rossi e relax',
    trait: 'Rallentatore del Cugino: le azioni consumano il 25% di minuti in meno oggi (e con la fame chimica indizio gratis sui piatti!).',
    look: { shirt: 0x15803d, pants: 0x1f2937, bald: true },
    trade: 'Oh cugi, questa mi è rimasta sul tavolino: facciamo cambio?',
    cards: { rare: ['🌿', 'Lelito sul Divano', 'Occhi rossi, pensieri lenti.'], legend: ['💨', 'Lelito, Cugino del Relax', 'Calma cugi, c’è sempre tempo.'] },
    scenes: [
      { id: 'chill', text: 'Lelito entra con gli occhi rossi e un sorriso larghissimo: «Oh cugi, mi sono acceso una cosa rilassante sul balcone. Ti siedi mezz’ora con me?»', choices: [act('🌿 Relax col cugino', { minutes: 30, morale: 7 }, 'Mezz’ora di risate sul niente: oggi il tempo scorre al rallentatore (−25% minuti sulle azioni)!'), no('🏃 Ho da fare, cugi', -1, 'Lelito annuisce lentissimo: «Tranquillo cugi, ci becchiamo dopo… forse.»')] },
      { id: 'fame', text: 'Lelito fissa il frigo aperto da cinque minuti: «Cugi, fame chimica assurda. Scommettiamo che indovino cos’ha lasciato la Friggitora sul ripiano in fondo?»', choices: [bet('🍕 Scommettiamo', 15, 0.5, 35, 6, 'Sbaglia alla grande: paga lui le schiacciatine, rallenta il tempo e ti svela un indizio sul piatto!', 20, -1, 'Ci prende con gli occhi socchiusi: offri gli snack, ma il tempo rallenta e sveli un indizio sul piatto.'), no('😅 Chiudi il frigo', -1, 'Lelito prende due grissini e sparisce in una nuvoletta.')] },
    ],
  },
  {
    id: 'valerio',
    realName: 'Valerio',
    name: 'Valerio',
    icon: '🥕',
    role: 'Vegano, capelli arancioni e R moscia · ti manda subito a letto!',
    trait: 'Emergenza Valerio: appena spawna il Berò molla qualsiasi cosa stia facendo e scappa subito a letto!',
    forcedSleep: true,
    look: { shirt: 0x22c55e, pants: 0x365314, hair: 0xf97316 },
    trade: 'FigaVo, Bevò! Questo è centopevcento vegano, zio peVa: scambiamo?',
    cards: { rare: ['🥕', 'Valerio e la R Moscia', 'FigaVo, Bevò, devi pvovave il tofu bio!'], legend: ['🛏️', 'Valerio, Fine della Giornata', 'Zio peVa, appena avviva lui tutti a letto!'] },
    scenes: [
      { id: 'seitan', text: 'Valerio entra con i capelli arancioni che brillano e una teglia fumante: «FigaVo, Bevò! Ti ho povtato il mio seitan biovegano alla cuvcuma, zio peVa, e voglio pavlavti pev tve ove della dieta cwuelty-fwee!»', choices: [] },
      { id: 'tofu', text: 'Valerio si piazza in mezzo alla stanza agitando delle carote: «Zio peVa, Bevòòò! Ho pvepavato una pvesentazione sul tofu a kilometvo zevo. FigaVo, siediti che ci vogliono almeno due ove!»', choices: [] },
      { id: 'figavo', text: 'Valerio apre la povta senza bussave: «FigaVo! Zio peVa, Bevò, oggi ho fatto il pane con la favina di gvano antico. FigaVo davveVo! Assaggia, poi a nanna eh!»', choices: [] },
    ],
  },
];

export function getFriendById(id) {
  return FRIENDS.find((f) => f.id === id) || null;
}

/**
 * v5.77.0: spawn ogni 15 minuti dalle 12:00 alle 20:00.
 * v5.116.0: più visite: slotChance 0,029 → 0,06 e massimo 3 al giorno = media ~1,3 al giorno (~1,7 se ci parli subito), prima ~0,75.
 */
export const FRIEND_VISIT = {
  fromMin: 12 * 60,
  toMin: 20 * 60,
  stepMin: 15,
  slotChance: 0.06,
  questBoost: 4, // v5.106.0: × slotChance con la Prova degli Amici (ancora più visite)
  maxPerDay: 3,
  stayMin: 180,
  unmetWeight: 2.5,
};

/** Livelli dell'amicizia (v5.72.0): 100 XP a livello, fino al 5. */
export const FRIEND_LEVELS = {
  xpPerLevel: 100,
  max: 5,
  visitXp: 40, // visita con una scelta fatta insieme
  declineXp: 10, // visita rifiutata
  drinkXp: 25, // 🍻 Offri da bere (1 al giorno per amico)
  drinkPrice: 300,
  drinkMinutes: 20,
  tradeXp: 20, // scambio accettato
  lv2Cash: 150,
  lv4Cash: 400,
  lv5Passive: 1, // +1% fisso per ogni amico al Lv.5 (fuori dal tetto)
  oldVisitXp: 45, // salvataggi vecchi: visite fatte × 45
};

export const FRIEND_TITLES = ['Da conoscere', 'Conoscente', 'Amico', 'Buon amico', 'Amico stretto', 'Amico per la vita'];

export const FRIEND_PERKS = [
  { lv: 2, text: (f) => f?.id === 'walter' ? 'Amico: busta, scambi e sblocca 🥫 Kong Strong al Minifrigo (+25% velocità!)' : 'Amico: ti lascia una busta e comincia a proporti scambi' },
  { lv: 3, text: (f) => `Carta Rara di ${f.name}` },
  { lv: 4, text: () => 'Amico stretto: un’altra busta, e a ogni visita ti lascia anche un Power-Up' },
  { lv: 5, text: (f) => `Carta Leggendaria di ${f.name} e +1% fisso sulle vincite` },
];

/** Scambi (dal Lv.2): ogni giorno, a fortuna, un amico ti propone qualcosa che non hai. */
export const FRIEND_TRADE = { chance: 0.6, minLevel: 2 };

export function friendCardIds(id) {
  return { rare: `f3_${id}`, legend: `f5_${id}` };
}

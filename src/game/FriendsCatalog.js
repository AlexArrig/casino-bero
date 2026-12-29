// 🤝 Gli amici del Berò (v5.77.0): 20 NPC con tratto, visite, scambi e due carte (Rara al Lv.3, Leggendaria al Lv.5).
// Solo dati. Gli id sono salvati (life.friends, carte f3_/f5_): mai cambiarli. 'mauro' = Maurizio, 'michele' = Il Billy.

// Scelte delle visite: bet = a fortuna, act = sicura, no = rifiuti.
const bet = (label, minutes, chance, winMoney, winMorale, winText, loseCost, loseMorale, loseText) => ({ id: 'yes', label, minutes, chance, winMoney, winMorale, winText, loseCost, loseMorale, loseText });
const act = (label, { minutes = 0, cost = 0, money = 0, morale = 0 }, text) => ({ id: 'yes', label, minutes, cost, money, morale, text });
const no = (label, morale, text) => ({ id: 'no', label, morale, text });

export const FRIENDS = [
  {
    id: 'alex',
    name: 'Alex',
    icon: '💻',
    role: 'Sviluppatore Java',
    look: { shirt: 0x1d4ed8, pants: 0x1f2937, hair: 0x3f2a1d },
    trade: 'Ho fatto refactoring anche della mia collezione: scambiamo?',
    cards: { rare: ['☕', 'Alex e il NullPointer', 'Funzionava sulla mia macchina.'], legend: ['💻', 'Alex, Architetto Java', 'Public static void Berò.'] },
    scenes: [
      { id: 'bug', text: 'Alex entra col portatile aperto: «Ho un NullPointerException in produzione da tre giorni. Mi aiuti a trovarlo?»', choices: [act('☕ Debug insieme', { minutes: 40, money: 40, morale: 4 }, 'Lo trovate dopo un’ora: era una variabile mai inizializzata. Alex ti offre la cena per ringraziarti.'), no('😴 Il Java non fa per me', -2, 'Alex torna al suo IDE borbottando di classi astratte.')] },
      { id: 'rl', text: 'Alex chiude il portatile: «Pausa dal codice. Un 1v1 a Rocket League, chi perde paga le pizze.»', choices: [bet('🚗 Accetta la sfida', 25, 0.5, 25, 6, 'Gol all’ultimo secondo: le pizze le paga Alex!', 25, -2, 'Alex ti fa un flip reset in faccia. Pizze a carico tuo.'), no('😴 Oggi no', -2, 'Alex riapre il portatile: «Meglio, avevo un bug da sistemare.»')] },
    ],
  },
  {
    id: 'diego',
    name: 'Diego',
    icon: '🎸',
    role: 'Chitarrista rock',
    look: { shirt: 0x111827, pants: 0x1e293b, hair: 0x1f130b },
    trade: 'Ti do questo, tu mi dai qualcosa: è rock and roll.',
    cards: { rare: ['🎸', 'Diego e l’Assolo Infinito', 'Ancora un giro, raga.'], legend: ['🤘', 'Diego, Dio del Rock', 'Il volume giusto è il massimo.'] },
    scenes: [
      { id: 'prove', text: 'Diego ha la chitarra in spalla: «Stasera prove con la band in garage. Ci serve un pubblico: vieni?»', choices: [act('🤘 Vengo a sentirvi', { minutes: 60, morale: 8 }, 'Assolo di dieci minuti, un vicino chiama i vigili. Serata leggendaria.'), no('🙉 Ho mal di testa', -2, 'Diego se ne va con un assolo di delusione.')] },
      { id: 'note', text: 'Diego accorda la chitarra: «Scommettiamo che indovino ogni canzone dalle prime tre note?»', choices: [bet('🎵 Mettilo alla prova', 15, 0.5, 30, 5, 'Si pianta sulla sigla di un cartone animato: hai vinto!', 30, -2, 'Le indovina tutte, anche le pubblicità. Paghi tu.'), no('😴 Lascia stare', -1, 'Diego suona da solo sul divano per mezz’ora.')] },
    ],
  },
  {
    id: 'mauro',
    name: 'Maurizio',
    icon: '🎉',
    role: 'Il festaiolo',
    look: { shirt: 0xf97316, pants: 0x1f2937, hair: 0x2b1a10 },
    trade: 'A una festa ho vinto questa: te la cambio volentieri.',
    cards: { rare: ['🍹', 'Maurizio all’Aperitivo', 'Uno e poi andiamo.'], legend: ['🪩', 'Maurizio, Re della Festa', 'La festa inizia quando arrivo io.'] },
    scenes: [
      { id: 'spiaggia', text: 'Maurizio ha una cassa bluetooth sotto il braccio: «Festa in spiaggia stasera, la musica la porto io. Ci sei?»', choices: [act('🪩 Andiamo!', { minutes: 90, cost: 30, morale: 10 }, 'Tramonto, musica e balli fino a tardi. Domani si dorme.'), no('🛋️ Resto a casa', -3, 'Maurizio ti manda video della festa per tutta la sera.')] },
      { id: 'aperitivo', text: 'Maurizio ti trascina per un braccio: «Aperitivo lungo? Offri tu il primo giro, il secondo lo offro io.»', choices: [act('🍹 Primo giro mio', { minutes: 45, cost: 20, morale: 6 }, 'Il secondo giro non arriva mai, ma la serata sì.'), no('🙅 Stasera no', -2, 'Maurizio trova altri tre amici in due minuti.')] },
    ],
  },
  {
    id: 'sandro',
    name: 'Sandro',
    icon: '🔧',
    role: 'Idraulico con i capelli lunghi',
    look: { shirt: 0x2563eb, pants: 0x1e3a8a, hair: 0x5b3a1e, longHair: true },
    trade: 'Ho trovato questa dentro un tubo. Scambio?',
    cards: { rare: ['🔧', 'Sandro e la Chiave Inglese', 'Non è il tubo, è la guarnizione.'], legend: ['🦁', 'Sandro, Criniera d’Oro', 'Capelli mai tagliati, tubi mai persi.'] },
    scenes: [
      { id: 'tubo', text: 'Sandro si lega i capelli: «Ti perde il lavandino? Te lo sistemo io, mi offri solo il caffè.»', choices: [act('🔧 Grazie Sandro', { minutes: 30, money: 25, morale: 5 }, 'In dieci minuti è asciutto. Ti ha fatto risparmiare l’idraulico vero.'), no('🚿 Va bene così', -1, 'Sandro scuote la criniera e se ne va.')] },
      { id: 'capelli', text: 'Sandro si sistema la chioma: «Scommettiamo che non mi taglio i capelli finché la Juve non vince lo Scudetto?»', choices: [bet('🤝 Scommessa!', 10, 0.5, 20, 4, 'Stretta di mano. Per stavolta vinci tu.', 20, -1, 'Ti fa notare che ha già vinto lui. Paghi la birra.'), no('😅 Non scommetto', -1, 'Sandro ride e si rifà la coda.')] },
    ],
  },
  {
    id: 'paolo',
    name: 'Paolo',
    icon: '🤖',
    role: 'Informatico, esperto di AI',
    look: { shirt: 0x0f172a, pants: 0x334155, hair: 0x111111 },
    trade: 'Il mio modello dice che questo scambio ti conviene.',
    cards: { rare: ['🧠', 'Paolo e la Rete Neurale', 'Ha imparato a fare il caffè.'], legend: ['🤖', 'Paolo, Signore delle IA', 'Ho chiesto all’IA: dice che sei forte.'] },
    scenes: [
      { id: 'ai', text: 'Paolo ha un tablet in mano: «Ho addestrato un’IA che indovina il piatto della Friggitora. Scommettiamo che ci prende?»', choices: [bet('🧠 Proviamola', 20, 0.45, 35, 6, 'L’IA ci prende! Paolo è commosso.', 20, -2, 'L’IA consiglia sushi. La Friggitora fa il minestrone.'), no('🙄 Non mi fido', -1, 'Paolo prende appunti: «Dati di addestramento insufficienti.»')] },
      { id: 'server', text: 'Paolo: «Mi aiuti a montare un server in garage? La pizza la offro io.»', choices: [act('🖥️ Diamoci dentro', { minutes: 50, money: 30, morale: 3 }, 'Ventole al massimo e luci blu ovunque: Paolo è felice.'), no('🔌 Oggi no', -1, 'Paolo lo monta da solo e ti manda le foto.')] },
    ],
  },
  {
    id: 'tommaso',
    name: 'Tommaso',
    icon: '🛋️',
    role: 'Disoccupato senza uno scopo',
    look: { shirt: 0x6b7280, pants: 0x374151, hair: 0x4a3222 },
    trade: 'Non so che farmene, magari a te serve.',
    cards: { rare: ['🛋️', 'Tommaso sul Divano', 'Domani cerco, giuro.'], legend: ['🌀', 'Tommaso, il Senza Meta', 'Dove vado? Boh, ma ci vado con stile.'] },
    scenes: [
      { id: 'niente', text: 'Tommaso si butta sul divano: «Non ho niente da fare. Tu? Facciamo niente insieme?»', choices: [act('😌 Facciamo niente', { minutes: 60, morale: 5 }, 'Un’ora a fissare il soffitto. Stranamente rilassante.'), no('🏃 Ho da fare', -1, 'Tommaso resta sul divano anche dopo che sei uscito.')] },
      { id: 'idea', text: 'Tommaso ha gli occhi che brillano: «Ho un’idea per fare soldi. Mi servono solo 50 euro.»', choices: [bet('💸 Ci sto', 10, 0.3, 80, 6, 'Incredibile: l’idea funziona! Tommaso non ci crede nemmeno lui.', 50, -3, 'L’idea era vendere ghiaccio d’inverno. Soldi persi.'), no('🙅 Neanche per sogno', 0, 'Tommaso ci ripensa e si riaddormenta.')] },
    ],
  },
  {
    id: 'adriano',
    name: 'Adriano',
    icon: '🌹',
    role: 'Gigolò, seduttore di professione',
    look: { shirt: 0x7f1d1d, pants: 0x111827, hair: 0x0b0b0b, suit: true },
    trade: 'Una persona speciale mi ha regalato questo. Te lo cedo.',
    cards: { rare: ['🌹', 'Adriano e la Rosa', 'Una per ogni appuntamento.'], legend: ['💋', 'Adriano, Cuore Infranto', 'Non ho mai detto di no a nessuno.'] },
    scenes: [
      { id: 'lezione', text: 'Adriano si aggiusta il colletto: «Vuoi qualche consiglio per conquistare chiunque? La prima lezione è gratis.»', choices: [act('😏 Insegnami', { minutes: 30, morale: 6 }, 'Impari a sorridere con un sopracciglio solo. Non serve a niente, ma ti senti bellissimo.'), no('🙈 No grazie', -1, 'Adriano ti fa l’occhiolino ed esce.')] },
      { id: 'jeep', text: 'Adriano: «Stasera ho tre appuntamenti. Mi presti la macchina? Te la riporto piena.»', choices: [bet('🔑 Prendila', 10, 0.5, 40, 4, 'Te la riporta col pieno e una mancia sul cruscotto.', 30, -2, 'Torna che profuma di dieci profumi diversi. E senza benzina.'), no('🚫 La macchina no', -1, 'Adriano chiama un taxi senza perdere il sorriso.')] },
    ],
  },
  {
    id: 'sonia',
    name: 'Sonia',
    icon: '🥦',
    role: 'Vegana, alta 1,20',
    look: { shirt: 0x16a34a, pants: 0x14532d, hair: 0x7c2d12, longHair: true, scale: 0.64 },
    trade: 'Ti offro questo, solo se lo scambio è cruelty free.',
    cards: { rare: ['🥦', 'Sonia e il Burger di Ceci', 'Zero animali, tanta proteina.'], legend: ['🌱', 'Sonia, Gigante Verde', 'Piccola di statura, enorme di principi.'] },
    scenes: [
      { id: 'burger', text: 'Sonia appoggia una borsa di verdure: «Ti cucino un burger di ceci. Non dirlo alla Friggitora.»', choices: [act('🥦 Assaggio', { minutes: 30, morale: 5 }, 'Sorprendentemente buono. La Friggitora non deve saperlo.'), no('🍗 Io voglio il pollo', -2, 'Sonia ti guarda dal basso con una severità enorme.')] },
      { id: 'mensola', text: 'Sonia indica in alto: «Mi prendi quel barattolo sulla mensola? Poi ti spiego perché la quinoa ti cambia la vita.»', choices: [act('🫙 Eccolo', { minutes: 15, money: 15, morale: 3 }, 'Le prendi il barattolo, lei ti regala una lezione sui legumi e una busta per il disturbo.'), no('🙃 Sali sulla sedia', -2, 'Sonia sale sulla sedia, lo prende e se ne va offesa.')] },
    ],
  },
  {
    id: 'alessio',
    name: 'Il Cocco',
    icon: '♠️',
    role: 'Giocatore di poker, amico del Polpo',
    look: { shirt: 0x1e1b4b, pants: 0x111827, hair: 0x2a1a0e },
    trade: 'Al tavolo ho vinto questo. Scambiamo da gentiluomini?',
    cards: { rare: ['♠️', 'Il Cocco al River', 'Call. Sempre call.'], legend: ['🐙', 'Il Cocco, Allievo del Polpo', 'Otto tentacoli di esperienza in due mani.'] },
    scenes: [
      { id: 'headsup', text: 'Il Cocco mescola un mazzo: «Un heads-up veloce? Il Polpo mi ha insegnato un trucco nuovo.»', choices: [bet('🃏 Dai le carte', 30, 0.45, 45, 6, 'Lo leggi come un libro: il trucco del Polpo non funziona con te.', 40, -3, 'Full di donne contro la tua doppia coppia. Il Polpo applaude da lontano.'), no('🙅 Non gioco con te', -1, 'Il Cocco sorride: «Saggio.»')] },
      { id: 'tell', text: 'Il Cocco abbassa la voce: «Ti spiego come capire quando il Polpo bluffa. Mi offri il caffè?»', choices: [act('☕ Offro io', { minutes: 20, cost: 5, morale: 4 }, 'Adesso sai che quando bluffa muove il terzo tentacolo.'), no('🤐 Non voglio saperlo', -1, 'Il Cocco si stringe nelle spalle e va al bar.')] },
    ],
  },
  {
    id: 'gabnat',
    name: 'Gabriele e Natalia',
    icon: '💑',
    role: 'Coppia inseparabile: non si staccano mai',
    look: { shirt: 0x0f766e, pants: 0x1f2937, hair: 0x3b2412 },
    look2: { shirt: 0xdb2777, pants: 0x312e81, hair: 0x7c2d12, longHair: true },
    trade: 'Abbiamo deciso insieme: questo è per te, se ci dai qualcosa in cambio.',
    cards: { rare: ['💑', 'Gabriele e Natalia', 'Sempre in due, anche dal dentista.'], legend: ['💞', 'Gabriele e Natalia, Per Sempre', 'Due nomi, un solo cuore.'] },
    scenes: [
      { id: 'cena', text: 'Gabriele e Natalia, mano nella mano: «Ti invitiamo a cena da noi! Cuciniamo insieme, ovviamente.»', choices: [act('🍝 Vengo volentieri', { minutes: 60, cost: 15, morale: 7 }, 'Finiscono uno le frasi dell’altra per tutta la sera. Cena ottima.'), no('🙏 Un’altra volta', -2, 'Se ne vanno abbracciati, ma un po’ delusi. Insieme.')] },
      { id: 'carte', text: 'Natalia: «Giochiamo a carte?» Gabriele: «Noi due contro te!»', choices: [bet('🃏 Due contro uno', 25, 0.4, 40, 6, 'Battuti in due! Litigano cinque secondi, poi si abbracciano.', 25, -2, 'Si fanno i segni sotto il tavolo. Lo vedono tutti.'), no('😅 Non è giusto', -1, 'Giocano tra di loro e vincono entrambi.')] },
    ],
  },
  {
    id: 'marco',
    name: 'Marco',
    icon: '👾',
    role: 'Nerd che non stacca mai',
    look: { shirt: 0x581c87, pants: 0x1f2937, hair: 0x1c1917 },
    trade: 'Ho un doppione nella mia collezione: te lo scambio.',
    cards: { rare: ['🎧', 'Marco alle 4 di Notte', 'Ancora una partita.'], legend: ['👾', 'Marco, Leggenda Online', 'Sono offline solo quando dormo. Cioè mai.'] },
    scenes: [
      { id: 'maratona', text: 'Marco ha le occhiaie fino al mento: «Sono a 47 ore di gioco. Mi fai compagnia per la quarantottesima?»', choices: [act('🎮 Ci sto', { minutes: 60, morale: 5 }, 'Il sole sorge mentre finite il dungeon. Epico.'), no('😴 Vai a dormire, Marco', -1, 'Marco ti guarda come se avessi bestemmiato.')] },
      { id: 'quiz', text: 'Marco: «Quiz di cultura nerd. Se sbagli paghi tu le bibite.»', choices: [bet('🧠 Fammi la domanda', 15, 0.4, 30, 5, 'Sai il nome del cavallo dell’eroe di Hyrule: Marco è sotto shock.', 20, -2, 'Ti chiede la data di uscita di un gioco del 1994. Bibite tue.'), no('🙅 Perdo sicuro', -1, 'Marco si risponde da solo, tutte giuste.')] },
    ],
  },
  {
    id: 'arianna',
    name: 'Arianna',
    icon: '💅',
    role: 'Estetista',
    look: { shirt: 0xf472b6, pants: 0x4c1d95, hair: 0xfbbf24, longHair: true },
    trade: 'Una cliente mi ha lasciato questo: lo cambi con me?',
    cards: { rare: ['💅', 'Arianna e lo Smalto', 'Asciuga in tre minuti.'], legend: ['✨', 'Arianna, Fata della Bellezza', 'Nessun sopracciglio è perduto.'] },
    scenes: [
      { id: 'mani', text: 'Arianna apre la valigetta: «Siediti, ti sistemo le mani. Un Campione deve essere curato.»', choices: [act('💅 Fai pure', { minutes: 30, cost: 10, morale: 6 }, 'Mani perfette. Il mouse non è mai stato così felice.'), no('🙅 Mani da lavoratore', -1, 'Arianna sospira: «Prima o poi cederai.»')] },
      { id: 'sopracciglia', text: 'Arianna ti fissa: «Quelle sopracciglia sono un crimine. Me le lasci sistemare? Se ti piacciono, mi offri il pranzo.»', choices: [bet('😬 Va bene', 20, 0.65, 25, 6, 'Sembri un attore. Le offri il pranzo volentieri, e lei ti lascia pure lo sconto.', 15, -2, 'Ne è rimasto uno e mezzo. Il pranzo lo paghi lo stesso.'), no('🚫 Non si toccano', -1, 'Arianna se le segna in agenda per la prossima volta.')] },
    ],
  },
  {
    id: 'alberto',
    name: 'Alberto',
    icon: '🚬',
    role: 'Fuma una sigaretta dopo l’altra',
    look: { shirt: 0x78716c, pants: 0x292524, hair: 0x57534e },
    trade: 'L’ho trovata nel pacchetto. Te la scambio.',
    cards: { rare: ['🚬', 'Alberto sul Balcone', 'Solo una, poi smetto.'], legend: ['🌫️', 'Alberto, Signore della Nebbia', 'Dove c’è fumo, c’è Alberto.'] },
    scenes: [
      { id: 'balcone', text: 'Alberto tira fuori il pacchetto: «Esco sul balcone. Mi fai compagnia? Io fumo, tu respiri.»', choices: [act('🌬️ Ti tengo compagnia', { minutes: 15, morale: 2 }, 'Ti racconta mezza vita tra una nuvola e l’altra.'), no('😷 Io sto dentro', 0, 'Alberto esce da solo. Torna dopo tre sigarette.')] },
      { id: 'smettere', text: 'Alberto: «Scommettiamo che smetto di fumare per una settimana intera?»', choices: [bet('🤝 Scommetto su di te', 5, 0.3, 50, 6, 'Una settimana senza! Alberto è fiero (e nervosissimo).', 25, -1, 'Dopo due ore era già sul balcone. Paghi tu.'), no('😂 Non ci credo', 0, 'Alberto si offende e si accende una sigaretta.')] },
    ],
  },
  {
    id: 'matteo',
    name: 'Matteo',
    icon: '🏔️',
    role: 'L’eremita',
    look: { shirt: 0x65a30d, pants: 0x3f6212, hair: 0x6b4f2a, longHair: true },
    trade: 'In montagna non mi serve. A te sì.',
    cards: { rare: ['🏔️', 'Matteo sulla Vetta', 'Il WiFi qui non arriva.'], legend: ['🧘', 'Matteo, il Saggio Eremita', 'Chi cerca il silenzio trova se stesso.'] },
    scenes: [
      { id: 'pane', text: 'Matteo è sceso dalla montagna, la barba piena di foglie: «Passavo di qui. Hai del pane?»', choices: [act('🍞 Prendi pure', { minutes: 20, cost: 5, morale: 4 }, 'Ti ringrazia con un proverbio che nessuno capisce, ma ti senti meglio.'), no('🙅 Finito', -1, 'Matteo annuisce e torna in montagna senza una parola.')] },
      { id: 'silenzio', text: 'Matteo si siede a gambe incrociate: «Gara di silenzio. Chi parla per primo paga.»', choices: [bet('🤐 Accetto', 30, 0.35, 40, 5, 'Matteo parla per primo, per dirti “bravo”. Hai vinto!', 20, -2, 'Resisti venti minuti, poi starnutisci. Hai perso.'), no('🗣️ Non ce la faccio', -1, 'Matteo sorride in silenzio. Era già la gara.')] },
    ],
  },
  {
    id: 'guiscardo',
    name: 'Guiscardo',
    icon: '🤡',
    role: 'Il clown',
    look: { shirt: 0xef4444, pants: 0xfacc15, hair: 0xf97316 },
    trade: 'Tadaaa! Dal cappello esce… questo. Scambio?',
    cards: { rare: ['🎈', 'Guiscardo e i Palloncini', 'Questo è un cane. Fidati.'], legend: ['🤡', 'Guiscardo, Principe del Circo', 'Il naso rosso non si toglie mai.'] },
    scenes: [
      { id: 'numero', text: 'Guiscardo suona una trombetta: «Guarda il mio numero nuovo! Se ridi, mi offri un gelato.»', choices: [act('😂 Fammi ridere', { minutes: 20, cost: 5, morale: 7 }, 'Ti tira fuori una moneta dall’orecchio. Era la tua, ma ridi lo stesso.'), no('😐 Niente clown', -2, 'Guiscardo esce facendo finta di piangere, con gli spruzzi.')] },
      { id: 'torta', text: 'Guiscardo nasconde qualcosa dietro la schiena: «Scommettiamo che ti prendo con la torta in faccia?»', choices: [bet('🥧 Prova a prendermi', 10, 0.5, 30, 6, 'La schivi! La torta finisce in faccia a Guiscardo.', 15, -2, 'Panna ovunque. Ridono tutti, tu un po’ meno.'), no('🏃 Scappo', -1, 'Guiscardo mangia la torta da solo, offeso.')] },
    ],
  },
  {
    id: 'giordano',
    name: 'Giordano',
    icon: '🍕',
    role: 'Il pizzaiolo',
    look: { shirt: 0xf8fafc, pants: 0x1f2937, hair: 0x1c1917, apron: 0xffffff },
    trade: 'Una pizza e questo, in cambio di qualcosa di tuo?',
    cards: { rare: ['🍕', 'Giordano e la Margherita', 'Ventiquattro ore di lievitazione.'], legend: ['🔥', 'Giordano, Maestro del Forno', 'Quattrocentocinquanta gradi di passione.'] },
    scenes: [
      { id: 'margherita', text: 'Giordano entra con un cartone fumante: «Ti ho portato una margherita appena sfornata. Assaggia!»', choices: [act('🍕 Che profumo', { minutes: 15, morale: 6 }, 'Cornicione perfetto. La Friggitora finge di non vedere.'), no('🙅 Sono a dieta', -2, 'Giordano se la mangia davanti a te, fetta dopo fetta.')] },
      { id: 'lancio', text: 'Giordano tira fuori un panetto: «Gara di impasto: chi fa volare la pizza più in alto vince.»', choices: [bet('🫓 Lancio!', 20, 0.35, 35, 6, 'La tua pizza sfiora il soffitto. Giordano ti guarda con rispetto.', 15, -2, 'La tua pizza finisce sul lampadario.'), no('😅 Non ci provo', -1, 'Giordano fa tre giri e la riprende al volo. Applausi.')] },
    ],
  },
  {
    id: 'michele',
    name: 'Il Billy',
    icon: '🧢',
    role: 'Runner col cappellino blu, non smette mai di correre',
    look: { shirt: 0x22d3ee, pants: 0x0f172a, hair: 0x3f2a1d },
    trade: 'L’ho trovato correndo. Ti va uno scambio veloce?',
    cards: { rare: ['🧢', 'Il Billy in Allenamento', 'Ancora un chilometro col cappellino blu.'], legend: ['🏃', 'Il Billy, l’Inarrestabile', 'Non si è mai fermato, nemmeno per la foto.'] },
    scenes: [
      { id: 'corsa', text: 'Il Billy saltella sul posto sistemandosi il cappellino blu: «Facciamo un giro di corsa? Solo quindici chilometri.»', choices: [act('👟 Andiamo', { minutes: 60, morale: 8 }, 'Arrivi distrutto ma felice. Il Billy non ha nemmeno sudato.'), no('🛋️ Corro col pensiero', -1, 'Il Billy è già sparito in fondo alla strada.')] },
      { id: 'isolato', text: 'Il Billy: «Scommettiamo che faccio il giro dell’isolato prima che tu finisca il caffè?»', choices: [bet('☕ Vai!', 5, 0.3, 30, 4, 'Si ferma a raccogliere il cappellino blu: vinci tu!', 15, -1, 'Torna prima che lo zucchero si sciolga.'), no('😂 Non ho chance', 0, 'Il Billy fa il giro lo stesso, per allenamento.')] },
    ],
  },
  {
    id: 'walter',
    name: 'Walter',
    icon: '🛒',
    role: 'Cassiere della LIDL',
    look: { shirt: 0x1d4ed8, pants: 0x1e3a8a, hair: 0x9ca3af },
    trade: 'Era in offerta, ne ho presi due. Te ne cedo uno.',
    cards: { rare: ['🛒', 'Walter alla Cassa', 'Ha la tessera fedeltà?'], legend: ['🏷️', 'Walter, Re delle Offerte', 'Il prezzo più basso, sempre.'] },
    scenes: [
      { id: 'offerte', text: 'Walter, ancora con la divisa: «Domani ci sono i pandori in offerta. Te ne tengo da parte qualcuno?»', choices: [act('🎁 Sì, grazie', { minutes: 10, money: 20, morale: 3 }, 'Te li porta al prezzo di uno. Che risparmio!'), no('🙅 Non mi servono', -1, 'Walter li prende tutti lui.')] },
      { id: 'cassa', text: 'Walter: «Scommettiamo che passo cinquanta prodotti alla cassa in un minuto?»', choices: [bet('⏱️ Cronometro alla mano', 10, 0.55, 30, 5, 'Quarantanove secondi. Applausi dalla fila.', 20, -1, 'Si blocca sul codice della frutta sfusa.'), no('😴 Ci credo', -1, 'Walter lo fa lo stesso con la spesa di casa tua.')] },
    ],
  },
  {
    id: 'lelito',
    name: 'Lelito',
    icon: '🌿',
    role: 'Cugino del Berò, occhi rossi e relax',
    look: { shirt: 0x15803d, pants: 0x1f2937, hair: 0x292524 },
    trade: 'Oh cugi, questa mi è rimasta sul tavolino: facciamo cambio?',
    cards: { rare: ['🌿', 'Lelito sul Divano', 'Occhi rossi, pensieri lenti.'], legend: ['💨', 'Lelito, Cugino del Relax', 'Calma cugi, c’è sempre tempo.'] },
    scenes: [
      { id: 'chill', text: 'Lelito entra con gli occhi rossi e un sorriso larghissimo: «Oh cugi, mi sono acceso una cosa rilassante sul balcone. Ti siedi mezz’ora con me?»', choices: [act('🌿 Relax col cugino', { minutes: 30, morale: 7 }, 'Mezz’ora di risate sul niente e musica lenta. Tensione a zero.'), no('🏃 Ho da fare, cugi', -1, 'Lelito annuisce lentissimo: «Tranquillo cugi, ci becchiamo dopo… forse.»')] },
      { id: 'fame', text: 'Lelito fissa il frigo aperto da cinque minuti: «Cugi, fame chimica assurda. Scommettiamo che indovino cos’ha lasciato la Friggitora sul ripiano in fondo?»', choices: [bet('🍕 Scommettiamo', 15, 0.5, 35, 6, 'Sbaglia alla grande: aveva detto tiramisù ed era sedano. Paga lui le schiacciatine!', 20, -1, 'Ci prende al millimetro con gli occhi socchiusi. Offri tu gli snack.'), no('😅 Chiudi il frigo', -1, 'Lelito prende due grissini e sparisce in una nuvoletta.')] },
    ],
  },
  {
    id: 'valerio',
    name: 'Valerio',
    icon: '🥕',
    role: 'Vegano, capelli arancioni e R moscia · ti manda subito a letto!',
    forcedSleep: true,
    look: { shirt: 0x22c55e, pants: 0x365314, hair: 0xf97316 },
    trade: 'Ciaooo Bevò, questo è centopevcento vegano: scambiamo?',
    cards: { rare: ['🥕', 'Valerio e la R Moscia', 'Bevò, devi pvovave il tofu bio!'], legend: ['🛏️', 'Valerio, Fine della Giornata', 'Appena avviva lui, tutti a letto!'] },
    scenes: [
      { id: 'seitan', text: 'Valerio entra con i capelli arancioni che brillano e una teglia fumante: «Ciaooo Bevò! Ti ho povtato il mio seitan biovegano alla cuvcvma e voglio pavlavti pev tve ove della dieta cwuelty-fwee!»', choices: [] },
      { id: 'tofu', text: 'Valerio si piazza in mezzo alla stanza agitando delle carote: «Bevòòò! Ho pvepavato una pvesentazione sul tofu a kilometvo zevo, siediti che ci vogliono almeno due ove!»', choices: [] },
    ],
  },
];

export function getFriendById(id) {
  return FRIENDS.find((f) => f.id === id) || null;
}

/** v5.77.0: spawn ogni 15 minuti dalle 12:00 alle 20:00, max 2 NPC al giorno, media ~0,75 NPC/giorno. */
export const FRIEND_VISIT = {
  fromMin: 12 * 60,
  toMin: 20 * 60,
  stepMin: 15,
  slotChance: 0.029,
  maxPerDay: 2,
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
  { lv: 2, text: () => 'Amico: ti lascia una busta e comincia a proporti scambi' },
  { lv: 3, text: (f) => `Carta Rara di ${f.name}` },
  { lv: 4, text: () => 'Amico stretto: un’altra busta, e a ogni visita ti lascia anche un Power-Up' },
  { lv: 5, text: (f) => `Carta Leggendaria di ${f.name} e +1% fisso sulle vincite` },
];

/** Scambi (dal Lv.2): ogni giorno, a fortuna, un amico ti propone qualcosa che non hai. */
export const FRIEND_TRADE = { chance: 0.6, minLevel: 2 };

export function friendCardIds(id) {
  return { rare: `f3_${id}`, legend: `f5_${id}` };
}

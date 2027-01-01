// Indizi delle missioni (v5.19.0): per ogni requisito della storia, dove si fa e cosa evidenziare.
// `hint` va nel Quest Log sotto il requisito; `targets` sono i pulsanti da illuminare con la ⭐:
//   app:<id>    app del telefono (la cartella che la contiene si illumina da sola)
//   act:<nome>  pulsante con data-action="<nome>" in qualunque schermata
//   tab:<nome>  scheda con data-tab="<nome>"

const ARCADE = '🕹️ Sala Giochi';

/** Partite ai giochi col rank (chiave plays_<gioco>). */
const PLAYS = {
  slots: { hint: `${ARCADE} · Slot Friggitora (parete Ovest)` },
  race: { hint: `${ARCADE} · Corsa dei Mezzi (parete Ovest)` },
  foosball: { hint: `${ARCADE} · Calcio Balilla (parete Ovest)` },
  mines: { hint: `${ARCADE} · Padella Bomba (parete Ovest)` },
  plinko: { hint: `${ARCADE} · Plinko Patate (parete Ovest)` },
  darts: { hint: `${ARCADE} · Freccette (parete Sud)` },
  briscola: { hint: `${ARCADE} · Briscola (parete Sud)` },
  dice: { hint: `${ARCADE} · Dadi (parete Sud)` },
  roulette: { hint: `${ARCADE} · Roulette (parete Nord)` },
  blackjack: { hint: `${ARCADE} · Blackjack (parete Nord)` },
  poker: { hint: `${ARCADE} · BeròStars Poker (parete Nord)` },
  aviator: { hint: '🛏️ Camera del Berò · Cabinato Aviator' },
  scratch: { hint: '📱 Luoghi › IP da Marika › Gratta e Vinci d’Oro', targets: ['app:ip', 'act:q8-scratch'] },
  vipWheel: { hint: '📱 Sala VIP › Ruota della Fortuna', targets: ['app:vip', 'act:vip-wheel'] },
  vipHighRoller: { hint: '📱 Sala VIP › Tavolo High-Roller', targets: ['app:vip', 'act:vip-hr-color', 'act:vip-hr-num'] },
};

const PC = '💻 Camera del Berò · PC';
const MORNING = '☀️ Al risveglio · Routine del mattino';
const GARAGE = '🚙 Garage (a Est della Cucina)';

/** Requisiti con chiave fissa. */
const HINTS = {
  // Prova della Serra (v5.94.0)
  asc_capoSeason: { hint: '📱 🌿 Serra: chiudi i capitoli della Stagione del Capo', targets: ['app:serra'] },
  // 🏛️ Impero del Maffucci (v5.118.0)
  emp_king: { hint: '📱 🌿 Serra: chiudi 2 Mandati da Capo (Stagione d’Oro compresa)', targets: ['app:serra'] },
  emp_attic: { hint: '🚗 Garage › Vai al Maffucci › negli uffici prendi l’ascensore fino al 1° piano › porta d’oro in fondo al corridoio', targets: ['app:empire'] },
  emp_plancia: { hint: '🏙️ Attico del Padrone (porta d’oro al 1° piano del Maffucci): avvicinati alla mappa sul muro e premi E', targets: ['app:empire'] },
  emp_weekOk: { hint: '📱 🌿 Serra: chiudi le settimane in quota', targets: ['app:serra'] },
  emp_invest: { hint: '📱 🏛️ Impero: investi 👔 Influenza nella Plancia', targets: ['app:empire', 'act:empire-invest'] },
  emp_season: { hint: '📱 🌿 Serra: chiudi i capitoli della Stagione', targets: ['app:serra'] },
  emp_council: { hint: '📱 🌿 Serra › 🏛️ Consiglio: rispondi bene alle domande della Domenica', targets: ['app:serra'] },
  emp_ipVisit: { hint: '📱 Luoghi › IP da Marika › Caffè da Marika (bloccato in casa: viene lei in Camera)', targets: ['app:ip', 'act:q8-coffee'] },
  emp_marika: { hint: '⛽ Marika: caffè all’IP, Gratta e Vinci d’Oro, merenda e carte del set IP', targets: ['app:ip'] },
  emp_ipScratch: { hint: '📱 Luoghi › IP da Marika › Gratta e Vinci d’Oro (1 al giorno)', targets: ['app:ip', 'act:q8-scratch'] },
  emp_mealWin: { hint: '📱 Menù › indovina il piatto della Friggitora (le serie valgono di più)', targets: ['app:menu'] },
  emp_friggitora: { hint: '📱 Menù › ogni piatto indovinato dà esperienza alla Friggitora, anche le carte del set Cucina', targets: ['app:menu'] },
  emp_triplete: { hint: '📱 Menù › indovina Pranzo, Merenda e Cena nello stesso giorno', targets: ['app:menu'] },
  emp_juveStake: { hint: '📱 Juve Club › compra le quote (5% alla volta)', targets: ['app:juveClub'] },
  emp_juveOwner: { hint: '📱 Juve Club › compra le quote fino al 100%', targets: ['app:juveClub'] },
  emp_juveStadium: { hint: '📱 Juve Club › Stadio (da Presidente, 51%)', targets: ['app:juveClub'] },
  emp_juve: { hint: '📺 Camera del Berò · TV quando gioca la Juve (se non c’è una partita arriva un’amichevole)' },
  emp_juveWin: { hint: '📺 Camera del Berò · TV quando gioca la Juve (conta quando vince)' },
  emp_dudus: { hint: '📱 🌿 Serra › Assumi un Dudu (costa 🎖️ Medaglie)', targets: ['app:serra'] },
  // ✊ Ribellione dei Dudu (v5.123.0)
  reb_house: { hint: '🚗 Garage › Vai al Maffucci › esci dal parcheggio verso il prato: dal parcheggio vai a sinistra, oltre il furgone: la Casa dei Dudu è la casetta rossa', targets: ['app:serra'] },
  reb_morale: { hint: '📱 🌿 Serra › Morale dei Dudu: 🍕 Pizza, ☕ Pausa, 💶 Aumento, 🎉 Festa', targets: ['app:serra'] },
  reb_pizza: { hint: '📱 🌿 Serra › 🍕 Pizza per tutti (una al giorno)', targets: ['app:serra'] },
  reb_raise: { hint: '📱 🌿 Serra › 💶 Aumento (uno a settimana)', targets: ['app:serra'] },
  reb_demand: { hint: '📱 🌿 Serra › 📝 Richiesta di Dudu Uno › Accogli (una nuova al giorno)', targets: ['app:serra'] },
  reb_happyWeek: { hint: '📱 🌿 Serra: tieni il Morale a 70 o più fino al bilancio della Domenica (Pizza, Festa, richieste accolte)', targets: ['app:serra'] },
  reb_party: { hint: '📱 🌿 Serra › 🎉 Festa in serra (una a settimana, 3 🎖️)', targets: ['app:serra'] },
  reb_leaflet: { hint: '📱 🌿 Serra › 📄 Volantino › Spiega ai Dudu (ne arriva uno al giorno)', targets: ['app:serra'] },
  reb_steadyWeek: { hint: '📱 🌿 Serra: tieni il Morale a 60 o più fino al bilancio della Domenica', targets: ['app:serra'] },
  reb_refuse: { hint: '📱 🌿 Serra › 💼 Offerta di Serre Globali › Il Maffucci non è in vendita', targets: ['app:serra'] },
  reb_unitedPicket: { hint: '🚗 Garage › Vai al Maffucci › dal parcheggio vai verso gli uffici: l’ufficio vendite grigio di Serre Globali, mettiti in fila con i Dudu (uno al giorno; da infortunato, dall’app 🌿 Serra)', targets: ['app:serra'] },
  // 📈 Maffucci S.p.A. (v5.128.0)
  spa_hq: { hint: '🚗 Garage › Vai al Maffucci › dal parcheggio vai verso gli uffici: il palazzo di vetro di Maffucci S.p.A., dove c’era Serre Globali', targets: ['app:spa'] },
  spa_bell: { hint: '📱 📈 Borsa › ✈️ Vola a New York (non al mattino, entro le 15:00)', targets: ['app:spa', 'act:spa-bell'] },
  spa_buy: { hint: '📱 📈 Borsa › 📈 Compra 1% (un’operazione al giorno)', targets: ['app:spa', 'act:spa-buy'] },
  spa_dividend: { hint: '📱 🌿 Serra: chiudi la settimana in quota, la Domenica arriva il dividendo di MAFF', targets: ['app:serra'] },
  spa_price: { hint: '📱 📈 Borsa: MAFF sale con le settimane in quota di fila e i Dudu contenti', targets: ['app:spa'] },
  spa_assembly: { hint: '🚗 Garage › Vai al Maffucci › Sede della S.p.A.: il tavolo della sala dei soci (una a settimana; da infortunato, dall’app 📈 Borsa)', targets: ['app:spa', 'act:spa-assembly'] },
  spa_campaign: { hint: '📱 📈 Borsa › Campagne: Pubblicità, Consegne veloci, Piante bio (una a settimana per tipo)', targets: ['app:spa', 'act:spa-campaign'] },
  spa_market: { hint: '📱 📈 Borsa: campagne, settimane della Serra in quota e Dudu contenti alzano la quota di mercato; Serre Globali ne toglie un po’ ogni Domenica', targets: ['app:spa', 'act:spa-campaign'] },
  spa_shares: { hint: '📱 📈 Borsa › Compra 1% (un’operazione al giorno)', targets: ['app:spa', 'act:spa-buy'] },
  spa_pact: { hint: '📱 📈 Borsa › Chi ha Maffucci S.p.A. › Firma il patto dei soci (costa 👔)', targets: ['app:spa', 'act:spa-pact'] },
  // 🌕 Maffucci Lunare (v6.4.0)
  moon_list: { hint: '📱 🚀 Luna: apri la classifica dei più ricchi del mondo', targets: ['app:moon'] },
  moon_site: { hint: '🚗 Vai al Maffucci: la base di lancio di Maffucci Lunare è sul piazzale di cemento a destra del parcheggio', targets: ['app:moon'] },
  moon_interview: { hint: '📱 🚀 Luna: un’intervista in copertina a settimana, dal telefono. Ogni intervista fa valere di più il marchio Maffucci', targets: ['app:moon', 'act:moon-interview'] },
  moon_crew: { hint: '📱 🚀 Luna: scegli 2 Dudu della Serra per l’equipaggio, insieme a Dudu Uno', targets: ['app:moon', 'act:moon-crew'] },
  moon_center: { hint: '🚗 Vai al Maffucci: il centro di addestramento con la centrifuga è alla base di lancio, a destra del parcheggio', targets: ['app:moon'] },
  moon_astro: { hint: '🌀 Una sessione di addestramento al giorno al centro della base di lancio (in videochiamata solo se non puoi viaggiare): sale l’astronauta più indietro', targets: ['app:moon', 'act:moon-train'] },
  moon_missile: { hint: '📱 🚀 Luna: un pezzo del Missile Maffucci a settimana, al cantiere della base di lancio al Maffucci (in videochiamata solo se non puoi viaggiare)', targets: ['app:moon', 'act:moon-part'] },
  moon_rank: { hint: '📱 🚀 Luna: il patrimonio sale con MAFF (📈 Borsa), le quote comprate e le firme; con la missione in corso i rivali hanno qualche scandalo', targets: ['app:moon', 'app:spa'] },
  spa_majority: { hint: '📱 📈 Borsa: tieni Berò + Cooperativa almeno al 51% alla Domenica (compra quote, firma il patto)', targets: ['app:spa', 'act:spa-buy'] },
  reb_picket: { hint: '🚗 Garage › Vai al Maffucci › davanti all’ingresso della serra parla con Dudu Uno al megafono (lo sciopero arriva presto)', targets: ['app:serra'] },
  emp_trip: { hint: '📱 Vacanze: una gita in giornata o una vacanza', targets: ['app:vacations'] },
  emp_buy: { hint: '📱 🏛️ Impero: compra (o firma) con soldi e 👔', targets: ['app:empire', 'act:empire-buy'] },
  // Prove a rotazione (v5.97.0)
  asc_friendXp: { hint: '🤝 Gli amici passano in Cucina e Sala Giochi: parlaci, bevi con loro, chiamali dalla 📞 Rubrica', targets: ['app:calls'] },
  asc_drink: { hint: '📱 Carriera › Amici › Bevi qualcosa insieme', targets: ['app:npcs'] },
  asc_tvQuiz: { hint: '📺 Giovedì dalle 19:00 · TV del Berò › Quiz della sera', targets: ['app:tv', 'tab:quiz'] },
  asc_quizCorrect: { hint: '📺 Giovedì dalle 19:00 · rispondi giusto nel quiz della sera', targets: ['app:tv', 'tab:quiz'] },
  asc_schedinaWin: { hint: '📱 Svago › TV & TG › Schedina: indovinale tutte', targets: ['app:tv', 'tab:schedina'] },
  asc_juveWin: { hint: '📺 Camera del Berò · TV quando gioca la Juve (conta quando vince)' },
  asc_rankUp: { hint: '🕹️ Sala Giochi · gioca e sali di rank (i giochi meno giocati salgono prima)' },
  asc_streak: { hint: '🔥 Vinci di fila in qualsiasi gioco: una persa azzera la serie' },
  asc_crazySpin: { hint: '🎡 Cucina · Crazy Time (una volta al giorno)', targets: ['act:cw-spin'] },
  asc_crazyWin: { hint: '🎡 Vinci nel gioco che ti ha dato il Crazy Time oggi' },
  asc_maffucci: { hint: '📱 Bollette › Carta del Maffucci, o la benzina alla famiglia', targets: ['app:bills'] },
  asc_councilWin: { hint: '📱 🌿 Serra › Consiglio della settimana', targets: ['app:serra'] },
  asc_inspectorEscape: { hint: '🕵️ Quando arriva l’Ispettore corri alla Scrivania dell’Alibi nella Sala del Trono' },
  asc_consoleGame: { hint: '🎮 Camera del Berò · Angolo Console (Switch, PS5, Steam Deck)' },
  asc_recordUp: { hint: '🏆 Batti un tuo Record personale in un gioco (pulsante 🏆 nell’intestazione)' },
  // Azioni contate dalla storia (story_<chiave>)
  story_ipVisit: { hint: '📱 Luoghi › IP da Marika › Caffè da Marika', targets: ['app:ip', 'act:q8-coffee'] },
  story_maffucci: {
    hint: '📱 Luoghi › IP da Marika › Pieno con la Carta del Maffucci',
    targets: ['app:ip', 'act:q8-maffucci-fuel', 'act:maffucci-fuel', 'act:maffucci-rate', 'act:jeep-pay-maffucci', 'act:family-fuel'],
  },
  story_bill: { hint: '📱 Bollette › Paga', targets: ['app:bills', 'act:pay-bill'] },
  story_freeScratch: { hint: '📱 Gratta › grattino gratis del giorno', targets: ['app:scratch', 'act:reveal-all'] },
  story_pack: { hint: '📱 Carte › Bustine', targets: ['app:cards', 'act:buy-pack'] },
  story_tg: { hint: '📱 Svago › TV & TG › Guarda il TG', targets: ['app:tv', 'tab:tg', 'act:watch-tg'] },
  story_coinBuy: { hint: '📱 PolpoCoin › Compra', targets: ['app:polpo', 'act:polpo-buy'] },
  story_coinProfit: { hint: '📱 PolpoCoin › Vendi quando sei in guadagno', targets: ['app:polpo', 'act:polpo-sell'] },
  story_invitational: { hint: '📱 Sala VIP › Torneo del Polpo', targets: ['app:vip', 'act:polpo-tourney'] },
  story_discord: { hint: `${PC} › Discord`, targets: ['act:discord'] },
  story_nerd: { hint: `${PC} › Nerda`, targets: ['act:nerd'] },
  story_rl: { hint: `${PC} › Rocket League`, targets: ['act:rocket-league'] },
  story_wow: { hint: `${PC} › Raid di WoW`, targets: ['act:wow-raid'] },
  story_insta: { hint: `${MORNING} › Sotto le coperte`, targets: ['act:morning-act'] },
  story_schedina: { hint: '📱 Svago › TV & TG › Schedina del weekend', targets: ['app:tv', 'tab:schedina', 'act:place-schedina'] },
  story_weekly: { hint: '📱 📅 Oggi › Sfide: si completano da sole giocando', targets: ['app:oggi'] },
  story_tuning: { hint: `${GARAGE} › Tuning`, targets: ['act:buy-tuning'] },
  story_paint: { hint: `${GARAGE} › Vernici`, targets: ['act:premium-paint'] },
  story_wash: { hint: `${GARAGE} › Autolavaggio`, targets: ['act:wash-jeep'] },
  story_equip: { hint: '📱 Armadio (o l’Armadio in Camera)', targets: ['app:wardrobe'] },
  story_birthday: { hint: '🎂 Arriva da solo: quando un amico compie gli anni' },
  story_radio: { hint: '📱 Svago › Radio (o la Radio in Camera)', targets: ['app:radio'] },
  story_tv: { hint: '📺 Camera del Berò · TV (la TV in Camera, non il telefono)' },
  story_emote: { hint: '😄 Tasti 1–5 o pulsante Emote in basso' },
  story_triplete: { hint: '📱 Menù › indovina Pranzo, Merenda e Cena nello stesso giorno', targets: ['app:menu'] },
  // Contatori dello stato
  meal_wins: { hint: '📱 Menù › indovina il piatto della Friggitora', targets: ['app:menu'] },
  new_dishes: { hint: '📱 Menù › punta su piatti che non hai ancora scoperto', targets: ['app:menu'] },
  mercoldi: { hint: '📱 Menù › vinci di Mercoldì', targets: ['app:menu'] },
  work: { hint: `${MORNING} › Vai a lavoro in serra`, targets: ['act:work', 'act:work-vehicle'] },
  giaguaro: { hint: `${MORNING} › Mossa del Giaguaro`, targets: ['act:giaguaro'] },
  daysOff: { hint: `${MORNING} › Ferie`, targets: ['act:ferie'] },
  juve: { hint: '📺 Camera del Berò · TV quando gioca la Juve' },
  dad: { hint: '🛏️ Camera del Berò · scappa al Letto quando arrivano Babbo o INPS' },
  vac: { hint: '📱 Luoghi › Vacanze (vale anche una gita in giornata)', targets: ['app:vacations', 'act:book-vac', 'act:day-trip'] },
  vacAll: { hint: '📱 Luoghi › Vacanze (valgono anche le gite in giornata)', targets: ['app:vacations', 'act:book-vac', 'act:day-trip'] },
  cards: { hint: '📱 Carte › Bustine', targets: ['app:cards', 'act:buy-pack'] },
  scooter: { hint: '📱 Negozio › Liberty 150S', targets: ['app:shop', 'act:buy-scooter'] },
  console: { hint: '📱 Negozio › Console', targets: ['app:shop', 'act:buy-console'] },
  jeep: { hint: '📱 Negozio › Jeep Avenger', targets: ['app:shop', 'act:jeep-cash', 'act:jeep-finance'] },
  jeepPaid: { hint: '📱 Negozio › Jeep Avenger › Paga le rate', targets: ['app:shop', 'act:jeep-pay-all', 'act:jeep-pay-one'] },
  endgame: { hint: '📱 Negozio › Mega-Acquisti Endgame', targets: ['app:shop', 'act:buy-endgame'] },
  statue: { hint: '📱 Negozio › Mega-Acquisti › Statua d’Oro', targets: ['app:shop', 'act:buy-endgame'] },
  wardrobe: { hint: '📱 Negozio › Armadio del Berò', targets: ['app:shop', 'act:buy-wardrobe'] },
  days: { hint: '🌙 Passano da soli: a fine giornata vai a dormire' },
  npc_friggitora: { hint: '📱 Menù › gioca i piatti della Friggitora', targets: ['app:menu'] },
  npc_marika: { hint: '📱 Luoghi › IP da Marika › Caffè da Marika', targets: ['app:ip', 'act:q8-coffee'] },
  npc_polpo: { hint: '📱 PolpoCoin › Compra e vendi', targets: ['app:polpo', 'act:polpo-buy', 'act:polpo-sell'] },
};

/** Indizio per la chiave di un requisito ({ hint, targets }) oppure null. */
/**
 * "Va' qui" (v5.40.0): punto davanti a ogni gioco o oggetto, dove il Berò viene portato dal
 * Quest Log. yaw come in Player: 0 guarda verso −Z, π/2 verso −X, π verso +Z, −π/2 verso +X.
 */
export const QUEST_PLACES = {
  slots: { x: -22.6, z: -4.0, yaw: Math.PI / 2 },
  race: { x: -22.6, z: 0.0, yaw: Math.PI / 2 },
  foosball: { x: -22.4, z: 4.0, yaw: Math.PI / 2 },
  mines: { x: -22.6, z: 8.0, yaw: Math.PI / 2 },
  plinko: { x: -22.6, z: 12.0, yaw: Math.PI / 2 },
  darts: { x: -20.8, z: 10.4, yaw: Math.PI },
  briscola: { x: -16.0, z: 10.6, yaw: Math.PI },
  dice: { x: -11.2, z: 10.6, yaw: Math.PI },
  roulette: { x: -12.5, z: -5.2, yaw: 0 },
  blackjack: { x: -23.0, z: -5.2, yaw: 0 },
  poker: { x: -17.8, z: -4.6, yaw: 0 },
  aviator: { x: -3.4, z: 8.6, yaw: Math.PI / 2 },
  pc: { x: 2.9, z: 10.6, yaw: -Math.PI / 2 },
  tv: { x: -3.0, z: 8.6, yaw: 0 },
  // Ala Reale del Capo (v5.53.0)
  capo_throne: { x: 11.5, z: 10.5, yaw: Math.PI / 2 },
  capo_desk: { x: 12.3, z: 8.9, yaw: 0 },
  capo_banquet: { x: 16.2, z: 8.0, yaw: Math.PI },
  capo_garden: { x: 14.6, z: 3.9, yaw: Math.PI / 2 },
  capo_dice: { x: 20.5, z: 7.7, yaw: -Math.PI / 2 },
  capo_limbo: { x: 20.5, z: 9.3, yaw: -Math.PI / 2 },
  capo_keno: { x: 20.9, z: 10.9, yaw: -Math.PI / 2 },
  capo_bank: { x: 15.5, z: 12.1, yaw: Math.PI },
  capo_tower: { x: 12.75, z: 4.0, yaw: Math.PI },
};
/** Requisiti dei capitoli del Capo → posto di "Va' qui". */
const CAPO_KEY_PLACES = {
  throne: 'capo_throne',
  sign: 'capo_throne',
  inspectorEscapes: 'capo_desk',
  banquet: 'capo_banquet',
  garden: 'capo_garden',
  dice: 'capo_dice',
  diceWins: 'capo_dice',
  stakeWins: 'capo_dice',
  limbo: 'capo_limbo',
  limboHigh: 'capo_limbo',
  keno: 'capo_keno',
  kenoBig: 'capo_keno',
  kingBank: 'capo_bank',
  tower: 'capo_tower',
  towerHigh: 'capo_tower',
};
export function capoPlaceFor(key) {
  return CAPO_KEY_PLACES[key] || null;
}
const KEY_PLACES = { story_tv: 'tv', story_discord: 'pc', story_nerd: 'pc', story_rl: 'pc', story_wow: 'pc' };

/** Luogo di "Va' qui" per un requisito (o null). */
export function questPlaceFor(key) {
  if (!key) return null;
  if (KEY_PLACES[key]) return KEY_PLACES[key];
  if (key.startsWith('plays_') && QUEST_PLACES[key.slice(6)]) return key.slice(6);
  if (key.startsWith('asc_p_') && QUEST_PLACES[key.slice(6)]) return key.slice(6);
  return null;
}

export function questHintFor(key) {
  if (!key) return null;
  if (HINTS[key]) return HINTS[key];
  if (key.startsWith('plays_')) return PLAYS[key.slice(6)] || { hint: ARCADE };
  // v5.97.0: Prova della Varietà (asc_p_<gioco>) e contatori dell'Ascensione con lo stesso indizio della storia.
  if (key.startsWith('asc_p_')) return PLAYS[key.slice(6)] || { hint: ARCADE };
  if (key.startsWith('asc_') && HINTS[`story_${key.slice(4)}`]) return HINTS[`story_${key.slice(4)}`];
  if (key.startsWith('won_')) return { hint: '🍝 Piatti e 🕹️ Sala Giochi: ogni vincita conta' };
  if (key.startsWith('ranks_') || key.startsWith('tried_')) return { hint: `${ARCADE} · gioca a più giochi diversi` };
  return null;
}

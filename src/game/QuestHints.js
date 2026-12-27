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
  aviator: { hint: '🛏️ Camera del Berò · Cabinato Aviator (o Steam Deck)' },
  scratch: { hint: '📱 Luoghi › IP da Marika › Gratta e Vinci d’Oro', targets: ['app:ip', 'act:q8-scratch'] },
  vipWheel: { hint: '📱 Sala VIP › Ruota della Fortuna', targets: ['app:vip', 'act:vip-wheel'] },
  vipHighRoller: { hint: '📱 Sala VIP › Tavolo High-Roller', targets: ['app:vip', 'act:vip-hr-color', 'act:vip-hr-num'] },
};

const PC = '💻 Camera del Berò · PC';
const MORNING = '☀️ Al risveglio · Routine del mattino';
const GARAGE = '🚙 Garage (a Est della Cucina)';

/** Requisiti con chiave fissa. */
const HINTS = {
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
  story_insta: { hint: `${MORNING} › Instagram`, targets: ['act:insta'] },
  story_schedina: { hint: '📱 Svago › TV & TG › Schedina del weekend', targets: ['app:tv', 'tab:schedina', 'act:place-schedina'] },
  story_weekly: { hint: '📱 Carriera › Amici & Sfide › Riscatta la Sfida', targets: ['app:social', 'act:claim-weekly'] },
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
export function questHintFor(key) {
  if (!key) return null;
  if (HINTS[key]) return HINTS[key];
  if (key.startsWith('plays_')) return PLAYS[key.slice(6)] || { hint: ARCADE };
  if (key.startsWith('won_')) return { hint: '🍝 Piatti e 🕹️ Sala Giochi: ogni vincita conta' };
  if (key.startsWith('ranks_') || key.startsWith('tried_')) return { hint: `${ARCADE} · gioca a più giochi diversi` };
  return null;
}

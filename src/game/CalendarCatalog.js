// 📅 Calendario e sfide del giorno (v5.64.0).
// Il Calendario va avanti di una casella per ogni giorno VERO (data italiana) in cui entri: saltare un
// giorno non fa perdere niente. Ogni casella sblocca un premio unico che non si compra da nessun'altra parte.
// Le sfide del giorno sono 3 (facile, media, difficile), uguali per tutti nello stesso giorno (seme = data),
// e danno 🎟️ Gettoni Sfida da spendere nel Banco. Niente soldi né power-up: solo cose che si vedono.

/** Data di oggi in Italia, 'AAAA-MM-GG'. */
export function todayKeyRome(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  } catch {
    const d = new Date(date.getTime() + 3600 * 1000);
    return d.toISOString().slice(0, 10);
  }
}

// --- Premi ---------------------------------------------------------------------
// kind: title | rain | flame | frame | emote | decor | avatar | paint | hover
export const DAILY_REWARDS = {
  title_newcomer: { kind: 'title', icon: '🌅', name: 'Titolo "Nuovo Arrivato"', desc: 'Sotto il tuo nome, in casa e in Classifica.', titleId: 'cal_newcomer' },
  rain_potato: { kind: 'rain', icon: '🥔', name: 'Pioggia di Patate', desc: 'Nelle vincite Enormi e Leggendarie piovono patate fritte al posto delle monete.', style: 'potato' },
  emote_cheers: { kind: 'emote', icon: '🍻', name: 'Emote Brindisi', desc: 'Nuova emote (tasto 6): alza il bicchiere con gli amici.', emote: 'cheers' },
  decor_poster: { kind: 'decor', icon: '🖼️', name: 'Poster del Casinò Berò', desc: 'Un poster luminoso del Casinò sulla parete della Camera del Berò.', decor: 'poster' },
  glasses_rgb: { kind: 'avatar', icon: '🕶️', name: 'Occhiali RGB', desc: 'Lenti che cambiano colore. Si mettono dall’Armadio.', slot: 'glasses', item: 'cal_rgb_glasses' },
  flame_emerald: { kind: 'flame', icon: '💚', name: 'Fiammella Smeraldo', desc: 'La fiammella della serie 🔥 diventa verde smeraldo.', style: 'emerald' },
  hoverboard: { kind: 'hover', icon: '🛹', name: 'Hoverboard RGB', desc: 'Una tavola volante con luci RGB: giri la casa più veloce e gli amici ti vedono volare. Tasto H per salire e scendere.', epic: true },
  decor_leds: { kind: 'decor', icon: '🌈', name: 'Lucine LED in Camera', desc: 'Strisce LED RGB lungo il soffitto della Camera del Berò.', decor: 'leds' },
  paint_neon: { kind: 'paint', icon: '🚙', name: 'Vernice Jeep "Neon Versilia"', desc: 'Una vernice viola neon per la Jeep Avenger (dall’Officina, quando hai la Jeep).', paintId: 'cal_neon' },
  emote_polpo: { kind: 'emote', icon: '🐙', name: 'Emote Ballo del Polpo', desc: 'Nuova emote (tasto 7): il ballo ondeggiante del Polpo.', emote: 'polpo' },
  hat_loyal: { kind: 'avatar', icon: '🧢', name: 'Berretto del Fedele', desc: 'Berretto oro e nero col 📅 ricamato. Si mette dall’Armadio.', slot: 'hat', item: 'cal_loyal_cap' },
  rain_pizza: { kind: 'rain', icon: '🍕', name: 'Pioggia di Pizze', desc: 'Nelle vincite grosse piovono tranci di pizza.', style: 'pizza' },
  frame_gold: { kind: 'frame', icon: '🖼️', name: 'Cornice d’Oro del Saldo', desc: 'Il Saldo nei giochi ha una cornice d’oro che brilla.', style: 'gold' },
  pet_friggitora: { kind: 'avatar', icon: '👩‍🍳', name: 'Mini Friggitora', desc: 'Una piccola Friggitora che ti vola accanto, con la padella in mano. Più il titolo "Habitué del Casinò".', slot: 'pet', item: 'cal_mini_friggitora', titleId: 'cal_habitue', epic: true },
  // Banco dei Gettoni
  title_hunter: { kind: 'title', icon: '🎯', name: 'Titolo "Cacciatore di Sfide"', desc: 'Per chi non salta una sfida.', titleId: 'cal_hunter' },
  rain_flower: { kind: 'rain', icon: '🌸', name: 'Pioggia di Fiori della Serra', desc: 'Nelle vincite grosse piovono fiori.', style: 'flower' },
  flame_rainbow: { kind: 'flame', icon: '🌈', name: 'Fiammella Arcobaleno', desc: 'La fiammella della serie cambia colore di continuo.', style: 'rainbow' },
  frame_neon: { kind: 'frame', icon: '💜', name: 'Cornice Neon del Saldo', desc: 'Una cornice viola e ciano che pulsa.', style: 'neon' },
  emote_money: { kind: 'emote', icon: '💸', name: 'Emote Pioggia di Soldi', desc: 'Nuova emote (tasto 8): butti banconote in aria.', emote: 'money' },
};

/** Una casella per giorno. I giorni dal 15 al 30 arrivano nella prossima versione. */
export const CALENDAR_DAYS = [
  'title_newcomer',
  'rain_potato',
  'emote_cheers',
  'decor_poster',
  'glasses_rgb',
  'flame_emerald',
  'hoverboard',
  'decor_leds',
  'paint_neon',
  'emote_polpo',
  'hat_loyal',
  'rain_pizza',
  'frame_gold',
  'pet_friggitora',
];
export const CALENDAR_TOTAL = 30;

export const TOKEN_SHOP = [
  { id: 'title_hunter', price: 10 },
  { id: 'rain_flower', price: 15 },
  { id: 'flame_rainbow', price: 20 },
  { id: 'frame_neon', price: 20 },
  { id: 'emote_money', price: 30 },
];

/** Titoli del Calendario (si aggiungono a VIP_TITLES ma non si comprano in Sala VIP). */
export const CALENDAR_TITLES = [
  { id: 'cal_newcomer', label: '🌅 Nuovo Arrivato', price: 0, calendar: true },
  { id: 'cal_habitue', label: '🎰 Habitué del Casinò', price: 0, calendar: true },
  { id: 'cal_hunter', label: '🎯 Cacciatore di Sfide', price: 0, calendar: true },
];

export function rewardForEmote(emoteId) {
  return Object.keys(DAILY_REWARDS).find((k) => DAILY_REWARDS[k].kind === 'emote' && DAILY_REWARDS[k].emote === emoteId) || null;
}

// --- Sfide del giorno ------------------------------------------------------------
export const CHALLENGE_GAMES = [
  { key: 'slots', name: 'Slot Friggitora' },
  { key: 'roulette', name: 'Roulette' },
  { key: 'blackjack', name: 'Blackjack' },
  { key: 'plinko', name: 'Plinko' },
  { key: 'dice', name: 'Dadi' },
  { key: 'race', name: 'Corsa dei Mezzi' },
  { key: 'mines', name: 'Padella Bomba' },
  { key: 'aviator', name: 'Aviator' },
  { key: 'briscola', name: 'Briscola' },
  { key: 'poker', name: 'Poker' },
  { key: 'darts', name: 'Freccette' },
  { key: 'foosball', name: 'Calcio Balilla' },
];

// type: play (partite), win (vinte), distinct (giochi diversi), streak (serie), tier (big/huge), mult (×N in un colpo),
// meal (piatti indovinati), story (emote/tv/radio). game: true = sceglie un gioco del giorno.
const POOL = {
  easy: [
    { id: 'e_play', type: 'play', n: 8, text: 'Gioca 8 partite, a qualsiasi gioco' },
    { id: 'e_game', type: 'play', game: true, n: 4, text: 'Gioca 4 partite a {game}' },
    { id: 'e_distinct', type: 'distinct', n: 3, text: 'Gioca a 3 giochi diversi' },
    { id: 'e_emote', type: 'story', key: 'emote', n: 3, text: 'Fai 3 emote' },
    { id: 'e_tv', type: 'story', key: 'tv', n: 1, text: 'Guarda la TV del Berò' },
    { id: 'e_radio', type: 'story', key: 'radio', n: 1, text: 'Accendi la Radio del Berò' },
    { id: 'e_wins', type: 'win', n: 4, text: 'Vinci 4 partite' },
  ],
  medium: [
    { id: 'm_wins', type: 'win', n: 8, text: 'Vinci 8 partite' },
    { id: 'm_game', type: 'win', game: true, n: 3, text: 'Vinci 3 partite a {game}' },
    { id: 'm_streak', type: 'streak', n: 4, text: 'Fai una serie 🔥 da 4 vittorie di fila' },
    { id: 'm_big', type: 'tier', tier: 'big', n: 1, text: 'Fai una 💰 Grande Vincita' },
    { id: 'm_meal', type: 'meal', n: 1, text: 'Indovina un piatto della Friggitora' },
    { id: 'm_distinct', type: 'distinct', n: 5, text: 'Gioca a 5 giochi diversi' },
  ],
  hard: [
    { id: 'h_wins', type: 'win', n: 15, text: 'Vinci 15 partite' },
    { id: 'h_streak', type: 'streak', n: 6, text: 'Fai una serie 🔥 da 6 vittorie di fila' },
    { id: 'h_huge', type: 'tier', tier: 'huge', n: 1, text: 'Fai una 🤑 Vincita Enorme' },
    { id: 'h_game', type: 'win', game: true, n: 6, text: 'Vinci 6 partite a {game}' },
    { id: 'h_mult', type: 'mult', n: 5, text: 'Vinci almeno ×5 la puntata in un colpo' },
    { id: 'h_big2', type: 'tier', tier: 'big', n: 3, text: 'Fai 3 💰 Grandi Vincite' },
  ],
};
export const CHALLENGE_TOKENS = { easy: 1, medium: 2, hard: 3 };
export const CHALLENGE_ALL_BONUS = 2;
export const DIFFICULTIES = ['easy', 'medium', 'hard'];
export const DIFFICULTY_LABEL = { easy: 'Facile', medium: 'Media', hard: 'Difficile' };

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Una sfida della difficoltà data per quella data; salt cambia la scelta (cambio sfida). */
export function pickChallenge(dateKey, difficulty, salt = 0, avoidId = null) {
  const r = rng(hashStr(`${dateKey}|${difficulty}|${salt}`));
  let list = POOL[difficulty];
  if (avoidId) list = list.filter((c) => c.id !== avoidId);
  const base = list[Math.floor(r() * list.length)];
  const ch = { id: base.id, difficulty, type: base.type, n: base.n, key: base.key, tier: base.tier, text: base.text };
  if (base.game) {
    const g = CHALLENGE_GAMES[Math.floor(r() * CHALLENGE_GAMES.length)];
    ch.game = g.key;
    ch.text = base.text.replace('{game}', g.name);
  }
  return ch;
}

export function challengesForDate(dateKey) {
  return DIFFICULTIES.map((d) => pickChallenge(dateKey, d));
}

// --- Sfida della settimana (v5.99.0, Fase 5) ---------------------------------------
// Tre passi uguali per tutti (seme = settimana ISO). Fatti tutti e 3: Gettoni, soldi e un 🪙.
const WEEKLY_POOL = [
  [
    { id: 'w_game', type: 'play', game: true, n: 30, text: 'Gioca 30 partite a {game}' },
    { id: 'w_play', type: 'play', n: 80, text: 'Gioca 80 partite, a qualsiasi gioco' },
  ],
  [
    { id: 'w_wins', type: 'win', n: 45, text: 'Vinci 45 partite' },
    { id: 'w_gamewin', type: 'win', game: true, n: 15, text: 'Vinci 15 partite a {game}' },
  ],
  [
    { id: 'w_meal', type: 'meal', n: 6, text: 'Indovina 6 piatti della Friggitora' },
    { id: 'w_big', type: 'tier', tier: 'big', n: 6, text: 'Fai 6 💰 Grandi Vincite' },
    { id: 'w_streak', type: 'streak', n: 8, text: 'Fai una serie 🔥 da 8 vittorie di fila' },
  ],
];
export const WEEKLY_CHALLENGE_REWARD = { tokens: 6, euroBase: 5000, patronPoints: 1 };

export function weeklyChallengeFor(weekId) {
  const r = rng(hashStr(`week|${weekId}`));
  const g = CHALLENGE_GAMES.filter((x) => x.key !== 'poker')[Math.floor(r() * (CHALLENGE_GAMES.length - 1))];
  return WEEKLY_POOL.map((list) => {
    const base = list[Math.floor(r() * list.length)];
    const ch = { id: base.id, type: base.type, n: base.n, tier: base.tier, text: base.text };
    if (base.game) {
      ch.game = g.key;
      ch.text = base.text.replace('{game}', g.name);
    }
    return ch;
  });
}

// Epoche dell'Ascensione (v5.96.0, Fase 2 del piano in docs/progressione-endgame.md):
// dal grado VI ogni grado ha un nome, un titolo, una regola obbligatoria (come un Patto, ma una per
// grado) e dei premi che restano per sempre. Dal grado XI l'Impero del Maffucci (un'Epoca fissa a grado dove c'è);
// nei gradi ancora senza Epoca fissa le regole tornano a giro, due insieme.
// Niente percentuali di probabilità nei testi.

/** Regole dei gradi: gli effetti veri stanno in GameState (hasEpochRule). */
export const EPOCH_RULES = {
  sea: {
    id: 'sea',
    icon: '🌊',
    name: 'Mare in tempesta',
    text: 'Vacanze e gite contano doppio per la storia e le Prove, ma costano la metà in più.',
    vacationStoryMult: 2,
    vacationPriceMult: 1.5,
  },
  dudu: {
    id: 'dudu',
    icon: '🌿',
    name: 'Serra a pieno regime',
    text: 'I Dudu producono un quarto in più, ma l’Ispettore arriva con meno Sospetto.',
    duduProdMult: 1.25,
    inspectorSuspicionCut: 15,
  },
  friggitora: {
    id: 'friggitora',
    icon: '🍳',
    name: 'Cucina d’autore',
    text: 'I piatti indovinati pagano di più, ma ogni tanto la Friggitora cambia idea all’ultimo.',
    dishPayMult: 1.3,
    dishFlipChance: 0.125,
  },
  polpo: {
    id: 'polpo',
    icon: '🐙',
    name: 'Mercato del Polpo',
    text: 'Il PolpoCoin sale e scende molto di più, e il Torneo del Polpo paga il doppio.',
    polpoSwingMult: 1.5,
    tourneyPrizeMult: 2,
  },
  king: {
    id: 'king',
    icon: '👑',
    name: 'Corte del Re',
    text: 'La Corte resta sempre aperta agli amici, ma il Consiglio fa domande più dure.',
    courtAlwaysOpen: true,
    councilPowerAdd: 1,
  },
  // 🏛️ Impero del Maffucci (v5.118.0): regole dei gradi XI–XV, una per acquisto (docs/impero-del-maffucci.md).
  padrone: {
    id: 'padrone',
    icon: '🏭',
    name: 'Bilancio del Padrone',
    text: 'Le settimane della Serra in quota rendono il doppio e danno 👔 Influenza, ma la quota sale di un quinto.',
    quotaMult: 1.2,
    weekProfitMult: 2,
    weekInfluence: 1,
  },
  ip: {
    id: 'ip',
    icon: '⛽',
    name: 'Il Pieno dell’IP',
    text: 'La colazione da Marika dà 👔 Influenza (fino a 2 a settimana), ma ogni viaggio al Maffucci il pieno lo paghi tu.',
    coffeeInfluence: 1,
    weekInfluenceMax: 2,
    fuelBase: 2000,
  },
  franchising: {
    id: 'franchising',
    icon: '🍳',
    name: 'Il Franchising',
    text: 'Ogni piatto indovinato dà 👔 Influenza (fino a 2 a settimana), ma i Power-Up costano la metà in più.',
    dishInfluence: 1,
    weekInfluenceMax: 2,
    powerUpMult: 1.5,
  },
  juve: {
    id: 'juve',
    icon: '📣',
    name: 'La Curva',
    text: 'Ogni vittoria della Juve guardata dà 👔 Influenza (fino a 2 a settimana), ma mercato e stadio costano la metà in più.',
    winInfluence: 1,
    weekInfluenceMax: 2,
    clubCostMult: 1.5,
  },
  versilia: {
    id: 'versilia',
    icon: '🌅',
    name: 'Il Sogno',
    text: 'Ogni gita o vacanza dà 👔 Influenza (fino a 2 a settimana), ma le vacanze costano la metà in più.',
    tripInfluence: 1,
    weekInfluenceMax: 2,
    vacationPriceMult: 1.5,
  },
  // ✊ Ribellione dei Dudu (v5.123.0)
  sindacato: {
    id: 'sindacato',
    icon: '📣',
    name: 'Il Sindacato',
    text: 'Ogni sciopero risolto al picchetto, in persona, dà 👔 Influenza, ma i Dudu si stancano prima (Morale −1 in più al giorno).',
    picketInfluence: 1,
    fatigueExtra: 1,
  },
  contratto: {
    id: 'contratto',
    icon: '🤝',
    name: 'Il Contratto',
    text: 'Gli Aumenti dei Dudu pesano meno sugli utili della settimana, ma la Pizza per tutti costa il doppio.',
    raiseCutMult: 0.7,
    pizzaPriceMult: 2,
  },
  tutti: {
    id: 'tutti',
    icon: '✊',
    name: 'Tutti Insieme',
    text: 'In sciopero metà dei Dudu resta in serra con il Berò: la produzione non va a zero, ma a metà. I volantini però fanno più male (Morale −9 invece di −6).',
    strikeProdMult: 0.5,
    leafletLossMult: 1.5,
  },
  cooperativa: {
    id: 'cooperativa',
    icon: '🌿',
    name: 'La Cooperativa',
    text: 'Le richieste dei Dudu accolte valgono di più (Morale +15 invece di +10), ma la Festa in serra costa 2 🎖️ in più.',
    demandGainMult: 1.5,
    partyMedalsExtra: 2,
  },
  // 📈 Maffucci S.p.A. (v5.128.0)
  borsa: {
    id: 'borsa',
    icon: '🔔',
    name: 'La Borsa',
    text: 'Il titolo MAFF si muove di più ogni giorno, ma i dividendi della Domenica valgono una volta e mezza.',
    noiseMult: 1.5,
    dayCapMult: 1.5,
    dividendMult: 1.5,
  },
  soci: {
    id: 'soci',
    icon: '💶',
    name: 'I Soci',
    text: 'Il dividendo della Domenica alza di più il Morale dei Dudu (+6 invece di +3), ma comprare e vendere MAFF costa il doppio di commissione.',
    coopMoraleMult: 2,
    feeMult: 2,
  },
  mercato: {
    id: 'mercato',
    icon: '📊',
    name: 'Il Mercato',
    text: 'Le campagne costano la metà, ma Serre Globali attacca più forte ogni Domenica.',
    campaignCostMult: 0.5,
    attackMult: 1.5,
  },
  scalata: {
    id: 'scalata',
    icon: '⚔️',
    name: 'La Scalata',
    text: 'Le quote di MAFF costano una volta e mezza, ma il titolo vale di più: tutti lo vogliono.',
    sharePriceMult: 1.5,
    fairMult: 1.1,
  },
  paperoni: {
    id: 'paperoni',
    icon: '💰',
    name: 'I Paperoni',
    text: 'I giornali parlano solo di soldi: gli scandali dei rivali pesano il doppio, ma la Domenica i rivali crescono il doppio.',
    scandalMult: 2,
    rivalGrowthMult: 2,
  },
  cantiere: {
    id: 'cantiere',
    icon: '🏗️',
    name: 'Il Cantiere',
    text: 'I pezzi del Missile Maffucci costano metà delle Medaglie, ma ognuno chiede un’ora di lavoro in più.',
    partMedalsMult: 0.5,
    partExtraMinutes: 60,
  },
  copertina: {
    id: 'copertina',
    icon: '📰',
    name: 'La Copertina',
    text: 'Tutti i giornali parlano del Berò: ogni rivale superato vale +1 👔 in più, ma la Domenica i rivali crescono il doppio.',
    passInfluenceExtra: 1,
    rivalGrowthMult: 2,
  },
  addestramento: {
    id: 'addestramento',
    icon: '🧑‍🚀',
    name: 'L’Addestramento',
    text: 'Ogni sessione di addestramento vale due livelli, ma dura il doppio.',
    trainLevels: 2,
    trainMinutesMult: 2,
  },
  luna: {
    id: 'luna',
    icon: '🌕',
    name: 'La Luna',
    text: 'Con la Luna piena i Dudu lavorano anche di sera: +10% di piante. Ma i pezzi del missile costano una volta e mezza.',
    duduProdMult: 1.1,
    partEuroMult: 1.5,
  },
  gita: {
    id: 'gita',
    icon: '🛸',
    name: 'La Gita',
    text: 'Ogni gita sulla Luna vale +1 👔 (fino a 2 a settimana), ma il viaggio dura il doppio.',
    tripInfluence: 1,
    tripWeekMax: 2,
    tripMinutesMult: 2,
  },
  gruppo: {
    id: 'gruppo',
    icon: '🏙️',
    name: 'Il Gruppo',
    text: 'Le campagne rendono una volta e mezza, ma Serre Globali gioca il tutto per tutto e attacca più forte.',
    campaignGainMult: 1.5,
    attackMult: 1.25,
  },
  concorrenza: {
    id: 'concorrenza',
    icon: '🏢',
    name: 'La Concorrenza',
    text: 'Con Serre Globali alle porte i Dudu si stancano prima (Morale −2 in più al giorno), ma lavorano più forte: +15% di piante.',
    fatigueExtra: 2,
    duduProdMult: 1.15,
  },
};

const RULE_ORDER = ['sea', 'dudu', 'friggitora', 'polpo', 'king'];
/** Dal XVI (v5.122.0): una regola di prima + una dell'Impero, così l'Influenza continua a servire. */
const EMPIRE_RULE_ORDER = ['padrone', 'ip', 'franchising', 'juve', 'versilia'];
/**
 * v6.3.1: nel giro dal XXVI solo le regole che fanno ancora qualcosa dopo i finali: con la Cooperativa non ci sono
 * scioperi né volantini (niente Sindacato e Tutti Insieme), da Presidente niente campagne né attacchi (niente Mercato e Gruppo).
 */
const LATE_RULE_LISTS = [EMPIRE_RULE_ORDER, ['contratto', 'concorrenza', 'cooperativa'], ['borsa', 'soci', 'scalata'], ['luna', 'gita']]; // v6.8.0: + la Luna (solo regole vive dopo il finale)

/** Epoche fisse VI–X. color = colore del Sigillo del Patron e dei temi. */
export const EPOCHS = [
  {
    level: 6,
    id: 'mare',
    icon: '🌊',
    name: 'L’Epoca del Mare',
    title: 'Signore della Darsena',
    rules: ['sea'],
    color: 0x22d3ee,
    rewards: ['🏛️ Tema della casa “Darsena di Viareggio”', '🌊 Aura dell’Onda'],
  },
  {
    level: 7,
    id: 'dudu',
    icon: '🌿',
    name: 'L’Epoca dei Dudu',
    title: 'Patrono dei Dudu',
    rules: ['dudu'],
    color: 0x4ade80,
    rewards: ['🚙 Vernice Jeep “Oro della Serra”', '🏷️ Titolo Patrono dei Dudu'],
  },
  {
    level: 8,
    id: 'friggitora',
    icon: '🍳',
    name: 'L’Epoca della Friggitora',
    title: 'Gran Maestro della Padella',
    rules: ['friggitora'],
    color: 0xfb923c,
    rewards: ['🏛️ Tema della casa “Trattoria Stellata”', '🏷️ Titolo Gran Maestro della Padella'],
  },
  {
    level: 9,
    id: 'polpo',
    icon: '🐙',
    name: 'L’Epoca del Polpo',
    title: 'Banchiere del Polpo',
    rules: ['polpo'],
    color: 0xa855f7,
    rewards: ['🐙 Aura dell’Inchiostro', '🚙 Vernice Jeep “Viola del Polpo”'],
  },
  {
    level: 10,
    id: 're',
    icon: '👑',
    name: 'L’Epoca del Re',
    title: 'Re dei Re',
    rules: ['king'],
    color: 0xfacc15,
    rewards: ['🏛️ Tema della casa “Reggia d’Avorio”', '👑 Aura della Corona', '🏷️ Titolo Re dei Re'],
  },
  // Impero del Maffucci (v5.118.0): gradi XI–XV fissi, uno per acquisto. Finché un grado non ha la sua Epoca vale quella a giro.
  {
    level: 11,
    id: 'padrone',
    icon: '🏭',
    name: 'L’Epoca del Padrone',
    title: 'Padrone del Maffucci',
    rules: ['padrone'],
    color: 0xf59e0b,
    rewards: ['🏙️ L’Attico del Padrone sopra gli uffici del Maffucci', '🏷️ Titolo Padrone del Maffucci'],
  },
  {
    level: 12,
    id: 'ip',
    icon: '⛽',
    name: 'L’Epoca dell’IP',
    title: 'Socio dell’IP',
    rules: ['ip'],
    color: 0xe11d48,
    rewards: ['⛽ La rendita dell’IP ogni Lunedì', '🏆 La pompa d’oro nell’Attico', '🏷️ Titolo Socio dell’IP'],
  },
  {
    level: 13,
    id: 'franchising',
    icon: '🍳',
    name: 'L’Epoca delle Friggitorie',
    title: 'Re del Fritto',
    rules: ['franchising'],
    color: 0xf97316,
    rewards: ['🍳 L’incasso delle Friggitorie per ogni piatto indovinato', '🏆 La padella d’oro nell’Attico', '🏷️ Titolo Re del Fritto'],
  },
  {
    level: 14,
    id: 'juve',
    icon: '⚫',
    name: 'L’Epoca della Juve',
    title: 'Padrone della Juve',
    rules: ['juve'],
    color: 0xe5e7eb,
    rewards: ['⭐ I dividendi della Juve doppi per sempre', '🏆 La coppa d’oro nell’Attico', '🏷️ Titolo Padrone della Juve'],
  },
  {
    level: 15,
    id: 'versilia',
    icon: '🌅',
    name: 'L’Epoca del Sogno',
    title: 'Signore della Versilia',
    rules: ['versilia'],
    color: 0xfb7185,
    rewards: ['🌅 Il finale: Il Sogno di Vita del Berò', '🏷️ Titolo per sempre Il Berò dei Sogni e +5% di bonus passivo', '🏆 L’ombrellone d’oro nell’Attico'],
  },
  // ✊ La Ribellione dei Dudu (v5.123.0): un'Epoca fissa per grado dal XVI
  {
    level: 16,
    id: 'sindacato',
    icon: '📣',
    name: 'L’Epoca del Sindacato',
    title: 'Amico dei Dudu',
    rules: ['sindacato'],
    color: 0xef4444,
    rewards: ['📣 La Casa dei Dudu al Maffucci', '🏷️ Titolo Amico dei Dudu', '📌 La bacheca sindacale nella Casa dei Dudu'],
  },
  {
    level: 17,
    id: 'contratto',
    icon: '🤝',
    name: 'L’Epoca del Contratto',
    title: 'Socio in trattativa',
    rules: ['contratto'],
    color: 0xf59e0b,
    rewards: ['📝 Le richieste dei Dudu', '🏷️ Titolo Socio in trattativa', '🖼️ Il contratto incorniciato nella Casa dei Dudu'],
  },
  {
    level: 18,
    id: 'concorrenza',
    icon: '🏢',
    name: 'L’Epoca della Concorrenza',
    title: 'Scudo della Serra',
    rules: ['concorrenza'],
    color: 0x64748b,
    rewards: ['📄 I volantini di Serre Globali', '🏷️ Titolo Scudo della Serra', '🖼️ Il volantino strappato nella Casa dei Dudu'],
  },
  {
    level: 19,
    id: 'tutti',
    icon: '✊',
    name: 'L’Epoca Tutti Insieme',
    title: 'Berò dei Dudu',
    rules: ['tutti'],
    color: 0xdc2626,
    rewards: ['🪧 Il picchetto del Berò davanti a Serre Globali', '🏷️ Titolo Berò dei Dudu', '🚩 Lo striscione della serra unita nella Casa dei Dudu'],
  },
  {
    level: 20,
    id: 'cooperativa',
    icon: '🌿',
    name: 'L’Epoca della Cooperativa',
    title: 'Socio fondatore',
    rules: ['cooperativa'],
    color: 0x16a34a,
    rewards: ['🌿 La Cooperativa dei Dudu: niente più scioperi e +10% di piante per sempre', '🏷️ Titoli Socio fondatore e Socio della Cooperativa', '🪧 La targa della Cooperativa sulla Casa dei Dudu'],
  },
  {
    level: 21,
    id: 'borsa',
    icon: '🔔',
    name: 'L’Epoca della Borsa',
    title: 'Quotato a Wall Street',
    rules: ['borsa'],
    color: 0x0ea5e9,
    rewards: ['📈 Il titolo MAFF e le quote di Maffucci S.p.A.', '🏷️ Titolo Quotato a Wall Street', '🏢 La Sede della S.p.A. col tabellone di MAFF'],
  },
  {
    level: 22,
    id: 'soci',
    icon: '💶',
    name: 'L’Epoca dei Soci',
    title: 'Azionista del Maffucci',
    rules: ['soci'],
    color: 0x059669,
    rewards: ['🤝 Il dividendo della Cooperativa dei Dudu', '🏷️ Titolo Azionista del Maffucci', '🪑 La sala dei soci nella Sede della S.p.A.'],
  },
  {
    level: 23,
    id: 'mercato',
    icon: '📊',
    name: 'L’Epoca del Mercato',
    title: 'Padrone del Mercato',
    rules: ['mercato'],
    color: 0x16a34a,
    rewards: ['📊 La quota di mercato contro Serre Globali', '🏷️ Titolo Padrone del Mercato', '🗺️ La mappa del mercato della Versilia nella Sede'],
  },
  {
    level: 24,
    id: 'scalata',
    icon: '⚔️',
    name: 'L’Epoca della Scalata',
    title: 'Difensore della Maggioranza',
    rules: ['scalata'],
    color: 0xdc2626,
    rewards: ['⚔️ La scalata di Serre Globali e il patto dei soci', '🏷️ Titolo Difensore della Maggioranza', '🔐 La cassaforte delle azioni nella Sede della S.p.A.'],
  },
  {
    level: 25,
    id: 'gruppo',
    icon: '🏙️',
    name: 'L’Epoca del Gruppo',
    title: 'Signore di Wall Street',
    rules: ['gruppo'],
    color: 0xfacc15,
    rewards: ['🏙️ Maffucci S.p.A. nell’S&P 500 e Serre Globali del Maffucci', '🏷️ Titolo Signore di Wall Street', '📺 Il maxischermo di Times Square sul tetto della Sede'],
  },
  {
    level: 26,
    id: 'paperoni',
    icon: '💰',
    name: 'L’Epoca dei Paperoni',
    title: 'Miliardario del Mese',
    rules: ['paperoni'],
    color: 0xf59e0b,
    rewards: ['💰 La classifica dei più ricchi del mondo', '🏷️ Titolo Miliardario del Mese', '📰 La copertina incorniciata nella Sede della S.p.A.'],
  },
  {
    level: 27,
    id: 'cantiere',
    icon: '🏗️',
    name: 'L’Epoca del Cantiere',
    title: 'Capocantiere della Luna',
    rules: ['cantiere'],
    color: 0xfb923c,
    rewards: ['🚀 Il Missile Maffucci, un pezzo a settimana', '🏷️ Titolo Capocantiere della Luna', '🏗️ La rampa e la torre della base di lancio al Maffucci'],
  },
  {
    level: 28,
    id: 'copertina',
    icon: '📰',
    name: 'L’Epoca della Copertina',
    title: 'Volto della Copertina',
    rules: ['copertina'],
    color: 0xeab308,
    rewards: ['🥇 Il 1° posto e il titolo L’uomo più ricco del mondo', '📰 Le interviste in copertina', '🏷️ Titolo Volto della Copertina', '🪧 Il cartellone d’oro alla base di lancio'],
  },
  {
    level: 29,
    id: 'addestramento',
    icon: '🧑‍🚀',
    name: 'L’Epoca dell’Addestramento',
    title: 'Istruttore di Volo',
    rules: ['addestramento'],
    color: 0x60a5fa,
    rewards: ['🧑‍🚀 I Dudu astronauti e l’addestramento', '🏷️ Titolo Istruttore di Volo', '🌀 Il centro di addestramento con la centrifuga alla base di lancio'],
  },
  {
    level: 30,
    id: 'luna',
    icon: '🌕',
    name: 'L’Epoca della Luna',
    title: 'Pioniere della Luna',
    rules: ['luna'],
    color: 0xe2e8f0,
    rewards: ['🚀 Il lancio del Missile Maffucci e la Luna camminabile', '🌕 Titolo Il Berò della Luna, per sempre', '🏷️ Titolo Pioniere della Luna', '🛸 Una gita sulla Luna al giorno'],
  },
];

/** Primo grado con un'Epoca. */
export const EPOCH_MIN_LEVEL = 6;

/** Epoca del grado (null sotto il VI). Dal grado XI: due regole a giro, mai uguali. */
export function getEpochFor(level = 0) {
  const lv = Math.max(0, Math.floor(Number(level) || 0));
  if (lv < EPOCH_MIN_LEVEL) return null;
  const fixed = EPOCHS.find((e) => e.level === lv);
  if (fixed) return fixed;
  // dal XXXI, dopo Maffucci Lunare (v6.8.0): una regola di sempre + a turno una dell'Impero, della Ribellione, della S.p.A. o della Luna
  const k = Math.max(0, lv - 31);
  const a = RULE_ORDER[k % 5];
  const list = LATE_RULE_LISTS[k % LATE_RULE_LISTS.length];
  const b = list[Math.floor(k / LATE_RULE_LISTS.length) % list.length];
  const colors = [0x22d3ee, 0x4ade80, 0xfb923c, 0xa855f7, 0xfacc15];
  return {
    level: lv,
    id: `giro_${lv}`,
    icon: '♾️',
    name: `L’Epoca ${toRomanSmall(lv)}`,
    title: `Patron dell’Epoca ${toRomanSmall(lv)}`,
    rules: [a, b],
    color: colors[((k % colors.length) + colors.length) % colors.length],
    rewards: [`🏷️ Titolo Patron dell’Epoca ${toRomanSmall(lv)}`],
  };
}

export function getEpochRules(level = 0) {
  const e = getEpochFor(level);
  return e ? e.rules.map((id) => EPOCH_RULES[id]).filter(Boolean) : [];
}

/** Colore del Sigillo del Patron al grado (prima del VI il ciano di sempre). */
export function epochColorFor(level = 0) {
  return getEpochFor(level)?.color ?? 0x38e8ff;
}

function toRomanSmall(n) {
  const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let rem = n;
  let out = '';
  for (const [v, s] of map) while (rem >= v) { out += s; rem -= v; }
  return out;
}

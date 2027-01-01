import { isCelebratedCategory, winTierFor } from './WinTiers.js';
import { PATRON_TRIALS, PATRON_MEGA_UPGRADES, ROTATING_TRIALS, TRIAL_ROTATION_MIN, VARIETY_GAMES, patronTrialsFor, getPatronTrialForItem } from './PatronTrialsCatalog.js';
import { getRecordGameMeta } from './RecordsCatalog.js';
import { EPOCH_RULES, getEpochFor } from './EpochCatalog.js';
import { formatMoney } from './utils/MoneyFormat.js';
import { playKingBankRound as playKingBankRoundEngine, kingBankPayout, dealGuestHand, drawBankCard, finishGuestHand, handTotal } from './KingBankEngine.js';
import {
  LEGEND_MIN_ASCENSION,
  RELIC_MAX_LEVEL,
  RELIC_LATE_MAX_LEVEL,
  MYTHIC_RELICS,
  relicMaxLevel,
  relicUpgradeCost,
  RELIC_REROLL_COST,
  RELIC_UPGRADE_COST,
  getRelicById,
  getEdictById,
  isLegendaryRelic,
  relicEffects,
  rollRelicOptions,
  rollEdictOptions,
} from './LegendCatalog.js';
import { SONIA_VEGAN_MENU } from './FriendsCatalog.js';
import { questHintFor, questPlaceFor, capoPlaceFor } from './QuestHints.js';
import { STORY_VERSION, getStoryChapters } from './StoryCatalog.js';
import {
  BIG_JACKPOT_SYMBOL,
  CRAZY_WHEEL,
  SLOT_BIG_JACKPOT,
  hasMasterRank,
  rollCrazyWheel,
  GAME_MINUTES,
  IP_SCRATCH,
  RANK_PERKS,
  SLOT_ADVANCED,
  SLOT_ADVANCED_LINES,
  SLOT_RULES,
  SLOT_SYMBOLS,
  VIP_HIGH_ROLLER,
  slotMachinesForRank,
  VIP_WHEEL,
  RANKED_GAMES,
  RANK_XP_BOOST,
  maxGameRank,
  GRAND_MASTER,
  minigameWinMultiplier,
  ROYAL_STAKE_MULT,
  PALLET_TOWER,
  CAPO_DICE,
  capoDiceChance,
  capoDicePays,
  capoDiceRoll,
  CAPO_LIMBO,
  capoLimboResult,
  CAPO_KENO,
  capoKenoPays,
  capoKenoDraw,
  KING_BANK,
  pickPrize,
  rankFromXp,
  rankPlayWeight,
  rankWinMultiplier,
  rankXpFor,
} from './GameBalance.js';
import {
  BERO_QUOTES,
  MEAL_SLOTS,
  migrateDiscoveredDishes,
  TAKEAWAY_DISHES,
  TOTAL_CATALOG_DISHES,
} from './data/menuCatalog.js';
import {
  generateGameDayMenu,
  getWeekdayIndex,
  getWeekdayName,
} from './DailyMenuSystem.js';
import {
  AC_HEATER_POWERUP,
  CYCLIST_STANCE_POWERUP,
  GAMBLING_PITY_PERK,
  getConsoleById,
  getPowerUpById,
  getRoomUpgradeById,
  getTrophyById,
  JEEP_AVENGER,
  LIBERTY_150S,
  ROCKET_LEAGUE_RANKS,
  RL_GOLD_INDEX,
  RL_CHAMPION_INDEX,
  OVERSHOT_PERK,
  SPEED_SHOES_POWERUP,
  WARDROBE_ITEM,
} from './ShopCatalog.js';
import { RADIO_ITEM } from './RadioCatalog.js';
import {
  getEndgameUpgradeById,
  getGourmetTierById,
  getJeepPremiumPaintById,
  getJeepTuningById,
  LIBERTY_PAINTS,
  LIBERTY_TUNING_PARTS,
  LIBERTY_SLICK,
  getPecNightTierById,
  getVacationById,
  getVipTitleById,
  JEEP_CARWASH_PRICE,
  POLPO_NEWS,
  ROUND_FOR_FRIENDS_PRICE,
  DAY_TRIP_INPS_CHANCE,
  DAY_TRIP_INPS_FINE,
  DAY_TRIP_LAST_DEPARTURE_MIN,
  getDayTripById,
  GROUP_ROUND_DISH_MULT,
} from './MoneySinkCatalog.js';
import { ACHIEVEMENTS } from './AchievementsCatalog.js';
import {
  getJuveExactScoreOdds,
  JUVE_1X2_ODDS,
  JUVE_COACH,
  pickJuveLossBlame,
  pickJuveScorers,
} from './data/juveSquad2026.js';
import {
  getIsoWeekId,
  getIsoWeekSeed,
  getMonthlyCalendarEvent,
  getPrestigeTierByStars,
  NPC_PROFILES,
  RECIPE_MILESTONES,
  MAX_PRESTIGE,
} from './ExpansionCatalog.js';
import { getMorningActivityById, morningActivitiesFor, MORNING_MINUTES } from './MorningCatalog.js';
import { schedinaRoundFor, schedinaRound, serieAStandings, SCHEDINA_RULES } from './SchedinaEngine.js';
import {
  ASCENSION_MIN_PRESTIGE,
  getAscensionEconomyMultiplier,
  economyMultiplier,
  legacyEconomyMultiplier,
  legacyAscension,
  getAscensionRank,
  getHouseThemeById,
  getPatronMegaItemById,
  getPatronTalentById,
  PATRON_BLESSING,
  PATRON_TALENTS,
  CONSTELLATION,
  CONSTELLATION_MIN_ASCENSION,
  getConstellationPair,
  getPolpoPactById,
  toRoman,
} from './AscensionCatalog.js';
import {
  AVATAR_ITEMS,
  avatarKey,
  DEFAULT_AVATAR_EQUIPPED,
  getAvatarItem,
  getAvatarRewardsForAchievement,
  getAvatarRewardsForChapter,
  sanitizeAvatarPayload,
} from './AvatarCatalog.js';
import {
  MAFFUCCI_MIN_ASCENSION,
  MAFFUCCI_TRAVEL_MIN,
  MAFFUCCI_TASK_MIN,
  MAFFUCCI_TASKS,
  MAFFUCCI_PEOPLE,
  MAFFUCCI_CHAPTERS,
  getMaffucciChapter,
} from './MaffucciCatalog.js';
import {
  EMPIRE_INFLUENCE,
  CAPO_SEASONS,
  CAPO_TASKS,
  CAPO_RETIREMENTS,
  CAPO_SUSPICION,
  CAPO_WINDOW_BANDS,
  CAPO_WINDOW_MIN,
  CAPO_BERO_PROD,
  CAPO_SIGN_SUSPICION,
  CAPO_WEEK_HISTORY,
  CAPO_WEEK_PROFIT_PER_DUDU,
  CAPO_PRIVILEGES,
  capoPrivilege,
  DUDU_LEVELS,
  duduLevelCost,
  CAPO_SEASON_REWARDS,
  CAPO_WEEK_PROFIT,
  CAPO_WEEK_MEDALS,
  CAPO_OFFICE_PAY,
  DUDU_TRAITS,
  DUDU_MAX,
  HIRE_TRAITS,
  capoEye,
  capoWeekQuota,
  duduHireCost,
  duduName,
  getCapoSeason,
  capoRankFor,
  DUDU_LINES,
  DUDU_ONE_LINES,
  CAPO_INSPECTOR,
  INPS_DIRECTOR,
  EXCUSE_CARDS,
  EXCUSE_TYPES,
  EXCUSE_START_DECK,
  EXCUSE_MAX_LEVEL,
  EXCUSE_HAND,
  EXCUSE_NEW_CARD_COST,
  COUNCIL_MEMBERS,
  COUNCIL_QUESTIONS,
  COUNCIL_RESULT,
  councilQuestionPower,
  excusePower,
  excuseUpgradeCost,
  excuseValue,
  CAPO_STAKE_CARD_MULT,
  rareDuduFor,
  RARE_DUDU_PROD,
  mandateNeedScale,
  mandateRewardScale,
  MANDATE_FIXED_KEYS,
} from './CapoCatalog.js';
import { formatNum } from './utils/MoneyFormat.js';
import { empireMethods, sanitizeEmpire } from './EmpireState.js';
import { rebellionMethods, sanitizeRebellion } from './RebellionState.js';
import { spaMethods, sanitizeSpa } from './SpaState.js';
import { moonMethods, sanitizeMoon } from './LunarState.js';
import { dreamMethods, sanitizeDream } from './DreamState.js';
import { lifeMethods } from './LifeState.js';
import { kitchenFaultMethods } from './KitchenFaultState.js';
import { tvQuizMethods } from './TvQuizState.js';
import { dailyMethods } from './DailyState.js';
import { guideMethods, createNewGuide } from './GuideState.js';
import { SHOWCASE_ITEMS, SHOWCASE_BONUS_PCT, getShowcaseItem } from './ShowcaseCatalog.js';
import { cardMethods, sanitizeCardSetsSeen } from './CardState.js';
import { LORE_MAILS } from './MailCatalog.js';
import { KING_BED } from './LifeCatalog.js';

export const GameMode = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  MODAL: 'MODAL',
  PAUSED: 'PAUSED',
});

export const DayPhase = Object.freeze({
  MORNING: 'MORNING',
  HOME_LUNCH: 'HOME_LUNCH',
  AFTER_WORK: 'AFTER_WORK',
  EVENING: 'EVENING',
});

const STORAGE_KEY = 'casino_bero_life_v3';
const INITIAL_MONEY = 150;
export const MAX_PLAYS_PER_CONSOLE_DAY = 3;
export const MAX_RL_PLAYS_DAY = 4;
export const MAX_PASSIVE_BONUS_PCT = 75;
/** 2 = 5 Prestigi, 5 Ascensioni, 5 Atti (v5.38.0). */
export const PROGRESSION_VERSION = 2;
/** v5.95.0: 2 = cifre con la curva ×2 a grado (vedi _migrateEconomy). */
export const ECONOMY_VERSION = 2;
export const BASE_MEAL_STAKES = [50, 100, 300];
export const MAX_MEAL_BET = 300;
export const MAX_ROULETTE_BET = 150;
export const MAX_BLACKJACK_BET = 200;
export const MAX_SLOT_BET = 250;
export const MAX_JUVE_BET = 1000;
export const MAFFUCCI_COOLDOWN_DAYS = 3;
// Benzina alla famiglia (v5.30.0): quando la missione chiede la Carta e oggi non si può usare.
export const MAFFUCCI_FAMILY = [
  { id: 'zio', icon: '👨‍🦳', label: 'allo zio' },
  { id: 'nonno', icon: '👴', label: 'al nonno' },
  { id: 'nonna', icon: '👵', label: 'alla nonna' },
  { id: 'zia', icon: '👩‍🦱', label: 'alla zia' },
  { id: 'cugino', icon: '🧑', label: 'al cugino' },
  { id: 'cugina', icon: '👩', label: 'alla cugina' },
  { id: 'cognato', icon: '🧔', label: 'al cognato' },
  { id: 'prozio', icon: '🧓', label: 'al prozio' },
];
export const MAFFUCCI_FAMILY_SUSPICION = 5;
/**
 * v5.61.0: Sospetto del Capo della Serra (al posto di quello del Babbo), solo finché non sei tu il Capo.
 * Al massimo la Mossa del Giaguaro fallisce (si va a lavorare) e le vacanze restano chiuse
 * finché non lavori almeno un giorno.
 */
/** Incidente col Liberty (v5.106.0): una settimana sola se una missione chiede di uscire di casa. */
export const SCOOTER_CRASH_DAYS = 30;
export const SCOOTER_CRASH_QUEST_DAYS = 7;
export const SCOOTER_CRASH_QUEST_KEYS = ['plays_scratch', 'story_wash', 'asc_wash', 'plays_vipWheel', 'plays_vipHighRoller', 'emp_attic', 'emp_plancia', 'emp_ipScratch', 'reb_house', 'reb_picket', 'reb_unitedPicket', 'spa_hq', 'spa_assembly', 'spa_campaign', 'spa_pact', 'moon_site', 'moon_center'];
/**
 * v5.108.2: in malattia, infortunio o incidente il mattino offre solo "Resta a casa": niente Mossa del Giaguaro,
 * ferie né scelte del Capo. Con una missione che le chiede, il riposo dura al massimo LEAVE_QUEST_DAYS
 * (un giorno a casa, poi si torna a scegliere).
 */
export const LEAVE_QUEST_DAYS = 2;
export const LEAVE_QUEST_KEYS = ['giaguaro', 'daysOff'];
export const LEAVE_CAPO_KEYS = ['office', 'homeDays'];

export const BOSS_SUSPICION = {
  start: 20,
  max: 100,
  giaguaro: 15, // + streakStep per ogni Giaguaro di fila prima di questo
  streakStep: 10,
  vacationDay: 12, // giorno di vacanza lun–ven senza ferie da usare
  work: -50,
  fakeCaught: -25,
  ferie: -10,
  allNighter: 12, // sveglia saltata dopo la Nottata
  warnAt: 80,
};
export const MAFFUCCI_DAD_SUSPICION_DELTA = 22;
export const MONTY_COOLDOWN_DAYS = 5;

export { SLOT_SYMBOLS } from './GameBalance.js';

export const WEEKDAY_BEDTIME_MIN = 23 * 60; // 23:00 (Lunedì–Venerdì)
/** 🪞 Specchio (v5.109.0) */
export const THINK_STEP_MIN = 30;
const TV_QUIZ_START_MIN = 19 * 60;
export const THINK_THOUGHTS = [
  'Il Berò fissa il suo riflesso e prepara a mente la prossima Mossa del Giaguaro.',
  'Pensa al Maffucci. Poi pensa che il Maffucci può aspettare.',
  'Ripassa le rotazioni di Rocket League muovendo i pollici nel vuoto.',
  'Si chiede se la Juve vincerà lo Scudetto. Si risponde da solo, due volte.',
  'Conta i PolpoCoin a mente e si sente un po’ più ricco.',
  'Prova a indovinare cosa cucinerà la Friggitora stasera e gli viene fame.',
  'Si promette di andare a letto presto. Poi ci ripensa.',
  'Si guarda negli occhi e si dice: “Campione”. Ci crede.',
  'Immagina la Jeep tirata a lucido sulla Via Aurelia, finestrino giù.',
  'Fa il conto di quante cose sotto le coperte farà domattina.',
];
export const WEEKEND_BEDTIME_MIN = 26 * 60; // 02:00 (Sabato, Domenica, Malattia o Infortunio)
export const ALL_NIGHTER_BEDTIME_MIN = 29 * 60; // 05:00 (Fai Nottata +3h dalle 02:00!)
export const JUVE_BLOCK_MSG = 'Gioca la Juventus, corri a guardarla';

const JUVE_OPPONENTS = [
  'Inter',
  'Milan',
  'Napoli',
  'Roma',
  'Fiorentina',
  'Lazio',
  'Atalanta',
  'Torino',
  'Bologna',
  'Real Madrid',
  'Bayern Monaco',
];

const JUVE_KICKOFF_SLOTS = [
  18 * 60,      // 18:00
  18 * 60 + 30, // 18:30
  19 * 60,      // 19:00
  19 * 60 + 30, // 19:30
  20 * 60,      // 20:00
  20 * 60 + 30, // 20:30
  20 * 60 + 45, // 20:45
  21 * 60,      // 21:00
];

// v5.86.0: avversari delle amichevoli a sorpresa
const JUVE_FRIENDLY_OPPONENTS = ['Lucchese', 'Carrarese', 'Pisa', 'Spezia', 'Empoli', 'Livorno', 'Viareggio'];

function sanitizeJuveFriendly(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const day = Math.round(Number(raw.day));
  const startMinutes = Math.round(Number(raw.startMinutes));
  if (!Number.isFinite(day) || !Number.isFinite(startMinutes)) return null;
  return { day, startMinutes, opponent: String(raw.opponent || 'Lucchese').slice(0, 40) };
}

function sanitizeScooterMods(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const paints = Array.isArray(r.paints) ? r.paints.filter((id) => LIBERTY_PAINTS.some((p) => p.id === id)) : [];
  const paint = LIBERTY_PAINTS.some((p) => p.id === r.paint) ? r.paint : 'grigio';
  return {
    paint,
    paints: [...new Set(['grigio', ...paints])],
    parts: Array.isArray(r.parts) ? r.parts.filter((id) => LIBERTY_TUNING_PARTS.some((p) => p.id === id)) : [],
    slickOwned: Boolean(r.slickOwned),
    slick: Boolean(r.slickOwned && r.slick),
  };
}

/** Giorno del quiz della sera (Giovedì): niente partite della Juve (v5.101.0). */
const TV_QUIZ_WEEKDAY = 3;

function computeWeekendJuveMatch(dayNumber, runSeed) {
  const weekday = getWeekdayIndex(dayNumber);
  if (weekday !== 5 && weekday !== 6) return null; // Solo Sabato (5) o Domenica (6)

  const weekNum = Math.floor((Math.max(1, dayNumber) - 1) / 7) + 1;
  const seed = Math.abs((weekNum * 97 + runSeed * 31) | 0);
  // 85% dei weekend c'è partita; metà volte di Sabato sera, metà volte di Domenica sera
  if (seed % 20 >= 17) return null;
  const matchWeekday = seed % 2 === 0 ? 5 : 6;
  if (weekday !== matchWeekday) return null;

  const startMinutes = JUVE_KICKOFF_SLOTS[(seed >>> 2) % JUVE_KICKOFF_SLOTS.length];
  const opponent = JUVE_OPPONENTS[(seed >>> 5) % JUVE_OPPONENTS.length];
  return {
    opponent,
    startMinutes,
    kickoffLabel: formatMinutesToClock(startMinutes),
  };
}

const BIRTHDAY_FRIENDS = [
  'Matteo',
  'Luca',
  'Giacomo',
  'Lorenzo',
  'Federico',
  'Andrea',
  'Daniele',
];

const BIRTHDAY_VENUES = [
  'Pizzeria sul Lungomare',
  'Osteria in Versilia',
  'Sushi All You Can Eat',
  'Trattoria del Centro',
  'Birreria Artigianale',
];

function getBirthdayWeekdayForWeek(weekNum, runSeed) {
  let h0 = Math.imul((runSeed ^ 0x9e3779b9) >>> 0, 2654435761) >>> 0;
  h0 ^= h0 >>> 15;
  let w = 2 + (h0 & 1); // Prima comparsa: settimana 2 o 3
  while (w < weekNum) {
    let sh = Math.imul(((w * 374761393) ^ (runSeed * 668265263)) >>> 0, 1274126177) >>> 0;
    sh ^= sh >>> 16;
    w += 2 + (sh & 1); // Esattamente 1 compleanno ogni 2 o 3 settimane (casuale)
  }
  if (w !== weekNum) return -1;
  let dh = Math.imul(((weekNum * 2246822519) ^ (runSeed * 3266489917)) >>> 0, 668265263) >>> 0;
  dh = (dh ^ (dh >>> 13)) >>> 0;
  return 4 + (dh % 3); // Un solo giorno: Venerdì (4), Sabato (5) o Domenica (6)
}

function computeFriendBirthdayEvent(dayNumber, runSeed) {
  const weekday = getWeekdayIndex(dayNumber);
  if (weekday < 4) return null;
  const weekNum = Math.floor((Math.max(1, dayNumber) - 1) / 7) + 1;
  const targetWeekday = getBirthdayWeekdayForWeek(weekNum, runSeed);
  if (weekday !== targetWeekday) return null;

  const seed = Math.abs((weekNum * 83 + runSeed * 29 + weekday * 17) | 0);
  const friendName = BIRTHDAY_FRIENDS[(seed >>> 3) % BIRTHDAY_FRIENDS.length];
  const venue = BIRTHDAY_VENUES[(seed >>> 6) % BIRTHDAY_VENUES.length];
  return {
    friendName,
    venue,
    startMinutes: 20 * 60, // Dalle 20:00 in poi
  };
}

function parseClockToMinutes(clockText) {
  if (typeof clockText !== 'string' || !clockText.includes(':')) return 7 * 60 + 30;
  const [hStr, mStr] = clockText.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 7 * 60 + 30;
  // 00:00..05:59 rappresentano la notte dopo mezzanotte (24:00..29:59)
  return (h <= 5 ? h + 24 : h) * 60 + m;
}

function formatMinutesToClock(totalMinutes) {
  const normalized = ((Math.floor(totalMinutes) % 1440) + 1440) % 1440;
  const hh = Math.floor(normalized / 60);
  const mm = normalized % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

const RL_LOSS_QUOTES = [
  'Questo gioco non mi premia',
  'Stavo fumando',
  "C'ho i diti gronchi",
  'Questo qui usa i trucchi',
  "Un' son bono raga",
  'Mi stavo solo scaldando',
];

const TAKEAWAY_WRONG_EXCUSES = [
  'Ti hanno portato tutt’altro e pure freddo!',
  'Mancavano tutte le salse e la bibita era calda!',
  'Scatola arrivata sottosopra e ordine scambiato con quello del vicino!',
  'Hai ordinato una cosa e nel sacchetto c’era un panino moscio scondito!',
];

const MOM_AWAY_REASONS = [
  'Gita alle terme con le amiche!',
  'Weekend lungo dalla zia in montagna!',
  'Tour enogastronomico fuori provincia!',
  'Vacanza-premio al mare con la parrocchia!',
];

function createEmptyMealProgress() {
  const out = {};
  for (const slot of MEAL_SLOTS) {
    out[slot.id] = {
      resolved: false,
      skippedByWork: false,
      takeawayDish: null,
      pickedId: null,
      won: false,
      refunded: false,
      bet: 0,
      payout: 0,
      eliminatedIds: [],
      sniffUsed: false,
      hintRevealed: false,
      activeOil2x: false,
      activeShield: false,
      surprisePizza: false,
      matuffi: false,
      questLuck: false,
      veggieDebuff: false,
    };
  }
  return out;
}

const JEEP_BREAKDOWN_REASONS = [
  'Spia avaria motore accesa sul cruscotto!',
  'Sensore AdBlue impazzito dopo il semaforo!',
  'Batteria a terra davanti alla serra!',
  'Centralina in protezione: tocca portarla in officina!',
  'Rumore sospetto all’avantreno sulla rotonda!',
];

function createDefaultJeepState() {
  return {
    owned: false,
    financed: false,
    paidAmount: 0,
    totalCost: 0,
    dailyRate: JEEP_AVENGER.dailyRate,
    missedPayments: 0,
    colorHex: '#c5b6a3',
    roofHex: '#16161d',
    sticker: 'VITA DA SOGNO',
    premiumPaints: [],
    tuningParts: [],
    paintId: null,
    mechanicDaysLeft: 0,
    mechanicReason: '',
    daysSinceLastBreakdown: 0,
    totalBreakdowns: 0,
  };
}

function createDefaultPolpoState() {
  return {
    price: 100,
    history: [88, 96, 108, 95, 102, 100],
    holdings: 0,
    avgCost: 0,
    lastNews: '🐙 Il Polpo ha appena quotato PolpoCoin sul mercato del bar!',
    profitedOnce: false,
    nextTrend: 'flat',
  };
}

/** v5.71.0: quanto vale per le missioni un piatto indovinato con questa serie (1 → 5). */
export function mealQuestCredit(streak) {
  return Math.max(1, Math.min(5, 1 + Math.floor((Math.max(1, streak) - 1) / 3)));
}

function createDefaultTodayFlags(startMoney = INITIAL_MONEY) {
  return {
    friggiTipUsed: '', // v5.71.0: Suggerimento della Friggitora (Lv.5), una volta al giorno
    scrolledInsta: false,
    watchedDonnine: false,
    morningDone: [],
    nerdedPc: false,
    checkedDiscord: false,
    dailyBonusPct: 0,
    groupRoundOffered: false,
    dayTripDone: false, // gita in giornata in Toscana già fatta oggi
    groupRoundFrom: '', // Giro al gruppo attivo oggi (vincite dei piatti ×2): chi l'ha offerto
    morningOutcome: null,
    discordRumor: null,
    discordRumorSlot: null,
    discordRumorLabel: null,
    inpsTriggeredToday: false,
    dadTriggeredToday: false,
    microEventTriggeredToday: false,
    scratchedToday: false,
    gourmetTier: null,
    jeepWashedToday: false,
    juveWatched: false,
    actionsCount: 0,
    rlPlaysToday: 0,
    dayStartMoney: startMoney,
    consolePlays: { switch: 0, ps5: 0, steamdeck: 0 },
    tgWatchedToday: false,
    q8CoffeeToday: false,
    q8GoldScratchToday: false,
    q8GossipToday: false,
    mechanicHaggledToday: false,
    vipHighRollerToday: false,
    activityCategories: [],
    flowNotified: false,
    birthdayHandled: false,
    allNighterActive: false,
    highRollerRefundUsed: false,
    montyTriggeredToday: false,
  };
}

function createDefaultWeeklyState(weekNumber = 1) {
  return {
    weekNumber,
    mealsWon: 0,
    gamesPlayed: 0,
    specialEvents: 0,
    claimedIds: [],
  };
}

function computeDailyEvent(dayNumber, runSeed) {
  const weekday = getWeekdayIndex(dayNumber);
  if (weekday === 2) {
    return {
      id: 'mercoldi_camaiore',
      title: '🎺 È MERCOLDÌ! (Camaiorese DOC · 1.25x)',
      desc: 'Giorno sacro a Camaiore: 1.25x automatico su TUTTE le vincite di oggi (Menù, Roulette, Blackjack, Slot)!',
      bonusPct: 0,
      globalMult: 1.25,
    };
  }
  if (weekday === 6) {
    return {
      id: 'domenica_nonna',
      title: '👵 Domenica dalla Nonna!',
      desc: 'Tavola imbandita speciale: +20% su tutte le vincite del menù oggi (e si fa fino alle 02:00!).',
      bonusPct: 20,
    };
  }
  const hash = (dayNumber * 37 + runSeed * 13) % 10;
  if (hash < 2) {
    return {
      id: 'offerta_finocchini',
      title: '🥬 Offerta Finocchini & Patate!',
      desc: 'La Friggitora ha fatto scorta al mercato: +20% extra se vinci con Finocchini o Patate Novelle!',
      bonusPct: 20,
    };
  }
  if (hash === 2 || hash === 3) {
    return {
      id: 'slot_calde',
      title: '🎰 Macchinette Calde del Bar!',
      desc: 'Oggi le Slot 3D in Cucina sono in giornata di grazia: +35% su tutte le vincite alle Slot!',
      bonusPct: 0,
    };
  }
  if (hash === 4) {
    return {
      id: 'straordinario_serra',
      title: '🚜 Straordinario in Serra di Fiori!',
      desc: 'Consegna urgente di gerani: paga extra garantita se oggi completi il turno sul muletto!',
      bonusPct: 0,
    };
  }
  if (hash === 5) {
    return {
      id: 'polpo_zero_fee',
      title: '🐙 Il Polpo è Generoso (0% Fee)!',
      desc: 'Oggi il Polpo azzera le commissioni (0%) su compravendita PolpoCoin!',
      bonusPct: 0,
    };
  }
  if (hash === 6) {
    return {
      id: 'promo_q8_marika',
      title: '⛽ Promo IP da Marika!',
      desc: "Se indovini la Merenda di oggi (specie all'IP da Marika!), buono extra in euro subito!",
      bonusPct: 0,
    };
  }
  if (hash === 7) {
    return {
      id: 'forno_turbo',
      title: '🔥 Forno Turbo della Friggitora!',
      desc: 'Forno ventilato a palla: +25% extra se vinci scommettendo su un piatto "Al forno" o "Secondo"!',
      bonusPct: 0,
    };
  }
  if (hash === 8 || hash === 9) {
    return {
      id: 'friggitora_distratta',
      title: '👩 Debuff della Friggitora al Blackjack!',
      desc: 'Oggi La Friggitora ha la testa ai fornelli: al tavolo del Blackjack è distratta e sballa molto più facilmente!',
      bonusPct: 0,
    };
  }
  return null;
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

/** Requisito del Capo con il numero e i plurali giusti (dal Mandato III "1 volta" diventa "2 volte"). */
const CAPO_PLURALS = [
  [/\{n\} volta\b/, '{n} volte'],
  [/\{n\} settimana\b/, '{n} settimane'],
  [/\{n\} giocata\b/, '{n} giocate'],
  [/\{n\} torre\b/, '{n} torri'],
  [/\{n\} Consiglio\b/, '{n} Consigli'],
  [/\{n\} giorno\b/, '{n} giorni'],
  [/\{n\} partita\b/, '{n} partite'],
];
function capoLabel(label, need) {
  let out = label;
  if (need > 1) for (const [re, to] of CAPO_PLURALS) out = out.replace(re, to);
  return out.replace('{n}', formatNum(need));
}

/** v5.94.0: Prova della Serra (dal grado V) e Punti Patron a fine Stagione del Capo. */
// v5.103.0: senza missione dell'IP, probabilità al giorno che Marika passi lo stesso (Berò infortunato).
const MARIKA_RANDOM_CHANCE = 0.15;
// v5.103.0: cosa dice Marika quando viene in Camera col Berò infortunato.
const MARIKA_VISIT_LINES = [
  '«Visto che all’IP non ci puoi venire, l’IP viene da te. Cappuccino e cornetto alla crema, come piace a te.»',
  '«Ho chiuso la cassa dieci minuti, tanto il caffè lo sapevo fare anche qui. Guarisci presto, eh?»',
  '«Ti ho portato la brioche più bella della vetrina. Non dirlo agli altri clienti.»',
  '«Il motorino lo lasciamo stare per un po’, va bene? Intanto la colazione te la porto io.»',
  '«Ogni giorno che non passi dall’IP mi manca qualcosa. Allora passo io.»',
];
const SERRA_TRIAL = { minAscension: 5, seasonPoints: 2, goldPoints: 3 };
// Corte del Re (v5.99.0): regalo all'ospite una volta al giorno, Medaglie al Re.
const COURT_VISIT = { euroBase: 4000, bonusPct: 5, kingMedalsPerDay: 3 };

/** v5.94.0: voci tenute nel registro della progressione. */
const PROGRESS_LOG_MAX = 300;

export class GameState {
  constructor() {
    this.mode = GameMode.MENU;
    this._listeners = new Map();

    // Eventi live temporanei (Visita Fiscale INPS & Visita del Babbo)
    this.inpsAlert = { active: false, timeLeft: 0 };
    this.dadAlert = { active: false, timeLeft: 0 };
    // Maffucci (v5.35.0): flag dev dal server e posizione "al Maffucci" (non salvati).
    this.devMode = false;
    this.atMaffucci = false;
    this.onMoon = false; // 🌕 sulla Luna (v6.8.0), non salvato
    this.maffucciVehicle = 'scooter';

    const saved = this._loadLocalSave();
    this._applySaveObject(saved, false);
    this._installStoryHooks();
    this._installGuideHooks();
    this._saveLocal();
  }

  /**
   * Storia a Atti: conta le azioni riuscite ({ ok: true }) senza toccare ogni metodo.
   * I contatori stanno in storyStats e si azzerano a ogni Prestigio.
   */
  _installStoryHooks() {
    const hooks = {
      useMaffucciCardForFuel: 'maffucci',
      drinkWithFriend: 'drink',
      spinCrazyWheel: 'crazySpin',
      recordConsoleMiniGame: 'consoleGame',
      useMaffucciCardForJeepRate: 'maffucci',
      payFamilyFuel: 'maffucci',
      payBill: 'bill',
      visitQ8Coffee: 'ipVisit',
      claimScratchCardPrize: 'freeScratch',
      openCardPack: 'pack',
      watchDailyTg: 'tg',
      buyPolpoCoin: 'coinBuy',
      sellPolpoCoin: 'coinSell',
      playPolpoInvitational: 'invitational',
      doCheckDiscord: 'discord',
      doNerdAtPc: 'nerd',
      playRocketLeague: 'rl',
      doWowRaid: 'wow',
      doMorningActivity: 'insta',
      placeWeekendSchedina: 'schedina',
      claimWeeklyChallenge: 'weekly',
      buyJeepTuning: 'tuning',
      buyJeepPremiumPaint: 'paint',
      washJeepToday: 'wash',
      buyOrEquipAvatarItem: 'equip',
      attendFriendBirthday: 'birthday',
      tryDodgeFriendBirthday: 'birthday',
      // Una vacanza conta sia per la Prova del Mare (vacation) sia per la storia (vacTrip).
      bookVacation: ['vacation', 'vacTrip'],
      takeDayTrip: 'dayTrip',
      claimSurpriseBirthday: 'birthday',
    };
    for (const [method, key] of Object.entries(hooks)) {
      const orig = this[method];
      if (typeof orig !== 'function') continue;
      this[method] = (...args) => {
        const res = orig.apply(this, args);
        if (res && res.ok === true) {
          for (const k of Array.isArray(key) ? key : [key]) this.trackStory(k);
          if (method === 'sellPolpoCoin' && (res.profit || 0) > 0) this.trackStory('coinProfit');
        }
        return res;
      };
    }
  }

  trackStory(key, amount = 1) {
    if (!key) return;
    if (!this.storyStats || typeof this.storyStats !== 'object') this.storyStats = { plays: {} };
    // Epoca del Mare (v5.96.0): vacanze e gite contano doppio.
    const sea = this._epochRule('sea');
    if (sea && (key === 'vacation' || key === 'vacTrip' || key === 'dayTrip')) amount *= sea.vacationStoryMult;
    this.storyStats[key] = (Number(this.storyStats[key]) || 0) + amount;
    // Prove del Patron: gli stessi contatori, ma su tutta l'Ascensione.
    if (!this.ascStats || typeof this.ascStats !== 'object') this.ascStats = {};
    this.ascStats[key] = (Number(this.ascStats[key]) || 0) + amount;
    if (key === 'emote' || key === 'tv' || key === 'radio') this._dailyOnStory?.(key);
    this._empireOnStory?.(key, amount); // 🏛️ Impero (v5.119.0)
    // v5.67.0: il Quest Log si aggiorna subito (prima le emote restavano indietro fino al prossimo evento).
    if (!this._storyFlushQueued) {
      this._storyFlushQueued = true;
      queueMicrotask(() => {
        this._storyFlushQueued = false;
        this._saveLocal();
        this._emit('stateChange');
      });
    }
  }

  /** v5.94.0: segna un passo della progressione (k = prestige, ascension, capo, season, mandate). */
  _logProgress(k, extra = {}) {
    if (!Array.isArray(this.progressLog)) this.progressLog = [];
    this.progressLog.push({
      k,
      t: Date.now(),
      m: Math.round((this.playtimeSeconds || 0) / 60),
      d: this.dayNumber || 0,
      a: this.ascensionLevel || 0,
      p: this.prestigeStars || 0,
      ...extra,
    });
    if (this.progressLog.length > PROGRESS_LOG_MAX) this.progressLog = this.progressLog.slice(-PROGRESS_LOG_MAX);
  }

  /**
   * v5.94.0: il Capo passa al giro nuovo. I giorni ripartono da 1: la settimana in corso tiene i
   * giorni già fatti (weekStart può andare sotto 1) e i segni di oggi si azzerano.
   */
  _capoForNewRun() {
    const c = this.capo;
    if (c?.started) {
      const done = Math.max(0, Math.min(6, (this.dayNumber || 1) - (c.weekStart || 0)));
      c.weekStart = 1 - done;
      if (c.today) c.today.day = 0;
      c.window = null;
    }
    return c;
  }

  /** Contatore su tutta l'Ascensione che tiene il massimo (es. la serie 🔥). */
  _ascMax(key, value) {
    if (!this.ascStats || typeof this.ascStats !== 'object') this.ascStats = {};
    const v = Number(value) || 0;
    if (v > (Number(this.ascStats[key]) || 0)) this.ascStats[key] = v;
  }

  /**
   * Prove pescate del grado (v5.97.0, dal VI): una è sempre la Varietà (i 3 giochi meno giocati),
   * l'altra a caso tra quelle che puoi fare, diversa da quelle del grado prima. Fissate per tutto il grado.
   */
  getTrialDraw() {
    const lv = this.ascensionLevel || 0;
    if (this.trialDraw && this.trialDraw.asc === lv && this.trialDraw.games.length === 3) return this.trialDraw;
    const prev = this.trialDraw?.prev || [];
    const games = VARIETY_GAMES.filter((k) => RANKED_GAMES.some((g) => g.key === k))
      .sort((x, y) => (this.gameRankXp?.[x] || 0) - (this.gameRankXp?.[y] || 0))
      .slice(0, 3);
    const pool = ROTATING_TRIALS.filter((t) => (!t.available || t.available(this)) && !prev.includes(t.id));
    const pick = (pool.length ? pool : ROTATING_TRIALS)[Math.floor(Math.random() * (pool.length || ROTATING_TRIALS.length))].id;
    const varietyFirst = Math.random() < 0.5;
    this.trialDraw = { asc: lv, a: varietyFirst ? 'rot_variety' : pick, b: varietyFirst ? pick : 'rot_variety', games, prev };
    if (lv >= TRIAL_ROTATION_MIN) this._saveLocal?.();
    return this.trialDraw;
  }

  getAscStat(key) {
    return Number(this.ascStats?.[key]) || 0;
  }

  /** Prove del Patron del grado in corso (solo da Ascensione I in su). */
  getPatronTrialStatuses() {
    return patronTrialsFor(this).map((t) => {
      const reqs = t.reqs.map((r) => ({
        key: r.key,
        label: r.label(this),
        progress: r.progress(this),
        done: Boolean(r.check(this)),
        hint: questHintFor(r.key)?.hint || '',
        place: questPlaceFor(r.key),
      }));
      const done = this.hasPatronPurchase(t.itemId);
      const allMet = reqs.every((r) => r.done);
      return { ...t, reqs, done, allMet, price: this.getScaledPrice(t.basePrice), item: getPatronMegaItemById(t.itemId) };
    });
  }

  /**
   * 🌿 La Prova della Serra (v5.94.0): dal grado V per salire di grado serve chiudere una Stagione
   * del Capo in questa Ascensione (o diventare Capo, la prima volta). Una Stagione dura almeno
   * 3 settimane, quasi quanto un'Ascensione ai gradi alti: così ogni grado ha la sua Stagione.
   */
  getSerraTrialStatus() {
    // v5.118.0: dal grado XI, dove c'è un acquisto dell'Impero, la Prova è quella dell'Impero (stessa forma).
    const empireTrial = this.getEmpireTrialStatus?.();
    if (empireTrial) return empireTrial;
    if ((this.ascensionLevel || 0) < SERRA_TRIAL.minAscension) return null;
    const isCapo = Boolean(this.maffucci?.isCapo);
    const seasons = this.getAscStat('capoSeason');
    const became = this.getAscStat('capoBecame');
    const done = seasons >= 1 || became >= 1;
    const req = {
      key: 'asc_capoSeason',
      label: isCapo ? 'Chiudi una Stagione della Serra in questa Ascensione' : 'Diventa Capo Operaio (arco del Maffucci)',
      progress: isCapo ? `${Math.min(1, seasons)}/1` : `${Math.min(1, became)}/1`,
      done,
      hint: questHintFor('asc_capoSeason')?.hint || '',
      place: null,
    };
    return {
      id: 'trial_serra',
      name: 'La Prova della Serra',
      icon: '🌿',
      story: 'Dal grado V il Patron non sale senza la Serra: il Consiglio vuole vedere una Stagione chiusa a ogni grado.',
      perk: `+${SERRA_TRIAL.seasonPoints} 🪙 a ogni Stagione chiusa (+${SERRA_TRIAL.goldPoints} con la Stagione d’Oro)`,
      reqs: [req],
      done,
      allMet: done,
      virtual: true,
    };
  }

  /** Giorni minimi della storia: le Chiavi della Versilia li riducono del 30%. */
  getStoryDaysMultiplier() {
    const keys = this.hasPatronPurchase('versilia_crown') ? 0.6 : this.hasPatronPurchase('versilia_keys') ? 0.7 : 1;
    // 💭 déjà‑vu Storia già vista (v6.10.0)
    const longDream = this._dreamRule?.('lungo')?.storyDaysMult || 1; // 🌀 Sogno lungo (v6.11.0)
    return keys * longDream * Math.max(0.4, 1 + (this.getLegendBonus('storyDays') - (this.getDejaValue?.('storia') || 0)) / 100);
  }

  getStoryStat(key) {
    return Number(this.storyStats?.[key]) || 0;
  }

  /** Giorni in serra per la storia: turni fatti + giorni di malattia/infortunio. */
  getStorySerraDays() {
    return (this.daysWorked || 0) + this.getStoryStat('serraOff');
  }

  /** Partite di questo giro a un gioco col rank (Plinko: lanci, Poker: mani). */
  getStoryPlays(game) {
    return Number(this.storyStats?.plays?.[game]) || 0;
  }

  /** Atto della storia del giro corrente (Prestigio 0–9, versione Patron in Ascensione). */
  getStoryInfo() {
    return getStoryChapters(this.prestigeStars || 0, this.ascensionLevel || 0);
  }

  /**
   * Funzioni sbloccate dai capitoli dell'Atto I (Gratta e Vinci d’Oro = cap2, Sala VIP = cap3,
   * Polpo Invitational = cap4): dopo il primo Prestigio restano sempre aperte.
   */
  hasStoryUnlock(chapterId) {
    return (
      (this.prestigeStars || 0) >= 1 ||
      (this.ascensionLevel || 0) >= 1 ||
      (this.claimedChapters || []).includes(chapterId)
    );
  }

  get chips() {
    return this.money;
  }

  get weekdayName() {
    return getWeekdayName(this.dayNumber);
  }

  _applySaveObject(saved, emitEvents = true) {
    this.runSeed = saved?.runSeed ?? Math.floor(Math.random() * 1000000);
    this.dayNumber = saved?.dayNumber ?? 1;
    this.currentMinutes = Number.isFinite(saved?.currentMinutes)
      ? saved.currentMinutes
      : parseClockToMinutes(saved?.clockText || '07:30');
    this.clockText = formatMinutesToClock(this.currentMinutes);
    this.dayPhase = saved?.dayPhase ?? DayPhase.MORNING;

    this.money = Number.isFinite(saved?.money) && saved.money >= 0 ? saved.money : INITIAL_MONEY;
    this.totalWon = saved?.totalWon ?? 0;

    this.leaveType = saved?.leaveType ?? null;
    this.leaveDaysLeft = saved?.leaveDaysLeft ?? 0;
    this.daysWorked = saved?.daysWorked ?? 0;
    this.giaguaroCount = saved?.giaguaroCount ?? 0;
    this.totalDaysOff = saved?.totalDaysOff ?? 0;
    this.totalMealWins = saved?.totalMealWins ?? 0;
    this.mealStreak = Math.max(0, Math.floor(Number(saved?.mealStreak) || 0)); // v5.71.0: piatti indovinati di fila
    this.bestMealStreak = Math.max(0, Math.floor(Number(saved?.bestMealStreak) || 0));
    this.finocchiniWins = saved?.finocchiniWins ?? 0;
    this.inpsSurvived = saved?.inpsSurvived ?? 0;
    this.dadSurvived = saved?.dadSurvived ?? 0;
    this.mercoldiWins = saved?.mercoldiWins ?? 0;
    this.lastWowRaidWeek = saved?.lastWowRaidWeek ?? 0;
    this.wowRaidsCompleted = saved?.wowRaidsCompleted ?? 0;
    this.lastDonnineWeek = saved?.lastDonnineWeek ?? 0;
    this.donnineCount = saved?.donnineCount ?? 0;
    this.juveMatchesWatched = saved?.juveMatchesWatched ?? 0;
    // v5.86.0: amichevole a sorpresa messa in calendario quando la missione chiede la Juve
    this.juveFriendly = sanitizeJuveFriendly(saved?.juveFriendly);
    this.momAwayDaysLeft = Math.max(0, Math.round(Number(saved?.momAwayDaysLeft) || 0));
    this.momAwayReason = typeof saved?.momAwayReason === 'string' ? saved.momAwayReason : '';
    this.daysUntilNextMomAway = Number.isFinite(saved?.daysUntilNextMomAway)
      ? Math.max(1, Math.round(saved.daysUntilNextMomAway))
      : 7 + Math.floor(Math.random() * 15); // 1-3 settimane (7-21 giorni)
    this.scooterOwned = Boolean(saved?.scooterOwned);
    // v5.87.0: tuning del Liberty 150S (vernice, pezzi, Gomme Slick)
    this.scooterMods = sanitizeScooterMods(saved?.scooterMods);
    this.hasPityPerk = Boolean(saved?.hasPityPerk);
    this.hasCyclistStance = Boolean(saved?.hasCyclistStance);
    this.hasSpeedShoes = Boolean(saved?.hasSpeedShoes);
    this.hasRadio = Boolean(saved?.hasRadio);
    this.hasWardrobe = Boolean(saved?.hasWardrobe);
    this.hasAcHeater = Boolean(saved?.hasAcHeater);
    // v5.73.0: Vetrina del Campione (si azzera col Prestigio, come gli altri Perk)
    this.showcaseOwned = Array.isArray(saved?.showcaseOwned) ? saved.showcaseOwned.filter((id) => getShowcaseItem(id)) : [];
    this.acHeaterOn = Boolean(saved?.hasAcHeater && saved?.acHeaterOn);
    this.vacationDays = Math.max(
      0,
      Math.round((Number(saved?.vacationDays) || 0) * 100) / 100
    );
    this.gamblingLossStreak = Math.max(0, Math.round(Number(saved?.gamblingLossStreak) || 0));
    this.rouletteLossStreak = Math.max(0, Math.round(Number(saved?.rouletteLossStreak) || 0));
    this.slotWinStreak = Math.max(0, Math.round(Number(saved?.slotWinStreak) || 0));
    this.lazySleepStreak = Math.max(0, Math.round(Number(saved?.lazySleepStreak) || 0));
    this.lazyPenaltyActive = Boolean(saved?.lazyPenaltyActive);
    // v5.108.0: aggiunti Bronze e Silver in fondo alla scala (v: 2); i salvataggi vecchi (Gold I = 0) salgono di RL_GOLD_INDEX
    const rlShift = saved?.rocketLeague && saved.rocketLeague.v !== 2 ? RL_GOLD_INDEX : 0;
    this.hasOvershot = Boolean(saved?.hasOvershot);
    this.rocketLeague = {
      v: 2,
      rankIndex: Math.max(
        0,
        Math.min(ROCKET_LEAGUE_RANKS.length - 1, Math.round(Number(saved?.rocketLeague?.rankIndex) || 0) + rlShift)
      ),
      reachedSsl: Boolean(saved?.rocketLeague?.reachedSsl),
      wins: Math.max(0, Math.round(Number(saved?.rocketLeague?.wins) || 0)),
      losses: Math.max(0, Math.round(Number(saved?.rocketLeague?.losses) || 0)),
    };

    this.todayFlags = {
      ...createDefaultTodayFlags(this.money),
      ...(saved?.todayFlags || {}),
      consolePlays: {
        switch: 0,
        ps5: 0,
        steamdeck: 0,
        ...(saved?.todayFlags?.consolePlays || {}),
      },
      activityCategories: Array.isArray(saved?.todayFlags?.activityCategories)
        ? [...saved.todayFlags.activityCategories]
        : [],
    };
    const curWeek = this.getWeekNumber();
    this.weekly =
      saved?.weekly?.weekNumber === curWeek
        ? {
            ...createDefaultWeeklyState(curWeek),
            ...saved.weekly,
            claimedIds: Array.isArray(saved.weekly.claimedIds) ? [...saved.weekly.claimedIds] : [],
          }
        : createDefaultWeeklyState(curWeek);

    // Espansione v2.0.0: Capitoli, Prestigio, Affinità NPC, Ricettario, Schedina, Eventi & Settimana Uguale
    this.claimedChapters = Array.isArray(saved?.claimedChapters) ? [...saved.claimedChapters] : ['cap1'];
    if (!this.claimedChapters.includes('cap1')) this.claimedChapters.unshift('cap1');
    this.prestigeStars = Math.max(0, Math.round(Number(saved?.prestigeStars) || 0));
    this.ascensionLevel = Math.max(0, Math.round(Number(saved?.ascensionLevel) || 0));
    this.progressionVersion = Number(saved?.progressionVersion) || 0;
    if (saved && this.progressionVersion < PROGRESSION_VERSION) this._migrateToFiveActs();
    this.progressionVersion = PROGRESSION_VERSION;
    // v5.117.0: oltre il Prestigio 5 non si va (un bug lasciava rifare il Prestigio dopo l'Atto 5 invece di ascendere)
    if (this.prestigeStars > MAX_PRESTIGE) this.prestigeStars = MAX_PRESTIGE;
    this.patronPoints = Math.max(0, Math.round(Number(saved?.patronPoints) || 0));
    this.patronTalents = Array.isArray(saved?.patronTalents) ? [...new Set(saved.patronTalents)] : [];
    this.patronBlessings = Math.max(0, Math.round(Number(saved?.patronBlessings) || 0));
    // v5.98.0: Costellazione del Patron { lit: {coppia: lato}, changedAsc } e Gran Maestro { gioco: premi presi }.
    this.constellation = this._sanitizeConstellation(saved?.constellation);
    this.empire = sanitizeEmpire(saved?.empire); // 🏛️ Impero del Maffucci (v5.118.0)
    this.rebellion = sanitizeRebellion(saved?.rebellion); // ✊ Ribellione dei Dudu (v5.123.0)
    this.spa = sanitizeSpa(saved?.spa); // 📈 Maffucci S.p.A. (v5.128.0)
    this.moon = sanitizeMoon(saved?.moon); // 🌕 Maffucci Lunare (v6.4.0)
    this.dream = sanitizeDream(saved?.dream); // 🌅 Il Risveglio (v6.9.0)
    this.grandMaster = {};
    for (const [k, v] of Object.entries(saved?.grandMaster || {})) {
      const n = Math.max(0, Math.min(GRAND_MASTER.ranks.length, Math.floor(Number(v) || 0)));
      if (n && RANKED_GAMES.some((g) => g.key === k)) this.grandMaster[k] = n;
    }
    this.activePacts = Array.isArray(saved?.activePacts)
      ? [...new Set(saved.activePacts.filter((id) => Boolean(getPolpoPactById(id))))]
      : [];
    const savedTheme = getHouseThemeById(saved?.houseTheme);
    this.houseTheme = this.ascensionLevel >= savedTheme.minAscension ? savedTheme.id : 'classic';
    this.patronPurchases = Array.isArray(saved?.patronPurchases)
      ? [...new Set(saved.patronPurchases)]
      : [];
    // v5.97.0: Prove pescate del grado (dal VI), tenute tra i Prestigi.
    const td = saved?.trialDraw;
    this.trialDraw = td && typeof td === 'object' && typeof td.a === 'string' && typeof td.b === 'string'
      ? { asc: Math.floor(Number(td.asc) || 0), a: td.a, b: td.b, games: Array.isArray(td.games) ? td.games.filter((g) => VARIETY_GAMES.includes(g)).slice(0, 3) : [], prev: Array.isArray(td.prev) ? td.prev.slice(0, 2) : [] }
      : null;
    this.legend = this._sanitizeLegend(saved?.legend);
    this.maffucci = this._sanitizeMaffucci(saved?.maffucci);
    this.capo = this._sanitizeCapo(saved?.capo);
    this.life = this._sanitizeLife(saved?.life);
    this.daily = this._sanitizeDaily(saved?.daily); // 📅 Calendario e sfide del giorno (v5.64.0)
    // 🧭 Primo giorno guidato (v5.65.0): solo per le partite nuove (nessun salvataggio).
    this.guide = saved ? this._sanitizeGuide(saved.guide) : createNewGuide();
    // ✉️ Posta del PC (v5.66.0): id delle mail già lette (conservati tra Prestigio e Ascensione).
    this.mailRead = Array.isArray(saved?.mailRead) ? saved.mailRead.filter((x) => typeof x === 'string').slice(-300) : [];
    // v5.94.0: registro della progressione (Prestigi, Ascensioni, Stagioni e Mandati del Capo) per misurare il ritmo
    this.progressLog = Array.isArray(saved?.progressLog)
      ? saved.progressLog.filter((e) => e && typeof e === 'object' && typeof e.k === 'string').slice(-PROGRESS_LOG_MAX)
      : [];
    // 📻 Brani della Soundtrack bloccati in autoplay (salvati per account nel Cloud Save — v5.83.0).
    this.radioBlockedTracks = Array.isArray(saved?.radioBlockedTracks)
      ? [...new Set(saved.radioBlockedTracks.filter((x) => typeof x === 'string'))].slice(0, 200)
      : [];
    // 🎬 Brani impostati su Extended Cut (salvati per account; di base vuoto = Normale — v5.84.0).
    this.radioExtendedTracks = Array.isArray(saved?.radioExtendedTracks)
      ? [...new Set(saved.radioExtendedTracks.filter((x) => typeof x === 'string'))].slice(0, 50)
      : [];
    this.lastMealStake =
      Number.isFinite(Number(saved?.lastMealStake)) && Number(saved?.lastMealStake) > 0
        ? Math.round(Number(saved.lastMealStake))
        : null;
    this.familyFuelLastDay = Math.max(0, Math.round(Number(saved?.familyFuelLastDay) || 0));
    this.maffucciCardLastUsedDay = Math.max(
      0,
      Math.round(Number(saved?.maffucciCardLastUsedDay) || 0)
    );
    this.lastMontyDay = Math.max(0, Math.round(Number(saved?.lastMontyDay) || 0));
    this.npcXp = {
      friggitora: Math.max(0, Math.round(Number(saved?.npcXp?.friggitora) || 0)),
      polpo: Math.max(0, Math.round(Number(saved?.npcXp?.polpo) || 0)),
      marika: Math.max(0, Math.round(Number(saved?.npcXp?.marika) || 0)),
    };
    // v5.61.0: il Sospetto del Babbo non c'è più; tutti ripartono da BOSS_SUSPICION.start.
    this.bossSuspicion = Number.isFinite(Number(saved?.bossSuspicion))
      ? Math.max(0, Math.min(BOSS_SUSPICION.max, Math.round(Number(saved.bossSuspicion))))
      : BOSS_SUSPICION.start;
    this.giaguaroStreak = Math.max(0, Math.round(Number(saved?.giaguaroStreak) || 0));
    // Serie 🔥 di vincite di fila (v5.63.0), conservata tra Prestigio e Ascensione.
    this.winStreak = Math.max(0, Math.round(Number(saved?.winStreak) || 0));
    this.courtVisits = Math.max(0, Math.round(Number(saved?.courtVisits) || 0)); // Corte del Re (v5.99.0)
    this.bestWinStreak = Math.max(this.winStreak, Math.round(Number(saved?.bestWinStreak) || 0));
    this.lastGiaguaroDay = Number.isFinite(Number(saved?.lastGiaguaroDay)) ? Number(saved.lastGiaguaroDay) : null;
    this.discoveredDishes = migrateDiscoveredDishes(saved?.discoveredDishes);
    this.claimedRecipeMilestones = Array.isArray(saved?.claimedRecipeMilestones)
      ? [...saved.claimedRecipeMilestones]
      : [];
    this.lastVipWheelWeek = Math.max(0, Math.round(Number(saved?.lastVipWheelWeek) || 0));
    this.lastPolpoTourneyWeek = Math.max(0, Math.round(Number(saved?.lastPolpoTourneyWeek) || 0));
    this.schedina =
      saved?.schedina && typeof saved.schedina === 'object' ? { ...saved.schedina } : null;
    const curIsoWeek = getIsoWeekId();
    this.isoWeekId = curIsoWeek;
    this.isoWeekProfit =
      saved?.isoWeekId === curIsoWeek ? Math.max(0, Math.round(Number(saved?.isoWeekProfit) || 0)) : 0;
    this.isSameSeedMode = Boolean(saved?.isSameSeedMode);
    this.playtimeSeconds = Math.max(0, Number(saved?.playtimeSeconds) || 0);
    this._playtimePersistAcc = 0;
    this.avatarOwned = Array.isArray(saved?.avatarOwned)
      ? [...new Set(saved.avatarOwned.filter((x) => typeof x === 'string'))]
      : [];
    const rawEq = saved?.avatarEquipped && typeof saved.avatarEquipped === 'object' ? saved.avatarEquipped : {};
    this.avatarEquipped = {
      shirt: getAvatarItem('shirt', rawEq.shirt) ? rawEq.shirt : DEFAULT_AVATAR_EQUIPPED.shirt,
      hat: getAvatarItem('hat', rawEq.hat) ? rawEq.hat : DEFAULT_AVATAR_EQUIPPED.hat,
      glasses: getAvatarItem('glasses', rawEq.glasses) ? rawEq.glasses : DEFAULT_AVATAR_EQUIPPED.glasses,
      aura: getAvatarItem('aura', rawEq.aura) ? rawEq.aura : DEFAULT_AVATAR_EQUIPPED.aura,
      pet: getAvatarItem('pet', rawEq.pet) ? rawEq.pet : DEFAULT_AVATAR_EQUIPPED.pet,
      hair: getAvatarItem('hair', rawEq.hair) ? rawEq.hair : DEFAULT_AVATAR_EQUIPPED.hair,
    };

    this.inventory = {
      sniff: 1,
      whatsapp: 0,
      oil2x: 0,
      sofaShield: 0,
      ...(saved?.inventory || {}),
    };

    this.trophies = Array.isArray(saved?.trophies) ? [...saved.trophies] : [];
    this.consoles = Array.isArray(saved?.consoles) ? [...saved.consoles] : [];
    this.roomUpgrades = Array.isArray(saved?.roomUpgrades) ? [...saved.roomUpgrades] : [];
    this.endgameUpgrades = Array.isArray(saved?.endgameUpgrades) ? [...saved.endgameUpgrades] : [];
    this.vacations = Array.isArray(saved?.vacations) ? [...saved.vacations] : [];
    this.dayTripsVisited = Array.isArray(saved?.dayTripsVisited) ? [...saved.dayTripsVisited] : [];
    this.slotJackpotSince = Number.isFinite(saved?.slotJackpotSince) ? saved.slotJackpotSince : null;
    // Big Jackpot (v5.38.0): parte accumulata dalle puntate perse, in € a Prestigio 0.
    // I vecchi salvataggi ripartono da quanto era cresciuto col tempo di gioco.
    if (Number.isFinite(saved?.slotJackpotPool)) {
      this.slotJackpotPool = Math.max(0, saved.slotJackpotPool);
    } else if (Number.isFinite(this.slotJackpotSince)) {
      const steps = Math.floor(Math.max(0, (Number(saved?.playtimeSeconds) || 0) - this.slotJackpotSince) / SLOT_BIG_JACKPOT.legacyStepSeconds);
      this.slotJackpotPool = Math.min(SLOT_BIG_JACKPOT.legacyMaxSteps, steps) * SLOT_BIG_JACKPOT.legacyGrowPerStep;
    } else {
      this.slotJackpotPool = 0;
    }
    this.slotBigJackpots = Number(saved?.slotBigJackpots) || 0;
    // Mani di Poker dall'ultima Mano fortunata (v5.43.2): non si mostra in gioco.
    this.pokerLuckHands = Math.max(0, Number(saved?.pokerLuckHands) || 0);
    this.crazyWheel = saved?.crazyWheel && typeof saved.crazyWheel === 'object' ? { ...saved.crazyWheel } : null;
    this.inpsTripFines = saved?.inpsTripFines ?? 0;
    this.vipTitles = Array.isArray(saved?.vipTitles) ? [...saved.vipTitles] : [];
    this.activeVipTitle = typeof saved?.activeVipTitle === 'string' ? saved.activeVipTitle : null;
    this.cardCollection =
      saved?.cardCollection && typeof saved.cardCollection === 'object'
        ? { ...saved.cardCollection }
        : {};
    this.cardSetsSeen = sanitizeCardSetsSeen(saved?.cardSetsSeen); // 🃏 Espansioni già viste (v5.70.0)
    this.bills = {
      gamingDue: Math.max(0, Math.round(Number(saved?.bills?.gamingDue) || 0)),
      jeepDue: Math.max(0, Math.round(Number(saved?.bills?.jeepDue) || 0)),
      inpsFineDue: Math.max(0, Math.round(Number(saved?.bills?.inpsFineDue) || 0)),
      scamDue: Math.max(0, Math.round(Number(saved?.bills?.scamDue) || 0)),
    };
    this.polpo = {
      ...createDefaultPolpoState(),
      ...(saved?.polpo || {}),
      history: Array.isArray(saved?.polpo?.history) && saved.polpo.history.length >= 2
        ? saved.polpo.history.slice(-14)
        : createDefaultPolpoState().history,
    };
    this.achievements = Array.isArray(saved?.achievements) ? [...saved.achievements] : [];
    this.jeep = {
      ...createDefaultJeepState(),
      ...(saved?.jeep || {}),
      premiumPaints: Array.isArray(saved?.jeep?.premiumPaints) ? [...saved.jeep.premiumPaints] : [],
      tuningParts: Array.isArray(saved?.jeep?.tuningParts) ? [...saved.jeep.tuningParts] : [],
    };
    if (!this.jeep.owned && this.jeep.colorHex === '#f4c430' && !this.jeep.paintId) {
      this.jeep.colorHex = '#c5b6a3';
    }

    this.personalRecords =
      saved?.personalRecords && typeof saved.personalRecords === 'object'
        ? { ...saved.personalRecords }
        : {};
    this.ledger =
      saved?.ledger && typeof saved.ledger === 'object'
        ? JSON.parse(JSON.stringify(saved.ledger))
        : {};
    // Storia a Atti (v5.12.0): contatori del giro. I salvataggi della vecchia storia
    // ripartono dall'inizio dell'Atto del loro Prestigio (l'Atto I resta compatibile).
    this.ascStats = saved?.ascStats && typeof saved.ascStats === 'object' ? { ...saved.ascStats } : {};
    // Dalla v5.29.0 alla v5.33.0 le vacanze contavano solo come vacTrip: le recuperiamo per la
    // Prova del Mare (vacTrip è nato proprio in quella versione, quindi non ci sono doppioni).
    if (!this.ascStats.vacFix534) {
      this.ascStats.vacation = (Number(this.ascStats.vacation) || 0) + (Number(this.ascStats.vacTrip) || 0);
      this.ascStats.vacFix534 = 1;
    }
    const storyFresh = { dishesAtStart: this.discoveredDishes.length, plays: {} };
    if (saved?.storyVersion === STORY_VERSION && saved?.storyStats && typeof saved.storyStats === 'object') {
      this.storyStats = JSON.parse(JSON.stringify(saved.storyStats));
      if (!this.storyStats.plays || typeof this.storyStats.plays !== 'object') this.storyStats.plays = {};
    } else {
      this.storyStats = storyFresh;
      if (saved && ((this.prestigeStars || 0) > 0 || (this.ascensionLevel || 0) > 0)) {
        this.claimedChapters = ['cap1'];
      }
    }

    // Rank per gioco: partite giocate a ogni gioco (pesate, vedi GameBalance). Chi non le
    // ha ancora le recupera dalle giocate dell'Estratto Conto.
    this.gameRankXp = {};
    if (saved?.gameRankXp && typeof saved.gameRankXp === 'object') {
      for (const [k, v] of Object.entries(saved.gameRankXp)) this.gameRankXp[k] = Math.max(0, Number(v) || 0);
    } else {
      for (const { key } of RANKED_GAMES) {
        const plays = Number(this.ledger?.[key]?.plays) || 0;
        if (plays > 0) this.gameRankXp[key] = plays;
      }
    }
    this.netWorthHistory =
      Array.isArray(saved?.netWorthHistory) && saved.netWorthHistory.length > 0
        ? saved.netWorthHistory.slice(-30)
        : [{ day: this.dayNumber, money: this.money }];

    this.mealProgress = {
      ...createEmptyMealProgress(),
      ...(saved?.mealProgress || {}),
    };
    this.tripleteClaimed = Boolean(saved?.tripleteClaimed);
    this.dayMenu = this._buildCurrentDayMenu();
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);
    this.calendarEvent = getMonthlyCalendarEvent(this.dayNumber);
    this.juveMatch = this._juveMatchForDay(this.dayNumber);
    this.friendBirthday = computeFriendBirthdayEvent(this.dayNumber, this.runSeed);
    this._ensurePrestige4DailyHint();
    if (!this.polpo.nextTrend) {
      this.polpo.nextTrend = this._rollNextPolpoTrend();
    }
    this.inpsAlert = { active: false, timeLeft: 0 };
    this.dadAlert = { active: false, timeLeft: 0 };

    if (emitEvents) {
      this._saveLocal();
      this._emit('inpsChange', { active: false, timeLeft: 0 });
      this._emit('dadChange', { active: false, timeLeft: 0 });
      this._emit('chipsChange', { chips: this.money, delta: 0 });
      this._emit('unlocksChanged');
      this._emit('stateChange');
    }
    // Bollo Jeep rimasto senza Jeep (venduta, Prestigio): non si vede in Bollette e bloccava
    // la Bolletta ENEL della missione. Lo togliamo.
    if (!this.jeep?.owned && (this.bills?.jeepDue || 0) > 0) this.bills.jeepDue = 0;
    this._migrateEconomy(saved);
    this._ensureLegendWelcome();
    this._ensureMythicRelics();
    this._syncGrandMaster();
    this._syncFriendCards?.(); // v5.72.0: carte degli amici già al Lv.3/5
    this.dailyQuestSweep?.();
    // Controllo missione bolletta anche all'avvio e dopo un salvataggio dal cloud.
    if (emitEvents) {
      this._ensureQuestBill();
      this._ensureFamilyFuel();
    this._ensureJuveFriendly();
    this._ensureCapoStarted();
    this._ensureInfluenceRetro();
    this._checkEmpireChapter();
    } else if (typeof setTimeout === 'function') {
      setTimeout(() => {
        this._ensureQuestBill();
        this._ensureFamilyFuel();
    this._ensureJuveFriendly();
    this._ensureCapoStarted();
        this._ensureInfluenceRetro();
        this._checkEmpireChapter();
        this._ensureSurpriseParty();
      }, 2500);
    }
  }

  // Versioni correnti, per il kept del Risveglio (v6.9.0)
  _storyVersionNow() {
    return STORY_VERSION;
  }

  _progressionVersionNow() {
    return PROGRESSION_VERSION;
  }

  _economyVersionNow() {
    return ECONOMY_VERSION;
  }

  resetProgress() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignora errori storage
    }
    this._applySaveObject(null, true);
    this._emit('sound', 'click');
    this.notify('🔄 Partita resettata! Si riparte dal Giorno 1 con 150 €!', 'info');
  }

  exportSaveData() {
    return {
      version: 6,
      runSeed: this.runSeed,
      dayNumber: this.dayNumber,
      currentMinutes: this.currentMinutes,
      clockText: this.clockText,
      dayPhase: this.dayPhase,
      money: this.money,
      totalWon: this.totalWon,
      leaveType: this.leaveType,
      leaveDaysLeft: this.leaveDaysLeft,
      daysWorked: this.daysWorked,
      giaguaroCount: this.giaguaroCount,
      totalDaysOff: this.totalDaysOff,
      totalMealWins: this.totalMealWins,
      mealStreak: this.mealStreak,
      bestMealStreak: this.bestMealStreak,
      finocchiniWins: this.finocchiniWins,
      inpsSurvived: this.inpsSurvived,
      dadSurvived: this.dadSurvived,
      mercoldiWins: this.mercoldiWins,
      lastWowRaidWeek: this.lastWowRaidWeek,
      wowRaidsCompleted: this.wowRaidsCompleted,
      lastDonnineWeek: this.lastDonnineWeek,
      donnineCount: this.donnineCount,
      juveMatchesWatched: this.juveMatchesWatched,
      juveFriendly: this.juveFriendly,
      momAwayDaysLeft: this.momAwayDaysLeft,
      momAwayReason: this.momAwayReason,
      daysUntilNextMomAway: this.daysUntilNextMomAway,
      scooterOwned: this.scooterOwned,
      scooterMods: this.scooterMods,
      hasPityPerk: this.hasPityPerk,
      hasCyclistStance: this.hasCyclistStance,
      hasOvershot: this.hasOvershot,
      hasSpeedShoes: this.hasSpeedShoes,
      hasRadio: this.hasRadio,
      hasWardrobe: this.hasWardrobe,
      hasAcHeater: this.hasAcHeater,
      showcaseOwned: [...(this.showcaseOwned || [])],
      acHeaterOn: this.acHeaterOn,
      vacationDays: this.vacationDays,
      gamblingLossStreak: this.gamblingLossStreak,
      rouletteLossStreak: this.rouletteLossStreak,
      slotWinStreak: this.slotWinStreak,
      lazySleepStreak: this.lazySleepStreak,
      lazyPenaltyActive: this.lazyPenaltyActive,
      rocketLeague: this.rocketLeague,
      todayFlags: this.todayFlags,
      weekly: this.weekly,
      inventory: this.inventory,
      trophies: this.trophies,
      consoles: this.consoles,
      roomUpgrades: this.roomUpgrades,
      endgameUpgrades: this.endgameUpgrades,
      vacations: this.vacations,
      dayTripsVisited: this.dayTripsVisited,
      crazyWheel: this.crazyWheel,
      slotJackpotSince: this.slotJackpotSince,
      slotJackpotPool: this.slotJackpotPool,
      slotBigJackpots: this.slotBigJackpots,
      pokerLuckHands: this.pokerLuckHands,
      inpsTripFines: this.inpsTripFines,
      vipTitles: this.vipTitles,
      activeVipTitle: this.activeVipTitle,
      activeVipTitleLabel: this.getActiveVipTitleLabel(),
      cardCollection: this.cardCollection,
      cardSetsSeen: [...this.cardSetsSeen],
      bills: this.bills,
      polpo: this.polpo,
      achievements: this.achievements,
      jeep: this.jeep,
      mealProgress: this.mealProgress,
      tripleteClaimed: this.tripleteClaimed,
      claimedChapters: this.claimedChapters,
      prestigeStars: this.prestigeStars,
      ascensionLevel: this.ascensionLevel,
      patronPoints: this.patronPoints,
      patronTalents: this.patronTalents,
      patronBlessings: this.patronBlessings,
      constellation: this.constellation,
      grandMaster: this.grandMaster,
      empire: this.empire,
      rebellion: this.rebellion,
      spa: this.spa,
      moon: this.moon,
      dream: this.dream, // 🌅 Il Risveglio (v6.9.0)
      activePacts: this.activePacts,
      houseTheme: this.houseTheme,
      patronPurchases: this.patronPurchases,
      trialDraw: this.trialDraw,
      legend: this.legend,
      maffucci: this.maffucci,
      capo: this.capo,
      life: this.life,
      daily: this.daily,
      guide: this.guide,
      mailRead: [...(this.mailRead || [])],
      progressLog: [...(this.progressLog || [])],
      radioBlockedTracks: [...(this.radioBlockedTracks || [])],
      radioExtendedTracks: [...(this.radioExtendedTracks || [])],
      lastMealStake: this.lastMealStake,
      maffucciCardLastUsedDay: this.maffucciCardLastUsedDay,
      familyFuelLastDay: this.familyFuelLastDay || 0,
      lastMontyDay: this.lastMontyDay,
      npcXp: this.npcXp,
      bossSuspicion: this.bossSuspicion,
      giaguaroStreak: this.giaguaroStreak,
      lastGiaguaroDay: this.lastGiaguaroDay,
      winStreak: this.winStreak || 0,
      courtVisits: this.courtVisits || 0,
      bestWinStreak: this.bestWinStreak || 0,
      discoveredDishes: this.discoveredDishes,
      claimedRecipeMilestones: this.claimedRecipeMilestones,
      lastVipWheelWeek: this.lastVipWheelWeek,
      lastPolpoTourneyWeek: this.lastPolpoTourneyWeek,
      schedina: this.schedina,
      isoWeekId: this.isoWeekId,
      isoWeekProfit: this.isoWeekProfit,
      isSameSeedMode: this.isSameSeedMode,
      playtimeSeconds: Math.floor(this.playtimeSeconds || 0),
      avatarOwned: this.avatarOwned,
      avatarEquipped: this.avatarEquipped,
      personalRecords: this.personalRecords,
      ledger: this.ledger,
      gameRankXp: this.gameRankXp,
      storyVersion: STORY_VERSION,
      progressionVersion: PROGRESSION_VERSION,
      economyVersion: ECONOMY_VERSION,
      storyStats: this.storyStats,
      ascStats: this.ascStats,
      netWorthHistory: this.netWorthHistory,
    };
  }

  importCloudSave(cloudSave) {
    if (!cloudSave || typeof cloudSave !== 'object') return false;
    this._applySaveObject(cloudSave, true);
    return true;
  }

  _loadLocalSave() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  _saveLocal() {
    const payload = this.exportSaveData();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignora errori storage
    }
    this._emit('saveDirty', payload);
  }

  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => this._listeners.get(event)?.delete(handler);
  }

  _emit(event, payload) {
    const handlers = this._listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  setMode(nextMode) {
    if (this.mode === nextMode) return;
    const prevMode = this.mode;
    this.mode = nextMode;
    this._emit('modeChange', { mode: nextMode, prevMode });
  }

  addPlaytime(dt) {
    const safeDt = Math.max(0, Math.min(0.25, Number(dt) || 0));
    if (safeDt <= 0) return;
    this.playtimeSeconds = (this.playtimeSeconds || 0) + safeDt;
    this._playtimePersistAcc = (this._playtimePersistAcc || 0) + safeDt;
    if (this._playtimePersistAcc >= 30) {
      this._playtimePersistAcc = 0;
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.exportSaveData()));
      } catch {
        // Ignora errori storage
      }
    }
  }

  getFormattedPlaytime() {
    const total = Math.max(0, Math.floor(this.playtimeSeconds || 0));
    const hrs = Math.floor(total / 3600);
    const mins = Math.floor((total % 3600) / 60);
    const secs = total % 60;
    if (hrs > 0) {
      return `${hrs}h ${String(mins).padStart(2, '0')}m`;
    }
    if (mins > 0) {
      return `${mins}m ${String(secs).padStart(2, '0')}s`;
    }
    return `${secs}s`;
  }

  buyWardrobe() {
    if (this.hasWardrobe) {
      return { ok: false, message: 'Hai già l’Armadio del Berò in Camera!' };
    }
    const price = this.getTechPrice(WARDROBE_ITEM.price);
    if (this.money < price) {
      return { ok: false, message: `Ti servono ${formatNum(price)} € per comprare l’Armadio del Berò!` };
    }
    this.money -= price;
    this.hasWardrobe = true;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      '👔 ARMADIO DEL BERÒ installato in Camera! Ora puoi personalizzare il tuo avatar 3D dall’Armadio o dal Telefono!',
      'win'
    );
    return { ok: true };
  }

  offerBarRoundToFriend(friendUsername) {
    const cost = this.getScaledPrice(50);
    if (this.money < cost) {
      return { ok: false, message: `Ti servono ${formatNum(cost)} € per offrire un giro al bar!` };
    }
    this.money -= cost;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -cost });
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify(`🍻 Hai offerto un giro al bar a ${friendUsername} (-${formatNum(cost)} €)!`, 'win');
    return { ok: true, cost };
  }

  getAvatarItemLockReason(item) {
    if (!item) return 'Oggetto non trovato';
    if (item.reqAchievement && !(this.achievements || []).includes(item.reqAchievement)) {
      return item.unlockLabel || 'Obiettivo non ancora sbloccato';
    }
    if (
      item.reqChapter &&
      !(this.claimedChapters || []).includes(item.reqChapter) &&
      (this.prestigeStars || 0) < 1 &&
      (this.ascensionLevel || 0) < 1
    ) {
      return item.unlockLabel || 'Capitolo non ancora completato';
    }
    if (item.reqCapoSeason && !this.hasCapoSeasonDone(item.reqCapoSeason)) {
      return item.unlockLabel || 'Stagione del Capo non ancora chiusa';
    }
    if (item.reqCalendar && !this.hasDailyReward?.(item.reqCalendar)) {
      return item.unlockLabel || 'Premio del Calendario';
    }
    if (item.minPrestige && (this.prestigeStars || 0) < item.minPrestige && (this.ascensionLevel || 0) < 1) {
      return item.unlockLabel || `Richiede Prestigio ⭐${item.minPrestige}`;
    }
    if (item.minAscension && (this.ascensionLevel || 0) < item.minAscension) {
      return item.unlockLabel || `Richiede Ascensione 🔱 ${toRoman(item.minAscension)}`;
    }
    return null;
  }

  isAvatarItemUnlocked(slot, itemOrId) {
    const item = typeof itemOrId === 'string' ? getAvatarItem(slot, itemOrId) : itemOrId;
    if (!item) return false;
    if (this.getAvatarItemLockReason(item)) return false;
    if ((item.price || 0) <= 0) return true;
    return this.avatarOwned.includes(avatarKey(slot, item.id));
  }

  getAvatarCollectionStats() {
    let unlocked = 0;
    let total = 0;
    for (const [slot, list] of Object.entries(AVATAR_ITEMS)) {
      for (const item of list) {
        if (item.id === 'auto' || item.id === 'none') continue;
        total += 1;
        if (this.isAvatarItemUnlocked(slot, item)) unlocked += 1;
      }
    }
    return { unlocked, total };
  }

  buyOrEquipAvatarItem(slot, itemId) {
    if (!this.hasWardrobe) {
      return { ok: false, message: 'Compra prima l’Armadio & Specchio del Berò nel Negozio!' };
    }
    const item = getAvatarItem(slot, itemId);
    if (!item) return { ok: false, message: 'Oggetto stile non trovato.' };

    const lockReason = this.getAvatarItemLockReason(item);
    if (lockReason) {
      return { ok: false, message: `🔒 Bloccato: ${lockReason}` };
    }

    const key = avatarKey(slot, item.id);
    const alreadyUnlocked = this.isAvatarItemUnlocked(slot, item);
    let bought = false;

    if (!alreadyUnlocked) {
      const price = this.getAvatarPrice(item.price || 0);
      if (this.money < price) {
        return { ok: false, message: `Ti servono ${formatNum(price)} € per comprare ${item.name}!` };
      }
      this.money -= price;
      this.avatarOwned.push(key);
      bought = true;
      this._emit('chipsChange', { chips: this.money, delta: -price });
    }

    this.avatarEquipped = {
      ...DEFAULT_AVATAR_EQUIPPED,
      ...(this.avatarEquipped || {}),
      [slot]: item.id,
    };

    this._saveLocal();
    this._emit('sound', bought ? 'jackpot' : 'click');
    if (bought) this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      bought
        ? `${item.icon} ${item.name} acquistato e indossato! Tutti gli amici ti vedono subito così!`
        : `${item.icon} Hai indossato: ${item.name}!`,
      bought ? 'win' : 'info'
    );
    return { ok: true, bought, item };
  }

  getPublicAvatarPayload() {
    const eq = this.avatarEquipped || DEFAULT_AVATAR_EQUIPPED;
    return sanitizeAvatarPayload({
      s: eq.shirt,
      h: eq.hat,
      g: eq.glasses,
      a: eq.aura,
      p: eq.pet,
      hr: eq.hair,
    });
  }

  canAfford(amount) {
    return this.money >= amount;
  }

  isWeekend() {
    const idx = getWeekdayIndex(this.dayNumber);
    return idx === 5 || idx === 6; // Sabato (5) o Domenica (6)
  }

  hasPrestige(level = 1) {
    return (this.prestigeStars || 0) >= level;
  }

  getPolpoFeeRate() {
    if (this.hasPrestige(1) || this.dailyEvent?.id === 'polpo_zero_fee') return 0;
    return 0.03;
  }

  getBarMaxBet() {
    return this.getMaxGameBet();
  }

  isMercoldi() {
    return getWeekdayIndex(this.dayNumber) === 2;
  }

  isMercoldiBis() {
    return this.hasPrestige(2) && getWeekdayIndex(this.dayNumber) === 4;
  }

  isFriggitoraDebuffedToday() {
    return this.dailyEvent?.id === 'friggitora_distratta';
  }

  getMercoldiMultiplier() {
    if (this.isMercoldi()) return this.hasPrestige(2) ? 1.4 : 1.25;
    if (this.isMercoldiBis()) return 1.25;
    return 1;
  }

  getMercoldiBadgeLabel() {
    if (this.isMercoldi()) return this.hasPrestige(2) ? '🎺 MERCOLDÌ P2 1.40x!' : '🎺 MERCOLDÌ 1.25x!';
    if (this.isMercoldiBis()) return '🎺 MERCOLDÌ BIS 1.25x!';
    return '';
  }

  recordMercoldiWinIfActive() {
    if (this.isMercoldi() || this.isMercoldiBis()) {
      this.mercoldiWins += 1;
      this._checkAchievements();
    }
  }

  hasLateBedtime() {
    return this.isWeekend() || Boolean(this.leaveType) || this.hasPrestige(3);
  }

  getAvatarPrice(basePrice) {
    const raw = this.getScaledPrice(basePrice || 0);
    return this.todayFlags?.friendFx?.ariannaDiscount ? Math.round(raw * 0.75) : raw;
  }

  getJeepPaintPrice(basePrice) {
    const raw = this.getScaledPrice(basePrice || 0);
    return this.todayFlags?.friendFx?.ariannaDiscount ? Math.round(raw * 0.75) : raw;
  }

  getPowerUpPrice(basePrice) {
    const raw = Math.round(this.getScaledPrice(basePrice || 0) * (this._epochRule('franchising')?.powerUpMult || 1) * (this._dreamRule?.('negozio')?.priceMult || 1)); // Epoca del Franchising (v5.120.0), 🌀 Negozio caro (v6.11.0)
    const disc = Boolean(this.todayFlags?.friendFx?.walterDiscount || this.isFriendInHouse?.('walter'));
    return disc ? Math.round(raw * 0.8) : raw;
  }

  getPecTierPrice(basePrice) {
    const raw = this.getScaledPrice(basePrice || 0);
    const hasFlanker = Boolean(this.todayFlags?.friendFx?.flankerVip || this.life?.friends?.flankerNextPec);
    return hasFlanker ? Math.round(raw * 0.5) : raw;
  }

  getBedtimeMinutes() {
    if (this.todayFlags?.allNighterActive) return ALL_NIGHTER_BEDTIME_MIN;
    const base = this.hasLateBedtime() ? WEEKEND_BEDTIME_MIN : WEEKDAY_BEDTIME_MIN;
    return base + (this.todayFlags?.friendFx?.mauroExtraBedMin || 0);
  }

  getBedtimeLabel() {
    if (this.todayFlags?.allNighterActive) return '05:00';
    return formatMinutesToClock(this.getBedtimeMinutes());
  }

  canPullAllNighter() {
    return Boolean(
      this.hasLateBedtime() &&
        this.dayPhase !== DayPhase.MORNING &&
        this.currentMinutes >= WEEKEND_BEDTIME_MIN &&
        !this.todayFlags?.allNighterActive &&
        !this.isJuventusMatchActive() &&
        !this.isFriendBirthdayActive()
    );
  }

  startAllNighter() {
    if (!this.canPullAllNighter()) {
      return { ok: false, message: 'Puoi fare nottata solo quando scattano le 02:00!' };
    }
    this.todayFlags.allNighterActive = true;
    this.markGameplayAction();
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this._checkAchievements();
    this.notify(
      this.hasPrestige(3)
        ? '🦉 NOTTATA REALE (P3)! +3 ore bonus fino alle 05:00 SENZA malus morale domani!'
        : '🦉 NOTTATA ATTIVATA! +3 ore bonus fino alle 05:00! (Se vai a letto alle 05:00, domani -20% morale e sveglia alle 13:30!)',
      'info'
    );
    return { ok: true };
  }

  isSleepyTime() {
    return this.dayPhase !== DayPhase.MORNING && this.currentMinutes >= this.getBedtimeMinutes();
  }

  /**
   * 🪞 Specchio del Berò (v5.109.0): pensare fino a un'ora per far passare il tempo.
   * Orari a passi di THINK_STEP_MIN fino alla nanna; ci si ferma prima della Juve, del compleanno,
   * del quiz del Giovedì e dell'arrivo del Sandro, così non si salta niente.
   */
  getThinkStatus() {
    const now = this.currentMinutes || 0;
    const bed = this.getBedtimeMinutes();
    let reason = '';
    if (this.dayPhase === DayPhase.MORNING) reason = 'Prima scegli come passare la giornata: allo specchio si pensa dopo il mattino.';
    else if (this.atMaffucci) reason = 'Lo specchio è a casa, in Camera.';
    else if (this.isGuideActive?.()) reason = 'Finisci prima la guida del primo giorno.';
    else if (this.isJuventusMatchActive()) reason = 'Gioca la Juve: niente pensieri, corri alla TV!';
    else if (this.isFriendBirthdayActive()) reason = 'C’è un compleanno da decidere!';
    else if (this.isSleepyTime()) reason = 'È ora di dormire: i pensieri li fai sotto le coperte.';
    let limit = bed;
    let stop = null;
    const addStop = (at, label) => {
      if (at > now && at < limit) {
        limit = at;
        stop = label;
      }
    };
    if (this.juveMatch && !this.todayFlags?.juveWatched) addStop(this.juveMatch.startMinutes, '⚫⚪ la partita della Juve');
    if (this.friendBirthday && !this.todayFlags?.birthdayHandled) addStop(this.friendBirthday.startMinutes, '🎂 il compleanno');
    const quiz = this.getTvQuizStatus?.();
    if (quiz?.waiting) addStop(TV_QUIZ_START_MIN, '📺 il quiz della sera');
    const k = this.life?.kitchen;
    if (k?.broken && k.arriveAt != null) addStop(k.arriveAt - (this.dayNumber || 1) * 1440, '🔧 l’arrivo del Sandro');
    const times = [];
    if (!reason) {
      for (let t = Math.ceil((now + 15) / THINK_STEP_MIN) * THINK_STEP_MIN; t < limit; t += THINK_STEP_MIN) times.push(t);
      if (limit - now >= 5 && times[times.length - 1] !== limit) times.push(limit);
      if (!times.length) reason = stop ? `Tra poco c’è ${stop}: niente tempo per pensare.` : 'Non c’è tempo per pensare adesso.';
    }
    return {
      ok: !reason,
      reason,
      now,
      bedtime: bed,
      bedtimeLabel: this.getBedtimeLabel(),
      limit,
      limitLabel: formatMinutesToClock(limit),
      stop,
      times: times.map((t) => ({ minutes: t, label: formatMinutesToClock(t), bed: t === bed, stop: t === limit && Boolean(stop) })),
    };
  }

  thinkUntil(targetMinutes) {
    const st = this.getThinkStatus();
    if (!st.ok) return { ok: false, message: st.reason };
    const pick = st.times.find((t) => t.minutes === Math.round(targetMinutes));
    if (!pick) return { ok: false, message: 'Scegli un orario della lista.' };
    const minutes = pick.minutes - st.now;
    const thought = THINK_THOUGHTS[Math.floor(Math.random() * THINK_THOUGHTS.length)];
    this.markGameplayAction();
    this.advanceClock(minutes, { exact: true });
    return { ok: true, minutes, until: pick.label, thought, stop: pick.stop ? st.stop : null, bed: pick.bed };
  }

  /** Quota del risultato esatto con la squadra del Berò (stesso ritorno di sempre). */
  getJuveExactOdds(juveGoals, oppGoals) {
    const base = getJuveExactScoreOdds(juveGoals, oppGoals);
    return Math.max(1.05, Math.round(base * this.getJuveExactOddsScale(juveGoals, oppGoals) * 20) / 20);
  }

  /** v5.86.0: la partita di un giorno (campionato o amichevole a sorpresa). */
  _juveMatchForDay(day) {
    const f = this.juveFriendly;
    if (f && f.day === day) {
      return { opponent: f.opponent, startMinutes: f.startMinutes, kickoffLabel: formatMinutesToClock(f.startMinutes), friendly: true };
    }
    return computeWeekendJuveMatch(day, this.runSeed);
  }

  /**
   * v5.86.0: se la missione chiede di guardare la Juve e nei prossimi giorni non gioca,
   * mette in calendario un'amichevole bonus a sorpresa (oggi se c'è tempo, sennò domani).
   */
  _ensureJuveFriendly() {
    const today = this.dayNumber || 1;
    if (this.juveFriendly && this.juveFriendly.day < today) this.juveFriendly = null;
    // v5.101.0: mai un'amichevole di Giovedì (c'è il quiz della sera); se era già in calendario per un altro giorno, si rifà.
    if (this.juveFriendly && this.juveFriendly.day > today && getWeekdayIndex(this.juveFriendly.day) === TV_QUIZ_WEEKDAY) this.juveFriendly = null;
    if (this.juveFriendly) return false;
    if (!this.questNeeds('juve', 'asc_juve', 'asc_juveWin', 'emp_juve', 'emp_juveWin')) return false;
    const watchedToday = Boolean(this.todayFlags?.juveWatched);
    for (let d = today; d <= today + 2; d++) {
      if (d === today && watchedToday) continue;
      if (computeWeekendJuveMatch(d, this.runSeed)) return false;
    }
    const canToday = !watchedToday && (this.currentMinutes || 0) < 17 * 60 && !this.isSleepyTime?.() && getWeekdayIndex(today) !== TV_QUIZ_WEEKDAY;
    let day = canToday ? today : today + 1;
    if (getWeekdayIndex(day) === TV_QUIZ_WEEKDAY) day += 1;
    const seed = Math.abs((day * 131 + (this.runSeed || 0) * 17) | 0);
    this.juveFriendly = {
      day,
      startMinutes: [19 * 60, 19 * 60 + 30, 20 * 60, 20 * 60 + 30][seed % 4],
      opponent: JUVE_FRIENDLY_OPPONENTS[(seed >>> 2) % JUVE_FRIENDLY_OPPONENTS.length],
    };
    if (day === today) this.juveMatch = this._juveMatchForDay(today);
    const f = this.juveFriendly;
    this.notify(`⚫⚪ Sorpresa! ${day === today ? 'Stasera' : 'Domani'} alle ${formatMinutesToClock(f.startMinutes)} la Juventus gioca un'amichevole bonus contro il ${f.opponent}. Guardala in TV!`, 'win');
    this._saveLocal();
    return true;
  }

  /** v5.86.0: calendario delle partite della Juve per i prossimi giorni. */
  getJuveSchedule(days = 14) {
    this._ensureJuveFriendly();
    const today = this.dayNumber || 1;
    const out = [];
    for (let d = today; d < today + days; d++) {
      const m = this._juveMatchForDay(d);
      if (!m) continue;
      const played = d === today && Boolean(this.todayFlags?.juveWatched);
      out.push({ day: d, inDays: d - today, weekday: getWeekdayName(d), ...m, played, live: d === today && this.isJuventusMatchActive() });
    }
    return out;
  }

  isJuventusMatchActive() {
    return Boolean(
      this.juveMatch &&
        !this.todayFlags.juveWatched &&
        this.dayPhase !== DayPhase.MORNING &&
        this.currentMinutes >= this.juveMatch.startMinutes
    );
  }

  isFriendBirthdayActive() {
    return Boolean(
      this.friendBirthday &&
        !this.todayFlags.birthdayHandled &&
        this.dayPhase !== DayPhase.MORNING &&
        this.currentMinutes >= this.friendBirthday.startMinutes
    );
  }

  getBirthdayInfo() {
    const b = this.friendBirthday;
    if (!b) return null;
    const hasJuveSameEvening = Boolean(this.juveMatch);
    const isSickOrInjured = Boolean(this.leaveType);
    const rawDinner = this.getScaledPrice(hasJuveSameEvening ? 110 : 65);
    const dinnerCost = this.todayFlags?.friendFx?.flankerVip ? Math.round(rawDinner * 0.5) : rawDinner;
    const moraleDebuffPct = hasJuveSameEvening ? 30 : 15;
    let dodgeChancePct = 45;
    if (isSickOrInjured) dodgeChancePct += 30;
    if (hasJuveSameEvening) dodgeChancePct += 22;
    dodgeChancePct = Math.min(95, dodgeChancePct);
    return {
      ...b,
      hasJuveSameEvening,
      isSickOrInjured,
      dinnerCost,
      moraleDebuffPct,
      dodgeChancePct,
    };
  }

  attendFriendBirthday() {
    const info = this.getBirthdayInfo();
    if (!info || this.todayFlags.birthdayHandled) {
      return { ok: false, message: 'Nessun compleanno attivo.' };
    }
    this.todayFlags.birthdayHandled = true;
    const paid = Math.min(this.money, info.dinnerCost);
    this.money -= paid;
    this.todayFlags.dailyBonusPct -= info.moraleDebuffPct;
    this.setClockMinutes(this.getBedtimeMinutes());
    this._emit('sound', 'loss');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -paid });
    this._emit('stateChange');
    const summary = info.hasJuveSameEvening
      ? `Sei dovuto andare al compleanno di ${info.friendName} (${info.venue}) proprio mentre giocava la Juventus! Conto cena -${formatNum(paid)} € e -${info.moraleDebuffPct}% morale. Rientri alle ${this.clockText}!`
      : `Sei andato al compleanno di ${info.friendName} (${info.venue}) dalle 20:00 fino a sera tarda. Conto cena -${formatNum(paid)} € e -${info.moraleDebuffPct}% morale!`;
    this.notify(`🎂 Compleanno di ${info.friendName}: -${formatNum(paid)} € e -${info.moraleDebuffPct}% morale!`, 'error');
    return { ok: true, dodged: false, paid, moraleDebuffPct: info.moraleDebuffPct, summary };
  }

  tryDodgeFriendBirthday() {
    const info = this.getBirthdayInfo();
    if (!info || this.todayFlags.birthdayHandled) {
      return { ok: false, message: 'Nessun compleanno attivo.' };
    }
    this.todayFlags.birthdayHandled = true;
    const roll = Math.random() * 100;
    const dodged = roll < info.dodgeChancePct;

    if (dodged) {
      this.giaguaroCount += 1;
      this.todayFlags.dailyBonusPct += 5;
      this.markGameplayAction();
      this._emit('sound', 'missionPassed');
      this._emit('confetti');
      this._saveLocal();
      this._emit('stateChange');
      const reasonTxt = info.isSickOrInjured
        ? 'Col certificato di malattia/infortunio nessuno ha osato dubitare!'
        : info.hasJuveSameEvening
          ? 'Pacco magistrale da serata Juventus: sei rimasto sul divano al caldo!'
          : 'Hai mandato un vocale con voce roca: "Raga ho 39 di febbre, non ce la faccio!"';
      const summary = `🐆 MOSSA DEL GIAGUARO RIUSCITA! Hai paccato il compleanno di ${info.friendName}! ${reasonTxt} (+5% morale, serata salva a casa!)`;
      this.notify(`🐆 Compleanno di ${info.friendName} paccato! Resti a casa (+5% morale)!`, 'win');
      return { ok: true, dodged: true, paid: 0, moraleDebuffPct: 0, summary };
    }

    const paid = Math.min(this.money, info.dinnerCost);
    this.money -= paid;
    this.todayFlags.dailyBonusPct -= info.moraleDebuffPct;
    this.setClockMinutes(this.getBedtimeMinutes());
    this._emit('sound', 'loss');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -paid });
    this._emit('stateChange');
    const summary = `😅 SGAMATO ONLINE! Gli amici ti hanno visto online e ti hanno trascinato al compleanno di ${info.friendName} (${info.venue})! Conto cena -${formatNum(paid)} €, -${info.moraleDebuffPct}% morale e serata finita (${this.clockText})!`;
    this.notify(`😅 Pacco fallito! Trascinato al compleanno (-${formatNum(paid)} € e -${info.moraleDebuffPct}% morale)!`, 'error');
    return { ok: true, dodged: false, paid, moraleDebuffPct: info.moraleDebuffPct, summary };
  }

  notifyJuveBlock() {
    this._emit('sound', 'alert');
    this.notify(`⚫⚪ ${JUVE_BLOCK_MSG}`, 'error');
    return { ok: false, message: JUVE_BLOCK_MSG, reason: JUVE_BLOCK_MSG };
  }

  watchJuventusMatch(betOptions = null) {
    if (!this.isJuventusMatchActive()) {
      return { ok: false, message: 'Nessuna partita della Juventus in corso in questo momento.' };
    }

    const mode =
      betOptions?.mode === 'exact'
        ? 'exact'
        : betOptions?.mode === '1x2'
          ? '1x2'
          : 'none';
    const rawStake = mode === 'none' ? 0 : Math.floor(Number(betOptions?.stake) || 0);
    const maxJuveCap = Math.max(MAX_JUVE_BET, this.getMaxGameBet());
    const betStake = mode === 'none' ? 0 : Math.max(0, Math.min(rawStake, maxJuveCap));

    if (mode !== 'none') {
      if (betStake <= 0) {
        return { ok: false, message: 'Inserisci una puntata valida oppure scegli "Solo Tifo (0 €)"!' };
      }
      if (!this.canAfford(betStake)) {
        return { ok: false, message: `Fondi insufficienti per puntare ${formatNum(betStake)} €!` };
      }
      this.money -= betStake;
    }

    const pick1x2 = ['1', 'X', '2'].includes(betOptions?.pick1x2) ? betOptions.pick1x2 : '1';
    const exactJuve = Math.max(0, Math.min(4, Math.floor(Number(betOptions?.exactJuve) || 0)));
    const exactOpp = Math.max(0, Math.min(4, Math.floor(Number(betOptions?.exactOpp) || 0)));

    const opp = this.juveMatch.opponent;
    this.todayFlags.juveWatched = true;
    this.juveMatchesWatched += 1;
    this.trackStory('juve');
    if (this.weekly) this.weekly.specialEvents += 1;
    this.markGameplayAction();
    this.recordActivityCategory('tv');

    // Simula punteggio realistico: 48% Vittoria Juve, 22% Pareggio, 30% Sconfitta Juve
    const roll = Math.random();
    let juveGoals = 0;
    let oppGoals = 0;
    let outcome = 'draw';

    const juveProbs = this.getJuveMatchProbs();
    if (roll < juveProbs.win) {
      outcome = 'win';
      const winScores = [
        [1, 0], [2, 0], [2, 1], [2, 1], [1, 0],
        [3, 1], [3, 0], [3, 2], [4, 1],
      ];
      [juveGoals, oppGoals] = randomFrom(winScores);
    } else if (roll < juveProbs.win + juveProbs.draw) {
      outcome = 'draw';
      const drawScores = [[0, 0], [1, 1], [1, 1], [2, 2]];
      [juveGoals, oppGoals] = randomFrom(drawScores);
    } else {
      outcome = 'loss';
      const lossScores = [
        [0, 1], [1, 2], [1, 2], [0, 2], [1, 3], [2, 3],
      ];
      [juveGoals, oppGoals] = randomFrom(lossScores);
    }

    const actual1x2 = juveGoals > oppGoals ? '1' : juveGoals < oppGoals ? '2' : 'X';
    const scorers = pickJuveScorers(juveGoals);
    let blame = null;
    let moraleDelta = 0;

    if (outcome === 'win') {
      this.trackStory('juveWin');
      moraleDelta = 15;
      this.todayFlags.dailyBonusPct += 15;
    } else if (outcome === 'loss') {
      moraleDelta = -15;
      this.todayFlags.dailyBonusPct -= 15;
      blame = pickJuveLossBlame();
    }

    // Calcolo scommessa (1X2 base o Risultato Esatto alto!)
    let betWon = false;
    let betOdds = 0;
    let betLabel = 'Solo Tifo';
    let payout = 0;
    const mercMult = this.getMercoldiMultiplier();
    const effortMult = this.getEffortMultiplier();
    const acMult = this.getBedroomAcMultiplier();
    const juveShareMult =
      (this.hasPatronPurchase('juve_curva') ? 2.5 : this.hasPatronPurchase('juve_shares') ? 2 : 1) * Math.max(0.1, 1 + (this.getLegendBonus('juve') + this.getCardBonus('juve')) / 100);

    if (mode === '1x2' && betStake > 0) {
      betOdds = this.getJuve1x2Odds(JUVE_1X2_ODDS)[pick1x2] || 2.1;
      betLabel = pick1x2 === '1' ? '1 (Vittoria Juve)' : pick1x2 === 'X' ? 'X (Pareggio)' : `2 (Vittoria ${opp})`;
      betWon = actual1x2 === pick1x2;
      if (betWon) {
        payout = Math.round(betStake * betOdds * mercMult * effortMult * acMult * juveShareMult);
      }
    } else if (mode === 'exact' && betStake > 0) {
      betOdds = this.getJuveExactOdds(exactJuve, exactOpp);
      betLabel = `Risultato Esatto ${exactJuve}-${exactOpp}`;
      betWon = juveGoals === exactJuve && oppGoals === exactOpp;
      if (betWon) {
        payout = Math.round(betStake * betOdds * mercMult * effortMult * acMult * juveShareMult);
      }
    }

    if (payout > 0) {
      this.money += payout;
      this.totalWon += payout;
      this._recordIsoWeekProfit(payout);
      if (this.isMercoldi()) this.mercoldiWins += 1;
    }

    // Audio & Confetti: se la Juve vince parte SEMPRE l'inno "THE CHAMPIOOONS!"
    if (outcome === 'win') {
      this._emit('sound', 'champions');
      this._emit('confetti');
    } else if (betWon) {
      this._emit('sound', 'win');
      this._emit('confetti');
    } else if (outcome === 'loss') {
      this._emit('sound', 'loss');
    } else {
      this._emit('sound', 'whistle');
    }

    let summary = '';
    if (outcome === 'win') {
      const betPart =
        mode === 'none'
          ? 'Hai tifato sul divano!'
          : betWon
            ? `BOLLETTA PRESA (${betLabel} · ${betOdds}x): incassi +${formatNum(payout)} €!`
            : `Bolletta persa (-${formatNum(betStake)} € su ${betLabel}), ma conta solo la vittoria!`;
      summary = `🎶 THE CHAMPIOOONS! La Juventus di ${JUVE_COACH} batte ${opp} ${juveGoals}-${oppGoals}! Morale +15% oggi! ${betPart}`;
    } else if (outcome === 'draw') {
      const betPart =
        mode === 'none'
          ? 'Un punticino tirato al 90°.'
          : betWon
            ? `BOLLETTA PRESA (${betLabel} · ${betOdds}x): incassi +${formatNum(payout)} €!`
            : `Bolletta saltata (-${formatNum(betStake)} € su ${betLabel}).`;
      summary = `🤝 PAREGGIO! Juventus ${juveGoals} - ${oppGoals} ${opp}. ${betPart}`;
    } else {
      const betPart =
        mode === 'none'
          ? ''
          : betWon
            ? ` Almeno hai azzeccato la giocata cinica (${betLabel} · ${betOdds}x): +${formatNum(payout)} €!`
            : ` E ci hai pure rimesso -${formatNum(betStake)} € su ${betLabel}!`;
      summary = `😤 SCONFITTA! Juventus ${juveGoals} - ${oppGoals} ${opp} (-15% morale oggi). ${blame.headline}${betPart}`;
    }

    const juveSeason = this._juveAfterMatch(outcome); // Juventus del Berò (v5.59.0)
    // La partita dura 105 minuti (2 tempi + intervallo)
    this.advanceClock(105);
    this._saveLocal();
    const netDelta = payout - betStake;
    if (netDelta !== 0) {
      this._emit('chipsChange', { chips: this.money, delta: netDelta });
    }
    this._emit('stateChange');
    this.notify(
      outcome === 'win'
        ? `🎶 THE CHAMPIOOONS! Juve ${juveGoals}-${oppGoals} ${opp} (+15% morale${payout > 0 ? `, +${formatNum(payout)} €` : ''})!`
        : outcome === 'loss'
          ? `😤 Juve ${juveGoals}-${oppGoals} ${opp} (-15% morale): colpa di ${blame.player.name} (#${blame.player.number})!`
          : `⚫⚪ Finale: Juventus ${juveGoals}-${oppGoals} ${opp}${payout > 0 ? ` (+${formatNum(payout)} €)` : ''}!`,
      outcome === 'loss' && !betWon ? 'loss' : 'win'
    );
    this._checkAchievements();
    return {
      ok: true,
      opponent: opp,
      coach: JUVE_COACH,
      juveGoals,
      oppGoals,
      outcome,
      moraleDelta,
      betMode: mode,
      betLabel,
      betStake,
      betWon,
      betOdds,
      juveSeason,
      payout,
      scorers,
      blame,
      summary,
    };
  }

  setClockMinutes(minutes) {
    this.currentMinutes = Math.max(0, Math.round(minutes));
    this.clockText = formatMinutesToClock(this.currentMinutes);
  }

  /**
   * Fa avanzare l'orologio di `deltaMinutes` minuti (es. ad ogni puntata/giro/mano).
   * Alle 23:00 (02:00 Sabato e Domenica) il Berò ha sonno e deve andare a letto!
   */
  advanceClock(deltaMinutes, { exact = false } = {}) {
    if (this.dayPhase === DayPhase.MORNING) return false;
    const wasSleepy = this.isSleepyTime();
    const wasJuve = this.isJuventusMatchActive();
    const wasBirthday = this.isFriendBirthdayActive();
    const bedtime = this.getBedtimeMinutes();
    let scaledDelta = exact
      ? Math.max(0, Math.round(deltaMinutes))
      : this.hasPatronTalent('dilated_time')
      ? Math.max(1, Math.round(deltaMinutes * 0.5))
      : Math.max(0, Math.round(deltaMinutes));
    // 🌿 Lelito: tempo al rallentatore (-25% minuti sulle azioni oggi)
    if (!exact && scaledDelta > 0 && this.todayFlags?.friendFx?.lelitoSlowTime) {
      scaledDelta = Math.max(1, Math.round(scaledDelta * 0.75));
    }
    const prevMinutes = this.currentMinutes;
    this.currentMinutes = Math.min(bedtime, this.currentMinutes + scaledDelta);
    this.clockText = formatMinutesToClock(this.currentMinutes);
    if (this.atMaffucci && this.capo?.today?.visited) this._capoTrackPresence(prevMinutes, this.currentMinutes);
    else if (this.capo?.started) this._capoWindowHeadsUp(prevMinutes, this.currentMinutes);
    if (this.currentMinutes >= 20 * 60) {
      this.dayPhase = DayPhase.EVENING;
    }
    this.tickFriendSpawns?.(prevMinutes, this.currentMinutes);

    const nowJuve = this.isJuventusMatchActive();
    const nowBirthday = this.isFriendBirthdayActive();
    const nowSleepy = this.isSleepyTime();
    this._saveLocal();
    this._emit('stateChange');

    if (!wasJuve && nowJuve) {
      this._emit('sound', 'whistle');
      this.notify(
        `⚫⚪ CALCIO D'INIZIO! Juventus vs ${this.juveMatch.opponent} — ${JUVE_BLOCK_MSG}!`,
        'error'
      );
    } else if (!wasBirthday && nowBirthday) {
      this._emit('sound', 'alert');
      this.notify(
        `🎂 SONO LE 20:00! Compleanno di ${this.friendBirthday.friendName}! Decidi se uscire o fare la Mossa del Giaguaro!`,
        'error'
      );
      this._emit('birthdayTrigger');
    } else if (!wasSleepy && nowSleepy) {
      this._emit('sound', 'alarm');
      this.notify(
        `😴 Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a letto per iniziare il Giorno ${this.dayNumber + 1}!`,
        'error'
      );
      return true;
    }
    return false;
  }

  getMaxPassiveBonusPct() {
    return (
      MAX_PASSIVE_BONUS_PCT +
      (this.prestigeStars || 0) * 20 +
      legacyAscension(this.ascensionLevel || 0) * 50 +
      Math.max(0, this.getLegendBonus('passiveCap')) +
      this.getShowcaseBonusPct() // Vetrina del Campione (v5.108.0): +1% al tetto a pezzo
    );
  }

  getPassiveBonusPct() {
    let pct = 0;
    for (const id of this.trophies) {
      const trophy = getTrophyById(id);
      if (trophy) pct += trophy.bonusPct;
    }
    for (const id of this.consoles) {
      const c = getConsoleById(id);
      if (c) pct += c.bonusPct;
    }
    // Se la Bolletta Gaming & Fibra è scaduta, i bonus della camera sono in pausa
    if (this.bills.gamingDue <= 0) {
      for (const id of this.roomUpgrades) {
        const u = getRoomUpgradeById(id);
        if (u) pct += u.bonusPct;
      }
      for (const id of this.endgameUpgrades) {
        const e = getEndgameUpgradeById(id);
        if (e && e.room3d) pct += e.bonusPct;
      }
    }
    for (const id of this.endgameUpgrades) {
      const e = getEndgameUpgradeById(id);
      if (e && !e.room3d) pct += e.bonusPct;
    }
    if (this.jeep.owned && this.bills.jeepDue <= 0 && !this.isJeepAtMechanic()) {
      pct += JEEP_AVENGER.bonusPct;
    }
    if (this.scooterOwned) {
      pct += LIBERTY_150S.bonusPct;
    }
    if (this.hasRadio) {
      pct += RADIO_ITEM.bonusPct;
    }
    if (this.dailyEvent?.id === 'domenica_nonna') {
      pct += this.dailyEvent.bonusPct;
    }
    for (const id of this.patronPurchases || []) {
      const m = getPatronMegaItemById(id);
      if (m) pct += m.bonusPct;
    }
    pct += this.getShowcaseBonusPct(); // Vetrina del Campione (v5.108.0): +1% a pezzo, col tetto alzato dello stesso
    const capped = Math.max(-50, Math.min(this.getMaxPassiveBonusPct(), pct + (this.todayFlags.dailyBonusPct || 0)));
    return (
      capped +
      (this.hasKingBed?.() ? KING_BED.bonusPct : 0) +
      (this.getFriendsPassiveBonus?.() || 0) +
      this.getCardBonus('passive') +
      this.getPatronBlessingBonus().passivePct +
      this.getGrandMasterPassivePct() +
      (this.getEmpireFinalePassivePct?.() || 0) + // 🌅 finale dell'Impero (v5.122.0)
      (this.getSpaFinalePassivePct?.() || 0) + // 🏙️ finale di Maffucci S.p.A. (v6.3.0)
      (this.getMoonFinalePassivePct?.() || 0) // 🌕 finale di Maffucci Lunare (v6.8.0)
    ); // Carte complete (v5.70.0) · Letto King +5% (v5.59.0) · Benedizione del Patron (v5.81.0) fuori dal tetto
  }

  getPassiveMultiplier() {
    return 1 + this.getPassiveBonusPct() / 100;
  }

  hasTrophy(trophyId) {
    return this.trophies.includes(trophyId);
  }

  hasConsole(consoleId) {
    return this.consoles.includes(consoleId);
  }

  hasRoomUpgrade(upgradeId) {
    return this.roomUpgrades.includes(upgradeId);
  }

  hasEndgameUpgrade(id) {
    return this.endgameUpgrades.includes(id);
  }

  hasJeepPremiumPaint(id) {
    const paint = getJeepPremiumPaintById(id);
    if (paint?.requiresPrestige && this.hasPrestige(paint.requiresPrestige)) return true;
    return this.jeep.premiumPaints.includes(id);
  }

  hasJeepTuning(id) {
    return this.jeep.tuningParts.includes(id);
  }

  isJeepAtMechanic() {
    return Boolean(this.jeep.owned && (this.jeep.mechanicDaysLeft || 0) > 0);
  }

  isMomAway() {
    return (this.momAwayDaysLeft || 0) > 0;
  }

  isHouseboundByCrash() {
    return this.leaveType === 'scooter_crash' && this.leaveDaysLeft > 0;
  }

  getWeeklyChallenges() {
    // v5.64.0: le Sfide della Settimana sono sostituite dalle sfide del giorno (📅 Oggi).
    return [];
  }

  hasClaimableWeeklyChallenge() {
    return this.getWeeklyChallenges().some((c) => !c.claimed && c.progress >= c.target);
  }

  claimWeeklyChallenge(id) {
    const ch = this.getWeeklyChallenges().find((c) => c.id === id);
    if (!ch || ch.claimed || ch.progress < ch.target) {
      return { ok: false, reason: 'Sfida non ancora completata o già riscattata.' };
    }
    this.weekly.claimedIds.push(id);
    this.money += ch.rewardEuro;
    this.totalWon += ch.rewardEuro;

    let extraText = '';
    if (ch.rewardPack) {
      const puKeys = ['sniff', 'whatsapp', 'oil2x', 'sofaShield'];
      const k = randomFrom(puKeys);
      this.inventory[k] = (this.inventory[k] || 0) + 1;
      extraText = ' + 1 Power-Up VIP omaggio!';
    }

    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: ch.rewardEuro });
    this._emit('stateChange');
    this.notify(`🎯 Sfida Riscattata: ${ch.title} (+${formatNum(ch.rewardEuro)} €${extraText})!`, 'win');
    return { ok: true };
  }

  getDaySummarySnapshot() {
    const startMoney = Number.isFinite(this.todayFlags.dayStartMoney)
      ? this.todayFlags.dayStartMoney
      : this.money;
    const netDelta = this.money - startMoney;
    const mealsWon = MEAL_SLOTS.filter((s) => this.mealProgress[s.id]?.won).length;
    const mealsPlayed = MEAL_SLOTS.filter(
      (s) => this.mealProgress[s.id]?.resolved && !this.mealProgress[s.id]?.skippedByWork
    ).length;
    const rlRank = this.getRocketLeagueRank();
    return {
      dayNumber: this.dayNumber,
      weekdayName: this.weekdayName,
      clockText: this.clockText,
      startMoney,
      endMoney: this.money,
      netDelta,
      mealsWon,
      mealsPlayed,
      actionsCount: this.todayFlags.actionsCount || 0,
      rlRank: `${rlRank.icon} ${rlRank.name}`,
      polpoPrice: this.polpo.price,
      billsDue: this.getTotalBillsDue(),
      jeepDebt: this.getJeepRemainingDebt(),
      willTriggerLazy: (this.todayFlags.actionsCount || 0) === 0 && (this.lazySleepStreak || 0) >= 1,
      canPullAllNighter: this.canPullAllNighter(),
      willOversleepAt5Am: Boolean(
        this.todayFlags?.allNighterActive && this.currentMinutes >= ALL_NIGHTER_BEDTIME_MIN
      ),
    };
  }

  /** Moltiplicatore delle vincite nei minigiochi: Mercoldì pieno, bonus di progressione ridotto (GameBalance). */
  getMinigameWinMultiplier() {
    return this.getMercoldiMultiplier() * minigameWinMultiplier(this.getEffortMultiplier());
  }

  // === RANK PER GIOCO ===

  getMaxGameRank() {
    return maxGameRank(legacyAscension(this.ascensionLevel || 0));
  }

  /** Perk Maestro del gioco (Rank 10). */
  hasMasterPerk(key) {
    return hasMasterRank(this.getGameRank(key));
  }

  getGameRank(key) {
    return rankFromXp(key, this.gameRankXp?.[key] || 0, this.getMaxGameRank());
  }

  /** Rank, rank massimo, partite che mancano al prossimo rank e moltiplicatore delle vincite. */
  getGameRankInfo(key, mode) {
    const max = this.getMaxGameRank();
    const xp = this.gameRankXp?.[key] || 0;
    const rank = rankFromXp(key, xp, max);
    const nextXp = rank < max ? rankXpFor(key, rank + 1) : null;
    const perPlay = rankPlayWeight(key, mode) * (RANK_XP_BOOST[key] || 1);
    return {
      rank,
      max,
      xp,
      prevXp: rankXpFor(key, rank),
      nextXp,
      playsToNext: nextXp != null ? Math.max(1, Math.ceil((nextXp - xp) / perPlay)) : 0,
      boosted: Boolean(RANK_XP_BOOST[key]),
      mult: key === 'poker' ? 1 : this.getGameWinMultiplier(key, mode),
    };
  }

  /** Vincite di un gioco col rank: Mercoldì × rank (il bonus di progressione vale sulla parte del rank). */
  getGameWinMultiplier(key, mode, rank = this.getGameRank(key), { noSkillBonus = false } = {}) {
    return (
      this.getMercoldiMultiplier() *
      rankWinMultiplier(key, rank, {
        mode,
        noSkillBonus,
        progression: minigameWinMultiplier(this.getEffortMultiplier()),
      })
    );
  }

  /** Aggiunge partite al rank di un gioco (plays = peso della partita, es. Briscola classica 2). */
  addGameRankXp(key, plays = 1) {
    if (!key || !(plays > 0)) return;
    if (!this.gameRankXp || typeof this.gameRankXp !== 'object') this.gameRankXp = {};
    const before = this.getGameRank(key);
    const legendXp = Math.max(0.2, 1 + (this.getLegendBonus('rankXp') + this.getPatronBlessingBonus().rankXpPct) / 100);
    this.gameRankXp[key] = (this.gameRankXp[key] || 0) + plays * (RANK_XP_BOOST[key] || 1) * legendXp;
    if (!this.storyStats) this.storyStats = { plays: {} };
    if (!this.storyStats.plays) this.storyStats.plays = {};
    this.storyStats.plays[key] = (this.storyStats.plays[key] || 0) + 1;
    if (!this.ascStats || typeof this.ascStats !== 'object') this.ascStats = {};
    this.ascStats[`p_${key}`] = (Number(this.ascStats[`p_${key}`]) || 0) + 1; // Prova della Varietà (v5.97.0)
    const after = this.getGameRank(key);
    if (after > before) {
      this.trackStory('rankUp', after - before);
      const meta = RANKED_GAMES.find((g) => g.key === key);
      const mult = key === 'poker' ? null : this.getGameWinMultiplier(key);
      this.notify(
        `🏅 ${meta?.icon || ''} ${meta?.name || key}: sei salito al Rank ${after}!${mult ? ` Vincite ×${mult.toFixed(2)}` : ' Gli avversari ti rispettano meno…'}`,
        'win'
      );
      this._emit('confetti');
      this._syncGrandMaster();
    }
  }

  getEffortMultiplier() {
    const lazyMult = this.lazyPenaltyActive ? 0.75 : 1;
    const flowMult = this.isFlowActive() ? 1.15 : 1;
    const prestigeMult = 1 + (this.prestigeStars || 0) * 0.2;
    const ascensionMult = 1 + legacyAscension(this.ascensionLevel || 0) * 0.5;
    let pactBonus = 0;
    for (const pid of this.activePacts || []) {
      const p = getPolpoPactById(pid);
      if (p?.winBonusPct) pactBonus += p.winBonusPct;
    }
    const pactMult = 1 + pactBonus / 100;
    return lazyMult * flowMult * prestigeMult * ascensionMult * pactMult;
  }

  /**
   * v5.76.0: moltiplicatore dei premi in euro a cifra base (lavoro, indennità, Babbo, imprevisti, PC…):
   * cresce come i prezzi con Prestigio e Ascensione, più Flow, Patti del Polpo e pigrizia.
   */
  getRewardMultiplier() {
    const lazyMult = this.lazyPenaltyActive ? 0.75 : 1;
    const flowMult = this.isFlowActive() ? 1.15 : 1;
    let pactBonus = 0;
    for (const pid of this.activePacts || []) {
      const p = getPolpoPactById(pid);
      if (p?.winBonusPct) pactBonus += p.winBonusPct;
    }
    return this.getPrestigeEconomyMultiplier() * lazyMult * flowMult * (1 + pactBonus / 100);
  }

  /** v5.76.0: premio in euro base scalato con Prestigio e Ascensione (vedi getRewardMultiplier). */
  getScaledReward(base) {
    const b = Number(base) || 0;
    if (b <= 0) return 0;
    return Math.round(b * this.getRewardMultiplier());
  }

  getPrestigeEconomyMultiplier() {
    // v5.95.0: curva unica in AscensionCatalog (grado 0 come prima, poi ×2 a grado).
    return economyMultiplier(this.ascensionLevel || 0, this.prestigeStars || 0);
  }

  // === ASCENSIONE DEL PATRON (Prestigio 5+), TALENTI & PATTI DEL POLPO ===

  hasAscension(level = 1) {
    return (this.ascensionLevel || 0) >= level;
  }

  canAscend() {
    return (this.prestigeStars || 0) >= ASCENSION_MIN_PRESTIGE && this.arePatronTrialsDone();
  }

  /** Dal grado I in su servono tutte le Prove del Patron per salire di nuovo. */
  arePatronTrialsDone() {
    if ((this.ascensionLevel || 0) < 1) return true;
    const serra = this.getSerraTrialStatus();
    if (serra && !serra.done) return false;
    return patronTrialsFor(this).every((t) => this.hasPatronPurchase(t.itemId));
  }

  // === EPOCHE DELL'ASCENSIONE (v5.96.0): dal grado VI una regola obbligatoria per grado ===

  getEpoch() {
    return getEpochFor(this.ascensionLevel || 0);
  }

  hasEpochRule(id) {
    return Boolean(this.getEpoch()?.rules?.includes(id));
  }

  _epochRule(id) {
    return this.hasEpochRule(id) ? EPOCH_RULES[id] : null;
  }

  /** Vacanze e gite: prezzo scalato, la metà in più nell'Epoca del Mare. */
  getVacationPrice(base) {
    const fleet = this.hasPatronPurchase('viareggio_fleet') ? 0.5 : 1; // Flotta di Viareggio (v5.97.0)
    return Math.round(this.getScaledPrice(base) * (this._epochRule('sea')?.vacationPriceMult || 1) * (this._epochRule('versilia')?.vacationPriceMult || 1) * fleet * (this._dreamRule?.('vacanze')?.vacationMult || 1)); // 🌀 Vacanze care (v6.11.0)
  }

  getAscensionLabel() {
    if (!this.ascensionLevel || this.ascensionLevel <= 0) return '';
    return `🔱 ${toRoman(this.ascensionLevel)}`;
  }

  // === LEGGENDA DEL PATRON (Ascensione III+): Reliquie permanenti ed Editti dell'Atto ===

  isLegendUnlocked() {
    return (this.ascensionLevel || 0) >= LEGEND_MIN_ASCENSION;
  }

  _sanitizeLegend(raw) {
    const out = { relics: {}, edict: null, pending: null, welcomed: false };
    if (!raw || typeof raw !== 'object') return out;
    for (const [id, lv] of Object.entries(raw.relics || {})) {
      if (!getRelicById(id)) continue;
      const max = isLegendaryRelic(id) ? 1 : RELIC_LATE_MAX_LEVEL;
      out.relics[id] = Math.max(1, Math.min(max, Math.round(Number(lv) || 1)));
    }
    out.edict = getEdictById(raw.edict) ? raw.edict : null;
    out.welcomed = Boolean(raw.welcomed);
    const p = raw.pending;
    if (p && typeof p === 'object') {
      const relicOptions = (Array.isArray(p.relicOptions) ? p.relicOptions : []).filter((id) => getRelicById(id));
      const edictOptions = (Array.isArray(p.edictOptions) ? p.edictOptions : []).filter((id) => getEdictById(id));
      const relicLeft = relicOptions.length ? Math.max(1, Math.round(Number(p.relicLeft) || 1)) : 0;
      const legendaryLeft = Math.min(
        relicLeft,
        Math.max(0, Math.round(Number(p.legendaryLeft ?? (p.legendary ? 1 : 0)) || 0))
      );
      if (relicOptions.length || edictOptions.length) {
        out.pending = { relicOptions, relicLeft, legendaryLeft, legendary: legendaryLeft > 0, edictOptions };
        if (Number(p.retro) > 0) out.pending.retro = Math.round(Number(p.retro));
      }
    }
    return out;
  }

  _legendState() {
    if (!this.legend || typeof this.legend !== 'object') this.legend = this._sanitizeLegend(null);
    if (!this.legend.relics) this.legend.relics = {};
    return this.legend;
  }

  /** Somma di un effetto tra Reliquie possedute ed Editto dell'Atto in corso. */
  getLegendBonus(type) {
    if (!this.isLegendUnlocked()) return 0;
    const L = this._legendState();
    let sum = 0;
    for (const [id, lv] of Object.entries(L.relics)) sum += relicEffects(id, lv)[type] || 0;
    const ed = L.edict ? getEdictById(L.edict) : null;
    if (ed) sum += ed.effects[type] || 0;
    sum += this.getConstellationEffects()[type] || 0; // Costellazione del Patron (v5.98.0)
    return sum;
  }

  /** Tutti gli effetti attivi della Leggenda, per la UI. */
  getLegendTotals() {
    const out = {};
    for (const k of ['dish', 'chapter', 'storyDays', 'rankXp', 'npcXp', 'bossCalm', 'startCash', 'crazy', 'juve', 'passiveCap', 'morale', 'ascPts', 'actPts', 'dudu']) {
      const v = this.getLegendBonus(k);
      if (v) out[k] = v;
    }
    return out;
  }

  /** Stato della Leggenda per il nuovo Prestigio/Ascensione: Reliquie tenute, nuova scelta. */
  _nextLegend({ legendary = false, forAscension = 0 } = {}) {
    const L = this._legendState();
    const unlockedNext = forAscension ? forAscension >= LEGEND_MIN_ASCENSION : this.isLegendUnlocked();
    const next = { relics: { ...L.relics }, edict: null, pending: null, welcomed: L.welcomed || unlockedNext };
    if (!unlockedNext) return next;
    // Una scelta non fatta non si perde: le Reliquie da scegliere si sommano.
    const carried = L.pending?.relicLeft || 0;
    const legendaryLeft = (L.pending?.legendaryLeft || 0) + (legendary ? 1 : 0);
    next.pending = {
      relicOptions: rollRelicOptions(next.relics, { legendary: legendaryLeft > 0, maxLevel: relicMaxLevel(forAscension || this.ascensionLevel || 0) }),
      // 5 Prestigi per grado: 2 Reliquie a Prestigio (prima 1 su 10 Prestigi).
      relicLeft: 2 + carried,
      legendaryLeft,
      legendary: legendaryLeft > 0,
      edictOptions: rollEdictOptions(L.edict || ''),
    };
    return next;
  }

  /**
   * Reliquie che avrebbe già scelto chi era oltre il grado V prima della Leggenda (v5.32.0):
   * 1 per ogni Ascensione dal V in su, 10 per ogni grado completato (la decima Leggendaria)
   * e 1 per ogni Prestigio del grado in corso.
   */
  getLegendRetroactiveRelics() {
    const asc = this.ascensionLevel || 0;
    if (asc < LEGEND_MIN_ASCENSION) return { total: 0, legendary: 0 };
    const stars = this.prestigeStars || 0;
    const fullGrades = asc - LEGEND_MIN_ASCENSION;
    const ascensions = asc - LEGEND_MIN_ASCENSION + 1;
    const legendary = fullGrades + (stars >= ASCENSION_MIN_PRESTIGE ? 1 : 0);
    return { total: ascensions + fullGrades * ASCENSION_MIN_PRESTIGE * 2 + stars * 2, legendary };
  }

  /** Chi è già a Ascensione V+ quando arriva la Leggenda recupera tutte le Reliquie. */
  _ensureLegendWelcome() {
    if (!this.isLegendUnlocked()) return;
    const L = this._legendState();
    if (L.welcomed) return;
    L.welcomed = true;
    const retro = this.getLegendRetroactiveRelics();
    const legendaryLeft = retro.legendary + (L.pending?.legendaryLeft || 0);
    L.pending = {
      relicOptions: rollRelicOptions(L.relics, { legendary: legendaryLeft > 0, maxLevel: this.getRelicMaxLevel() }),
      relicLeft: retro.total + (L.pending?.relicLeft || 0),
      legendaryLeft,
      legendary: legendaryLeft > 0,
      edictOptions: L.edict ? [] : rollEdictOptions(''),
      retro: retro.total,
    };
    this._saveLocal();
    if (typeof setTimeout === 'function') setTimeout(() => this._notifyLegendPending(), 3000);
  }

  _notifyLegendPending() {
    const p = this.legend?.pending;
    if (!p || !this.isLegendUnlocked()) return;
    const parts = [];
    if (p.relicLeft > 0) {
      const leg = p.legendaryLeft || 0;
      parts.push(
        p.relicLeft > 1
          ? `${p.relicLeft} Reliquie${leg ? ` (${leg > 1 ? `${leg} LEGGENDARIE` : '1 LEGGENDARIA'})` : ''}`
          : leg
            ? 'una Reliquia LEGGENDARIA'
            : 'una Reliquia'
      );
    }
    if (p.edictOptions?.length) parts.push("l'Editto del nuovo Atto");
    if (parts.length) this.notify(`🌌 Leggenda del Patron: scegli ${parts.join(' e ')} in 📜 Capitoli!`, 'win');
  }

  getLegendInfo() {
    const L = this._legendState();
    const relics = Object.entries(L.relics).map(([id, level]) => ({
      ...getRelicById(id),
      level,
      legendary: isLegendaryRelic(id),
      effects: relicEffects(id, level),
      canUpgrade: !isLegendaryRelic(id) && level < this.getRelicMaxLevel(),
      upgradeCost: relicUpgradeCost(level),
      maxLevel: isLegendaryRelic(id) ? 1 : this.getRelicMaxLevel(),
    }));
    return {
      unlocked: this.isLegendUnlocked(),
      relics,
      edict: L.edict ? getEdictById(L.edict) : null,
      pending: this.isLegendUnlocked() ? L.pending : null,
    };
  }

  _closeLegendPendingIfDone() {
    const p = this.legend.pending;
    if (p && p.relicLeft <= 0 && !(p.edictOptions || []).length) this.legend.pending = null;
  }

  pickLegendRelic(id) {
    const L = this._legendState();
    const p = L.pending;
    if (!this.isLegendUnlocked() || !p || p.relicLeft <= 0 || !p.relicOptions.includes(id)) {
      return { ok: false, message: 'Nessuna Reliquia da scegliere.' };
    }
    const relic = getRelicById(id);
    const before = L.relics[id] || 0;
    const max = isLegendaryRelic(id) ? 1 : this.getRelicMaxLevel();
    // v5.94.0: una Reliquia già al massimo non va persa, diventa un Punto Patron
    const overflow = before >= max;
    if (overflow) this.patronPoints = (this.patronPoints || 0) + 1;
    L.relics[id] = Math.min(max, before + 1);
    p.relicLeft -= 1;
    if ((p.legendaryLeft || 0) > 0) p.legendaryLeft -= 1;
    p.legendaryLeft = Math.min(p.legendaryLeft || 0, p.relicLeft);
    p.legendary = p.legendaryLeft > 0;
    p.relicOptions = p.relicLeft > 0 ? rollRelicOptions(L.relics, { legendary: p.legendary, maxLevel: this.getRelicMaxLevel() }) : [];
    this._closeLegendPendingIfDone();
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      overflow
        ? `${relic.icon} ${relic.name} è già al massimo: diventa +1 🪙 Punto Patron!`
        : before
        ? `${relic.icon} ${relic.name} sale al livello ${L.relics[id]}!`
        : `${relic.icon} Nuova Reliquia: ${relic.name}!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  /** Assegna a caso le Reliquie comuni ancora da scegliere (comodo per il recupero). */
  autoPickLegendRelics() {
    const L = this._legendState();
    const p = L.pending;
    if (!this.isLegendUnlocked() || !p || p.relicLeft <= 0 || p.legendary) return { ok: false, message: 'Nessuna Reliquia da scegliere.' };
    const got = {};
    const quiet = this.notify;
    this.notify = () => {};
    try {
      let guard = 200;
      // Le Leggendarie si scelgono sempre a mano.
      while (L.pending && L.pending.relicLeft > 0 && !L.pending.legendary && L.pending.relicOptions.length && guard-- > 0) {
        const opts = L.pending.relicOptions;
        const id = opts[Math.floor(Math.random() * opts.length)];
        got[id] = (got[id] || 0) + 1;
        this.pickLegendRelic(id);
      }
    } finally {
      this.notify = quiet;
    }
    const list = Object.entries(got).map(([id, n]) => `${getRelicById(id).icon}${n > 1 ? `×${n}` : ''}`);
    this.notify(`🎲 Reliquie assegnate: ${list.join(' ')}`, 'win');
    return { ok: true, got };
  }

  pickLegendEdict(id) {
    const L = this._legendState();
    const p = L.pending;
    if (!this.isLegendUnlocked() || !p || !(p.edictOptions || []).includes(id)) {
      return { ok: false, message: 'Nessun Editto da scegliere.' };
    }
    const ed = getEdictById(id);
    L.edict = id;
    p.edictOptions = [];
    this._closeLegendPendingIfDone();
    this._saveLocal();
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify(`${ed.icon} ${ed.name} in vigore per tutto questo Atto!`, 'win');
    return { ok: true };
  }

  rerollLegendRelics() {
    const L = this._legendState();
    const p = L.pending;
    if (!p || p.relicLeft <= 0) return { ok: false, message: 'Nessuna Reliquia da scegliere.' };
    if ((this.patronPoints || 0) < RELIC_REROLL_COST) {
      this.notify(`Servono ${RELIC_REROLL_COST} 🪙 Punti Patron per cambiare le Reliquie!`, 'error');
      return { ok: false, message: 'Punti Patron insufficienti.' };
    }
    this.patronPoints -= RELIC_REROLL_COST;
    p.relicOptions = rollRelicOptions(L.relics, { legendary: p.legendary, maxLevel: this.getRelicMaxLevel() });
    this._saveLocal();
    this._emit('sound', 'click');
    this._emit('stateChange');
    return { ok: true };
  }

  upgradeLegendRelic(id) {
    const L = this._legendState();
    const lv = L.relics[id] || 0;
    const relic = getRelicById(id);
    if (!this.isLegendUnlocked() || !relic || !lv || isLegendaryRelic(id) || lv >= this.getRelicMaxLevel()) {
      return { ok: false, message: 'Reliquia non potenziabile.' };
    }
    const cost = relicUpgradeCost(lv);
    if ((this.patronPoints || 0) < cost) {
      this.notify(`Servono ${cost} 🪙 Punti Patron per potenziare ${relic.name}!`, 'error');
      return { ok: false, message: 'Punti Patron insufficienti.' };
    }
    this.patronPoints -= cost;
    L.relics[id] = lv + 1;
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('stateChange');
    this.notify(`${relic.icon} ${relic.name} potenziata al livello ${lv + 1}!`, 'win');
    this._checkAchievements();
    return { ok: true };
  }

  /** Livello massimo delle Reliquie comuni: 5, dal grado VI 10 (v5.98.0). */
  getRelicMaxLevel() {
    return relicMaxLevel(this.ascensionLevel || 0);
  }

  /** Reliquie Mitiche (v5.98.0): una per Epoca, data quando ne chiudi il grado. */
  _ensureMythicRelics() {
    if (!this.isLegendUnlocked()) return;
    const L = this._legendState();
    const got = [];
    for (const m of MYTHIC_RELICS) {
      if ((this.ascensionLevel || 0) > m.epoch && !L.relics[m.id]) {
        L.relics[m.id] = 1;
        got.push(m);
      }
    }
    if (!got.length) return;
    this._saveLocal?.();
    this._emit('stateChange');
    this.notify(`🌌 Reliquia Mitica: ${got.map((m) => `${m.icon} ${m.name}`).join(', ')}! La trovi nella Leggenda del Patron.`, 'win');
  }

  // --- Costellazione del Patron (v5.98.0) ---------------------------------------
  _sanitizeConstellation(raw) {
    const out = { lit: {}, changedAsc: -1 };
    if (!raw || typeof raw !== 'object') return out;
    for (const [pid, side] of Object.entries(raw.lit || {})) {
      const p = getConstellationPair(pid);
      if (p && p.sides.some((s) => s.id === side)) out.lit[pid] = side;
    }
    out.changedAsc = Math.floor(Number(raw.changedAsc ?? -1));
    return out;
  }

  isConstellationOpen() {
    return (this.ascensionLevel || 0) >= CONSTELLATION_MIN_ASCENSION;
  }

  getConstellationEffects() {
    const out = {};
    if (!this.isConstellationOpen() || !this.constellation) return out;
    for (const [pid, sideId] of Object.entries(this.constellation.lit || {})) {
      const side = getConstellationPair(pid)?.sides.find((s) => s.id === sideId);
      for (const [k, v] of Object.entries(side?.effects || {})) out[k] = (out[k] || 0) + v;
    }
    return out;
  }

  /** Cambio di lato gratis una volta a grado. */
  canSwapConstellation() {
    return this.isConstellationOpen() && this.constellation.changedAsc !== (this.ascensionLevel || 0);
  }

  /** Accende una coppia (paga i 🪙) o, se è già accesa, cambia lato (una volta a grado). */
  setConstellationStar(pairId, sideId) {
    const p = getConstellationPair(pairId);
    const side = p?.sides.find((s) => s.id === sideId);
    if (!this.isConstellationOpen() || !side) return { ok: false };
    const c = this.constellation;
    const cur = c.lit[pairId];
    if (cur === sideId) return { ok: false };
    if (!cur) {
      if ((this.patronPoints || 0) < p.cost) {
        this.notify(`Servono ${p.cost} 🪙 Punti Patron per accendere questa coppia di stelle.`, 'error');
        return { ok: false };
      }
      this.patronPoints -= p.cost;
    } else {
      if (!this.canSwapConstellation()) {
        this.notify('Le stelle si possono girare una volta a grado: riprova dopo la prossima Ascensione.', 'error');
        return { ok: false };
      }
      c.changedAsc = this.ascensionLevel || 0;
    }
    c.lit[pairId] = sideId;
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('stateChange');
    this.notify(`✨ ${side.icon} ${side.name} accesa nella Costellazione del Patron!`, 'win');
    return { ok: true };
  }

  // --- Gran Maestro (v5.98.0) ---------------------------------------------------
  /** Quanti premi Gran Maestro ha preso un gioco (0–4). */
  getGrandMasterTier(key) {
    return this.grandMaster?.[key] || 0;
  }

  getGrandMasterPassivePct() {
    const n = Object.values(this.grandMaster || {}).filter((t) => t >= 2).length;
    return n * GRAND_MASTER.passivePct;
  }

  /** Il prossimo premio Gran Maestro di un gioco, per il riquadro del Rank. */
  getGrandMasterNext(key) {
    const t = this.getGrandMasterTier(key);
    const rank = GRAND_MASTER.ranks[t];
    if (rank == null) return null;
    const text = [`titolo «Gran Maestro»`, `+${GRAND_MASTER.passivePct}% bonus permanente`, `Gioco automatico fino a ${GRAND_MASTER.autoRounds} partite`, `+${GRAND_MASTER.points} 🪙 e corona d'oro`][t];
    return { rank, text };
  }

  /** Dà i premi Gran Maestro dei rank raggiunti (anche quelli arretrati). */
  _syncGrandMaster() {
    if (!this.grandMaster || typeof this.grandMaster !== 'object') this.grandMaster = {};
    const got = [];
    for (const g of RANKED_GAMES) {
      const rank = this.getGameRank(g.key);
      let t = this.grandMaster[g.key] || 0;
      while (t < GRAND_MASTER.ranks.length && rank >= GRAND_MASTER.ranks[t]) {
        if (t === 0 && !this.vipTitles.includes(`gm_${g.key}`)) this.vipTitles.push(`gm_${g.key}`);
        if (t === 3) this.patronPoints = (this.patronPoints || 0) + GRAND_MASTER.points;
        t += 1;
        got.push(`${g.icon} ${g.name} (rank ${GRAND_MASTER.ranks[t - 1]})`);
      }
      if (t) this.grandMaster[g.key] = t;
    }
    if (!got.length) return;
    this._saveLocal?.();
    this._emit('stateChange');
    this.notify(`🎖️ Gran Maestro: ${got.join(', ')}! Premi nel riquadro del Rank.`, 'win');
  }

  hasPatronTalent(id) {
    return Array.isArray(this.patronTalents) && this.patronTalents.includes(id);
  }

  hasActivePact(id) {
    return Array.isArray(this.activePacts) && this.activePacts.includes(id);
  }

  hasPatronPurchase(id) {
    if (!Array.isArray(this.patronPurchases)) return false;
    if (this.patronPurchases.includes(id)) return true;
    // v5.97.0: i Mega-Acquisti di secondo livello valgono anche come il primo.
    return Object.entries(PATRON_MEGA_UPGRADES).some(([lv2, lv1]) => lv1 === id && this.patronPurchases.includes(lv2));
  }

  applyPatronWinBoost(amount, { isCasinoGame = false } = {}) {
    let val = Math.max(0, Math.round(Number(amount) || 0));
    if (val <= 0) return { amount: 0, isCrit: false };
    if (isCasinoGame && this.hasPatronTalent('hot_hand')) {
      val = Math.round(val * 1.2);
    }
    let isCrit = false;
    if (this.hasPatronTalent('patron_crit') && Math.random() < 0.22) {
      val *= 2;
      isCrit = true;
      this.notify(`⚡ COLPO DEL PATRON ×2!! Vincita raddoppiata a +${formatNum(val)} €!`, 'win');
    }
    return { amount: val, isCrit };
  }

  tryHighRollerRefund(lostStake) {
    const stake = Math.round(Number(lostStake) || 0);
    if (
      !this.hasPatronTalent('highroller_shield') ||
      this.todayFlags?.highRollerRefundUsed ||
      stake < this.getGameBetPresets()[0]
    ) {
      return 0;
    }
    const refund = Math.max(1, Math.round(stake * 0.5));
    this.todayFlags.highRollerRefundUsed = true;
    this.money += refund;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: refund });
    this._emit('sound', 'win');
    this.notify(
      `🛡️ Assicurazione High-Roller: recuperato il 50% (+${formatNum(refund)} €)!`,
      'info'
    );
    return refund;
  }

  /** v5.81.0: c'è qualcosa da comprare con i Punti Patron (Talento, potenziamento Reliquia o Benedizione)? */
  canSpendPatronPoints() {
    const pts = this.patronPoints || 0;
    if (pts <= 0) return false;
    if (PATRON_TALENTS.some((t) => !this.hasPatronTalent(t.id) && t.cost <= pts)) return true;
    if (this.isLegendUnlocked?.() && pts >= RELIC_UPGRADE_COST) {
      const relics = this._legendState().relics || {};
      const maxLv = this.getRelicMaxLevel();
      if (Object.entries(relics).some(([id, lv]) => lv > 0 && lv < maxLv && !isLegendaryRelic(id) && pts >= relicUpgradeCost(lv))) {
        return true;
      }
    }
    if (this.hasAscension(1) && pts >= this.getPatronBlessingCost()) return true;
    if (this.isConstellationOpen() && CONSTELLATION.some((p) => !this.constellation.lit[p.id] && pts >= p.cost)) return true;
    return false;
  }

  getPatronBlessingCost() {
    return PATRON_BLESSING.costForLevel(this.patronBlessings || 0);
  }

  getPatronBlessingBonus() {
    const lv = Math.max(0, Math.floor(Number(this.patronBlessings) || 0));
    return {
      level: lv,
      passivePct: lv * PATRON_BLESSING.passivePerLevel,
      rankXpPct: lv * PATRON_BLESSING.rankXpPerLevel,
    };
  }

  buyPatronBlessing() {
    if (!this.hasAscension(1)) {
      this.notify('Sblocca prima l’Ascensione del Patron (🔱 I)!', 'error');
      return { ok: false, message: 'Richiede Ascensione 🔱 I.' };
    }
    const cost = this.getPatronBlessingCost();
    if ((this.patronPoints || 0) < cost) {
      this.notify(`Servono ${cost} 🪙 Punti Patron per la ${PATRON_BLESSING.name}!`, 'error');
      return { ok: false, message: 'Punti Patron insufficienti.' };
    }
    this.patronPoints -= cost;
    this.patronBlessings = (this.patronBlessings || 0) + 1;
    const b = this.getPatronBlessingBonus();
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      `${PATRON_BLESSING.icon} ${PATRON_BLESSING.name} Lv.${b.level}! (+${b.passivePct}% bonus permanente fuori cap · +${b.rankXpPct}% partite di rank)`,
      'win'
    );
    return { ok: true, level: b.level };
  }

  buyPatronTalent(talentId) {
    const talent = getPatronTalentById(talentId);
    if (!talent) return { ok: false, message: 'Talento non trovato.' };
    if (this.hasPatronTalent(talentId)) return { ok: false, message: 'Talento già sbloccato!' };
    if ((this.patronPoints || 0) < talent.cost) {
      this.notify(`Servono ${talent.cost} 🪙 Punti Patron per "${talent.name}"!`, 'error');
      return { ok: false, message: 'Punti Patron insufficienti.' };
    }
    this.patronPoints -= talent.cost;
    this.patronTalents.push(talentId);
    if (talentId === 'tax_exempt') {
      this.bills.gamingDue = 0;
      this.bills.jeepDue = 0;
      this.bills.scamDue = 0;
    }
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`🌳 Talento Permanente Sbloccato: ${talent.icon} ${talent.name}!`, 'win');
    return { ok: true };
  }

  setHouseTheme(themeId) {
    const theme = getHouseThemeById(themeId);
    if (!theme) return { ok: false, message: 'Tema non valido.' };
    if ((this.ascensionLevel || 0) < theme.minAscension) {
      this.notify(`Serve Ascensione 🔱 ${toRoman(theme.minAscension)} per il tema "${theme.name}"!`, 'error');
      return { ok: false, message: 'Ascensione insufficiente.' };
    }
    this.houseTheme = theme.id;
    this._saveLocal();
    this._emit('sound', 'click');
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this.notify(`🏛️ Tema 3D della Casa cambiato in: ${theme.icon} ${theme.name}!`, 'win');
    return { ok: true };
  }

  buyPatronMegaItem(itemId) {
    if (!this.hasAscension(1)) {
      this.notify(`Sblocca prima l’Ascensione del Patron (Prestigio ${ASCENSION_MIN_PRESTIGE}+)!`, 'error');
      return { ok: false, message: 'Richiede Ascensione 🔱 I.' };
    }
    const item = getPatronMegaItemById(itemId);
    if (!item) return { ok: false, message: 'Oggetto non trovato.' };
    if (this.hasPatronPurchase(itemId)) return { ok: false, message: 'Già acquistato!' };
    const trial = getPatronTrialForItem(itemId, this);
    const trialSt = trial && this.getPatronTrialStatuses().find((t) => t.id === trial.id);
    if (trialSt && !trialSt.allMet) {
      this.notify(`${trial.icon} Completa prima ${trial.name}!`, 'error');
      return { ok: false, message: 'Prova del Patron non completata.' };
    }
    const price = trialSt ? trialSt.price : this.getScaledPrice(item.price);
    if (!this.canAfford(price)) {
      this.notify(`Servono ${formatNum(price)} € per ${item.name}!`, 'error');
      return { ok: false, message: 'Fondi insufficienti.' };
    }
    this.money -= price;
    this.patronPurchases.push(itemId);
    this.patronPoints = (this.patronPoints || 0) + 1;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      trial
        ? `${trial.icon} ${trial.name} COMPLETATA! ${item.icon} ${item.name} è tuo · +1 🪙 Punto Patron · ${trial.perk}`
        : `${item.icon} ${item.name} ACQUISTATO! (+${item.bonusPct}% permanente!)`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  triggerAscension(selectedPacts = []) {
    if (!this.canAscend()) {
      const msg =
        (this.prestigeStars || 0) < ASCENSION_MIN_PRESTIGE
          ? `Serve almeno Prestigio ${ASCENSION_MIN_PRESTIGE} per attivare l’Ascensione del Patron!`
          : 'Completa prima tutte e 4 le Prove del Patron per salire al grado di Ascensione successivo!';
      return { ok: false, message: msg };
    }
    const nextAsc = (this.ascensionLevel || 0) + 1;
    const rank = getAscensionRank(nextAsc);
    const cardTotalBefore = this.getCardPrestigeTotal();
    const completedPactsBonus = (this.activePacts || []).reduce(
      (sum, pid) => sum + (getPolpoPactById(pid)?.extraPatronPoints || 0) * 2,
      0
    );
    // 5 Ascensioni (v5.38.0): ogni grado vale due dei vecchi, quindi punti doppi.
    const earnedPoints = 4 + completedPactsBonus + Math.max(0, Math.round(this.getLegendBonus('ascPts')));
    const validNewPacts = Array.isArray(selectedPacts)
      ? [...new Set(selectedPacts.filter((id) => Boolean(getPolpoPactById(id))))]
      : [];
    const nextTheme =
      nextAsc === 1 ? 'gold_marble' : nextAsc === 2 ? 'cyber_versilia' : this.houseTheme || 'gold_marble';
    const nextEconMult = getAscensionEconomyMultiplier(nextAsc);
    const startCash = Math.round(1500 * nextEconMult * (1 + (this.getDejaValue?.('salvadanaio') || 0) / 100));

    this._logProgress('ascension', { to: nextAsc });
    const kept = {
      ascensionLevel: nextAsc,
      patronPoints: (this.patronPoints || 0) + earnedPoints,
      patronTalents: [...(this.patronTalents || [])],
      patronBlessings: this.patronBlessings || 0,
      constellation: this.constellation,
      grandMaster: this.grandMaster,
      empire: this.empire,
      rebellion: this.rebellion,
      spa: this.spa,
      moon: this.moon,
      dream: this.dream, // 🌅 Il Risveglio (v6.9.0)
      activePacts: validNewPacts,
      houseTheme: nextTheme,
      patronPurchases: [],
      trialDraw: this.trialDraw ? { ...this.trialDraw, asc: -1, prev: [this.trialDraw.a, this.trialDraw.b] } : null,
      legend: this._nextLegend({ forAscension: nextAsc }),
      maffucci: this.maffucci,
      capo: this._capoForNewRun(),
      life: this._lifeForNewRun(),
      daily: this.daily,
      guide: this.guide,
      mailRead: [...(this.mailRead || [])],
      progressLog: [...(this.progressLog || [])],
      radioBlockedTracks: [...(this.radioBlockedTracks || [])],
      radioExtendedTracks: [...(this.radioExtendedTracks || [])],
      ascStats: {},
      prestigeStars: 0,
      money: startCash,
      hasSpeedShoes: true,
      hasRadio: Boolean(this.hasRadio),
      hasWardrobe: Boolean(this.hasWardrobe),
      maffucciCardLastUsedDay: 0,
      discoveredDishes: [...this.discoveredDishes],
      claimedRecipeMilestones: [],
      cardCollection: { ...this.cardCollection },
      cardSetsSeen: [...this.cardSetsSeen],
      achievements: [...this.achievements],
      vipTitles: [...this.vipTitles],
      activeVipTitle: this.activeVipTitle,
      personalRecords: { ...this.personalRecords },
      gameRankXp: { ...(this.gameRankXp || {}) },
      storyVersion: STORY_VERSION,
      progressionVersion: PROGRESSION_VERSION,
      economyVersion: ECONOMY_VERSION,
      storyStats: { dishesAtStart: this.discoveredDishes.length, plays: {} },
      npcXp: { ...this.npcXp }, // v5.73.0: gli NPC non si azzerano con l'Ascensione
      isoWeekId: this.isoWeekId,
      isoWeekProfit: this.isoWeekProfit,
      playtimeSeconds: Math.floor(this.playtimeSeconds || 0),
      winStreak: this.winStreak || 0,
      courtVisits: this.courtVisits || 0,
      bestWinStreak: this.bestWinStreak || 0,
      avatarOwned: [...(this.avatarOwned || [])],
      avatarEquipped: { ...(this.avatarEquipped || DEFAULT_AVATAR_EQUIPPED) },
    };
    this._applySaveObject(kept, true);
    if (this.getDejaLevel?.('chiavi')) this.scooterOwned = true; // 💭 Chiavi nel cassetto (v6.10.0)
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('unlocksChanged');
    this.notify(
      `🔱 ASCENSIONE ${toRoman(nextAsc)} — ${rank?.title || 'PATRON'}! +${earnedPoints} 🪙 Punti Patron · Economia ×${nextEconMult} · Cap bonus ${this.getMaxPassiveBonusPct()}%!`,
      'win'
    );
    this._checkAchievements();
    this._notifyLegendPending();
    this._announceNewCardSets(cardTotalBefore);
    this._ensureMythicRelics(); // v5.98.0: la Mitica dell'Epoca appena chiusa
    const epoch = getEpochFor(nextAsc);
    if (epoch && typeof setTimeout === 'function') {
      const rules = epoch.rules.map((id) => `${EPOCH_RULES[id].icon} ${EPOCH_RULES[id].text}`).join(' ');
      setTimeout(() => this.notify(`${epoch.icon} Comincia ${epoch.name}! Regola del grado: ${rules} Premi: ${epoch.rewards.join(', ')}.`, 'info'), 1500);
    }
    return { ok: true, ascensionLevel: nextAsc, earnedPoints, rank };
  }

  getScaledPrice(basePrice) {
    const base = Number(basePrice) || 0;
    if (base <= 0) return 0;
    return Math.round(base * this.getPrestigeEconomyMultiplier());
  }

  getMealBetPresets() {
    const mult = this.getPrestigeEconomyMultiplier();
    return BASE_MEAL_STAKES.map((v) => Math.round(v * mult));
  }

  getMaxMealBet() {
    const presets = this.getMealBetPresets();
    return presets[presets.length - 1] || MAX_MEAL_BET;
  }

  getGameBetPresets() {
    return this.getMealBetPresets();
  }

  getMaxGameBet() {
    return this.getMaxMealBet();
  }

  resolveDefaultStake(presets = this.getGameBetPresets(), savedStake = null) {
    const money = Math.max(0, Math.floor(Number(this.money) || 0));
    if (money <= 0) return 0;
    const saved = Math.round(Number(savedStake) || 0);
    if (saved > 0 && presets.includes(saved) && money >= saved) {
      return saved;
    }
    const maxAffordable = [...presets].reverse().find((v) => money >= v);
    return maxAffordable ?? money;
  }

  setLastMealStake(amount) {
    const num = Math.round(Number(amount) || 0);
    if (num <= 0) return;
    if (this.lastMealStake !== num) {
      this.lastMealStake = num;
      this._saveLocal();
    }
  }

  getTechPrice(basePrice) {
    const scaled = this.getScaledPrice(basePrice);
    const isBlackFriday = this.calendarEvent?.id === 'black_friday_tech';
    return isBlackFriday ? Math.max(10, Math.round(scaled * 0.7)) : scaled;
  }

  isFlowActive() {
    return (this.todayFlags?.activityCategories?.length || 0) >= 3;
  }

  recordActivityCategory(cat) {
    if (!cat || !this.todayFlags) return;
    if (!Array.isArray(this.todayFlags.activityCategories)) {
      this.todayFlags.activityCategories = [];
    }
    if (!this.todayFlags.activityCategories.includes(cat)) {
      this.todayFlags.activityCategories.push(cat);
      if (this.todayFlags.activityCategories.length >= 3 && !this.todayFlags.flowNotified) {
        this.todayFlags.flowNotified = true;
        this._emit('sound', 'win');
        this.notify('🔥 FLOW DEL BERÒ ATTIVO! Hai variato 3 attività: +15% su tutti i guadagni oggi!', 'win');
      }
    }
  }

  // === AFFINITÀ NPC & SOSPETTO DEL BABBO ===

  getNpcLevel(npcId) {
    const profile = NPC_PROFILES.find((p) => p.id === npcId);
    const step = profile?.xpPerLevel || 100;
    const xp = this.npcXp?.[npcId] || 0;
    return Math.min(5, 1 + Math.floor(xp / step));
  }

  getNpcProgress(npcId) {
    const profile = NPC_PROFILES.find((p) => p.id === npcId);
    const step = profile?.xpPerLevel || 100;
    const xp = this.npcXp?.[npcId] || 0;
    const level = Math.min(5, 1 + Math.floor(xp / step));
    const intoLevel = level >= 5 ? step : xp % step;
    return { level, xp, intoLevel, needed: step, pct: Math.round((intoLevel / step) * 100) };
  }

  addNpcXp(npcId, amount) {
    if (!this.npcXp || !(npcId in this.npcXp) || amount <= 0) return;
    const mult = Math.max(0.2, 1 + this.getLegendBonus('npcXp') / 100);
    const gained = Math.max(1, Math.round(amount * mult));
    const prevLv = this.getNpcLevel(npcId);
    const before = this.getNpcProgress(npcId);
    this.npcXp[npcId] = Math.min(5000, (this.npcXp[npcId] || 0) + gained);
    const nextLv = this.getNpcLevel(npcId);
    // v5.61.0: barra dell'esperienza animata (NpcXpToast), solo finché c'è un livello da prendere
    if (prevLv < 5) this._emit('npcXp', { npcId, amount: gained, before, after: this.getNpcProgress(npcId), levelUp: nextLv > prevLv });
    if (nextLv > prevLv) {
      const p = NPC_PROFILES.find((n) => n.id === npcId);
      const unlockedPerk = p?.perks?.find((pk) => pk.lv === nextLv);
      this._emit('sound', 'rankUp');
      this.notify(
        `${p?.icon || '🤝'} Affinità con ${p?.name || npcId} salita al Lv.${nextLv}!${unlockedPerk ? ` Perk: ${unlockedPerk.text}` : ''}`,
        'win'
      );
    }
  }

  // === SOSPETTO DEL CAPO DELLA SERRA (v5.61.0) ===

  /** Il Sospetto conta solo finché lavori per il Capo (da Capo c'è quello del Consiglio). */
  hasBossSuspicion() {
    return !this.isCapoActive?.();
  }

  adjustBossSuspicion(delta) {
    if (!this.hasBossSuspicion() || !delta) return 0;
    if (delta > 0) {
      const serraPct = this.getCardBonus('serra') || 0;
      const calmPct = Math.min(50, Math.max(0, this.getLegendBonus('bossCalm') || 0));
      const totalRed = Math.min(75, serraPct + calmPct);
      if (totalRed > 0) delta = Math.max(1, Math.round(delta * (1 - totalRed / 100)));
      const mad = this._dreamRule?.('sospetto'); // 🌀 Sospetto a mille (v6.11.0)
      if (mad) delta = Math.round(delta * mad.suspicionMult);
    }
    const before = this.bossSuspicion ?? BOSS_SUSPICION.start;
    this.bossSuspicion = Math.max(0, Math.min(BOSS_SUSPICION.max, before + delta));
    return this.bossSuspicion - before;
  }

  /** Al massimo: niente Giaguaro né ferie al mattino, niente vacanze, finché non lavori un giorno. */
  isBossSuspicionMax() {
    return this.hasBossSuspicion() && (this.bossSuspicion ?? 0) >= BOSS_SUSPICION.max;
  }

  /** Giaguari di fila fino a ieri (si azzera con qualunque giorno senza Giaguaro). */
  getGiaguaroStreak() {
    return this.lastGiaguaroDay === this.dayNumber - 1 || this.lastGiaguaroDay === this.dayNumber ? this.giaguaroStreak || 0 : 0;
  }

  /** Quanto salirebbe il Sospetto con la prossima Mossa del Giaguaro. */
  getNextGiaguaroSuspicion() {
    const streak = this.lastGiaguaroDay === this.dayNumber ? Math.max(0, (this.giaguaroStreak || 1) - 1) : this.getGiaguaroStreak();
    return BOSS_SUSPICION.giaguaro + BOSS_SUSPICION.streakStep * streak;
  }

  getBossSuspicionStatus() {
    if (!this.hasBossSuspicion()) return null;
    const value = this.bossSuspicion ?? BOSS_SUSPICION.start;
    return {
      value,
      max: BOSS_SUSPICION.max,
      pct: Math.round((value / BOSS_SUSPICION.max) * 100),
      maxed: value >= BOSS_SUSPICION.max,
      warn: value >= BOSS_SUSPICION.warnAt,
      streak: this.getGiaguaroStreak(),
      nextGiaguaro: this.getNextGiaguaroSuspicion(),
    };
  }

  /** Testo da aggiungere ai messaggi della Carta del Maffucci. */
  _bossSuspicionNote(added) {
    if (!added) return '';
    return ` Il Capo della Serra ha visto l'estratto conto (+${added} Sospetto → ${this.bossSuspicion}/${BOSS_SUSPICION.max}).`;
  }

  /** Mossa del Giaguaro con il Sospetto al massimo: il Capo chiama e si va in serra. */
  failGiaguaroForBoss() {
    if (!this.isBossSuspicionMax()) return { ok: false };
    this.todayFlags.bossForcedWork = true;
    this._emit('sound', 'alarm');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** Un giorno di lavoro (turno in serra, anche se finisce in infortunio o malattia). */
  _bossWorkDay(outcome) {
    this.adjustBossSuspicion(outcome === 'fake_caught' ? BOSS_SUSPICION.fakeCaught : BOSS_SUSPICION.work);
    this.giaguaroStreak = 0;
    if (this.todayFlags) this.todayFlags.bossForcedWork = false;
  }

  /** Un giorno di vacanza mancato al lavoro: usa un giorno di ferie se c'è, sennò sale il Sospetto. */
  _bossVacationDay() {
    if (!this.hasBossSuspicion() || this.isOnMedicalLeave?.()) return { ferie: 0, added: 0 };
    if (getWeekdayIndex(this.dayNumber) > 4) return { ferie: 0, added: 0 };
    if ((this.vacationDays || 0) >= 1) {
      this.vacationDays = Math.max(0, Math.round((this.vacationDays - 1) * 100) / 100);
      return { ferie: 1, added: 0 };
    }
    return { ferie: 0, added: this.adjustBossSuspicion(BOSS_SUSPICION.vacationDay) };
  }

  // === CAPITOLI DI VITA & PRESTIGIO ===

  getChapterStatuses() {
    const { chapters } = this.getStoryInfo();
    return chapters.map((ch, idx) => {
      const prevClaimed = idx === 0 || this.claimedChapters.includes(chapters[idx - 1].id);
      const reqs = ch.reqs.map((r) => ({
        key: r.key,
        hint: (typeof r.hint === 'function' ? r.hint(this) : '') || questHintFor(r.key)?.hint || '',
        place: questPlaceFor(r.key),
        label: typeof r.label === 'function' ? r.label(this) : r.label,
        progress: typeof r.progress === 'function' ? r.progress(this) : '',
        done: Boolean(r.check(this)),
      }));
      const allMet = reqs.every((r) => r.done);
      const claimed = this.claimedChapters.includes(ch.id);
      return {
        ...ch,
        rewardEuro: Math.round(
          this.getScaledPrice(ch.rewardEuro || 0) *
            (this.hasPatronPurchase('versilia_crown') ? 2.5 : this.hasPatronPurchase('versilia_keys') ? 2 : 1) *
            Math.max(0.1, 1 + this.getLegendBonus('chapter') / 100)
        ),
        reqs,
        allMet,
        claimed,
        claimable: !claimed && prevClaimed && allMet,
        locked: !prevClaimed,
      };
    });
  }

  /**
   * Da 10 a 5 Prestigi/Ascensioni/Atti (v5.38.0). Ogni nuovo Atto unisce due Atti vecchi:
   * il Prestigio diventa la metà per difetto, così si resta nell'Atto unito che si stava già
   * giocando. Nella seconda metà (vecchio Prestigio dispari) i capitoli fatti restano; nella
   * prima metà se ne tiene la metà. L'Ascensione diventa la metà per eccesso (il grado k vale
   * il vecchio 2k − 1). Soldi, Talenti, Punti, Reliquie, Rank e Ricettario non cambiano.
   */
  /**
   * v5.95.0: squish dei soldi. Le cifre salvate con la curva vecchia (×6–15 a grado) passano alla
   * nuova (×2 a grado) moltiplicandole per nuova/vecchia al grado e Prestigio del salvataggio:
   * quello che potevi comprare lo compri ancora. Il prezzo del PolpoCoin non dipende dal grado.
   */
  _migrateEconomy(saved) {
    const from = Number(saved?.economyVersion) || 1;
    this.economyVersion = ECONOMY_VERSION;
    if (!saved || from >= ECONOMY_VERSION) return;
    const a = this.ascensionLevel || 0;
    const p = this.prestigeStars || 0;
    const f = economyMultiplier(a, p) / legacyEconomyMultiplier(a, p);
    if (!(f > 0) || Math.abs(f - 1) < 1e-9) return;
    const sc = (v) => (Number.isFinite(Number(v)) ? Math.round(Number(v) * f) : v);
    this.money = sc(this.money);
    this.totalWon = sc(this.totalWon);
    for (const k of ['gamingDue', 'jeepDue', 'inpsFineDue', 'scamDue']) if (this.bills) this.bills[k] = sc(this.bills[k]);
    // solo una Jeep comprata: senza Jeep dailyRate è la cifra base del catalogo
    if (this.jeep?.owned) for (const k of ['paidAmount', 'totalCost', 'dailyRate']) this.jeep[k] = sc(this.jeep[k]);
    if (this.schedina && typeof this.schedina === 'object') for (const k of ['stake', 'payout']) if (k in this.schedina) this.schedina[k] = sc(this.schedina[k]);
    this.lastMealStake = Math.max(1, sc(this.lastMealStake) || 1);
    this.isoWeekProfit = sc(this.isoWeekProfit);
    if (this.todayFlags) for (const k of ['dayStartMoney', 'montyLoss']) if (Number.isFinite(this.todayFlags[k])) this.todayFlags[k] = sc(this.todayFlags[k]);
    for (const [game, rec] of Object.entries(this.personalRecords || {})) {
      if (rec && getRecordGameMeta(game)?.unit === '€') rec.score = Math.max(1, sc(rec.score));
    }
    for (const row of Object.values(this.ledger || {})) {
      if (row && typeof row === 'object') {
        row.spent = sc(row.spent);
        row.won = sc(row.won);
      }
    }
    for (const mp of Object.values(this.mealProgress || {})) {
      if (mp && typeof mp === 'object') for (const k of ['bet', 'payout']) if (Number.isFinite(mp[k])) mp[k] = sc(mp[k]);
    }
    for (const h of this.netWorthHistory || []) if (h && Number.isFinite(h.money)) h.money = sc(h.money);
    if (this.life?.tvQuiz && Number.isFinite(this.life.tvQuiz.won)) this.life.tvQuiz.won = sc(this.life.tvQuiz.won);
    if (this.life?.juve && Number.isFinite(this.life.juve.lastDividend)) this.life.juve.lastDividend = sc(this.life.juve.lastDividend);
    const c = this.capo;
    if (c?.lastWeek && Number.isFinite(c.lastWeek.profit)) c.lastWeek.profit = sc(c.lastWeek.profit);
    for (const w of c?.weekHistory || []) if (Number.isFinite(w.profit)) w.profit = sc(w.profit);
    this._economySquished = f;
    if (f < 0.999 && typeof setTimeout === 'function') {
      setTimeout(() => this.notify('💶 Cifre più leggere: dal grado 🔱 I in su prezzi, premi e puntate ora raddoppiano a ogni Ascensione invece di esplodere. Saldo, bollette e Record sono stati convertiti nelle stesse proporzioni: puoi comprare esattamente quello di prima.', 'info'), 4500);
    }
  }

  _migrateToFiveActs() {
    const oldP = this.prestigeStars || 0;
    const oldA = this.ascensionLevel || 0;
    const secondHalf = oldP % 2 === 1;
    this.prestigeStars = Math.floor(oldP / 2);
    this.ascensionLevel = Math.ceil(oldA / 2);
    if (!secondHalf) {
      const done = ['cap2', 'cap3', 'cap4', 'cap5'].filter((id) => this.claimedChapters.includes(id)).length;
      const keep = Math.floor(done / 2);
      this.claimedChapters = ['cap1', ...['cap2', 'cap3', 'cap4', 'cap5'].slice(0, keep)];
    }
    this._migratedFrom = { prestige: oldP, ascension: oldA };
  }

  /**
   * Missioni agili (v5.37.0): true se il capitolo in corso (o una Prova del Patron non ancora
   * chiusa) ha da fare un requisito con una di queste chiavi. Serve ad alzare la probabilità
   * degli eventi a fortuna solo quando servono per andare avanti.
   */
  questNeeds(...keys) {
    const want = new Set(keys);
    const quest = this.getNextChapterQuest();
    if (quest.type === 'chapter' && quest.reqs.some((r) => !r.done && want.has(r.key))) return true;
    if ((this.ascensionLevel || 0) >= 1) {
      for (const t of patronTrialsFor(this)) {
        if (this.hasPatronPurchase(t.itemId)) continue;
        if (t.reqs.some((r) => want.has(r.key) && !r.check(this))) return true;
      }
    }
    const emp = this.getEmpireCurrentAcquisition?.(); // v5.118.0: capitolo in corso dell'Impero
    if (emp && !this.isEmpireAcquired(emp.id) && this.getEmpireAcquisitionStatus(emp.id).reqs.some((r) => !r.done && want.has(r.key))) return true;
    return false;
  }

  /** Probabilità che la Friggitora "cambi idea" e cucini il piatto scelto (solo con la missione). */
  getMealQuestLuck() {
    if (this.questNeeds('story_triplete', 'asc_triplete', 'emp_triplete')) return 0.6;
    if (this.questNeeds('meal_wins', 'asc_mealWin', 'emp_mealWin')) return 0.35;
    return 0;
  }

  /**
   * Missioni da mostrare in cima a un gioco (v5.40.0): requisiti ancora da fare del capitolo in
   * corso e delle Prove del Patron aperte che si fanno giocando qui (partite a questo gioco,
   * Rank in più giochi, giochi diversi provati).
   */
  getGameQuestLines(game) {
    const fits = (key) => key === `plays_${game}` || key === `asc_p_${game}` || key?.startsWith('ranks_') || key?.startsWith('tried_');
    const lines = [];
    const quest = this.getNextChapterQuest();
    if (quest.type === 'chapter') {
      for (const r of quest.reqs) if (!r.done && fits(r.key)) lines.push({ source: `Cap.${quest.chapter.num}`, label: r.label, progress: r.progress });
    }
    if ((this.ascensionLevel || 0) >= 1) {
      for (const t of this.getPatronTrialStatuses()) {
        if (t.done) continue;
        for (const r of t.reqs) if (!r.done && fits(r.key)) lines.push({ source: t.name || 'Prova del Patron', label: r.label, progress: r.progress });
      }
    }
    return lines;
  }

  /** Pulsanti da evidenziare (⭐) per i requisiti mancanti del capitolo in corso. */
  getQuestTargets() {
    const quest = this.getNextChapterQuest();
    const out = new Set();
    if (quest.type !== 'chapter') return out;
    for (const r of quest.reqs) {
      if (r.done) continue;
      for (const t of questHintFor(r.key)?.targets || []) out.add(t);
    }
    return out;
  }

  getNextChapterQuest() {
    const statuses = this.getChapterStatuses();
    const next = statuses.find((c) => !c.claimed);
    if (next) {
      return {
        type: 'chapter',
        chapter: next,
        reqs: next.reqs,
      };
    }
    const nextPrestige = (this.prestigeStars || 0) + 1;
    const nextTier = getPrestigeTierByStars(nextPrestige);
    return {
      type: 'prestige',
      nextPrestige,
      nextTier,
      unlocksMaffucci: (this.prestigeStars || 0) === 0,
    };
  }

  hasMaffucciCard() {
    return this.hasPrestige(1);
  }

  getMaffucciCooldownDays() {
    return this.hasPrestige(4) ? 1 : MAFFUCCI_COOLDOWN_DAYS;
  }

  getMaffucciCooldownLeft() {
    if (!this.hasMaffucciCard()) return 0;
    if (!this.maffucciCardLastUsedDay || this.maffucciCardLastUsedDay <= 0) return 0;
    return Math.max(0, this.getMaffucciCooldownDays() - (this.dayNumber - this.maffucciCardLastUsedDay));
  }

  canUseMaffucciCard() {
    return this.hasMaffucciCard() && this.getMaffucciCooldownLeft() === 0;
  }

  useMaffucciCardForFuel(source = 'garage') {
    if (!this.hasMaffucciCard()) {
      return { ok: false, message: 'Sblocca Prestigio 1 per ottenere la Carta del Maffucci!' };
    }
    const cd = this.getMaffucciCooldownLeft();
    if (cd > 0) {
      return {
        ok: false,
        message: `💳 Carta del Maffucci in raffreddamento! Riprova tra ${cd} ${cd === 1 ? 'giorno' : 'giorni'} per non farti sgamare subito dal Babbo.`,
      };
    }
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isHouseboundByCrash()) {
      const msg = '🚑 Non puoi uscire a fare benzina durante il mese di infortunio col Liberty 150S!';
      this.notify(msg, 'error');
      return { ok: false, message: msg };
    }
    if (source === 'garage') {
      if (!this.jeep.owned) return { ok: false, message: 'Nessuna Jeep in garage.' };
      if (this.isJeepAtMechanic()) {
        return { ok: false, message: `La Jeep è dal meccanico (${this.jeep.mechanicDaysLeft}g rimasti)!` };
      }
    } else if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! L'IP è chiusa, vai a letto!` };
    }
    if (this.todayFlags.jeepWashedToday) {
      return { ok: false, message: 'Hai già fatto il pieno oggi!' };
    }

    this.maffucciCardLastUsedDay = this.dayNumber;
    this.todayFlags.jeepWashedToday = true;
    this.todayFlags.dailyBonusPct += 8;
    // v5.80.1: lavare la Jeep in Garage con la Carta del Maffucci conta anche per la missione 'wash'!
    if (source === 'garage') this.trackStory('wash');
    const bossAdded = this.adjustBossSuspicion(MAFFUCCI_DAD_SUSPICION_DELTA);
    this.markGameplayAction();
    if (source === 'q8') {
      this.addNpcXp('marika', 18);
      this.advanceClock(15);
    }

    this._saveLocal();
    this._emit('sound', 'win');
    this._emit('stateChange');
    const msg = `💳 Pieno di benzina pagato con la Carta del Maffucci (0 €)! +8% morale oggi.${this._bossSuspicionNote(bossAdded)}`;
    this.notify(msg, 'win');
    return { ok: true, message: msg, bossSuspicion: this.bossSuspicion };
  }

  /** Oggi la Carta del Maffucci si può usare in qualche modo (pieno all'IP o in garage, rate Jeep)? Il raffreddamento non conta. */
  _maffucciUsableToday() {
    if (!this.hasMaffucciCard()) return false;
    const housebound = this.isHouseboundByCrash();
    const jeepReady = this.jeep.owned && !this.isJeepAtMechanic();
    const ipOk = !housebound && (jeepReady || Boolean(this.scooterOwned));
    const garageOk = !housebound && jeepReady;
    const rateOk = this.jeep.owned && this.getJeepRemainingDebt() > 0;
    return ipOk || garageOk || rateOk;
  }

  /** Evento di oggi "Paga la benzina a tutta la famiglia" (o null). */
  getFamilyFuel() {
    const ff = this.todayFlags?.familyFuel;
    return ff && ff.day === this.dayNumber ? ff : null;
  }

  /**
   * Missione "Usa la Carta del Maffucci": la famiglia chiede la benzina se oggi la Carta non si può
   * usare in nessun modo, e in ogni caso almeno un giorno ogni 3 (v5.31.1). Un parente per ogni uso mancante, più 2-3 in più.
   */
  // === IL MAFFUCCI (v5.35.0, contenuto DEV) ===
  // Arco dopo l'Ascensione V: chiamata del Capo della Serra, viaggio in serra, 5 capitoli fino a
  // diventare Capo della Serra. Finché è in sviluppo serve il flag dev (devMode, dal server).

  _sanitizeMaffucci(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const map = (m) => {
      const out = {};
      if (m && typeof m === 'object') for (const [k, v] of Object.entries(m)) if (v) out[String(k).slice(0, 24)] = v === true ? true : Number(v) || true;
      return out;
    };
    return {
      devSim: Boolean(src.devSim),
      callSeen: Boolean(src.callSeen),
      chapter: Math.max(1, Math.min(MAFFUCCI_CHAPTERS.length + 1, Math.floor(Number(src.chapter) || 1))),
      arrived: Math.max(0, Math.floor(Number(src.arrived) || 0)),
      tasksDone: map(src.tasksDone),
      taskDay: map(src.taskDay),
      talked: map(src.talked),
      info: map(src.info),
      reception: Math.max(0, Math.floor(Number(src.reception) || 0)),
      council: Math.max(0, Math.floor(Number(src.council) || 0)),
      isCapo: Boolean(src.isCapo),
    };
  }

  /**
   * Livello della cucina 3D (v5.44.0): solo il Prestigio (max 5). A ogni Ascensione riparte da 0.
   * Il pannello Dev può simularne una con devKitchenPrestige (non salvato).
   */
  getKitchenPrestigeLevel() {
    if (Number.isFinite(this.devKitchenPrestige)) return Math.max(0, Math.min(5, this.devKitchenPrestige));
    return Math.max(0, Math.min(5, this.prestigeStars || 0));
  }

  /** Flag dev del server (non salvato): lo imposta main.js da CloudSync. */
  setDevMode(on) {
    const next = Boolean(on);
    if (this.devMode === next) return;
    this.devMode = next;
    this._emit('stateChange');
  }

  isMaffucciArcOpen() {
    // v5.50.0: aperto a tutti dall'Ascensione V (devSim resta solo per chi ha il flag dev).
    const m = this.maffucci || this._sanitizeMaffucci(null);
    const minAsc = this.getDejaValue?.('serra') || MAFFUCCI_MIN_ASCENSION; // 💭 La serra la conosco (v6.10.0)
    return (this.ascensionLevel || 0) >= minAsc || Boolean(this.devMode && m.devSim);
  }

  shouldShowMaffucciCall() {
    return this.isMaffucciArcOpen() && !this.maffucci.callSeen && this.dayPhase !== DayPhase.MORNING;
  }

  markMaffucciCallSeen() {
    if (!this.maffucci.callSeen) {
      this.maffucci.callSeen = true;
      this._saveLocal();
      this._emit('stateChange');
    }
  }

  getMaffucciProgress() {
    const m = this.maffucci;
    return {
      arrived: m.arrived,
      tasks: Object.keys(m.tasksDone).length,
      talks: Object.keys(m.talked).length,
      info: Object.keys(m.info).length,
      reception: m.reception,
      council: m.council,
    };
  }

  /** Capitolo in corso con i requisiti e il loro avanzamento (null se l'arco non è aperto). */
  getMaffucciStatus() {
    if (!this.isMaffucciArcOpen()) return null;
    const m = this.maffucci;
    const prog = this.getMaffucciProgress();
    const ch = getMaffucciChapter(m.chapter);
    const reqs = ch
      ? ch.reqs.map((r) => {
          const have = Math.min(r.need, prog[r.key] || 0);
          return { ...r, label: r.label.replace('{n}', r.need), have, done: have >= r.need, progress: `${have}/${r.need}` };
        })
      : [];
    return {
      chapter: m.chapter,
      total: MAFFUCCI_CHAPTERS.length,
      data: ch,
      reqs,
      isCapo: m.isCapo,
      done: m.chapter > MAFFUCCI_CHAPTERS.length,
      atMaffucci: Boolean(this.atMaffucci),
    };
  }

  _checkMaffucciChapter() {
    let advanced = false;
    for (let guard = 0; guard < MAFFUCCI_CHAPTERS.length; guard += 1) {
      const st = this.getMaffucciStatus();
      if (!st || st.done || !st.reqs.every((r) => r.done)) break;
      const ch = st.data;
      const reward = this.getScaledPrice(ch.rewardEuro);
      this.money += reward;
      this.totalWon += reward;
      this.maffucci.chapter += 1;
      if (ch.num === MAFFUCCI_CHAPTERS.length) {
        this.maffucci.isCapo = true;
        this.ascStats = this.ascStats || {};
        this.ascStats.capoBecame = (Number(this.ascStats.capoBecame) || 0) + 1;
        this._logProgress('capo');
      }
      advanced = true;
      this._emit('chipsChange', { chips: this.money, delta: reward });
      this._emit('sound', 'missionPassed');
      this._emit('confetti');
      this._emit('maffucciChapter', { num: ch.num, reward, isCapo: this.maffucci.isCapo });
      if (this.maffucci.isCapo) setTimeout(() => this._maybeRl2Invite(), 2500);
      this.notify(`🌱 Maffucci · Capitolo ${ch.num} completato: ${ch.icon} ${ch.name} (+${formatNum(reward)} €)!`, 'win');
    }
    if (advanced) {
      this._saveLocal();
      this._emit('stateChange');
    }
    return advanced;
  }

  getMaffucciVehicles() {
    const out = [];
    if (this.scooterOwned) out.push('scooter');
    if (this.jeep?.owned && !this.isJeepAtMechanic()) out.push('jeep');
    // In prova (dev) si può andare anche senza mezzi: si prende il Liberty "di prova".
    if (!out.length && this.devMode) out.push('scooter');
    return out;
  }

  canTravelToMaffucci() {
    if (!this.isMaffucciArcOpen()) return { ok: false, message: 'Il Maffucci non ti ha ancora convocato.' };
    if (this.atMaffucci) return { ok: false, message: 'Sei già al Maffucci.' };
    if (this.dayPhase === DayPhase.MORNING) return { ok: false, message: 'Prima finisci la routine del mattino.' };
    if (this.isJuventusMatchActive?.()) return { ok: false, message: 'Gioca la Juventus: dopo la partita!' };
    if (this.currentMinutes + this.getMaffucciTravelMin() * 2 > this.getBedtimeMinutes()) {
      return { ok: false, message: 'È troppo tardi: la serra a quest’ora è chiusa.' };
    }
    if (!this.getMaffucciVehicles().length) return { ok: false, message: 'Ti serve il Liberty 150S o la Jeep Avenger.' };
    return { ok: true };
  }

  travelToMaffucci(vehicle = 'scooter') {
    const chk = this.canTravelToMaffucci();
    if (!chk.ok) return chk;
    const vehicles = this.getMaffucciVehicles();
    const v = vehicles.includes(vehicle) ? vehicle : vehicles[0];
    this.atMaffucci = true;
    this.maffucciVehicle = v;
    this.maffucci.arrived += 1;
    this.markMaffucciCallSeen();
    this.advanceClock(this.getMaffucciTravelMin());
    this._empireFuelFee?.(); // Epoca dell'IP (v5.119.0)
    this._checkMaffucciChapter();
    if (this.isCapoActive()) this._capoTrackPresence(this.currentMinutes, this.currentMinutes);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, vehicle: v };
  }

  travelHomeFromMaffucci() {
    if (!this.atMaffucci) return { ok: false };
    this.atMaffucci = false;
    this.advanceClock(this.getMaffucciTravelMin());
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  getMaffucciTaskState(id) {
    const t = MAFFUCCI_TASKS.find((x) => x.id === id);
    if (!t) return null;
    return {
      ...t,
      pay: this.getScaledPrice(t.pay),
      doneToday: Number(this.maffucci.taskDay[id]) === this.dayNumber,
      everDone: Boolean(this.maffucci.tasksDone[id]),
    };
  }

  doMaffucciTask(id) {
    const t = this.getMaffucciTaskState(id);
    if (!t || !this.atMaffucci) return { ok: false, message: 'Qui non c’è niente da fare.' };
    if (t.doneToday) return { ok: false, message: `${t.icon} L’hai già fatto oggi: torna domani.` };
    this.maffucci.taskDay[id] = this.dayNumber;
    this.maffucci.tasksDone[id] = true;
    this.money += t.pay;
    this.totalWon += t.pay;
    this.advanceClock(MAFFUCCI_TASK_MIN);
    this._emit('chipsChange', { chips: this.money, delta: t.pay });
    this._emit('sound', 'win');
    this.notify(`${t.icon} ${t.name}: fatto! +${formatNum(t.pay)} €`, 'win');
    this._checkMaffucciChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, pay: t.pay };
  }

  /** Due chiacchiere con chi lavora in serra. Dal Cap.3 chi sa qualcosa del Consiglio te lo dice. */
  talkMaffucciPerson(id) {
    const p = MAFFUCCI_PEOPLE.find((x) => x.id === id);
    if (!p) return { ok: false };
    const m = this.maffucci;
    const times = Number(m.talked[id]) || 0;
    m.talked[id] = times + 1;
    const canTellInfo = m.chapter >= 3 && p.info;
    const newInfo = canTellInfo && !m.info[id];
    if (canTellInfo) m.info[id] = true;
    let line = canTellInfo ? p.info : p.lines[times % p.lines.length];
    // Da Capo, Dudu Uno parla da Dudu Uno (v5.46.0).
    if (p.dudu && this.isCapoActive()) line = DUDU_ONE_LINES[times % DUDU_ONE_LINES.length];
    this._checkMaffucciChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, person: p, line, newInfo };
  }

  maffucciReception() {
    const m = this.maffucci;
    if (m.chapter < 4) return { ok: false, message: '"Ha un appuntamento? No? Allora torni quando la chiamano."' };
    if (!m.reception) m.reception = 1;
    this._checkMaffucciChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, message: '"Signor Berò! La stavamo aspettando. Il Consiglio è riunito: salga pure in sala."' };
  }

  maffucciCouncil() {
    const m = this.maffucci;
    if (m.chapter < 5) return { ok: false, message: 'La porta della sala è chiusa: prima passa dalla reception.' };
    if (!m.council) m.council = 1;
    this._checkMaffucciChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** DEV: come se avessi appena fatto l'Ascensione V (apre l'arco senza toccare i tuoi progressi). */
  devSimulateMaffucci() {
    if (!this.devMode) return { ok: false, message: 'Serve il flag dev.' };
    this.maffucci.devSim = true;
    this.maffucci.callSeen = false;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** DEV: soddisfa i requisiti del capitolo in corso (per provare quelli dopo). */
  devSkipMaffucciChapter() {
    if (!this.devMode || !this.isMaffucciArcOpen()) return { ok: false };
    const m = this.maffucci;
    const fill = (obj, ids, n) => ids.slice(0, n).forEach((id) => (obj[id] = obj[id] || true));
    if (m.chapter === 1) m.arrived = Math.max(1, m.arrived);
    if (m.chapter === 2) fill(m.tasksDone, MAFFUCCI_TASKS.map((t) => t.id), 4);
    if (m.chapter === 3) {
      fill(m.talked, MAFFUCCI_PEOPLE.map((p) => p.id), 6);
      fill(m.info, MAFFUCCI_PEOPLE.filter((p) => p.info).map((p) => p.id), 5);
    }
    if (m.chapter === 4) m.reception = 1;
    if (m.chapter === 5) m.council = 1;
    this._checkMaffucciChapter();
    return { ok: true };
  }

  devResetMaffucci() {
    if (!this.devMode) return { ok: false, message: 'Serve il flag dev.' };
    const keepSim = this.maffucci.devSim;
    this.maffucci = this._sanitizeMaffucci({ devSim: keepSim });
    this.atMaffucci = false;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /**
   * DEV: disattiva tutte le funzioni/simulazioni Dev attualmente attive (Ascensione V simulata,
   * Capo simulato, Corte simulata, anteprima cucina/negozio Prestigio), senza toccare i progressi veri.
   */
  devDisableAll() {
    if (!this.devMode) return { ok: false, message: 'Serve il flag dev.' };
    this.devKitchenPrestige = null;
    if (this.getCourtHost?.()?.id === 'dev-re') {
      this.setCourtHost(null);
    }
    const hadRealAsc5 = (this.ascensionLevel || 0) >= 5;
    if (this.maffucci?.devSim || !hadRealAsc5) {
      this.maffucci = this._sanitizeMaffucci({});
      this.capo = this._sanitizeCapo({});
      this.atMaffucci = false;
    } else if (this.maffucci) {
      this.maffucci.devSim = false;
    }
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('stateChange');
    return { ok: true };
  }

  // === IL CAPO CHE NON C'È (v5.46.0, DEV): la serra da Capo dopo il capitolo m5 ===
  // Produzione (quota della settimana) e Sospetto del Consiglio; i Dudu lavorano da soli,
  // il Berò si presenta il meno possibile. Progetto: docs/capo-della-serra.md.

  _sanitizeCapo(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const int = (v, d = 0) => Math.max(0, Math.floor(Number(v) || d));
    const stats = (o) => {
      const out = {};
      if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) if (Number(v)) out[String(k).slice(0, 24)] = Math.max(0, Math.floor(Number(v)));
      return out;
    };
    const taskIds = CAPO_TASKS.map((t) => t.id);
    let dudus = Array.isArray(src.dudus) ? src.dudus : [];
    dudus = dudus
      .filter((d) => d && typeof d === 'object')
      .slice(0, DUDU_MAX)
      .map((d, i) => ({
        n: i + 1,
        trait: i === 0 ? 'original' : DUDU_TRAITS[d.trait] && d.trait !== 'original' ? d.trait : HIRE_TRAITS[i % HIRE_TRAITS.length],
        task: taskIds.includes(d.task) ? d.task : taskIds[i % taskIds.length],
        look: int(d.look) % 4,
        level: Math.max(1, Math.min(DUDU_LEVELS.max, int(d.level) || 1)),
      }));
    if (!dudus.length) dudus = [{ n: 1, trait: 'original', task: 'water', look: 0 }];
    const today = src.today && typeof src.today === 'object' ? src.today : {};
    return {
      started: Boolean(src.started),
      season: Math.max(1, Math.min(CAPO_SEASONS.length, int(src.season, 1) || 1)),
      chapter: Math.max(1, int(src.chapter, 1) || 1),
      mandate: Math.max(1, int(src.mandate, 1) || 1),
      mandateDone: Boolean(src.mandateDone),
      mandateAsc: int(src.mandateAsc),
      weekQuota: int(src.weekQuota),
      weekQuotaIdx: int(src.weekQuotaIdx),
      weekStart: Math.floor(Number(src.weekStart) || 0), // può essere negativo dopo un Prestigio (v5.94.0)
      weekIndex: int(src.weekIndex),
      weekProd: int(src.weekProd),
      suspicion: Math.max(0, Math.min(100, Number.isFinite(Number(src.suspicion)) ? Number(src.suspicion) : CAPO_SUSPICION.start)),
      medals: int(src.medals),
      dudus,
      seasonStats: stats(src.seasonStats),
      stats: stats(src.stats),
      today: {
        day: int(today.day),
        office: Boolean(today.office),
        visited: Boolean(today.visited),
        hit: Boolean(today.hit),
        throne: Boolean(today.throne),
        arrivedAt: int(today.arrivedAt),
        inspector: Boolean(today.inspector),
        banquet: Boolean(today.banquet),
        garden: Boolean(today.garden),
        court: Boolean(today.court),
        signed: Boolean(today.signed),
        windowTold: Boolean(today.windowTold),
        stakeCard: Boolean(today.stakeCard),
        bankGuests: int(today.bankGuests),
        courtVisits: int(today.courtVisits),
      },
      courtOpen: Boolean(src.courtOpen),
      influence: int(src.influence), // v5.117.0: 👔 Influenza per l'Impero del Maffucci
      influenceRetro: Boolean(src.influenceRetro),
      privileges: (() => {
        const out = {};
        const o = src.privileges && typeof src.privileges === 'object' ? src.privileges : {};
        for (const p of CAPO_PRIVILEGES) if (int(o[p.id]) > 0) out[p.id] = Math.min(p.costs.length, int(o[p.id]));
        return out;
      })(),
      stampWeek: int(src.stampWeek),
      stampsUsed: int(src.stampsUsed),
      window: src.window && typeof src.window === 'object' ? { day: int(src.window.day), band: String(src.window.band || ''), from: int(src.window.from), to: int(src.window.to) } : null,
      excuses: (() => {
        const out = {};
        const e = src.excuses && typeof src.excuses === 'object' ? src.excuses : null;
        if (e) for (const [id, lv] of Object.entries(e)) if (EXCUSE_CARDS[id]) out[id] = Math.max(1, Math.min(EXCUSE_MAX_LEVEL, int(lv, 1)));
        if (!Object.keys(out).length) for (const id of EXCUSE_START_DECK) out[id] = 1;
        return out;
      })(),
      burned: Array.isArray(src.burned) ? src.burned.filter((id) => EXCUSE_CARDS[id]).slice(0, 20) : [],
      burnedNext: Array.isArray(src.burnedNext) ? src.burnedNext.filter((id) => EXCUSE_CARDS[id]).slice(0, 20) : [],
      council: (() => {
        const k = src.council;
        if (!k || typeof k !== 'object' || !Array.isArray(k.questions) || !Array.isArray(k.hand)) return null;
        const types = Object.keys(EXCUSE_TYPES);
        return {
          week: int(k.week),
          day: int(k.day),
          questions: k.questions.slice(0, 3).map((q) => ({ member: String(q?.member || ''), type: types.includes(q?.type) ? q.type : 'absence', text: String(q?.text || '').slice(0, 120), power: Math.max(1, Number(q?.power) || 5) })),
          idx: int(k.idx),
          hand: k.hand.filter((id) => EXCUSE_CARDS[id]).slice(0, EXCUSE_HAND),
          used: Array.isArray(k.used) ? k.used.filter((id) => EXCUSE_CARDS[id]) : [],
          wins: int(k.wins),
          done: Boolean(k.done),
          log: Array.isArray(k.log) ? k.log.slice(0, 3) : [],
        };
      })(),
      lastWeek: src.lastWeek && typeof src.lastWeek === 'object' ? { ...src.lastWeek } : null,
      weekHistory: Array.isArray(src.weekHistory) ? src.weekHistory.filter((w) => w && typeof w === 'object').slice(-CAPO_WEEK_HISTORY).map((w) => ({ ...w })) : [],
      nextTrait: typeof src.nextTrait === 'string' && DUDU_TRAITS[src.nextTrait] && src.nextTrait !== 'original' ? src.nextTrait : '',
    };
  }

  /** Capo della Serra attivo: arco del Maffucci aperto (dev) e capitolo m5 fatto. */
  isCapoActive() {
    return Boolean(this.isMaffucciArcOpen() && this.maffucci?.isCapo);
  }

  /** Prima volta da Capo: parte la settimana e la Primavera. */
  _ensureCapoStarted() {
    if (!this.isCapoActive()) return false;
    const c = this.capo;
    if (!c.started) {
      c.started = true;
      c.weekStart = this.dayNumber;
      c.weekIndex = 0;
      c.weekProd = 0;
      this._rollCapoWindow();
      this._saveLocal();
      this._emit('stateChange');
    }
    if (c.today.day !== this.dayNumber) this._resetCapoToday();
    if (!c.window || c.window.day !== this.dayNumber) this._rollCapoWindow();
    // Stagione finita prima che esistesse la successiva (v5.47.0): si passa alla nuova.
    const season = getCapoSeason(c.season, c.mandate);
    if (season && !season.chapters.some((x) => x.num === c.chapter) && this._advanceCapoSeason()) {
      this._saveLocal();
      this._emit('stateChange');
    }
    // Mandato chiuso e un grado di Ascensione in più (v5.50.0): si apre il Mandato dopo.
    // v5.94.0: niente più attesa del grado (ora è l'Ascensione ad aspettare la Serra): si apre subito.
    if (c.mandateDone) this._openNextCapoMandate();
    return true;
  }

  _resetCapoToday() {
    this.capo.today = { day: this.dayNumber, office: false, visited: false, hit: false, throne: false, arrivedAt: 0, inspector: false, banquet: false, garden: false, court: false, signed: false, windowTold: false, stakeCard: false, bankGuests: 0 };
  }

  _rollCapoWindow() {
    const band = CAPO_WINDOW_BANDS[Math.floor(Math.random() * CAPO_WINDOW_BANDS.length)];
    const span = Math.max(0, band.to - band.from - CAPO_WINDOW_MIN);
    const from = band.from + Math.round((Math.random() * span) / 15) * 15;
    this.capo.window = { day: this.dayNumber, band: band.id, from, to: from + CAPO_WINDOW_MIN };
  }

  /** Chi manda l'indizio: Mirko finché lavora in serra, poi Dudu Uno. */
  getCapoMessenger() {
    return this.getCapoRetiredIds().includes('op_mirko') ? duduName(1) : 'Mirko';
  }

  getCapoRetiredIds() {
    return CAPO_RETIREMENTS.slice(0, Math.max(0, (this.capo?.dudus?.length || 1) - 1)).map((r) => r.id);
  }

  _capoStat(key, delta = 1) {
    const c = this.capo;
    c.seasonStats[key] = (c.seasonStats[key] || 0) + delta;
    c.stats[key] = (c.stats[key] || 0) + delta;
  }

  /** Produzione di oggi dei Dudu (senza il Berò). */
  getCapoDuduProduction({ best = false, levels = true } = {}) {
    const dudus = this.capo?.dudus || [];
    const hasOriginal = dudus.some((d) => d.trait === 'original');
    let total = 0;
    for (const d of dudus) {
      const t = DUDU_TRAITS[d.trait] || DUDU_TRAITS.slow_precise;
      let p = t.prod * (t.bestTask && (best || t.bestTask === d.task) ? 2 : 1);
      if (levels) p *= 1 + DUDU_LEVELS.prodPerLevel * ((d.level || 1) - 1); // livelli dei Dudu (v5.56.0): fuori dalla quota
      if (hasOriginal && d.trait !== 'original') p *= 1 + DUDU_TRAITS.original.teamBonus;
      total += p;
    }
    // Dudu rari dei Mandati (v5.50.0): +10% a tutta la serra ciascuno.
    total *= 1 + RARE_DUDU_PROD * this.getCapoRareDudus().length;
    if (levels && this.getCardBonus('serra') > 0) total *= 1.05; // Espansione della Serra completa (v5.70.0): fuori dalla quota
    const duduEpoch = this._epochRule('dudu'); // Epoca dei Dudu (v5.96.0): fuori dalla quota
    if (levels && duduEpoch) total *= duduEpoch.duduProdMult;
    if (levels) total *= Math.max(0.5, 1 + this.getLegendBonus('dudu') / 100);
    if (levels) total *= this._rebProdMult?.() || 1; // ✊ Dudu contenti (v5.123.0): fuori dalla quota
    if (levels) total *= this._epochRule('luna')?.duduProdMult || 1; // 🌕 Epoca della Luna (v6.8.0): fuori dalla quota
    if (levels) total *= 1 + (this.getAstroProdPct?.() || 0) / 100; // 🧑‍🚀 Dudu astronauti (v6.7.0): fuori dalla quota
    if (levels) total *= 1 + (this.getEmpireBranchPct?.('dudu') || 0) / 100; // Plancia dell'Impero (v5.118.0): fuori dalla quota // Reliquia Mitica e Costellazione (v5.98.0): fuori dalla quota
    return Math.round(total);
  }

  /** Quota della settimana: fissata a inizio settimana (assumere a metà non la alza fino alla prossima). */
  getCapoWeekQuota() {
    const c = this.capo;
    if (!c) return this._computeCapoWeekQuota();
    if (!c.weekQuota || c.weekQuotaIdx !== c.weekIndex) this._fixCapoWeekQuota();
    return c.weekQuota;
  }

  _computeCapoWeekQuota() {
    const c = this.capo;
    const q = capoWeekQuota(c?.weekIndex || 0, c?.mandate || 1, this.getCapoDuduProduction({ best: true, levels: false }));
    return Math.round(q * (this._epochRule('padrone')?.quotaMult || 1)); // Epoca del Padrone (v5.118.0): quota più alta
  }

  _fixCapoWeekQuota() {
    const c = this.capo;
    c.weekQuota = this._computeCapoWeekQuota();
    c.weekQuotaIdx = c.weekIndex;
  }

  /** Ora attuale dentro il passaggio del Consiglio di oggi? */
  _capoInWindow(fromMin, toMin) {
    const w = this.capo?.window;
    if (!w || w.day !== this.dayNumber) return false;
    return fromMin < w.to && toMin >= w.from;
  }

  /** Il Berò è al Maffucci tra `fromMin` e `toMin`: se incrocia il Consiglio, la presenza vale di più. */
  _capoTrackPresence(fromMin, toMin) {
    if (!this.atMaffucci || !this._ensureCapoStarted()) return;
    const t = this.capo.today;
    if (!t.visited) {
      t.visited = true;
      t.arrivedAt = fromMin;
    }
    if (!t.hit && this._capoInWindow(fromMin, toMin)) {
      t.hit = true;
      this._capoStat('windowHits');
      this._emit('sound', 'win');
      this.notify('👀 Il Consiglio è passato in serra e ti ha visto! Il Sospetto scende parecchio.', 'win');
      this._checkCapoChapter();
    }
  }

  /**
   * Il Consiglio arriva in serra mentre sei a casa (v5.53.0): il messaggero ti scrive subito,
   * così sai che hai un'ora per farti vedere.
   */
  _capoWindowHeadsUp(fromMin, toMin) {
    const c = this.capo;
    const t = c?.today;
    const w = c?.window;
    if (!t || !w || w.day !== this.dayNumber || t.windowTold || t.hit || t.office || this.atMaffucci) return;
    if (!(fromMin < w.from && toMin >= w.from && toMin < w.to)) return;
    if (!this.isCapoActive()) return;
    t.windowTold = true;
    this._emit('sound', 'whatsapp');
    this.notify(`💬 ${this.getCapoMessenger()}: “Capo, il Consiglio è in serra ADESSO! Se vieni entro un’ora ti vedono.”`, 'info');
    this._emit('stateChange');
  }

  /** Il Consiglio è in serra adesso e non ti ha ancora visto (per la voce Da Fare). */
  isCapoWindowNow() {
    const t = this.capo?.today;
    if (!this.isCapoActive() || !t || t.hit || t.office || this.atMaffucci) return false;
    return this._capoInWindow(this.currentMinutes, this.currentMinutes);
  }

  /**
   * Ufficio del Capo al Maffucci (v5.53.0): "Aspetta il Consiglio" in poltrona. Al Maffucci il
   * tempo passa solo con le azioni, e con i 4 lavori in serra spesso non si arrivava al passaggio.
   */
  capoWaitForCouncil() {
    if (!this.isCapoActive() || !this.atMaffucci || !this._ensureCapoStarted()) return { ok: false, message: 'La poltrona è del Capo: prima fai carriera.' };
    const c = this.capo;
    const t = c.today;
    const w = c.window;
    if (t.hit) return { ok: false, message: '👀 Il Consiglio ti ha già visto oggi: puoi tornare a casa tranquillo.' };
    if (!w || w.day !== this.dayNumber) return { ok: false, message: '🛋️ Oggi il Consiglio non passa.' };
    if (this.currentMinutes >= w.to) return { ok: false, message: '🕰️ Il Consiglio oggi è già passato. Domattina il messaggero ti dice quando torna.' };
    const bedtime = this.getBedtimeMinutes();
    const start = this.currentMinutes;
    for (let guard = 0; guard < 80 && !t.hit && this.currentMinutes < w.to && this.currentMinutes + 15 <= bedtime; guard += 1) {
      const before = this.currentMinutes;
      this.advanceClock(15);
      if (this.currentMinutes === before) break;
    }
    const waited = this.currentMinutes - start;
    this._saveLocal();
    this._emit('stateChange');
    const waitedText = waited >= 60 ? `${Math.floor(waited / 60)} ${waited >= 120 ? 'ore' : 'ora'}${waited % 60 ? ` e ${waited % 60} minuti` : ''}` : `${waited} minuti`;
    if (t.hit) return { ok: true, message: `⏳ Aspetti in poltrona ${waitedText} facendo finta di leggere un fascicolo… ed ecco il Consiglio!` };
    return { ok: false, message: '🌙 È troppo tardi per aspettare ancora: il Consiglio non arriva in tempo.' };
  }

  /** Ufficio del Capo: firma le carte (1 al giorno, un po' meno Sospetto, +15 minuti). */
  capoSignPapers() {
    if (!this.isCapoActive() || !this.atMaffucci || !this._ensureCapoStarted()) return { ok: false, message: 'La scrivania è del Capo: prima fai carriera.' };
    const t = this.capo.today;
    if (t.signed) return { ok: false, message: '🖋️ Le carte di oggi le hai già firmate. Il resto può aspettare domani (o dopodomani).' };
    t.signed = true;
    this.capo.suspicion = Math.max(0, this.capo.suspicion - CAPO_SIGN_SUSPICION);
    this.advanceClock(15);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, message: '🖋️ Firmi tre fogli senza leggerli e ne timbri un quarto a caso. Il Consiglio apprezza: il Sospetto scende un po’.' };
  }

  /** Tutti i Dudu al loro lavoro preferito (dall'app Serra). */
  assignCapoBestTasks() {
    if (!this._ensureCapoStarted()) return { ok: false };
    let changed = 0;
    for (const d of this.capo.dudus) {
      const best = DUDU_TRAITS[d.trait]?.bestTask;
      if (best && d.task !== best) {
        d.task = best;
        changed += 1;
      }
    }
    if (changed) this._capoStat('assign');
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, changed };
  }

  /** Previsione della settimana: piante a fine settimana restando a casa e cosa manca. */
  getCapoWeekForecast() {
    const c = this.capo;
    if (!c) return null;
    const quota = this.getCapoWeekQuota();
    const daily = this.getCapoDuduProduction();
    const closes = Math.max(1, 7 - ((Math.max(1, this.dayNumber) - 1) % 7)); // oggi compreso (si chiude a fine giornata)
    const t = c.today;
    const todayBero = t.office ? Math.max(CAPO_BERO_PROD.office, Math.round(daily * CAPO_BERO_PROD.officeShare)) : t.visited ? Math.max(CAPO_BERO_PROD.visit, Math.round(daily * CAPO_BERO_PROD.visitShare)) : 0;
    const atHome = c.weekProd + daily * closes + todayBero;
    const officeGain = Math.max(CAPO_BERO_PROD.office, Math.round(daily * CAPO_BERO_PROD.officeShare));
    const missing = Math.max(0, quota - atHome);
    const officeDays = missing ? Math.ceil(missing / officeGain) : 0;
    const notBest = c.dudus.filter((d) => DUDU_TRAITS[d.trait]?.bestTask && DUDU_TRAITS[d.trait].bestTask !== d.task).length;
    return { quota, atHome, missing, officeDays, closes, enough: officeDays <= closes, notBest };
  }

  /** Mattino da Capo: in ufficio (conta come turno, il Consiglio ti vede tutto il giorno). */
  capoGoToOffice() {
    if (!this._ensureCapoStarted()) return { ok: false };
    const slip = this._rollCapoSlip(); // v5.59.0: carte di plastica dei fiori
    if (slip) {
      this._emit('stateChange');
      return slip;
    }
    // Si va in ufficio col mezzo che hai (v5.53.0: prima contava sempre la Jeep).
    const vehicle = this.jeep?.owned && !this.isJeepAtMechanic?.() ? 'jeep' : this.scooterOwned ? 'liberty' : 'bus';
    const out = this.applyWorkShiftOutcome('worked', 0, vehicle);
    const bonus = this.getScaledPrice(CAPO_OFFICE_PAY);
    this.money += bonus;
    this.totalWon += bonus;
    this.capo.today.office = true;
    this.capo.today.hit = true;
    this._capoStat('office');
    if (this.todayFlags.morningOutcome) {
      this.todayFlags.morningOutcome.title = `🏢 GIORNATA IN UFFICIO DA CAPO (+${formatNum(bonus)} € in più)`;
      this.todayFlags.morningOutcome.description =
        'Poltrona, finestra sulla serra e tanta faccia da Capo. Il Consiglio ti ha visto tutto il giorno: il Sospetto scende molto. A casa alle 16:30.';
    }
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return out;
  }

  /** Mattino da Capo: resti a casa ("in riunione"). Niente telefonata del capo: il capo sei tu. */
  capoStayHome() {
    if (!this._ensureCapoStarted()) return { ok: false };
    const out = this.chooseGiaguaro();
    if (this.todayFlags.morningOutcome) {
      this.todayFlags.morningOutcome.title = '📵 IL CAPO È “IN RIUNIONE”';
      this.todayFlags.morningOutcome.description = `Ti svegli alle 12:30. I Dudu lavorano, tu no: il Sospetto sale un po’. ${this.getCapoMessenger()} ti scrive quando passa il Consiglio.`;
    }
    this._saveLocal();
    this._emit('stateChange');
    return out;
  }

  /** Due chiacchiere con un Dudu assunto (v5.46.0). */
  talkCapoDudu(n) {
    const d = this.capo?.dudus?.find((x) => x.n === Number(n));
    if (!d) return { ok: false };
    const trait = DUDU_TRAITS[d.trait];
    this._duduTalks = (this._duduTalks || 0) + 1;
    const line = DUDU_LINES[(n + this._duduTalks) % DUDU_LINES.length];
    return { ok: true, person: { name: duduName(n), role: trait ? `${trait.icon} ${trait.name}` : 'Serra' }, line, newInfo: false };
  }

  /** Assegna un lavoro a un Dudu (dall'app Serra). */
  assignCapoDudu(n, taskId) {
    if (!this._ensureCapoStarted()) return { ok: false };
    const d = this.capo.dudus.find((x) => x.n === Number(n));
    if (!d || !CAPO_TASKS.some((t) => t.id === taskId)) return { ok: false };
    if (d.task !== taskId) {
      d.task = taskId;
      this._capoStat('assign');
    } else if (!this.capo.stats.assign) this._capoStat('assign');
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** Una Stagione del Capo chiusa almeno una volta (premi estetici, v5.56.0). */
  hasCapoSeasonDone(n) {
    const c = this.capo;
    if (!c?.started) return false;
    return c.mandate > 1 || Boolean(c.mandateDone) || c.season > n;
  }

  /** Effetto del Privilegio al livello comprato (0 se non c'è). */
  getCapoPrivilegeValue(id) {
    const lv = Number(this.capo?.privileges?.[id]) || 0;
    const p = capoPrivilege(id);
    return lv && p ? p.values[lv - 1] : 0;
  }

  getCapoPrivileges() {
    const c = this.capo;
    return CAPO_PRIVILEGES.map((p) => {
      const level = Number(c?.privileges?.[p.id]) || 0;
      const max = p.costs.length;
      return {
        ...p,
        level,
        max,
        now: level ? p.text(p.values[level - 1]) : '',
        next: level < max ? p.text(p.values[level]) : '',
        cost: level < max ? p.costs[level] : null,
      };
    });
  }

  buyCapoPrivilege(id) {
    if (!this._ensureCapoStarted()) return { ok: false };
    const c = this.capo;
    const p = capoPrivilege(id);
    if (!p) return { ok: false };
    const lv = Number(c.privileges[id]) || 0;
    if (lv >= p.costs.length) return { ok: false, message: 'Privilegio già al massimo.' };
    const cost = p.costs[lv];
    if (c.medals < cost) return { ok: false, message: `Servono ${cost} 🎖️ Medaglie.` };
    c.medals -= cost;
    c.privileges[id] = lv + 1;
    this._emit('sound', 'win');
    this.notify(`${p.icon} ${p.name} Lv.${lv + 1}: ${p.text(p.values[lv])}.`, 'win');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** Giorni a casa che il Timbro di presenza copre ancora questa settimana. */
  getCapoStampsLeft() {
    const c = this.capo;
    const total = this.getCapoPrivilegeValue('stamp');
    if (!total || !c) return 0;
    const used = c.stampWeek === c.weekIndex ? c.stampsUsed || 0 : 0;
    return Math.max(0, total - used);
  }

  /** Minuti del viaggio al Maffucci (Autista del Capo, v5.56.0). */
  getMaffucciTravelMin() {
    return (this.isCapoActive() && this.getCapoPrivilegeValue('driver')) || MAFFUCCI_TRAVEL_MIN;
  }

  /** Livello di un Dudu con le Medaglie (v5.56.0). */
  upgradeCapoDudu(n) {
    if (!this._ensureCapoStarted()) return { ok: false };
    const c = this.capo;
    const d = c.dudus.find((x) => x.n === Number(n));
    if (!d) return { ok: false };
    const lv = d.level || 1;
    const cost = duduLevelCost(lv);
    if (lv >= DUDU_LEVELS.max || cost == null) return { ok: false, message: 'Questo Dudu è già al massimo.' };
    if (c.medals < cost) return { ok: false, message: `Servono ${cost} 🎖️ Medaglie.` };
    c.medals -= cost;
    d.level = lv + 1;
    this._emit('sound', 'win');
    this.notify(`⬆️ ${duduName(d.n)} sale al Lv.${d.level}: produce di più!`, 'win');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** Carattere del prossimo Dudu, estratto in anticipo e salvato (v5.55.0): si vede prima di assumerlo. */
  getCapoNextTrait() {
    const c = this.capo;
    if (!c) return null;
    if (c.nextTrait && DUDU_TRAITS[c.nextTrait]) return c.nextTrait;
    const used = new Set(c.dudus.map((d) => d.trait));
    const pool = HIRE_TRAITS.filter((t) => !used.has(t));
    const list = pool.length ? pool : HIRE_TRAITS;
    c.nextTrait = list[Math.floor(Math.random() * list.length)];
    this._saveLocal();
    return c.nextTrait;
  }

  getCapoHireCost() {
    return duduHireCost(this.capo?.dudus?.length || 1);
  }

  /** Assume il prossimo Dudu (Medaglie, oppure gratis dal capitolo). Un collega lascia la serra. */
  hireCapoDudu({ free = false } = {}) {
    if (!this._ensureCapoStarted()) return { ok: false };
    const c = this.capo;
    if (c.dudus.length >= DUDU_MAX) return { ok: false, message: 'La serra è già piena di Dudu!' };
    const cost = this.getCapoHireCost();
    if (!free && c.medals < cost) return { ok: false, message: `Servono ${cost} 🎖️ Medaglie del Consiglio.` };
    if (!free) c.medals -= cost;
    const n = c.dudus.length + 1;
    const trait = this.getCapoNextTrait();
    c.nextTrait = '';
    const task = DUDU_TRAITS[trait].bestTask || CAPO_TASKS[n % CAPO_TASKS.length].id;
    const dudu = { n, trait, task, look: Math.floor(Math.random() * 4), level: 1 };
    c.dudus.push(dudu);
    this._capoStat('hires');
    const retired = CAPO_RETIREMENTS[n - 2] || null;
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('capoHire', { dudu, name: duduName(n), trait: DUDU_TRAITS[trait], retired });
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, dudu, retired };
  }

  /** Trono della Reggia: una volta al giorno, un po' di morale. */
  sitOnCapoThrone() {
    if (!this._ensureCapoStarted()) return { ok: false, message: 'Il trono è dei capi del Maffucci.' };
    const t = this.capo.today;
    // La Firma del finale (v5.52.0): conta sedendosi sul trono mentre il capitolo la chiede.
    if (this.capoNeeds('sign')) {
      this._capoStat('sign');
      this._emit('sound', 'jackpot');
      this._checkCapoChapter();
      this._saveLocal();
      this._emit('stateChange');
      return { ok: true, message: '🖋️ Seduto sul trono, firmi con la penna d’oro: il Maffucci è tuo!' };
    }
    if (t.throne) return { ok: true, already: true, message: '👑 Sei già seduto sul trono oggi. Comodissimo.' };
    t.throne = true;
    this._capoStat('throne');
    this.todayFlags.dailyBonusPct = (this.todayFlags.dailyBonusPct || 0) + 3;
    this._emit('sound', 'win');
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, message: '👑 Ti siedi sul trono del Berò. Morale +3% oggi. Da qui la serra sembra lontanissima.' };
  }

  /** Fine giornata da Capo: produzione dei Dudu, Sospetto, e la Domenica il bilancio della settimana. */
  /** Piante e Sospetto della giornata di oggi, senza toccare niente (v5.55.0: usato anche per le previsioni). */
  _capoDayDelta(excused = false) {
    const c = this.capo;
    const t = c.today;
    let prod = Math.round(this.getCapoDuduProduction() * (this._rebDayProdMult?.() ?? 1)); // ✊ sciopero 0, pausa metà (v5.123.0)
    let dSusp = 0;
    let home = false;
    let stamped = false;
    // Il Berò in serra (v5.52.0): una parte della produzione dei Dudu, così conta anche con tanti Dudu.
    const duduProd = prod;
    if (t.office) {
      prod += Math.max(CAPO_BERO_PROD.office, Math.round(duduProd * CAPO_BERO_PROD.officeShare));
      dSusp += CAPO_SUSPICION.office;
    } else if (t.visited) {
      prod += Math.max(CAPO_BERO_PROD.visit, Math.round(duduProd * CAPO_BERO_PROD.visitShare));
      dSusp += t.hit ? CAPO_SUSPICION.visitWindow : CAPO_SUSPICION.visit;
    } else if (excused) {
      dSusp += CAPO_SUSPICION.excused;
    } else if (this.getCapoStampsLeft() > 0) {
      // Timbro di presenza (v5.56.0): il giorno a casa conta come una visita in serra.
      prod += Math.max(CAPO_BERO_PROD.visit, Math.round(duduProd * CAPO_BERO_PROD.visitShare));
      dSusp += CAPO_SUSPICION.visit;
      home = true;
      stamped = true;
    } else {
      dSusp += CAPO_SUSPICION.absent;
      home = true;
    }
    for (const d of c.dudus) dSusp -= DUDU_TRAITS[d.trait]?.suspicion || 0;
    return { prod, dSusp, home, stamped };
  }

  /** Oggi si chiude la settimana (stasera il bilancio). */
  isCapoWeekLastDay() {
    const c = this.capo;
    if (!c?.started) return false;
    const weekday = (Math.max(1, this.dayNumber) - 1) % 7;
    return weekday === 6 || this.dayNumber - c.weekStart >= 6;
  }

  /**
   * Rischio di Richiamo (v5.55.0): con il Sospetto di stasera sopra la soglia la settimana chiude
   * con utili dimezzati e senza Medaglie. Prima si scopriva solo a bilancio fatto.
   * Restituisce null se non c'è rischio, sennò { tonight, fixable } (fixable: farsi vedere basta).
   */
  getCapoRecallRisk() {
    const c = this.capo;
    if (!this.isCapoActive() || !c?.started) return null;
    const excused = ['sick', 'injury', 'scooter_crash', 'ferie', 'vacation'].includes(this.todayFlags?.morningOutcome?.type || '') || Boolean(this.leaveType);
    const now = this._capoDayDelta(excused);
    const tonight = Math.max(0, Math.min(100, c.suspicion + now.dSusp));
    const last = this.isCapoWeekLastDay();
    // Ultimo giorno: conta stasera. Giorno prima: avvisa se restare a casa domani porterebbe sopra.
    const daysLeft = Math.max(0, 6 - ((Math.max(1, this.dayNumber) - 1) % 7));
    const risky = last ? tonight >= CAPO_SUSPICION.weekRecall : daysLeft === 1 && tonight + CAPO_SUSPICION.absent >= CAPO_SUSPICION.weekRecall;
    if (!risky) return null;
    const t = c.today;
    const fixable = !t.office && !t.hit;
    return { last, fixable };
  }

  _capoCloseDay(kind = null) {
    if (!this.isCapoActive() || !this.capo.started) return;
    const c = this.capo;
    if (c.today.day !== this.dayNumber) this._resetCapoToday();
    const t = c.today;
    const outcome = kind || this.todayFlags?.morningOutcome?.type || '';
    const excused = ['sick', 'injury', 'scooter_crash', 'ferie', 'vacation'].includes(outcome) || Boolean(this.leaveType);
    const { prod, dSusp, home, stamped } = this._capoDayDelta(excused);
    if (home) this._capoStat('homeDays');
    if (stamped) {
      if (c.stampWeek !== c.weekIndex) {
        c.stampWeek = c.weekIndex;
        c.stampsUsed = 0;
      }
      c.stampsUsed += 1;
      this.notify('🗂️ Timbro di presenza: oggi per il Consiglio eri in serra.', 'info');
    }
    c.suspicion = Math.max(0, Math.min(100, c.suspicion + dSusp));
    c.weekProd += prod;
    this._rebellionCloseDay?.(); // ✊ fatica e giorni di sciopero (v5.123.0)
    this._capoStat('production', prod);
    // Corte aperta (v5.52.0): ogni giorno che resta aperta conta, non solo quando la apri.
    // v5.113.1: conta anche la Corte sempre aperta dell'Epoca del Re (prima restava a 0 e il capitolo si bloccava)
    if (this.isCapoCourtOpen() && !t.court) {
      t.court = true;
      this._capoStat('court');
    }
    // Domenica sera (o dopo 7 giorni): bilancio della settimana.
    const weekday = (Math.max(1, this.dayNumber) - 1) % 7;
    if (weekday === 6 || this.dayNumber - c.weekStart >= 6) this._capoCloseWeek();
    this._checkCapoChapter();
  }

  _capoCloseWeek() {
    const c = this.capo;
    const quota = Math.round(this.getCapoWeekQuota() * (this._rebQuotaScale?.() ?? 1)); // ✊ giorni di sciopero tolti (v5.123.0)
    const ok = c.weekProd >= quota;
    const recall = c.suspicion >= CAPO_SUSPICION.weekRecall;
    const calm = c.suspicion < CAPO_SUSPICION.calm;
    let profit = 0;
    let medals = 0;
    let weekInfluence = 0;
    if (ok) {
      const ratio = Math.min(1.5, c.weekProd / Math.max(1, quota));
      const team = 1 + CAPO_WEEK_PROFIT_PER_DUDU * Math.max(0, c.dudus.length - 1);
      profit = Math.round(
        this.getScaledPrice(CAPO_WEEK_PROFIT) * ratio * team * mandateRewardScale(c.mandate) * (recall ? 0.5 : 1) * (1 + this.getCapoPrivilegeValue('expenses') / 100) * (this._rebProfitMult?.() ?? 1)
      );
      medals = recall ? 0 : CAPO_WEEK_MEDALS;
      this._capoStat('weeksOk');
      // Epoca del Padrone (v5.118.0): utili × 2 e 👔 Influenza a ogni settimana in quota.
      const padrone = this._epochRule('padrone');
      if (padrone) {
        profit = Math.round(profit * padrone.weekProfitMult);
        this.capo.influence = (this.capo.influence || 0) + padrone.weekInfluence;
        weekInfluence = padrone.weekInfluence;
      }
      this.trackEmpire?.('weekOk');
    } else {
      c.suspicion = Math.min(100, c.suspicion + 15);
    }
    if (calm) this._capoStat('weeksCalm');
    if (profit) {
      this.money += profit;
      this.totalWon += profit;
      this._emit('chipsChange', { chips: this.money, delta: profit });
    }
    c.medals += medals;
    c.lastWeek = { week: c.weekIndex + 1, prod: c.weekProd, quota, ok, recall, calm, profit, medals };
    c.weekIndex += 1;
    c.weekStart = this.dayNumber + 1;
    c.weekProd = 0;
    this._fixCapoWeekQuota();
    this._rebWeekReset?.();
    this._spaCloseWeek?.(ok); // 📈 dividendo di MAFF (v5.128.0)
    this._moonCloseWeek?.(); // 💰 classifica dei più ricchi (v6.4.0)
    // Estate in poi (v5.47.0): dopo il bilancio c'è il Consiglio della settimana col Mazzo delle Scuse.
    if (c.council && !c.council.done) {
      c.suspicion = Math.min(100, c.suspicion + COUNCIL_RESULT.skippedSuspicion);
      c.burned = c.burnedNext;
      c.burnedNext = [];
      this.notify('🃏 Non ti sei presentato al Consiglio della settimana: il Sospetto sale.', 'error');
    }
    c.council = c.season >= 2 || c.mandate > 1 ? this._rollCapoCouncil() : null;
    c.lastWeek.council = Boolean(c.council);
    // Storico delle settimane per l'app Serra (v5.55.0).
    c.weekHistory = [...(c.weekHistory || []), { ...c.lastWeek, season: c.season, mandate: c.mandate }].slice(-CAPO_WEEK_HISTORY);
    this._emit('capoWeek', c.lastWeek);
    this.notify(
      ok
        ? `🌿 Settimana in quota (${formatNum(c.lastWeek.prod)}/${formatNum(quota)} piante)! Utili della Serra +${formatNum(profit)} €${medals ? ` · +${medals} 🎖️` : ''}${weekInfluence ? ` · +${weekInfluence} 👔` : ''}${recall ? ' · ⚠️ Richiamo del Consiglio: utili dimezzati' : ''}`
        : `🥀 Quota mancata (${formatNum(c.lastWeek.prod)}/${formatNum(quota)} piante): il Consiglio non è contento e il Sospetto sale.`,
      ok ? 'win' : 'error'
    );
  }

  /** Stagione e capitolo del Capo con i requisiti (null se non sei Capo). */
  getCapoStatus() {
    if (!this.isCapoActive()) return null;
    this._ensureCapoStarted();
    const c = this.capo;
    const season = getCapoSeason(c.season, c.mandate);
    const ch = season?.chapters.find((x) => x.num === c.chapter) || null;
    const read = (key) => (key === 'dudus' ? c.dudus.length : c.seasonStats[key] || 0);
    const reqs = ch
      ? ch.reqs.map((r0) => {
          const r = { ...r0, need: this._capoNeed(r0) };
          const have = Math.min(r.need, read(r.key));
          return { ...r, place: capoPlaceFor(r.key), label: capoLabel(r.label, r.need), have, done: have >= r.need, progress: `${formatNum(have)}/${formatNum(r.need)}` };
        })
      : [];
    const eye = capoEye(c.suspicion);
    const w = c.window;
    const band = CAPO_WINDOW_BANDS.find((b) => b.id === w?.band);
    return {
      season,
      chapter: ch,
      chapters: season?.chapters || [],
      // v5.54.0: tutta la Stagione nell'app Serra (fatti, in corso, da fare) con i premi del Mandato.
      seasonPlan: (season?.chapters || []).map((x) => ({
        num: x.num,
        icon: x.icon,
        name: x.name,
        state: !ch || x.num < c.chapter ? 'done' : x.num === c.chapter ? 'now' : 'next',
        reward: this.getScaledPrice(Math.round((x.rewardEuro || 0) * mandateRewardScale(c.mandate))),
        medals: x.medals || 0,
      })),
      chapterNum: c.chapter,
      seasonDone: !ch,
      reqs,
      eye,
      medals: c.medals,
      dudus: c.dudus.map((d) => ({ ...d, name: duduName(d.n), trait: DUDU_TRAITS[d.trait] || DUDU_TRAITS.slow_precise, traitId: d.trait })),
      duduProd: this.getCapoDuduProduction(),
      weekProd: c.weekProd,
      quota: this.getCapoWeekQuota(),
      week: c.weekIndex + 1,
      daysLeft: Math.max(0, 6 - ((Math.max(1, this.dayNumber) - 1) % 7)),
      windowHint: this.getCapoPrivilegeValue('informant') && w?.day === this.dayNumber ? `alle ${formatMinutesToClock(w.from)}` : band ? band.hint : '',
      messenger: this.getCapoMessenger(),
      today: { ...c.today },
      windowNow: this.isCapoWindowNow(),
      recallRisk: this.getCapoRecallRisk(),
      privileges: this.getCapoPrivileges(),
      stampsLeft: this.getCapoStampsLeft(),
      weekHistory: [...(c.weekHistory || [])].reverse(),
      nextTrait: c.dudus.length < DUDU_MAX ? DUDU_TRAITS[this.getCapoNextTrait()] : null,
      canTravel: !this.atMaffucci && this.canTravelToMaffucci().ok,
      forecast: this.getCapoWeekForecast(),
      hireCost: this.getCapoHireCost(),
      canHire: c.dudus.length < DUDU_MAX && c.medals >= this.getCapoHireCost(),
      lastWeek: c.lastWeek,
      retired: this.getCapoRetiredIds(),
      councilPending: Boolean(c.council && !c.council.done),
      excuseCount: Object.keys(c.excuses).length,
      mandate: c.mandate,
      mandateDone: c.mandateDone,
      rares: this.getCapoRareDudus(),
      king: this.isCapoKing(),
      rank: this.getCapoRank(),
      influence: this.capo?.influence || 0,
    };
  }

  // === MANDATI (v5.50.0) ===

  /** Requisito di un capitolo nel Mandato in corso (dal II le quantità crescono). */
  _capoNeed(r) {
    if (MANDATE_FIXED_KEYS.includes(r.key)) return r.need;
    return Math.round(r.need * mandateNeedScale(this.capo?.mandate || 1));
  }

  /** v5.101.0: Mandati chiusi (ogni Stagione d'Oro chiusa è un gradino della gerarchia). */
  getCapoMandatesClosed() {
    const c = this.capo;
    if (!this.isCapoActive() || !c) return 0;
    return Math.max(0, (Number(c.mandate) || 1) - 1) + (c.mandateDone ? 1 : 0);
  }

  /** Gradino: Capo Operaio → Capo della Serra → Il Maffucci (CAPO_RANKS). Null se non sei capo. */
  getCapoRank() {
    return this.isCapoActive() ? capoRankFor(this.getCapoMandatesClosed()) : null;
  }

  /** Nome del gradino per i testi ("Capo Operaio", …); chi non è capo resta "Berò". */
  getCapoTitle() {
    return this.getCapoRank()?.name || 'Berò';
  }

  /** v5.101.0: Il Maffucci (il padrone), in cima alla gerarchia: due Mandati chiusi. Trono massimo e titolo. */
  isCapoKing() {
    return this.getCapoMandatesClosed() >= 2;
  }

  /** Dudu rari arrivati con i Mandati dopo il primo. */
  getCapoRareDudus() {
    const m = this.capo?.mandate || 1;
    const out = [];
    for (let k = 2; k <= m; k += 1) out.push(rareDuduFor(k));
    return out;
  }

  /** v5.94.0: Stagione del Capo chiusa: conta per la Prova della Serra e dà Punti Patron. */
  _capoSeasonClosed(season, finale) {
    this.ascStats = this.ascStats || {};
    this.ascStats.capoSeason = (Number(this.ascStats.capoSeason) || 0) + 1;
    const pts = finale ? SERRA_TRIAL.goldPoints : SERRA_TRIAL.seasonPoints;
    this.patronPoints = (this.patronPoints || 0) + pts;
    this._logProgress('season', { s: season?.id || 0, mand: this.capo?.mandate || 1 });
    // v5.117.0: da Il Maffucci ogni Stagione dà 👔 Influenza (chiamata prima della promozione: la Stagione che ti fa Il Maffucci non conta).
    const inf = this.isCapoKing() ? (finale ? EMPIRE_INFLUENCE.gold : EMPIRE_INFLUENCE.season) : 0;
    if (inf) this.capo.influence = (this.capo.influence || 0) + inf;
    const empireNow = this.getEmpireCurrentAcquisition?.();
    this.notify(`🌿 Stagione chiusa: +${pts} 🪙 Punti Patron${inf ? ` e +${inf} 👔 Influenza` : ''}${!empireNow && (this.ascensionLevel || 0) >= SERRA_TRIAL.minAscension ? ' · Prova della Serra completata' : ''}!`, 'win');
    this.trackEmpire?.('season');
  }

  /**
   * v5.117.0: Influenza delle Stagioni chiuse da Il Maffucci prima che esistesse (una volta, dal registro della progressione:
   * le Stagioni dopo l'ultima promozione a Il Maffucci, quella d'Oro vale di più).
   */
  _ensureInfluenceRetro() {
    const c = this.capo;
    if (!c || c.influenceRetro || !this.isCapoActive()) return;
    c.influenceRetro = true;
    if (!this.isCapoKing()) return;
    const log = Array.isArray(this.progressLog) ? this.progressLog : [];
    let from = -1;
    log.forEach((e, i) => { if (e?.k === 'capoRank' && Number(e.r) >= 3) from = i; });
    if (from < 0) return;
    let gain = 0;
    for (const e of log.slice(from + 1)) if (e?.k === 'season') gain += Number(e.s) === CAPO_SEASONS.length ? EMPIRE_INFLUENCE.gold : EMPIRE_INFLUENCE.season;
    if (!gain) return;
    c.influence = (c.influence || 0) + gain;
    this.notify(`👔 Le Stagioni chiuse da Il Maffucci valgono Influenza: +${gain} 👔. Si spenderà nell’Impero del Maffucci.`, 'win');
  }

  _openNextCapoMandate() {
    const c = this.capo;
    c.mandate += 1;
    c.mandateDone = false;
    c.season = 1;
    c.chapter = 1;
    c.seasonStats = {};
    c.suspicion = CAPO_SUSPICION.start;
    const rare = rareDuduFor(c.mandate);
    const rk = this.getCapoRank();
    this.notify(`${rk.icon} Comincia il Mandato ${toRoman(c.mandate)} da ${rk.name}! Arriva il ${rare.icon} ${rare.name} (+10% di produzione) e il Consiglio alza le richieste.`, 'win');
    this._emit('capoMandate', { mandate: c.mandate, rare });
    this._logProgress('mandate', { mand: c.mandate });
    this._saveLocal();
    this._emit('stateChange');
  }

  _checkCapoChapter() {
    if (!this.isCapoActive()) return false;
    let advanced = false;
    for (let guard = 0; guard < 6; guard += 1) {
      const st = this.getCapoStatus();
      if (!st || st.seasonDone || !st.reqs.every((r) => r.done)) break;
      const ch = st.chapter;
      const reward = this.getScaledPrice(Math.round(ch.rewardEuro * mandateRewardScale(this.capo.mandate)));
      this.money += reward;
      this.totalWon += reward;
      this.capo.medals += ch.medals || 0;
      this.capo.chapter += 1;
      advanced = true;
      this._emit('chipsChange', { chips: this.money, delta: reward });
      this._emit('sound', 'missionPassed');
      this._emit('confetti');
      const seasonDone = !st.season.chapters.some((x) => x.num === this.capo.chapter);
      const card = ch.cardReward ? this._gainExcuseCard(ch.cardReward, { silent: true }) : null;
      const finale = Boolean(seasonDone && st.season.id === CAPO_SEASONS.length);
      this._emit('capoChapter', { num: ch.num, seasonId: st.season.id, reward, medals: ch.medals || 0, seasonDone, card: card?.id || null, finale, mandate: this.capo.mandate });
      const rk0 = this.getCapoRank();
      this.notify(`${rk0.icon} ${rk0.name} · ${st.season.icon} ${st.season.name} · Cap.${ch.num}: ${ch.icon} ${ch.name} (+${formatNum(reward)} €)!`, 'win');
      if (seasonDone && this.capo.mandate === 1 && CAPO_SEASON_REWARDS[st.season.id]) {
        const rw = CAPO_SEASON_REWARDS[st.season.id];
        this.notify(`🎁 Premio di fine Stagione: ${rw.icon} ${rw.text} e una coppa sulla Bacheca della Serra!`, 'win');
      }
      if (ch.hireFree) this.hireCapoDudu({ free: true });
      if (seasonDone) this._capoSeasonClosed(st.season, finale);
      if (finale) {
        const before = this.getCapoRank();
        this.capo.mandateDone = true;
        this.capo.mandateAsc = this.ascensionLevel || 0;
        const after = this.getCapoRank();
        // v5.101.0: promozione nella gerarchia della serra.
        if (after && before && after.rank > before.rank) {
          this.notify(after.rank >= 3 ? `${after.icon} Il Maffucci adesso è tuo: sei IL MAFFUCCI, il padrone di tutto!` : `${after.icon} Promosso: da ${before.name} a ${after.name}! Sopra di te c’è solo Il Maffucci.`, 'win');
          this._logProgress('capoRank', { r: after.rank });
          if (after.rank >= 3) queueMicrotask(() => this._checkEmpireChapter?.()); // v5.118.0: Cap.1 dell'Impero
        }
      } else if (seasonDone) this._advanceCapoSeason();
    }
    if (advanced) {
      this._saveLocal();
      this._emit('stateChange');
    }
    return advanced;
  }

  // === CAPO DELLA SERRA · FASE 2 (v5.47.0): Consiglio, Scuse, Ispettore ===

  /** Il capitolo del Capo in corso chiede ancora questa chiave (come questNeeds per gli Atti). */
  capoNeeds(...keys) {
    const st = this.getCapoStatus();
    if (!st?.chapter) return false;
    return st.reqs.some((r) => !r.done && keys.includes(r.key));
  }

  /** Conta un'azione del Capo per i capitoli (es. 'banquet' entrando nella Sala dei Banchetti). */
  trackCapo(key, n = 1) {
    if (!this.isCapoActive() || !this._ensureCapoStarted()) return;
    if (key === 'banquet' || key === 'garden' || key === 'court') {
      // Una volta al giorno, ma se è cambiata Stagione oggi conta di nuovo (v5.52.0).
      if (this.capo.today[key] && this.capo.seasonStats[key]) return;
      this.capo.today[key] = true;
    }
    this._capoStat(key, n);
    if (!this._checkCapoChapter()) {
      this._saveLocal();
      this._emit('stateChange');
    }
  }

  _gainExcuseCard(id, { silent = false } = {}) {
    const c = this.capo;
    const card = EXCUSE_CARDS[id];
    if (!card) return null;
    const cur = c.excuses[id] || 0;
    if (cur >= EXCUSE_MAX_LEVEL) {
      c.medals += 1;
      if (!silent) this.notify(`🃏 “${card.name}” è già al massimo: +1 🎖️ al posto della carta.`, 'win');
      return { id, level: cur, medal: true };
    }
    c.excuses[id] = cur + 1;
    if (!silent) this.notify(cur ? `🃏 Carta doppia: “${card.name}” sale al Lv.${cur + 1}!` : `🃏 Nuova Scusa nel mazzo: “${card.name}”!`, 'win');
    return { id, level: cur + 1, isNew: !cur };
  }

  _randomExcuseId({ unowned = false, rare = false } = {}) {
    const ids = Object.keys(EXCUSE_CARDS).filter((id) => Boolean(EXCUSE_CARDS[id].rare) === rare && (!unowned || !this.capo.excuses[id]) && (!rare || (this.capo.excuses[id] || 0) < EXCUSE_MAX_LEVEL));
    return ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
  }

  /** Il Mazzo delle Scuse per la UI. */
  getCapoExcuses() {
    if (!this.isCapoActive()) return null;
    const c = this.capo;
    const cards = Object.entries(c.excuses).map(([id, level]) => ({
      id,
      level,
      ...EXCUSE_CARDS[id],
      powerNow: excusePower(id, level),
      burned: c.burned.includes(id),
      upgradeCost: level < EXCUSE_MAX_LEVEL ? excuseUpgradeCost(level) : null,
    }));
    return {
      cards,
      medals: c.medals,
      missing: Object.keys(EXCUSE_CARDS).length - cards.length,
      newCardCost: EXCUSE_NEW_CARD_COST,
    };
  }

  upgradeCapoExcuse(id) {
    if (!this.isCapoActive()) return { ok: false };
    const c = this.capo;
    const lv = c.excuses[id];
    if (!lv) return { ok: false, message: 'Non hai questa carta.' };
    if (lv >= EXCUSE_MAX_LEVEL) return { ok: false, message: 'Carta già al massimo.' };
    const cost = excuseUpgradeCost(lv);
    if (c.medals < cost) return { ok: false, message: `Servono ${cost} 🎖️ Medaglie del Consiglio.` };
    c.medals -= cost;
    c.excuses[id] = lv + 1;
    this.notify(`🃏 “${EXCUSE_CARDS[id].name}” sale al Lv.${lv + 1}!`, 'win');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  buyCapoExcuse() {
    if (!this.isCapoActive()) return { ok: false };
    const c = this.capo;
    const id = this._randomExcuseId({ unowned: true });
    if (!id) return { ok: false, message: 'Hai già tutte le Scuse!' };
    if (c.medals < EXCUSE_NEW_CARD_COST) return { ok: false, message: `Servono ${EXCUSE_NEW_CARD_COST} 🎖️ Medaglie del Consiglio.` };
    c.medals -= EXCUSE_NEW_CARD_COST;
    const r = this._gainExcuseCard(id);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, ...r };
  }

  /** Il Consiglio della Domenica: 3 domande, una mano da 6 carte (le bruciate restano fuori). */
  _rollCapoCouncil() {
    const c = this.capo;
    const types = Object.keys(EXCUSE_TYPES);
    const questions = COUNCIL_MEMBERS.map((m) => {
      const type = types[Math.floor(Math.random() * types.length)];
      const texts = COUNCIL_QUESTIONS[type];
      return { member: m.id, type, text: texts[Math.floor(Math.random() * texts.length)], power: councilQuestionPower(c.weekIndex, c.suspicion) + (this._epochRule('king')?.councilPowerAdd || 0) };
    });
    const pool = Object.keys(c.excuses).filter((id) => !c.burned.includes(id));
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return { week: c.weekIndex, day: this.dayNumber, questions, idx: 0, hand: pool.slice(0, EXCUSE_HAND), used: [], wins: 0, done: false, log: [] };
  }

  getCapoCouncil() {
    if (!this.isCapoActive()) return null;
    const c = this.capo;
    const k = c.council;
    if (!k) return null;
    return {
      ...k,
      members: COUNCIL_MEMBERS,
      hand: k.hand.map((id) => ({ id, level: c.excuses[id] || 1, ...EXCUSE_CARDS[id], powerNow: excusePower(id, c.excuses[id] || 1), used: k.used.includes(id) })),
      question: k.done ? null : k.questions[k.idx],
    };
  }

  /** Risponde alla domanda di turno con 1 o 2 carte della mano (nessuna carta = “taci”, persa). */
  answerCapoCouncil(cardIds = []) {
    if (!this.isCapoActive()) return { ok: false };
    const c = this.capo;
    const k = c.council;
    if (!k || k.done) return { ok: false, message: 'Oggi il Consiglio non ti aspetta.' };
    const ids = [...new Set(cardIds)].filter((id) => k.hand.includes(id) && !k.used.includes(id)).slice(0, 2);
    const q = k.questions[k.idx];
    const { value, combo } = excuseValue(ids.map((id) => ({ id, level: c.excuses[id] || 1 })), q.type);
    const win = ids.length > 0 && value >= q.power;
    k.used.push(...ids);
    if (win) {
      k.wins += 1;
      this.trackStory('councilWin');
      this.trackEmpire?.('council');
      c.medals += COUNCIL_RESULT.winMedals;
      c.suspicion = Math.max(0, c.suspicion + COUNCIL_RESULT.winSuspicion);
      this._capoStat('councilWins');
    } else {
      c.suspicion = Math.min(100, c.suspicion + COUNCIL_RESULT.loseSuspicion);
      c.burnedNext.push(...ids.filter((id) => !c.burnedNext.includes(id)));
    }
    const entry = { idx: k.idx, cards: ids, value, combo, win, power: q.power };
    k.log.push(entry);
    k.idx += 1;
    let reward = null;
    if (k.idx >= k.questions.length) {
      k.done = true;
      c.burned = c.burnedNext;
      c.burnedNext = [];
      if (k.wins === k.questions.length) {
        c.medals += COUNCIL_RESULT.cleanMedals;
        this._capoStat('councilsClean');
        const id = this._randomExcuseId({ unowned: true }) || this._randomExcuseId();
        reward = id ? this._gainExcuseCard(id, { silent: true }) : null;
      }
      this.notify(
        k.wins === k.questions.length
          ? `🃏 Consiglio stravinto: 3 risposte su 3! +${COUNCIL_RESULT.winMedals * 3 + COUNCIL_RESULT.cleanMedals} 🎖️${reward ? ` e una carta: “${EXCUSE_CARDS[reward.id].name}”` : ''}`
          : `🃏 Consiglio finito: ${k.wins} ${k.wins === 1 ? 'risposta buona' : 'risposte buone'} su ${k.questions.length}.`,
        k.wins ? 'win' : 'error'
      );
    }
    this._emit('sound', win ? 'win' : 'loss');
    if (!this._checkCapoChapter()) {
      this._saveLocal();
      this._emit('stateChange');
    }
    return { ok: true, ...entry, done: k.done, wins: k.wins, reward };
  }

  // --- Ispettore del Consiglio ---

  canTriggerCapoInspector() {
    if (!this.isCapoActive() || this.atMaffucci || this.capoInspectorAlert?.active) return false;
    if (!this._ensureCapoStarted() || this.capo.today.inspector) return false;
    if (this.inpsAlert?.active || this.dadAlert?.active) return false;
    const need = this.capoNeeds('inspectorEscapes') || this.questNeeds('asc_inspectorEscape');
    const cut = this._epochRule('dudu')?.inspectorSuspicionCut || 0; // Epoca dei Dudu: l'Ispettore arriva prima
    return this.capo.suspicion >= (need ? CAPO_INSPECTOR.questMinSuspicion : Math.max(CAPO_INSPECTOR.questMinSuspicion, CAPO_INSPECTOR.minSuspicion - cut));
  }

  triggerCapoInspector({ force = false } = {}) {
    if (!force && !this.canTriggerCapoInspector()) return false;
    if (!this.isCapoActive()) return false;
    this._ensureCapoStarted();
    this.capo.today.inspector = true;
    const inspectorSecs = CAPO_INSPECTOR.seconds + this.getCapoPrivilegeValue('alibi');
    this.capoInspectorAlert = { active: true, timeLeft: inspectorSecs };
    const line = CAPO_INSPECTOR.lines[Math.floor(Math.random() * CAPO_INSPECTOR.lines.length)];
    this._emit('sound', 'alert');
    this._emit('capoInspectorChange', this.capoInspectorAlert);
    this.notify(`🕵️ L’ISPETTORE DEL CONSIGLIO è alla Reggia: “${line}” Corri alla SCRIVANIA DELL’ALIBI nella Sala del Trono (${inspectorSecs}s)!`, 'error');
    this._saveLocal();
    return true;
  }

  escapeCapoInspector() {
    if (!this.capoInspectorAlert?.active) return;
    this.capoInspectorAlert = { active: false, timeLeft: 0 };
    const c = this.capo;
    c.suspicion = Math.max(0, c.suspicion + CAPO_INSPECTOR.escapeSuspicion);
    this._capoStat('inspectorEscapes');
    this.trackStory('inspectorEscape');
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._emit('capoInspectorChange', this.capoInspectorAlert);
    this.notify('📊 L’Ispettore ti trova alla scrivania davanti a un foglio Excel pieno di numeri: “Mi scusi Capo, non la disturbo.” Il Sospetto scende!', 'win');
    if (!this._checkCapoChapter()) {
      this._saveLocal();
      this._emit('stateChange');
    }
  }

  failCapoInspector() {
    if (!this.capoInspectorAlert?.active) return;
    this.capoInspectorAlert = { active: false, timeLeft: 0 };
    const c = this.capo;
    const fine = Math.min(this.money, this.getScaledPrice(CAPO_INSPECTOR.fine));
    this.money -= fine;
    c.suspicion = Math.min(100, c.suspicion + CAPO_INSPECTOR.caughtSuspicion);
    const pool = Object.keys(c.excuses).filter((id) => !c.burned.includes(id));
    const burned = pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    if (burned) c.burned.push(burned);
    this._emit('sound', 'loss');
    this._emit('capoInspectorChange', this.capoInspectorAlert);
    this._emit('chipsChange', { chips: this.money, delta: -fine });
    this.notify(
      `🕵️ L’Ispettore ti becca lontano dalla scrivania! Multa -${formatNum(fine)} €, Sospetto in salita${burned ? ` e la scusa “${EXCUSE_CARDS[burned].name}” è bruciata per il prossimo Consiglio` : ''}.`,
      'error'
    );
    this._saveLocal();
    this._emit('stateChange');
  }

  // === GIOCHI DEL CAPO STILE CASINÒ ONLINE (v5.51.0): Dice, Limbo, Keno ===
  // Il risultato lo estrae sempre GameState. Puntate Reali, niente rank.

  _capoStakeWin(stake, mult) {
    const winMult = this.getMercoldiMultiplier() * minigameWinMultiplier(this.getEffortMultiplier());
    return mult > 0 ? Math.max(1, Math.round(stake * mult * winMult)) : 0;
  }

  /** Vincita dei giochi stile casinò: statistiche e, la prima volta al giorno da ×10 in su, una Scusa rara. */
  _capoStakeAfter(stake, payout, mult) {
    let card = null;
    if (payout > stake) {
      this._capoStat('stakeWins');
      if (mult >= CAPO_STAKE_CARD_MULT && !this.capo.today.stakeCard) {
        const id = this._randomExcuseId({ rare: true });
        if (id) {
          this.capo.today.stakeCard = true;
          card = { ...this._gainExcuseCard(id, { silent: true }), name: EXCUSE_CARDS[id].name };
        }
      }
    }
    return card;
  }

  /** Dice del Re: soglia 0–100, over = "sopra". */
  playCapoDice(stakeEuro, target, over = true) {
    const chance = capoDiceChance(target, over);
    if (chance < CAPO_DICE.minChance || chance > CAPO_DICE.maxChance) return { ok: false, reason: 'Scegli una soglia tra 2 e 98.' };
    const chk = this._capoGameStake(stakeEuro, this.getMaxRoyalBet());
    if (!chk.ok) return chk;
    const { stake } = chk;
    if (stake <= 0) return { ok: false, reason: 'Scegli una puntata.' };
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const roll = capoDiceRoll();
    const t = Number(target);
    const win = over ? roll > t : roll < t;
    const mult = capoDicePays(chance);
    const payout = win ? this._capoStakeWin(stake, mult) : 0;
    this._capoStat('dice');
    if (win) this._capoStat('diceWins');
    const card = this._capoStakeAfter(stake, payout, win ? mult : 0);
    this._capoGameSettle('capoDice', stake, payout, GAME_MINUTES.capoDice);
    return { ok: true, stake, payout, delta: payout - stake, roll, win, mult, card };
  }

  /** Limbo del Re: vinci puntata × obiettivo se il risultato arriva almeno all'obiettivo. */
  playCapoLimbo(stakeEuro, target) {
    const x = Math.floor(Number(target) * 100) / 100;
    if (!(x >= CAPO_LIMBO.minTarget && x <= CAPO_LIMBO.maxTarget)) return { ok: false, reason: 'Obiettivo tra ×1,01 e ×1.000.000.' };
    const chk = this._capoGameStake(stakeEuro, this.getMaxRoyalBet());
    if (!chk.ok) return chk;
    const { stake } = chk;
    if (stake <= 0) return { ok: false, reason: 'Scegli una puntata.' };
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const result = capoLimboResult();
    const win = result >= x;
    const payout = win ? this._capoStakeWin(stake, x) : 0;
    this._capoStat('limbo');
    if (win && x >= 3) this._capoStat('limboHigh');
    const card = this._capoStakeAfter(stake, payout, win ? x : 0);
    this._capoGameSettle('limbo', stake, payout, GAME_MINUTES.limbo);
    return { ok: true, stake, payout, delta: payout - stake, result, win, mult: x, card };
  }

  /** Keno della Serra: picks = numeri 1..40 scelti (da 1 a 10), risk low|medium|high. */
  playCapoKeno(stakeEuro, picks, risk = 'medium') {
    const list = [...new Set((Array.isArray(picks) ? picks : []).map((n) => Math.floor(Number(n))))].filter((n) => n >= 1 && n <= CAPO_KENO.tiles);
    if (!list.length || list.length > CAPO_KENO.maxPicks) return { ok: false, reason: 'Scegli da 1 a 10 vasi.' };
    const chk = this._capoGameStake(stakeEuro, this.getMaxRoyalBet());
    if (!chk.ok) return chk;
    const { stake } = chk;
    if (stake <= 0) return { ok: false, reason: 'Scegli una puntata.' };
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const drawn = capoKenoDraw();
    const hits = list.filter((n) => drawn.includes(n)).length;
    const mult = capoKenoPays(list.length, risk)[hits] || 0;
    const payout = this._capoStakeWin(stake, mult);
    this._capoStat('keno');
    if (hits >= 5) this._capoStat('kenoBig');
    const card = this._capoStakeAfter(stake, payout, mult);
    this._capoGameSettle('keno', stake, payout, GAME_MINUTES.keno);
    return { ok: true, stake, payout, delta: payout - stake, drawn, hits, mult, card };
  }


// --- Capo della Serra · Autunno (v5.48.0) ---------------------------------------

  /** Puntate dei giochi Reali: le solite 3 più la puntata del Re (MAX × ROYAL_STAKE_MULT). */
  getRoyalBetPresets() {
    const p = this.getGameBetPresets();
    return [...p, Math.round(p[p.length - 1] * ROYAL_STAKE_MULT)];
  }

  getMaxRoyalBet() {
    return Math.round(this.getMaxGameBet() * ROYAL_STAKE_MULT);
  }

  /** Primo tiro di un gioco Reale in questa Stagione: conta per "Prova N giochi Reali". */
  trackCapoRoyal(game) {
    if (!this.isCapoActive() || !this._ensureCapoStarted()) return;
    const k = `royal_${game}`;
    if (this.capo.seasonStats[k]) return;
    this._capoStat(k);
    this._capoStat('royalTried');
    this._checkCapoChapter();
  }

  /** Controlli comuni dei giochi del Capo: restituisce la puntata vera (o un errore). */
  _capoGameStake(stakeEuro, maxBet) {
    if (!this.isCapoActive()) return { ok: false, reason: 'Questo gioco è un privilegio dei capi del Maffucci (dal Capo Operaio in su).' };
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}: è ora di andare a letto.` };
    const requested = Math.max(0, Math.floor(Number(stakeEuro) || 0));
    const stake = Math.min(maxBet, requested);
    if (stake > 0 && !this.canAfford(stake)) return { ok: false, reason: 'Fondi insufficienti per questa puntata!' };
    return { ok: true, stake, ratio: requested > 0 ? stake / requested : 1 };
  }

  _capoGameSettle(category, stake, payout, minutes) {
    if (payout > 0) {
      this.money += payout;
      this.totalWon += Math.max(0, payout - stake);
      this._emit('sound', payout >= stake * 3 ? 'jackpot' : payout > stake ? 'win' : 'click');
    } else this._emit('sound', 'loss');
    this.recordLedger(category, { spent: stake, won: payout, play: true });
    if (this.dayPhase !== DayPhase.MORNING) this.advanceClock(minutes);
    this._emit('chipsChange', { chips: this.money, delta: payout - stake });
    if (!this._checkCapoChapter()) {
      this._saveLocal();
      this._emit('stateChange');
    }
  }

  /** Banco del Re: il Berò mette il fondo e fa il banco contro i bot. */
  playKingBankRound(fundEuro) {
    const chk = this._capoGameStake(fundEuro, this.getMaxRoyalBet());
    if (!chk.ok) return chk;
    const { stake } = chk;
    if (stake <= 0) return { ok: false, reason: 'Serve un fondo per aprire il banco.' };
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const round = playKingBankRoundEngine(Math.random, stake);
    const winMult = this.getMercoldiMultiplier() * minigameWinMultiplier(this.getEffortMultiplier());
    const raw = kingBankPayout(stake, round.bankNet);
    const payout = raw > 0 ? Math.max(1, Math.round(raw * winMult)) : 0;
    this._capoStat('kingBank');
    this._capoGameSettle('kingBank', stake, payout, GAME_MINUTES.kingBank);
    return { ok: true, stake, payout, delta: payout - stake, round };
  }

  /** Slot del Re e Roulette Imperiale: stesso rank e stesso Estratto Conto del gioco base. */
  recordRoyalRound(game, stakeEuro, rawMult, { minutes } = {}) {
    const chk = this._capoGameStake(stakeEuro, this.getMaxRoyalBet());
    if (!chk.ok) return chk;
    const { stake } = chk;
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const payout = rawMult > 0 ? Math.max(1, Math.round(stake * rawMult * this.getGameWinMultiplier(game))) : 0;
    if (payout > 0 && this.isMercoldi()) this.mercoldiWins += 1;
    this.trackCapoRoyal(game);
    this._capoGameSettle(game, stake, payout, minutes ?? GAME_MINUTES[game] ?? 3);
    return { ok: true, stake, payout, delta: payout - stake };
  }

  // === CAPO DELLA SERRA · INVERNO (v5.49.0) ===

  /** Torre di Bancali: floors = piani incassati (0 = crollata). */
  recordPalletTowerRound(stakeEuro, floors) {
    const chk = this._capoGameStake(stakeEuro, this.getMaxGameBet());
    if (!chk.ok) return chk;
    const { stake, ratio } = chk;
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    const n = Math.max(0, Math.min(PALLET_TOWER.floors, Math.floor(floors || 0)));
    const winMult = this.getMercoldiMultiplier() * minigameWinMultiplier(this.getEffortMultiplier());
    const raw = stake * PALLET_TOWER.pays[n];
    const payout = raw > 0 ? Math.max(1, Math.round(raw * ratio * winMult)) : 0;
    this._capoStat('tower');
    if (n >= 6) this._capoStat('towerHigh');
    this._capoGameSettle('palletTower', stake, payout, GAME_MINUTES.palletTower);
    return { ok: true, stake, payout, delta: payout - stake, floors: n };
  }

  /** Corte aperta: il portone d'oro si apre agli amici online (stato mandato alla lobby). */
  isCapoCourtOpen() {
    // Epoca del Re (v5.96.0): Corte sempre aperta.
    return this.isCapoActive() && (Boolean(this.capo.courtOpen) || Boolean(this._epochRule('king')));
  }

  /** Epoca del Re: la Corte è aperta per regola e non si chiude (v5.113.1). */
  isCapoCourtForced() {
    return this.isCapoActive() && Boolean(this._epochRule('king'));
  }

  setCapoCourt(open) {
    if (!this.isCapoActive()) return { ok: false };
    if (this.isCapoCourtForced()) {
      this.capo.courtOpen = true;
      this.trackCapo('court');
      return { ok: true, open: true, forced: true };
    }
    this.capo.courtOpen = Boolean(open);
    if (this.capo.courtOpen) this.trackCapo('court');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, open: this.capo.courtOpen };
  }

  /** Il Re online con la Corte aperta (dalla lobby): { id, name } oppure null. Non salvato. */
  setCourtHost(host) {
    const prev = this._courtHost?.id || null;
    this._courtHost = host?.id ? { id: String(host.id), name: String(host.name || 'il Re') } : null;
    if ((this._courtHost?.id || null) !== prev) this._emit('stateChange');
  }

  getCourtHost() {
    return this._courtHost || null;
  }

  /** Entra nell'Ala Reale: il Capo sempre, gli altri da ospiti della Corte (finché c'è il flag dev, solo i dev). */
  canEnterRoyalWing() {
    return this.isCapoActive() || Boolean(this._courtHost);
  }

  isCourtGuest() {
    return !this.isCapoActive() && this.canEnterRoyalWing();
  }

  /** Ospite al Banco del Re: una mano con le sue puntate e la sua economia. */
  startGuestBankHand(stakeEuro) {
    if (!this.isCourtGuest()) return { ok: false, reason: 'Il Banco del Re accetta ospiti solo con la Corte aperta.' };
    if (this._guestBank && !this._guestBank.hand.done) return { ok: true, hand: this._guestBank.hand };
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}: è ora di andare a letto.` };
    const requested = Math.max(0, Math.floor(Number(stakeEuro) || 0));
    const stake = Math.min(this.getMaxGameBet(), requested);
    if (stake <= 0 || !this.canAfford(stake)) return { ok: false, reason: 'Fondi insufficienti per questa puntata!' };
    this.markGameplayAction();
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.money -= stake;
    this._guestBank = { stake, ratio: stake / requested, hand: dealGuestHand(Math.random) };
    this._emit('chipsChange', { chips: this.money, delta: -stake });
    if (this._guestBank.hand.done) return { ok: true, hand: this._guestBank.hand, end: this._finishGuestBank() };
    return { ok: true, hand: this._guestBank.hand };
  }

  guestBankHit() {
    const g = this._guestBank;
    if (!g || g.hand.done) return null;
    g.hand.cards.push(drawBankCard(Math.random));
    if (handTotal(g.hand.cards).total >= 21) return { hand: g.hand, end: this._finishGuestBank() };
    return { hand: g.hand };
  }

  guestBankStand() {
    const g = this._guestBank;
    if (!g || g.hand.result) return null;
    return { hand: g.hand, end: this._finishGuestBank() };
  }

  _finishGuestBank() {
    const g = this._guestBank;
    const res = finishGuestHand(Math.random, g.hand);
    const winMult = this.getMercoldiMultiplier() * minigameWinMultiplier(this.getEffortMultiplier());
    const payout = res.mult > 1 ? Math.max(1, Math.round(g.stake * res.mult * g.ratio * winMult)) : Math.round(g.stake * res.mult);
    if (payout > 0) {
      this.money += payout;
      this.totalWon += Math.max(0, payout - g.stake);
    }
    this._emit('sound', payout > g.stake ? 'win' : payout === g.stake ? 'click' : 'loss');
    this.recordLedger('kingBank', { spent: g.stake, won: payout, play: true });
    if (this.dayPhase !== DayPhase.MORNING) this.advanceClock(GAME_MINUTES.kingBank);
    this._emit('chipsChange', { chips: this.money, delta: payout });
    this._saveLocal();
    this._emit('stateChange');
    return { ...res, stake: g.stake, payout, delta: payout - g.stake };
  }

  /**
   * Visita alla Corte del Re (v5.99.0, Fase 5): la prima volta al giorno che un ospite entra nella Sala
   * dei Banchetti o fa la foto sul trono riceve un regalo del Re (soldi sulla sua economia e +5% di oggi).
   */
  claimCourtVisit() {
    if (!this.isCourtGuest() || this.todayFlags.courtVisited) return null;
    const host = this.getCourtHost();
    this.todayFlags.courtVisited = true;
    const euro = this.getScaledReward(COURT_VISIT.euroBase);
    this.money += euro;
    this.todayFlags.dailyBonusPct = (this.todayFlags.dailyBonusPct || 0) + COURT_VISIT.bonusPct;
    this.courtVisits = (this.courtVisits || 0) + 1;
    this.trackStory('courtVisit');
    this._emit('chipsChange', { chips: this.money, delta: euro });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`👑 Regalo della Corte di ${host?.name || 'un Re'}: +${formatNum(euro)} € e +${COURT_VISIT.bonusPct}% su tutto oggi!`, 'win');
    this._checkAchievements();
    return { hostId: host?.id || null, euro };
  }

  /** Il Re riceve un ospite a Corte: +1 🎖️ Medaglia, fino a COURT_VISIT.kingMedalsPerDay al giorno. */
  receiveCourtVisit(guestName) {
    if (!this.isCapoCourtOpen()) return null;
    const t = this.capo.today;
    if ((t.courtVisits || 0) >= COURT_VISIT.kingMedalsPerDay) return { capped: true, name: guestName };
    t.courtVisits = (t.courtVisits || 0) + 1;
    this.capo.medals = (this.capo.medals || 0) + 1;
    this._capoStat('courtGuests');
    this._saveLocal();
    this._emit('stateChange');
    this._checkAchievements();
    return { medal: 1, name: guestName };
  }

  /** Il Re riceve la commissione per la mano di un ospite (sulla sua economia, mai soldi dell'ospite). */
  receiveCourtBankHand(guestName) {
    if (!this.isCapoCourtOpen()) return null;
    const t = this.capo.today;
    if ((t.bankGuests || 0) >= KING_BANK.guestCommissionsPerDay) return { capped: true, name: guestName };
    t.bankGuests = (t.bankGuests || 0) + 1;
    const presets = this.getGameBetPresets();
    const fee = Math.max(1, Math.round(presets[presets.length - 1] * KING_BANK.guestCommission));
    this.money += fee;
    this._capoStat('bankGuests');
    this._emit('chipsChange', { chips: this.money, delta: fee });
    if (!this._checkCapoChapter()) {
      this._saveLocal();
      this._emit('stateChange');
    }
    return { fee, name: guestName };
  }

  /** Passa alla Stagione dopo (con la sua storia). */
  _advanceCapoSeason() {
    const c = this.capo;
    const next = getCapoSeason(c.season + 1, c.mandate);
    if (!next) return false;
    c.season += 1;
    c.chapter = 1;
    c.seasonStats = {};
    c.suspicion = CAPO_SUSPICION.start;
    this.notify(`${next.icon} Comincia l’${next.name} da ${this.getCapoTitle()}! ${next.intro}`, 'win');
    return true;
  }

  devCapoSeason(id) {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    const s = getCapoSeason(Number(id));
    if (!s) return { ok: false };
    this.capo.season = s.id;
    this.capo.chapter = 1;
    this.capo.seasonStats = {};
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  devCapoCouncil() {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    this.capo.council = this._rollCapoCouncil();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  devCapoInspector() {
    if (!this.devMode) return { ok: false };
    if (this.atMaffucci) return { ok: false, message: 'Torna alla Reggia: l’Ispettore arriva a casa.' };
    if (this.capo?.today) this.capo.today.inspector = false;
    return { ok: this.triggerCapoInspector({ force: true }) };
  }

  /** DEV: diventa subito Capo della Serra (salta l'arco del Maffucci). */
  devBecomeCapo() {
    if (!this.devMode) return { ok: false, message: 'Serve il flag dev.' };
    this.maffucci.devSim = true;
    this.maffucci.callSeen = true;
    this.maffucci.chapter = MAFFUCCI_CHAPTERS.length + 1;
    this.maffucci.isCapo = true;
    this._ensureCapoStarted();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  devSetCapoSuspicion(v) {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    this.capo.suspicion = Math.max(0, Math.min(100, Number(v) || 0));
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  devAddCapoMedals(n = 5) {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    this.capo.medals += n;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** DEV: chiude subito la giornata del Capo (senza dormire) e, se serve, la settimana. */
  devCapoCloseWeek() {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    this.capo.weekProd = Math.max(this.capo.weekProd, this.getCapoWeekQuota());
    this._capoCloseWeek();
    this._checkCapoChapter();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  /** DEV: chiude il Mandato e apre subito il successivo (come salire di grado). */
  devCapoNextMandate() {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    this._openNextCapoMandate();
    return { ok: true };
  }

  devSkipCapoChapter() {
    if (!this.devMode || !this._ensureCapoStarted()) return { ok: false };
    const st = this.getCapoStatus();
    if (!st?.chapter) return { ok: false };
    for (const r of st.reqs) {
      if (r.key === 'dudus') while (this.capo.dudus.length < r.need) this.hireCapoDudu({ free: true });
      else this.capo.seasonStats[r.key] = Math.max(this.capo.seasonStats[r.key] || 0, r.need);
    }
    this._checkCapoChapter();
    return { ok: true };
  }

  devResetCapo() {
    if (!this.devMode) return { ok: false };
    this.capo = this._sanitizeCapo(null);
    this._ensureCapoStarted();
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  }

  // === FESTA A SORPRESA (v5.34.0): missione "Festeggia (o schiva) il compleanno" ===
  // Al risveglio la casa è al buio e in Cucina c'è solo la torta; entrando si accendono le luci,
  // 20 Friggitore ballano e arriva il popup: è il TUO compleanno, il saldo raddoppia.

  _hasOpenBirthdayQuest() {
    const quest = this.getNextChapterQuest();
    return Boolean(quest.type === 'chapter' && quest.reqs.some((r) => r.key === 'story_birthday' && !r.done));
  }

  /** 'dark' (luci spente, torta in Cucina), 'party' (festa in corso), oppure null. */
  getSurprisePartyStage() {
    const p = this.todayFlags?.surpriseParty;
    return p && p.day === this.dayNumber && p.stage !== 'done' ? p.stage : null;
  }

  _ensureSurpriseParty() {
    if (this.todayFlags?.surpriseParty || this.dayPhase !== DayPhase.MORNING) return false;
    // Un compleanno vero oggi basta per la missione: niente festa a sorpresa.
    if (this.friendBirthday || !this._hasOpenBirthdayQuest()) return false;
    this.todayFlags.surpriseParty = { day: this.dayNumber, stage: 'dark' };
    this._saveLocal();
    this._emit('stateChange');
    this._emit('surprisePartyChange', { stage: 'dark' });
    this.notify('🕯️ Che succede? Le luci sono tutte spente… e in Cucina brilla qualcosa.', 'info');
    return true;
  }

  /** Il giocatore entra in Cucina al buio: luci accese e festa. */
  startSurpriseParty() {
    const p = this.todayFlags?.surpriseParty;
    if (!p || p.day !== this.dayNumber || p.stage !== 'dark') return false;
    p.stage = 'party';
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('surprisePartyChange', { stage: 'party' });
    this._emit('stateChange');
    return true;
  }

  /** Il regalo della festa: il saldo raddoppia e la missione del compleanno è fatta. */
  claimSurpriseBirthday() {
    const p = this.todayFlags?.surpriseParty;
    if (!p || p.day !== this.dayNumber || p.stage !== 'party') return { ok: false, message: 'Nessuna festa in corso.' };
    p.stage = 'done';
    const gift = Math.max(0, Math.round(this.money || 0));
    this.money += gift;
    this.totalWon += gift;
    this.todayFlags.dailyBonusPct += 10;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: gift });
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._emit('stateChange');
    this._emit('surprisePartyChange', { stage: 'done' });
    this.notify(`🎂 Buon compleanno, Berò! La Friggitora ti regala il saldo raddoppiato: +${formatNum(gift)} €!`, 'win');
    return { ok: true, gift };
  }

  _ensureFamilyFuel() {
    if (!this.hasMaffucciCard() || this.getFamilyFuel()) return false;
    const quest = this.getNextChapterQuest();
    const req = quest.type === 'chapter' ? quest.reqs.find((r) => r.key === 'story_maffucci' && !r.done) : null;
    if (!req) return false;
    // Arriva se oggi la Carta non si può usare, e comunque almeno un giorno ogni 3 finché la missione è aperta.
    const last = this.familyFuelLastDay || 0;
    // Dopo un Prestigio i giorni ripartono da capo: in quel caso vale come "passati 3 giorni".
    const every3 = this.dayNumber < last || this.dayNumber - last >= 3;
    if (!every3 && this._maffucciUsableToday()) return false;
    const [have, need] = String(req.progress || '0/1').split('/').map((x) => parseInt(String(x).replace(/\D/g, ''), 10) || 0);
    const missing = Math.max(1, need - have);
    const count = Math.min(MAFFUCCI_FAMILY.length, missing + 2 + (this.dayNumber % 2));
    const pool = [...MAFFUCCI_FAMILY];
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = (this.dayNumber * 7 + i * 13) % (i + 1);
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.todayFlags.familyFuel = { day: this.dayNumber, options: pool.slice(0, count).map((p) => p.id), paid: [] };
    this.familyFuelLastDay = this.dayNumber;
    this._saveLocal();
    this._emit('stateChange');
    this.notify('⛽ La famiglia chiede la benzina! Oggi puoi strisciare la Carta del Maffucci per i parenti (📱 Bollette).', 'info');
    return true;
  }

  payFamilyFuel(relId) {
    const ff = this.getFamilyFuel();
    const rel = MAFFUCCI_FAMILY.find((p) => p.id === relId);
    if (!ff || !rel || !ff.options.includes(relId)) return { ok: false, message: 'Oggi nessun parente ti ha chiesto la benzina.' };
    if (ff.paid.includes(relId)) return { ok: false, message: `Hai già pagato la benzina ${rel.label}!` };
    ff.paid.push(relId);
    this.maffucciCardLastUsedDay = this.dayNumber;
    this.todayFlags.dailyBonusPct += 2;
    const bossAdded = this.adjustBossSuspicion(MAFFUCCI_FAMILY_SUSPICION);
    this.markGameplayAction();
    this._saveLocal();
    this._emit('sound', 'win');
    this._emit('stateChange');
    const msg = `💳 Benzina pagata ${rel.label} con la Carta del Maffucci! +2% morale.${this._bossSuspicionNote(bossAdded)}`;
    this.notify(msg, 'win');
    return { ok: true, message: msg };
  }

  useMaffucciCardForJeepRate() {
    if (!this.hasMaffucciCard()) {
      return { ok: false, message: 'Sblocca Prestigio 1 per ottenere la Carta del Maffucci!' };
    }
    const cd = this.getMaffucciCooldownLeft();
    if (cd > 0) {
      return {
        ok: false,
        message: `💳 Carta del Maffucci in raffreddamento! Potrai riutilizzarla tra ${cd} ${cd === 1 ? 'giorno' : 'giorni'}.`,
      };
    }
    const remaining = this.getJeepRemainingDebt();
    if (!this.jeep.owned || remaining <= 0) {
      return { ok: false, message: 'Nessuna rata Jeep da pagare!' };
    }

    const amount = Math.min(this.jeep.dailyRate * 2, remaining);
    this.maffucciCardLastUsedDay = this.dayNumber;
    this.jeep.paidAmount += amount;
    if (this.jeep.missedPayments > 0) {
      this.jeep.missedPayments = Math.max(0, this.jeep.missedPayments - 1);
    }
    const bossAdded = this.adjustBossSuspicion(MAFFUCCI_DAD_SUSPICION_DELTA);
    this.markGameplayAction();

    const left = this.getJeepRemainingDebt();
    let msg = '';
    if (left <= 0) {
      this.jeep.financed = false;
      this.jeep.missedPayments = 0;
      msg = `💳 Carta del Maffucci: ultime rate saldate (${formatNum(amount)} € a 0 €)! Jeep 100% TUA!${this._bossSuspicionNote(bossAdded)}`;
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      msg = `💳 Strisciata la Carta del Maffucci: pagati ${formatNum(amount)} € di rate Jeep a 0 € (residuo: ${formatNum(left)} €)!${this._bossSuspicionNote(bossAdded)}`;
      this._emit('sound', 'win');
    }

    this._saveLocal();
    this._emit('stateChange');
    this._checkAchievements();
    this.notify(msg, 'win');
    return { ok: true, amount, remaining: left, message: msg, bossSuspicion: this.bossSuspicion };
  }

  getCurrentChapter() {
    const statuses = this.getChapterStatuses();
    let current = statuses[0];
    for (const s of statuses) {
      if (s.claimed) current = s;
    }
    return current;
  }

  hasClaimableChapter() {
    return this.getChapterStatuses().some((c) => c.claimable);
  }

  claimChapter(chapterId) {
    const st = this.getChapterStatuses().find((c) => c.id === chapterId);
    if (!st || !st.claimable) return { ok: false, message: 'Requisiti capitolo non ancora completati!' };
    this.claimedChapters.push(st.id);
    if (st.rewardEuro > 0) {
      this.money += st.rewardEuro;
      this.totalWon += st.rewardEuro;
      this._recordIsoWeekProfit(st.rewardEuro);
    }
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: st.rewardEuro });
    const firstAct = (this.prestigeStars || 0) === 0 && (this.ascensionLevel || 0) === 0;
    for (const { item } of firstAct ? getAvatarRewardsForChapter(st.id) : []) {
      this.notify(`👔 Nuovo stile sbloccato nell’Armadio: ${item.icon} ${item.name}!`, 'win');
    }
    this._emit('stateChange');
    this.notify(`🏆 Capitolo ${st.num} Sbloccato: ${st.icon} ${st.name} (+${formatNum(st.rewardEuro)} €)!`, 'win');
    this._ensureQuestBill();
    this._ensureFamilyFuel();
    this._ensureJuveFriendly();
    this._ensureCapoStarted();
    return { ok: true, chapter: st };
  }

  canPrestige() {
    // v5.117.0: al Prestigio 5 l'Atto chiuso porta all'Ascensione, non a un sesto Prestigio
    return (this.prestigeStars || 0) < MAX_PRESTIGE && this.claimedChapters.includes('cap5');
  }

  /** Premi pronti da riscattare: capitoli, traguardi del Ricettario e sfide settimanali. */
  countClaimableRewards() {
    const chapters = this.getChapterStatuses().filter((c) => c.claimable).length;
    const recipes = this.getRecipeMilestonesStatus().filter((m) => m.claimable).length;
    const weekly = this.getWeeklyChallenges().filter((c) => !c.claimed && c.progress >= c.target).length;
    return chapters + recipes + weekly;
  }

  /**
   * Raccogli tutto (v5.40.0): riscatta insieme tutti i premi pronti, con un solo avviso.
   * I capitoli si riscattano in fila (riscattarne uno può rendere pronto il successivo).
   */
  claimAllRewards() {
    const startMoney = this.money;
    const done = [];
    const realNotify = this.notify;
    const kept = [];
    // Gli avvisi dei singoli premi diventano una riga sola; restano quelli degli oggetti sbloccati.
    this.notify = (msg, tone) => {
      if (/^👔/.test(String(msg))) kept.push([msg, tone]);
    };
    try {
      for (let guard = 0; guard < 10; guard += 1) {
        const ch = this.getChapterStatuses().find((c) => c.claimable);
        if (!ch || !this.claimChapter(ch.id).ok) break;
        done.push(`${ch.icon} Cap.${ch.num}`);
      }
      for (const m of this.getRecipeMilestonesStatus().filter((x) => x.claimable)) {
        if (this.claimRecipeMilestone(m.count).ok) done.push(`📖 ${m.title}`);
      }
      for (const c of this.getWeeklyChallenges().filter((x) => !x.claimed && x.progress >= x.target)) {
        if (this.claimWeeklyChallenge(c.id).ok) done.push(`🎯 ${c.title}`);
      }
    } finally {
      this.notify = realNotify;
    }
    if (!done.length) return { ok: false, message: 'Nessun premio pronto da raccogliere.' };
    const gained = this.money - startMoney;
    this.notify(`🎁 Raccolti ${done.length} premi (+${formatNum(gained)} €): ${done.join(' · ')}`, 'win');
    for (const [msg, tone] of kept) this.notify(msg, tone);
    return { ok: true, count: done.length, gained };
  }

  triggerPrestige() {
    if (!this.canPrestige()) {
      return { ok: false, message: 'Completa prima il Capitolo 5 dell’Atto in corso!' };
    }
    const cardTotalBefore = this.getCardPrestigeTotal();
    const nextStars = (this.prestigeStars || 0) + 1;
    const unlockedTier = getPrestigeTierByStars(nextStars);
    const ascEcon = getAscensionEconomyMultiplier(this.ascensionLevel || 0);
    // Leggenda del Patron: 🪙 dell'Editto chiuso, soldi di partenza delle Reliquie, nuova scelta.
    const actPts = Math.max(0, Math.round(this.getLegendBonus('actPts')));
    const startCashMult = 1 + (Math.max(0, this.getLegendBonus('startCash')) + (this.getDejaValue?.('salvadanaio') || 0)) / 100;
    const closedEdict = this.legend?.edict ? getEdictById(this.legend.edict) : null;
    this._logProgress('prestige', { to: nextStars });
    const kept = {
      prestigeStars: nextStars,
      ascensionLevel: this.ascensionLevel || 0,
      patronPoints: (this.patronPoints || 0) + actPts,
      legend: this._nextLegend({ legendary: nextStars === ASCENSION_MIN_PRESTIGE }),
      maffucci: this.maffucci,
      capo: this._capoForNewRun(),
      life: this._lifeForNewRun(),
      daily: this.daily,
      guide: this.guide,
      mailRead: [...(this.mailRead || [])],
      progressLog: [...(this.progressLog || [])],
      radioBlockedTracks: [...(this.radioBlockedTracks || [])],
      radioExtendedTracks: [...(this.radioExtendedTracks || [])],
      patronTalents: [...(this.patronTalents || [])],
      patronBlessings: this.patronBlessings || 0,
      constellation: this.constellation,
      grandMaster: this.grandMaster,
      empire: this.empire,
      rebellion: this.rebellion,
      spa: this.spa,
      moon: this.moon,
      dream: this.dream, // 🌅 Il Risveglio (v6.9.0)
      activePacts: [...(this.activePacts || [])],
      houseTheme: this.houseTheme || 'classic',
      patronPurchases: [...(this.patronPurchases || [])],
      trialDraw: this.trialDraw ? { ...this.trialDraw } : null,
      ascStats: { ...(this.ascStats || {}) },
      money: Math.round((nextStars >= 2 ? 1500 : INITIAL_MONEY) * ascEcon * startCashMult),
      hasSpeedShoes: nextStars >= 2 || this.hasAscension(1),
      hasRadio: Boolean(this.hasRadio),
      hasWardrobe: Boolean(this.hasWardrobe),
      maffucciCardLastUsedDay: 0,
      discoveredDishes: [...this.discoveredDishes],
      claimedRecipeMilestones: [],
      cardCollection: { ...this.cardCollection },
      cardSetsSeen: [...this.cardSetsSeen],
      achievements: [...this.achievements],
      vipTitles: [...this.vipTitles],
      activeVipTitle: this.activeVipTitle,
      personalRecords: { ...this.personalRecords },
      gameRankXp: { ...(this.gameRankXp || {}) },
      storyVersion: STORY_VERSION,
      progressionVersion: PROGRESSION_VERSION,
      economyVersion: ECONOMY_VERSION,
      storyStats: { dishesAtStart: this.discoveredDishes.length, plays: {} },
      npcXp: { friggitora: 0, polpo: 0, marika: 0 },
      isoWeekId: this.isoWeekId,
      isoWeekProfit: this.isoWeekProfit,
      playtimeSeconds: Math.floor(this.playtimeSeconds || 0),
      winStreak: this.winStreak || 0,
      courtVisits: this.courtVisits || 0,
      bestWinStreak: this.bestWinStreak || 0,
      avatarOwned: [...(this.avatarOwned || [])],
      avatarEquipped: { ...(this.avatarEquipped || DEFAULT_AVATAR_EQUIPPED) },
    };
    this._applySaveObject(kept, true);
    if (this.getDejaLevel?.('chiavi')) this.scooterOwned = true; // 💭 Chiavi nel cassetto (v6.10.0)
    // Yacht di Viareggio (Prova del Mare): si riparte col Liberty e la Jeep già pagata.
    if (this.hasPatronPurchase('viareggio_yacht')) {
      this.scooterOwned = true;
      this.jeep = { ...createDefaultJeepState(), owned: true, financed: false, paidAmount: 0, totalCost: 0, dailyRate: 0 };
      this._saveLocal();
      this._emit('unlocksChanged');
    }
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    const tierTxt = unlockedTier
      ? ` ${unlockedTier.icon} ${unlockedTier.title}: ${unlockedTier.shortUnlock}!`
      : '';
    this.notify(
      `⭐ PRESTIGIO ${nextStars} ATTIVATO! (+${nextStars * 20}% permanente su tutto · Cap bonus salito a ${this.getMaxPassiveBonusPct()}%!)${tierTxt}`,
      'win'
    );
    if (actPts > 0 && closedEdict) {
      this.notify(`${closedEdict.icon} ${closedEdict.name} completato: +${actPts} 🪙 Punti Patron!`, 'win');
    }
    this._notifyLegendPending();
    this._checkAchievements();
    this._announceNewCardSets(cardTotalBefore);
    return { ok: true, prestigeStars: nextStars, unlockedTier, unlockedMaffucci: nextStars === 1 };
  }

  _ensurePrestige4DailyHint() {
    if (!this.hasPrestige(2) || this.momAwayDaysLeft > 0) return;
    const keys = ['pranzo', 'merenda', 'cena'];
    if (keys.some((k) => this.mealProgress?.[k]?.hintRevealed)) return;
    const pick = keys[this.dayNumber % keys.length];
    if (this.mealProgress?.[pick]) {
      this.mealProgress[pick].hintRevealed = true;
    }
  }

  // === RICETTARIO DELLA FRIGGITORA (POKÉDEX 71 PIATTI) ===

  recordDiscoveredDish(dishId) {
    if (!dishId || String(dishId).startsWith('junk-') || String(dishId).startsWith('custom-')) return false;
    if (!this.discoveredDishes.includes(dishId)) {
      this.discoveredDishes.push(dishId);
      return true;
    }
    return false;
  }

  getRecipeMilestonesStatus() {
    const count = this.discoveredDishes.length;
    return RECIPE_MILESTONES.map((m) => {
      const claimed = this.claimedRecipeMilestones.includes(m.count);
      return {
        ...m,
        rewardEuro: this.getScaledPrice(m.rewardEuro || 0),
        current: count,
        claimed,
        claimable: !claimed && count >= m.count,
      };
    });
  }

  hasClaimableRecipeMilestone() {
    return this.getRecipeMilestonesStatus().some((m) => m.claimable);
  }

  claimRecipeMilestone(targetCount) {
    const m = this.getRecipeMilestonesStatus().find((x) => x.count === targetCount);
    if (!m || !m.claimable) return { ok: false };
    this.claimedRecipeMilestones.push(m.count);
    this.money += m.rewardEuro;
    this.totalWon += m.rewardEuro;
    this._recordIsoWeekProfit(m.rewardEuro);
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: m.rewardEuro });
    this._emit('stateChange');
    this.notify(`📖 Traguardo Ricettario: ${m.icon} ${m.title} (+${formatNum(m.rewardEuro)} €)!`, 'win');
    return { ok: true };
  }

  // === TV HUB: TG DELLA VERSILIA (FORECAST POLPOCOIN) & SCHEDINA WEEKEND ===

  _rollNextPolpoTrend() {
    const r = Math.random();
    // Missione "Vendi PolpoCoin in guadagno": il mercato tira su (sempre se hai già PolpoCoin).
    if (this.questNeeds('story_coinProfit', 'asc_coinProfit')) {
      if ((this.polpo?.holdings || 0) > 0 || r < 0.7) return 'pump';
    }
    if (r < 0.34) return 'pump';
    if (r < 0.66) return 'dump';
    return 'flat';
  }

  watchDailyTg() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: 'Il TG della Versilia ha chiuso le trasmissioni: vai a dormire!' };
    }
    const trend = this.polpo.nextTrend || 'flat';
    const polpoLv = this.getNpcLevel('polpo');
    const isFever = this.calendarEvent?.id === 'polpo_fever';

    const forecastMap = {
      pump: isFever
        ? '🚀 FEBBRE POLPOCOIN: aria di rally esplosivo domani! Il Polpo sta comprando a mani basse!'
        : '📈 TG FINANZA: domani tira aria di forte rialzo su PolpoCoin!',
      dump: isFever
        ? '📉 ALLARME ROSSO FEBBRE: aria pesantissima per domani su PolpoCoin, occhio al crollo!'
        : '📉 TG FINANZA: venti di ribasso su PolpoCoin domani... meglio fare attenzione!',
      flat: '📊 TG FINANZA: domani giornata tranquilla e laterale sui mercati.',
    };

    const extraPolpoTip =
      polpoLv >= 2
        ? ` 🐙 Dritta del Polpo (Lv.${polpoLv}): "${trend === 'pump' ? 'Metti tutto dentro amico mio!' : trend === 'dump' ? 'Scappa finché sei in tempo!' : 'Giornata da caffè al bar.'}"`
        : '';

    const firstTime = !this.todayFlags.tgWatchedToday;
    if (firstTime) {
      this.todayFlags.tgWatchedToday = true;
      this.markGameplayAction();
      this.recordActivityCategory('tv');
      this.todayFlags.dailyBonusPct += 3;
      this.advanceClock(15);
      this._emit('sound', 'whatsapp');
      this._saveLocal();
      this._emit('stateChange');
    }

    return {
      ok: true,
      firstTime,
      trend,
      forecastText: forecastMap[trend] + extraPolpoTip,
    };
  }

  /** v5.69.0: giornata di Serie A della settimana (10 partite, quote dalla forza vera). */
  getWeekendSchedinaData() {
    const weekNum = this.getWeekNumber();
    const { season, round } = schedinaRoundFor(weekNum);
    const fixtures = schedinaRound(this.runSeed || 1, season, round);
    const activeTicket = this.schedina && this.schedina.weekNumber === weekNum ? this.schedina : null;
    const weekdayIdx = getWeekdayIndex(this.dayNumber);
    const isWeekendDay = weekdayIdx === 5 || weekdayIdx === 6;
    const roundOver = weekdayIdx === 6 && this.currentMinutes >= 18 * 60;
    const canResolveNow = Boolean(activeTicket && !activeTicket.resolved) && roundOver;
    return { weekNum, season, round, fixtures, activeTicket, isWeekendDay, roundOver, canResolveNow };
  }

  /** Classifica della Serie A: giornate finite (quella di oggi dopo Domenica alle 18:00). */
  getSerieAStandings() {
    const { season, round, roundOver } = this.getWeekendSchedinaData();
    const last = roundOver ? round : round - 1;
    return { season, round, last, table: serieAStandings(this.runSeed || 1, season, last) };
  }

  placeWeekendSchedina(picks, stakeAmount) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    const { weekNum, fixtures, activeTicket, isWeekendDay, roundOver } = this.getWeekendSchedinaData();
    if (!isWeekendDay) return { ok: false, message: 'La Schedina si gioca solo Sabato e Domenica!' };
    if (roundOver) return { ok: false, message: 'Le partite sono già finite: ci si rivede il prossimo weekend!' };
    if (activeTicket) return { ok: false, message: 'Hai già giocato la Schedina di questo weekend!' };
    const maxSchedBet = this.getMaxGameBet();
    const stake = Math.max(1, Math.min(maxSchedBet, Math.floor(Number(stakeAmount) || 0)));
    if (!this.canAfford(stake)) return { ok: false, message: `Ti servono ${formatNum(stake)} € per la Schedina!` };

    const chosen = {};
    let totalOdds = 1;
    for (const fx of fixtures) {
      const p = picks?.[fx.id];
      if (!p) continue;
      if (!['1', 'X', '2'].includes(p)) return { ok: false, message: 'Segno non valido.' };
      chosen[fx.id] = p;
      totalOdds *= fx.odds[p];
    }
    const count = Object.keys(chosen).length;
    if (count < SCHEDINA_RULES.minPicks) {
      return { ok: false, message: `Scegli almeno ${SCHEDINA_RULES.minPicks} partite!` };
    }
    totalOdds = +Math.min(SCHEDINA_RULES.maxTotalOdds, totalOdds).toFixed(2);

    this.money -= stake;
    this.markGameplayAction();
    this.recordActivityCategory('tv');
    this.schedina = { v: 2, weekNumber: weekNum, picks: chosen, count, stake, totalOdds, resolved: false, won: false, payout: 0 };
    this.advanceClock(15);
    this._emit('sound', 'click');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -stake });
    this._emit('stateChange');
    this.notify(`⚽ Schedina giocata: ${count} partite, quota ${totalOdds}x! Risultati Domenica dalle 18:00 in TV.`, 'info');
    return { ok: true, ticket: this.schedina };
  }

  resolveWeekendSchedina() {
    const { fixtures, activeTicket, canResolveNow } = this.getWeekendSchedinaData();
    if (!activeTicket || activeTicket.resolved) return { ok: false, message: 'Nessuna schedina da verificare.' };
    if (!canResolveNow) {
      return { ok: false, message: 'Le partite terminano Domenica alle 18:00! Torna alla TV più tardi.' };
    }
    activeTicket.resolved = true;
    // Schedina della vecchia versione (3 partite a caso): restituita.
    if (activeTicket.v !== 2) {
      activeTicket.payout = activeTicket.stake;
      this.money += activeTicket.stake;
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: activeTicket.stake });
      this._emit('stateChange');
      this.notify('⚽ La Schedina è cambiata: la tua giocata di questo weekend ti è stata restituita.', 'info');
      return { ok: true, won: false, payout: activeTicket.stake, fixtures, refunded: true };
    }
    const mine = fixtures.filter((fx) => activeTicket.picks[fx.id]);
    const hits = mine.filter((fx) => activeTicket.picks[fx.id] === fx.result).length;
    const allHit = mine.length > 0 && hits === mine.length;
    const tredici = allHit && mine.length === fixtures.length;
    activeTicket.won = allHit;
    if (allHit) this.trackStory('schedinaWin');
    activeTicket.hits = hits;
    activeTicket.tredici = tredici;
    if (allHit) {
      const payout = Math.round(
        activeTicket.stake *
          activeTicket.totalOdds *
          (tredici ? SCHEDINA_RULES.tredici : 1) *
          this.getEffortMultiplier() *
          this.getBedroomAcMultiplier() *
          (this.hasPatronPurchase('juve_curva') ? 2.5 : this.hasPatronPurchase('juve_shares') ? 2 : 1) *
          Math.max(0.1, 1 + (this.getLegendBonus('juve') + this.getCardBonus('juve')) / 100)
      );
      activeTicket.payout = payout;
      this.money += payout;
      this.totalWon += payout;
      this._recordIsoWeekProfit(payout);
      this._emit('sound', 'jackpot');
      this._emit('confetti');
      this.notify(
        tredici ? `⚽ HAI FATTO TREDICI! Tutte e 10 giuste: vincita raddoppiata, +${formatNum(payout)} €!` : `⚽ SCHEDINA PRESA! ${hits} su ${mine.length}: +${formatNum(payout)} €!`,
        'win'
      );
    } else {
      activeTicket.payout = 0;
      this._emit('sound', 'loss');
      this.notify(`⚽ Schedina saltata: ${hits} su ${mine.length}. Ci si riprova il prossimo weekend.`, 'loss');
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: activeTicket.payout });
    this._emit('stateChange');
    return { ok: true, won: allHit, payout: activeTicket.payout, fixtures, hits, count: mine.length, tredici };
  }

  // === ESTRATTO CONTO & RECORD DI GRUPPO (HALL OF FAME) ===

  recordLedger(category, { spent = 0, won = 0, play = true, rankPlays, mode } = {}) {
    if (!category) return;
    if (play && RANKED_GAMES.some((g) => g.key === category)) {
      this.addGameRankXp(category, rankPlays ?? rankPlayWeight(category, mode));
    }
    if (!this.ledger || typeof this.ledger !== 'object') this.ledger = {};
    const cur = this.ledger[category] || { spent: 0, won: 0, plays: 0 };
    cur.spent = Math.max(0, Math.round((cur.spent || 0) + (Number(spent) || 0)));
    cur.won = Math.max(0, Math.round((cur.won || 0) + (Number(won) || 0)));
    if (play) cur.plays = (cur.plays || 0) + 1;
    // Ruota Pazza: il bonus finisce anche nell'Estratto Conto.
    const crazyExtra = this._applyCrazyWheelBonus(category, spent, won);
    cur.won += crazyExtra;
    this.ledger[category] = cur;
    this._maybeAnnounceBigWin(category, Number(spent) || 0, (Number(won) || 0) + crazyExtra);
    // Vincite a livelli e serie 🔥 (v5.63.0). Il Poker passa mano per mano da recordPokerHandResult.
    if (category !== 'poker') this._queueWinResult(category, Number(spent) || 0, (Number(won) || 0) + crazyExtra);
  }

  /**
   * Raccoglie i risultati dello stesso colpo (più palline, più slot, più aerei) e dopo 150 ms
   * emette un solo evento `winTier` con livello, guadagno e serie. Solo grafica e suoni.
   */
  _queueWinResult(category, spent, won) {
    if (!isCelebratedCategory(category)) return;
    if (!(spent > 0) && !(won > 0)) return;
    const b = this._winBatch || (this._winBatch = { category, spent: 0, won: 0 });
    b.category = category;
    b.spent += Math.max(0, spent);
    b.won += Math.max(0, won);
    clearTimeout(this._winBatchTimer);
    this._winBatchTimer = setTimeout(() => this._flushWinBatch(), 150);
  }

  _flushWinBatch() {
    const b = this._winBatch;
    this._winBatch = null;
    if (!b) return;
    const net = Math.round(b.won - b.spent);
    const before = this.winStreak || 0;
    let broken = 0;
    if (net > 0) this.winStreak = before + 1;
    else if (net < 0) {
      broken = before;
      this.winStreak = 0;
    }
    if ((this.winStreak || 0) > (this.bestWinStreak || 0)) this.bestWinStreak = this.winStreak;
    this._ascMax('streak', this.winStreak || 0);
    const tier = winTierFor(b.category, b.spent, b.won);
    this._emit('winTier', {
      tier,
      category: b.category,
      spent: b.spent,
      won: b.won,
      net,
      mult: b.spent > 0 ? b.won / b.spent : 0,
      streak: this.winStreak || 0,
      broken,
    });
    if (net > 0 && this.winStreak >= 10) this._checkAchievements?.();
    this._dailyOnResult({ category: b.category, net, tier, mult: b.spent > 0 ? b.won / b.spent : 0, streak: this.winStreak || 0 });
  }

  /** Poker (v5.63.0): una mano finita. delta = fiches guadagnate o perse nella mano. */
  recordPokerHandResult(delta, bigBlind) {
    const d = Math.round(Number(delta) || 0);
    if (!d) return;
    const ref = Math.max(1, (Number(bigBlind) || 1) * 10);
    if (d > 0) this._queueWinResult('poker', ref, ref + d);
    else this._queueWinResult('poker', -d, 0);
  }

  getWinStreak() {
    return this.winStreak || 0;
  }

  /** 🧪 Dev: prova un livello di vincita senza giocare (non tocca saldo, serie salvata né obiettivi). */
  devTestWinTier(tier, { streak = false } = {}) {
    const mult = { nice: 1.6, big: 4, huge: 12, legend: 120 }[tier] || 1.6;
    const spent = Math.max(1, this.getGameBetPresets?.()?.[2] || 300);
    const won = Math.round(spent * mult);
    if (streak) this._devStreak = (this._devStreak ?? this.winStreak ?? 0) + 1;
    this._emit('winTier', {
      tier: streak ? 'none' : winTierFor('slots', spent, won),
      category: 'slots',
      spent,
      won,
      net: streak ? 0 : won - spent,
      mult,
      streak: this._devStreak ?? this.winStreak ?? 0,
      broken: 0,
    });
  }

  /**
   * Vincite da far vedere agli altri (v5.45.0): al posto del vecchio "Colpaccio al Casinò"
   * manda il gioco, il moltiplicatore e quanto hai vinto. Solo vincite grosse: moltiplicatore
   * alto per quel gioco, oppure un guadagno molto più grande della puntata più alta.
   */
  _maybeAnnounceBigWin(category, spent, won) {
    const BIG_WIN_GAMES = {
      meals: { icon: '🍝', name: 'Menù della Friggitora', minMult: 6 },
      poker: { icon: '♠️', name: 'Texas Hold’em', minMult: 2 },
      blackjack: { icon: '🃏', name: 'Blackjack', minMult: 2.5 },
      capoDice: { icon: '🎲', name: 'Dice del Re', minMult: 5 },
      limbo: { icon: '🚀', name: 'Limbo del Re', minMult: 5 },
      keno: { icon: '🔢', name: 'Keno della Serra', minMult: 5 },
      kingBank: { icon: '♠️', name: 'Banco del Re', minMult: 1.6 },
      palletTower: { icon: '🚜', name: 'Torre di Bancali', minMult: 3 },
    };
    if (!(spent > 0) || !(won > spent)) return;
    const game = BIG_WIN_GAMES[category] || RANKED_GAMES.find((g) => g.key === category);
    if (!game) return;
    const mult = won / spent;
    const net = won - spent;
    const topStake = Math.max(...(this.getGameBetPresets?.() || [0]), 1);
    const minMult = game.minMult ?? 4;
    if (mult < minMult && net < topStake * 5) return;
    const multTxt = mult >= 10 ? String(Math.round(mult)) : String(Math.round(mult * 10) / 10).replace('.', ',');
    // Cifre enormi con le sigle della scala lunga ("80 Mld €"), sotto il milione intere.
    const money = (n) => formatMoney(n);
    let label;
    if (category === 'poker') label = `${game.icon} Poker: lascia il tavolo a ×${multTxt}, +${money(net)}`;
    else if (category === 'meals') label = `${game.icon} Indovina il piatto: ×${multTxt}, +${money(net)}`;
    else if (mult >= 50) label = `${game.icon} ${game.name}: ×${multTxt}! LEGGENDARIO +${money(net)}`;
    else if (mult >= 10) label = `${game.icon} ${game.name}: ×${multTxt}! +${money(net)}`;
    else label = `${game.icon} ${game.name}: vince ${money(won)} su ${money(spent)}`;
    this._emit('bigWin', { category, spent, won, mult, label });
  }

  // === RUOTA PAZZA DEL BERÒ (v5.23.0) ===

  /** Risultato della Ruota Pazza di oggi, se è già stata girata. */
  getCrazyWheelToday() {
    const cw = this.crazyWheel;
    return cw && cw.day === this.dayNumber ? cw : null;
  }

  canSpinCrazyWheel() {
    const today = this.getCrazyWheelToday();
    if (today?.discarded) return { ok: false, reason: '🗑️ Crazy Time scartato per oggi: domani lo rigiri!' };
    if (today) return { ok: false, reason: '🎡 Crazy Time l’hai già girato oggi: torna domani!' };
    if (this.dayPhase === DayPhase.MORNING) return { ok: false, reason: '☀️ Prima finisci la routine del mattino!' };
    if (this.isJuventusMatchActive()) return { ok: false, reason: '⚫⚪ C’è la Juve in TV: Crazy Time aspetta!' };
    return { ok: true, reason: '' };
  }

  spinCrazyWheel() {
    const can = this.canSpinCrazyWheel();
    if (!can.ok) {
      this.notify(can.reason, 'error');
      return { ok: false, reason: can.reason };
    }
    // Lo stesso minigioco non può uscire due giorni di fila.
    const prev = this.crazyWheel;
    // Una Ruota scartata ieri non conta: il suo gioco può uscire di nuovo.
    const exclude = prev && prev.day === this.dayNumber - 1 && !prev.discarded ? prev.game : '';
    const roll = rollCrazyWheel(exclude);
    const winsLeft = Math.max(1, CRAZY_WHEEL.boostedWins + Math.round(this.getLegendBonus('crazy')));
    this.crazyWheel = { day: this.dayNumber, ...roll, winsLeft };
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, ...this.crazyWheel };
  }

  /**
   * Scarta la Ruota Pazza di oggi (v5.33.0): prima di girarla (salti il giro) o dopo (perdi le
   * vincite potenziate rimaste). Domani si gira di nuovo, anche sullo stesso gioco.
   */
  discardCrazyWheel() {
    const today = this.getCrazyWheelToday();
    if (today?.discarded) return { ok: false, reason: 'Già scartata oggi.' };
    if (today) {
      today.discarded = true;
      today.winsLeft = 0;
    } else {
      this.crazyWheel = { day: this.dayNumber, game: '', mult: 1, low: 0, high: 0, isHigh: false, winsLeft: 0, discarded: true, skipped: true };
    }
    this._saveLocal();
    this._emit('stateChange');
    this.notify('🗑️ Crazy Time scartato per oggi: domani lo rigiri!', 'info');
    return { ok: true };
  }

  /**
   * Bonus della Ruota Pazza appena dato a questo gioco (e lo consuma), per il messaggio di vincita:
   * { extra, mult, text } oppure null.
   */
  takeCrazyBonus(category) {
    const b = this._lastCrazyBonus;
    if (!b || b.category !== category) return null;
    this._lastCrazyBonus = null;
    const left = b.winsLeft > 0 ? `ancora ${b.winsLeft} ${b.winsLeft === 1 ? 'vincita potenziata' : 'vincite potenziate'}` : 'ultima vincita potenziata di oggi';
    return { ...b, text: `🎡 Crazy Time ×${b.mult}: +${formatNum(b.extra)} € in più (${left})` };
  }

  /** Vincite nette di un minigioco: le prime 5 del giorno sul gioco della Ruota valgono × moltiplicatore. */
  _applyCrazyWheelBonus(category, spent, won) {
    const cw = this.getCrazyWheelToday();
    if (!cw || cw.game !== category || cw.winsLeft <= 0) return 0;
    const stake = Number(spent) || 0;
    // Vincita netta potenziata al massimo 2× la puntata: vale uguale su ogni gioco.
    const profit = Math.min(Math.round((Number(won) || 0) - stake), Math.round(stake * CRAZY_WHEEL.maxProfitPerStake));
    if (profit <= 0) return 0;
    const extra = profit * (cw.mult - 1);
    cw.winsLeft -= 1;
    this.trackStory('crazyWin');
    this.money += extra;
    this.totalWon += extra;
    const meta = RANKED_GAMES.find((g) => g.key === category);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: extra });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    // Il gioco lo scrive nel suo messaggio di vincita (takeCrazyBonus).
    // Più vincite nello stesso colpo (più palline, tiri, slot): si sommano.
    const prev = this._lastCrazyBonus?.category === category ? this._lastCrazyBonus.extra : 0;
    this._lastCrazyBonus = { category, extra: prev + extra, mult: cw.mult, winsLeft: cw.winsLeft, name: meta?.name || category };
    return extra;
  }

  submitRecord(gameId, score, detail = '') {

    const num = Math.round(Number(score) || 0);
    if (!gameId || num <= 0) return false;
    if (!this.personalRecords || typeof this.personalRecords !== 'object') {
      this.personalRecords = {};
    }
    const prev = this.personalRecords[gameId];
    const improved = !prev || num > (Number(prev.score) || 0);
    if (improved) {
      if (prev) this.trackStory('recordUp');
      this.personalRecords[gameId] = {
        score: num,
        detail: String(detail || '').slice(0, 60),
        day: this.dayNumber,
      };
      this._saveLocal();
      this._emit('gameRecord', { gameId, score: num, detail: this.personalRecords[gameId].detail });
    }
    this._checkAchievements();
    return improved;
  }

  // === ESCI IN VERSILIA (Q8 DA MARIKA, OFFICINA MECCANICO, SALA VIP & TORNEO POLPO) ===

  canGoOutToVersilia() {
    if (this.isHouseboundByCrash()) {
      return { ok: false, reason: `🚑 Bloccato a casa per infortunio Liberty 150S (${this.leaveDaysLeft}g rimasti)!` };
    }
    if (this.isSleepyTime()) {
      return { ok: false, reason: `😴 Sono le ${this.clockText}: troppo tardi per uscire!` };
    }
    const hasJeepReady = this.jeep.owned && !this.isJeepAtMechanic();
    const hasScooter = Boolean(this.scooterOwned);
    if (!hasJeepReady && !hasScooter) {
      return { ok: false, reason: 'Serve almeno il Motorino Liberty 150S o la Jeep Avenger funzionante!' };
    }
    return { ok: true, hasJeepReady, hasScooter };
  }

  visitQ8Coffee() {
    const check = this.canGoOutToVersilia();
    if (!check.ok) return { ok: false, message: check.reason };
    if (this.todayFlags.q8CoffeeToday) return { ok: false, message: "Hai già fatto colazione/caffè all'IP oggi!" };
    const marikaLv = this.getNpcLevel('marika');
    const cost = marikaLv >= 2 ? 0 : this.getScaledPrice(15);
    if (cost > 0 && !this.canAfford(cost)) return { ok: false, message: `Ti servono ${formatNum(cost)} € per caffè e brioche!` };

    this.money -= cost;
    this.todayFlags.q8CoffeeToday = true;
    this.todayFlags.dailyBonusPct += marikaLv >= 5 ? 12 : 8;
    this.markGameplayAction();
    this.recordActivityCategory('versilia');
    this.addNpcXp('marika', 32);
    this.advanceClock(20);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -cost });
    this._emit('stateChange');
    const msg =
      cost === 0
        ? `⛽ Caffè & brioche offerti da Marika (Lv.${marikaLv} GRATIS)! +${marikaLv >= 5 ? 12 : 8}% morale oggi!`
        : `⛽ Caffè e brioche all'IP da Marika (-${formatNum(cost)} €)! +8% morale oggi!`;
    this.notify(msg, 'win');
    return { ok: true, message: msg };
  }

  /**
   * v5.103.0: infortunato (bloccato in casa) con l'IP nelle missioni, Marika viene lei in Camera:
   * ogni giorno dopo il mattino si mette sulla porta, ti lascia la colazione e un bacino. Vale come il caffè all'IP.
   */
  isMarikaVisitHere() {
    if (!this.isHouseboundByCrash?.()) return false;
    if (this.todayFlags?.marikaVisitDone || this.todayFlags?.q8CoffeeToday) return false;
    if (this.dayPhase === DayPhase.MORNING || this.atMaffucci || this.isSleepyTime()) return false;
    if (this.questNeeds('story_ipVisit', 'asc_ipVisit', 'npc_marika', 'emp_ipVisit', 'emp_marika')) return true;
    // senza missione passa lo stesso ogni tanto: estratto una volta al giorno
    if (this.todayFlags.marikaRoll == null) this.todayFlags.marikaRoll = Math.random() < MARIKA_RANDOM_CHANCE;
    return Boolean(this.todayFlags.marikaRoll);
  }

  receiveMarikaVisit() {
    if (!this.isMarikaVisitHere()) return { ok: false, message: 'Marika non è qui.' };
    const lv = this.getNpcLevel('marika');
    const bonus = lv >= 5 ? 12 : 8;
    this.todayFlags.marikaVisitDone = true;
    this.todayFlags.q8CoffeeToday = true;
    this.todayFlags.dailyBonusPct += bonus;
    this.markGameplayAction();
    this.addNpcXp('marika', 32);
    this.trackStory('ipVisit');
    this.advanceClock(15);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    const line = MARIKA_VISIT_LINES[(this.dayNumber || 0) % MARIKA_VISIT_LINES.length];
    return { ok: true, bonus, line, message: `💖 Marika ti ha portato la colazione e ti ha dato un bacino! +${bonus}% morale oggi.` };
  }

  /** Costo del Gratta e Vinci d’Oro IP (scalato col livello, scontato da Marika Lv.3). */
  getIpScratchCost() {
    const base = this.getNpcLevel('marika') >= 3 ? IP_SCRATCH.marikaLv3Cost : IP_SCRATCH.baseCost;
    return this.getScaledPrice(base);
  }

  getVipWheelCost() {
    return this.getScaledPrice(VIP_WHEEL.baseCost);
  }

  getVipHighRollerBet() {
    return this.getScaledPrice(VIP_HIGH_ROLLER.baseBet);
  }

  buyIpScratchTicket() {
    const check = this.canGoOutToVersilia();
    if (!check.ok) return { ok: false, message: check.reason };
    if (!this.hasStoryUnlock('cap2')) {
      return { ok: false, message: 'Sblocca prima il Capitolo 2 (Re del Mercoldì) per il Gratta e Vinci VIP!' };
    }
    if (this.todayFlags.q8GoldScratchToday) {
      return { ok: false, message: "Hai già grattato il Gratta e Vinci d’Oro di oggi all'IP!" };
    }
    const marikaLv = this.getNpcLevel('marika');
    const cost = this.getIpScratchCost();
    if (!this.canAfford(cost)) {
      return { ok: false, message: `Ti servono ${formatNum(cost)} € per il Gratta e Vinci d’Oro dell'IP!` };
    }

    this.money -= cost;
    this.todayFlags.q8GoldScratchToday = true;
    this.trackEmpire?.('ipScratch'); // 🏛️ Impero (v5.119.0)
    this.markGameplayAction();
    this.recordActivityCategory('versilia');
    this.addNpcXp('marika', 24);
    this.advanceClock(GAME_MINUTES.ipScratch);

    const luckBoost = marikaLv >= 5 ? IP_SCRATCH.marikaLv5LuckBoost : 0;
    const r = Math.random() - luckBoost;
    const symbols = [
      { id: 'finocchini', icon: '🥔', name: 'Finocchini d’Oro', label: "🌟 SUPER JACKPOT D’ORO ALL'IP!" },
      { id: 'jeep', icon: '🚙', name: 'Jeep Avenger', label: '💎 COLPACCIO AL GRATTA E VINCI IP!' },
      { id: 'polpo', icon: '🐙', name: 'Il Polpo', label: "🎉 OTTIMA VINCITA ALL'IP!" },
      { id: 'fuel', icon: '⛽', name: 'Pieno IP', label: '✨ Biglietto rimborsato!' },
      { id: 'pizza', icon: '🍕', name: 'Focaccia', label: '' },
      { id: 'lemon', icon: '🍋', name: 'Limone', label: '' },
    ];

    const prize = pickPrize(IP_SCRATCH.prizes, r);
    const winSym = prize ? symbols.find((s) => s.id === prize.id) : null;
    const cells = [];
    if (winSym) {
      cells.push(winSym, winSym, winSym);
      const others = symbols.filter((s) => s.id !== winSym.id);
      const usedCount = new Map();
      while (cells.length < 6) {
        const pick = randomFrom(others);
        if ((usedCount.get(pick.id) || 0) < 2) {
          usedCount.set(pick.id, (usedCount.get(pick.id) || 0) + 1);
          cells.push(pick);
        }
      }
    } else {
      const usedCount = new Map();
      while (cells.length < 6) {
        const pick = randomFrom(symbols);
        if ((usedCount.get(pick.id) || 0) < 2) {
          usedCount.set(pick.id, (usedCount.get(pick.id) || 0) + 1);
          cells.push(pick);
        }
      }
    }
    for (let i = cells.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }

    // Premi calcolati sul prezzo pieno: lo sconto di Marika non li riduce.
    const payout = prize
      ? Math.round(this.getScaledPrice(IP_SCRATCH.baseCost) * prize.mult * this.getGameWinMultiplier('scratch'))
      : 0;
    const ticket = {
      cost,
      cells,
      winSym,
      payout,
      label: winSym ? winSym.label : '😅 Biglietto sfortunato stavolta!',
      claimed: false,
    };

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -cost });
    this._emit('sound', 'click');
    this._emit('stateChange');
    return { ok: true, ticket };
  }

  claimIpScratchTicket(ticket) {
    if (!ticket || ticket.claimed) return { ok: false };
    ticket.claimed = true;
    const payout = ticket.payout || 0;
    this.recordLedger('scratch', { spent: ticket.cost || 0, won: payout, play: true });
    if (payout > 0) {
      this.money += payout;
      this.totalWon += payout;
      this._recordIsoWeekProfit(payout);
      this.submitRecord(
        'scratch',
        payout,
        ticket.winSym ? `3× ${ticket.winSym.icon} ${ticket.winSym.name}` : 'IP Marika'
      );
      this._emit('sound', payout >= 500 ? 'jackpot' : 'win');
      if (payout >= 500) this._emit('confetti');
    } else {
      this._emit('sound', 'loss');
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: payout });
    this._emit('stateChange');
    const msg =
      payout > 0
        ? `${ticket.label} Hai vinto +${formatNum(payout)} €!`
        : `${ticket.label} Marika ti offre un sorriso di consolazione.`;
    this.notify(msg, payout > 0 ? 'win' : 'loss');
    return { ok: true, won: payout > 0, payout, cost: ticket.cost, message: msg };
  }

  playQ8GoldScratch() {
    const bought = this.buyIpScratchTicket();
    if (!bought.ok) return bought;
    return this.claimIpScratchTicket(bought.ticket);
  }

  haggleMechanicRepair(successHits = 3) {
    if (!this.jeep.owned || !this.isJeepAtMechanic()) {
      return { ok: false, message: 'La tua Jeep Avenger non è dal meccanico!' };
    }
    if (this.todayFlags.mechanicHaggledToday) {
      return { ok: false, message: 'Hai già trattato con il meccanico oggi!' };
    }
    this.todayFlags.mechanicHaggledToday = true;
    this.markGameplayAction();
    this.recordActivityCategory('versilia');
    this.advanceClock(25);

    const daysCut = successHits >= 3 ? Math.max(2, Math.ceil(this.jeep.mechanicDaysLeft / 2)) : 1;
    this.jeep.mechanicDaysLeft = Math.max(0, this.jeep.mechanicDaysLeft - daysCut);
    const billDiscount = Math.round((this.bills.jeepDue || 0) * (successHits >= 3 ? 0.3 : 0.15));
    this.bills.jeepDue = Math.max(0, (this.bills.jeepDue || 0) - billDiscount);

    let msg = '';
    if (this.jeep.mechanicDaysLeft === 0) {
      this.jeep.mechanicReason = '';
      this.jeep.daysSinceLastBreakdown = 0;
      this._emit('unlocksChanged');
      msg = `🔧 MIRACOLO IN OFFICINA! Jeep pronta SUBITO e -${formatNum(billDiscount)} € sulla fattura!`;
    } else {
      msg = `🔧 Contrattazione riuscita! -${daysCut}g di attesa (${this.jeep.mechanicDaysLeft}g rimasti) e -${formatNum(billDiscount)} € di sconto!`;
    }
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(msg, 'win');
    return { ok: true, message: msg, daysLeft: this.jeep.mechanicDaysLeft };
  }

  spinVipWheel() {
    const check = this.canGoOutToVersilia();
    if (!check.ok) return { ok: false, message: check.reason };
    if (!check.hasJeepReady) return { ok: false, message: 'In Sala VIP si entra solo arrivando in Jeep Avenger!' };
    if (!this.hasStoryUnlock('cap3')) {
      return { ok: false, message: 'Sblocca prima il Capitolo 3 (Signore della Versilia) per la Sala VIP!' };
    }
    const curWeek = this.getWeekNumber();
    if (this.lastVipWheelWeek === curWeek) {
      return { ok: false, message: 'Hai già girato la Ruota VIP questa settimana! Torna lunedì.' };
    }
    const cost = this.getVipWheelCost();
    if (!this.canAfford(cost)) {
      return { ok: false, message: `Servono ${formatNum(cost)} € per girare la Ruota VIP!` };
    }

    this.money -= cost;
    this.lastVipWheelWeek = curWeek;
    this.markGameplayAction();
    this.recordActivityCategory('versilia');
    this.advanceClock(GAME_MINUTES.vipWheel);
    let prize = pickPrize(VIP_WHEEL.prizes, Math.random());
    // Seconda girata (Perk Maestro): se esce la casella vuota, rigira gratis.
    let secondSpin = false;
    if (!prize && this.hasMasterPerk('vipWheel')) {
      secondSpin = true;
      prize = pickPrize(VIP_WHEEL.prizes, Math.random());
    }
    const finalPay = prize ? Math.round(cost * prize.mult * this.getGameWinMultiplier('vipWheel')) : 0;
    const labels = {
      jackpot: '👑 JACKPOT SALA VIP!',
      platino: '💎 PREMIO PLATINO VIP!',
      oro: '✨ VINCITA D’ORO VIP!',
      kit: '🎁 KIT VIP: premio + 2 Olio 2x + 2 WhatsApp!',
    };
    const label = `${secondSpin ? '🔁 Seconda girata! ' : ''}${prize ? labels[prize.id] : '😅 Casella vuota alla Ruota VIP!'}`;
    if (prize?.id === 'kit') {
      this.inventory.oil2x = (this.inventory.oil2x || 0) + 2;
      this.inventory.whatsapp = (this.inventory.whatsapp || 0) + 2;
    }
    this.recordLedger('vipWheel', { spent: cost, won: finalPay, play: true });
    if (finalPay > 0) {
      this.money += finalPay;
      this.totalWon += finalPay;
      this._recordIsoWeekProfit(finalPay);
      this._emit('sound', finalPay >= 1000 ? 'jackpot' : 'win');
      if (finalPay >= 1000) this._emit('confetti');
    } else {
      this._emit('sound', 'loss');
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: finalPay - cost });
    this._emit('stateChange');
    const msg = finalPay > 0 ? `${label} (+${formatNum(finalPay)} €)` : label;
    this.notify(msg, finalPay > 0 ? 'win' : 'loss');
    return { ok: true, payout: finalPay, message: msg };
  }

  /** Quote del Tavolo High-Roller: col Doppio numero (Perk Maestro) il numero secco copre 2 numeri. */
  getVipHighRollerSpec(mode = 'color') {
    const base = VIP_HIGH_ROLLER.modes[mode === 'number' ? 'number' : 'color'];
    if (mode !== 'number' || !this.hasMasterPerk('vipHighRoller')) return base;
    return { chance: base.chance * 2, mult: Math.round(base.mult * 0.55 * 100) / 100 };
  }

  playVipHighRoller(mode = 'color') {
    const check = this.canGoOutToVersilia();
    if (!check.ok) return { ok: false, message: check.reason };
    if (!check.hasJeepReady) return { ok: false, message: 'Serve la Jeep Avenger attiva per la Sala VIP!' };
    if (!this.hasStoryUnlock('cap3')) {
      return { ok: false, message: 'Sblocca prima il Capitolo 3 (Signore della Versilia)!' };
    }
    if (this.todayFlags.vipHighRollerToday) {
      return { ok: false, message: 'Hai già giocato il tuo colpo High-Roller di oggi!' };
    }
    const bet = this.getVipHighRollerBet();
    if (!this.canAfford(bet)) {
      return { ok: false, message: `Servono ${formatNum(bet)} € per il Tavolo High-Roller!` };
    }

    this.money -= bet;
    this.todayFlags.vipHighRollerToday = true;
    this.markGameplayAction();
    this.recordActivityCategory('versilia');
    this.advanceClock(GAME_MINUTES.vipHighRoller);
    const isNumber = mode === 'number';
    const spec = this.getVipHighRollerSpec(isNumber ? 'number' : 'color');
    const won = Math.random() < spec.chance;
    const payout = won ? Math.round(bet * spec.mult * this.getGameWinMultiplier('vipHighRoller')) : 0;
    this.recordLedger('vipHighRoller', { spent: bet, won: payout, play: true });
    if (won) {
      this.money += payout;
      this.totalWon += payout;
      this._recordIsoWeekProfit(payout);
      this._emit('sound', isNumber ? 'jackpot' : 'win');
      if (isNumber) this._emit('confetti');
    } else {
      this._emit('sound', 'loss');
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: payout - bet });
    this._emit('stateChange');
    const msg = won
      ? `💎 COLPO HIGH-ROLLER RIUSCITO! Incassi +${formatNum(payout)} €!`
      : `💸 Il banco VIP vince stavolta (-${formatNum(bet)} €)!`;
    this.notify(msg, won ? 'win' : 'loss');
    return { ok: true, won, payout, message: msg };
  }

  canPlayPolpoInvitational() {
    const curWeek = this.getWeekNumber();
    const isTourneyDay = this.calendarEvent?.id === 'polpo_invitational';
    const hasCap4 = this.hasStoryUnlock('cap4');
    return (isTourneyDay || hasCap4) && this.lastPolpoTourneyWeek !== curWeek && !this.isSleepyTime();
  }

  /** v5.76.0: buy-in e primo premio del Polpo Invitational scalati con Prestigio e Ascensione. */
  getPolpoTourneyBuyIn() {
    return this.getScaledPrice(300);
  }

  getPolpoTourneyTopPrize() {
    return Math.round(this.getScaledReward(2200) * (this._epochRule('polpo')?.tourneyPrizeMult || 1));
  }

  playPolpoInvitational() {
    if (!this.canPlayPolpoInvitational()) {
      return { ok: false, message: 'Torneo disponibile al Giorno 21 del mese oppure sbloccando il Capitolo 4 (1/sett.)!' };
    }
    const buyIn = this.getPolpoTourneyBuyIn();
    if (!this.canAfford(buyIn)) return { ok: false, message: `Servono ${formatNum(buyIn)} € di buy-in per Il Polpo Invitational!` };

    this.money -= buyIn;
    this.lastPolpoTourneyWeek = this.getWeekNumber();
    this.markGameplayAction();
    this.recordActivityCategory('casino');
    this.addNpcXp('polpo', 45);
    this.advanceClock(45);

    const polpoLv = this.getNpcLevel('polpo');
    const skillBoost = polpoLv >= 3 ? 0.08 : 0;
    const roll = Math.random() + skillBoost;
    let rawPrize = 0;
    let place = '';
    if (roll > 0.72) {
      rawPrize = 2200;
      place = '🥇 1° POSTO! HAI BATTUTO IL POLPO IN HEADS-UP!';
    } else if (roll > 0.44) {
      rawPrize = 750;
      place = '🥈 2° POSTO! Tavolo finale spettacolare!';
    } else if (roll > 0.25) {
      rawPrize = 300;
      place = '🥉 3° POSTO! Buy-in recuperato!';
    } else {
      rawPrize = 0;
      place = '💥 Eliminato dal bluff tentacolare del Polpo!';
    }

    const lv5Mult = polpoLv >= 5 ? 1.15 : 1;
    const epochMult = this._epochRule('polpo')?.tourneyPrizeMult || 1;
    const payout = rawPrize > 0 ? Math.round(this.getScaledReward(rawPrize) * lv5Mult * epochMult) : 0;
    if (payout > 0) {
      this.money += payout;
      this.totalWon += payout;
      this._recordIsoWeekProfit(payout);
      this._emit('sound', rawPrize >= 2000 ? 'jackpot' : 'win');
      if (rawPrize >= 2000) this._emit('confetti');
    } else {
      this._emit('sound', 'loss');
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: payout - buyIn });
    this._emit('stateChange');
    const msg = payout > 0 ? `🐙 ${place} (+${formatNum(payout)} €)` : `🐙 ${place}`;
    this.notify(msg, payout > 0 ? 'win' : 'loss');
    return { ok: true, payout, place, message: msg };
  }

  _recordIsoWeekProfit(amount) {
    if (amount <= 0) return;
    const curIso = getIsoWeekId();
    if (this.isoWeekId !== curIso) {
      this.isoWeekId = curIso;
      this.isoWeekProfit = 0;
    }
    this.isoWeekProfit += Math.round(amount);
  }

  activateSameSeedWeek() {
    const curIso = getIsoWeekId();
    this.runSeed = getIsoWeekSeed(curIso);
    this.isoWeekId = curIso;
    this.isSameSeedMode = true;
    this.dayMenu = this._buildCurrentDayMenu();
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);
    this.calendarEvent = getMonthlyCalendarEvent(this.dayNumber);
    this.juveMatch = this._juveMatchForDay(this.dayNumber);
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`📅 Seme Comune "${curIso}" attivato! Ora giochi lo stesso menù e gli stessi eventi degli amici!`, 'win');
    return { ok: true, weekId: curIso };
  }

  markGameplayAction() {
    this.todayFlags.actionsCount = (this.todayFlags.actionsCount || 0) + 1;
    if (this.lazyPenaltyActive && this.todayFlags.actionsCount >= 2) {
      this.lazyPenaltyActive = false;
      this.lazySleepStreak = 0;
      this.notify('🔥 Berò è tornato in forma! Malus Letargo (-25%) rimosso!', 'win');
    }
  }

  // === MOTORINO LIBERTY 150S, PERK PIETÀ DEL BANCO & ROCKET LEAGUE ===

  buyScooter() {
    if (this.scooterOwned) return { ok: false, reason: 'Hai già il motorino Liberty 150S!' };
    const price = this.getScaledPrice(LIBERTY_150S.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per il Liberty 150S.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.scooterOwned = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify('🛵 Liberty 150S acquistato! Parcheggiato in Garage e pronto per andare in serra!', 'win');
    this._checkAchievements();
    return { ok: true };
  }

  buyPityPerk() {
    if (this.hasPityPerk) return { ok: false, reason: 'Hai già questo perk attivo!' };
    const price = this.getScaledPrice(GAMBLING_PITY_PERK.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${GAMBLING_PITY_PERK.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasPityPerk = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify('🍀 Perk attivo! Dopo 5 sconfitte di fila ai giochi d’azzardo, la prossima la vinci PER FORZA!', 'win');
    return { ok: true };
  }

  _buildCurrentDayMenu() {
    return generateGameDayMenu(
      this.dayNumber,
      this.runSeed,
      this.momAwayDaysLeft > 0,
      this.isSameSeedMode ? null : this.discoveredDishes,
      {
        extraCandidate: this.hasActivePact('secret_menu'),
        boostSurprisePizza: this.hasPatronTalent('starred_chef'),
        favorNewWinner: !this._mealGuessQuestActive(),
      }
    );
  }

  /** Missione di indovinare i piatti in corso, senza una di scoprirne di nuovi (v5.45.7). */
  _mealGuessQuestActive() {
    try {
      return this.questNeeds('meal_wins', 'asc_mealWin', 'story_triplete', 'asc_triplete', 'emp_mealWin', 'emp_triplete') && !this.questNeeds('new_dishes');
    } catch {
      return false;
    }
  }

  getMoveSpeedMultiplier() {
    let base = this.hasSpeedShoes ? SPEED_SHOES_POWERUP.speedMult : 1;
    // 🥫 Kong Strong (Walter Lv.2, Minifrigo): +25% velocità addizionale tutto il giorno
    if (this.todayFlags?.kongStrongActive) base += 0.25;
    // 🧢 Il Billy: +20% velocità addizionale tutto il giorno
    if (this.todayFlags?.friendFx?.billySpeed) base += 0.2;
    // 🛹 Hoverboard RGB (v5.64.0, 7° giorno del Calendario): più veloce in casa.
    return this.isHoverboardOn?.() ? base * 1.4 : base;
  }

  buySpeedShoes() {
    if (this.hasSpeedShoes) return { ok: false, reason: 'Hai già le Scarpe da Corsa Turbo!' };
    const price = this.getTechPrice(SPEED_SHOES_POWERUP.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${SPEED_SHOES_POWERUP.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasSpeedShoes = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this._checkAchievements();
    this.notify('👟 Scarpe da Corsa Turbo indossate! Ora sfrecci per tutta la casa (+45% velocità)!', 'win');
    return { ok: true };
  }

  buyRadio() {
    if (this.hasRadio) return { ok: false, reason: 'Hai già la Radio Hi-Fi del Berò!' };
    const price = this.getTechPrice(RADIO_ITEM.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${RADIO_ITEM.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasRadio = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this._checkAchievements();
    this.notify(
      '📻 Radio Hi-Fi del Berò acquistata! Aprila dallo Smartphone o in Camera per ascoltare "Berò il Campione" e le stazioni online!',
      'win'
    );
    return { ok: true };
  }

  isRadioTrackBlocked(trackId) {
    return Boolean(trackId && Array.isArray(this.radioBlockedTracks) && this.radioBlockedTracks.includes(trackId));
  }

  toggleRadioTrackBlocked(trackId) {
    if (!trackId || typeof trackId !== 'string') return false;
    if (!Array.isArray(this.radioBlockedTracks)) this.radioBlockedTracks = [];
    const idx = this.radioBlockedTracks.indexOf(trackId);
    let blocked;
    if (idx >= 0) {
      this.radioBlockedTracks.splice(idx, 1);
      blocked = false;
    } else {
      this.radioBlockedTracks.push(trackId);
      blocked = true;
    }
    this._saveLocal();
    this._emit('stateChange');
    return blocked;
  }

  isRadioTrackExtended(trackId) {
    return Boolean(trackId && Array.isArray(this.radioExtendedTracks) && this.radioExtendedTracks.includes(trackId));
  }

  setRadioTrackExtended(trackId, extended) {
    if (!trackId || typeof trackId !== 'string') return false;
    if (!Array.isArray(this.radioExtendedTracks)) this.radioExtendedTracks = [];
    const want = Boolean(extended);
    const idx = this.radioExtendedTracks.indexOf(trackId);
    if (want && idx < 0) this.radioExtendedTracks.push(trackId);
    else if (!want && idx >= 0) this.radioExtendedTracks.splice(idx, 1);
    this._saveLocal();
    this._emit('stateChange');
    return want;
  }

  isAcHeaterActive() {
    return Boolean(this.hasAcHeater && this.acHeaterOn);
  }

  getBedroomAcBonusPct() {
    return this.isAcHeaterActive() ? AC_HEATER_POWERUP.bonusPct : 0;
  }

  getBedroomAcMultiplier() {
    // Condizionatore 32°C: bonus addizionale su tutto in Camera (la Vetrina dalla v5.108.0 va nel bonus totale)
    return 1 + this.getBedroomAcBonusPct() / 100;
  }

  _bedroomBonusNote() {
    const parts = [];
    if (this.isAcHeaterActive()) parts.push(`🌡️ 32°C +${AC_HEATER_POWERUP.bonusPct}%`);
    return parts.length ? ` · ${parts.join(' · ')}` : '';
  }

  // ===== 🏆 Vetrina del Campione (v5.73.0) =====
  hasShowcaseItem(id) {
    return (this.showcaseOwned || []).includes(id);
  }

  getShowcaseBonusPct() {
    return (this.showcaseOwned || []).length * SHOWCASE_BONUS_PCT;
  }

  getShowcasePrice(id) {
    const it = getShowcaseItem(id);
    return it ? this.getTechPrice(it.price) : 0;
  }

  buyShowcaseItem(id) {
    const it = getShowcaseItem(id);
    if (!it) return { ok: false, reason: 'Pezzo non trovato' };
    if (this.hasShowcaseItem(id)) return { ok: false, reason: 'Ce l’hai già in vetrina!' };
    const price = this.getShowcasePrice(id);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${it.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.showcaseOwned = [...(this.showcaseOwned || []), id];
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('unlocksChanged');
    this._emit('stateChange');
    const n = this.showcaseOwned.length;
    this.notify(
      n >= SHOWCASE_ITEMS.length
        ? `🏆 ${it.icon} ${it.name} in vetrina: COLLEZIONE COMPLETA! +${this.getShowcaseBonusPct()}% al bonus totale e al tetto!`
        : `🏆 ${it.icon} ${it.name} è sulla mensola sotto l’insegna! Vetrina ${n}/${SHOWCASE_ITEMS.length} · +${this.getShowcaseBonusPct()}% al bonus totale e al tetto.`,
      'win'
    );
    return { ok: true };
  }

  buyAcHeater() {
    if (this.hasAcHeater) return { ok: false, reason: 'Hai già il Condizionatore 32°C!' };
    const price = this.getTechPrice(AC_HEATER_POWERUP.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${AC_HEATER_POWERUP.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasAcHeater = true;
    this.acHeaterOn = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this._checkAchievements();
    this.notify(
      '🌡️ Condizionatore 32°C installato e acceso 24/7! Ora si ragiona: +10% addizionale (oltre il cap 75%!) su tutto in Camera!',
      'win'
    );
    return { ok: true };
  }

  toggleAcHeater() {
    if (!this.hasAcHeater) {
      return { ok: false, reason: 'Compra prima il Condizionatore 32°C in Negozio!' };
    }
    this.acHeaterOn = !this.acHeaterOn;
    this._saveLocal();
    this._emit('sound', 'click');
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this.notify(
      this.acHeaterOn
        ? '🌡️ Condizionatore acceso 24/7 a 32°C fissi! +10% addizionale (oltre il cap 75%) su tutto in Camera!'
        : '❄️ Condizionatore spento! Riaccendilo dal muro in Camera, dal PC o dalle Opzioni quando vuoi 32°C e +10%!',
      'info'
    );
    return { ok: true, on: this.acHeaterOn };
  }

  buyOvershot() {
    if (this.hasOvershot) return { ok: false, reason: 'Hai già Overshot!' };
    const price = this.getTechPrice(OVERSHOT_PERK.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${OVERSHOT_PERK.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasOvershot = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify('🚀 Overshot sbloccato! A Rocket League metà delle vittorie ti fanno salire di due rank.', 'win');
    return { ok: true };
  }

  buyCyclistStance() {
    if (this.hasCyclistStance) return { ok: false, reason: 'Hai già la Posizione da Ciclista!' };
    const price = this.getTechPrice(CYCLIST_STANCE_POWERUP.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${CYCLIST_STANCE_POWERUP.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.hasCyclistStance = true;
    this.markGameplayAction();
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify('🚴 Posizione da Ciclista sbloccata! +15% su tutte le vincite di Rocket League!', 'win');
    return { ok: true };
  }

  shouldTriggerPityWin() {
    return Boolean(this.hasPityPerk && this.gamblingLossStreak >= GAMBLING_PITY_PERK.threshold);
  }

  shouldTriggerRoulettePity() {
    return this.rouletteLossStreak >= 5 || this.shouldTriggerPityWin();
  }

  recordRouletteOutcome(won) {
    if (won) {
      this.rouletteLossStreak = 0;
    } else {
      this.rouletteLossStreak += 1;
      if (this.rouletteLossStreak === 5) {
        this.notify('🍀 PITY ROULETTE PRONTO! Dopo 5 sconfitte di fila, il prossimo lancio su Caldi o Classici lo vinci per forza!', 'win');
      }
    }
    this.recordGamblingOutcome(won);
  }

  consumeRoulettePityWin() {
    this.rouletteLossStreak = 0;
    this.gamblingLossStreak = 0;
    this.notify('🍀 PITY ATTIVO! Dopo 5 sconfitte di fila, questo giro lo vinci per forza!', 'win');
    this._saveLocal();
    this._emit('stateChange');
  }

  recordGamblingOutcome(won) {
    this.markGameplayAction();
    this.recordActivityCategory('casino');
    if (won) {
      this.gamblingLossStreak = 0;
    } else {
      this.gamblingLossStreak += 1;
      if (this.hasPityPerk && this.gamblingLossStreak === GAMBLING_PITY_PERK.threshold) {
        this.notify(
          '🍀 PERK PRONTO! Hai perso 5 volte di fila: la prossima giocata a Slot/Roulette/Blackjack è VITTORIA GARANTITA!',
          'win'
        );
      }
    }
    this._saveLocal();
    this._emit('stateChange');
  }

  consumePityWin() {
    this.gamblingLossStreak = 0;
    this.notify('🍀 PERK PIETÀ DELLA DEA BENDATA! Vittoria forzata garantita!', 'win');
    this._saveLocal();
    this._emit('stateChange');
  }

  getRocketLeagueRank() {
    return ROCKET_LEAGUE_RANKS[this.rocketLeague.rankIndex] || ROCKET_LEAGUE_RANKS[0];
  }

  getRocketLeaguePlaysLeft() {
    const extra = this.todayFlags?.friendFx?.rlBonus || 0;
    return Math.max(0, MAX_RL_PLAYS_DAY + extra - (this.todayFlags.rlPlaysToday || 0));
  }

  playRocketLeague() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.dayPhase === DayPhase.MORNING) {
      return { ok: false, message: 'Alzati prima dal letto per giocare a Rocket League!' };
    }
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! Troppo sonno per rankare su Rocket League.` };
    }
    if (this.getRocketLeaguePlaysLeft() <= 0) {
      return { ok: false, message: `Hai già fatto ${MAX_RL_PLAYS_DAY} partite a Rocket League oggi!` };
    }

    this.todayFlags.rlPlaysToday = (this.todayFlags.rlPlaysToday || 0) + 1;
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.markGameplayAction();
    this.recordActivityCategory('pc');

    const prevIdx = this.rocketLeague.rankIndex;
    const maxIdx = ROCKET_LEAGUE_RANKS.length - 1;
    const isHighRank = prevIdx >= RL_CHAMPION_INDEX; // Champion I+
    const roll = Math.random();
    const winChance = isHighRank ? 0.44 : 0.5;
    const drawChance = 0.1;

    let outcome = 'loss';
    let nextIdx = prevIdx;
    let reward = 0;
    let message = '';
    let unlockedSslNow = false;

    const sslBonusMult = this.rocketLeague.reachedSsl ? 1.25 : 1;
    const cyclistMult = this.hasCyclistStance ? 1.15 : 1;
    const mercMult = this.getMercoldiMultiplier();
    const effortMult = this.getRewardMultiplier();
    const acMult = this.getBedroomAcMultiplier();
    const acNote = this._bedroomBonusNote();

    if (roll < winChance) {
      outcome = 'win';
      // 🚀 Overshot (v5.108.0): metà delle vittorie valgono due rank
      const overshotNow = this.hasOvershot && prevIdx < maxIdx - 1 && Math.random() < OVERSHOT_PERK.doubleRankChance;
      nextIdx = Math.min(maxIdx, prevIdx + (overshotNow ? 2 : 1));
      this._lastRlOvershot = overshotNow;
      this.rocketLeague.rankIndex = nextIdx;
      this.rocketLeague.wins += 1;

      if (nextIdx === maxIdx && !this.rocketLeague.reachedSsl) {
        this.rocketLeague.reachedSsl = true;
        unlockedSslNow = true;
      }

      const rankMeta = ROCKET_LEAGUE_RANKS[nextIdx];
      const finalSslMult = this.rocketLeague.reachedSsl ? 1.25 : sslBonusMult;
      reward = Math.round(rankMeta.winPay * finalSslMult * cyclistMult * mercMult * effortMult * acMult);
      this.money += reward;
      this.totalWon += reward;
      this._recordIsoWeekProfit(reward);
      if (this.isMercoldi()) this.mercoldiWins += 1;

      const cyclistNote = this.hasCyclistStance ? ' · 🚴 +15%' : '';
      if (unlockedSslNow) {
        message = `🌟 SUPERSONIC LEGEND (SSL) RAGGIUNTO! Stemma SSL appeso sul muro sopra il PC e +25% permanente su Rocket League! (+${formatNum(reward)} €${cyclistNote}${acNote})`;
        this._emit('sound', 'jackpot');
        this._emit('confetti');
        this._emit('unlocksChanged');
      } else if (nextIdx > prevIdx) {
        message = `${this._lastRlOvershot ? '🚀🚀 OVERSHOT! Doppio rank up: ' : '🚀 RANK UP! '}Sei salito a ${rankMeta.icon} ${rankMeta.name}! (+${formatNum(reward)} €${this.rocketLeague.reachedSsl ? ' · +25% SSL' : ''}${cyclistNote}${acNote})`;
        this._emit('sound', 'rankUp');
      } else {
        message = `🌟 Vittoria da Supersonic Legend (SSL)! Dominio totale (+${formatNum(reward)} € · +25% SSL${cyclistNote}${acNote})!`;
        this._emit('sound', 'jackpot');
        this._emit('confetti');
      }
    } else if (roll < winChance + drawChance) {
      outcome = 'stay';
      const rankMeta = ROCKET_LEAGUE_RANKS[prevIdx];
      reward = Math.round(15 * sslBonusMult * cyclistMult * mercMult * effortMult * acMult);
      this.money += reward;
      this.totalWon += reward;
      this._recordIsoWeekProfit(reward);
      message = `⏱️ Supplementari infiniti! Resti in ${rankMeta.icon} ${rankMeta.name} (+${formatNum(reward)} €${this.hasCyclistStance ? ' · 🚴 +15%' : ''}${acNote}).`;
      this._emit('sound', 'click');
    } else {
      outcome = 'derank';
      nextIdx = Math.max(0, prevIdx - 1);
      this.rocketLeague.rankIndex = nextIdx;
      this.rocketLeague.losses += 1;
      const rankMeta = ROCKET_LEAGUE_RANKS[nextIdx];
      const excuse = randomFrom(RL_LOSS_QUOTES);
      message =
        nextIdx < prevIdx
          ? `📉 DERANK a ${rankMeta.icon} ${rankMeta.name}! "${excuse}"`
          : `📉 Sconfitta in ${rankMeta.icon} ${rankMeta.name}! "${excuse}"`;
      this._emit('sound', 'rankDown');
      this._lastRlExcuse = excuse;
    }

    const monty = this._maybeTriggerMontyDebuff(0.03);

    this.advanceClock(25);
    this._saveLocal();
    const netDelta = reward - (monty.triggered ? monty.loss : 0);
    if (netDelta !== 0) {
      this._emit('chipsChange', { chips: this.money, delta: netDelta });
    }
    this._emit('stateChange');
    if (monty.triggered) {
      message = `${message} — ${monty.banner}`;
    } else {
      this.notify(
        outcome === 'derank' ? `🚗 Rocket League: "${this._lastRlExcuse}"` : message,
        outcome === 'derank' ? 'loss' : 'win'
      );
    }
    this._checkAchievements();
    return {
      ok: true,
      outcome,
      reward,
      montyTriggered: monty.triggered,
      rank: ROCKET_LEAGUE_RANKS[nextIdx],
      message,
    };
  }

  getWeekNumber() {
    return Math.floor((Math.max(1, this.dayNumber) - 1) / 7) + 1;
  }

  hasDoneWowRaidThisWeek() {
    return this.lastWowRaidWeek >= this.getWeekNumber();
  }

  hasDoneDonnineThisWeek() {
    return this.lastDonnineWeek >= this.getWeekNumber();
  }

  goOutDonnine(tierId) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isHouseboundByCrash()) {
      const msg = `🚑 Sei in infortunio grave col Liberty 150S (${this.leaveDaysLeft}g rimasti): non puoi andare a donnine né uscire di casa!`;
      this.notify(msg, 'error');
      return { ok: false, message: msg };
    }
    if (this.hasDoneDonnineThisWeek()) {
      return {
        ok: false,
        message: 'Hai già fatto la tua serata settimanale dal listino PEC! Prossimo listino lunedì.',
      };
    }
    if (this.isSleepyTime()) {
      return {
        ok: false,
        message: `Sono le ${this.getBedtimeLabel()}! Troppo tardi per uscire, vai a letto.`,
      };
    }
    const tier = getPecNightTierById(tierId);
    if (!tier) return { ok: false, message: 'Pacchetto PEC non trovato.' };
    const tierPrice = this.getPecTierPrice(tier.price);
    if (!this.canAfford(tierPrice)) {
      this.notify(`Ti servono ${formatNum(tierPrice)} € per ${tier.name}.`, 'error');
      return { ok: false, message: `Servono ${formatNum(tierPrice)} € per prenotare.` };
    }

    this.money -= tierPrice;
    this.lastDonnineWeek = this.getWeekNumber();
    this.donnineCount += 1;
    this.todayFlags.dailyBonusPct += tier.bonusPct;
    if (this.life?.friends?.flankerNextPec) {
      this.life.friends.flankerNextPec = false;
    }
    if (this.todayFlags?.friendFx?.flankerVip) {
      this.todayFlags.friendFx.flankerVip = false;
    }

    let extraBonus = '';
    if (tier.bonusPowerUp) {
      const puKeys = ['sniff', 'whatsapp', 'oil2x', 'sofaShield'];
      const count = tier.id === 'limo' ? 2 : 1;
      for (let i = 0; i < count; i += 1) {
        const key = randomFrom(puKeys);
        this.inventory[key] = (this.inventory[key] || 0) + 1;
      }
      extraBonus = ` + ${count} Power-Up omaggio!`;
    }

    this.advanceClock(tier.minutes);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -tierPrice });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');

    const msg = `${tier.icon} Serata prenotata via PEC: ${tier.name}! Morale del Berò +${tier.bonusPct}% oggi${extraBonus}`;
    this.notify(msg, 'win');
    return { ok: true, message: msg };
  }

  isPostDinnerEvening() {
    return Boolean(this.mealProgress.cena?.resolved) || this.currentMinutes >= 20 * 60;
  }

  canStartWowRaid() {
    return (
      this.dayPhase !== DayPhase.MORNING &&
      !this.isSleepyTime() &&
      !this.hasDoneWowRaidThisWeek() &&
      this.isPostDinnerEvening()
    );
  }

  hasVacation(id) {
    return this.vacations.includes(id);
  }

  hasVipTitle(id) {
    return this.vipTitles.includes(id);
  }

  getActiveVipTitleLabel() {
    const base = this.activeVipTitle ? getVipTitleById(this.activeVipTitle)?.label || '' : '';
    if (this.hasAscension(1)) {
      const ascTag = this.getAscensionLabel();
      // Il Maffucci (v5.101.0, prima Re della Serra): titolo in cima alla gerarchia, al posto di PATRON.
      const epoch = this.getEpoch(); // Epoche (v5.96.0): dal VI il titolo del grado (Il Maffucci = 👑 accanto al grado)
      if (epoch && this.isCapoKing?.()) return base ? `${ascTag}👑 · ${epoch.icon} ${epoch.title} · ${base}` : `${ascTag}👑 · ${epoch.icon} ${epoch.title}`;
      if (this.isCapoKing?.()) return base ? `${ascTag} · 👑 IL MAFFUCCI · ${base}` : `${ascTag} · 👑 IL MAFFUCCI`;
      if (epoch) return base ? `${ascTag} · ${epoch.icon} ${epoch.title} · ${base}` : `${ascTag} · ${epoch.icon} ${epoch.title}`;
      return base ? `${ascTag} · ${base}` : `${ascTag} PATRON`;
    }
    if (this.hasPrestige(3)) {
      return base ? `👑 P3 · ${base}` : '👑 LEGGENDA P3';
    }
    return base;
  }

  getUniqueCardsCount() {
    return Object.keys(this.cardCollection).filter((k) => (this.cardCollection[k] || 0) > 0).length;
  }

  getWeeklyGamingBill() {
    if (this.hasPatronTalent('tax_exempt')) return 0;
    const pcRoomCount =
      this.roomUpgrades.length +
      this.endgameUpgrades.filter((id) => getEndgameUpgradeById(id)?.room3d).length;
    const acExtra = this.isAcHeaterActive() ? AC_HEATER_POWERUP.weeklyBillExtra : 0;
    const base = (120 + pcRoomCount * 90 + acExtra) * (this._dreamRule?.('bollette')?.billMult || 1); // 🌀 Bollette pazze (v6.11.0)
    return this.hasActivePact('wild_market') ? base * 2 : base;
  }

  getWeeklyJeepBill() {
    if (!this.jeep.owned || this.hasPatronTalent('tax_exempt')) return 0;
    const base = (450 + this.jeep.tuningParts.length * 60) * (this._dreamRule?.('bollette')?.billMult || 1);
    return this.hasActivePact('wild_market') ? base * 2 : base;
  }

  // === GITE IN GIORNATA IN TOSCANA (v5.21.0) ===

  /** Evento del giorno da mostrare: lo Straordinario in Serra non compare se oggi non puoi lavorare. */
  getShownDailyEvent() {
    const ev = this.dailyEvent;
    if (ev?.id === 'straordinario_serra' && this.leaveType) return null;
    return ev || null;
  }

  isOnMedicalLeave() {
    return Boolean(this.leaveType) && this.leaveDaysLeft > 0;
  }

  /** Si può partire sempre (anche in malattia o infortunio), una gita al giorno, entro le 17:00. */
  canTakeDayTrip() {
    if (this.todayFlags.dayTripDone) return { ok: false, reason: '🚗 La gita di oggi l’hai già fatta: domani si riparte!' };
    if (this.dayPhase === DayPhase.MORNING) return { ok: false, reason: '☀️ Prima finisci la routine del mattino!' };
    if (this.isJuventusMatchActive()) return { ok: false, reason: '⚫⚪ C’è la Juve in TV: la gita può aspettare!' };
    if (this.isSleepyTime() || this.currentMinutes > DAY_TRIP_LAST_DEPARTURE_MIN) {
      return { ok: false, reason: '🌙 È tardi per partire: le gite si fanno entro le 17:00.' };
    }
    return { ok: true, reason: '' };
  }

  takeDayTrip(tripId) {
    const trip = getDayTripById(tripId);
    if (!trip) return { ok: false, reason: 'Gita non trovata' };
    const can = this.canTakeDayTrip();
    if (!can.ok) {
      this.notify(can.reason, 'error');
      return { ok: false, reason: can.reason };
    }
    const price = this.getVacationPrice(trip.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per la gita a ${trip.place}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.todayFlags.dayTripDone = true;
    this.todayFlags.dailyBonusPct += trip.bonusPct;
    if (!this.dayTripsVisited.includes(trip.id)) this.dayTripsVisited.push(trip.id);
    this.advanceClock(trip.hours * 60);

    // In malattia o infortunio le Vacanze da Sogno sono bloccate, quindi le gite in giornata contano per la Prova del Mare!
    const countsForSeaTrial = this.isOnMedicalLeave();
    if (countsForSeaTrial) {
      this.trackStory('vacation');
    }

    // In malattia o infortunio l'INPS può passare mentre sei via: multa nelle Bollette.
    let fine = 0;
    if (countsForSeaTrial && Math.random() < DAY_TRIP_INPS_CHANCE) {
      fine = this.getScaledPrice(DAY_TRIP_INPS_FINE);
      this.bills.inpsFineDue = (this.bills.inpsFineDue || 0) + fine;
      this.inpsTripFines = (this.inpsTripFines || 0) + 1;
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('stateChange');
    const seaNote = countsForSeaTrial && this.hasAscension?.(1) ? ' · +1 Prova del Mare 🌊' : '';
    if (fine > 0) {
      this._emit('sound', 'alert');
      this.notify(`🚨 L’INPS è passato mentre eri a ${trip.place}! Multa di ${formatNum(fine)} € nelle Bollette.${seaNote}`, 'error');
    } else {
      this._emit('sound', 'win');
      this.notify(`${trip.icon} Che giornata a ${trip.place}! Morale +${trip.bonusPct}% per oggi.${seaNote}`, 'win');
    }
    return { ok: true, trip, price, fine, caught: fine > 0 };
  }

  getTotalBillsDue() {

    return (this.bills.gamingDue || 0) + (this.bills.jeepDue || 0) + (this.bills.inpsFineDue || 0) + (this.bills.scamDue || 0);
  }

  /**
   * Missione "Paga una bolletta" senza bollette da pagare: arriva la Bolletta truffa dell'ENEL,
   * il doppio di una Bolletta Gaming normale. Mai con l'Esenzione Totale (missione già fatta).
   */
  _ensureQuestBill() {
    if (this.hasPatronTalent('tax_exempt')) return false;
    // Solo bollette che si possono pagare davvero da 📱 Bollette.
    const payable = (this.bills.gamingDue || 0) + (this.bills.inpsFineDue || 0) + (this.bills.scamDue || 0) + (this.jeep?.owned ? this.bills.jeepDue || 0 : 0);
    if (payable > 0) return false;
    const quest = this.getNextChapterQuest();
    // v5.106.0: anche la Prova della Casa (asc_bill) fa arrivare la bolletta.
    const chapterBill = quest.type === 'chapter' && quest.reqs.some((r) => r.key === 'story_bill' && !r.done);
    if (!chapterBill && !this.questNeeds('asc_bill')) return false;
    const amount = this.getWeeklyGamingBill() * 2;
    if (amount <= 0) return false;
    // v5.65.0: la bolletta della missione arriva solo quando si può pagare.
    if (this.money < amount * 1.5) return false;
    this.bills.scamDue = amount;
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`🧾⚡ È arrivata una bolletta dell'ENEL… da ${formatNum(amount)} €! Puzza di truffa, ma va pagata (📱 Bollette).`, 'error');
    return true;
  }

  // === MONEY-SINKS: ENDGAME, TUNING, BOLLETTE, GOURMET, VACANZE, CARTE, VIP, POLPOCOIN ===

  buyEndgameUpgrade(id) {
    const item = getEndgameUpgradeById(id);
    if (!item) return { ok: false, reason: 'Upgrade non trovato' };
    if (this.hasEndgameUpgrade(id)) return { ok: false, reason: 'Già acquistato' };
    const price = item.room3d ? this.getTechPrice(item.price) : this.getScaledPrice(item.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${item.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.endgameUpgrades.push(id);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`${item.icon} ${item.name} sbloccato! Ammiralo subito in 3D!`, 'win');
    this._checkAchievements();
    return { ok: true };
  }

  buyJeepPremiumPaint(paintId) {
    if (!this.jeep.owned) return { ok: false, reason: 'Prima compra la Jeep Avenger!' };
    const paint = getJeepPremiumPaintById(paintId);
    if (!paint) return { ok: false, reason: 'Vernice non trovata' };
    if (paint.requiresCalendar && !this.hasDailyReward?.(paint.requiresCalendar)) {
      const msg = `"${paint.name}" è un premio del 📅 Calendario.`;
      this.notify(msg, 'error');
      return { ok: false, reason: msg };
    }
    if (paint.requiresCapoSeason && !this.hasCapoSeasonDone(paint.requiresCapoSeason)) {
      const msg = `Chiudi la Stagione ${paint.requiresCapoSeason} della Serra per sbloccare "${paint.name}"!`;
      this.notify(msg, 'error');
      return { ok: false, reason: msg };
    }
    if (paint.requiresAscension && !this.hasAscension(paint.requiresAscension)) {
      const msg = `Serve Ascensione 🔱 ${toRoman(paint.requiresAscension)} per sbloccare "${paint.name}"!`;
      this.notify(msg, 'error');
      return { ok: false, reason: msg };
    }
    if (paint.requiresPrestige && !this.hasPrestige(paint.requiresPrestige)) {
      const msg = `Serve Prestigio ⭐${paint.requiresPrestige} per sbloccare "${paint.name}"!`;
      this.notify(msg, 'error');
      return { ok: false, reason: msg };
    }

    if (!this.hasJeepPremiumPaint(paintId)) {
      const price = this.getJeepPaintPrice(paint.price);
      if (!this.canAfford(price)) {
        this.notify(`Servono ${formatNum(price)} € per vernice ${paint.name}.`, 'error');
        return { ok: false, reason: 'Fondi insufficienti' };
      }
      this.money -= price;
      this.jeep.premiumPaints.push(paintId);
      this._emit('chipsChange', { chips: this.money, delta: -price });
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      this._emit('sound', 'click');
    }

    this.jeep.colorHex = paint.hex;
    this.jeep.paintId = paintId;
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this.notify(`✨ Vernice VIP "${paint.name}" applicata alla Jeep Avenger!`, 'win');
    return { ok: true };
  }

  // ===== v5.87.0: tuning del Liberty 150S =====
  _scooterModsState() {
    if (!this.scooterMods) this.scooterMods = sanitizeScooterMods(null);
    return this.scooterMods;
  }

  hasLibertyPart(id) {
    return Boolean(this.scooterMods?.parts?.includes(id));
  }

  hasLibertySlick() {
    return Boolean(this.scooterOwned && this.scooterMods?.slick);
  }

  /** Probabilità di incidente andando in serra col Liberty (sale con le Gomme Slick). */
  getScooterCrashChance() {
    return this.hasLibertySlick() ? LIBERTY_SLICK.crashChance : LIBERTY_SLICK.baseCrashChance;
  }

  _scooterTuneGuard() {
    if (!this.scooterOwned) return { ok: false, reason: 'Prima compra il Liberty 150S!' };
    return null;
  }

  _payScooterTune(basePrice, label) {
    const price = this.getTechPrice(basePrice);
    if (!this.canAfford(price)) {
      this.notify(`Servono ${formatNum(price)} € per ${label}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this._emit('chipsChange', { chips: this.money, delta: -price });
    return { ok: true, price };
  }

  _afterScooterTune(msg) {
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('stateChange');
    this.notify(msg, 'win');
    return { ok: true };
  }

  /** Compra (se serve) e mette una vernice sul Liberty. */
  paintLiberty(paintId) {
    const g = this._scooterTuneGuard();
    if (g) return g;
    const paint = LIBERTY_PAINTS.find((p) => p.id === paintId);
    if (!paint) return { ok: false, reason: 'Vernice non trovata' };
    const m = this._scooterModsState();
    if (!m.paints.includes(paint.id)) {
      const pay = this._payScooterTune(paint.price, paint.name);
      if (!pay.ok) return pay;
      m.paints.push(paint.id);
    }
    m.paint = paint.id;
    return this._afterScooterTune(`🎨 Liberty verniciato: ${paint.name}!`);
  }

  buyLibertyPart(partId) {
    const g = this._scooterTuneGuard();
    if (g) return g;
    const part = LIBERTY_TUNING_PARTS.find((p) => p.id === partId);
    if (!part) return { ok: false, reason: 'Pezzo non trovato' };
    if (this.hasLibertyPart(partId)) return { ok: false, reason: 'Già montato' };
    const pay = this._payScooterTune(part.price, part.name);
    if (!pay.ok) return pay;
    this._scooterModsState().parts.push(partId);
    this._emit('confetti');
    return this._afterScooterTune(`${part.icon} ${part.name} montato sul Liberty 3D!`);
  }

  /** Gomme Slick: la prima volta si comprano, poi si montano e smontano gratis. */
  setLibertySlick(on) {
    const g = this._scooterTuneGuard();
    if (g) return g;
    const m = this._scooterModsState();
    if (on && !m.slickOwned) {
      const pay = this._payScooterTune(LIBERTY_SLICK.price, LIBERTY_SLICK.name);
      if (!pay.ok) return pay;
      m.slickOwned = true;
    }
    m.slick = Boolean(on && m.slickOwned);
    return this._afterScooterTune(
      m.slick ? '🏁 Gomme Slick montate! Bonus del Liberty in serra raddoppiato… e occhio alle curve.' : '🛞 Rimesse le gomme stradali: si va piano ma sicuri.'
    );
  }

  buyJeepTuning(partId) {
    if (!this.jeep.owned) return { ok: false, reason: 'Prima compra la Jeep Avenger!' };
    const part = getJeepTuningById(partId);
    if (!part) return { ok: false, reason: 'Accessorio non trovato' };
    if (this.hasJeepTuning(partId)) return { ok: false, reason: 'Già montato' };
    const price = this.getTechPrice(part.price);
    if (!this.canAfford(price)) {
      this.notify(`Servono ${formatNum(price)} € per ${part.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.jeep.tuningParts.push(partId);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`${part.icon} ${part.name} montato sulla Jeep 3D!`, 'win');
    return { ok: true };
  }

  washJeepToday() {
    if (!this.jeep.owned) return { ok: false, reason: 'Nessuna Jeep in garage.' };
    if (this.isHouseboundByCrash()) {
      this.notify('🚑 Non puoi uscire di casa durante il mese di infortunio col Liberty 150S!', 'error');
      return { ok: false, reason: 'Bloccato in casa per infortunio' };
    }
    if (this.isJeepAtMechanic()) {
      return { ok: false, reason: `La Jeep è dal meccanico (${this.jeep.mechanicDaysLeft}g rimasti)!` };
    }
    if (this.todayFlags.jeepWashedToday) {
      return { ok: false, reason: 'Jeep già lucidata e col pieno oggi!' };
    }
    const washPrice = this.getScaledPrice(JEEP_CARWASH_PRICE);
    if (!this.canAfford(washPrice)) {
      this.notify(`Servono ${formatNum(washPrice)} € per Autolavaggio & Pieno VIP.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= washPrice;
    this.todayFlags.jeepWashedToday = true;
    this.todayFlags.dailyBonusPct += 5;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -washPrice });
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify('🧼 Jeep Avenger tirata a lucido + pieno fatto! (+5% morale menù oggi)', 'win');
    return { ok: true };
  }

  payBill(billType) {
    const key = billType === 'jeep' ? 'jeepDue' : billType === 'inps' ? 'inpsFineDue' : billType === 'scam' ? 'scamDue' : 'gamingDue';
    const due = this.bills[key] || 0;
    if (due <= 0) return { ok: false, reason: 'Nessuna bolletta da pagare!' };
    if (!this.canAfford(due)) {
      this.notify(`Ti servono ${formatNum(due)} € per saldare questa spesa.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= due;
    this.bills[key] = 0;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -due });
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify(
      billType === 'scam'
        ? `⚡ Bolletta dell'ENEL pagata (${formatNum(due)} €). Truffa o no, adesso sei in regola!`
        : billType === 'inps'
        ? `🧾 Multa INPS pagata (${formatNum(due)} €). La prossima volta stai a letto!`
        : billType === 'jeep'
        ? `🚙 Bollo & Manutenzione Jeep saldati (${formatNum(due)} €)! Bonus Jeep riattivo!`
        : `⚡ Bolletta Gaming & Fibra 10G saldata (${formatNum(due)} €)! Bonus Camera riattivi!`,
      'win'
    );
    return { ok: true };
  }

  buyGourmetForToday(tierId) {
    const tier = getGourmetTierById(tierId);
    if (!tier) return { ok: false, reason: 'Pacchetto non trovato' };
    if (this.todayFlags.gourmetTier === tierId) {
      return { ok: false, reason: 'Già attivo per il menù di oggi!' };
    }
    if (this.todayFlags.gourmetTier === 'stellato') {
      return { ok: false, reason: 'Hai già la Cesta IGP top attiva oggi!' };
    }
    const price = this.getScaledPrice(tier.price);
    if (!this.canAfford(price)) {
      this.notify(`Servono ${formatNum(price)} € per ${tier.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.todayFlags.gourmetTier = tierId;
    this.addNpcXp('friggitora', 45);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'sizzle');
    this._emit('stateChange');
    this.notify(`${tier.icon} ${tier.name} portata alla Friggitora! Vincite menù ×${tier.bonusMult} oggi!`, 'win');
    return { ok: true };
  }

  bookVacation(vacationId) {
    if (this.isBossSuspicionMax()) {
      this.notify('📞 Il Capo della Serra non firma le ferie: lavora almeno un giorno, poi parti!', 'error');
      return { ok: false, reason: 'Sospetto del Capo al massimo' };
    }
    if (this.isHouseboundByCrash()) {
      this.notify(
        `🚑 Sei bloccato a casa per l'incidente col Liberty 150S (${this.leaveDaysLeft}g rimasti): niente vacanze!`,
        'error'
      );
      return { ok: false, reason: 'Bloccato in casa per infortunio' };
    }
    if (this.isOnMedicalLeave()) {
      this.notify(`🤒 Sei in ${this.leaveType === 'sick' ? 'malattia' : 'infortunio'} (${this.leaveDaysLeft}g rimasti): niente Vacanze da Sogno finché non torni in serra!`, 'error');
      return { ok: false, reason: 'In malattia o infortunio' };
    }
    const vac = getVacationById(vacationId);
    if (!vac) return { ok: false, reason: 'Vacanza non trovata' };
    const price = this.getVacationPrice(vac.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${vac.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    const isNew = !this.vacations.includes(vacationId);
    if (isNew) {
      this.vacations.push(vacationId);
    }

    let vacFerieUsed = 0;
    let vacBossAdded = 0;
    // Salta i giorni di vacanza (aggiornando eventuali ferie/meccanico/assenza Friggitora/mercato PolpoCoin)
    for (let i = 0; i < vac.daysSkipped; i += 1) {
      // Registra saldo di fine giornata nell'Estratto Conto del Berò
    if (!Array.isArray(this.netWorthHistory)) this.netWorthHistory = [];
    this.netWorthHistory.push({ day: this.dayNumber, money: this.money });
    if (this.netWorthHistory.length > 30) {
      this.netWorthHistory = this.netWorthHistory.slice(-30);
    }

    this._capoCloseDay('vacation');
    this.dayNumber += 1;
      // v5.61.0: ogni giorno lun–ven passato in vacanza (non quello del rientro) usa le ferie o alza il Sospetto
      if (i < vac.daysSkipped - 1) {
        const missed = this._bossVacationDay();
        vacFerieUsed += missed.ferie;
        vacBossAdded += missed.added;
      }
      if (this.jeep.owned && this.jeep.mechanicDaysLeft > 0) {
        this.jeep.mechanicDaysLeft = Math.max(0, this.jeep.mechanicDaysLeft - 1);
        if (this.jeep.mechanicDaysLeft === 0) {
          this.jeep.mechanicReason = '';
          this.jeep.daysSinceLastBreakdown = 0;
        }
      }
      if (this.momAwayDaysLeft > 0) {
        this.momAwayDaysLeft = Math.max(0, this.momAwayDaysLeft - 1);
        if (this.momAwayDaysLeft === 0) this.momAwayReason = '';
      } else {
        this.daysUntilNextMomAway = Math.max(1, (this.daysUntilNextMomAway || 10) - 1);
      }
      this._tickPolpoPriceInternal();
    }
    this.setClockMinutes(7 * 60 + 30);
    this.dayPhase = DayPhase.MORNING;
    this.todayFlags = createDefaultTodayFlags(this.money);
    const vacWeek = this.getWeekNumber();
    if (!this.weekly || this.weekly.weekNumber !== vacWeek) {
      this.weekly = createDefaultWeeklyState(vacWeek);
    }
    this.mealProgress = createEmptyMealProgress();
    this.tripleteClaimed = false;
    this.dayMenu = this._buildCurrentDayMenu();
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);
    this.calendarEvent = getMonthlyCalendarEvent(this.dayNumber);
    this.juveMatch = this._juveMatchForDay(this.dayNumber);
    this.friendBirthday = computeFriendBirthdayEvent(this.dayNumber, this.runSeed);

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('dayChanged', { dayNumber: this.dayNumber });
    this._emit('stateChange');
    this.notify(
      `${vac.icon} Che spettacolo ${vac.name}! Rientri al Giorno ${this.dayNumber}${isNew ? ` · ${vac.souvenir} sbloccata!` : '!'}${
        vacFerieUsed ? ` 🏖️ Usati ${vacFerieUsed} ${vacFerieUsed === 1 ? 'giorno' : 'giorni'} di ferie.` : ''
      }${vacBossAdded ? ` 📞 Sospetto del Capo +${vacBossAdded} (${this.bossSuspicion}/${BOSS_SUSPICION.max}).` : ''}`,
      'win'
    );
    this._ensureQuestBill();
    this._ensureFamilyFuel();
    this._ensureJuveFriendly();
    this._ensureCapoStarted();
    this._checkAchievements();
    return { ok: true, vacation: vac, isNew };
  }

  buyVipTitle(titleId) {
    const item = getVipTitleById(titleId);
    if (!item) return { ok: false, reason: 'Titolo non trovato' };
    if (!this.hasVipTitle(titleId)) {
      const price = this.getScaledPrice(item.price);
      if (!this.canAfford(price)) {
        this.notify(`Ti servono ${formatNum(price)} € per ${item.label}.`, 'error');
        return { ok: false, reason: 'Fondi insufficienti' };
      }
      this.money -= price;
      this.vipTitles.push(titleId);
      this._emit('chipsChange', { chips: this.money, delta: -price });
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      this._emit('sound', 'click');
    }
    this.activeVipTitle = titleId;
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`👑 Titolo VIP attivo in Classifica: ${item.label}!`, 'win');
    return { ok: true };
  }

  /** Sala VIP (app del telefono): si apre con Capitolo 3 + Jeep Avenger. */
  isVipLoungeUnlocked() {
    return this.hasStoryUnlock('cap3') && Boolean(this.jeep?.owned);
  }

  /** Giro al gruppo attivo oggi: vincite dei piatti ×2 fino a quando si dorme. */
  hasGroupRoundToday() {
    return Boolean(this.todayFlags.groupRoundFrom);
  }

  getGroupRoundDishMultiplier() {
    return this.hasGroupRoundToday() ? GROUP_ROUND_DISH_MULT : 1;
  }

  /** Sala VIP: offri il giro a chi è in Casa (una volta al giorno). */
  spendForFriendsRound() {
    if (this.todayFlags.groupRoundOffered) {
      this.notify('🍾 Il giro l’hai già offerto oggi: domani si replica!', 'error');
      return { ok: false, reason: 'Già offerto oggi' };
    }
    const price = this.getScaledPrice(ROUND_FOR_FRIENDS_PRICE);
    if (!this.canAfford(price)) {
      this.notify(`Servono ${formatNum(price)} € per offrire il giro al gruppo!`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.todayFlags.groupRoundOffered = true;
    this.todayFlags.groupRoundFrom = this.todayFlags.groupRoundFrom || 'te';
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`🍾 Giro offerto! Oggi le vincite dei piatti valgono ×${GROUP_ROUND_DISH_MULT} per te e per chi è in Casa.`, 'win');
    return { ok: true };
  }

  /** Un amico in Casa ha offerto il giro: piatti ×2 fino a quando dormi. */
  receiveGroupRound(fromName = 'Un amico') {
    const already = this.hasGroupRoundToday();
    if (!already) this.todayFlags.groupRoundFrom = String(fromName).slice(0, 24);
    this._saveLocal();
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      already
        ? `🍻 Anche ${fromName} ha offerto un giro! Il ×${GROUP_ROUND_DISH_MULT} sui piatti è già attivo oggi.`
        : `🍻 ${fromName} offre il giro a tutta la Casa! Oggi le vincite dei piatti valgono ×${GROUP_ROUND_DISH_MULT}.`,
      'win'
    );
  }

  _tickPolpoPriceInternal() {
    const prev = Math.max(12, this.polpo.price || 100);
    const isFever = this.calendarEvent?.id === 'polpo_fever';
    const trend = this.polpo.nextTrend || this._rollNextPolpoTrend();
    let pctChange = 0;
    let bucket = trend;

    if (trend === 'dump') {
      pctChange = -(0.18 + Math.random() * 0.2) * (isFever ? 1.45 : 1);
    } else if (trend === 'pump') {
      pctChange = (0.18 + Math.random() * 0.28) * (isFever ? 1.55 : 1);
    } else {
      // Anche in giornata "laterale", variazione garantita di almeno ±10% dal giorno prima!
      const sign = Math.random() < 0.5 ? -1 : 1;
      pctChange = sign * (0.11 + Math.random() * 0.08) * (isFever ? 1.35 : 1);
      bucket = pctChange > 0 ? 'pump' : 'dump';
    }

    const polpoEpoch = this._epochRule('polpo'); // Epoca del Polpo (v5.96.0): il mercato si muove di più
    if (polpoEpoch) pctChange *= polpoEpoch.polpoSwingMult;
    const polpoDream = this._dreamRule?.('polpo'); // 🌀 Polpo nervoso (v6.11.0)
    if (polpoDream) pctChange *= polpoDream.swingMult;

    if (prev > 420 && pctChange > 0) {
      pctChange = Math.max(0.11, pctChange * 0.55);
    }
    if (prev >= 2250 && pctChange > 0) {
      pctChange = -(0.16 + Math.random() * 0.16);
      bucket = 'dump';
    }
    if (prev <= 15 && pctChange < 0) {
      pctChange = 0.25 + Math.random() * 0.18;
      bucket = 'pump';
    }

    let nextPrice = Math.max(12, Math.min(2500, Math.round(prev * (1 + pctChange))));
    // Guardia matematica: garantisce sempre una variazione reale >= 10% dal giorno prima
    if (Math.abs(nextPrice - prev) / prev < 0.1) {
      const upCandidate = Math.ceil(prev * 1.1);
      const downCandidate = Math.floor(prev * 0.9);
      if (pctChange >= 0 && upCandidate <= 2500) {
        nextPrice = upCandidate;
      } else if (downCandidate >= 12) {
        nextPrice = downCandidate;
        bucket = 'dump';
      } else {
        nextPrice = Math.min(2500, upCandidate);
        bucket = 'pump';
      }
    }

    const actualPctChange = (nextPrice - prev) / prev;
    this.polpo.price = nextPrice;
    this.polpo.history = [...this.polpo.history.slice(-13), nextPrice];
    this.polpo.lastNews = randomFrom(POLPO_NEWS[bucket]);
    this.polpo.nextTrend = this._rollNextPolpoTrend();
    return { prev, nextPrice, pctChange: actualPctChange };
  }

  refreshPolpoMarket() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}! Il Polpo dorme: vai a letto!` };
    }
    const prev = this.polpo.price || 100;
    // Movimento intraday limitato a 1%–3% max (i grossi sbalzi succedono solo da un giorno all'altro!)
    const magnitude = 0.01 + Math.random() * 0.02;
    const sign = Math.random() < 0.5 ? -1 : 1;
    const pctChange = sign * magnitude;
    let nextPrice = Math.round(prev * (1 + pctChange));
    if (nextPrice === prev) nextPrice = prev + sign;
    nextPrice = Math.max(12, Math.min(2500, nextPrice));

    const actualPct = (((nextPrice - prev) / Math.max(1, prev)) * 100).toFixed(1);
    const signStr = nextPrice >= prev ? '+' : '';
    this.polpo.price = nextPrice;
    this.polpo.history = [...this.polpo.history.slice(-13), nextPrice];
    this.polpo.lastNews = `📊 Quotazione aggiornata (${signStr}${actualPct}%): mercato calmo durante la giornata.`;

    this.advanceClock(15);
    this._emit('sound', nextPrice >= prev ? 'click' : 'loss');
    return { ok: true, prev, nextPrice, pctChange };
  }

  /**
   * Motore Slot Machine potenziato:
   * - Puntata libera (1..250 €)
   * - Quote e probabilità in GameBalance.js (SLOT_SYMBOLS, SLOT_RULES)
   * - Anti-streak: se vinci troppo di fila (3-4 vittorie consecutive), la macchinetta ti fa perdere per forza!
   * - Pity 5 sconfitte (con Perk Pietà): TRIS garantito!
   */
  spinSlotMachine(betAmount, { rankPlay = true } = {}) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: `😴 Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a letto!` };
    }
    const maxSlotBet = this.getMaxGameBet();
    const bet = Math.max(1, Math.min(Math.floor(Number(betAmount) || 0), this.money, maxSlotBet));
    if (bet <= 0 || !this.canAfford(bet)) {
      return { ok: false, message: 'Soldi insufficienti! Chiedi la Paghetta della Mamma.' };
    }

    this.money -= bet;
    this._emit('chipsChange', { chips: this.money, delta: -bet });

    const count = SLOT_SYMBOLS.length;
    const pickWeightedTris = () => {
      const totalW = SLOT_SYMBOLS.reduce((acc, s) => acc + s.weight, 0);
      let r = Math.random() * totalW;
      for (let i = 0; i < count; i += 1) {
        r -= SLOT_SYMBOLS[i].weight;
        if (r <= 0) return i;
      }
      return count - 1;
    };

    const makeDistinctReels = () => {
      const idxs = [0, 1, 2, 3, 4, 5];
      for (let i = idxs.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
      }
      return [idxs[0], idxs[1], idxs[2]];
    };

    const makePairReels = () => {
      const pairIdx = Math.floor(Math.random() * count);
      let oddIdx = Math.floor(Math.random() * (count - 1));
      if (oddIdx >= pairIdx) oddIdx += 1;
      const arr = [pairIdx, pairIdx, oddIdx];
      for (let i = arr.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    };

    const pityActive = this.shouldTriggerPityWin();
    let forcedCooldown = false;
    let outcome = 'loss';
    let reels = [0, 1, 2];

    if (pityActive) {
      this.consumePityWin();
      const idx = pickWeightedTris();
      reels = [idx, idx, idx];
      outcome = 'tris';
    } else if (
      this.slotWinStreak >= SLOT_RULES.cooldownAfter ||
      (this.slotWinStreak === SLOT_RULES.cooldownAfter - 1 && Math.random() < SLOT_RULES.cooldownChanceAt3)
    ) {
      // Se vinci troppo di fila, ogni tanto perdi per forza!
      forcedCooldown = true;
      reels = makeDistinctReels();
      outcome = 'loss';
    } else {
      const r = Math.random();
      if (r < SLOT_RULES.trisChance) {
        const idx = pickWeightedTris();
        reels = [idx, idx, idx];
        outcome = 'tris';
      } else if (r < SLOT_RULES.trisChance + SLOT_RULES.pairChance) {
        reels = makePairReels();
        outcome = 'pair';
      } else {
        reels = makeDistinctReels();
        outcome = 'loss';
      }
    }

    const bigJackpot = this._rollSlotBigJackpot(bet);
    if (bigJackpot > 0) {
      reels = [0, 0, 0];
      outcome = 'bigjackpot';
    }
    const symbols = bigJackpot > 0 ? [0, 1, 2].map(() => BIG_JACKPOT_SYMBOL) : reels.map((idx) => SLOT_SYMBOLS[idx]);
    const mercMult = this.getMercoldiMultiplier();
    const hotSlotMult = this.dailyEvent?.id === 'slot_calde' ? 1.35 : 1;
    const totalMult = this.getGameWinMultiplier('slots') * hotSlotMult;

    let payout = 0;
    let message = '';
    const comboTxt = symbols.map((s) => s.label).join(' ');
    const extraTag =
      mercMult > 1
        ? ' (🎺 Mercoldì 1.25x!)'
        : hotSlotMult > 1
          ? ' (🎰 Slot Calde +35%!)'
          : '';

    if (outcome === 'bigjackpot') {
      payout = bigJackpot;
      this.slotWinStreak += 1;
      this.addChips(payout);
      this.recordGamblingOutcome(true);
      this._emit('confetti');
      message = `💰💰💰 BIG JACKPOT! Vinci +${formatNum(payout)} €!`;
    } else if (outcome === 'tris') {
      const sym = symbols[0];
      const boosted = this.applyPatronWinBoost(Math.round(bet * sym.payout3 * totalMult), {
        isCasinoGame: true,
      });
      payout = boosted.amount;
      this.slotWinStreak += 1;
      this.addChips(payout);
      this.recordGamblingOutcome(true);
      this.recordMercoldiWinIfActive();
      const prefix = sym.id === 'PAN' ? '🔥 FRITTURA JACKPOT!' : `🌟 TRIS DI ${sym.name.toUpperCase()}!`;
      message = `${prefix} ${comboTxt} — Vinci +${formatNum(payout)} €${boosted.isCrit ? ' (⚡ CRITICO ×2!)' : ''}${extraTag}!`;
    } else if (outcome === 'pair') {
      const boosted = this.applyPatronWinBoost(Math.round(bet * SLOT_RULES.pairMult * totalMult), {
        isCasinoGame: true,
      });
      payout = boosted.amount;
      this.slotWinStreak += 1;
      this.addChips(payout);
      this.recordGamblingOutcome(true);
      this.recordMercoldiWinIfActive();
      message = `🎉 COPPIA! ${comboTxt} — Incassi +${formatNum(payout)} €${boosted.isCrit ? ' (⚡ CRITICO ×2!)' : ''}${extraTag}!`;
    } else {
      this.slotWinStreak = 0;
      this.recordGamblingOutcome(false);
      const refund = this.tryHighRollerRefund(bet);
      message = refund > 0
        ? `${comboTxt} — Perso, ma 🛡️ Assicurazione High-Roller rimborsa +${formatNum(refund)} €!`
        : `${comboTxt} — La Friggitora incassa stavolta!`;
    }

    // Più slot insieme (rank): conta come una partita sola per il rank, come la raffica di Plinko.
    this.recordLedger('slots', { spent: bet, won: payout, play: true, rankPlays: rankPlay ? undefined : 0 });
    if (payout > 0) {
      this.submitRecord('slots', payout, `${comboTxt} (puntata ${formatNum(bet)}€)`);
    } else {
      this._feedSlotBigJackpot(bet);
    }
    this.advanceClock(GAME_MINUTES.slots);
    return {
      ok: true,
      reels,
      symbols,
      outcome,
      forcedCooldown,
      pityActive,
      bet,
      payout,
      message,
    };
  }

  // === BIG JACKPOT DELLA SLOT (Perk Maestro, v5.24.0) ===

  /** Valore attuale del Big Jackpot: base + parte accumulata dalle puntate perse. */
  getSlotBigJackpot() {
    const pool = Math.min(SLOT_BIG_JACKPOT.maxExtra, Math.max(0, this.slotJackpotPool || 0));
    return {
      amount: this.getScaledPrice(SLOT_BIG_JACKPOT.base + pool),
      maxed: pool >= SLOT_BIG_JACKPOT.maxExtra,
      unlocked: this.hasMasterPerk('slots'),
    };
  }

  /** Ogni giro perso alla slot mette una parte della puntata nel Big Jackpot. */
  _feedSlotBigJackpot(bet) {
    const mult = Math.max(1, this.getPrestigeEconomyMultiplier());
    const add = (Math.max(0, bet) * SLOT_BIG_JACKPOT.lossShare) / mult;
    this.slotJackpotPool = Math.min(SLOT_BIG_JACKPOT.maxExtra, (this.slotJackpotPool || 0) + add);
    this._emit('slotJackpotChange', this.getSlotBigJackpot());
  }

  /** Estrazione del Big Jackpot per un giro di slot (solo al Rank 10). Restituisce i € vinti o 0. */
  _rollSlotBigJackpot(bet) {
    if (!this.hasMasterPerk('slots')) return 0;
    const share = Math.min(1, bet / Math.max(1, this.getMaxGameBet()));
    if (Math.random() >= SLOT_BIG_JACKPOT.chance) return 0;
    const jp = this.getSlotBigJackpot();
    const won = Math.max(1, Math.round(jp.amount * share));
    // Si vince solo la propria quota: il resto (puntata non massima) resta nel jackpot.
    this.slotJackpotPool = Math.max(0, ((SLOT_BIG_JACKPOT.base + (this.slotJackpotPool || 0)) * (1 - share)) - SLOT_BIG_JACKPOT.base);
    this.slotBigJackpots = (this.slotBigJackpots || 0) + 1;
    this._emit('slotJackpotChange', this.getSlotBigJackpot());
    return won;
  }

  /**
   * Gira più slot insieme (sbloccate col rank) o la Slot Avanzata a 3 file.
   * Ogni slot costa la puntata e il suo tempo; per il rank conta come una partita.
   */
  spinSlotBatch(betAmount, count = 1, { advanced = false } = {}) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: `😴 Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a letto!` };
    }
    const rank = this.getGameRank('slots');
    const n = Math.max(1, Math.min(Math.floor(count) || 1, slotMachinesForRank(rank)));
    if (advanced && rank < RANK_PERKS.slots.advancedAt) {
      return { ok: false, message: `La Slot Avanzata si sblocca al Rank ${RANK_PERKS.slots.advancedAt}!` };
    }
    const bet = Math.max(1, Math.min(Math.floor(Number(betAmount) || 0), this.getMaxGameBet()));
    if (!this.canAfford(bet * n)) {
      return { ok: false, message: `Servono ${formatNum(bet * n)} € per ${n} slot insieme!` };
    }
    const results = [];
    for (let i = 0; i < n; i += 1) {
      const res = advanced ? this._spinAdvancedSlot(bet, i === 0) : this.spinSlotMachine(bet, { rankPlay: i === 0 });
      if (!res?.ok) break;
      results.push(res);
    }
    if (!results.length) return { ok: false, message: 'Soldi insufficienti!' };
    const totalBet = results.reduce((a, r) => a + r.bet, 0);
    // Ruota Pazza: il totale mostrato include già il bonus, col motivo (crazy.text).
    const crazy = this.takeCrazyBonus('slots');
    const totalPayout = results.reduce((a, r) => a + r.payout, 0) + (crazy?.extra || 0);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, results, totalBet, totalPayout, advanced, crazy };
  }

  /** Slot Avanzata: 3 rulli × 3 file, 5 linee. La puntata si divide sulle linee. */
  _spinAdvancedSlot(bet, rankPlay = true) {
    if (!this.canAfford(bet)) return { ok: false };
    this.money -= bet;
    this._emit('chipsChange', { chips: this.money, delta: -bet });
    const totalW = SLOT_SYMBOLS.reduce((a, s) => a + s.weight, 0);
    const pick = () => {
      let r = Math.random() * totalW;
      for (const s of SLOT_SYMBOLS) {
        r -= s.weight;
        if (r <= 0) return s;
      }
      return SLOT_SYMBOLS[SLOT_SYMBOLS.length - 1];
    };
    const grid = [0, 1, 2].map(() => [0, 1, 2].map(() => pick())); // grid[rullo][fila]
    const lineBet = bet / SLOT_ADVANCED.lines;
    const mult = this.getGameWinMultiplier('slots') * (this.dailyEvent?.id === 'slot_calde' ? 1.35 : 1);
    let raw = 0;
    const hits = [];
    SLOT_ADVANCED_LINES.forEach((line, li) => {
      const [a, b, c] = line.map(([reel, row]) => grid[reel][row]);
      if (a.id === b.id && b.id === c.id) {
        raw += lineBet * SLOT_ADVANCED.linePays[a.id];
        hits.push({ line: li, cells: line, kind: 'tris', sym: a });
      } else if (a.id === b.id) {
        raw += lineBet * SLOT_ADVANCED.pairMult;
        hits.push({ line: li, cells: line.slice(0, 2), kind: 'pair', sym: a });
      }
    });
    const bigJackpot = this._rollSlotBigJackpot(bet);
    if (bigJackpot > 0) {
      for (let reel = 0; reel < 3; reel += 1) grid[reel][1] = BIG_JACKPOT_SYMBOL;
    }
    let payout = 0;
    let isCrit = false;
    if (bigJackpot > 0) {
      payout = bigJackpot;
      this.addChips(payout);
      this.recordGamblingOutcome(true);
      this._emit('confetti');
      this.notify(`💰💰💰 BIG JACKPOT! Vinci +${formatNum(payout)} €!`, 'win');
    } else if (raw > 0) {
      const boosted = this.applyPatronWinBoost(Math.max(1, Math.round(raw * mult)), { isCasinoGame: true });
      payout = boosted.amount;
      isCrit = boosted.isCrit;
      this.addChips(payout);
      this.recordGamblingOutcome(payout > bet);
      if (payout > bet) this.recordMercoldiWinIfActive();
    } else {
      this.recordGamblingOutcome(false);
    }
    this.recordLedger('slots', { spent: bet, won: payout, play: true, rankPlays: rankPlay ? undefined : 0 });
    if (payout > 0) this.submitRecord('slots', payout, `Slot Avanzata: ${hits.length} linee (puntata ${formatNum(bet)}€)`);
    else this._feedSlotBigJackpot(bet);
    this.advanceClock(GAME_MINUTES.slots);
    const tris = hits.filter((h) => h.kind === 'tris');
    const outcome = payout <= 0 ? 'loss' : tris.length ? 'tris' : 'pair';
    return { ok: true, advanced: true, grid, hits, bet, payout, isCrit, outcome, bigJackpot: bigJackpot > 0 };
  }

  buyPolpoCoin(euroAmount) {
    const spend = Math.floor(Number(euroAmount) || 0);
    const minSpend = this.getScaledPrice(50);
    if (spend < minSpend) return { ok: false, reason: `Investimento minimo: ${formatNum(minSpend)} €.` };
    if (!this.canAfford(spend)) {
      this.notify(`Ti servono ${formatNum(spend)} € per comprare PolpoCoin.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    // Commissione del Polpo: 3% (0% nei giorni "Polpo Generoso" o da Prestigio ⭐1!)
    const feeRate = this.getPolpoFeeRate();
    const netEuro = spend * (1 - feeRate);
    const boughtUnits = netEuro / this.polpo.price;
    const prevValue = this.polpo.holdings * this.polpo.avgCost;
    const newHoldings = this.polpo.holdings + boughtUnits;

    const moneyBefore = this.money;
    this.money -= spend;
    this.recordLedger('polpocoin', { spent: spend, won: 0, play: false });
    this.polpo.holdings = Number(newHoldings.toFixed(4));
    this.polpo.avgCost = Number(((prevValue + spend) / newHoldings).toFixed(2));
    // v5.78.0: XP Polpo dalle coin proporzionale a Prestigio e saldo, con cap giornaliero (30 XP/g) solo sulle coin.
    const POLPO_COIN_XP_DAILY_CAP = 30;
    const usedToday = Number(this.todayFlags.polpoCoinXpToday || 0);
    const remaining = Math.max(0, POLPO_COIN_XP_DAILY_CAP - usedToday);
    if (remaining > 0) {
      const refSpend = Math.max(this.getScaledPrice(1500), Math.round(moneyBefore * 0.25));
      const rawXp = Math.floor(POLPO_COIN_XP_DAILY_CAP * (spend / Math.max(1, refSpend)));
      const xpGain = Math.min(remaining, rawXp);
      if (xpGain > 0) {
        this.todayFlags.polpoCoinXpToday = usedToday + xpGain;
        this.addNpcXp('polpo', xpGain);
      }
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -spend });
    this._emit('sound', 'click');
    this._emit('stateChange');
    this.notify(
      `🐙 Comprati ${boughtUnits.toFixed(2)} POLPO a ${formatNum(this.polpo.price)} € (comm. ${Math.round(feeRate * 100)}%)!`,
      'info'
    );
    return { ok: true, boughtUnits };
  }

  sellPolpoCoin(fraction = 1) {
    if (this.polpo.holdings <= 0.001) {
      return { ok: false, reason: 'Non hai PolpoCoin nel wallet!' };
    }
    const feeRate = this.getPolpoFeeRate();
    const frac = Math.max(0.1, Math.min(1, Number(fraction) || 1));
    const unitsToSell = frac >= 0.99 ? this.polpo.holdings : this.polpo.holdings * frac;
    const gross = unitsToSell * this.polpo.price;
    const payout = Math.max(1, Math.floor(gross * (1 - feeRate)));
    const costBasis = unitsToSell * this.polpo.avgCost;
    const profit = payout - Math.round(costBasis);

    this.polpo.holdings = frac >= 0.99 ? 0 : Number((this.polpo.holdings - unitsToSell).toFixed(4));
    if (this.polpo.holdings <= 0.001) {
      this.polpo.holdings = 0;
      this.polpo.avgCost = 0;
    }
    this.money += payout;
    this.recordLedger('polpocoin', { spent: 0, won: payout, play: true });
    if (profit > 0) {
      this.totalWon += profit;
      this.polpo.profitedOnce = true;
      this.submitRecord('polpocoin', profit, `Vendita a ${formatNum(this.polpo.price)} €/POLPO`);
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: payout });
    this._emit('sound', profit >= 0 ? 'jackpot' : 'loss');
    if (profit > 0) this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      profit >= 0
        ? `🐙 Venduti PolpoCoin per +${formatNum(payout)} € (profitto +${formatNum(profit)} €)!`
        : `🐙 Venduti PolpoCoin per ${formatNum(payout)} € (${formatNum(profit)} €).`,
      profit >= 0 ? 'win' : 'loss'
    );
    this._checkAchievements();
    return { ok: true, payout, profit };
  }

  buyRoomUpgrade(upgradeId) {
    const item = getRoomUpgradeById(upgradeId);
    if (!item) return { ok: false, reason: 'Upgrade non trovato' };
    if (this.hasRoomUpgrade(upgradeId)) return { ok: false, reason: 'Già installato' };
    const price = this.getTechPrice(item.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${item.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.roomUpgrades.push(upgradeId);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(`${item.icon} ${item.name} installato in Camera! (+${item.bonusPct}% vincite)`, 'win');
    return { ok: true };
  }

  claimScratchCardPrize() {
    if (this.todayFlags.scratchedToday) {
      return { ok: false, reason: 'Hai già grattato il biglietto gratis di oggi!' };
    }
    this.todayFlags.scratchedToday = true;

    // v5.69.0: solo Power-Up. Più fortuna = più Power-Up (1, 2, 3 o 5).
    const r = Math.random();
    const tier = r < 0.5 ? { n: 1, title: 'POWER-UP GRATIS', icon: '🎁' } : r < 0.8 ? { n: 2, title: 'DOPPIO POWER-UP', icon: '🎁' } : r < 0.95 ? { n: 3, title: 'TRIS DI POWER-UP', icon: '💫' } : { n: 5, title: 'JACKPOT DEL BAR', icon: '🌟' };
    const puPool = [
      { id: 'sniff', name: 'Annusa il Corridoio', icon: '👃' },
      { id: 'whatsapp', name: 'WhatsApp a Berò', icon: '📱' },
      { id: 'oil2x', name: 'Olio Bollente', icon: '🍳' },
      { id: 'sofaShield', name: 'Polizza Divano', icon: '🛋️' },
    ];
    const got = {};
    const cardExtra = this.getCardBonus('scratch') + (this.getNpcLevel('marika') >= 4 ? 1 : 0); // Espansione IP di Bicchio (v5.70.0) + Marika Lv.4 (v5.72.0)
    const count = tier.n + cardExtra;
    for (let i = 0; i < count; i += 1) {
      const picked = puPool[Math.floor(Math.random() * puPool.length)];
      this.inventory[picked.id] = (this.inventory[picked.id] || 0) + 1;
      got[picked.id] = (got[picked.id] || 0) + 1;
    }
    const list = puPool.filter((p) => got[p.id]).map((p) => `${p.icon} ${p.name}${got[p.id] > 1 ? ` ×${got[p.id]}` : ''}`);
    const prize = {
      icon: tier.icon,
      title: count === 1 ? `${tier.title}!` : `${tier.title}: ${count} Power-Up!`,
      desc: `${list.join(' · ')}.${cardExtra ? ` (+${cardExtra} da Marika e dall’IP di Bicchio)` : ''} Già nel tuo inventario per le scommesse sui piatti.`,
      count,
    };
    this._emit('sound', tier.n >= 3 ? 'jackpot' : 'win');
    if (tier.n >= 3) this._emit('confetti');

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: 0 });
    this._emit('stateChange');
    this.notify(`🎟️ Gratta & Vinci: ${prize.title}`, 'win');
    return { ok: true, prize };
  }

  refreshDayMenu() {
    // Rigenera il menù solo se nessun pasto è stato ancora giocato oggi
    const anyPlayed = MEAL_SLOTS.some((s) => this.mealProgress[s.id]?.resolved);
    if (!anyPlayed) {
      this.dayMenu = this._buildCurrentDayMenu();
      this._emit('stateChange');
    }
  }

  hasAchievement(achId) {
    return this.achievements.includes(achId);
  }

  getConsolePlaysLeft(consoleId) {
    const used = this.todayFlags.consolePlays?.[consoleId] || 0;
    return Math.max(0, MAX_PLAYS_PER_CONSOLE_DAY - used);
  }

  getJeepRemainingDebt() {
    if (!this.jeep.owned || !this.jeep.financed) return 0;
    return Math.max(0, this.jeep.totalCost - this.jeep.paidAmount);
  }

  _checkAchievements() {
    const rec = this.personalRecords || {};
    const led = this.ledger || {};
    const maxNpcLv = Math.max(
      this.getNpcLevel('friggitora'),
      this.getNpcLevel('polpo'),
      this.getNpcLevel('marika')
    );
    const checks = [
      ['first_win', this.totalMealWins >= 1],
      ['finocchini_king', this.finocchiniWins >= 1],
      ['meals_10', this.totalMealWins >= 10],
      ['meals_30', this.totalMealWins >= 30],
      ['triplete_first', Boolean(this.tripleteClaimed)],
      ['recipes_15', (this.discoveredDishes?.length || 0) >= 15],
      ['recipes_40', (this.discoveredDishes?.length || 0) >= 40],
      ['recipes_all', (this.discoveredDishes?.length || 0) >= TOTAL_CATALOG_DISHES],
      ['giaguaro_3', this.giaguaroCount >= 3],
      ['giaguaro_10', this.giaguaroCount >= 10],
      ['streak_10', (this.bestWinStreak || 0) >= 10],
      ['streak_25', (this.bestWinStreak || 0) >= 25],
      ['worker_5', (this.daysWorked || 0) >= 5],
      ['sick_week', this.totalDaysOff >= 7],
      ['inps_survivor', this.inpsSurvived >= 1],
      ['dad_dodger', this.dadSurvived >= 1],
      ['all_nighter', Boolean(this.todayFlags?.allNighterActive)],
      ['mercoldi_hero', this.mercoldiWins >= 1],
      ['speed_runner', Boolean(this.hasSpeedShoes)],
      ['console_gamer', this.consoles.length >= 2],
      ['wow_spettri', this.wowRaidsCompleted >= 1],
      ['rl_ssl', Boolean(this.rocketLeague?.reachedSsl)],
      ['rlcs_champion', (this.life?.rl2?.champion || 0) >= 1],
      ['juve_president', (this.life?.juve?.stake || 0) >= 51],
      ['juve_owner', (this.life?.juve?.stake || 0) >= 100],
      ['juve_scudetto', (this.life?.juve?.scudetti || 0) >= 1],
      ['sim_first_win', (this.life?.sim?.wins || 0) >= 1],
      ['sim_all_tracks', ['sim_versilia', 'sim_apuane', 'sim_forte'].every((id) => (this.life?.sim?.trackWins?.[id] || 0) >= 1)],
      ['shooter_10', (this.life?.shooter?.bestWave || 0) >= 10],
      ['juve_fan', (this.juveMatchesWatched || 0) >= 1],
      ['scooter_owner', this.scooterOwned],
      ['jeep_owner', this.jeep.owned],
      ['jeep_paid', this.jeep.owned && this.getJeepRemainingDebt() === 0],
      ['tanga_style', this.hasJeepTuning('mirror_tanga')],
      ['jeep_full_tuning', (this.jeep.tuningParts?.length || 0) >= 3],
      ['plinko_winner', (rec.plinko?.score || 0) >= 200],
      ['plinko_jackpot', (rec.plinko?.score || 0) >= 1000],
      ['mines_pro', (rec.mines?.score || 0) >= 250],
      ['briscola_champ', (rec.briscola?.score || 0) > 0 || (led.briscola?.won || 0) > 0],
      ['foosball_champ', (rec.foosball?.score || 0) > 0 || (led.foosball?.won || 0) > 0],
      ['darts_sniper', (rec.darts?.score || 0) >= 100],
      ['darts_legend', (rec.darts?.score || 0) >= 150],
      ['race_winner', (rec.race?.score || 0) > 0 || (led.race?.won || 0) > 0],
      ['dice_lucky', (rec.dice?.score || 0) > 0 || (led.dice?.won || 0) > 0],
      ['slot_lucky', (rec.slots?.score || 0) >= 250],
      ['poker_shark', (rec.poker?.score || 0) >= 400],
      ['aviator_ace', (rec.aviator?.score || 0) >= 500],
      ['scratch_lucky', (rec.scratch?.score || 0) >= 250],
      ['card_collector', this.getUniqueCardsCount() >= 10],
      ['polpo_trader', Boolean(this.polpo?.profitedOnce)],
      ['world_traveler', this.vacations.length >= 2],
      ['npc_max', maxNpcLv >= 5],
      ['gold_tycoon', this.hasEndgameUpgrade('gold_statue')],
      ['millionaire_100k', (this.money || 0) >= 100000],
      ['prestige_1', (this.prestigeStars || 0) >= 1],
      ['prestige_3', (this.prestigeStars || 0) >= 2 || (this.ascensionLevel || 0) >= 1],
      ['prestige_5', (this.prestigeStars || 0) >= 3 || (this.ascensionLevel || 0) >= 1],
      ['prestige_10', (this.prestigeStars || 0) >= ASCENSION_MIN_PRESTIGE || (this.ascensionLevel || 0) >= 1],
      ['ascension_1', (this.ascensionLevel || 0) >= 1],
      ['ascension_2', (this.ascensionLevel || 0) >= 2],
      ['ascension_5', (this.ascensionLevel || 0) >= 3],
      ['ascension_10', (this.ascensionLevel || 0) >= 5],
      ['epoch_mare', (this.ascensionLevel || 0) >= 6],
      ['epoch_friggitora', (this.ascensionLevel || 0) >= 8],
      ['epoch_re', (this.ascensionLevel || 0) >= 10],
      ['capo_mandate_2', (this.capo?.mandate || 1) >= 2],
      ['capo_mandate_3', (this.capo?.mandate || 1) >= 3],
      ['dream_1', (this.dream?.count || 0) >= 1],
      ['dream_3', Boolean(this.dream?.lucid)],
      ['dream_weird4', (this.dream?.hall || []).some((h) => (h.mut?.length || 0) >= 4)],
      ['dream_fast', (this.dream?.hall || []).some((h) => h.days > 0 && h.days < 150)],
      ['court_guest_5', (this.courtVisits || 0) >= 5],
      ['court_king_10', (this.capo?.stats?.courtGuests || 0) >= 10],
      ['legend_relic_5', Object.keys(this.legend?.relics || {}).length >= 5],
      ['legend_legendary', Object.keys(this.legend?.relics || {}).some((id) => isLegendaryRelic(id))],
      ['legend_relic_max', Object.values(this.legend?.relics || {}).some((lv) => lv >= RELIC_MAX_LEVEL)],
      ['patron_yacht', this.hasPatronPurchase('viareggio_yacht')],
      ['patron_keys', this.hasPatronPurchase('versilia_keys')],
    ];

    let unlockedAny = false;
    for (const [id, met] of checks) {
      if (met && !this.achievements.includes(id) && ACHIEVEMENTS.some((a) => a.id === id)) {
        this.achievements.push(id);
        const meta = ACHIEVEMENTS.find((a) => a.id === id);
        if (meta) {
          const reward = this.getScaledPrice(meta.reward || 0);
          this.money += reward;
          this.totalWon += reward;
          this._emit('achievementUnlocked', { ...meta, reward });
          this._emit('confetti');
          for (const { item } of getAvatarRewardsForAchievement(meta.id)) {
            this.notify(`👔 Nuovo stile sbloccato nell’Armadio: ${item.icon} ${item.name}!`, 'win');
          }
        }
        unlockedAny = true;
      }
    }

    if (unlockedAny) {
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: 0 });
      this._emit('stateChange');
    }
  }

  // === JEEP AVENGER & CONSOLE ===

  buyJeepCash() {
    if (this.jeep.owned) return { ok: false, reason: 'Hai già la Jeep Avenger!' };
    const cashPrice = this.getScaledPrice(JEEP_AVENGER.cashPrice);
    if (!this.canAfford(cashPrice)) {
      this.notify(`Servono ${formatNum(cashPrice)} € in contanti!`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= cashPrice;
    this.jeep = {
      ...createDefaultJeepState(),
      owned: true,
      financed: false,
      paidAmount: cashPrice,
      totalCost: cashPrice,
      dailyRate: 0,
    };
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -cashPrice });
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      `🚙 JEEP AVENGER PRESA IN CONTANTI (${formatNum(cashPrice)} €)! Vai a vederla nel Garage!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  buyJeepFinanced() {
    if (this.jeep.owned) return { ok: false, reason: 'Hai già la Jeep Avenger!' };
    const financeTotal = this.getScaledPrice(JEEP_AVENGER.financeTotal);
    const dailyRate = this.getScaledPrice(JEEP_AVENGER.dailyRate);
    this.jeep = {
      ...createDefaultJeepState(),
      owned: true,
      financed: true,
      paidAmount: 0,
      totalCost: financeTotal,
      dailyRate,
    };
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._emit('stateChange');
    this.notify(
      `🚙 JEEP AVENGER PRESA A RATE! Totale ${formatNum(financeTotal)} € (${formatNum(dailyRate)} €/g). È già nel Garage!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  customizeJeep({ colorHex, roofHex, sticker }) {
    if (!this.jeep.owned) return false;
    if (colorHex) {
      this.jeep.colorHex = colorHex;
      this.jeep.paintId = null;
    }
    if (roofHex) this.jeep.roofHex = roofHex;
    if (sticker) this.jeep.sticker = sticker;
    this._saveLocal();
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this._emit('sound', 'honk');
    this.notify(`🚙 Jeep Avenger personalizzata (${this.jeep.sticker})!`, 'win');
    return true;
  }

  payJeepInstallmentNow(payFull = false) {
    const remaining = this.getJeepRemainingDebt();
    if (remaining <= 0) return { ok: false };

    const amount = payFull ? remaining : Math.min(this.jeep.dailyRate, remaining);
    if (!this.canAfford(amount)) {
      this.notify(`Ti servono ${formatNum(amount)} € per questo pagamento.`, 'error');
      return { ok: false };
    }

    this.money -= amount;
    this.jeep.paidAmount += amount;
    if (this.jeep.missedPayments > 0) {
      this.jeep.missedPayments = Math.max(0, this.jeep.missedPayments - 1);
    }

    const left = this.getJeepRemainingDebt();
    if (left <= 0) {
      this.jeep.financed = false;
      this.jeep.missedPayments = 0;
      this.notify('🎉 JEEP AVENGER ESTINTA AL 100%! Zero debiti, tutta tua!', 'win');
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      this.notify(
        `🚙 Pagati ${formatNum(amount)} € di rata Jeep (residuo: ${formatNum(left)} €)`,
        'info'
      );
      this._emit('sound', 'click');
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -amount });
    this._emit('stateChange');
    this._checkAchievements();
    return { ok: true };
  }

  buyConsole(consoleId) {
    const consoleItem = getConsoleById(consoleId);
    if (!consoleItem) return { ok: false, reason: 'Console non trovata' };
    if (this.hasConsole(consoleId)) return { ok: false, reason: 'Già acquistata' };
    const price = this.getTechPrice(consoleItem.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${consoleItem.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.consoles.push(consoleId);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('sound', 'win');
    this._emit('stateChange');
    this.notify(
      `${consoleItem.icon} ${consoleItem.name} acquistata! Mini-gioco "${consoleItem.gameTitle}" sbloccato!`,
      'win'
    );
    this._checkAchievements();
    return { ok: true };
  }

  /**
   * Aviator del Berò: gioco fisso (cabinato in Camera, o Steam Deck ovunque), senza limite
   * giornaliero. Puntata unificata, vincita col rank di Aviator e il bonus del condizionatore.
   */
  /** planes = aerei del volo (v5.33.0): puntata e minuti per aereo, 1 partita di rank. */
  recordAviatorRound(stakeEuro, rawPayoutEuro, label, { planes = 1, royal = false } = {}) {
    const nPlanes = Math.max(1, Math.floor(planes || 1));
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}, hai sonno! Vai a letto.` };
    }
    const requestedStake = Math.max(0, Math.floor(Number(stakeEuro) || 0));
    const stake = Math.min((royal ? this.getMaxRoyalBet() : this.getMaxGameBet()) * nPlanes, requestedStake);
    if (royal) this.trackCapoRoyal('aviator');
    const stakeRatio = requestedStake > 0 ? stake / requestedStake : 1;
    if (stake > 0 && !this.canAfford(stake)) {
      return { ok: false, reason: 'Fondi insufficienti per questa puntata!' };
    }
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.markGameplayAction();
    if (stake > 0) this.money -= stake;

    const payout =
      rawPayoutEuro > 0
        ? Math.max(
            1,
            Math.round(rawPayoutEuro * stakeRatio * this.getGameWinMultiplier('aviator') * this.getBedroomAcMultiplier())
          )
        : 0;
    if (payout > 0) {
      this.money += payout;
      this.totalWon += Math.max(0, payout - stake);
      if (this.isMercoldi()) this.mercoldiWins += 1;
      if (payout >= stake * 2 && stake > 0) {
        this._emit('sound', 'jackpot');
        this._emit('confetti');
      } else {
        this._emit('sound', 'win');
      }
    } else {
      this._emit('sound', 'loss');
    }
    if (this.dayPhase !== DayPhase.MORNING) this.advanceClock(GAME_MINUTES.aviator * nPlanes);
    this._saveLocal();
    const delta = payout - stake;
    this._emit('chipsChange', { chips: this.money, delta });
    this._emit('stateChange');
    this._checkAchievements();
    if (label) this.notify(label, delta >= 0 ? 'win' : 'loss');
    // Paracadute (Perk Maestro): 1 volta al giorno, se l'aereo vola via ti torna la puntata.
    let parachute = 0;
    if (payout <= 0 && stake > 0 && this.hasMasterPerk('aviator') && !this.todayFlags.parachuteUsed) {
      this.todayFlags.parachuteUsed = true;
      // Con più aerei torna la puntata di un aereo.
      parachute = Math.round(stake / nPlanes);
      this.money += parachute;
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: parachute });
      this.notify(`🪂 Paracadute! Ti torna la puntata (+${formatNum(parachute)} €). Domani è di nuovo pronto.`, 'win');
    }
    return { ok: true, stake, payout, delta: delta + parachute, parachute };
  }

  recordConsoleMiniGame(consoleId, stakeEuro, rawPayoutEuro, label) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (!this.hasConsole(consoleId)) return { ok: false, reason: 'Console non posseduta' };
    if (this.isSleepyTime()) {
      return { ok: false, reason: `Sono le ${this.getBedtimeLabel()}, hai sonno! Vai a letto.` };
    }
    if (this.getConsolePlaysLeft(consoleId) <= 0) {
      return { ok: false, reason: 'Hai già giocato 3 volte oggi su questa console!' };
    }

    // Tutte le console seguono le puntate unificate dei minigiochi: si addebita la puntata
    // scelta e la vincita è calcolata su quella (se la puntata viene ridotta al massimo
    // consentito, la vincita viene ridotta nella stessa proporzione).
    const requestedStake = Math.max(0, Math.floor(Number(stakeEuro) || 0));
    const stake = Math.min(this.getMaxGameBet(), requestedStake);
    const stakeRatio = requestedStake > 0 ? stake / requestedStake : 1;
    if (stake > 0 && !this.canAfford(stake)) {
      return { ok: false, reason: 'Fondi insufficienti per questa puntata!' };
    }

    this.todayFlags.consolePlays[consoleId] = (this.todayFlags.consolePlays[consoleId] || 0) + 1;
    if (this.weekly) this.weekly.gamesPlayed += 1;
    this.markGameplayAction();

    if (stake > 0) {
      this.money -= stake;
    }

    const won = rawPayoutEuro > 0;
    const acMult = this.getBedroomAcMultiplier();
    const payout = won
      ? Math.max(1, Math.round(rawPayoutEuro * stakeRatio * this.getMinigameWinMultiplier() * acMult))
      : 0;

    if (payout > 0) {
      this.money += payout;
      this.totalWon += Math.max(0, payout - stake);
      if (this.isMercoldi()) this.mercoldiWins += 1;
      if (payout >= stake * 2 && stake > 0) {
        this._emit('sound', 'jackpot');
        this._emit('confetti');
      } else {
        this._emit('sound', 'win');
      }
    } else {
      this._emit('sound', 'loss');
    }

    if (this.dayPhase !== DayPhase.MORNING) {
      this.advanceClock(15);
    }
    this._saveLocal();
    const delta = payout - stake;
    this._emit('chipsChange', { chips: this.money, delta });
    this._emit('stateChange');
    this._checkAchievements();
    if (label) {
      this.notify(label, delta >= 0 ? 'win' : 'loss');
    }
    return { ok: true, stake, payout, delta };
  }

  // === MATTINA, LAVORO IN SERRA & CHIAMATA DEL CAPO ===

  /** v5.69.0: le 2 cose di oggi da fare sotto le coperte, con bonus e se le hai già fatte. */
  getMorningActivities() {
    const done = Array.isArray(this.todayFlags.morningDone) ? this.todayFlags.morningDone : [];
    return morningActivitiesFor(this.dayNumber, this.runSeed, 2 + this.getCardBonus('morning'))
      .map(({ id, bonus }) => {
        const a = getMorningActivityById(id);
        return a ? { ...a, bonus, done: done.includes(id) } : null;
      })
      .filter(Boolean);
  }

  doMorningActivity(id) {
    const act = this.getMorningActivities().find((a) => a.id === id);
    if (!act) return { ok: false, text: 'Oggi questa non c’è.' };
    if (act.done) return { ok: false, text: 'Fatto già stamattina!' };
    if (this.dayPhase !== DayPhase.MORNING) return { ok: false, text: 'Ormai sei in piedi.' };
    if (!Array.isArray(this.todayFlags.morningDone)) this.todayFlags.morningDone = [];
    this.todayFlags.morningDone.push(id);
    this.setClockMinutes(this.currentMinutes + MORNING_MINUTES);
    this.todayFlags.dailyBonusPct += act.bonus;
    this._emit('sound', id === 'whatsapp' || id === 'giada_raid' ? 'whatsapp' : 'click');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, text: `${act.icon} ${randomFrom(act.lines)} (+${act.bonus}% sulle vincite di oggi)` };
  }

  chooseGiaguaro(excuseResult = null) {
    this.giaguaroCount += 1;
    const streak = this.getGiaguaroStreak();
    const bossAdded = this.adjustBossSuspicion(BOSS_SUSPICION.giaguaro + BOSS_SUSPICION.streakStep * streak);
    this.giaguaroStreak = streak + 1;
    this.lastGiaguaroDay = this.dayNumber;
    if (this.weekly) this.weekly.specialEvents += 1;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);

    let extraText = '';
    if (excuseResult) {
      if (excuseResult.delta > 0) {
        this.money += excuseResult.delta;
        this.totalWon += excuseResult.delta;
        extraText = ` ${excuseResult.message}`;
        this._emit('chipsChange', { chips: this.money, delta: excuseResult.delta });
      } else if (excuseResult.delta < 0) {
        const fine = Math.min(this.money, Math.abs(excuseResult.delta));
        this.money -= fine;
        extraText = ` ${excuseResult.message}`;
        this._emit('chipsChange', { chips: this.money, delta: -fine });
      } else {
        extraText = ` ${excuseResult.message}`;
      }
    }

    this.todayFlags.morningOutcome = {
      type: 'giaguaro',
      title: '🐆 MOSSA DEL GIAGUARO RIUSCITA!',
      description: `Hai ignorato 7 sveglie di fila saltando il lavoro! Ti svegli alle 12:30 pronto per il Pranzo della Friggitora.${extraText}${
        bossAdded ? ` 📞 Sospetto del Capo +${bossAdded} (${this.bossSuspicion}/${BOSS_SUSPICION.max})${this.giaguaroStreak > 1 ? ` · ${this.giaguaroStreak}° di fila` : ''}.` : ''
      }`,
    };
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify('🐆 Mossa del Giaguaro! Ti svegli alle 12:30, Pranzo salvo!', 'win');
    this._checkAchievements();
    return this.todayFlags.morningOutcome;
  }

  /**
   * Grande incidente andando a lavoro sul motorino Liberty 150S:
   * 30 giorni di infortunio e divieto assoluto di uscire di casa o andare a donnine!
   */
  /** v5.106.0: una missione aperta chiede di uscire di casa (IP, lavaggio della Jeep, Sala VIP). */
  _crashBlocksQuest() {
    return this.questNeeds(...SCOOTER_CRASH_QUEST_KEYS);
  }

  /** v5.108.2: una missione aperta chiede una scelta del mattino che il riposo toglie (Giaguaro, ferie, ufficio o casa da Capo). */
  _leaveBlocksQuest() {
    return this.questNeeds(...LEAVE_QUEST_KEYS) || Boolean(this.isCapoActive?.() && this.capoNeeds(...LEAVE_CAPO_KEYS));
  }

  /** Giorni massimi di riposo con le missioni aperte (Infinity = nessun limite). */
  _questLeaveCap(type = this.leaveType) {
    let cap = Infinity;
    if (this._leaveBlocksQuest()) cap = LEAVE_QUEST_DAYS;
    if (type === 'scooter_crash' && this._crashBlocksQuest()) cap = Math.min(cap, SCOOTER_CRASH_QUEST_DAYS);
    return cap;
  }

  _questLeaveDays(days, type) {
    return Math.max(1, Math.min(days, this._questLeaveCap(type)));
  }

  applyScooterMajorCrash() {
    this.markGameplayAction();
    this.leaveType = 'scooter_crash';
    // v5.106.0: con una missione che chiede di uscire (IP, lavaggio, Sala VIP) l'incidente dura una settimana.
    const crashDays = this._questLeaveDays(SCOOTER_CRASH_DAYS, 'scooter_crash');
    this.leaveDaysLeft = crashDays;
    this.totalDaysOff += 1;
    this.trackStory('serraOff');
    const inail = this.getScaledReward(50);
    this.money += inail;
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);
    this.todayFlags.morningOutcome = {
      type: 'scooter_crash',
      title: `🚑 GRANDE INCIDENTE COL LIBERTY 150S! (${crashDays >= SCOOTER_CRASH_DAYS ? '1 MESE' : `${crashDays} GIORNI`} A CASA)`,
      description: `Sei stato investito mentre andavi in serra col Liberty 150S! Hai ${crashDays} giorni di infortunio (+${formatNum(inail)} € INAIL oggi), ma NON puoi uscire di casa né andare a donnine o in vacanza finché non guarisci!`,
    };
    this._emit('sound', 'alert');
    this._emit('sound', 'inps'); // v5.45.4: il Berò e il suo abbonamento all'INPS
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: inail });
    this._emit('stateChange');
    this.notify(`🚑 INVESTITO COL LIBERTY 150S! ${crashDays} giorni bloccato a casa (niente uscite/donnine)!`, 'error');
    this._checkAchievements();
    return this.todayFlags.morningOutcome;
  }

  /**
   * Applica l'esito del mini-gioco lampo in Serra di Fiori.
   * outcome: 'worked' | 'sick' | 'injury' | 'fake_caught'
   * vehicle: 'bus' | 'liberty' | 'jeep'
   */
  applyWorkShiftOutcome(outcome, bonusFromDrive = 0, vehicle = 'bus') {
    this.markGameplayAction();
    this._bossWorkDay(outcome);
    const effortMult = this.getRewardMultiplier();
    if (outcome === 'injury') {
      const injDays = this._questLeaveDays(14, 'injury');
      this.leaveType = 'injury';
      this.leaveDaysLeft = injDays;
      this.totalDaysOff += 1;
      this.trackStory('serraOff');
      const inail = Math.round(45 * effortMult);
      this.money += inail;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.setClockMinutes(12 * 60 + 30);
      this.todayFlags.morningOutcome = {
        type: 'injury',
        title: `🩹 INFORTUNIO COL MULETTO! (${injDays === 14 ? '14 GIORNI' : injDays === 1 ? '1 GIORNO' : `${injDays} GIORNI`} A CASA)`,
        description: `Capriola memorabile tra i vasi di ficus! Sei in infortunio per ${injDays === 14 ? '2 settimane' : injDays === 1 ? 'oggi' : `${injDays} giorni`} (+${formatNum(inail)} € INAIL oggi). Tornato a casa in tempo per il Pranzo!`,
      };
      this._emit('sound', 'jackpot');
      this._emit('sound', 'inps');
      this._emit('confetti');
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: inail });
      this._emit('stateChange');
      this._checkAchievements();
      return this.todayFlags.morningOutcome;
    }

    if (outcome === 'sick') {
      const weekdayIdx = getWeekdayIndex(this.dayNumber);
      const daysUntilSunday = this._questLeaveDays(7 - weekdayIdx, 'sick');
      this.leaveType = 'sick';
      this.leaveDaysLeft = daysUntilSunday;
      this.totalDaysOff += 1;
      this.trackStory('serraOff');
      const mutua = Math.round(35 * effortMult);
      this.money += mutua;
      this.dayPhase = DayPhase.HOME_LUNCH;
      this.setClockMinutes(12 * 60 + 30);
      this.todayFlags.morningOutcome = {
        type: 'sick',
        title: `🤒 MALATTIA PER IL RESTO DELLA SETTIMANA! (${daysUntilSunday}g)`,
        description: `Colpo d'aria tra i gerani! Riposo fino a Domenica (+${formatNum(mutua)} € mutua oggi). Attento alla Visita Fiscale INPS mentre giri in cucina!`,
      };
      this._emit('sound', 'win');
      this._emit('sound', 'inps');
      this._saveLocal();
      this._emit('chipsChange', { chips: this.money, delta: mutua });
      this._emit('stateChange');
      this._checkAchievements();
      return this.todayFlags.morningOutcome;
    }

    // Turno completato (o finta caduta scoperta dal capo -> paga ridotta)
    const vehicleExtra =
      vehicle === 'jeep' && this.jeep.owned && !this.isJeepAtMechanic()
        ? JEEP_AVENGER.workBonusEuro
        : vehicle === 'liberty' && this.scooterOwned
          ? LIBERTY_150S.workBonusEuro * (this.hasLibertySlick() ? LIBERTY_SLICK.workBonusMult : 1)
          : 0;
    const vehicleLabel =
      vehicle === 'jeep' && vehicleExtra > 0
        ? ` (+${formatNum(this.getScaledReward(vehicleExtra))} € con Jeep Avenger!)`
        : vehicle === 'liberty' && vehicleExtra > 0
          ? ` (+${formatNum(this.getScaledReward(vehicleExtra))} € col Liberty 150S!)`
          : '';
    const overtimeExtra = this.dailyEvent?.id === 'straordinario_serra' ? 60 : 0;
    const basePay = outcome === 'fake_caught' ? 45 : 80 + bonusFromDrive;
    const pay = Math.round((basePay + vehicleExtra + overtimeExtra) * effortMult);
    // Missione "Prenditi giorni di ferie": ogni turno matura un giorno intero.
    const vacGain = this.questNeeds('daysOff') ? 1 : this.hasPrestige(2) ? 0.5 : 0.25;
    this.daysWorked += 1;
    this.vacationDays = Math.round(((this.vacationDays || 0) + vacGain) * 100) / 100;
    this.recordActivityCategory('work');
    this.money += pay;
    this.recordLedger('work', { spent: 0, won: pay, play: true });
    this._recordIsoWeekProfit(pay);
    this.dayPhase = DayPhase.AFTER_WORK;
    this.setClockMinutes(16 * 60 + 30);

    this.mealProgress.pranzo.resolved = true;
    this.mealProgress.pranzo.skippedByWork = true;

    this.todayFlags.morningOutcome = {
      type: 'worked',
      title:
        outcome === 'fake_caught'
          ? `🤨 FINTA SCOPERTA DAL CAPO! (+${formatNum(pay)} €)`
          : `🚜 TURNO IN SERRA COMPLETATO (+${formatNum(pay)} €)`,
      description:
        outcome === 'fake_caught'
          ? `Il Capo ti ha visto buttarti a rallentatore sui fiori: ti ha fatto finire il turno! Maturati +${vacGain}g ferie (totale ${this.vacationDays.toFixed(2)}g). Pranzo saltato, torni alle 16:30.`
          : `Ottima guida sul muletto${vehicleLabel}. Maturati +${vacGain}g di ferie (totale ${this.vacationDays.toFixed(2)}g)! Pranzo dato dal lavoro, sei a casa alle 16:30!`,
    };
    this._emit('sound', outcome === 'fake_caught' ? 'loss' : 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: pay });
    this._emit('stateChange');
    return this.todayFlags.morningOutcome;
  }

  chooseFerie() {
    if (this.isBossSuspicionMax()) {
      return { ok: false, message: 'Il Capo della Serra non firma le ferie: oggi si lavora.' };
    }
    if ((this.vacationDays || 0) < 1) {
      return { ok: false, message: 'Non hai ancora 1 giorno intero di ferie maturate!' };
    }
    this.vacationDays = Math.max(0, Math.round((this.vacationDays - 1) * 100) / 100);
    const pay = this.getScaledReward(80);
    this.money += pay;
    this.totalWon += pay;
    this._recordIsoWeekProfit(pay);
    this.totalDaysOff += 1;
    this.adjustBossSuspicion(BOSS_SUSPICION.ferie);
    this.giaguaroStreak = 0;
    this.markGameplayAction();
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);
    this.todayFlags.morningOutcome = {
      type: 'ferie',
      title: `🏖️ "Oh raga, ma io c'ho le ferie da fare" (+${formatNum(pay)} €)`,
      description: `Giorno di ferie pagate al 100%! Residuo ferie: ${this.vacationDays.toFixed(2)}g. Ti svegli alle 12:30, Pranzo della Friggitora salvo e il Babbo non può dire nulla!`,
    };
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: pay });
    this._emit('stateChange');
    this._checkAchievements();
    this.notify(`🏖️ "Oh raga, ma io c'ho le ferie da fare!" (+${formatNum(pay)} € ferie pagate!)`, 'win');
    return { ok: true, outcome: this.todayFlags.morningOutcome };
  }

  chooseStayHomeOnLeave() {
    const isCrash = this.leaveType === 'scooter_crash';
    const isInjury = this.leaveType === 'injury';
    const rawAllowance = isCrash ? 50 : isInjury ? 45 : 35;
    const allowance = this.getScaledReward(rawAllowance);
    this.money += allowance;
    this.totalDaysOff += 1;
    this.trackStory('serraOff');
    this.dayPhase = DayPhase.HOME_LUNCH;
    this.setClockMinutes(12 * 60 + 30);
    this.todayFlags.morningOutcome = {
      type: this.leaveType,
      title: isCrash
        ? `🚑 INFORTUNIO LIBERTY 150S (${this.leaveDaysLeft}g rimasti)`
        : isInjury
          ? `🩹 INFORTUNIO IN CORSO (${this.leaveDaysLeft}g rimasti)`
          : `🤒 MALATTIA IN CORSO (${this.leaveDaysLeft}g rimasti)`,
      description: isCrash
        ? `Riposo forzato a casa (+${formatNum(allowance)} € INAIL oggi). Vietato uscire di casa o andare a donnine fino a fine mese — puoi comunque giocare al PC e scommettere in Cucina!`
        : isInjury
          ? `Niente muletto oggi! Indennità INAIL +${formatNum(allowance)} € accreditata. Tutta la giornata libera tra PC, Console e Cucina!`
          : `Riposo fino a Domenica! Mutua +${formatNum(allowance)} € accreditata. Occhio a eventuali Visite Fiscali INPS!`,
    };
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: allowance });
    this._emit('stateChange');
    this._checkAchievements();
    return this.todayFlags.morningOutcome;
  }

  // === VISITA FISCALE INPS (EVENTO 3D A TEMPO!) ===

  triggerInpsVisit() {
    if (this.inpsAlert.active || this.todayFlags.inpsTriggeredToday) return false;
    this.todayFlags.inpsTriggeredToday = true;
    // Da Capo della Serra (v5.47.0) a controllarti viene il Direttore dell'INPS in persona.
    const director = this.isCapoActive();
    this.inpsAlert = { active: true, timeLeft: 13, director };
    this._emit('sound', 'alert');
    this._emit('inpsChange', this.inpsAlert);
    this.notify(director ? INPS_DIRECTOR.arrive : '🚨 VISITA FISCALE INPS! Corri al LETTO in Camera del Berò entro 13s!', 'error');
    return true;
  }

  surviveInpsVisit() {
    if (!this.inpsAlert.active) return;
    const director = Boolean(this.inpsAlert.director);
    this.inpsAlert = { active: false, timeLeft: 0 };
    this.inpsSurvived += 1;
    if (this.weekly) this.weekly.specialEvents += 1;
    const bonus = director ? this.getScaledPrice(INPS_DIRECTOR.bonus) : 100;
    this.money += bonus;
    this.totalWon += bonus;
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._emit('inpsChange', this.inpsAlert);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._emit('stateChange');
    this.notify(director ? `${INPS_DIRECTOR.survive} (+${formatNum(bonus)} €)` : `🛏️ MEDICO INPS FREGATO! Ti ha trovato sotto le coperte (+${formatNum(bonus)} €)!`, 'win');
    this._checkAchievements();
  }

  failInpsVisit() {
    if (!this.inpsAlert.active) return;
    const director = Boolean(this.inpsAlert.director);
    this.inpsAlert = { active: false, timeLeft: 0 };
    const fine = Math.min(this.money, director ? this.getScaledPrice(INPS_DIRECTOR.fine) : 60);
    this.money -= fine;
    this._emit('sound', 'loss');
    this._emit('inpsChange', this.inpsAlert);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -fine });
    this._emit('stateChange');
    this.notify(director ? `${INPS_DIRECTOR.fail} (-${formatNum(fine)} €)` : `🚨 BECCATO FUORI DAL LETTO! Multa INPS -${formatNum(fine)} €!`, 'error');
  }

  // === VISITA CASUALE DEL PADRE (SCAPPA A LETTO E FAI FINTA DI DORMIRE!) ===

  triggerDadVisit() {
    // A Prestigio 4 il Babbo si arrende (tranne col Patto Babbo Furia), ma torna finché la
    // missione "Sfuggi al Babbo o all'INPS" è da fare: altrimenti servirebbe per forza la malattia.
    if (this.hasPrestige(4) && !this.hasActivePact('dad_fury') && !this.questNeeds('dad') && !this._dreamRule?.('babbo')) return false;
    if (this.dadAlert.active || this.inpsAlert.active || this.todayFlags.dadTriggeredToday) {
      return false;
    }
    if (this.todayFlags?.friendFx?.pantaShield) {
      this.todayFlags.friendFx.pantaShield = false;
      this.todayFlags.dadTriggeredToday = true;
      this._saveLocal();
      this.notify('🏔️ Benedizione del Panta! Il Babbo si è distratto lungo il corridoio e ha passato la mano!', 'win');
      return false;
    }
    this.todayFlags.dadTriggeredToday = true;
    const dadSec = this.hasActivePact('dad_fury') ? 9 : 12;
    this.dadAlert = { active: true, timeLeft: dadSec };
    this._emit('sound', 'alert');
    this._emit('dadChange', this.dadAlert);
    this.notify(
      '👨 ARRIVA IL BABBO! "Berò, ma vai a lavorare?!" Corri subito a LETTO a far finta di dormire (12s)!',
      'error'
    );
    return true;
  }

  surviveDadVisit() {
    if (!this.dadAlert.active) return;
    this.dadAlert = { active: false, timeLeft: 0 };
    this.dadSurvived += 1;
    if (this.weekly) this.weekly.specialEvents += 1;
    const bonus = this.getScaledReward(65);
    this.money += bonus;
    this.totalWon += bonus;
    this.todayFlags.dailyBonusPct += 8;
    this._emit('sound', 'missionPassed');
    this._emit('confetti');
    this._emit('dadChange', this.dadAlert);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._emit('stateChange');
    this.notify(
      `😴 FINTO SONNO PERFETTO! Il Babbo ti ha visto russare e se n'è andato (+${formatNum(bonus)} € e +8% oggi)!`,
      'win'
    );
    this._checkAchievements();
  }

  failDadVisit() {
    if (!this.dadAlert.active) return;
    this.dadAlert = { active: false, timeLeft: 0 };
    const fine = Math.min(this.money, this.getScaledPrice(50));
    this.money -= fine;
    this._emit('sound', 'loss');
    this._emit('dadChange', this.dadAlert);
    this.advanceClock(45);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -fine });
    this._emit('stateChange');
    this.notify(
      `👨 BECCATO SVEGLIO DAL BABBO! Predica sul lavoro (+45 min) e -${formatNum(fine)} € di paghetta!`,
      'error'
    );
  }

  // === IMPREVISTI CASUALI DEL GAMEPLAY LOOP ===

  triggerRandomMicroEvent() {
    if (this.todayFlags.microEventTriggeredToday || this.inpsAlert.active || this.dadAlert.active) {
      return false;
    }
    this.todayFlags.microEventTriggeredToday = true;

    const events = [
      () => {
        const gain = this.getScaledReward(45);
        this.money += gain;
        this.totalWon += gain;
        this._emit('sound', 'win');
        this._emit('chipsChange', { chips: this.money, delta: gain });
        this.notify(`🧥 Imprevisto! Hai trovato +${formatNum(gain)} € nella tasca di un giubbotto del 2019!`, 'win');
      },
      () => {
        const gain = this.getScaledReward(35);
        this.money += gain;
        this.totalWon += gain;
        this._emit('sound', 'whatsapp');
        this._emit('chipsChange', { chips: this.money, delta: gain });
        this.notify(`👵 La Nonna passa di sfuggita e ti allunga +${formatNum(gain)} €: "Piglia un gelato, Berò!"`, 'win');
      },
      () => {
        const keys = ['sniff', 'whatsapp', 'oil2x', 'sofaShield'];
        const k = randomFrom(keys);
        this.inventory[k] = (this.inventory[k] || 0) + 1;
        this._emit('sound', 'win');
        this.notify('📦 Corriere Amazon alla porta! Pacco a sorpresa: +1 Power-Up gratis in tasca!', 'win');
      },
      () => {
        const gain = this.getScaledReward(25);
        this.money += gain;
        this.totalWon += gain;
        this.todayFlags.dailyBonusPct += 5;
        this._emit('sound', 'whatsapp');
        this._emit('chipsChange', { chips: this.money, delta: gain });
        this.notify(`⛽ Messaggio da Marika all'IP: buono caffè & brioche (+${formatNum(gain)} € e +5% oggi)!`, 'win');
      },
      () => {
        this.advanceClock(15);
        this._emit('sound', 'click');
        this.notify('☎️ Chiamata spam del call center luce: hai perso 15 minuti a riattaccare!', 'info');
      },
      () => {
        this.todayFlags.dailyBonusPct += 6;
        this._emit('sound', 'sizzle');
        this.notify('🥖 Il vicino porta schiacciata calda appena sfornata! Morale del Berò +6% oggi!', 'win');
      },
    ];

    randomFrom(events)();
    this._saveLocal();
    this._emit('stateChange');
    return true;
  }

  // === PC GAMING ===

  _maybeTriggerMontyDebuff(chance = 0.07) {
    const MONTY_LOSS_SHARE = 0.08;
    const MONTY_LOSS_CAP = 500;
    if (this.hasPrestige(2)) {
      return { triggered: false, loss: 0, banner: '' };
    }
    if (this.todayFlags.montyTriggeredToday) {
      return { triggered: false, loss: 0, banner: '' };
    }
    if (this.lastMontyDay > 0 && this.dayNumber - this.lastMontyDay < MONTY_COOLDOWN_DAYS) {
      return { triggered: false, loss: 0, banner: '' };
    }
    if (Math.random() >= chance) {
      return { triggered: false, loss: 0, banner: '' };
    }
    this.todayFlags.montyTriggeredToday = true;
    this.lastMontyDay = this.dayNumber;
    this.todayFlags.dailyBonusPct -= 20;
    // Proporzionato al progresso: l'8% del saldo, al massimo 500 € (scalati col Prestigio).
    const loss = Math.max(0, Math.min(this.money, Math.round(Math.min(this.money * MONTY_LOSS_SHARE, this.getScaledPrice(MONTY_LOSS_CAP)))));
    this.money -= loss;
    this.todayFlags.montyLoss = loss;
    const lossTxt = loss > 0 ? `-${formatNum(loss)} €` : 'tasche già vuote!';
    const banner = `🎙️ DEBUFF MONTY SU DISCORD! Si è intrufolato in vocale a darti fastidio (-20% morale oggi, ${lossTxt}) — "Il Monty mi sta proprio sulle palle"`;
    this._emit('sound', 'loss');
    this.notify(banner, 'error');
    return {
      triggered: true,
      loss,
      quote: 'Il Monty mi sta proprio sulle palle',
      banner,
    };
  }

  doNerdAtPc() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! Il Berò ha sonno: vai a dormire.` };
    }
    if (this.todayFlags.nerdedPc) {
      return { ok: false, message: 'Hai già fatto la tua sessione ranked di oggi!' };
    }
    this.todayFlags.nerdedPc = true;
    this.markGameplayAction();
    this.recordActivityCategory('pc');

    const monty = this._maybeTriggerMontyDebuff(0.07);
    if (monty.triggered) {
      this.advanceClock(60);
      this._saveLocal();
      if (monty.loss > 0) {
        this._emit('chipsChange', { chips: this.money, delta: -monty.loss });
      }
      this._emit('stateChange');
      return {
        ok: true,
        montyTriggered: true,
        message: monty.banner,
      };
    }

    const pcExtra =
      (this.hasEndgameUpgrade('pc_rtx6090') ? 15 : 0) +
      (this.hasEndgameUpgrade('pc_chair_massage') ? 20 : 0);
    const marcinoMult = this.todayFlags?.friendFx?.marcinoPcBoost ? 1.25 : 1;
    const dropMoney = Math.round(this.getScaledReward(20 + pcExtra) * this.getBedroomAcMultiplier() * marcinoMult);
    const acNote = this._bedroomBonusNote();
    this.money += dropMoney;
    this.todayFlags.dailyBonusPct += 8;
    this.advanceClock(60);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: dropMoney });
    this._emit('stateChange');
    this.notify(`🖥️ Sessione nerd sul setup gaming (+1h)! +${formatNum(dropMoney)} €${acNote} e +8% bonus menù oggi!`, 'win');
    return {
      ok: true,
      montyTriggered: false,
      message: `Partita epica sul setup gaming (+60 min)! Hai guadagnato +${formatNum(dropMoney)} €${acNote} vendendo skin e +8% sulle vincite del menù.`,
    };
  }

  doCheckDiscord() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.todayFlags.checkedDiscord) {
      return { ok: false, message: 'Hai già spulciato Discord oggi!' };
    }
    const openSlot = MEAL_SLOTS.find((s) => !this.mealProgress[s.id].resolved);
    if (!openSlot) {
      return { ok: false, message: 'Hai già svelato tutti i pasti di oggi! Goditi il resto della serata in sala.' };
    }
    this.todayFlags.checkedDiscord = true;
    const meal = this.dayMenu.meals[openSlot.id];
    const rumor = `Gli amici su Discord scommettono che a ${openSlot.label} ci sarà qualcosa di tipo "${meal.winner.tag}"... (${meal.winner.hint})`;
    this.todayFlags.discordRumor = rumor;
    this.todayFlags.discordRumorSlot = openSlot.id;
    this.todayFlags.discordRumorLabel = openSlot.label;
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`💬 Indizio da Discord su ${openSlot.label}!`, 'info');
    return { ok: true, message: rumor };
  }

  getActiveDiscordRumor() {
    const text = this.todayFlags?.discordRumor;
    if (!text) return null;
    let slotId = this.todayFlags.discordRumorSlot;
    if (!slotId) {
      if (text.includes('a Pranzo')) slotId = 'pranzo';
      else if (text.includes('a Merenda')) slotId = 'merenda';
      else if (text.includes('a Cena')) slotId = 'cena';
    }
    if (!slotId || this.mealProgress?.[slotId]?.resolved) {
      return null;
    }
    const labelMap = { pranzo: 'Pranzo', merenda: 'Merenda', cena: 'Cena' };
    return {
      slotId,
      label: this.todayFlags.discordRumorLabel || labelMap[slotId] || 'Menù',
      text,
    };
  }

  /**
   * Raid settimanale su World of Warcraft con la gilda "GLI SPETTRI":
   * disponibile 1 volta a settimana dopo Cena, porta via tutta la sera fino all'ora di dormire!
   */
  doWowRaid() {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.hasDoneWowRaidThisWeek()) {
      return {
        ok: false,
        message: 'Hai già fatto il Raid settimanale con GLI SPETTRI! Prossimo reset lunedì.',
      };
    }
    if (this.isSleepyTime()) {
      return {
        ok: false,
        message: `Sono già le ${this.getBedtimeLabel()}! Troppo sonno per pullare il boss, vai a letto.`,
      };
    }
    if (!this.isPostDinnerEvening()) {
      return {
        ok: false,
        message: 'Il Raid con GLI SPETTRI inizia dopo Cena (o dalle 20:00 in poi)! Prima pensa alla pancia!',
      };
    }

    this.lastWowRaidWeek = this.getWeekNumber();
    this.wowRaidsCompleted += 1;
    if (this.weekly) this.weekly.specialEvents += 1;
    this.markGameplayAction();

    const bedtime = this.getBedtimeMinutes();
    this.setClockMinutes(bedtime);
    this.dayPhase = DayPhase.EVENING;

    const clearSuccess = Math.random() < 0.72;
    let rewardEuro = 0;
    let bonusItemMsg = '';
    let message = '';

    const acMult = this.getBedroomAcMultiplier();
    const acNote = this._bedroomBonusNote();

    if (clearSuccess) {
      rewardEuro = Math.round(this.getScaledReward(130 + Math.floor(Math.random() * 70)) * acMult);
      this.money += rewardEuro;
      this.totalWon += rewardEuro;

      // Piccolo drop bonus (power-up gratis)
      const puKeys = ['sniff', 'whatsapp', 'oil2x', 'sofaShield'];
      const dropKey = randomFrom(puKeys);
      this.inventory[dropKey] = (this.inventory[dropKey] || 0) + 1;
      const dropLabels = {
        sniff: '👃 Annusa il Corridoio',
        whatsapp: '📱 WhatsApp a Berò',
        oil2x: '🍳 Olio Bollente 1.5x',
        sofaShield: '🛋️ Polizza Divano',
      };
      bonusItemMsg = ` + 1× ${dropLabels[dropKey]}`;

      message = `⚔️ BOSS ABBATTUTO CON GLI SPETTRI! Che serata epica su Discord fino alle ${this.getBedtimeLabel()}! Hai venduto il loot BoE all'Asta (+${formatNum(rewardEuro)} €${acNote}${bonusItemMsg}). Ora crolli dal sonno: vai a letto!`;
      this._emit('sound', 'jackpot');
      this._emit('confetti');
    } else {
      rewardEuro = Math.round(this.getScaledReward(60) * acMult);
      this.money += rewardEuro;
      this.totalWon += rewardEuro;
      message = `💀 WIPE ALL'1% CON GLI SPETTRI! Urla su Discord fino alle ${this.getBedtimeLabel()}, ma hai rivenduto le flask rimaste (+${formatNum(rewardEuro)} €${acNote}). La serata è volata: ora vai a letto!`;
      this._emit('sound', 'win');
    }

    const monty = this._maybeTriggerMontyDebuff(0.06);
    if (monty.triggered) {
      message = `${message} — ${monty.banner}`;
    }

    this._saveLocal();
    const netDelta = rewardEuro - (monty.triggered ? monty.loss : 0);
    if (netDelta !== 0) {
      this._emit('chipsChange', { chips: this.money, delta: netDelta });
    }
    this._emit('stateChange');
    if (!monty.triggered) {
      this.notify(
        `⚔️ Raid WoW con GLI SPETTRI concluso alle ${this.getBedtimeLabel()} (+${formatNum(rewardEuro)} €)! Vai a dormire!`,
        'win'
      );
    }
    this._checkAchievements();
    return { ok: true, cleared: clearSuccess, rewardEuro, montyTriggered: monty.triggered, message };
  }

  // === PASSAGGIO AL GIORNO SUCCESSIVO ===

  advanceToNextDay() {
    if (this.isJuventusMatchActive()) {
      this.notifyJuveBlock();
      return false;
    }
    this.inpsAlert = { active: false, timeLeft: 0 };
    this.dadAlert = { active: false, timeLeft: 0 };
    this._emit('inpsChange', this.inpsAlert);
    this._emit('dadChange', this.dadAlert);

    // Controllo nottata fino alle 05:00 -> domani -20% morale e sveglia della Friggitora alle 13:30!
    const sleptAt5Am = Boolean(
      this.todayFlags?.allNighterActive && this.currentMinutes >= ALL_NIGHTER_BEDTIME_MIN
    );
    const mauroFreeNight = Boolean(this.todayFlags?.friendFx?.freeAllNighter);
    const pantaJeepShield = Boolean(this.todayFlags?.friendFx?.pantaShield);

    // Controllo "Dormi troppo spesso senza fare azioni" -> Malus -25% guadagni!
    let lazyMsg = null;
    if ((this.todayFlags.actionsCount || 0) === 0) {
      this.lazySleepStreak += 1;
      if (this.lazySleepStreak >= 2) {
        this.lazyPenaltyActive = true;
        lazyMsg =
          '😴 Troppi giorni dormiti senza giocare! Guadagni ridotti del 25% finché non fai 2 azioni in un giorno!';
      }
    } else {
      this.lazySleepStreak = 0;
    }

    // v5.106.0 / v5.108.2: un riposo già in corso si accorcia appena una missione chiede di uscire o una scelta del mattino.
    const leaveCap = this.leaveType && this.leaveDaysLeft > 0 ? this._questLeaveCap() : Infinity;
    if (this.leaveDaysLeft > leaveCap) {
      this.leaveDaysLeft = leaveCap;
      this.notify(
        leaveCap <= LEAVE_QUEST_DAYS
          ? '🩹 Guarisci prima del previsto: ancora oggi a casa, domani si torna a scegliere la giornata!'
          : `🩹 Guarisci prima del previsto: ancora ${leaveCap - 1} giorni a casa e poi si torna in giro!`,
        'win'
      );
    }
    if (this.leaveType && this.leaveDaysLeft > 0) {
      this.leaveDaysLeft -= 1;
      if (this.leaveDaysLeft <= 0) {
        this.leaveType = null;
        this.leaveDaysLeft = 0;
      }
    }

    let jeepRateMsg = null;
    const remaining = this.getJeepRemainingDebt();
    if (remaining > 0) {
      const due = Math.min(this.jeep.dailyRate, remaining);
      if (this.money >= due) {
        this.money -= due;
        this.jeep.paidAmount += due;
        const leftAfter = this.getJeepRemainingDebt();
        if (leftAfter <= 0) {
          this.jeep.financed = false;
          this.jeep.missedPayments = 0;
          jeepRateMsg = '🎉 Ultima rata della Jeep Avenger pagata! Ora è 100% tua!';
        } else {
          jeepRateMsg = `🚙 Rata Jeep Avenger: -${formatNum(due)} € (residuo: ${formatNum(leftAfter)} €)`;
        }
      } else {
        this.jeep.missedPayments += 1;
        jeepRateMsg = `⚠️ Rata Jeep (${formatNum(due)} €) saltata! Finanziaria furiosa (arretrati: ${this.jeep.missedPayments})`;
      }
    }

    // Ogni domenica sera (fine settimana, giorno 7, 14, 21...) arrivano le bollette settimanali!
    let billsMsg = null;
    if (this.dayNumber % 7 === 0) {
      const gamingBill = this.getWeeklyGamingBill();
      const jeepBill = this.getWeeklyJeepBill();
      this.bills.gamingDue += gamingBill;
      this.bills.jeepDue += jeepBill;
      billsMsg =
        jeepBill > 0
          ? `🧾 Arrivate le spese settimanali: Bolletta Gaming (${formatNum(gamingBill)} €) + Manutenzione Jeep (${formatNum(jeepBill)} €)!`
          : `🧾 Arrivata la Bolletta Gaming & Fibra settimanale: ${formatNum(gamingBill)} € (pagala in Spese & Borsa!).`;
    }

    // Gestione guasti periodici Jeep Avenger dal Meccanico (2-7 giorni)
    let mechanicMsg = null;
    let unlocksDirty = false;
    if (this.jeep.owned) {
      if ((this.jeep.mechanicDaysLeft || 0) > 0) {
        this.jeep.mechanicDaysLeft -= 1;
        if (this.jeep.mechanicDaysLeft <= 0) {
          this.jeep.mechanicDaysLeft = 0;
          this.jeep.mechanicReason = '';
          this.jeep.daysSinceLastBreakdown = 0;
          unlocksDirty = true;
          mechanicMsg = '🚙 La Jeep Avenger è tornata dal meccanico! È di nuovo parcheggiata nel Garage!';
        }
      } else {
        this.jeep.daysSinceLastBreakdown = (this.jeep.daysSinceLastBreakdown || 0) + 1;
        const shouldBreak =
          (this.jeep.daysSinceLastBreakdown >= 4 && Math.random() < 0.22) ||
          this.jeep.daysSinceLastBreakdown >= 10;
        if (shouldBreak && pantaJeepShield) {
          this.jeep.daysSinceLastBreakdown = 0;
          mechanicMsg = '🏔️ Benedizione del Panta: la Jeep stava per lasciarti a piedi, ma è ripartita al primo colpo!';
        } else if (shouldBreak) {
          const rawRepairDays = 2 + Math.floor(Math.random() * 6); // da 2 a 7 giorni
          const repairDays = this.hasPrestige(2)
            ? Math.max(1, Math.ceil(rawRepairDays / 2))
            : rawRepairDays;
          const reason = randomFrom(JEEP_BREAKDOWN_REASONS);
          const repairBill = 150 + repairDays * 45;
          this.jeep.mechanicDaysLeft = repairDays;
          this.jeep.mechanicReason = reason;
          this.jeep.daysSinceLastBreakdown = 0;
          this.jeep.totalBreakdowns = (this.jeep.totalBreakdowns || 0) + 1;
          this.bills.jeepDue += repairBill;
          unlocksDirty = true;
          mechanicMsg = `🔧 GUASTO JEEP AVENGER! ${reason} Devi lasciarla dal meccanico per ${repairDays} ${repairDays === 1 ? 'giorno' : 'giorni'}${this.hasPrestige(2) ? ' (Meccanico Amico P3: tempi dimezzati!)' : ''} (fattura officina: ${formatNum(repairBill)} €).`;
        }
      }
    }

    // Gestione assenza casuale della Friggitora (una volta ogni 1-3 settimane, sta via 2-4 giorni)
    let momMsg = null;
    if (this.momAwayDaysLeft > 0) {
      this.momAwayDaysLeft -= 1;
      if (this.momAwayDaysLeft <= 0) {
        this.momAwayDaysLeft = 0;
        this.momAwayReason = '';
        unlocksDirty = true;
        momMsg = '👩 La Friggitora è tornata a casa! L’olio sfrigola di nuovo in cucina!';
      }
    } else {
      this.daysUntilNextMomAway = (this.daysUntilNextMomAway || 10) - 1;
      if (this.daysUntilNextMomAway <= 0) {
        const frigLv = this.getNpcLevel('friggitora');
        const baseAway = 2 + Math.floor(Math.random() * 3);
        this.momAwayDaysLeft = Math.max(1, baseAway - (frigLv >= 2 ? 1 : 0));
        this.momAwayReason = randomFrom(MOM_AWAY_REASONS);
        this.daysUntilNextMomAway = 7 + Math.floor(Math.random() * 15);
        unlocksDirty = true;
        momMsg = `🧳 LA FRIGGITORA È VIA PER ${this.momAwayDaysLeft} GIORNI! (${this.momAwayReason}) Cucina cibo spazzatura o ordina da asporto!`;
      }
    }


    // Aggiorna la quotazione giornaliera di PolpoCoin
    this._tickPolpoPriceInternal();

    // Registra saldo di fine giornata nell'Estratto Conto del Berò
    if (!Array.isArray(this.netWorthHistory)) this.netWorthHistory = [];
    this.netWorthHistory.push({ day: this.dayNumber, money: this.money });
    if (this.netWorthHistory.length > 30) {
      this.netWorthHistory = this.netWorthHistory.slice(-30);
    }

    this._capoCloseDay();
    this.dayNumber += 1;
    this.setClockMinutes(7 * 60 + 30);
    this.dayPhase = DayPhase.MORNING;
    this.todayFlags = createDefaultTodayFlags(this.money);
    this.todayFlags.dailyBonusPct += this.getLegendBonus('morale');
    if (this.isCapoActive()) this.todayFlags.dailyBonusPct += this.getCapoPrivilegeValue('coffee'); // Caffè del Re (v5.56.0)
    const nextWeek = this.getWeekNumber();
    if (!this.weekly || this.weekly.weekNumber !== nextWeek) {
      this.weekly = createDefaultWeeklyState(nextWeek);
    }
    this.mealProgress = createEmptyMealProgress();
    this.tripleteClaimed = false;
    this.dayMenu = this._buildCurrentDayMenu();
    this.dailyEvent = computeDailyEvent(this.dayNumber, this.runSeed);
    this.calendarEvent = getMonthlyCalendarEvent(this.dayNumber);
    this.juveMatch = this._juveMatchForDay(this.dayNumber);
    this.friendBirthday = computeFriendBirthdayEvent(this.dayNumber, this.runSeed);
    this._lifeNewDay(); // v5.59.0: amici che passano, dividendi della Juve
    this._empireNewDay?.(); // ⛽ rendita dell'IP il Lunedì (v5.119.0)
    this._rebellionNewDay?.(); // ✊ rischio di sciopero dei Dudu (v5.123.0)
    this._spaNewDay?.(); // 📈 prezzo di MAFF (v5.128.0)
    this._moonNewDay?.(); // 💰 classifica dei più ricchi (v6.4.0)
    this._dreamNewDay?.(); // 🌅 giorni del giro (v6.9.0)

    // Prestigio 2+: 1 indizio gratuito garantito ogni giorno!
    this._ensurePrestige4DailyHint();

    // Talento Ascensione "Socio IP & Polpo": rendita passiva automatica ogni mattina!
    if (this.hasPatronTalent('versilia_partner')) {
      const passiveIncome = Math.round(250 * this.getPrestigeEconomyMultiplier());
      this.money += passiveIncome;
      this.totalWon += passiveIncome;
      this._recordIsoWeekProfit(passiveIncome);
      this.notify(
        `🏦 Rendita Socio IP & Polpo: +${formatNum(passiveIncome)} € accreditati stamattina!`,
        'win'
      );
    }

    // Se ieri hai fatto nottata fino alle 05:00: -20% morale e La Friggitora ti sveglia alle 13:30 (a P3 o con Il Mauro nessun malus!)
    let allNighterWakeMsg = null;
    if (sleptAt5Am) {
      this.setClockMinutes(13 * 60 + 30);
      this.dayPhase = DayPhase.HOME_LUNCH;
      const noMoraleMalus = this.hasPrestige(3) || mauroFreeNight;
      if (!noMoraleMalus) {
        this.todayFlags.dailyBonusPct -= 20;
      }
      let leaveAllowanceTxt = '';
      if (this.leaveType) {
        const isCrash = this.leaveType === 'scooter_crash';
        const isInjury = this.leaveType === 'injury';
        const rawAllowance = isCrash ? 50 : isInjury ? 45 : 35;
        const allowance = this.getScaledReward(rawAllowance);
        this.money += allowance;
        this.totalDaysOff += 1;
        this.trackStory('serraOff');
        leaveAllowanceTxt = ` (Indennità +${formatNum(allowance)} € comunque accreditata!)`;
      } else if (!noMoraleMalus) {
        this.adjustBossSuspicion(BOSS_SUSPICION.allNighter);
      }
      this.todayFlags.morningOutcome = {
        type: 'allnighter_wake',
        title: '👩 La Friggitora: "Nicola! Ti alzi o no?"',
        description: noMoraleMalus
          ? `Hai tirato fino alle 05:00 da vera Leggenda P3! La Friggitora ti ha svegliato alle 13:30, ma sei freschissimo (nessun malus morale!)${leaveAllowanceTxt}`
          : `Hai tirato fino alle 05:00 di mattina! La Friggitora ti ha spalancato le persiane alle 13:30 urlando in corridoio. Oggi hai -20% di morale giornaliero (ma sei appena in tempo per il Pranzo!)${leaveAllowanceTxt}`,
      };
      allNighterWakeMsg = noMoraleMalus
        ? '👩 La Friggitora (13:30): "Nicola! Ti alzi o no?" (👑 P3: riposatissimo, zero malus morale!)'
        : '👩 La Friggitora (13:30): "Nicola! Ti alzi o no?" (-20% morale oggi per la nottata fino alle 05:00!)';
    }

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: 0 });
    if (unlocksDirty) {
      this._emit('unlocksChanged');
    }
    this._emit('dayChanged', { dayNumber: this.dayNumber });
    this.dailyQuestSweep?.(); // v5.68.0: sfide del giorno già fatte = missione aggiornata
    this._emit('stateChange');
    this._ensureQuestBill();
    this._ensureFamilyFuel();
    this._ensureJuveFriendly();
    this._ensureCapoStarted();
    this._ensureSurpriseParty();
    // Ci si risveglia sempre a casa.
    this.atMaffucci = false;
    this.onMoon = false; // 🌕 anche dalla Luna (v6.8.0)
    this._checkAchievements();

    if (allNighterWakeMsg) {
      this.notify(allNighterWakeMsg, 'error');
    } else if (momMsg) {
      this.notify(momMsg, momMsg.startsWith('🧳') ? 'info' : 'win');
    } else if (lazyMsg) {
      this.notify(lazyMsg, 'error');
    } else if (mechanicMsg) {
      this.notify(mechanicMsg, mechanicMsg.startsWith('🔧') ? 'error' : 'win');
    } else if (jeepRateMsg) {
      this.notify(jeepRateMsg, jeepRateMsg.startsWith('⚠️') ? 'error' : 'info');
    } else if (billsMsg) {
      this.notify(billsMsg, 'error');
    }
    return true;
  }

  // === ECONOMIA, SHOP & SCOMMESSE ===

  spendChips(amount) {
    if (!this.canAfford(amount)) return false;
    this.money -= amount;
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -amount });
    this._emit('stateChange');
    return true;
  }

  addChips(amount) {
    if (amount <= 0) return;
    this.money += amount;
    this.totalWon += amount;
    this._recordIsoWeekProfit(amount);
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: amount });
    this._emit('stateChange');
  }

  refillEmergencyChips() {
    const minMeal = this.getMealBetPresets()[0];
    const threshold = Math.max(20, Math.round(minMeal * 0.4));
    if (this.money >= threshold) {
      this.notify('Hai ancora soldi! La Friggitora non apre il portafoglio.', 'info');
      return false;
    }
    const bonus = minMeal;
    this.money += bonus;
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: bonus });
    this._emit('stateChange');
    this.notify(`Paghetta della Mamma: +${formatNum(bonus)} € accreditati!`, 'win');
    return true;
  }

  buyPowerUp(powerUpId) {
    const item = getPowerUpById(powerUpId);
    if (!item) return { ok: false, reason: 'Oggetto non trovato' };
    const price = this.getPowerUpPrice(item.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${item.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.inventory[powerUpId] = (this.inventory[powerUpId] || 0) + 1;
    this._emit('sound', 'click');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('stateChange');
    this.notify(`Acquistato: ${item.icon} ${item.name}!`, 'win');
    return { ok: true };
  }

  buyTrophy(trophyId) {
    const trophy = getTrophyById(trophyId);
    if (!trophy) return { ok: false, reason: 'Premio non trovato' };
    if (this.hasTrophy(trophyId)) return { ok: false, reason: 'Già sbloccato' };
    const price = this.getScaledPrice(trophy.price);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per sbloccare ${trophy.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }

    this.money -= price;
    this.trophies.push(trophyId);
    this._emit('sound', 'jackpot');
    this._emit('confetti');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('unlocksChanged');
    this._emit('stateChange');
    this.notify(`Premio sbloccato! ${trophy.icon} ${trophy.name} (+${trophy.bonusPct}% vincite)`, 'win');
    return { ok: true };
  }

  getMealData(mealId) {
    return {
      menu: this.getActiveMealData(mealId) || this.dayMenu.meals[mealId],
      progress: this.mealProgress[mealId],
    };
  }

  getAlreadyEatenDishNamesToday(excludeMealId = null) {
    const eaten = new Set();
    for (const slot of MEAL_SLOTS) {
      if (slot.id === excludeMealId) continue;
      const mp = this.mealProgress[slot.id];
      const meal = this.dayMenu?.meals?.[slot.id];
      if (mp?.resolved && !mp.skippedByWork) {
        if (mp.takeawayDish?.name) {
          eaten.add(String(mp.takeawayDish.name).trim().toLowerCase());
        } else if (meal?.winner?.name) {
          eaten.add(String(meal.winner.canonicalName || meal.winner.name).trim().toLowerCase());
        }
      }
    }
    return eaten;
  }

  /**
   * Quando La Friggitora è assente (2-4 giorni), il Berò può ordinare da asporto
   * invece di cucinarsi cibo spazzatura!
   */
  getTakeawayPrice(dish) {
    return this.getScaledPrice(dish?.price || 0);
  }

  orderTakeawayMeal(mealId, takeawayId) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! I rider hanno chiuso, vai a letto!` };
    }
    if (!this.isMomAway() && !this.isKitchenBroken()) {
      return { ok: false, message: 'La Friggitora è in cucina! Oggi si mangia roba fatta in casa!' };
    }
    const progress = this.mealProgress[mealId];
    if (!progress) return { ok: false, message: 'Pasto non valido.' };
    if (progress.skippedByWork) return { ok: false, message: 'Pranzo già dato dal lavoro!' };
    if (progress.resolved) return { ok: false, message: 'Hai già risolto questo pasto!' };

    const base = TAKEAWAY_DISHES.find((d) => d.id === takeawayId);
    if (!base) return { ok: false, message: 'Piatto da asporto non trovato.' };
    // v5.85.0: il prezzo dell'asporto scala con Prestigio e Ascensione
    const dish = { ...base, price: this.getTakeawayPrice(base) };

    const eaten = this.getAlreadyEatenDishNamesToday(mealId);
    if (eaten.has(String(dish.name).trim().toLowerCase())) {
      return { ok: false, message: 'Hai già ordinato questo piatto oggi! Scegline un altro.' };
    }
    if (!this.canAfford(dish.price)) {
      this.notify(`Ti servono ${formatNum(dish.price)} € per ordinare ${dish.name}.`, 'error');
      return { ok: false, message: `Servono ${formatNum(dish.price)} € per questo ordine.` };
    }

    this.money -= dish.price;
    this.markGameplayAction();
    progress.resolved = true;

    // 22% di probabilità che sbaglino l'ordine: mangi uguale, ma -15% sul morale giornaliero!
    const wrongOrder = Math.random() < 0.22;
    let quote = '';

    if (wrongOrder) {
      const wrongDetail = randomFrom(TAKEAWAY_WRONG_EXCUSES);
      progress.won = false;
      progress.takeawayDish = {
        id: dish.id,
        name: dish.name,
        icon: dish.icon,
        price: dish.price,
        wrongOrder: true,
        wrongDetail,
      };
      this.todayFlags.dailyBonusPct -= 15;
      quote = `😤 ORDINE SBAGLIATO! ${wrongDetail} Te lo mangi uguale, ma morale giornaliero -15%!`;
      this._emit('sound', 'loss');
    } else {
      progress.won = true;
      progress.takeawayDish = {
        id: dish.id,
        name: dish.name,
        icon: dish.icon,
        price: dish.price,
        wrongOrder: false,
      };
      this.todayFlags.dailyBonusPct += dish.bonusPct;

      // 25% di possibilità che il rider ti lasci un Power-Up omaggio nel sacchetto!
      let freebie = '';
      if (Math.random() < 0.25) {
        const puKeys = ['sniff', 'whatsapp', 'oil2x', 'sofaShield'];
        const k = randomFrom(puKeys);
        this.inventory[k] = (this.inventory[k] || 0) + 1;
        freebie = ' + 1 Power-Up omaggio nel sacchetto!';
      }
      quote = `🛵 Rider alla porta! ${dish.icon} ${dish.name} consegnato (-${formatNum(dish.price)} €, +${dish.bonusPct}% morale oggi${freebie})`;
      this._emit('sound', 'whatsapp');
    }

    const mealMinutes = mealId === 'merenda' ? 10 : 15;
    this.advanceClock(mealMinutes);

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -dish.price });
    this._emit('stateChange');

    this.notify(quote, wrongOrder ? 'error' : 'win');
    return { ok: true, dish, wrongOrder, quote };
  }

  usePowerUpOnMeal(mealId, powerUpId) {
    if (this.isGuideFirstDay?.()) return { ok: false, message: '🧭 Oggi niente Power-Up: al primo giorno la Friggitora ti aiuta già lei!' };
    const meal = this.dayMenu.meals[mealId];
    const progress = this.mealProgress[mealId];
    if (!meal || !progress || progress.resolved) {
      return { ok: false, message: 'Questo pasto non è più giocabile oggi.' };
    }

    const owned = this.inventory[powerUpId] || 0;
    if (owned <= 0) {
      return { ok: false, message: 'Non ne hai nell’inventario! Compralo al Negozio del Berò.' };
    }

    if (powerUpId === 'sniff') {
      if (progress.sniffUsed || progress.eliminatedIds.length > 0) {
        return { ok: false, message: 'Puoi usare "Annusa il Corridoio" solo 1 volta per pasto!' };
      }
      const eatenNames = this.getAlreadyEatenDishNamesToday(mealId);
      const removable = meal.candidates.filter(
        (c) =>
          c.id !== meal.winnerId &&
          !progress.eliminatedIds.includes(c.id) &&
          !eatenNames.has(String(c.canonicalName || c.name).trim().toLowerCase())
      );
      if (removable.length < 1) {
        return { ok: false, message: 'Non ci sono abbastanza piatti da eliminare su questo menù!' };
      }
      progress.sniffUsed = true;
      progress.eliminatedIds = [...progress.eliminatedIds, ...removable.slice(0, 2).map((c) => c.id)];
      this.inventory.sniff -= 1;
      this._emit('sound', 'sizzle');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('👃 Annusato il corridoio: 2 piatti sbagliati eliminati!', 'win');
      return { ok: true };
    }

    if (powerUpId === 'whatsapp') {
      if (progress.hintRevealed) {
        return { ok: false, message: 'Berò ti ha già mandato l’indizio per questo pasto!' };
      }
      progress.hintRevealed = true;
      this.inventory.whatsapp -= 1;
      this._emit('sound', 'whatsapp');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('📱 Berò ha risposto su WhatsApp! Leggi l’indizio.', 'win');
      return { ok: true };
    }

    if (powerUpId === 'oil2x') {
      if (progress.activeOil2x) {
        return { ok: false, message: 'Olio Bollente 1.5x già usato su questo pasto!' };
      }
      progress.activeOil2x = true;
      this.inventory.oil2x -= 1;
      this._emit('sound', 'sizzle');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('🍳 Olio Bollente attivo: vincita moltiplicata 1.5x!', 'win');
      return { ok: true };
    }

    if (powerUpId === 'sofaShield') {
      if (progress.activeShield) {
        return { ok: false, message: 'Polizza Divano già attiva su questo pasto!' };
      }
      progress.activeShield = true;
      this.inventory.sofaShield -= 1;
      this._emit('sound', 'click');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('🛋️ Polizza Divano attiva: rimborso garantito se sbagli!', 'win');
      return { ok: true };
    }

    return { ok: false, message: 'Power-up sconosciuto.' };
  }

  /** v5.80.0: Bonus Friggitora Lv.3 — attiva con 1 click i 3 Power-Up classici (Annusa, WhatsApp, Olio 1.5x; escluso Rimborso). */
  getFriggitoraComboInfo(mealId) {
    const unlocked = this.getNpcLevel('friggitora') >= 3;
    const meal = this.dayMenu?.meals?.[mealId];
    const progress = this.mealProgress?.[mealId];
    if (!unlocked || !meal || !progress || progress.resolved) {
      return { unlocked, usableIds: [], missingIds: [], allActive: true };
    }
    const eatenNames = this.getAlreadyEatenDishNamesToday(mealId);
    const hasRemovable = meal.candidates.some(
      (c) =>
        c.id !== meal.winnerId &&
        !progress.eliminatedIds.includes(c.id) &&
        !eatenNames.has(String(c.canonicalName || c.name).trim().toLowerCase())
    );
    const checks = [
      { id: 'sniff', active: Boolean(progress.sniffUsed || progress.eliminatedIds.length > 0), canRun: hasRemovable },
      { id: 'whatsapp', active: Boolean(progress.hintRevealed), canRun: true },
      { id: 'oil2x', active: Boolean(progress.activeOil2x), canRun: true },
    ];
    const usableIds = [];
    const missingIds = [];
    let pendingCount = 0;
    for (const c of checks) {
      if (c.active) continue;
      pendingCount += 1;
      if ((this.inventory[c.id] || 0) > 0 && c.canRun) usableIds.push(c.id);
      else if ((this.inventory[c.id] || 0) <= 0) missingIds.push(c.id);
    }
    return { unlocked, usableIds, missingIds, allActive: pendingCount === 0 };
  }

  useFriggitoraCombo(mealId) {
    const info = this.getFriggitoraComboInfo(mealId);
    if (!info.unlocked) {
      return { ok: false, message: 'Porta La Friggitora al Lv.3 per attivare la Combo 1-Click!' };
    }
    const meal = this.dayMenu?.meals?.[mealId];
    const progress = this.mealProgress?.[mealId];
    if (!meal || !progress || progress.resolved) {
      return { ok: false, message: 'Questo pasto non è più giocabile oggi.' };
    }
    if (info.allActive) {
      return { ok: false, message: 'Tutti e 3 i Power-Up della combo sono già attivi su questo pasto!' };
    }
    if (info.usableIds.length === 0) {
      return { ok: false, message: 'Non hai Annusa, WhatsApp o Olio Bollente in inventario! Comprali al Negozio del Berò.' };
    }
    const activated = [];
    for (const id of info.usableIds) {
      if (id === 'sniff') {
        const eatenNames = this.getAlreadyEatenDishNamesToday(mealId);
        const removable = meal.candidates.filter(
          (c) =>
            c.id !== meal.winnerId &&
            !progress.eliminatedIds.includes(c.id) &&
            !eatenNames.has(String(c.canonicalName || c.name).trim().toLowerCase())
        );
        if (removable.length >= 1) {
          progress.sniffUsed = true;
          progress.eliminatedIds = [...progress.eliminatedIds, ...removable.slice(0, 2).map((c) => c.id)];
          this.inventory.sniff -= 1;
          activated.push('👃 Annusa');
        }
      } else if (id === 'whatsapp') {
        progress.hintRevealed = true;
        this.inventory.whatsapp -= 1;
        activated.push('📱 WhatsApp');
      } else if (id === 'oil2x') {
        progress.activeOil2x = true;
        this.inventory.oil2x -= 1;
        activated.push('🔥 Olio 1.5x');
      }
    }
    if (activated.length === 0) {
      return { ok: false, message: 'Nessun Power-Up della combo attivabile ora.' };
    }
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(`⚡ Combo Friggitora attivata: ${activated.join(' + ')}!`, 'win');
    return { ok: true, activated };
  }

  /** v5.79.0: menù attivo del pasto (con Sonia in casa, 5 piatti vegani temporanei tutti vincenti). */
  getActiveMealData(mealId) {
    const meal = this.dayMenu?.meals?.[mealId];
    if (!meal) return null;
    const progress = this.mealProgress?.[mealId];
    if (progress?.resolved && progress.soniaVegan && Array.isArray(progress.soniaCandidates)) {
      return {
        ...meal,
        isSoniaVegan: true,
        isMatuffi: false,
        isSurprisePizza: false,
        candidates: progress.soniaCandidates,
        winnerId: progress.pickedId || progress.soniaCandidates[0].id,
        winner: progress.soniaCandidates.find((c) => c.id === progress.pickedId) || progress.soniaCandidates[0],
      };
    }
    if (this.isSoniaInHouse?.() && progress && !progress.resolved && !this.isMomAway()) {
      const vegList = (SONIA_VEGAN_MENU[mealId] || SONIA_VEGAN_MENU.pranzo).map((d) => ({
        ...d,
        canonicalName: d.name,
        hint: '🥦 La Sonia dice di provare questi piatti!',
        isVeggieSoup: false,
        isSignature: false,
      }));
      return {
        ...meal,
        isSoniaVegan: true,
        isMatuffi: false,
        isSurprisePizza: false,
        candidates: vegList,
        winnerId: vegList[0].id,
        winner: vegList[0],
      };
    }
    return meal;
  }

  placeMealBet(mealId, dishId, betAmount) {
    if (this.isJuventusMatchActive()) return this.notifyJuveBlock();
    if (this.isSleepyTime()) {
      return { ok: false, message: `Sono le ${this.getBedtimeLabel()}! Hai sonno, vai a letto!` };
    }
    const meal = this.getActiveMealData(mealId);
    const progress = this.mealProgress[mealId];
    if (!meal || !progress) return { ok: false, message: 'Pasto non valido.' };
    if (progress.skippedByWork) return { ok: false, message: 'Pranzo saltato: oggi hai pranzato al lavoro!' };
    if (progress.resolved) return { ok: false, message: 'Hai già scommesso su questo pasto.' };
    // v5.85.0: con la cucina rotta la Friggitora non cucina, si ordina solo da asporto
    if (this.isKitchenBroken() && !this.isMomAway()) {
      return { ok: false, message: '🔧 La cucina è rotta: oggi niente da indovinare, ordina da asporto e chiama il Sandro!' };
    }
    const maxMealBet = this.getMaxMealBet();
    const cappedBet = Math.min(betAmount, maxMealBet);
    if (cappedBet <= 0 || !this.canAfford(cappedBet)) {
      return { ok: false, message: 'Fondi insufficienti per questa puntata.' };
    }
    this.lastMealStake = cappedBet;

    const pickedIds = Array.isArray(dishId) ? dishId.filter(Boolean) : [dishId];
    const maxPicks = this.hasPatronTalent('double_palate') ? 2 : 1;
    const uniquePickedIds = [...new Set(pickedIds)].slice(0, maxPicks);
    if (uniquePickedIds.length === 0) return { ok: false, message: 'Seleziona un piatto valido.' };

    const pickedDishes = uniquePickedIds
      .map((id) => meal.candidates.find((c) => c.id === id))
      .filter(Boolean);
    if (pickedDishes.length === 0) return { ok: false, message: 'Seleziona un piatto valido.' };

    const eatenNames = this.getAlreadyEatenDishNamesToday(mealId);
    for (const d of pickedDishes) {
      if (eatenNames.has(String(d.canonicalName || d.name).trim().toLowerCase())) {
        return { ok: false, message: 'Lo stesso piatto non può essere mangiato due volte nello stesso giorno!' };
      }
    }

    const isSoniaVegan = Boolean(meal.isSoniaVegan);
    const matchingDish = isSoniaVegan ? pickedDishes[0] : (pickedDishes.find((d) => d.id === meal.winnerId) || null);
    const picked = matchingDish || pickedDishes[0];

    this.money -= cappedBet;
    this.markGameplayAction();
    this.recordActivityCategory('meal');
    progress.resolved = true;
    progress.pickedId = picked.id;
    progress.pickedIds = uniquePickedIds;
    progress.bet = cappedBet;
    progress.soniaVegan = isSoniaVegan;
    progress.soniaCandidates = isSoniaVegan ? meal.candidates : null;
    const isSurprisePizza = Boolean(meal.isSurprisePizza && !meal.isJunkMenu && !isSoniaVegan);
    // Matuffi: il Berò li rifiuta e si mangia il piatto che ha scelto, che conta come indovinato.
    const isMatuffi = Boolean(meal.isMatuffi && !meal.isJunkMenu && !isSurprisePizza && !isSoniaVegan);
    // Missione dei piatti in corso: se sbagli, a volte la Friggitora cambia idea e cucina il tuo.
    // v5.87.0: il primo giorno della guida il piatto scelto è sempre quello giusto
    const guideLuck = Boolean(!matchingDish && !isSurprisePizza && !isMatuffi && !isSoniaVegan && !meal.isJunkMenu && this.isGuideFirstDay?.());
    const questLuck = Boolean(
      guideLuck || (!matchingDish && !isSurprisePizza && !isMatuffi && !isSoniaVegan && !meal.isJunkMenu && Math.random() < this.getMealQuestLuck())
    );
    progress.questLuck = questLuck;
    progress.guideLuck = guideLuck;
    const newlyDiscovered = isSoniaVegan ? false : this.recordDiscoveredDish(isSurprisePizza || isMatuffi || questLuck ? picked.id : meal.winnerId);

    // Ogni scommessa su Pranzo/Merenda/Cena consuma solo 10–15 minuti
    const mealMinutes = mealId === 'merenda' ? 10 : 15;
    this.advanceClock(mealMinutes);

    // Epoca della Friggitora (v5.96.0): ogni tanto cambia idea anche quando avevi indovinato.
    const friggiEpoch = this._epochRule('friggitora');
    const epochFlip = Boolean(
      friggiEpoch && matchingDish && !guideLuck && !isSurprisePizza && !isMatuffi && !isSoniaVegan && !meal.isJunkMenu && Math.random() < friggiEpoch.dishFlipChance
    );
    progress.epochFlip = epochFlip;
    const won = !epochFlip && (isSoniaVegan || isSurprisePizza || isMatuffi || questLuck || Boolean(matchingDish));
    progress.won = won;
    progress.surprisePizza = isSurprisePizza;
    progress.matuffi = isMatuffi;

    // Debuff -5% morale se la Friggitora cucina verdure (oppure +5% con Talento Chef Stellato!)
    const rawVeggie = Boolean(!isSoniaVegan && !isSurprisePizza && !isMatuffi && !questLuck && !meal.isJunkMenu && meal.winner?.isVeggieSoup);
    const starredChef = this.hasPatronTalent('starred_chef');
    const veggieDebuff = rawVeggie && !starredChef;
    progress.veggieDebuff = veggieDebuff;
    let veggieQuote = '';
    if (rawVeggie) {
      if (starredChef) {
        this.todayFlags.dailyBonusPct += 5;
      } else {
        this.todayFlags.dailyBonusPct -= 5;
        veggieQuote = randomFrom(meal.winner?.isBland ? BERO_QUOTES.blandRice : BERO_QUOTES.veggieSoup);
      }
    }

    let quote = '';
    let tripleteBonus = 0;

    if (won) {
      if (isSurprisePizza) {
        this.todayFlags.dailyBonusPct += 10;
      }
      const oilMult = progress.activeOil2x ? 1.5 : 1;
      const finocchiniEventMult =
        this.dailyEvent?.id === 'offerta_finocchini' && picked.isSignature ? 1.2 : 1;
      const fornoEventMult =
        this.dailyEvent?.id === 'forno_turbo' &&
        (picked.tag === 'Al forno' || picked.tag === 'Secondo')
          ? 1.25
          : 1;
      const mercoldiMult = this.getMercoldiMultiplier();
      const gourmetMult = this.todayFlags.gourmetTier
        ? getGourmetTierById(this.todayFlags.gourmetTier)?.bonusMult || 1
        : 1;
      const passiveMult = this.getPassiveMultiplier();
      const effortMult = this.getEffortMultiplier();
      const sagraMult =
        this.calendarEvent?.id === 'sagra_versilia' &&
        (picked.tag === 'Fritto' || picked.tag === 'Tradizione' || picked.tag === 'Primo')
          ? 1.45
          : 1;
      const friggitoraLvMult = this.getNpcLevel('friggitora') >= 4 ? 1.1 : 1; // v5.71.0: +10% passato al Lv.4
      const marikaLvMult =
        mealId === 'merenda' && this.getNpcLevel('marika') >= 5 ? 1.08 : 1;
      const surprisePizzaMult = isSurprisePizza ? 1.1 : 1;
      let rawPayout = Math.round(
        cappedBet *
          picked.odds *
          oilMult *
          passiveMult *
          finocchiniEventMult *
          fornoEventMult *
          mercoldiMult *
          gourmetMult *
          sagraMult *
          friggitoraLvMult *
          marikaLvMult *
          surprisePizzaMult *
          effortMult *
          (friggiEpoch ? friggiEpoch.dishPayMult : 1)
      );
      if (this.dailyEvent?.id === 'promo_q8_marika' && mealId === 'merenda') {
        rawPayout += this.getScaledReward(50);
      }
      if (this.hasPatronPurchase('friggitora_chain')) rawPayout = Math.round(rawPayout * 1.4);
      else if (this.hasPatronPurchase('friggitora_michelin')) rawPayout = Math.round(rawPayout * 1.25);
      // Reliquie ed Editto della Leggenda del Patron.
      rawPayout = Math.round(rawPayout * Math.max(0.1, 1 + (this.getLegendBonus('dish') + this.getCardBonus('dish')) / 100));
      // Giro al gruppo della Sala VIP: piatti ×2 per il resto del giorno.
      rawPayout = Math.round(rawPayout * this.getGroupRoundDishMultiplier());
      const boosted = this.applyPatronWinBoost(rawPayout, { isCasinoGame: false });
      // v5.78.0: con Doppio Palato e 2 piatti selezionati la vincita si dimezza.
      const payout = uniquePickedIds.length >= 2 ? Math.round(boosted.amount / 2) : boosted.amount;
      if (this.isMercoldi()) {
        this.mercoldiWins += 1;
      }

      progress.payout = payout;
      this.money += payout;
      this.totalWon += payout;
      this.recordLedger('meals', { spent: cappedBet, won: payout, play: true });
      this.submitRecord(
        'meals',
        payout,
        isSurprisePizza ? '🍕 Pizza Sorpresa della Friggitora!' : isMatuffi ? `🙅 NAGATE ai Matuffi · ${picked.icon} ${picked.name}` : `${picked.icon} ${picked.name}`
      );
      this._recordIsoWeekProfit(payout);
      this.totalMealWins += 1;
      // v5.71.0: la serie moltiplica quanto vale il piatto per le missioni (Prova della Cucina, capitoli)
      this.mealStreak = (this.mealStreak || 0) + 1;
      this.bestMealStreak = Math.max(this.bestMealStreak || 0, this.mealStreak);
      progress.questCredit = mealQuestCredit(this.mealStreak);
      this.trackStory('mealWin', progress.questCredit);
      this._empireOnMealWin?.(); // 🍳 Friggitorie del Berò (v5.120.0)
      this.addNpcXp('friggitora', 18);
      if (picked.id === 'merenda-q8-marika') this.addNpcXp('marika', 28);
      if (this.weekly) this.weekly.mealsWon += 1;
      if (picked.isSignature) this.finocchiniWins += 1;
      quote = isMatuffi
        ? `🙅 "NAGATE! Vella robaccia li te la mangi te!" Niente Matuffi: ti fai ${picked.icon} ${picked.name} e conta come indovinato!${newlyDiscovered ? ' 📖 Nuovo piatto aggiunto al Ricettario!' : ''}`
        : isSurprisePizza
        ? '🍕 Sorpresa! Stasera la Friggitora ha cambiato i piani e ha ordinato la Pizza da asporto (pagata da lei)! Boost +10% e vinci come se avessi indovinato!'
        : (questLuck ? `👩‍🍳 La Friggitora ha cambiato idea all'ultimo e ha cucinato proprio ${picked.icon} ${picked.name}!` : randomFrom(BERO_QUOTES.win)) +
          (boosted.isCrit ? ' ⚡ COLPO DEL PATRON ×2!' : '') +
          (newlyDiscovered ? ' 📖 Nuovo piatto aggiunto al Ricettario!' : '');

      const allWon = MEAL_SLOTS.every((s) => this.mealProgress[s.id].won);
      if (allWon && !this.tripleteClaimed) {
        this.tripleteClaimed = true;
        this.trackStory('triplete');
        const baseTriplete = Math.round(100 * this.getPrestigeEconomyMultiplier());
        if (this.hasPatronTalent('legendary_triplete')) {
          tripleteBonus = baseTriplete * 3;
          this.todayFlags.dailyBonusPct += 25;
        } else {
          tripleteBonus = baseTriplete;
        }
        this.money += tripleteBonus;
        this.totalWon += tripleteBonus;
      }

      this._emit('sound', isSurprisePizza || tripleteBonus > 0 || boosted.isCrit ? 'jackpot' : 'win');
      this._emit('confetti');

      this.notify(
        isMatuffi
          ? `🙅 La Friggitora ha fatto i Matuffi… NAGATE! Ti fai ${picked.name}: +${formatNum(payout)} €!`
          : isSurprisePizza
          ? `🍕 SORPRESA! Stasera la Friggitora ha ordinato la Pizza!! (+10% boost e vinci +${formatNum(payout)} €!)`
          : tripleteBonus > 0
            ? `TRIPLETE DELLA MAMMA! +${formatNum(payout)} € (+${formatNum(tripleteBonus)} € bonus)!`
            : veggieDebuff
              ? `PRESO ${meal.winner.icon} ${meal.winner.name} (+${formatNum(payout)} €), ma ${meal.winner.isBland ? 'è scondito' : 'sono verdure'} (-5% morale oggi)!`
              : `PRESO! ${meal.winner.icon} ${meal.winner.name} — Hai vinto +${formatNum(payout)} €!`,
        'win'
      );
    } else if (progress.activeShield) {
      progress.refunded = true;
      progress.payout = cappedBet;
      this.money += cappedBet;
      quote = randomFrom(BERO_QUOTES.refund);
      this._emit('sound', 'click');
      this.notify(
        `🛋️ Polizza Divano! Era ${meal.winner.name}, ma ti rimborsiamo ${formatNum(cappedBet)} €!${veggieDebuff ? ' (Verdure: -5% morale)' : ''}`,
        'info'
      );
    } else {
      const hrRefund = this.tryHighRollerRefund(cappedBet);
      progress.refunded = hrRefund > 0;
      progress.payout = hrRefund;
      this.recordLedger('meals', { spent: cappedBet, won: hrRefund, play: true });
      quote = hrRefund > 0
        ? `🛡️ Assicurazione High-Roller: era ${meal.winner.name}, ma recuperi +${formatNum(hrRefund)} €!`
        : epochFlip
          ? `👩‍🍳 Avevi indovinato, ma la Friggitora ha cambiato idea all’ultimo e ha cucinato altro!`
          : randomFrom(BERO_QUOTES.loss);
      this._emit('sound', hrRefund > 0 ? 'click' : 'loss');
      this.notify(
        epochFlip
          ? '👩‍🍳 La Friggitora ha cambiato idea all’ultimo: avevi indovinato, ma stasera si mangia altro!'
          : veggieDebuff
          ? `🤢 Era ${meal.winner.icon} ${meal.winner.name}! ${meal.winner.isBland ? 'Riso scondito' : 'Verdure'} a tavola (-5% morale oggi)!`
          : `Era ${meal.winner.icon} ${meal.winner.name}!`,
        'loss'
      );
    }

    if (won && this.mealStreak >= 2) {
      const cr = progress.questCredit || 1;
      quote += ` 🔥 Serie di ${this.mealStreak} piatti indovinati${cr > 1 ? `: per le missioni questo vale ×${cr}!` : '!'}`;
    } else if (!won) {
      if ((this.mealStreak || 0) >= 3) quote += ` 💔 Serie di ${this.mealStreak} piatti interrotta.`;
      this.mealStreak = 0;
    }
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: won ? progress.payout - cappedBet : -cappedBet });
    this._emit('stateChange');
    this._checkAchievements();

    return {
      ok: true,
      won,
      refunded: progress.refunded,
      surprisePizza: isSurprisePizza,
      matuffi: isMatuffi,
      questLuck,
      veggieDebuff,
      veggieQuote,
      payout: progress.payout,
      tripleteBonus,
      winner: meal.winner,
      quote,
    };
  }

  /** v5.71.0: Suggerimento della Friggitora (Lv.5): una volta al giorno, 2 piatti evidenziati su un pasto, uno è quello giusto. */
  canUseFriggitoraTip(mealId) {
    if (this.getNpcLevel('friggitora') < 5 || this.todayFlags.friggiTipUsed) return false;
    if (this.momAwayDaysLeft > 0) return false;
    const progress = this.mealProgress?.[mealId];
    return Boolean(this.dayMenu?.meals?.[mealId] && progress && !progress.resolved && !progress.skippedByWork);
  }

  useFriggitoraTip(mealId) {
    if (!this.canUseFriggitoraTip(mealId)) return { ok: false, message: 'Il suggerimento della Friggitora l’hai già usato oggi.' };
    const meal = this.dayMenu.meals[mealId];
    const progress = this.mealProgress[mealId];
    const eaten = this.getAlreadyEatenDishNamesToday?.(mealId) || new Set();
    const others = meal.candidates.filter(
      (c) => c.id !== meal.winnerId && !progress.eliminatedIds.includes(c.id) && !eaten.has(String(c.canonicalName || c.name).trim().toLowerCase())
    );
    const decoy = others[Math.floor(Math.random() * others.length)];
    progress.friggiTip = (decoy ? [meal.winnerId, decoy.id] : [meal.winnerId]).sort(() => Math.random() - 0.5);
    this.todayFlags.friggiTipUsed = mealId;
    this._saveLocal();
    this._emit('stateChange');
    this.notify('👩‍🍳 La Friggitora ti strizza l’occhio: «Oggi uno di questi due.»', 'win');
    return { ok: true, ids: progress.friggiTip };
  }

  areAllMealsResolved() {
    return MEAL_SLOTS.every((s) => this.mealProgress[s.id].resolved);
  }

  notify(message, tone = 'info') {
    this._emit('notification', { message, tone });
  }

  emitSound(name) {
    this._emit('sound', name);
  }

  emitConfetti() {
    this._emit('confetti');
  }

  dispose() {
    this._listeners.clear();
  }
}

// v5.59.0: eventi del Capo, amici, Letto King, Juventus, Simulatore e Commando Versilia.
Object.assign(GameState.prototype, lifeMethods);
Object.assign(GameState.prototype, kitchenFaultMethods);
Object.assign(GameState.prototype, tvQuizMethods);
Object.assign(GameState.prototype, dailyMethods);
Object.assign(GameState.prototype, guideMethods);
Object.assign(GameState.prototype, cardMethods);
Object.assign(GameState.prototype, empireMethods); // 🏛️ Impero del Maffucci (v5.118.0)
Object.assign(GameState.prototype, rebellionMethods); // ✊ Ribellione dei Dudu (v5.123.0)
Object.assign(GameState.prototype, spaMethods); // 📈 Maffucci S.p.A. (v5.128.0)
Object.assign(GameState.prototype, moonMethods); // 🌕 Maffucci Lunare (v6.4.0)
Object.assign(GameState.prototype, dreamMethods); // 🌅 Il Risveglio (v6.9.0)

// ✉️ Posta del PC (v5.66.0)
Object.assign(GameState.prototype, {
  /** Mail arrivate: la PEC della settimana (se disponibile) e le mail di lore. Le più nuove in cima. */
  getMails() {
    const out = [];
    const week = this.getWeekNumber();
    if (!this.isHouseboundByCrash() && !this.hasDoneDonnineThisWeek()) {
      out.push({ id: `pec_${week}`, pec: true, from: '📨 agenzia.notte.versilia@pec.it', subject: `Listino Serata a Donnine · Settimana ${week}` });
    }
    const lore = LORE_MAILS.filter((m) => {
      try {
        return m.when(this);
      } catch {
        return false;
      }
    }).reverse();
    out.push(...lore.map((m) => ({ id: m.id, from: m.from, subject: m.subject, body: m.body })));
    return out.map((m) => ({ ...m, read: this.mailRead.includes(m.id) }));
  },
  getUnreadMailCount() {
    return this.getMails().filter((m) => !m.read).length;
  },
  markMailRead(id) {
    if (!id || this.mailRead.includes(id)) return;
    this.mailRead.push(id);
    if (this.mailRead.length > 300) this.mailRead = this.mailRead.slice(-300);
    this._saveLocal();
    this._emit('stateChange');
  },
});

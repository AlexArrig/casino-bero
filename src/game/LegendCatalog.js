// Leggenda del Patron (v5.32.0) — dall'Ascensione 🔱 II in su (v5.81.0).
// A ogni Prestigio (e a ogni Ascensione) scegli 1 Reliquia su 3 e l'Editto del prossimo Atto
// su 2. Le Reliquie sono permanenti (restano anche dopo l'Ascensione) e salgono fino al
// livello 5; arrivando al Prestigio 5 la scelta è tra 3 Reliquie Leggendarie.
// Gli Editti cambiano le regole di un solo Atto: un vantaggio forte e uno svantaggio.
//
// Tipi di effetto (somma di Reliquie + Editto, letti con gs.getLegendBonus(tipo)):
//   dish       % vincite sui piatti
//   chapter    % premi dei capitoli
//   storyDays  % giorni minimi degli Atti (negativo = meno giorni)
//   rankXp     % partite di rank guadagnate
//   npcXp      % XP guadagnati con NPC (Friggitora/Polpo/Marika) e Amici
//   bossCalm   % riduzione Sospetto del Capo della Serra (positivo = meno sospetto)
//   startCash  % soldi di partenza a ogni Prestigio (solo Reliquie)
//   crazy      vincite potenziate in più di Crazy Time
//   juve       % vincite Juve e Schedina
//   passiveCap punti in più sul tetto del bonus passivo
//   morale     % morale ogni mattina
//   ascPts     🪙 in più a ogni Ascensione
//   actPts     🪙 in più alla fine dell'Atto (solo Editti)

export const LEGEND_MIN_ASCENSION = 2; // v5.81.0: sbloccata già dal grado 🔱 II
export const RELIC_MAX_LEVEL = 5;
export const RELIC_REROLL_COST = 1;
export const RELIC_UPGRADE_COST = 2;
// v5.98.0 (Fase 4): dal grado VI le Reliquie comuni salgono fino al Lv.10 (i livelli oltre il 5 valgono metà e costano 3 🪙).
export const RELIC_LATE_MIN_ASCENSION = 6;
export const RELIC_LATE_MAX_LEVEL = 10;
export const RELIC_LATE_UPGRADE_COST = 3;
export function relicMaxLevel(ascensionLevel = 0) {
  return (ascensionLevel || 0) >= RELIC_LATE_MIN_ASCENSION ? RELIC_LATE_MAX_LEVEL : RELIC_MAX_LEVEL;
}
export function relicUpgradeCost(level = 1) {
  return level >= RELIC_MAX_LEVEL ? RELIC_LATE_UPGRADE_COST : RELIC_UPGRADE_COST;
}

export const LEGEND_EFFECT_LABELS = {
  dish: (v) => `${v > 0 ? '+' : ''}${v}% vincite sui piatti`,
  chapter: (v) => `${v > 0 ? '+' : ''}${v}% premi dei capitoli`,
  storyDays: (v) => `${v > 0 ? '+' : ''}${v}% giorni minimi degli Atti`,
  rankXp: (v) => `${v > 0 ? '+' : ''}${v}% partite di rank`,
  npcXp: (v) => `${v > 0 ? '+' : ''}${v}% XP con NPC e Amici`,
  bossCalm: (v) => `${v > 0 ? '-' : '+'}${Math.abs(v)}% Sospetto del Capo della Serra`,
  startCash: (v) => `${v > 0 ? '+' : ''}${v}% soldi di partenza a ogni Prestigio`,
  crazy: (v) => `${v > 0 ? '+' : ''}${v} vincite potenziate di Crazy Time`,
  juve: (v) => `${v > 0 ? '+' : ''}${v}% vincite Juve e Schedina`,
  passiveCap: (v) => `${v > 0 ? '+' : ''}${v}% tetto del bonus permanente`,
  morale: (v) => `${v > 0 ? '+' : ''}${v}% morale ogni mattina`,
  ascPts: (v) => `${v > 0 ? '+' : ''}${v} 🪙 a ogni Ascensione`,
  actPts: (v) => `${v > 0 ? '+' : ''}${v} 🪙 a fine Atto`,
  dudu: (v) => `${v > 0 ? '+' : ''}${v}% piante dei Dudu`,
};

/** Effetti per livello delle Reliquie comuni. */
export const RELICS = [
  { id: 'relic_fork', icon: '🍴', name: 'Forchetta del Nonno', perLevel: { dish: 8 } },
  { id: 'relic_scroll', icon: '📜', name: 'Pergamena di Camaiore', perLevel: { chapter: 15 } },
  { id: 'relic_hourglass', icon: '⏳', name: 'Clessidra di Viareggio', perLevel: { storyDays: -4 } },
  { id: 'relic_medal', icon: '🏅', name: 'Medaglia della Sala Giochi', perLevel: { rankXp: 10 } },
  { id: 'relic_briefcase', icon: '💼', name: 'Valigetta del Maffucci', perLevel: { npcXp: 15, startCash: 80 } },
  { id: 'relic_spoke', icon: '🎡', name: 'Raggio di Crazy Time', perLevel: { crazy: 1 } },
  { id: 'relic_scarf', icon: '🧣', name: 'Sciarpa Bianconera', perLevel: { juve: 15 } },
  { id: 'relic_cushion', icon: '🛋️', name: 'Cuscino del Divano', perLevel: { passiveCap: 15 } },
  { id: 'relic_coffee', icon: '☕', name: 'Caffè della Mamma', perLevel: { morale: 6, bossCalm: 8 } },
  { id: 'relic_coin', icon: '🪙', name: 'Moneta del Polpo', perLevel: { ascPts: 1 } },
];

/** Reliquie Leggendarie: si scelgono solo arrivando al Prestigio 5, una volta ciascuna. */
export const LEGENDARY_RELICS = [
  { id: 'legend_crown', icon: '👑', name: 'Corona dei Dieci Atti', effects: { dish: 30, chapter: 60 } },
  { id: 'legend_hourglass', icon: '🌌', name: 'Clessidra Eterna', effects: { storyDays: -20 } },
  { id: 'legend_trident', icon: '🔱', name: 'Tridente del Patron', effects: { ascPts: 3 } },
  { id: 'legend_destiny', icon: '🎰', name: 'Jackpot del Destino', effects: { crazy: 3, rankXp: 40 } },
  { id: 'legend_pan', icon: '🍳', name: 'Padella d’Oro Massiccio', effects: { dish: 50 } },
];

export const EDICTS = [
  { id: 'edict_hunger', icon: '🍝', name: 'Editto della Fame', effects: { dish: 60, rankXp: -30 } },
  { id: 'edict_rush', icon: '⚡', name: 'Editto Lampo', effects: { storyDays: -30, chapter: -40 } },
  { id: 'edict_wheel', icon: '🎡', name: 'Editto della Ruota', effects: { crazy: 3, dish: -20 } },
  { id: 'edict_juve', icon: '⚫', name: 'Editto Bianconero', effects: { juve: 100, storyDays: 15 } },
  { id: 'edict_training', icon: '🏋️', name: 'Editto dell’Allenamento', effects: { rankXp: 80, chapter: -30 } },
  { id: 'edict_treasure', icon: '💰', name: 'Editto del Tesoro', effects: { chapter: 120, storyDays: 20 } },
  { id: 'edict_mood', icon: '☀️', name: 'Editto del Buonumore', effects: { morale: 20, npcXp: 35, chapter: -20 } },
  { id: 'edict_patron', icon: '🪙', name: 'Editto del Patron', effects: { actPts: 2, storyDays: 20 } },
  { id: 'edict_challenge', icon: '💀', name: 'Editto della Sfida', effects: { actPts: 3, dish: -20, rankXp: -20 } },
];

/**
 * Reliquie Mitiche (v5.98.0): una per Epoca, arrivano da sole quando chiudi il grado di quell'Epoca
 * (VI Mare, VII Dudu, VIII Friggitora, IX Polpo, X Re). Livello unico, come le Leggendarie.
 */
export const MYTHIC_RELICS = [
  { id: 'myth_shell', icon: '🐚', name: 'Conchiglia della Darsena', epoch: 6, effects: { storyDays: -10, morale: 10 } },
  { id: 'myth_seed', icon: '🌱', name: 'Seme del Primo Dudu', epoch: 7, effects: { dudu: 20, bossCalm: 15 } },
  { id: 'myth_flame', icon: '🔥', name: 'Fiamma della Friggitora', epoch: 8, effects: { dish: 40 } },
  { id: 'myth_tentacle', icon: '🐙', name: 'Tentacolo d’Oro', epoch: 9, effects: { ascPts: 2, crazy: 1 } },
  { id: 'myth_sceptre', icon: '🔱', name: 'Scettro del Re della Serra', epoch: 10, effects: { chapter: 80, passiveCap: 30 } },
];

export function getRelicById(id) {
  return RELICS.find((r) => r.id === id) || LEGENDARY_RELICS.find((r) => r.id === id) || MYTHIC_RELICS.find((r) => r.id === id) || null;
}

export function isMythicRelic(id) {
  return MYTHIC_RELICS.some((r) => r.id === id);
}

/** Reliquie a livello unico (Leggendarie e Mitiche): non si potenziano. */
export function isLegendaryRelic(id) {
  return LEGENDARY_RELICS.some((r) => r.id === id) || isMythicRelic(id);
}

export function getEdictById(id) {
  return EDICTS.find((e) => e.id === id) || null;
}

/** Effetti di una Reliquia al livello dato. */
export function relicEffects(id, level = 1) {
  const r = getRelicById(id);
  if (!r) return {};
  if (r.effects) return { ...r.effects };
  const out = {};
  // v5.98.0: i livelli oltre il 5 valgono metà.
  const lv = Math.max(1, level);
  const eff = Math.min(lv, RELIC_MAX_LEVEL) + Math.max(0, lv - RELIC_MAX_LEVEL) * 0.5;
  for (const [k, v] of Object.entries(r.perLevel)) out[k] = Math.round(v * eff);
  return out;
}

export function describeEffects(effects = {}) {
  return Object.entries(effects)
    .filter(([, v]) => v)
    .map(([k, v]) => (LEGEND_EFFECT_LABELS[k] ? LEGEND_EFFECT_LABELS[k](v) : `${k} ${v}`));
}

/** Come describeEffects, ma dice anche se l'effetto aiuta (per i giorni conta il segno meno). */
export function describeEffectsTone(effects = {}) {
  return Object.entries(effects)
    .filter(([, v]) => v)
    .map(([k, v]) => ({
      text: LEGEND_EFFECT_LABELS[k] ? LEGEND_EFFECT_LABELS[k](v) : `${k} ${v}`,
      good: k === 'storyDays' ? v < 0 : v > 0,
    }));
}

function shuffle(list, random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Le 3 Reliquie da proporre. Le comuni al livello massimo non escono; le Leggendarie
 * (legendary = true) escono solo una volta ciascuna, poi si torna alle comuni.
 */
export function rollRelicOptions(owned = {}, { legendary = false, count = 3, random = Math.random, maxLevel = RELIC_MAX_LEVEL } = {}) {
  if (legendary) {
    const free = LEGENDARY_RELICS.filter((r) => !owned[r.id]);
    if (free.length) return shuffle(free, random).slice(0, count).map((r) => r.id);
  }
  let pool = RELICS.filter((r) => (owned[r.id] || 0) < maxLevel);
  if (!pool.length) pool = RELICS;
  return shuffle(pool, random).slice(0, count).map((r) => r.id);
}

/** I 2 Editti da proporre per il prossimo Atto (mai lo stesso di quello appena chiuso). */
export function rollEdictOptions(lastId = '', { count = 2, random = Math.random } = {}) {
  return shuffle(EDICTS.filter((e) => e.id !== lastId), random).slice(0, count).map((e) => e.id);
}

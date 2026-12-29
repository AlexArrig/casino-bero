// 🃏 Carte del Berò (v5.70.0): Espansioni, stelle, premi dei set e Bustine. Mescolato in GameState.
import { MAX_PRESTIGE } from './ExpansionCatalog.js';
import {
  CARD_SETS,
  CARD_PACKS,
  CARD_RARITIES,
  CARD_PACK_RULES,
  CARD_GOLD_SET_BONUS,
  CARD_MAX_STARS,
  CARD_STAR_COPIES,
  getCardSetById,
  cardSetUnlockAt,
  cardStars,
} from './CardCatalog.js';
import { formatNum } from './utils/MoneyFormat.js';

export function sanitizeCardSetsSeen(raw) {
  const ids = new Set(CARD_SETS.map((s) => s.id));
  const list = Array.isArray(raw) ? raw.filter((id) => ids.has(id)) : [];
  if (!list.includes('vita')) list.unshift('vita');
  return [...new Set(list)];
}

export const cardMethods = {
  /** Prestigi fatti in tutto: ogni Ascensione ne conta MAX_PRESTIGE. */
  getCardPrestigeTotal() {
    return (this.ascensionLevel || 0) * MAX_PRESTIGE + (this.prestigeStars || 0);
  },

  isCardSetUnlocked(setOrId) {
    const set = typeof setOrId === 'string' ? getCardSetById(setOrId) : setOrId;
    return Boolean(set) && this.getCardPrestigeTotal() >= cardSetUnlockAt(set);
  },

  getCardCopies(cardId) {
    return Math.max(0, Math.floor(this.cardCollection?.[cardId] || 0));
  },

  getCardSetStatus(setOrId) {
    const set = typeof setOrId === 'string' ? getCardSetById(setOrId) : setOrId;
    if (!set) return null;
    const total = set.cards.length;
    let owned = 0;
    let stars = 0;
    let maxed = 0;
    for (const card of set.cards) {
      const s = cardStars(this.getCardCopies(card.id));
      if (s > 0) owned += 1;
      stars += s;
      if (s >= CARD_MAX_STARS) maxed += 1;
    }
    const unlockAt = cardSetUnlockAt(set);
    return {
      set,
      unlocked: this.isCardSetUnlocked(set),
      unlockAt,
      prestigesLeft: Math.max(0, unlockAt - this.getCardPrestigeTotal()),
      owned,
      total,
      stars,
      maxStars: total * (set.noPacks ? 1 : CARD_MAX_STARS),
      complete: owned >= total,
      gold: !set.noPacks && maxed >= total,
      isNew: this.isCardSetUnlocked(set) && !(this.cardSetsSeen || []).includes(set.id),
    };
  },

  getCardSetsStatus() {
    return CARD_SETS.map((s) => this.getCardSetStatus(s));
  },

  /** Somma dei premi dei set completi per tipo (passive comprende i Set d'Oro). */
  getCardBonus(type) {
    let total = 0;
    for (const set of CARD_SETS) {
      const st = this.getCardSetStatus(set);
      if (!st.complete) continue;
      if (set.perk.type === type) total += set.perk.value;
      if (type === 'passive' && st.gold) total += CARD_GOLD_SET_BONUS;
    }
    return total;
  },

  getCardPackPrice(setId, packId) {
    const set = getCardSetById(setId);
    const pack = CARD_PACKS.find((p) => p.id === packId);
    if (!set || !pack || set.noPacks) return 0;
    const base = CARD_PACK_RULES.basePrice * Math.pow(CARD_PACK_RULES.growth, set.tier) * pack.priceMult;
    const polpoLv4 = this.getNpcLevel?.('polpo') >= 4 ? 10 : 0; // v5.72.0: Polpo Lv.4
    const discount = Math.min(50, this.getCardBonus('packDiscount') + polpoLv4) / 100;
    return Math.max(1, Math.round(this.getScaledPrice(base) * (1 - discount)));
  },

  /** Rimborso dei doppioni oltre ★★★, scalato come i prezzi. */
  getCardDuplicateRefund(rarity) {
    return Math.round(this.getScaledPrice(CARD_RARITIES[rarity]?.duplicateRefund || 0));
  },

  getNewCardSets() {
    return this.getCardSetsStatus().filter((s) => s.isNew);
  },

  markCardSetsSeen() {
    const before = (this.cardSetsSeen || []).length;
    for (const st of this.getCardSetsStatus()) {
      if (st.unlocked && !this.cardSetsSeen.includes(st.set.id)) this.cardSetsSeen.push(st.set.id);
    }
    if (this.cardSetsSeen.length !== before) {
      this._saveLocal();
      this._emit('stateChange');
    }
  },

  /** Dopo Prestigio/Ascensione: avviso delle Espansioni appena aperte. */
  _announceNewCardSets(totalBefore) {
    const now = this.getCardPrestigeTotal();
    for (const set of CARD_SETS) {
      const at = cardSetUnlockAt(set);
      if (at > totalBefore && at <= now) {
        this.notify(`🃏 Nuova Espansione di carte: ${set.icon} ${set.name}! Trovi le Bustine nell'app Carte.`, 'win');
      }
    }
  },

  openCardPack(packId, setId = 'vita') {
    const pack = CARD_PACKS.find((p) => p.id === packId);
    const set = getCardSetById(setId);
    if (!pack || !set || set.noPacks) return { ok: false, reason: 'Bustina non trovata' };
    if (!this.isCardSetUnlocked(set)) return { ok: false, reason: 'Espansione chiusa' };
    const price = this.getCardPackPrice(setId, packId);
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per ${pack.name} · ${set.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    const wasComplete = this.getCardSetStatus(set).complete;
    const wasGold = this.getCardSetStatus(set).gold;
    this.money -= price;

    const pickByRarity = (rarity) => {
      const pool = set.cards.filter((card) => card.rarity === rarity);
      return pool[Math.floor(Math.random() * pool.length)];
    };
    const rollRarity = (isVip, isFirst) => {
      const r = Math.random();
      if (isVip && isFirst) return r < 0.28 ? 'holo' : 'epic';
      if (isVip) {
        if (r < 0.14) return 'holo';
        if (r < 0.44) return 'epic';
        if (r < 0.82) return 'rare';
        return 'common';
      }
      if (r < 0.035) return 'holo';
      if (r < 0.14) return 'epic';
      if (r < 0.42) return 'rare';
      return 'common';
    };

    const pulled = [];
    let totalRefund = 0;
    let hasBigHit = false;
    const maxCopies = CARD_STAR_COPIES[CARD_STAR_COPIES.length - 1];
    for (let i = 0; i < CARD_PACK_RULES.cardsCount; i += 1) {
      const rarity = rollRarity(pack.guaranteedEpicOrBetter, i === 0);
      const card = pickByRarity(rarity);
      const prev = this.getCardCopies(card.id);
      this.cardCollection[card.id] = prev + 1;
      const isDuplicate = prev > 0;
      const starsBefore = cardStars(prev);
      const starsAfter = cardStars(prev + 1);
      const refund = prev >= maxCopies ? this.getCardDuplicateRefund(rarity) : 0;
      totalRefund += refund;
      if (rarity === 'holo' || rarity === 'epic') hasBigHit = true;
      if (!isDuplicate && set.npc) this.addNpcXp(set.npc, CARD_RARITIES[rarity].npcXp);
      pulled.push({ card: { ...card, set: set.id }, isDuplicate, refund, stars: starsAfter, starUp: isDuplicate && starsAfter > starsBefore, copies: prev + 1 });
    }
    if (totalRefund > 0) this.money += totalRefund;

    const st = this.getCardSetStatus(set);
    const completedNow = st.complete && !wasComplete;
    const goldNow = st.gold && !wasGold;
    if (completedNow) this.notify(`🏆 Espansione ${set.icon} ${set.name} completa! Premio attivo: ${set.perk.text}.`, 'win');
    if (goldNow) this.notify(`🌟 Set d'Oro: tutte le carte di ${set.name} a ★★★! +${CARD_GOLD_SET_BONUS}% fisso sulle vincite.`, 'win');

    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: totalRefund - price });
    this._emit('unlocksChanged');
    this._emit('sound', hasBigHit || completedNow ? 'jackpot' : 'win');
    if (hasBigHit || completedNow) this._emit('confetti');
    this._emit('stateChange');
    this._checkAchievements();
    return { ok: true, pulled, totalRefund, set: set.id, completedNow, goldNow };
  },
};

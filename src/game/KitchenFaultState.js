// 🔧 Cucina rotta, Sandro e Rubrica del telefono (v5.85.0): metodi mescolati in GameState.
// Lo stato sta in life.kitchen e life.phone (salvati con la Vita, conservati tra Prestigio e Ascensione).
import { formatNum } from './utils/MoneyFormat.js';
import { FRIENDS, getFriendById, friendDisplayName } from './FriendsCatalog.js';
import { KITCHEN_FAULT, FRIEND_CALL } from './KitchenFaultCatalog.js';

export function createDefaultKitchen() {
  return { broken: false, reason: '', since: 0, calls: 0, lastCallAt: null, arriveAt: null, lastFix: 0, fixes: 0, told: false };
}

export function sanitizeKitchen(raw) {
  const def = createDefaultKitchen();
  if (!raw || typeof raw !== 'object') return def;
  const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const orNull = (v) => (v === null || v === undefined || !Number.isFinite(Number(v)) ? null : Number(v));
  return {
    broken: Boolean(raw.broken),
    reason: typeof raw.reason === 'string' ? raw.reason.slice(0, 160) : '',
    since: Math.max(0, Math.round(num(raw.since))),
    calls: Math.max(0, Math.min(KITCHEN_FAULT.callsToArrive, Math.round(num(raw.calls)))),
    lastCallAt: orNull(raw.lastCallAt),
    arriveAt: orNull(raw.arriveAt),
    lastFix: Math.max(0, Math.round(num(raw.lastFix))),
    fixes: Math.max(0, Math.round(num(raw.fixes))),
    told: Boolean(raw.told),
  };
}

export function sanitizePhone(raw) {
  const calls = raw && typeof raw.calls === 'object' && raw.calls ? { ...raw.calls } : {};
  return { calls };
}

export const kitchenFaultMethods = {
  _kitchenState() {
    if (!this.life) return createDefaultKitchen();
    if (!this.life.kitchen) this.life.kitchen = createDefaultKitchen();
    return this.life.kitchen;
  },

  /** Minuti assoluti di gioco (giorno × 1440 + ora), per contare il tempo tra le chiamate. */
  _absMinutes() {
    return (this.dayNumber || 1) * 1440 + (this.currentMinutes || 0);
  },

  isKitchenBroken() {
    return Boolean(this.life?.kitchen?.broken);
  },

  /** Il Sandro è in Cucina pronto a riparare (dopo la terza chiamata). */
  isSandroRepairHere() {
    const k = this.life?.kitchen;
    if (!k?.broken || k.arriveAt === null || k.arriveAt === undefined) return false;
    if (this.atMaffucci) return false;
    return this._absMinutes() >= k.arriveAt;
  },

  getKitchenRepairPrice() {
    return this.getScaledPrice(KITCHEN_FAULT.repairBase);
  },

  getKitchenFaultStatus() {
    const k = this._kitchenState();
    const now = this._absMinutes();
    const here = this.isSandroRepairHere();
    const arriving = k.broken && k.arriveAt !== null && !here;
    const sinceCall = k.lastCallAt === null ? Infinity : now - k.lastCallAt;
    return {
      broken: k.broken,
      reason: k.reason,
      calls: k.calls,
      needed: KITCHEN_FAULT.callsToArrive,
      here,
      arriving,
      waitMin: Number.isFinite(sinceCall) ? Math.max(0, KITCHEN_FAULT.callGapMin - sinceCall) : 0,
      price: this.getKitchenRepairPrice(),
      days: k.broken ? Math.max(1, (this.dayNumber || 1) - k.since + 1) : 0,
    };
  },

  /** Nuovo giorno: forse si rompe la cucina; se il Sandro era venuto e non l'hai pagato, se n'è andato. */
  _kitchenNewDay() {
    const k = this._kitchenState();
    if (k.broken) {
      if (k.arriveAt !== null) {
        // era arrivato ieri (o stava arrivando): se n'è andato senza essere pagato, basta richiamarlo una volta
        k.arriveAt = null;
        k.calls = KITCHEN_FAULT.callsToArrive - 1;
        k.lastCallAt = null;
        this.notify(KITCHEN_FAULT.leftUnpaid, 'info');
      }
      return;
    }
    const day = this.dayNumber || 1;
    if (day < KITCHEN_FAULT.minDay) return;
    if (k.lastFix && day - k.lastFix < KITCHEN_FAULT.gapDays) return;
    if (this.isGuideActive?.() || this.isMomAway?.()) return;
    const chance = this._mealGuessQuestActive?.() ? KITCHEN_FAULT.questChance : KITCHEN_FAULT.chance;
    if (Math.random() >= chance) return;
    const reasons = KITCHEN_FAULT.reasons;
    Object.assign(k, {
      broken: true,
      reason: reasons[Math.floor(Math.random() * reasons.length)],
      since: day,
      calls: 0,
      lastCallAt: null,
      arriveAt: null,
      told: false,
    });
    this._lifeEvent?.({
      kind: 'kitchenFault',
      icon: '🔧',
      title: 'Si è rotta la cucina della Friggitora!',
      text: `${k.reason} Finché non arriva il Sandro (il Riparatore di Elettrodomestici) non si cucina: niente piatti da indovinare, solo asporto. Chiamalo dalla 📞 Rubrica del telefono… e preparati a insistere.`,
    });
    this.notify('🔧 Cucina della Friggitora rotta! Chiama il Sandro dalla 📞 Rubrica del telefono. Intanto solo asporto.', 'error');
  },

  /** 🧪 Dev: rompe o aggiusta la cucina subito (le chiamate al Sandro ripartono da 0). */
  devSetKitchenBroken(on) {
    const k = this._kitchenState();
    if (on) Object.assign(k, { broken: true, reason: KITCHEN_FAULT.reasons[0], since: this.dayNumber || 1, calls: 0, lastCallAt: null, arriveAt: null, told: false });
    else Object.assign(k, { broken: false, reason: '', calls: 0, lastCallAt: null, arriveAt: null, told: false });
    this._saveLocal();
    this._emit('stateChange');
    this.notify(on ? '🔧 Cucina rotta (Dev): chiama il Sandro dalla 📞 Rubrica.' : '✅ Cucina aggiustata (Dev).', 'info');
  },

  /** Chi c'è in Rubrica: il Sandro sempre (il numero è sul frigo), gli altri amici dopo averli conosciuti. */
  getPhoneContacts() {
    const day = this.dayNumber || 1;
    const calls = this.life?.phone?.calls || {};
    const fault = this.getKitchenFaultStatus();
    return FRIENDS.filter((f) => f.id === 'sandro' || (this.getFriendLevel?.(f.id) || 0) > 0)
      .map((f) => ({
        id: f.id,
        name: friendDisplayName(f),
        icon: f.icon,
        role: f.role,
        level: this.getFriendLevel?.(f.id) || 0,
        calledToday: f.id !== 'sandro' && calls[f.id] === day,
        urgent: f.id === 'sandro' && fault.broken && !fault.here && !fault.arriving,
      }))
      .sort((a, b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || (a.id === 'sandro' ? -1 : b.id === 'sandro' ? 1 : 0) || b.level - a.level);
  },

  /** 📞 Chiama un NPC dalla Rubrica. */
  callNpc(id) {
    const f = getFriendById(id);
    if (!f) return { ok: false, message: 'Numero inesistente.' };
    if (this.isJuventusMatchActive?.()) return this.notifyJuveBlock();
    if (this.atMaffucci) return { ok: false, message: '📵 Al Maffucci non c’è campo!' };
    if (id === 'sandro') return this._callSandro();
    if ((this.getFriendLevel?.(id) || 0) <= 0) return { ok: false, message: 'Non hai ancora il suo numero.' };
    if (!this.life.phone) this.life.phone = { calls: {} };
    const day = this.dayNumber || 1;
    const name = friendDisplayName(f);
    if (this.life.phone.calls[id] === day) {
      return { ok: false, message: `📞 Hai già sentito ${name} oggi.` };
    }
    this.life.phone.calls[id] = day;
    const replies = FRIEND_CALL.replies;
    const reply = replies[(day + id.length) % replies.length];
    this.advanceClock?.(FRIEND_CALL.minutes);
    this.addFriendXp?.(id, FRIEND_CALL.xp);
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, id, name, reply, xp: FRIEND_CALL.xp };
  },

  _callSandro() {
    const k = this._kitchenState();
    const say = (reply, extra = {}) => ({ ok: true, id: 'sandro', name: 'Sandro', reply, ...extra });
    const mins = this.currentMinutes || 0;
    if (mins < KITCHEN_FAULT.answerFrom || mins >= KITCHEN_FAULT.answerTo) {
      return { ok: false, message: KITCHEN_FAULT.noAnswer };
    }
    this.advanceClock?.(KITCHEN_FAULT.callMinutes);
    this._emit('sound', 'whatsapp');
    let res;
    if (!k.broken) res = say(KITCHEN_FAULT.allGood);
    else if (this.isSandroRepairHere()) res = say(KITCHEN_FAULT.alreadyHere);
    else if (k.arriveAt !== null) res = say(KITCHEN_FAULT.onTheWay);
    else {
      const now = this._absMinutes();
      if (k.lastCallAt !== null && now - k.lastCallAt < KITCHEN_FAULT.callGapMin) {
        const t = KITCHEN_FAULT.tooSoon;
        res = say(t[k.calls % t.length], { tooSoon: true });
      } else {
        k.calls = Math.min(KITCHEN_FAULT.callsToArrive, k.calls + 1);
        k.lastCallAt = now;
        const reply = KITCHEN_FAULT.replies[Math.min(k.calls, KITCHEN_FAULT.replies.length) - 1];
        if (k.calls >= KITCHEN_FAULT.callsToArrive) {
          k.arriveAt = now + KITCHEN_FAULT.arriveAfterMin;
          k.told = false;
        }
        res = say(reply, { counted: true, calls: k.calls, coming: k.arriveAt !== null });
      }
    }
    this._saveLocal();
    this._emit('stateChange');
    return res;
  },

  /** Avviso quando il Sandro arriva davvero (chiamato da checkFriendArrival / stateChange). */
  checkSandroArrival() {
    const k = this.life?.kitchen;
    if (!k?.broken || k.told || !this.isSandroRepairHere()) return false;
    k.told = true;
    this._emit('sound', 'whatsapp');
    this.notify(KITCHEN_FAULT.arrived, 'win');
    this._saveLocal();
    return true;
  },

  /** Paga il Sandro e la cucina torna a funzionare. */
  paySandroRepair() {
    const k = this._kitchenState();
    if (!k.broken) return { ok: false, message: 'La cucina funziona già!' };
    if (!this.isSandroRepairHere()) return { ok: false, message: 'Il Sandro non è ancora arrivato.' };
    const price = this.getKitchenRepairPrice();
    if (!this.canAfford(price)) {
      this.notify(`🔧 Servono ${formatNum(price)} € per pagare il Sandro.`, 'error');
      return { ok: false, poor: true, message: KITCHEN_FAULT.poorLine };
    }
    this.money -= price;
    this.recordLedger?.('friends', { spent: price, won: 0, play: false });
    Object.assign(k, { broken: false, reason: '', calls: 0, lastCallAt: null, arriveAt: null, told: false, lastFix: this.dayNumber || 1, fixes: (k.fixes || 0) + 1 });
    this.advanceClock?.(KITCHEN_FAULT.repairMinutes);
    this.addFriendXp?.('sandro', KITCHEN_FAULT.repairXp);
    this._emit('sound', 'missionPassed');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('stateChange');
    this.notify(`🔧 Il Sandro ha riparato la cucina (-${formatNum(price)} €)! La Friggitora torna ai fornelli.`, 'win');
    return { ok: true, price, message: KITCHEN_FAULT.doneLine };
  },
};

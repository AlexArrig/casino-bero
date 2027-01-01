import { formatNum } from './utils/MoneyFormat.js';
import { FRIENDS, FRIEND_VISIT, FRIEND_LEVELS, FRIEND_TITLES, FRIEND_TRADE, SONIA_VEGAN_MENU, getFriendById, friendCardIds } from './FriendsCatalog.js';
import { CARD_SETS, CARD_RARITIES } from './CardCatalog.js';
import { AVATAR_ITEMS, avatarKey } from './AvatarCatalog.js';
import { POWERUPS, KONG_STRONG, CONSOLES, RL_GOLD_INDEX } from './ShopCatalog.js';
import { createDefaultKitchen, sanitizeKitchen, sanitizePhone } from './KitchenFaultState.js';
import { createDefaultTvQuiz, sanitizeTvQuiz } from './TvQuizState.js';
import {
  CAPO_SLIP,
  ELEVATOR_PUNCH,
  RLCS_RL2,
  KING_BED,
  JUVE_CLUB,
  JUVE_TACTICS,
  JUVE_SIGNINGS,
  JUVE_STADIUM,
  JUVE_BASE_PROBS,
  JUVE_QUEST_WIN_SHIFT,
  juveRoleFor,
  DRIVING_SIM,
  RACE_TRACKS,
  SHOOTER,
  SHOOTER_WEAPONS,
  getShooterWeapon,
  LIFE_GAMES_OPEN,
} from './LifeCatalog.js';

// === LA VITA DEL CAPO (v5.59.0) ===
// Metodi aggiunti a GameState (Object.assign sul prototype in fondo a GameState.js): eventi del
// Capo (RL2, carte di plastica, ascensore), visite degli amici, Letto King, Juventus da dirigere,
// Simulatore di Guida e Commando Versilia. Lo stato sta in `this.life`, salvato e conservato tra
// Prestigio e Ascensione.

const round20 = (x) => Math.round(x * 20) / 20;

export function createDefaultLife() {
  return {
    rl2: { invited: false, week: null, champion: 0, best: 0 },
    kingBed: false,
    friends: { visit: null, met: {}, last: null, xp: {}, rewarded: {}, drinks: {}, trade: null, daySpawned: 0, lastSlot: -1, spawnDay: 1, valerioPending: null, tommasoSofaDays: 0, tommasoInteractedDay: 0, flankerNextPec: false },
    statue: 0,
    kitchen: createDefaultKitchen(), // v5.85.0: cucina rotta e Sandro
    phone: { calls: {} }, // v5.85.0: Rubrica (ultima chiamata agli amici)
    tvQuiz: createDefaultTvQuiz(), // v5.88.0: quiz della sera in TV
    juve: {
      started: false,
      stake: 0,
      tactic: 'bal',
      signings: [],
      signWeek: null,
      stadium: 0,
      season: 1,
      played: 0,
      points: 0,
      wins: 0,
      draws: 0,
      losses: 0,
      scudetti: 0,
      weekWins: 0,
      lastWeek: null,
      lastDividend: 0,
    },
    sim: { owned: false, races: 0, wins: 0, best: {}, paidDay: null, paid: 0 },
    shooter: { weapons: ['pistol'], equipped: 'pistol', matches: 0, kills: 0, bestWave: 0, paidDay: null, paid: 0 },
  };
}

export const lifeMethods = {
  _sanitizeLife(raw) {
    const def = createDefaultLife();
    if (!raw || typeof raw !== 'object') return def;
    const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
    const rl2 = { ...def.rl2, ...(raw.rl2 || {}) };
    const juve = { ...def.juve, ...(raw.juve || {}) };
    juve.stake = Math.max(0, Math.min(100, num(juve.stake)));
    juve.signings = Array.isArray(juve.signings) ? juve.signings.filter((id) => JUVE_SIGNINGS.some((s) => s.id === id)) : [];
    juve.stadium = Math.max(0, Math.min(JUVE_STADIUM.length, Math.round(num(juve.stadium))));
    if (!JUVE_TACTICS.some((t) => t.id === juve.tactic)) juve.tactic = 'bal';
    const sim = { ...def.sim, ...(raw.sim || {}) };
    sim.best = sim.best && typeof sim.best === 'object' ? { ...sim.best } : {};
    const shooter = { ...def.shooter, ...(raw.shooter || {}) };
    shooter.weapons = Array.isArray(shooter.weapons) ? [...new Set(['pistol', ...shooter.weapons])].filter((id) => SHOOTER_WEAPONS.some((w) => w.id === id)) : ['pistol'];
    if (!shooter.weapons.includes(shooter.equipped)) shooter.equipped = 'pistol';
    const friends = { ...def.friends, ...(raw.friends || {}) };
    friends.met = friends.met && typeof friends.met === 'object' ? { ...friends.met } : {};
    // v5.72.0: livelli degli amici. Salvataggi vecchi: visite × 45 XP (10 visite = Lv.5), carte date al caricamento.
    if (!friends.xp || typeof friends.xp !== 'object') {
      friends.xp = {};
      for (const [id, v] of Object.entries(friends.met)) friends.xp[id] = Math.round(num(v) * FRIEND_LEVELS.oldVisitXp);
    } else friends.xp = { ...friends.xp };
    friends.rewarded = friends.rewarded && typeof friends.rewarded === 'object' ? { ...friends.rewarded } : {};
    friends.drinks = friends.drinks && typeof friends.drinks === 'object' ? { ...friends.drinks } : {};
    friends.trade = friends.trade && typeof friends.trade === 'object' ? { ...friends.trade } : null;
    friends.daySpawned = Math.max(0, Math.round(num(friends.daySpawned)));
    friends.lastSlot = Number.isFinite(Number(friends.lastSlot)) ? Math.round(Number(friends.lastSlot)) : -1;
    friends.spawnDay = Math.max(1, Math.round(num(friends.spawnDay, 1)));
    friends.valerioPending = friends.valerioPending && typeof friends.valerioPending === 'object' ? { ...friends.valerioPending } : null;
    friends.tommasoSofaDays = Math.max(0, Math.round(num(friends.tommasoSofaDays)));
    friends.tommasoInteractedDay = Math.max(0, Math.round(num(friends.tommasoInteractedDay)));
    friends.flankerNextPec = Boolean(friends.flankerNextPec);
    return { ...def, rl2, kingBed: Boolean(raw.kingBed), friends, statue: num(raw.statue), kitchen: sanitizeKitchen(raw.kitchen), phone: sanitizePhone(raw.phone), tvQuiz: sanitizeTvQuiz(raw.tvQuiz), juve, sim, shooter };
  },

  /** Ogni nuovo giorno: azzera gli spawn amici (ora avvengono ogni 15m tra 12:00 e 20:00), decrementa Tommaso sul divano, scambi e dividendi Juve. */
  _lifeNewDay() {
    if (!this.life) this.life = createDefaultLife();
    const f = this._friendsState();
    f.visit = null;
    f.daySpawned = 0;
    f.lastSlot = -1;
    f.spawnDay = this.dayNumber;
    f.valerioPending = null;
    if ((f.tommasoSofaDays || 0) > 0) {
      f.tommasoSofaDays = Math.max(0, f.tommasoSofaDays - 1);
    }
    this._rollFriendTrade();
    this._juvePayDividends();
    this._kitchenNewDay?.(); // v5.85.0: forse si rompe la cucina
  },

  _lifeEvent(payload) {
    const deja = payload?.kind ? this.dejaLine?.(payload.kind) : ''; // 🧠 il mondo si ricorda (v6.12.0)
    if (deja && payload.text) payload = { ...payload, text: `${payload.text} 💭 ${deja}` };
    this._emit('lifeEvent', payload);
  },

  /** Infortunio che parte adesso (scivolata, pugno all'ascensore). */
  _applyLifeInjury(days) {
    this.leaveType = 'injury';
    this.leaveDaysLeft = Math.max(this.leaveDaysLeft || 0, this._questLeaveDays?.(days, 'injury') ?? days); // v5.108.2
    this.totalDaysOff = (this.totalDaysOff || 0) + 1;
    this.trackStory?.('serraOff');
    this._emit('sound', 'inps');
  },

  // ================= RL2 =================
  /** Diventato Capo: arriva il codice beta di Rocket League 2 (una volta sola). */
  _maybeRl2Invite() {
    if (!this.life || this.life.rl2.invited || !this.isCapoActive?.()) return false;
    this.life.rl2.invited = true;
    const code = `RL2-${String(this.dayNumber * 7919 % 9000 + 1000)}-BERO`;
    this.life.rl2.code = code;
    this._lifeEvent({
      kind: 'rl2',
      icon: '🚀',
      title: 'Codice beta di Rocket League 2!',
      text: `Ti arriva una mail: sei tra i primi a provare Rocket League 2 (codice ${code}). E non è tutto: sei invitato ai primissimi RLCS su RL2! Il torneo si gioca dal PC, una volta a settimana.`,
    });
    this.notify('🚀 Codice beta di Rocket League 2 + invito agli RLCS! Apri il PC.', 'win');
    this._saveLocal();
    return true;
  },

  getRlcsStatus() {
    const r = this.life?.rl2;
    if (!r?.invited) return null;
    const week = this.getWeekNumber();
    const rank = Math.max(0, (this.rocketLeague?.rankIndex || 0) - RL_GOLD_INDEX); // da Gold I come prima della v5.108.0
    const winChance = Math.min(RLCS_RL2.maxWin, RLCS_RL2.baseWin + rank * RLCS_RL2.perRank);
    return {
      code: r.code,
      ready: r.week !== week && !this.isSleepyTime() && this.dayPhase !== 'MORNING',
      doneThisWeek: r.week === week,
      champion: r.champion || 0,
      best: r.best || 0,
      winChance,
      prizes: RLCS_RL2.rounds.map((x) => ({ ...x, prize: this.getScaledPrice(x.prize) })),
    };
  },

  playRlcs() {
    const st = this.getRlcsStatus();
    if (!st?.ready) return { ok: false, message: st?.doneThisWeek ? 'Gli RLCS di questa settimana li hai già giocati.' : 'Gli RLCS si giocano dal pomeriggio, non a notte fonda.' };
    const r = this.life.rl2;
    r.week = this.getWeekNumber();
    const rounds = [];
    let prize = 0;
    for (const round of RLCS_RL2.rounds) {
      const won = Math.random() < st.winChance;
      const goals = won ? [1 + Math.floor(Math.random() * 4), 0] : [0, 1 + Math.floor(Math.random() * 3)];
      if (won) goals[1] = Math.floor(Math.random() * goals[0]);
      else goals[0] = Math.floor(Math.random() * goals[1]);
      rounds.push({ name: round.name, won, score: `${goals[0]}-${goals[1]}` });
      if (!won) break;
      prize += this.getScaledPrice(round.prize);
    }
    const reached = rounds.filter((x) => x.won).length;
    const champion = reached === RLCS_RL2.rounds.length;
    r.best = Math.max(r.best || 0, reached);
    if (champion) r.champion = (r.champion || 0) + 1;
    this._checkAchievements?.();
    if (prize > 0) {
      this.money += prize;
      this.totalWon += prize;
      this.recordLedger('console', { spent: 0, won: prize, play: false });
    }
    this.advanceClock(RLCS_RL2.minutes);
    this.recordActivityCategory?.('pc');
    this._emit('sound', champion ? 'jackpot' : prize > 0 ? 'win' : 'loss');
    if (champion) this._emit('confetti');
    this._emit('chipsChange', { chips: this.money, delta: prize });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, rounds, prize, champion };
  },

  // ================= Carte di plastica e ascensore =================
  /** In ufficio da Capo: a volte si scivola sulle carte dei fiori. Vero = è successo. */
  _rollCapoSlip() {
    if (Math.random() >= CAPO_SLIP.chance) return false;
    const out = this.applyWorkShiftOutcome('injury', 0, 'bus');
    const slipDays = this._questLeaveDays?.(CAPO_SLIP.days, 'injury') ?? CAPO_SLIP.days; // v5.108.2
    this.leaveDaysLeft = slipDays;
    if (this.todayFlags.morningOutcome) {
      this.todayFlags.morningOutcome.title = `🌸 SCIVOLATO SULLE CARTE DEI FIORI! (${slipDays} GIORN${slipDays === 1 ? 'O' : 'I'} A CASA)`;
      this.todayFlags.morningOutcome.description =
        'Entri in serra da Capo, metti il piede su una carta di plastica dei gerani e fai un volo da cartone animato. I Dudu applaudono. Infortunio: il Consiglio non può dirti niente, i Dudu lavorano anche senza di te.';
    }
    this._saveLocal();
    return out;
  },

  /** L'ascensore degli uffici (su/giù). Restituisce { ok, punched }. */
  useMaffucciElevator(goingUp) {
    if (!this.atMaffucci) return { ok: false };
    let punched = false;
    // v5.121.1: niente pugno mentre una missione chiede di salire all'Attico
    if (goingUp && !this.leaveType && !this.questNeeds?.('emp_attic', 'emp_plancia') && Math.random() < ELEVATOR_PUNCH.chance) {
      punched = true;
      this._applyLifeInjury(ELEVATOR_PUNCH.days);
      this._lifeEvent({
        kind: 'punch',
        icon: '🤕',
        title: 'Pugno all’ascensore!',
        text: `Le porte si chiudono, la musichetta parte e ti ricordi che sei in ufficio. Tiri un pugno alla parete di metallo: mano rotta. ${this.leaveDaysLeft === ELEVATOR_PUNCH.days ? `${ELEVATOR_PUNCH.days} giorni di infortunio (3 settimane)` : `${this.leaveDaysLeft} giorni di infortunio`}: i Dudu tengono in piedi la serra, tu tieni la mano nel gesso.`,
      });
      this.notify(`🤕 Mano rotta contro l’ascensore: ${this.leaveDaysLeft} giorni di infortunio!`, 'error');
    }
    this.advanceClock(2);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, punched, up: goingUp };
  },

  /** La statua della Friggitora al piano di sopra (easter egg). */
  visitFriggitoraStatue() {
    this.life.statue = (this.life.statue || 0) + 1;
    const first = this.life.statue === 1;
    if (first) {
      const gift = this.getScaledPrice(150);
      this.money += gift;
      this.totalWon += gift;
      this.todayFlags.dailyBonusPct += 5;
      this._emit('chipsChange', { chips: this.money, delta: gift });
      this._emit('sound', 'jackpot');
      this._lifeEvent({
        kind: 'statue',
        icon: '🗿',
        title: 'La Friggitora d’oro',
        text: `Al piano di sopra, in una stanza che nessuno usa, c’è una statua dorata della Friggitora con la padella alzata. Sotto c’è una targa: “A chi ha sfamato la serra”. Ai suoi piedi trovi ${formatNum(gift)} € in una busta e ti senti più forte (+5% oggi).`,
      });
    } else {
      const lines = ['La Friggitora d’oro ti guarda severa: hai mangiato?', 'Le lucidi la padella con la manica.', 'Ti sembra quasi di sentire odore di fritto.', 'Le dici “ciao mamma” e nessuno ti sente. Per fortuna.'];
      this.notify(`🗿 ${lines[this.life.statue % lines.length]}`, 'info');
    }
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, first };
  },

  // ================= Amici (v5.72.0: livelli, carte, scambi) =================
  _friendsState() {
    if (!this.life) this.life = createDefaultLife();
    const f = this.life.friends;
    for (const k of ['met', 'xp', 'rewarded', 'drinks']) if (!f[k] || typeof f[k] !== 'object') f[k] = {};
    return f;
  },

  _pickFriendForSpawn() {
    const f = this._friendsState();
    const pool = FRIENDS.filter((x) => x.id !== f.last);
    // v5.80.2: priorità forte ai non scoperti (peso 12); tra gli scoperti più probabilità ai livelli bassi (Lv.1=5 .. Lv.5=1).
    const weights = pool.map((x) => {
      const lv = this.getFriendLevel(x.id);
      if (lv <= 0) return 12;
      return Math.max(1, 6 - lv);
    });
    let r = Math.random() * weights.reduce((a, b) => a + b, 0);
    let friend = pool[pool.length - 1];
    for (let i = 0; i < pool.length; i += 1) {
      r -= weights[i];
      if (r <= 0) {
        friend = pool[i];
        break;
      }
    }
    const scene = friend.scenes[Math.floor(Math.random() * friend.scenes.length)];
    return { friend, scene };
  },

  /**
   * v5.77.0: spawn degli NPC amici ogni 15 minuti dalle 12:00 alle 20:00 (max 2 al giorno, media ~0,75/g).
   * Se spawna Valerio (forcedSleep), obbliga subito il Berò ad andare a letto qualunque cosa stia facendo.
   */
  tickFriendSpawns(prevMinutes = null, nowMinutes = this.currentMinutes) {
    const f = this._friendsState();
    if (f.spawnDay !== this.dayNumber) {
      f.spawnDay = this.dayNumber;
      f.daySpawned = 0;
      f.lastSlot = -1;
      f.valerioPending = null;
      if (f.visit && f.visit.day !== this.dayNumber) f.visit = null;
    }
    if (this.dayPhase === 'MORNING' || nowMinutes < FRIEND_VISIT.fromMin) return null;
    const clamped = Math.min(nowMinutes, FRIEND_VISIT.toMin);
    const curSlot = Math.floor((clamped - FRIEND_VISIT.fromMin) / FRIEND_VISIT.stepMin);
    if (curSlot < 0) return null;

    const blocked =
      Boolean(this.atMaffucci) ||
      Boolean(this.isGuideActive?.()) ||
      Boolean(this.isJuventusMatchActive?.()) ||
      Boolean(this.inpsAlert?.active) ||
      Boolean(this.dadAlert?.active) ||
      Boolean(this.capoInspectorAlert?.active) ||
      Boolean(f.valerioPending && f.valerioPending.day === this.dayNumber);

    if (blocked) {
      if (curSlot > f.lastSlot) f.lastSlot = curSlot;
      return null;
    }

    let startSlot;
    if (f.lastSlot < 0) {
      startSlot = prevMinutes != null && prevMinutes < FRIEND_VISIT.fromMin ? 0 : curSlot;
    } else {
      startSlot = f.lastSlot + 1;
    }
    if (startSlot > curSlot) return null;

    const maxPerDay = FRIEND_VISIT.maxPerDay || 2;
    for (let slot = startSlot; slot <= curSlot; slot += 1) {
      f.lastSlot = slot;
      if (f.daySpawned >= maxPerDay) break;
      const slotMin = FRIEND_VISIT.fromMin + slot * FRIEND_VISIT.stepMin;
      const hasActive =
        f.visit &&
        f.visit.day === this.dayNumber &&
        f.visit.id &&
        !f.visit.done &&
        slotMin < f.visit.at + FRIEND_VISIT.stayMin;
      if (hasActive) continue;
      // v5.106.0: con la Prova degli Amici gli amici passano più spesso.
      const slotChance = FRIEND_VISIT.slotChance * (this.questNeeds?.('asc_friendXp') ? FRIEND_VISIT.questBoost || 1 : 1);
      if (Math.random() >= slotChance) continue;

      const { friend, scene } = this._pickFriendForSpawn();
      f.daySpawned += 1;
      f.last = friend.id;

      if (friend.forcedSleep) {
        const before = this.getFriendProgress(friend.id);
        const levelBefore = before.level;
        f.met[friend.id] = (f.met[friend.id] || 0) + 1;
        let gift = null;
        if (levelBefore >= 4) {
          const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
          this.inventory[pu.id] = (this.inventory[pu.id] || 0) + 1;
          gift = { title: 'Regalo da amico stretto', text: `${friend.name} ti lascia ${pu.icon} ${pu.name}.`, cash: 0, morale: 0 };
        }
        this.addFriendXp(friend.id, FRIEND_LEVELS.visitXp);
        const after = this.getFriendProgress(friend.id);
        f.visit = { day: this.dayNumber, id: friend.id, scene: scene.id, at: nowMinutes, done: true, told: true };
        f.valerioPending = {
          day: this.dayNumber,
          friendId: friend.id,
          sceneId: scene.id,
          text: scene.text,
          before,
          after,
          xp: FRIEND_LEVELS.visitXp,
          met: levelBefore === 0,
          gift,
        };
        this._saveLocal();
        const payload = this.getPendingValerioSleep();
        queueMicrotask(() => this._emit('valerioForcedSleep', payload));
        return { friend, scene, forcedSleep: true };
      }

      f.visit = { day: this.dayNumber, id: friend.id, scene: scene.id, at: nowMinutes, done: false, told: false };
      this._saveLocal();
      return { friend, scene, forcedSleep: false };
    }
    return null;
  },

  getPendingValerioSleep() {
    const p = this.life?.friends?.valerioPending;
    if (!p || p.day !== this.dayNumber) return null;
    const friend = getFriendById(p.friendId);
    if (!friend) return null;
    return { ...p, friend };
  },

  clearValerioForcedSleep() {
    const f = this._friendsState();
    f.valerioPending = null;
    this._saveLocal();
  },

  /** Amico in casa adesso? Restituisce { friend, scene } o null. */
  getFriendVisit() {
    const v = this.life?.friends?.visit;
    if (!v || !v.id || v.done || v.day !== this.dayNumber) return null;
    if (this.dayPhase === 'MORNING' || this.atMaffucci) return null;
    if (this.currentMinutes < v.at || this.currentMinutes >= v.at + FRIEND_VISIT.stayMin) return null;
    const friend = getFriendById(v.id);
    const scene = friend?.scenes.find((s) => s.id === v.scene);
    if (!friend || !scene) return null;
    return { friend, scene, leavesAt: v.at + FRIEND_VISIT.stayMin };
  },

  /** v5.79.0: contenitore effetti giornalieri degli amici (azzerato ogni mattina con todayFlags). */
  _friendFx() {
    if (!this.todayFlags) return {};
    if (!this.todayFlags.friendFx || typeof this.todayFlags.friendFx !== 'object') this.todayFlags.friendFx = {};
    return this.todayFlags.friendFx;
  },

  isFriendInHouse(id) {
    return this.getFriendVisit()?.friend?.id === id;
  },

  isSoniaInHouse() {
    return this.isFriendInHouse('sonia');
  },

  isCoccoInHouse() {
    return this.isFriendInHouse('alessio');
  },

  isTommasoOnSofa() {
    return Boolean(
      (this.life?.friends?.tommasoSofaDays || 0) > 0 &&
        !this.atMaffucci &&
        this.dayPhase !== 'MORNING' &&
        !this.isFriendInHouse('tommaso')
    );
  },

  getTommasoSofaStatus() {
    const f = this.life?.friends;
    const daysLeft = Math.max(0, f?.tommasoSofaDays || 0);
    return {
      active: this.isTommasoOnSofa(),
      daysLeft,
      chilledToday: f?.tommasoInteractedDay === this.dayNumber,
    };
  },

  interactTommasoSofa(mode = 'kick') {
    if (!this.isTommasoOnSofa()) return { ok: false, message: 'Tommaso non è sul divano.' };
    const f = this._friendsState();
    if (mode === 'kick') {
      f.tommasoSofaDays = 0;
      this.addFriendXp('tommaso', 10);
      this._emit('sound', 'click');
      this._saveLocal();
      this._emit('stateChange');
      this.notify('🛋️ Hai mandato via Tommaso dal divano! «Vabbè, allora vado a non fare niente altrove…»', 'info');
      return { ok: true, mode: 'kick' };
    }
    if (f.tommasoInteractedDay === this.dayNumber) {
      return { ok: false, message: 'Hai già fatto niente con Tommaso oggi! Puoi solo mandarlo via.' };
    }
    f.tommasoInteractedDay = this.dayNumber;
    this.todayFlags.dailyBonusPct += 4;
    this.adjustBossSuspicion?.(-8);
    this.advanceClock?.(20);
    this.addFriendXp('tommaso', 15);
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify('🛋️ 20 minuti di nulla assoluto con Tommaso sul divano (+4% morale oggi, −8 Sospetto del Capo)!', 'win');
    return { ok: true, mode: 'chill' };
  },

  hasKongStrongUnlocked() {
    return this.getFriendLevel('walter') >= (KONG_STRONG.requiresFriendLv || 2);
  },

  getKongStrongPrice() {
    return this.getPowerUpPrice ? this.getPowerUpPrice(KONG_STRONG.price) : this.getScaledPrice(KONG_STRONG.price);
  },

  buyKongStrong() {
    if (!this.hasKongStrongUnlocked()) {
      return { ok: false, reason: 'Porta Walter al Lv.2 per sbloccare la Kong Strong!' };
    }
    const price = this.getKongStrongPrice();
    if (!this.canAfford(price)) {
      this.notify(`Ti servono ${formatNum(price)} € per comprare una ${KONG_STRONG.name}.`, 'error');
      return { ok: false, reason: 'Fondi insufficienti' };
    }
    this.money -= price;
    this.inventory.kongStrong = (this.inventory.kongStrong || 0) + 1;
    this._emit('sound', 'click');
    this._saveLocal();
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._emit('stateChange');
    this.notify(`🥫 Comprata 1 ${KONG_STRONG.name}! Bevila qui o dal Minifrigo in Camera (+25% velocità tutto il giorno).`, 'win');
    return { ok: true };
  },

  drinkKongStrong({ fromFridge = false } = {}) {
    if (!this.hasKongStrongUnlocked()) {
      this.notify('🔒 Porta Walter al Lv.2 per riempire il Minifrigo di Kong Strong!', 'info');
      return { ok: false, reason: 'Serve Walter Lv.2' };
    }
    if (this.todayFlags.kongStrongActive) {
      this.notify('⚡ Hai già bevuto una Kong Strong oggi: sei già al +25% di velocità fino a stanotte!', 'info');
      return { ok: false, reason: 'Già attiva oggi' };
    }
    let source = 'inventory';
    if (fromFridge && !this.todayFlags.kongFridgeTaken) {
      this.todayFlags.kongFridgeTaken = true;
      source = 'fridge';
    } else if ((this.inventory.kongStrong || 0) > 0) {
      this.inventory.kongStrong -= 1;
    } else {
      const msg = fromFridge
        ? '🥫 Hai già preso la Kong Strong gratis del Minifrigo oggi! Comprane altre tra i Consumabili del Negozio.'
        : '🥫 Non hai Kong Strong in tasca! Prendine una dal Minifrigo in Camera o dal Negozio.';
      this.notify(msg, 'info');
      return { ok: false, reason: 'Nessuna Kong Strong disponibile' };
    }
    this.todayFlags.kongStrongActive = true;
    this._emit('sound', 'win');
    this._saveLocal();
    this._emit('stateChange');
    this.notify(
      source === 'fridge'
        ? '🥫 Glug glug! Kong Strong fresca dal Minifrigo: +25% velocità addizionale per tutto il giorno!'
        : '🥫 Glug glug! Kong Strong bevuta: +25% velocità addizionale per tutto il giorno!',
      'win'
    );
    return { ok: true, source };
  },

  /** Svela gratuitamente l'indizio di un pasto ancora aperto di oggi (Alberto / Lelito). */
  _revealOneOpenMealHint() {
    for (const id of ['pranzo', 'merenda', 'cena']) {
      const mp = this.mealProgress?.[id];
      if (mp && !mp.resolved && !mp.skippedByWork && !mp.hintRevealed) {
        mp.hintRevealed = true;
        return id === 'pranzo' ? 'Pranzo' : id === 'merenda' ? 'Merenda' : 'Cena';
      }
    }
    return null;
  },

  /** Avviso quando un amico arriva (chiamato spesso da main.js: avvisa una volta sola) + effetti allo spawn. */
  checkFriendArrival() {
    this.checkSandroArrival?.();
    this.tickFriendSpawns(this.currentMinutes, this.currentMinutes);
    const valerio = this.getPendingValerioSleep();
    if (valerio) return null;
    const visit = this.getFriendVisit();
    const v = this.life?.friends?.visit;
    if (!visit || !v || v.told) return null;
    v.told = true;
    const fid = visit.friend.id;
    const known = this.getFriendLevel(fid) > 0;
    const fx = this._friendFx();
    // Effetti automatici allo spawn (v5.79.0)
    if (fid === 'diego') {
      this.todayFlags.dailyBonusPct += 5;
      this._emit('diegoRadio');
      this.notify('🎸 Diego è in casa e ha acceso la Radio a palla! (+5% morale oggi)', 'win');
    } else if (fid === 'mauro') {
      fx.mauroExtraBedMin = 60;
      this._emit('confetti');
      this.notify('🎉 Il Mauro è in casa coi coriandoli! Stasera si va a letto 1 ora più tardi!', 'win');
    } else if (fid === 'sonia') {
      this.notify('🥦 Sonia è in casa! Ha trasformato il menù in piatti vegani (tutti vincenti finché resta)!', 'win');
    } else if (fid === 'alessio') {
      this.notify('♠️ Il Cocco è in casa e si è già seduto al tavolo Poker del Polpo!', 'win');
    } else if (fid === 'walter') {
      fx.walterDiscount = true;
      this.notify('🛒 Walter della LIDL è in casa: sconto −20% sui Consumabili del Negozio attivo!', 'win');
    } else {
      this.notify(known ? `📱 ${visit.friend.name} su WhatsApp: «Sono sotto casa, scendi!» · Gira per casa` : '🚪 Suona il campanello: c’è qualcuno di nuovo in casa!', 'win');
    }
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    return visit;
  },

  /** Applica l'effetto unico dell'amico dopo la sua visita (v5.79.0). Restituisce eventuale nota extra. */
  _applyFriendChoiceEffect(friend, choiceId, scene) {
    const f = this._friendsState();
    const fx = this._friendFx();
    const id = friend.id;
    if (id === 'tommaso') {
      f.tommasoSofaDays = 2;
      return '🛋️ Tommaso si è piazzato sul tuo divano in Cucina per i prossimi 2 giorni!';
    }
    if (choiceId !== 'yes') return '';

    if (id === 'alex') {
      fx.rlBonus = (fx.rlBonus || 0) + 1;
      if (Math.random() < 0.4) {
        fx.alexBug = true;
        return '💻 +1 partita extra a Rocket League oggi! 🐛 Ops: la patch di Alex ha lasciato un bug grafico fino a stanotte!';
      }
      return '💻 Patch pulita! +1 partita extra a Rocket League oggi.';
    }
    if (id === 'mauro') {
      fx.mauroExtraBedMin = 60;
      fx.freeAllNighter = true;
      return '🎉 Stasera vai a letto 1 ora più tardi e la Nottata non ha malus!';
    }
    if (id === 'sandro') {
      const done = [];
      if (this.jeep?.owned && (this.jeep.mechanicDaysLeft || 0) > 0) {
        this.jeep.mechanicDaysLeft = 0;
        this.jeep.mechanicReason = '';
        this.jeep.daysSinceLastBreakdown = 0;
        this.bills.jeepDue = 0;
        this._emit('unlocksChanged');
        done.push('Jeep riparata gratis subito');
      }
      if (this.bills?.scamDue > 0) {
        this.bills.scamDue = 0;
        done.push('bolletta ENEL azzerata');
      } else if (this.bills?.inpsFineDue > 0) {
        this.bills.inpsFineDue = 0;
        done.push('multa INPS sistemata');
      } else if (this.bills?.gamingDue > 0) {
        this.bills.gamingDue = 0;
        done.push('bolletta Gaming pagata');
      }
      return done.length ? `🔧 Manutenzione a nero di Sandro: ${done.join(' e ')}!` : '';
    }
    if (id === 'paolo') {
      const openId = ['pranzo', 'merenda', 'cena'].find((m) => this.mealProgress?.[m] && !this.mealProgress[m].resolved && !this.mealProgress[m].skippedByWork);
      if (!openId) return '🤖 L’IA di Paolo dice: «Tutti i pasti sono già risolti, domani faccio training migliore.»';
      const label = openId === 'pranzo' ? 'Pranzo' : openId === 'merenda' ? 'Merenda' : 'Cena';
      if (Math.random() < 0.7) {
        const win = this.dayMenu?.meals?.[openId]?.winner;
        return win ? `🤖 L’IA di Paolo prevede per ${label}: «${win.icon} ${win.name}»!` : '';
      }
      const fake = ['Sushi di finocchini al plasma', 'Carbonara di alghe quantistiche', 'Risotto all’olio 5W-30', 'Tiramisù di bulloni bio'][Math.floor(Math.random() * 4)];
      return `🤖 L’IA di Paolo prevede con sicurezza per ${label}: «${fake}»… (forse sta allucinando).`;
    }
    if (id === 'adriano') {
      fx.flankerVip = true;
      f.flankerNextPec = true;
      const pecReadyNow = !this.hasDoneDonnineThisWeek?.() && !this.isHouseboundByCrash?.() && !this.isSleepyTime?.();
      return pecReadyNow
        ? '🌹 Lista VIP di Flanker attiva: −50% sulla prossima serata PEC e sulla cena di compleanno di oggi!'
        : '🌹 Lista VIP di Flanker salvata: non hai PEC ora, ma avrai −50% sulla tua prossima serata PEC (e sulla cena di compleanno di oggi)!';
    }
    if (id === 'alessio') {
      this.addNpcXp?.('polpo', 20);
      fx.coccoPolpoTell = true;
      return '♠️ +20 XP col Polpo e tell sui suoi bluff attivi al Poker per oggi!';
    }
    if (id === 'gabnat') {
      const got = [];
      for (let i = 0; i < 2; i += 1) {
        const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
        this.inventory[pu.id] = (this.inventory[pu.id] || 0) + 1;
        got.push(`${pu.icon} ${pu.name}`);
      }
      return `💑 Regalo doppio da Gabriele e Natalia: ${got.join(' + ')}!`;
    }
    if (id === 'marco') {
      fx.marcinoPcBoost = true;
      const ownedConsoles = CONSOLES.map((c) => c.id).filter((cid) => this.consolesOwned?.[cid]);
      const target = ownedConsoles.find((cid) => (this.todayFlags.consolePlays?.[cid] || 0) > 0) || ownedConsoles[0];
      if (target) {
        if (!this.todayFlags.consolePlays) this.todayFlags.consolePlays = {};
        this.todayFlags.consolePlays[target] = 0;
        const cName = CONSOLES.find((c) => c.id === target)?.name || target;
        return `👾 Partite di ${cName} ricaricate e +25% sui drop del PC oggi!`;
      }
      return '👾 +25% sui drop del PC per oggi!';
    }
    if (id === 'arianna') {
      fx.ariannaDiscount = true;
      return '💅 Sconto Arianna attivo: −25% su Armadio 3D e vernici Jeep oggi!';
    }
    if (id === 'alberto') {
      const mealName = this._revealOneOpenMealHint();
      return mealName ? `🚬 Dal balcone Alberto ha sentito l’odore del ${mealName}: indizio gratis sbloccato!` : '';
    }
    if (id === 'matteo') {
      fx.pantaShield = true;
      return '🏔️ Benedizione del Panta attiva: oggi sei protetto dalla prossima visita del Babbo o guasto Jeep!';
    }
    if (id === 'guiscardo') {
      const got = [];
      for (let i = 0; i < 2; i += 1) {
        const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
        this.inventory[pu.id] = (this.inventory[pu.id] || 0) + 1;
        got.push(`${pu.icon} ${pu.name}`);
      }
      return `🍔 Dal sacchetto del McDonald’s trovi: ${got.join(' + ')}!`;
    }
    if (id === 'giordano') {
      this.inventory.sniff = (this.inventory.sniff || 0) + 1;
      return '🍕 Giordano ti lascia +1 👃 Annusa il Corridoio!';
    }
    if (id === 'michele') {
      fx.billySpeed = true;
      return '🧢 Carica del Billy attiva: +20% velocità di movimento per tutto il giorno!';
    }
    if (id === 'walter') {
      fx.walterDiscount = true;
      return '🛒 Sottocosto LIDL attivo: −20% sui Consumabili del Negozio oggi!';
    }
    if (id === 'lelito') {
      fx.lelitoSlowTime = true;
      const hintMeal = scene?.id === 'fame' ? this._revealOneOpenMealHint() : null;
      return hintMeal
        ? `🌿 Tempo rallentato (−25% minuti sulle azioni oggi) + indizio gratis sul ${hintMeal}!`
        : '🌿 Tempo rallentato col cugino: −25% minuti consumati dalle azioni oggi!';
    }
    return '';
  },

  resolveFriendChoice(choiceId) {
    const visit = this.getFriendVisit();
    if (!visit) return { ok: false, message: 'Non c’è più nessuno: se n’è andato.' };
    const choice = visit.scene.choices.find((c) => c.id === choiceId);
    if (!choice) return { ok: false };
    const cost = this.getScaledPrice(choice.cost || 0);
    if (cost > 0 && !this.canAfford(cost)) return { ok: false, message: `Ti servono ${formatNum(cost)} €.` };
    let text = choice.text || '';
    let delta = -cost;
    let morale = choice.morale || 0;
    let won = null;
    if (choice.chance != null) {
      won = Math.random() < choice.chance;
      if (won) {
        delta += this.getScaledPrice(choice.winMoney || 0);
        morale += choice.winMorale || 0;
        text = choice.winText;
      } else {
        delta -= this.getScaledPrice(choice.loseCost || 0);
        morale += choice.loseMorale || 0;
        text = choice.loseText;
      }
    } else {
      delta += this.getScaledPrice(choice.money || 0);
    }
    if (delta < 0 && !this.canAfford(-delta)) delta = -Math.max(0, Math.min(this.money, -delta));
    this.money += delta;
    if (delta > 0) this.totalWon += delta;
    this.recordLedger('friends', { spent: Math.max(0, -delta), won: Math.max(0, delta), play: false });
    this.todayFlags.dailyBonusPct += morale;
    const f = this._friendsState();
    const id = visit.friend.id;
    f.visit.done = true;
    const levelBefore = this.getFriendLevel(id);
    f.met[id] = (f.met[id] || 0) + 1;
    // Lv.4: a ogni visita lascia anche un Power-Up
    let gift = null;
    if (levelBefore >= 4) {
      const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
      this.inventory[pu.id] = (this.inventory[pu.id] || 0) + 1;
      gift = { title: 'Regalo da amico stretto', text: `${visit.friend.name} ti lascia ${pu.icon} ${pu.name}.`, cash: 0, morale: 0 };
    }
    if (choice.minutes) this.advanceClock(choice.minutes);
    const fxNote = this._applyFriendChoiceEffect(visit.friend, choiceId, visit.scene);
    if (fxNote) text = `${text} ${fxNote}`;
    this._emit('sound', won === false || morale < 0 ? 'loss' : 'win');
    this._emit('chipsChange', { chips: this.money, delta });
    const baseXp = choice.id === 'no' ? FRIEND_LEVELS.declineXp : FRIEND_LEVELS.visitXp;
    const finalXp = id === 'gabnat' && choice.id !== 'no' ? Math.round(baseXp * 1.5) : baseXp;
    this.addFriendXp(id, finalXp);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, friend: visit.friend, text, delta, morale, minutes: choice.minutes || 0, won, gift, met: levelBefore === 0, xpGain: finalXp };
  },

  /** Livello dell'amicizia: 0 = mai conosciuto, poi 1–5. */
  getFriendLevel(id) {
    const f = this.life?.friends;
    const xp = f?.xp?.[id] || 0;
    if (!xp && !(f?.met && id in f.met)) return 0;
    return Math.min(FRIEND_LEVELS.max, 1 + Math.floor(xp / FRIEND_LEVELS.xpPerLevel));
  },

  getFriendProgress(id) {
    const step = FRIEND_LEVELS.xpPerLevel;
    const xp = this.life?.friends?.xp?.[id] || 0;
    const level = this.getFriendLevel(id);
    const intoLevel = level >= FRIEND_LEVELS.max ? step : xp % step;
    return { level, xp, intoLevel, needed: step, pct: Math.round((intoLevel / step) * 100), title: FRIEND_TITLES[level] };
  },

  /** Compatibilità (StoryEventModal e vecchie chiamate). */
  getFriendship(id) {
    const p = this.getFriendProgress(id);
    return { visits: this.life?.friends?.met?.[id] || 0, title: p.title, level: p.level, next: null };
  },

  addFriendXp(id, amount) {
    const friend = getFriendById(id);
    if (!friend || !(amount > 0)) return;
    const mult = Math.max(0.2, 1 + (this.getLegendBonus?.('npcXp') || 0) / 100);
    const gained = Math.max(1, Math.round(amount * mult));
    const f = this._friendsState();
    const before = this.getFriendProgress(id);
    if (!(id in f.met)) f.met[id] = 0;
    f.xp[id] = Math.min(FRIEND_LEVELS.xpPerLevel * (FRIEND_LEVELS.max - 1), (f.xp[id] || 0) + gained);
    this.trackStory?.('friendXp', gained); // Prova degli Amici (v5.97.0)
    const after = this.getFriendProgress(id);
    if (before.level < FRIEND_LEVELS.max) {
      const b = before.level > 0 ? before : { ...before, level: 1, pct: 0, intoLevel: 0 };
      this._emit('npcXp', { npcId: `friend_${id}`, name: friend.name, icon: friend.icon, amount: gained, before: b, after, levelUp: before.level > 0 && after.level > before.level });
    }
    this._grantFriendRewards(id);
  },

  _giveFriendCard(id, kind) {
    const cardId = friendCardIds(id)[kind];
    if (!this.cardCollection) this.cardCollection = {};
    if (!(this.cardCollection[cardId] > 0)) this.cardCollection[cardId] = 1;
  },

  /** Premi dei livelli: Lv.2 e Lv.4 busta, Lv.3 Carta Rara, Lv.5 Carta Leggendaria (+1% fisso da getFriendsPassiveBonus). */
  _grantFriendRewards(id, { quiet = false } = {}) {
    const f = this._friendsState();
    const friend = getFriendById(id);
    const lv = this.getFriendLevel(id);
    const done = f.rewarded[id] || 1;
    if (!friend || lv <= done) return;
    const out = [];
    let cash = 0;
    for (let l = done + 1; l <= lv; l += 1) {
      if (l === 2 || l === 4) {
        const c2 = this.getScaledPrice(l === 2 ? FRIEND_LEVELS.lv2Cash : FRIEND_LEVELS.lv4Cash);
        cash += c2;
        out.push(`una busta da ${formatNum(c2)} €`);
      }
      if (l === 3) {
        this._giveFriendCard(id, 'rare');
        out.push('la sua 🃏 Carta Rara');
      }
      if (l === 5) {
        this._giveFriendCard(id, 'legend');
        out.push(`la sua 🃏 Carta Leggendaria e +${FRIEND_LEVELS.lv5Passive}% fisso sulle vincite`);
      }
    }
    f.rewarded[id] = lv;
    if (cash > 0) {
      this.money += cash;
      this.totalWon += cash;
      this._emit('chipsChange', { chips: this.money, delta: cash });
    }
    if (!quiet) {
      this._emit('sound', 'rankUp');
      this._lifeEvent({ kind: 'friendLevel', icon: friend.icon, title: `${friend.name} · Lv.${lv} ${FRIEND_TITLES[lv]}`, text: `L’amicizia con ${friend.name} è salita al Lv.${lv}! Ti regala ${out.join(', ')}.` });
    }
    this._emit('unlocksChanged');
  },

  /** Al caricamento: carte dei livelli già raggiunti (salvataggi vecchi), senza buste né avvisi. */
  _syncFriendCards() {
    if (!this.life) return;
    const f = this._friendsState();
    for (const fr of FRIENDS) {
      const lv = this.getFriendLevel(fr.id);
      if (lv <= 0 || f.rewarded[fr.id]) continue;
      if (lv >= 3) this._giveFriendCard(fr.id, 'rare');
      if (lv >= 5) this._giveFriendCard(fr.id, 'legend');
      f.rewarded[fr.id] = lv;
    }
  },

  /** +1% fisso per ogni amico al Lv.5 (fuori dal tetto, come il Letto King). */
  getFriendsPassiveBonus() {
    return FRIENDS.filter((fr) => this.getFriendLevel(fr.id) >= FRIEND_LEVELS.max).length * FRIEND_LEVELS.lv5Passive;
  },

  // --- 🍻 Offri da bere: 1 al giorno per amico ---
  getFriendDrink(id) {
    const f = this.life?.friends;
    const price = this.getScaledPrice(FRIEND_LEVELS.drinkPrice);
    if (this.getFriendLevel(id) <= 0) return { ok: false, price, reason: 'Non lo conosci ancora.' };
    // v5.106.0: anche con un amico per la vita si beve (conta per la Prova degli Amici).
    if (f?.drinks?.[id] === this.dayNumber) return { ok: false, price, reason: 'Oggi avete già bevuto insieme.' };
    if (this.dayPhase === 'MORNING') return { ok: false, price, reason: 'È ancora mattina.' };
    if (this.atMaffucci) return { ok: false, price, reason: 'Sei al Maffucci.' };
    if (this.isSleepyTime?.()) return { ok: false, price, reason: 'È tardi, si va a dormire.' };
    return { ok: true, price };
  },

  drinkWithFriend(id) {
    const st = this.getFriendDrink(id);
    const friend = getFriendById(id);
    if (!st.ok || !friend) return { ok: false, message: st.reason };
    if (!this.canAfford(st.price)) return { ok: false, message: `Ti servono ${formatNum(st.price)} €.` };
    this.money -= st.price;
    this.recordLedger('friends', { spent: st.price, won: 0, play: false });
    this._friendsState().drinks[id] = this.dayNumber;
    this.advanceClock(FRIEND_LEVELS.drinkMinutes);
    this.notify(`🍻 Al bar con ${friend.name}: due chiacchiere e un brindisi.`, 'win');
    this._emit('chipsChange', { chips: this.money, delta: -st.price });
    this.addFriendXp(id, FRIEND_LEVELS.drinkXp);
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  // --- 🔄 Scambi (dal Lv.2) ---
  _tradeValueOf(give) {
    if (give.kind === 'card') return { common: 250, rare: 500, epic: 1000, holo: 2000 }[give.rarity] || 300;
    if (give.kind === 'cosmetic') return Math.max(300, Math.round((give.price || 0) * 0.5));
    if (give.kind === 'powerup') return give.n * 150;
    return give.pct * 100;
  },

  _pickTradeGive() {
    const options = [];
    const missing = [];
    for (const set of CARD_SETS) {
      if (set.noPacks || !this.isCardSetUnlocked?.(set)) continue;
      for (const card of set.cards) if (!(this.cardCollection?.[card.id] > 0)) missing.push(card);
    }
    if (missing.length) {
      const card = missing[Math.floor(Math.random() * missing.length)];
      options.push([0.4, { kind: 'card', id: card.id, rarity: card.rarity, label: `${card.icon} Carta ${CARD_RARITIES[card.rarity].label} “${card.name}”` }]);
    }
    const looks = [];
    for (const [slot, list] of Object.entries(AVATAR_ITEMS)) {
      for (const item of list) {
        if ((item.price || 0) <= 0 || this.getAvatarItemLockReason?.(item)) continue;
        if (this.avatarOwned?.includes(avatarKey(slot, item.id))) continue;
        looks.push({ slot, item });
      }
    }
    if (looks.length) {
      const { slot, item } = looks[Math.floor(Math.random() * looks.length)];
      options.push([0.25, { kind: 'cosmetic', slot, id: item.id, price: item.price, label: `${item.icon || '👕'} ${item.name} per l’Armadio` }]);
    }
    const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    const n = 2 + Math.floor(Math.random() * 2);
    options.push([0.2, { kind: 'powerup', id: pu.id, n, label: `${pu.icon} ${pu.name} ×${n}` }]);
    const pct = 5 + Math.floor(Math.random() * 4);
    options.push([0.15, { kind: 'bonus', pct, label: `+${pct}% sulle vincite di oggi` }]);
    let r = Math.random() * options.reduce((a, o) => a + o[0], 0);
    for (const [w, o] of options) {
      r -= w;
      if (r <= 0) return o;
    }
    return options[options.length - 1][1];
  },

  _pickTradeWant(give) {
    const dups = [];
    for (const set of CARD_SETS) {
      if (set.noPacks) continue;
      for (const card of set.cards) if ((this.cardCollection?.[card.id] || 0) >= 2 && card.id !== give.id) dups.push(card);
    }
    if (dups.length && (give.kind === 'card' || Math.random() < 0.6)) {
      dups.sort((a, b) => (this.cardCollection[b.id] || 0) - (this.cardCollection[a.id] || 0));
      const card = dups[Math.floor(Math.random() * Math.min(3, dups.length))];
      return { kind: 'dup', id: card.id, label: `1 copia di ${card.icon} “${card.name}” (ne hai ${this.cardCollection[card.id]})` };
    }
    const spare = POWERUPS.filter((p) => (this.inventory?.[p.id] || 0) >= 2);
    if (give.kind !== 'powerup' && spare.length && Math.random() < 0.3) {
      const p = spare[Math.floor(Math.random() * spare.length)];
      return { kind: 'powerup', id: p.id, n: 1, label: `${p.icon} ${p.name} ×1` };
    }
    return { kind: 'money', base: this._tradeValueOf(give) };
  },

  _rollFriendTrade() {
    const f = this._friendsState();
    f.trade = null;
    const eligible = FRIENDS.filter((fr) => this.getFriendLevel(fr.id) >= FRIEND_TRADE.minLevel);
    if (!eligible.length || Math.random() >= FRIEND_TRADE.chance) return;
    const friend = eligible[Math.floor(Math.random() * eligible.length)];
    const give = this._pickTradeGive();
    if (!give) return;
    f.trade = { day: this.dayNumber, id: friend.id, give, want: this._pickTradeWant(give), done: false };
    this.notify(`📱 ${friend.name} su WhatsApp: «${friend.trade}» · 🔄 Scambio negli NPC`, 'info');
  },

  /** Scambio di oggi (se c'è e non è chiuso), con le etichette pronte. */
  getFriendTrade() {
    const t = this.life?.friends?.trade;
    if (!t || t.done || t.day !== this.dayNumber) return null;
    const friend = getFriendById(t.id);
    if (!friend) return null;
    const want = t.want.kind === 'money' ? { ...t.want, price: this.getScaledPrice(t.want.base), label: `${formatNum(this.getScaledPrice(t.want.base))} €` } : t.want;
    let canPay = true;
    if (want.kind === 'money') canPay = this.money >= want.price;
    if (want.kind === 'dup') canPay = (this.cardCollection?.[want.id] || 0) >= 2;
    if (want.kind === 'powerup') canPay = (this.inventory?.[want.id] || 0) >= want.n;
    return { ...t, friend, want, canPay };
  },

  acceptFriendTrade() {
    const t = this.getFriendTrade();
    if (!t) return { ok: false, message: 'Lo scambio non c’è più.' };
    if (!t.canPay) return { ok: false, message: 'Non hai quello che ti chiede.' };
    const { give, want } = t;
    if (want.kind === 'money') {
      this.money -= want.price;
      this._emit('chipsChange', { chips: this.money, delta: -want.price });
    } else if (want.kind === 'dup') this.cardCollection[want.id] -= 1;
    else if (want.kind === 'powerup') this.inventory[want.id] -= want.n;
    if (give.kind === 'card') this.cardCollection[give.id] = (this.cardCollection[give.id] || 0) + 1;
    else if (give.kind === 'cosmetic') {
      const key = avatarKey(give.slot, give.id);
      if (!this.avatarOwned.includes(key)) this.avatarOwned.push(key);
    } else if (give.kind === 'powerup') this.inventory[give.id] = (this.inventory[give.id] || 0) + give.n;
    else if (give.kind === 'bonus') this.todayFlags.dailyBonusPct += give.pct;
    this.life.friends.trade.done = true;
    this.notify(`🔄 Scambio fatto con ${t.friend.name}: hai ${give.label}!`, 'win');
    this._emit('sound', 'win');
    this.addFriendXp(t.id, FRIEND_LEVELS.tradeXp);
    this._emit('unlocksChanged');
    this._saveLocal();
    this._emit('stateChange');
    this._checkAchievements?.();
    return { ok: true };
  },

  declineFriendTrade() {
    const t = this.life?.friends?.trade;
    if (!t || t.done) return { ok: false };
    t.done = true;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  // ================= Letto King =================
  hasKingBed() {
    return Boolean(this.life?.kingBed);
  },
  getKingBedPrice() {
    return this.getScaledPrice(KING_BED.price);
  },
  buyKingBed() {
    if (this.hasKingBed()) return { ok: false, message: 'Il Letto King è già in Camera.' };
    const price = this.getKingBedPrice();
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    this.money -= price;
    this.life.kingBed = true;
    this.notify(`🛏️ Letto King montato in Camera: +${KING_BED.bonusPct}% fisso!`, 'win');
    this._emit('sound', 'jackpot');
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  // ================= Juventus =================
  isJuveClubUnlocked() {
    return Boolean(this.isCapoActive?.());
  },

  _ensureJuveClub() {
    const j = this.life.juve;
    if (!j.started && this.isJuveClubUnlocked()) {
      j.started = true;
      j.stake = Math.max(j.stake, JUVE_CLUB.startStake);
      j.lastWeek = this.getWeekNumber();
    }
    return j.started;
  },

  getJuveStrength() {
    const j = this.life?.juve;
    if (!j?.started) return 0;
    const str = j.signings.reduce((a, id) => a + (JUVE_SIGNINGS.find((s) => s.id === id)?.str || 0), 0);
    return Math.min(JUVE_CLUB.maxStrength, str);
  },

  /** Probabilità della prossima partita (rinforzi + tattica). */
  getJuveMatchProbs() {
    const j = this.life?.juve;
    // v5.106.0: con la Prova della Juve ("Guarda una vittoria") la Juve vince più spesso.
    // Le quote seguono queste probabilità (getJuve1x2Odds), quindi il ritorno delle scommesse non cambia.
    const questWin = this.questNeeds?.('asc_juveWin', 'emp_juveWin') ? JUVE_QUEST_WIN_SHIFT : 0;
    if (!j?.started && !questWin) return { ...JUVE_BASE_PROBS };
    const s = j?.started ? this.getJuveStrength() : 0;
    let win = JUVE_BASE_PROBS.win + 0.025 * s + questWin;
    let loss = JUVE_BASE_PROBS.loss - 0.018 * s - questWin * 0.7;
    if (j?.started && j.tactic === 'off') {
      win += 0.05;
      loss += 0.03;
    } else if (j?.started && j.tactic === 'def') {
      win -= 0.05;
      loss -= 0.04;
    }
    win = Math.max(0.2, Math.min(0.8, win));
    loss = Math.max(0.06, Math.min(0.5, loss));
    const draw = Math.max(0.08, 1 - win - loss);
    const tot = win + draw + loss;
    return { win: win / tot, draw: draw / tot, loss: loss / tot };
  },

  /**
   * Quote 1X2 tenendo lo stesso ritorno di quelle di sempre: se la Juve è più forte la quota
   * della vittoria scende, così dirigere la squadra non regala soldi sulle scommesse.
   */
  getJuve1x2Odds(baseOdds) {
    const p = this.getJuveMatchProbs();
    const b = JUVE_BASE_PROBS;
    const k = (key, prob, base) => Math.max(1.05, round20((baseOdds[key] * base) / prob));
    return { 1: k('1', p.win, b.win), X: k('X', p.draw, b.draw), 2: k('2', p.loss, b.loss) };
  },

  getJuveExactOddsScale(juveGoals, oppGoals) {
    const p = this.getJuveMatchProbs();
    const b = JUVE_BASE_PROBS;
    const key = juveGoals > oppGoals ? 'win' : juveGoals < oppGoals ? 'loss' : 'draw';
    return b[key] / p[key];
  },

  getJuveClubStatus() {
    if (!this.isJuveClubUnlocked()) return null;
    this._ensureJuveClub();
    const j = this.life.juve;
    const week = this.getWeekNumber();
    const role = juveRoleFor(j.stake);
    const stadium = JUVE_STADIUM.slice(0, j.stadium).reduce((a, s) => Math.max(a, s.pct), 0);
    const nextStadium = JUVE_STADIUM[j.stadium] || null;
    return {
      ...j,
      role,
      strength: this.getJuveStrength(),
      maxStrength: JUVE_CLUB.maxStrength,
      probs: this.getJuveMatchProbs(),
      sharePack: JUVE_CLUB.sharePack,
      sharePrice: j.stake >= 100 ? 0 : this.getJuveSharePrice(),
      canSign: j.stake >= JUVE_CLUB.signAt && j.signWeek !== week,
      signAt: JUVE_CLUB.signAt,
      signedThisWeek: j.signWeek === week,
      presidentAt: JUVE_CLUB.presidentAt,
      canStadium: j.stake >= JUVE_CLUB.presidentAt && Boolean(nextStadium),
      stadiumPct: stadium,
      nextStadium: nextStadium ? { ...nextStadium, price: this._juveClubPrice(nextStadium.base) } : null,
      signings: JUVE_SIGNINGS.map((s) => ({ ...s, price: this._juveClubPrice(s.base), owned: j.signings.includes(s.id) })),
      tactics: JUVE_TACTICS,
      weekDividend: this._juveDividendFor(j.weekWins),
      seasonMatches: JUVE_CLUB.seasonMatches,
      scudettoPoints: JUVE_CLUB.scudettoPoints,
    };
  },

  /** Prezzi di mercato e stadio (v5.121.0: l'Epoca della Juve li alza). */
  _juveClubPrice(base) {
    return Math.round(this.getScaledPrice(base) * (this.getEmpireJuveCostMult?.() || 1));
  },

  getJuveSharePrice() {
    const j = this.life.juve;
    return Math.round(this.getScaledPrice(JUVE_CLUB.shareBase) * (1 + j.stake / 40));
  },

  buyJuveShares() {
    if (!this._ensureJuveClub()) return { ok: false };
    const j = this.life.juve;
    if (j.stake >= 100) return { ok: false, message: 'La Juventus è già tutta tua.' };
    const price = this.getJuveSharePrice();
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    const before = juveRoleFor(j.stake).id;
    this.money -= price;
    j.stake = Math.min(100, j.stake + JUVE_CLUB.sharePack);
    this._checkAchievements?.();
    const after = juveRoleFor(j.stake);
    this.recordLedger('juveClub', { spent: price, won: 0, play: false });
    if (after.id !== before) {
      this._emit('confetti');
      this._emit('sound', 'champions');
      this._lifeEvent({
        kind: 'juve',
        icon: after.icon,
        title: after.id === 'owner' ? 'La Juventus è del Berò!' : 'Presidente della Juventus!',
        text:
          after.id === 'owner'
            ? 'Hai comprato l’ultima quota: la Juventus è tua al 100%. Dividendi più alti e il titolo di Proprietario.'
            : 'Con la maggioranza delle quote diventi Presidente: ora puoi anche rifare lo stadio.',
      });
    } else {
      this._emit('sound', 'win');
    }
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, stake: j.stake };
  },

  setJuveTactic(id) {
    if (!this._ensureJuveClub() || !JUVE_TACTICS.some((t) => t.id === id)) return { ok: false };
    this.life.juve.tactic = id;
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  signJuvePlayer(id) {
    if (!this._ensureJuveClub()) return { ok: false };
    const j = this.life.juve;
    const s = JUVE_SIGNINGS.find((x) => x.id === id);
    if (!s || j.signings.includes(id)) return { ok: false };
    if (j.stake < JUVE_CLUB.signAt) return { ok: false, message: `Per il mercato servono almeno il ${JUVE_CLUB.signAt}% delle quote.` };
    if (j.signWeek === this.getWeekNumber()) return { ok: false, message: 'Un acquisto a settimana: il mercato riapre lunedì.' };
    const price = this._juveClubPrice(s.base);
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    this.money -= price;
    j.signings.push(id);
    j.signWeek = this.getWeekNumber();
    this.recordLedger('juveClub', { spent: price, won: 0, play: false });
    this.notify(`✍️ ${s.name} firma con la Juventus!`, 'win');
    this._emit('sound', 'win');
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  upgradeJuveStadium() {
    if (!this._ensureJuveClub()) return { ok: false };
    const j = this.life.juve;
    const next = JUVE_STADIUM[j.stadium];
    if (!next) return { ok: false };
    if (j.stake < JUVE_CLUB.presidentAt) return { ok: false, message: 'Lo stadio lo rifà solo il Presidente.' };
    const price = this._juveClubPrice(next.base);
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    this.money -= price;
    j.stadium += 1;
    this.recordLedger('juveClub', { spent: price, won: 0, play: false });
    this.notify(`🏟️ Stadio: ${next.name}! Dividendi +${next.pct}%.`, 'win');
    this._emit('sound', 'jackpot');
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  _juveDividendFor(weekWins) {
    const j = this.life?.juve;
    if (!j?.started || j.stake <= 0) return 0;
    const stadium = JUVE_STADIUM.slice(0, j.stadium).reduce((a, s) => Math.max(a, s.pct), 0);
    const owner = j.stake >= 100 ? JUVE_CLUB.ownerDividendMult : 1;
    // v5.121.0: Juve in Champions (Impero) e Curva Sud della Plancia
    const empire = this.getEmpireJuveDividendMult?.() || 1;
    return Math.round(this.getScaledPrice(JUVE_CLUB.weekBase) * (j.stake / 100) * (1 + stadium / 100) * (1 + JUVE_CLUB.winBonus * (weekWins || 0)) * owner * empire);
  },

  _juvePayDividends() {
    const j = this.life?.juve;
    if (!j?.started || !this.isJuveClubUnlocked()) return;
    const week = this.getWeekNumber();
    if (j.lastWeek === week) return;
    if (j.lastWeek != null) {
      const pay = this._juveDividendFor(j.weekWins);
      if (pay > 0) {
        this.money += pay;
        this.totalWon += pay;
        j.lastDividend = pay;
        this.recordLedger('juveClub', { spent: 0, won: pay, play: false });
        this.notify(`⚫⚪ Dividendi della Juventus: +${formatNum(pay)} €!`, 'win');
        this._lifeEvent({
          kind: 'juveDividend',
          icon: '⚫⚪',
          title: 'Dividendi della Juventus',
          text: `Lunedì mattina il bonifico della società: +${formatNum(pay)} € (${j.stake}% delle quote, ${j.weekWins} ${j.weekWins === 1 ? 'vittoria' : 'vittorie'} la settimana scorsa${j.stadium ? ', stadio rifatto' : ''}).${j.signWeek !== week && j.stake >= JUVE_CLUB.signAt ? ' Il mercato è aperto: un acquisto questa settimana.' : ''}`,
        });
      }
    }
    j.lastWeek = week;
    j.weekWins = 0;
  },

  /** Dopo ogni partita guardata: classifica della stagione e Scudetto. */
  _juveAfterMatch(outcome) {
    const j = this.life?.juve;
    if (!j?.started) return null;
    j.played += 1;
    if (outcome === 'win') {
      j.points += 3;
      j.wins += 1;
      j.weekWins += 1;
    } else if (outcome === 'draw') {
      j.points += 1;
      j.draws += 1;
    } else j.losses += 1;
    let seasonEnd = null;
    if (j.played >= JUVE_CLUB.seasonMatches) {
      const scudetto = j.points >= JUVE_CLUB.scudettoPoints;
      let prize = 0;
      if (scudetto) {
        prize = Math.round(this.getScaledPrice(JUVE_CLUB.scudettoBase) * Math.max(0.1, j.stake / 100));
        this.money += prize;
        this.totalWon += prize;
        j.scudetti += 1;
        this._checkAchievements?.();
        this.recordLedger('juveClub', { spent: 0, won: prize, play: false });
        this._emit('sound', 'champions');
        this._emit('confetti');
      }
      seasonEnd = { season: j.season, points: j.points, scudetto, prize };
      this._lifeEvent({
        kind: 'juve',
        icon: scudetto ? '🏆' : '📉',
        title: scudetto ? `Scudetto! Stagione ${j.season}` : `Fine della Stagione ${j.season}`,
        text: scudetto
          ? `${j.points} punti in ${JUVE_CLUB.seasonMatches} partite: la tua Juventus vince lo Scudetto! Premio della società: +${formatNum(prize)} €.`
          : `${j.points} punti in ${JUVE_CLUB.seasonMatches} partite: niente Scudetto (ne servivano ${JUVE_CLUB.scudettoPoints}). Rinforza la squadra e scegli bene la tattica.`,
      });
      j.season += 1;
      j.played = 0;
      j.points = 0;
      j.wins = 0;
      j.draws = 0;
      j.losses = 0;
    }
    return seasonEnd;
  },

  // ================= Simulatore di Guida =================
  hasDrivingSim() {
    return LIFE_GAMES_OPEN && Boolean(this.life?.sim?.owned);
  },
  getDrivingSimPrice() {
    return this.getScaledPrice(DRIVING_SIM.price);
  },
  buyDrivingSim() {
    if (!LIFE_GAMES_OPEN) return { ok: false, message: 'Il simulatore torna presto.' };
    if (this.hasDrivingSim()) return { ok: false, message: 'Il simulatore è già in Sala Giochi.' };
    const price = this.getDrivingSimPrice();
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    this.money -= price;
    this.life.sim.owned = true;
    this.notify('🏎️ Simulatore di Guida montato in Sala Giochi!', 'win');
    this._emit('sound', 'jackpot');
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  getSimStatus() {
    const s = this.life.sim;
    const paidLeft = s.paidDay === this.dayNumber ? Math.max(0, DRIVING_SIM.paidRaces - s.paid) : DRIVING_SIM.paidRaces;
    return {
      ...s,
      paidLeft,
      tracks: RACE_TRACKS.map((t) => ({ id: t.id, name: t.name, icon: t.icon, best: s.best[t.id] || 0 })),
      prizes: DRIVING_SIM.prizes.map((p) => this.getScaledPrice(p)),
    };
  },

  /** Fine gara: posizione (1–6), giro migliore in ms. Premio solo nelle prime gare del giorno. */
  finishSimRace({ trackId, position, bestLapMs }) {
    const s = this.life.sim;
    if (!RACE_TRACKS.some((t) => t.id === trackId)) return { ok: false };
    s.races += 1;
    if (position === 1) {
      s.wins += 1;
      s.trackWins = s.trackWins || {};
      s.trackWins[trackId] = (s.trackWins[trackId] || 0) + 1;
    }
    let newBest = false;
    if (bestLapMs > 0 && (!s.best[trackId] || bestLapMs < s.best[trackId])) {
      s.best[trackId] = Math.round(bestLapMs);
      newBest = true;
    }
    if (s.paidDay !== this.dayNumber) {
      s.paidDay = this.dayNumber;
      s.paid = 0;
    }
    let prize = 0;
    if (s.paid < DRIVING_SIM.paidRaces) {
      s.paid += 1;
      prize = this.getScaledPrice(DRIVING_SIM.prizes[Math.max(0, Math.min(5, position - 1))] || 0);
    }
    if (prize > 0) {
      this.money += prize;
      this.totalWon += prize;
    }
    this.recordLedger('sim', { spent: 0, won: prize, play: false });
    this._checkAchievements?.();
    this.advanceClock(DRIVING_SIM.minutes);
    this.recordActivityCategory?.('pc');
    this._emit('chipsChange', { chips: this.money, delta: prize });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, prize, newBest };
  },

  // ================= Commando Versilia =================
  getShooterStatus() {
    const s = this.life.shooter;
    const paidLeft = s.paidDay === this.dayNumber ? Math.max(0, SHOOTER.paidMatches - s.paid) : SHOOTER.paidMatches;
    return {
      ...s,
      paidLeft,
      wavePrize: this.getScaledPrice(SHOOTER.wavePrize),
      weaponsList: SHOOTER_WEAPONS.map((w) => ({ ...w, price: this.getScaledPrice(w.price), owned: s.weapons.includes(w.id) })),
    };
  },

  buyShooterWeapon(id) {
    if (!LIFE_GAMES_OPEN) return { ok: false };
    const w = SHOOTER_WEAPONS.find((x) => x.id === id);
    const s = this.life.shooter;
    if (!w || s.weapons.includes(id)) return { ok: false };
    const price = this.getScaledPrice(w.price);
    if (!this.canAfford(price)) return { ok: false, message: `Ti servono ${formatNum(price)} €.` };
    this.money -= price;
    s.weapons.push(id);
    s.equipped = id;
    this.recordLedger('shooter', { spent: price, won: 0, play: false });
    this._emit('sound', 'win');
    this._emit('chipsChange', { chips: this.money, delta: -price });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true };
  },

  equipShooterWeapon(id) {
    const s = this.life.shooter;
    if (!s.weapons.includes(id)) return { ok: false };
    s.equipped = getShooterWeapon(id).id;
    this._saveLocal();
    return { ok: true };
  },

  finishShooterMatch({ waves = 0, kills = 0 }) {
    const s = this.life.shooter;
    s.matches += 1;
    s.kills += Math.max(0, Math.round(kills));
    const newBest = waves > (s.bestWave || 0);
    s.bestWave = Math.max(s.bestWave || 0, waves);
    if (s.paidDay !== this.dayNumber) {
      s.paidDay = this.dayNumber;
      s.paid = 0;
    }
    let prize = 0;
    if (s.paid < SHOOTER.paidMatches && waves > 0) {
      s.paid += 1;
      prize = this.getScaledPrice(SHOOTER.wavePrize) * Math.min(10, waves);
    }
    if (prize > 0) {
      this.money += prize;
      this.totalWon += prize;
    }
    this.recordLedger('shooter', { spent: 0, won: prize, play: false });
    this._checkAchievements?.();
    this.advanceClock(SHOOTER.minutes);
    this.recordActivityCategory?.('pc');
    this._emit('chipsChange', { chips: this.money, delta: prize });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, prize, newBest };
  },
};

import { formatNum } from './utils/MoneyFormat.js';
import {
  CAPO_SLIP,
  ELEVATOR_PUNCH,
  RLCS_RL2,
  FRIENDS,
  FRIEND_VISIT,
  FRIENDSHIP,
  friendshipTitle,
  getFriendById,
  KING_BED,
  JUVE_CLUB,
  JUVE_TACTICS,
  JUVE_SIGNINGS,
  JUVE_STADIUM,
  JUVE_BASE_PROBS,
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
    friends: { visit: null, met: {}, last: null },
    statue: 0,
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
    return { ...def, rl2, kingBed: Boolean(raw.kingBed), friends, statue: num(raw.statue), juve, sim, shooter };
  },

  /** Ogni nuovo giorno: visita di un amico, dividendi della Juve a inizio settimana. */
  _lifeNewDay() {
    if (!this.life) this.life = createDefaultLife();
    this._rollFriendVisit();
    this._juvePayDividends();
  },

  _lifeEvent(payload) {
    this._emit('lifeEvent', payload);
  },

  /** Infortunio che parte adesso (scivolata, pugno all'ascensore). */
  _applyLifeInjury(days) {
    this.leaveType = 'injury';
    this.leaveDaysLeft = Math.max(this.leaveDaysLeft || 0, days);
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
    const rank = this.rocketLeague?.rankIndex || 0;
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
    this.leaveDaysLeft = CAPO_SLIP.days;
    if (this.todayFlags.morningOutcome) {
      this.todayFlags.morningOutcome.title = `🌸 SCIVOLATO SULLE CARTE DEI FIORI! (${CAPO_SLIP.days} GIORNI A CASA)`;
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
    if (goingUp && !this.leaveType && Math.random() < ELEVATOR_PUNCH.chance) {
      punched = true;
      this._applyLifeInjury(ELEVATOR_PUNCH.days);
      this._lifeEvent({
        kind: 'punch',
        icon: '🤕',
        title: 'Pugno all’ascensore!',
        text: `Le porte si chiudono, la musichetta parte e ti ricordi che sei in ufficio. Tiri un pugno alla parete di metallo: mano rotta. ${ELEVATOR_PUNCH.days} giorni di infortunio (3 settimane): i Dudu tengono in piedi la serra, tu tieni la mano nel gesso.`,
      });
      this.notify(`🤕 Mano rotta contro l’ascensore: ${ELEVATOR_PUNCH.days} giorni di infortunio!`, 'error');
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

  // ================= Amici =================
  _rollFriendVisit() {
    const f = this.life.friends;
    f.visit = null;
    if (Math.random() >= FRIEND_VISIT.chance) return;
    const pool = FRIENDS.filter((x) => x.id !== f.last);
    const friend = pool[Math.floor(Math.random() * pool.length)];
    const scene = friend.scenes[Math.floor(Math.random() * friend.scenes.length)];
    const span = (FRIEND_VISIT.toMin - FRIEND_VISIT.fromMin) / 10;
    const at = FRIEND_VISIT.fromMin + Math.floor(Math.random() * span) * 10;
    f.visit = { day: this.dayNumber, id: friend.id, scene: scene.id, at, done: false, told: false };
    f.last = friend.id;
  },

  /** Amico in casa adesso? Restituisce { friend, scene } o null. */
  getFriendVisit() {
    const v = this.life?.friends?.visit;
    if (!v || v.done || v.day !== this.dayNumber) return null;
    if (this.dayPhase === 'MORNING' || this.atMaffucci) return null;
    if (this.currentMinutes < v.at || this.currentMinutes >= v.at + FRIEND_VISIT.stayMin) return null;
    const friend = getFriendById(v.id);
    const scene = friend?.scenes.find((s) => s.id === v.scene);
    if (!friend || !scene) return null;
    return { friend, scene, leavesAt: v.at + FRIEND_VISIT.stayMin };
  },

  /** Avviso quando un amico arriva (chiamato spesso da main.js: avvisa una volta sola). */
  checkFriendArrival() {
    const visit = this.getFriendVisit();
    const v = this.life?.friends?.visit;
    if (!visit || !v || v.told) return null;
    v.told = true;
    this.notify(`📱 ${visit.friend.name} su WhatsApp: «Sono sotto casa, scendi!» · È in Cucina`, 'win');
    this._emit('sound', 'whatsapp');
    this._saveLocal();
    return visit;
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
    const f = this.life.friends;
    f.visit.done = true;
    f.met[visit.friend.id] = (f.met[visit.friend.id] || 0) + 1;
    // Regali di amicizia alla 3ª, 6ª e 10ª visita
    let gift = null;
    const step = FRIENDSHIP.find((s) => s.visits === f.met[visit.friend.id]);
    if (step) {
      const cash = step.cash ? this.getScaledPrice(step.cash) : 0;
      this.money += cash;
      this.totalWon += cash;
      delta += cash;
      this.todayFlags.dailyBonusPct += step.morale || 0;
      gift = { title: step.title, text: `${visit.friend.name} ${step.text}`, cash, morale: step.morale || 0, passive: step.passive || 0 };
    }
    if (choice.minutes) this.advanceClock(choice.minutes);
    this._emit('sound', won === false || morale < 0 ? 'loss' : 'win');
    this._emit('chipsChange', { chips: this.money, delta });
    this._saveLocal();
    this._emit('stateChange');
    return { ok: true, friend: visit.friend, text, delta: delta - (gift?.cash || 0), morale, minutes: choice.minutes || 0, won, gift };
  },

  /** Amicizia con un amico: visite fatte, titolo e prossimo regalo. */
  getFriendship(id) {
    const visits = this.life?.friends?.met?.[id] || 0;
    const next = FRIENDSHIP.find((s) => s.visits > visits) || null;
    return { visits, title: friendshipTitle(visits), next: next ? next.visits : null };
  },

  /** +1% fisso per ogni amico per la vita (fuori dal tetto, come il Letto King). */
  getFriendsPassiveBonus() {
    const met = this.life?.friends?.met || {};
    const top = FRIENDSHIP[FRIENDSHIP.length - 1];
    return Object.values(met).filter((v) => v >= top.visits).length * (top.passive || 0);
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
    if (!j?.started) return { ...JUVE_BASE_PROBS };
    const s = this.getJuveStrength();
    let win = JUVE_BASE_PROBS.win + 0.025 * s;
    let loss = JUVE_BASE_PROBS.loss - 0.018 * s;
    if (j.tactic === 'off') {
      win += 0.05;
      loss += 0.03;
    } else if (j.tactic === 'def') {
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
      nextStadium: nextStadium ? { ...nextStadium, price: this.getScaledPrice(nextStadium.base) } : null,
      signings: JUVE_SIGNINGS.map((s) => ({ ...s, price: this.getScaledPrice(s.base), owned: j.signings.includes(s.id) })),
      tactics: JUVE_TACTICS,
      weekDividend: this._juveDividendFor(j.weekWins),
      seasonMatches: JUVE_CLUB.seasonMatches,
      scudettoPoints: JUVE_CLUB.scudettoPoints,
    };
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
    const price = this.getScaledPrice(s.base);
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
    const price = this.getScaledPrice(next.base);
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
    return Math.round(this.getScaledPrice(JUVE_CLUB.weekBase) * (j.stake / 100) * (1 + stadium / 100) * (1 + JUVE_CLUB.winBonus * (weekWins || 0)) * owner);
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

// 📺 Quiz della sera in TV (v5.88.0): metodi mescolati in GameState.
// Stato in life.tvQuiz (salvato con la Vita, conservato tra Prestigio e Ascensione).
import { formatNum } from './utils/MoneyFormat.js';
import { getWeekdayName } from './DailyMenuSystem.js';
import { TV_QUIZ, TV_QUIZ_SHOWS, WHO_QUIZ, SARA_QUIZ, tvQuizKindForDay } from './TvQuizCatalog.js';
import { FRIENDS, friendDisplayName } from './FriendsCatalog.js';
import SOUNDTRACK from './data/soundtrack.json';

export function createDefaultTvQuiz() {
  return { played: 0, seen: [], bestWho: 0, bestSara: 0, shows: 0, won: 0 };
}

export function sanitizeTvQuiz(raw) {
  const def = createDefaultTvQuiz();
  if (!raw || typeof raw !== 'object') return def;
  const num = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0);
  return {
    played: num(raw.played),
    seen: Array.isArray(raw.seen) ? raw.seen.filter((id) => typeof id === 'string' && /^[a-z]\d{3}$/.test(id)).slice(-TV_QUIZ.seenKeep) : [],
    bestWho: num(raw.bestWho),
    bestSara: num(raw.bestSara),
    shows: num(raw.shows),
    won: num(raw.won),
  };
}

const shuffle = (arr) => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

const SONGS = SOUNDTRACK.filter((s) => s && s.id && s.src && s.name);

export const tvQuizMethods = {
  _tvQuizState() {
    if (!this.life) return createDefaultTvQuiz();
    if (!this.life.tvQuiz) this.life.tvQuiz = createDefaultTvQuiz();
    const st = this.life.tvQuiz;
    // v5.93.1: la serata giocata è un giorno del giro; dopo un Prestigio i giorni ripartono da 1.
    // Un giorno più avanti di oggi viene per forza dal giro di prima: non conta più.
    if (st.played > (this.dayNumber || 0)) st.played = 0;
    return st;
  },

  /** Chiamato a Prestigio e Ascensione: la serata giocata non passa al giro nuovo. */
  _tvQuizNewRun() {
    if (this.life?.tvQuiz) this.life.tvQuiz.played = 0;
  },

  /** La Vita da passare al giro nuovo (Prestigio o Ascensione). */
  _lifeForNewRun() {
    this._tvQuizNewRun();
    return this.life;
  },

  getTvQuizKind(day = this.dayNumber) {
    return tvQuizKindForDay(day);
  },

  /** Prossime puntate (per il palinsesto della TV). */
  getTvQuizSchedule(days = 21) {
    const st = this._tvQuizState();
    const out = [];
    for (let d = this.dayNumber; d < this.dayNumber + days; d++) {
      const kind = tvQuizKindForDay(d);
      if (!kind) continue;
      out.push({ day: d, inDays: d - this.dayNumber, weekday: getWeekdayName(d), kind, show: TV_QUIZ_SHOWS[kind], played: st.played === d });
    }
    return out;
  },

  /** Stato della puntata di stasera (null se oggi non c'è). */
  getTvQuizStatus() {
    const kind = tvQuizKindForDay(this.dayNumber);
    if (!kind) return null;
    const st = this._tvQuizState();
    const show = TV_QUIZ_SHOWS[kind];
    const played = st.played === this.dayNumber;
    const now = this.currentMinutes || 0;
    const bedtime = this.getBedtimeMinutes();
    let reason = '';
    if (played) reason = 'Hai già giocato la puntata di stasera.';
    else if (this.dayPhase === 'MORNING' || now < TV_QUIZ.startMin) reason = 'Va in onda alle 19:00.';
    else if (now >= bedtime || this.isSleepyTime?.()) reason = 'La puntata è finita: è ora di dormire.';
    else if (this.atMaffucci) reason = 'Torna a casa: il quiz si guarda dalla TV del Berò.';
    else if (this.isJuventusMatchActive?.()) reason = 'Stasera c’è la Juve: il quiz aspetta la fine della partita.';
    else if (this.isGuideActive?.()) reason = 'Finisci prima la guida.';
    // v5.101.0: `waiting` = solo da aspettare le 19:00, `late` = ormai persa (per il promemoria del Da Fare)
    const waiting = !played && (this.dayPhase === 'MORNING' || now < TV_QUIZ.startMin);
    const late = !played && !waiting && (now >= bedtime || Boolean(this.isSleepyTime?.()));
    return { kind, show, played, onAir: !reason, reason, waiting, late, startsAt: '19:00' };
  },

  getWhoPrize(correct) {
    const n = Math.max(0, Math.min(WHO_QUIZ.ladder.length, correct | 0));
    if (n <= 0) return 0;
    return this.getScaledReward(WHO_QUIZ.base) * WHO_QUIZ.ladder[n - 1];
  },

  getWhoLadder() {
    return WHO_QUIZ.ladder.map((m, i) => ({ n: i + 1, prize: this.getWhoPrize(i + 1), safe: WHO_QUIZ.safe.includes(i + 1) }));
  },

  /** Premio sicuro se sbagli dopo aver risposto giusto a `correct` domande. */
  getWhoSafePrize(correct) {
    const safe = WHO_QUIZ.safe.filter((s) => s <= correct).pop() || 0;
    return this.getWhoPrize(safe);
  },

  getSaraPrize(points) {
    return this.getScaledReward(SARA_QUIZ.base) * Math.max(0, points | 0);
  },

  /** Comincia la puntata: segna la serata come usata (anche ricaricando la pagina). */
  /** @param {Array} questions le domande (TvQuizQuestions.js, caricate dallo Studio dei quiz) */
  startTvQuiz(questions = []) {
    const status = this.getTvQuizStatus();
    if (!status) return { ok: false, reason: 'Stasera in TV non c’è nessun quiz.' };
    if (!status.onAir) return { ok: false, reason: status.reason };
    const st = this._tvQuizState();
    st.played = this.dayNumber;
    st.shows += 1;
    this._saveLocal();
    this._emit('stateChange');
    this._tvQuizPool = Array.isArray(questions) ? questions : [];
    const session = status.kind === 'who' ? this._buildWhoShow() : this._buildSaraShow();
    return { ok: true, kind: status.kind, show: status.show, session };
  },

  _pickQuestions(tier, count) {
    const st = this._tvQuizState();
    const seen = new Set(st.seen);
    const pool = (this._tvQuizPool || []).filter((q) => q.tier === tier);
    let fresh = shuffle(pool.filter((q) => !seen.has(q.id)));
    if (fresh.length < count) {
      // viste tutte le domande di questo livello: il giro ricomincia
      st.seen = st.seen.filter((id) => !pool.some((q) => q.id === id));
      fresh = [...fresh, ...shuffle(pool.filter((q) => !fresh.includes(q)))];
    }
    const picked = fresh.slice(0, count);
    st.seen = [...st.seen, ...picked.map((q) => q.id)].slice(-TV_QUIZ.seenKeep);
    return picked;
  },

  _buildWhoShow() {
    const qs = [...this._pickQuestions(1, 5), ...this._pickQuestions(2, 5), ...this._pickQuestions(3, 5)];
    this._saveLocal();
    return {
      questions: qs.map((q) => {
        const answers = shuffle([q.right, ...q.wrong]);
        return { id: q.id, tier: q.tier, text: q.q, answers, correct: answers.indexOf(q.right), cat: q.id[0] };
      }),
    };
  },

  /** Aiuto del pubblico: voti (pesi 0–1) per le 4 risposte, la giusta di solito in testa. */
  whoAudienceVotes(question, removed = []) {
    const sure = Math.random() < (WHO_QUIZ.audienceRight[question.tier] ?? 0.6);
    const lead = sure ? question.correct : [0, 1, 2, 3].filter((i) => i !== question.correct && !removed.includes(i))[0] ?? question.correct;
    const votes = [0, 1, 2, 3].map((i) => (removed.includes(i) ? 0 : 0.05 + Math.random() * 0.25));
    votes[lead] += 0.45 + Math.random() * 0.25;
    if (!sure) votes[question.correct] += 0.15 + Math.random() * 0.2;
    const tot = votes.reduce((a, b) => a + b, 0) || 1;
    return votes.map((v) => v / tot);
  },

  /** Telefonata a un amico: chi risponde, cosa dice e quale risposta suggerisce. */
  whoPhoneFriend(question, removed = []) {
    const met = FRIENDS.filter((f) => (this.getFriendLevel?.(f.id) || 0) > 0);
    const pool = met.length ? met : FRIENDS.filter((f) => f.id === 'alex' || f.id === 'paolo');
    const friend = pool[Math.floor(Math.random() * pool.length)] || FRIENDS[0];
    const right = Math.random() < (WHO_QUIZ.phoneRight[question.tier] ?? 0.6);
    const options = [0, 1, 2, 3].filter((i) => !removed.includes(i) && i !== question.correct);
    const pick = right || !options.length ? question.correct : options[Math.floor(Math.random() * options.length)];
    const letter = 'ABCD'[pick];
    const sure = question.tier === 1 ? 'Sicurissimo' : question.tier === 2 ? 'Mi pare' : 'Boh, a naso';
    const line =
      friend.id === 'paolo'
        ? `Ho chiesto all’IA… dice la ${letter}. ${sure}!`
        : friend.id === 'alex'
          ? `L’ho programmato io questo gioco: ${question.tier === 3 ? 'credo' : 'è'} la ${letter}!`
          : `${sure}: io dico la ${letter}!`;
    return { name: friendDisplayName(friend), icon: friend.icon || '📞', pick, line };
  },

  // ===== Saraberò =====
  _saraOptions(song, count = 4) {
    return shuffle([song, ...shuffle(SONGS.filter((s) => s.id !== song.id)).slice(0, count - 1)]).map((s) => ({ id: s.id, name: s.name, icon: s.icon }));
  },

  _buildSaraShow() {
    const frac = () => SARA_QUIZ.startFrac[0] + Math.random() * (SARA_QUIZ.startFrac[1] - SARA_QUIZ.startFrac[0]);
    const one = shuffle(SONGS).slice(0, SARA_QUIZ.roundOneSongs);
    const medley = shuffle(SONGS).slice(0, SARA_QUIZ.medleySongs);
    const medleyOptions = shuffle([
      ...medley,
      ...shuffle(SONGS.filter((s) => !medley.includes(s))).slice(0, SARA_QUIZ.medleyOptions - medley.length),
    ]).map((s) => ({ id: s.id, name: s.name, icon: s.icon }));
    const final = shuffle(SONGS).slice(0, Math.min(SARA_QUIZ.finalSongs, SONGS.length));
    const song = (s) => ({ id: s.id, src: s.src, name: s.name, icon: s.icon });
    // v5.89.0: il Medley mischia i pezzi (mai due pezzi di fila della stessa canzone)
    let segments = [];
    for (let tries = 0; tries < 30; tries++) {
      segments = shuffle(medley.flatMap((s) => Array.from({ length: SARA_QUIZ.medleySegments }, () => ({ id: s.id, src: s.src, start: frac() }))));
      if (segments.every((x, k) => k === 0 || segments[k - 1].id !== x.id)) break;
    }
    return {
      roundOne: one.map((s) => ({ ...song(s), options: this._saraOptions(s) })),
      medley: { songs: medley.map((s) => song(s)), segments, options: medleyOptions },
      final: final.map((s) => ({ ...song(s), start: frac(), options: this._saraOptions(s) })),
    };
  },

  /** Fine puntata: paga, segna i record e porta via la serata (orologio alla nanna). */
  finishTvQuiz(kind, { correct = 0, points = 0, lost = false } = {}) {
    const st = this._tvQuizState();
    const show = TV_QUIZ_SHOWS[kind];
    let prize = 0;
    if (kind === 'who') {
      prize = lost ? this.getWhoSafePrize(correct) : this.getWhoPrize(correct);
      st.bestWho = Math.max(st.bestWho, correct);
    } else {
      prize = this.getSaraPrize(points);
      st.bestSara = Math.max(st.bestSara, points);
    }
    if (prize > 0) {
      this.money += prize;
      st.won += prize;
      this.recordLedger('tvQuiz', { spent: 0, won: prize, play: false });
      this._emit('chipsChange', { chips: this.money, delta: prize });
      this._emit('sound', 'jackpot');
    }
    this.trackStory?.('tv');
    const minutes = Math.max(0, this.getBedtimeMinutes() - (this.currentMinutes || 0));
    if (minutes > 0) this.advanceClock(minutes);
    this._saveLocal();
    this._emit('stateChange');
    this.notify(
      prize > 0
        ? `${show.icon} ${show.name}: hai vinto ${formatNum(prize)} €! La serata è volata via…`
        : `${show.icon} ${show.name}: stavolta niente premio, ma che serata! È ora di dormire.`,
      prize > 0 ? 'win' : 'info'
    );
    this.trackStory?.('tvQuiz');
    if (correct > 0) this.trackStory?.('quizCorrect', correct);
    return { ok: true, prize };
  },
};

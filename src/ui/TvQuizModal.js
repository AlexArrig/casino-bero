// 📺 Quiz della sera in TV (v5.88.0): "Chi vuol essere Berò?" e "Saraberò".
import { formatNum } from '../game/utils/MoneyFormat.js';
import { WHO_QUIZ, SARA_QUIZ, TV_QUIZ_SHOWS } from '../game/TvQuizCatalog.js';
import { QUIZ_QUESTIONS } from '../game/TvQuizQuestions.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const secLabel = (n) => `${String(n).replace('.', ',')} ${n === 1 ? 'secondo' : 'secondi'}`;

export class TvQuizModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {import('../core/SoundManager.js').SoundManager} sound
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, sound, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.sound = sound;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this._reset();
  }

  _reset() {
    this.view = 'intro'; // intro | who | sara | end
    this.kind = null;
    this.session = null;
    this.finished = false;
    this.result = null;
    this.who = null;
    this.sara = null;
    this._busy = false;
    clearInterval(this._finalTimer);
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
  }

  open() {
    this._reset();
    const status = this.gameState.getTvQuizStatus?.();
    this.kind = status?.kind || null;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    // Chiudere a metà = ti ritiri con quello che hai (la serata è comunque andata).
    if (this.session && !this.finished) this._finish({ withdraw: true, silentView: true });
    this.sound?.stopQuizClip?.();
    this.sound?.setQuizDuck?.(false);
    clearInterval(this._finalTimer);
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  // ===== avvio e fine =====
  _start() {
    const res = this.gameState.startTvQuiz(QUIZ_QUESTIONS);
    if (!res.ok) {
      this.gameState.notify(res.reason, 'error');
      this.render();
      return;
    }
    this.kind = res.kind;
    this.session = res.session;
    this.sound?.setQuizDuck?.(true);
    if (res.kind === 'who') {
      this.who = { qi: 0, used: {}, removed: [], audience: null, phone: null, locked: null, reveal: false };
      this.view = 'who';
    } else {
      this.sara = { round: 1, points: 0, r1: { i: 0, step: 0, listened: false, answer: null }, r2: { listens: 0, picked: [], done: false, playing: false, loading: false, help: false, removed: [] }, r3: null };
      this._prefetchRoundOne(0);
      this.view = 'sara';
    }
    this.render();
  }

  _finish({ withdraw = false, silentView = false } = {}) {
    if (this.finished || !this.session) return;
    this.finished = true;
    this.sound?.stopQuizClip?.();
    clearInterval(this._finalTimer);
    let res;
    if (this.kind === 'who') {
      const w = this.who;
      const lost = !withdraw && w.lost;
      res = this.gameState.finishTvQuiz('who', { correct: w.qi, lost });
      this.result = { prize: res.prize, correct: w.qi, lost, won: w.qi >= WHO_QUIZ.ladder.length, withdraw };
    } else {
      const s = this.sara;
      res = this.gameState.finishTvQuiz('sara', { points: s.points });
      this.result = { prize: res.prize, points: s.points, allSeven: s.r3?.allSeven, withdraw };
    }
    if (!silentView) {
      this.view = 'end';
      this.render();
    }
  }

  // ===== disegno =====
  render() {
    if (!this.root) return;
    const show = TV_QUIZ_SHOWS[this.kind] || TV_QUIZ_SHOWS.who;
    let body = '';
    if (this.view === 'intro') body = this._introHtml();
    else if (this.view === 'who') body = this._whoHtml();
    else if (this.view === 'sara') body = this._saraHtml();
    else body = this._endHtml();
    this.root.innerHTML = `
      <div class="modal-sheet tvq-sheet tvq-${this.kind || 'none'}" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">📺 TV del Berò · In diretta · ⏰ ${this.gameState.clockText}</div>
            <h2 class="modal-title">${show.icon} ${show.name}</h2>
          </div>
          <button type="button" class="modal-close" data-tvq="close">✕</button>
        </div>
        <div class="modal-body tvq-body">${body}</div>
      </div>`;
    this.root.querySelectorAll('[data-tvq]').forEach((b) => b.addEventListener('click', () => this._onAction(b.dataset.tvq, b.dataset)));
  }

  _introHtml() {
    const gs = this.gameState;
    const status = gs.getTvQuizStatus?.();
    if (!status) return '<div class="morning-subcard">Stasera in TV non c’è nessun quiz. Guarda il palinsesto nella scheda 🎤 Quiz della TV.</div>';
    const show = status.show;
    const rules =
      status.kind === 'who'
        ? `<ul class="tvq-rules">
            <li>❓ <strong>15 domande</strong> sempre più difficili: sul gioco, sulla serra, sui fiori e sul muletto.</li>
            <li>🛟 Tre aiuti: <strong>50:50</strong>, <strong>👥 Pubblico</strong> e <strong>📞 Telefona a un amico</strong>.</li>
            <li>🔒 Dopo la 5ª e la 10ª domanda il premio è al sicuro. Puoi ritirarti quando vuoi.</li>
            <li>🏆 In palio fino a <strong>${formatNum(gs.getWhoPrize(15))} €</strong>.</li>
          </ul>`
        : `<ul class="tvq-rules">
            <li>🎹 <strong>La indovino con…</strong>: 5 canzoni della Soundtrack del Berò, si parte da <strong>0,1 secondi</strong>: meno note ti servono, più punti fai.</li>
            <li>🎶 <strong>Il Medley</strong>: 3 canzoni mischiate a pezzetti, trova i titoli giusti (c’è un 🎯 aiuto che toglie 3 titoli sbagliati).</li>
            <li>⏱️ <strong>7×30</strong>: 7 canzoni in 30 secondi. Tutte e 7 = punti raddoppiati!</li>
            <li>✖️ I punti sono il moltiplicatore: ogni punto vale <strong>${formatNum(gs.getSaraPrize(1))} €</strong>.</li>
          </ul>
          ${this.sound?.isAudioMuted?.() ? '<div class="result-banner loss"><div class="result-quote">🔇 L’audio del gioco è spento: riaccendilo per sentire le canzoni!</div></div>' : ''}`;
    return `
      <div class="tvq-stage">
        <div class="tvq-logo">${show.icon}</div>
        <div class="tvq-host">🎙️ Conduce <strong>${show.host}</strong></div>
        <div class="tvq-tag">${show.tagline}</div>
      </div>
      ${rules}
      ${
        status.onAir
          ? `<div class="morning-subcard">🌙 Una puntata per serata: giocare ti porta via <strong>tutta la sera</strong>, poi si va a dormire.</div>
             <button type="button" class="btn-primary tvq-go" data-tvq="start">🎬 Si accendono le luci: comincia!</button>`
          : `<div class="morning-subcard">⏰ ${esc(status.reason)}</div>`
      }`;
  }

  _endHtml() {
    const r = this.result || {};
    const show = TV_QUIZ_SHOWS[this.kind];
    let title;
    let line;
    if (this.kind === 'who') {
      title = r.won ? '🏆 SEI IL BERÒ!' : r.lost ? '❌ Risposta sbagliata!' : '💰 Ti sei ritirato';
      line = r.won
        ? 'Quindici risposte giuste su quindici: il Polpo si inchina!'
        : `Hai risposto giusto a <strong>${r.correct}</strong> domande su 15.`;
    } else {
      title = r.allSeven ? '🎉 7 SU 7! PUNTI RADDOPPIATI!' : '🎤 Fine della puntata!';
      line = `Hai fatto <strong>${r.points}</strong> punti: moltiplicatore <strong>×${r.points}</strong>.`;
    }
    return `
      <div class="tvq-stage end">
        <div class="tvq-logo">${show.icon}</div>
        <div class="tvq-end-title">${title}</div>
        <div class="tvq-tag">${line}</div>
        <div class="tvq-prize ${r.prize > 0 ? 'win' : ''}">${r.prize > 0 ? `+${formatNum(r.prize)} €` : 'Niente premio stavolta'}</div>
        <div class="tvq-tag">🌙 La serata è volata via: è ora di andare a letto.</div>
      </div>
      <button type="button" class="btn-primary" data-tvq="close">📺 Spegni la TV</button>`;
  }

  // ===== Chi vuol essere Berò? =====
  _whoHtml() {
    const gs = this.gameState;
    const w = this.who;
    const q = this.session.questions[w.qi];
    const ladder = gs.getWhoLadder();
    const current = w.qi;
    const ladderHtml = ladder
      .slice()
      .reverse()
      .map(
        (l) => `<li class="${l.safe ? 'safe' : ''} ${l.n === current + 1 ? 'current' : ''} ${l.n <= current ? 'done' : ''}"><span>${l.n}</span><b>${formatNum(l.prize)} €</b></li>`
      )
      .join('');
    const cat = { g: '🎮 Il gioco', s: '🌿 La serra', f: '🌸 I fiori', m: '🚜 Il muletto' }[q.cat] || '❓';
    const answers = q.answers
      .map((a, i) => {
        const removed = w.removed.includes(i);
        let cls = '';
        if (w.locked === i) cls = w.reveal ? (i === q.correct ? 'right' : 'wrong') : 'locked';
        else if (w.reveal && i === q.correct) cls = 'right';
        return `<button type="button" class="tvq-answer ${cls} ${removed ? 'removed' : ''}" data-tvq="who-answer" data-i="${i}" ${removed || w.locked !== null ? 'disabled' : ''}><span class="tvq-letter">${LETTERS[i]}</span><span>${removed ? '' : esc(a)}</span></button>`;
      })
      .join('');
    const used = w.used;
    const busy = w.locked !== null;
    const audience = w.audience
      ? `<div class="tvq-audience">${w.audience
          .map((v, i) => `<div class="tvq-bar"><div class="tvq-bar-fill" style="height:${Math.round(v * 100)}%"></div><span>${LETTERS[i]}</span></div>`)
          .join('')}</div>`
      : '';
    const phone = w.phone ? `<div class="tvq-phone">📞 <strong>${esc(w.phone.name)}</strong>: «${esc(w.phone.line)}»</div>` : '';
    const prizeNow = gs.getWhoPrize(current);
    const safeNow = gs.getWhoSafePrize(current);
    return `
      <div class="tvq-who-grid">
        <div class="tvq-main">
          <div class="tvq-info-line">Domanda <strong>${current + 1}</strong> di 15 · vale <strong>${formatNum(gs.getWhoPrize(current + 1))} €</strong> · al sicuro <strong>${formatNum(safeNow)} €</strong></div>
          <div class="tvq-lifelines">
            <button type="button" class="tvq-life" data-tvq="who-fifty" ${used.fifty || busy ? 'disabled' : ''}>50:50</button>
            <button type="button" class="tvq-life" data-tvq="who-audience" ${used.audience || busy ? 'disabled' : ''}>👥 Pubblico</button>
            <button type="button" class="tvq-life" data-tvq="who-phone" ${used.phone || busy ? 'disabled' : ''}>📞 Amico</button>
          </div>
          <div class="tvq-question"><small>${cat}</small>${esc(q.text)}</div>
          <div class="tvq-answers">${answers}</div>
          ${audience}${phone}
          <button type="button" class="btn-secondary tvq-withdraw" data-tvq="who-withdraw" ${busy ? 'disabled' : ''}>💰 ${current > 0 ? `Ritirati con ${formatNum(prizeNow)} €` : 'Ritirati (senza premio)'}</button>
        </div>
        <ol class="tvq-ladder">${ladderHtml}</ol>
      </div>`;
  }

  async _whoAnswer(i) {
    const w = this.who;
    if (w.locked !== null) return;
    const q = this.session.questions[w.qi];
    w.locked = i;
    this.render();
    this.gameState._emit?.('sound', 'rouletteTick');
    await wait(WHO_QUIZ.revealMs);
    if (!this.isOpen || this.finished) return;
    w.reveal = true;
    this.render();
    const right = i === q.correct;
    this.gameState._emit?.('sound', right ? 'win' : 'loss');
    await wait(right ? 1100 : 1900);
    if (!this.isOpen || this.finished) return;
    if (!right) {
      w.lost = true;
      this._finish();
      return;
    }
    w.qi += 1;
    if (w.qi >= this.session.questions.length) {
      this._finish();
      return;
    }
    Object.assign(w, { removed: [], audience: null, phone: null, locked: null, reveal: false });
    this.render();
  }

  // ===== Saraberò =====
  _saraHtml() {
    const s = this.sara;
    const head = `<div class="tvq-sara-head">
        <div class="tvq-rounds">${[
          ['🎹', 'La indovino con…'],
          ['🎶', 'Il Medley'],
          ['⏱️', '7×30'],
        ]
          .map(([ic, n], k) => `<span class="${s.round === k + 1 ? 'on' : s.round > k + 1 ? 'done' : ''}">${ic} ${n}</span>`)
          .join('')}</div>
        <div class="tvq-points">✖️ ${s.points}</div>
      </div>`;
    if (s.round === 1) return head + this._saraRoundOneHtml();
    if (s.round === 2) return head + this._saraMedleyHtml();
    return head + this._saraFinalHtml();
  }

  _songBtn(opt, action, extra = '') {
    return `<button type="button" class="tvq-answer tvq-song ${extra}" data-tvq="${action}" data-id="${opt.id}"><span class="tvq-letter">${opt.icon || '🎵'}</span><span>${esc(opt.name)}</span></button>`;
  }

  _saraRoundOneHtml() {
    const r = this.sara.r1;
    const song = this.session.roundOne[r.i];
    const sec = SARA_QUIZ.notes[r.step];
    const pts = SARA_QUIZ.notePoints[r.step];
    const lastStep = r.step >= SARA_QUIZ.notes.length - 1;
    if (r.answer) {
      const ok = r.answer === song.id;
      return `
        <div class="result-banner ${ok ? 'win' : 'loss'}"><div class="result-title">${ok ? `✅ Giusta! +${pts} punti` : '❌ Sbagliata!'}</div>
        <div class="result-quote">Era <strong>${song.icon} ${esc(song.name)}</strong>.</div></div>
        <button type="button" class="btn-primary" data-tvq="r1-next">${r.i + 1 < this.session.roundOne.length ? '▶️ Prossima canzone' : '🎶 Passa al Medley'}</button>`;
    }
    return `
      <div class="tvq-info-line">Canzone <strong>${r.i + 1}</strong> di ${this.session.roundOne.length} · adesso vale <strong>${pts} punti</strong></div>
      <div class="tvq-notes">${SARA_QUIZ.notes.map((n, k) => `<span class="${k === r.step ? 'on' : k < r.step ? 'done' : ''}">${String(n).replace('.', ',')}s</span>`).join('')}</div>
      <div class="tvq-listen-row">
        <button type="button" class="btn-primary tvq-play" data-tvq="r1-play" ${r.loading ? 'disabled' : ''}>${r.loading ? '⏳ Un attimo…' : `▶️ ${r.listened ? 'Riascolta' : 'Ascolta'} ${secLabel(sec)}`}</button>
        <button type="button" class="btn-secondary" data-tvq="r1-more" ${lastStep || !r.listened ? 'disabled' : ''}>➕ Altre note (vale ${SARA_QUIZ.notePoints[Math.min(r.step + 1, SARA_QUIZ.notePoints.length - 1)]})</button>
      </div>
      <div class="tvq-answers">${song.options.map((o) => this._songBtn(o, 'r1-pick', r.listened ? '' : 'wait')).join('')}</div>
      ${r.listened ? '' : '<div class="tvq-tag">Ascolta prima le note, poi scegli il titolo.</div>'}`;
  }

  _saraMedleyHtml() {
    const r = this.sara.r2;
    const m = this.session.medley;
    if (r.done) {
      const right = r.picked.filter((id) => m.songs.some((s) => s.id === id)).length;
      const per = r.help ? SARA_QUIZ.medleyHelpPoints : SARA_QUIZ.medleyPoints;
      return `
        <div class="result-banner ${right ? 'win' : 'loss'}"><div class="result-title">${right} su 3 · +${right * per} punti</div>
        <div class="result-quote">Nel Medley c’erano: ${m.songs.map((s) => `<strong>${s.icon} ${esc(s.name)}</strong>`).join(', ')}.</div></div>
        <button type="button" class="btn-primary" data-tvq="r2-next">⏱️ Vai alla finale 7×30</button>`;
    }
    const left = SARA_QUIZ.medleyListens - r.listens;
    return `
      <div class="tvq-info-line">3 canzoni mischiate a pezzetti · scegline <strong>3</strong> · ${r.help ? SARA_QUIZ.medleyHelpPoints : SARA_QUIZ.medleyPoints} ${(r.help ? SARA_QUIZ.medleyHelpPoints : SARA_QUIZ.medleyPoints) === 1 ? 'punto' : 'punti'} a canzone</div>
      <button type="button" class="btn-primary tvq-play" data-tvq="r2-play" ${left <= 0 || r.playing || r.loading ? 'disabled' : ''}>${r.loading ? '⏳ Preparo il medley…' : r.playing ? '🎶 In ascolto…' : `▶️ Ascolta il Medley (${left} ${left === 1 ? 'ascolto' : 'ascolti'})`}</button>
      <div class="tvq-answers tvq-grid8">${m.options
        .map((o) => (r.removed.includes(o.id) ? `<button type="button" class="tvq-answer tvq-song removed" disabled><span class="tvq-letter">✖️</span><span></span></button>` : this._songBtn(o, 'r2-pick', r.picked.includes(o.id) ? 'locked' : r.listens ? '' : 'wait')))
        .join('')}</div>
      <div class="tvq-listen-row">
        <button type="button" class="tvq-life" data-tvq="r2-help" ${r.help || !r.listens ? 'disabled' : ''}>🎯 Aiuto: togli ${SARA_QUIZ.medleyHelpRemove} titoli sbagliati (vale ${SARA_QUIZ.medleyHelpPoints} a canzone)</button>
        <button type="button" class="btn-secondary" data-tvq="r2-confirm" ${r.picked.length === 3 ? '' : 'disabled'}>✅ Conferma (${r.picked.length}/3)</button>
      </div>`;
  }

  _saraFinalHtml() {
    const r = this.sara.r3;
    if (!r || !r.started) {
      return `
        <div class="tvq-stage"><div class="tvq-logo">⏱️</div><div class="tvq-end-title">La finale: 7×30</div>
        <div class="tvq-tag">7 canzoni in 30 secondi. Tocca il titolo giusto, oppure «Passo» per ritrovarla dopo. Tutte e 7 giuste = punti raddoppiati!</div></div>
        <button type="button" class="btn-primary tvq-go" data-tvq="r3-start" ${r?.loading ? 'disabled' : ''}>${r?.loading ? '⏳ Preparo le canzoni…' : '🚀 Via!'}</button>`;
    }
    const song = this.session.final[r.queue[0]];
    const timePct = Math.max(0, r.timeLeft / SARA_QUIZ.finalSec) * 100;
    return `
      <div class="tvq-timer"><div style="width:${timePct}%"></div><span>${Math.ceil(r.timeLeft)}s</span></div>
      <div class="tvq-info-line">Prese <strong>${r.correct}</strong> su ${this.session.final.length} · mancano ${r.queue.length}</div>
      <div class="tvq-answers">${song ? song.options.map((o) => this._songBtn(o, 'r3-pick')).join('') : ''}</div>
      <button type="button" class="btn-secondary" data-tvq="r3-pass" ${r.queue.length > 1 ? '' : 'disabled'}>⏭️ Passo</button>`;
  }

  /** Prepara (in sottofondo) il punto dove la canzone comincia a suonare, per le note da 0,1 s. */
  _prefetchRoundOne(i) {
    for (const k of [i, i + 1]) {
      const song = this.session?.roundOne?.[k];
      if (song) this.sound?.findQuizSoundStart?.(song.src);
    }
  }

  async _playRoundOne() {
    const r = this.sara.r1;
    if (r.loading || r.answer) return;
    const song = this.session.roundOne[r.i];
    r.loading = true;
    this.render();
    const lead = (await this.sound?.findQuizSoundStart?.(song.src)) || 0;
    if (!this.isOpen || this.finished || this.sara.r1 !== r) return;
    r.loading = false;
    r.listened = true;
    this.render();
    this.sound?.playQuizClip?.(song.src, { startSec: lead, seconds: SARA_QUIZ.notes[r.step] });
  }

  async _medleyPlay() {
    const r = this.sara.r2;
    if (r.playing || r.listens >= SARA_QUIZ.medleyListens) return;
    const songs = this.session.medley.songs;
    r.loading = true;
    this.render();
    await Promise.all(songs.map((s) => this.sound?.prepareQuizTrack?.(s.src)));
    const segments = this.session.medley.segments;
    if (!this.isOpen || this.finished) return;
    r.loading = false;
    r.playing = true;
    r.listens += 1;
    this.render();
    for (const s of segments) {
      if (!this.isOpen || this.finished || r.done) return;
      await this.sound?.playQuizClip?.(s.src, { start: s.start, seconds: SARA_QUIZ.medleyClipSec });
      await wait(SARA_QUIZ.medleyClipSec * 1000 + 60);
    }
    r.playing = false;
    if (this.isOpen && !this.finished && this.view === 'sara' && this.sara.round === 2) this.render();
  }

  async _finalStart() {
    const s = this.sara;
    s.r3 = { loading: true, started: false, queue: this.session.final.map((_, k) => k), correct: 0, timeLeft: SARA_QUIZ.finalSec, allSeven: false };
    this.render();
    await Promise.all(this.session.final.map((x) => this.sound?.prepareQuizTrack?.(x.src)));
    if (!this.isOpen || this.finished) return;
    const r = s.r3;
    r.loading = false;
    r.started = true;
    this._playFinalSong();
    let last = performance.now();
    this._finalTimer = setInterval(() => {
      const now = performance.now();
      r.timeLeft -= (now - last) / 1000;
      last = now;
      if (r.timeLeft <= 0) {
        r.timeLeft = 0;
        this._endFinal();
        return;
      }
      const bar = this.root.querySelector('.tvq-timer');
      if (bar) {
        bar.firstElementChild.style.width = `${(r.timeLeft / SARA_QUIZ.finalSec) * 100}%`;
        bar.lastElementChild.textContent = `${Math.ceil(r.timeLeft)}s`;
      }
    }, 100);
    this.render();
  }

  _playFinalSong() {
    const r = this.sara.r3;
    const song = this.session.final[r.queue[0]];
    if (song) this.sound?.playQuizClip?.(song.src, { start: song.start });
  }

  _endFinal() {
    const s = this.sara;
    const r = s.r3;
    if (!r || r.ended) return;
    r.ended = true;
    clearInterval(this._finalTimer);
    this.sound?.stopQuizClip?.();
    s.points += r.correct * SARA_QUIZ.finalPoints;
    if (r.correct >= this.session.final.length) {
      r.allSeven = true;
      s.points *= SARA_QUIZ.finalAllMult;
    }
    this._finish();
  }

  // ===== azioni =====
  _onAction(action, data) {
    const gs = this.gameState;
    if (action === 'close') return this.close();
    if (action === 'start') return this._start();
    if (this.finished) return;
    const w = this.who;
    const s = this.sara;
    switch (action) {
      case 'who-answer':
        this._whoAnswer(Number(data.i));
        break;
      case 'who-fifty': {
        if (w.used.fifty) break;
        const q = this.session.questions[w.qi];
        const wrong = [0, 1, 2, 3].filter((i) => i !== q.correct).sort(() => Math.random() - 0.5);
        w.removed = wrong.slice(0, 2);
        w.used.fifty = true;
        this.render();
        break;
      }
      case 'who-audience':
        if (w.used.audience) break;
        w.audience = gs.whoAudienceVotes(this.session.questions[w.qi], w.removed);
        w.used.audience = true;
        this.render();
        break;
      case 'who-phone':
        if (w.used.phone) break;
        w.phone = gs.whoPhoneFriend(this.session.questions[w.qi], w.removed);
        w.used.phone = true;
        gs._emit?.('sound', 'whatsapp');
        this.render();
        break;
      case 'who-withdraw':
        this._finish({ withdraw: true });
        break;
      case 'r1-play':
        this._playRoundOne();
        break;
      case 'r1-more':
        if (s.r1.step < SARA_QUIZ.notes.length - 1) s.r1.step += 1;
        this._playRoundOne();
        break;
      case 'r1-pick': {
        if (!s.r1.listened || s.r1.answer) break;
        const song = this.session.roundOne[s.r1.i];
        s.r1.answer = data.id;
        this.sound?.stopQuizClip?.();
        if (data.id === song.id) {
          s.points += SARA_QUIZ.notePoints[s.r1.step];
          gs._emit?.('sound', 'win');
        } else gs._emit?.('sound', 'loss');
        this.render();
        break;
      }
      case 'r1-next':
        if (s.r1.i + 1 < this.session.roundOne.length) {
          s.r1 = { i: s.r1.i + 1, step: 0, listened: false, answer: null };
          this._prefetchRoundOne(s.r1.i);
        }
        else s.round = 2;
        this.render();
        break;
      case 'r2-play':
        this._medleyPlay();
        break;
      case 'r2-pick': {
        const r = s.r2;
        if (!r.listens) break;
        if (r.picked.includes(data.id)) r.picked = r.picked.filter((x) => x !== data.id);
        else if (r.picked.length < 3) r.picked.push(data.id);
        this.render();
        break;
      }
      case 'r2-confirm': {
        const r = s.r2;
        if (r.picked.length !== 3) break;
        this.sound?.stopQuizClip?.();
        r.playing = false;
        r.done = true;
        const right = r.picked.filter((id) => this.session.medley.songs.some((x) => x.id === id)).length;
        s.points += right * (r.help ? SARA_QUIZ.medleyHelpPoints : SARA_QUIZ.medleyPoints);
        gs._emit?.('sound', right >= 2 ? 'win' : 'loss');
        this.render();
        break;
      }
      case 'r2-help': {
        const r = s.r2;
        if (r.help || !r.listens) break;
        const real = new Set(this.session.medley.songs.map((x) => x.id));
        const wrong = this.session.medley.options.filter((o) => !real.has(o.id)).map((o) => o.id).sort(() => Math.random() - 0.5);
        r.removed = wrong.slice(0, SARA_QUIZ.medleyHelpRemove);
        r.picked = r.picked.filter((id) => !r.removed.includes(id));
        r.help = true;
        this.render();
        break;
      }
      case 'r2-next':
        s.round = 3;
        this.render();
        break;
      case 'r3-start':
        if (!s.r3?.loading) this._finalStart();
        break;
      case 'r3-pick': {
        const r = s.r3;
        if (!r?.started || r.ended) break;
        const song = this.session.final[r.queue[0]];
        r.queue.shift();
        if (song && data.id === song.id) {
          r.correct += 1;
          gs._emit?.('sound', 'rouletteTick');
        } else gs._emit?.('sound', 'loss');
        if (!r.queue.length) this._endFinal();
        else {
          this._playFinalSong();
          this.render();
        }
        break;
      }
      case 'r3-pass': {
        const r = s.r3;
        if (!r?.started || r.ended || r.queue.length < 2) break;
        r.queue.push(r.queue.shift());
        this._playFinalSong();
        this.render();
        break;
      }
      default:
        break;
    }
  }

  dispose() {
    clearInterval(this._finalTimer);
    this.root?.remove();
    this.root = null;
  }
}

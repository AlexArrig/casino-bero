import { formatNum } from '../game/utils/MoneyFormat.js';

/**
 * Autoplay di tutti i giochi (v5.62.0).
 *
 * Un pulsante nell'intestazione di ogni gioco: "🤖 Auto" sui giochi di abilità (un bot gioca al
 * posto tuo come il giocatore medio) e "⚡ Raffica" sugli altri (rigioca da solo). Si sceglie quante
 * partite e quando fermarsi; ogni partita passa dai pulsanti e dai pagamenti del gioco, quindi
 * puntate, minuti, rank, missioni e Record restano quelli di sempre.
 *
 * Ogni gioco si descrive con un oggetto (vedi AutoPlayGames.js):
 * { id, label, kind: 'auto'|'raffica', root, stake(), ready(), play(), busy(), step?(),
 *   canStart?() → motivo se non si può, wealth?(), option?: { label, values, labels?, def },
 *   stepMs?, pauseMs? }
 */

const PREFS_KEY = 'bero_autoplay_v1';
const ROUNDS = [5, 10, 25, 50];
const LOSS = [5, 10, 25, 0]; // in puntate; 0 = mai

function readPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') || {};
  } catch {
    return {};
  }
}
function writePrefs(p) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export class AutoPlay {
  /**
   * @param {object} gameState
   * @param {() => object|null} resolveGame il gioco aperto adesso (o null)
   */
  constructor(gameState, resolveGame) {
    this.gameState = gameState;
    this.resolveGame = resolveGame;
    this.run = null; // sessione in corso
    this.menuFor = null; // id del gioco con il menù aperto
    this.prefs = readPrefs();
    this._bigWin = false;
    this.panel = document.createElement('div');
    this.panel.className = 'autoplay-panel hidden';
    document.body.appendChild(this.panel);
    this.panel.addEventListener('click', (e) => this._onPanelClick(e));
    gameState.on?.('bigWin', () => {
      if (this.run) this._bigWin = true;
    });
    this._timer = setInterval(() => this._tick(), 120);
    // v5.62.1: le schermate dei giochi si ridisegnano spesso; il pulsante torna subito al suo posto
    // (prima spariva per un attimo e la scheda saltava su e giù).
    this._observer = new MutationObserver(() => {
      const g = this.resolveGame();
      if (g) this._ensureButton(g);
    });
    this._observer.observe(document.body, { childList: true, subtree: true });
  }

  isRunning() {
    return Boolean(this.run);
  }

  // --- pulsante nell'intestazione ---------------------------------------------
  _ensureButton(game) {
    const sheets = [...(game.root?.querySelectorAll('.modal-sheet') || [])].filter((s) => s.offsetParent !== null);
    const sheet = sheets[0];
    if (!sheet) return;
    const header = sheet.querySelector('.modal-header');
    if (!header) return;
    let btn = header.querySelector('.autoplay-btn');
    const label = game.kind === 'auto' ? '🤖 Auto' : '⚡ Raffica';
    if (!btn) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'autoplay-btn';
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleMenu();
      });
      const actions = header.querySelector('.modal-header-actions');
      if (actions) actions.prepend(btn);
      else header.insertBefore(btn, header.querySelector(':scope > .modal-close'));
    }
    const text = this.run ? '⏹ Ferma' : label;
    if (btn.textContent !== text) btn.textContent = text;
    btn.classList.toggle('running', Boolean(this.run));
    btn.title = game.kind === 'auto' ? 'Gioco automatico: gioca il bot al posto tuo' : 'Raffica: rigioca da solo';
  }

  _toggleMenu() {
    if (this.run) {
      this._stop('Fermato da te');
      return;
    }
    const game = this.resolveGame();
    if (!game) return;
    this.menuFor = this.menuFor === game.id ? null : game.id;
    this._renderPanel(game);
  }

  // --- pannello ----------------------------------------------------------------
  _gamePrefs(id) {
    return { rounds: 10, loss: 10, opt: null, stopBig: false, ...(this.prefs[id] || {}) };
  }

  _renderPanel(game) {
    if (this.run) {
      const r = this.run;
      const delta = this._wealth(r.game) - r.startWealth;
      this.panel.className = 'autoplay-panel running';
      this.panel.innerHTML = `
        <div class="ap-row"><strong>${r.game.kind === 'auto' ? '🤖 Gioco automatico' : '⚡ Raffica'} · ${r.game.label}</strong></div>
        <div class="ap-row ap-live">Partita <strong>${Math.min(r.done + (r.inRound ? 1 : 0), r.rounds)}/${r.rounds}</strong>
          · <span class="${delta >= 0 ? 'ap-up' : 'ap-down'}">${delta >= 0 ? '+' : ''}${formatNum(delta)} €</span></div>
        <button type="button" class="btn-secondary ap-stop" data-ap="stop">⏹ Ferma</button>`;
      return;
    }
    if (this.summary) {
      const s = this.summary;
      this.panel.className = 'autoplay-panel';
      this.panel.innerHTML = `
        <div class="ap-row"><strong>${s.kind === 'auto' ? '🤖' : '⚡'} ${s.label}: ${s.done} ${s.done === 1 ? 'partita' : 'partite'}</strong></div>
        <div class="ap-row">Risultato: <strong class="${s.delta >= 0 ? 'ap-up' : 'ap-down'}">${s.delta >= 0 ? '+' : ''}${formatNum(s.delta)} €</strong></div>
        <div class="ap-row ap-why">${s.why}</div>
        <button type="button" class="btn-secondary" data-ap="close">OK</button>`;
      return;
    }
    if (!game || this.menuFor !== game.id) {
      this.panel.className = 'autoplay-panel hidden';
      return;
    }
    const p = this._gamePrefs(game.id);
    const opt = game.option;
    const optVal = opt ? (opt.values.includes(p.opt) ? p.opt : opt.def) : null;
    const stake = game.stake(optVal);
    const reason = game.canStart?.() || null;
    const chip = (key, v, label, on) => `<button type="button" class="stake-btn ${on ? 'active' : ''}" data-ap="${key}" data-v="${v}">${label}</button>`;
    this.panel.className = 'autoplay-panel';
    this.panel.innerHTML = `
      <div class="ap-row"><strong>${game.kind === 'auto' ? '🤖 Gioco automatico' : '⚡ Raffica'} · ${game.label}</strong></div>
      <div class="ap-note">${
        game.kind === 'auto'
          ? 'Il bot gioca al posto tuo come un giocatore medio. Chi gioca bene a mano guadagna di più.'
          : 'Il gioco riparte da solo con la puntata scelta.'
      } Ogni partita costa i suoi minuti come sempre.</div>
      <div class="ap-label">Quante partite</div>
      <div class="stake-row">${(this.gameState.getGrandMasterTier?.(game.id) >= 3 ? [...ROUNDS, 100] : ROUNDS).map((n) => chip('rounds', n, n === 100 ? '100 🎖️' : n, p.rounds === n)).join('')}</div>
      <div class="ap-label">Fermati se perdo</div>
      <div class="stake-row">${LOSS.map((n) => chip('loss', n, n ? `${n}× puntata` : 'Mai', p.loss === n)).join('')}</div>
      ${
        opt
          ? `<div class="ap-label">${opt.label}</div><div class="stake-row">${opt.values
              .map((v, i) => chip('opt', v, opt.labels?.[i] ?? v, optVal === v))
              .join('')}</div>`
          : ''
      }
      <label class="ap-check"><input type="checkbox" data-ap="big" ${p.stopBig ? 'checked' : ''}> Fermati con un colpaccio</label>
      <div class="ap-note">Puntata: <strong>${formatNum(stake)} €</strong>${p.loss ? ` · ti fermi sotto i −${formatNum(stake * p.loss)} €` : ''}. Si ferma anche quando è ora di dormire o finisce il saldo.</div>
      ${reason ? `<div class="ap-note ap-down">${reason}</div>` : ''}
      <div class="ap-actions">
        <button type="button" class="btn-primary" data-ap="start" ${reason || !(stake > 0) ? 'disabled' : ''}>${game.kind === 'auto' ? '🤖 Gioca da solo' : '⚡ Via la Raffica'}</button>
        <button type="button" class="btn-secondary" data-ap="close">Chiudi</button>
      </div>`;
  }

  _onPanelClick(e) {
    const el = e.target.closest('[data-ap]');
    if (!el) return;
    const act = el.dataset.ap;
    const game = this.resolveGame();
    if (act === 'stop') {
      this._stop('Fermato da te');
      return;
    }
    if (act === 'close') {
      this.menuFor = null;
      this.summary = null;
      this._renderPanel(game);
      return;
    }
    if (!game) return;
    const p = this._gamePrefs(game.id);
    if (act === 'rounds' || act === 'loss') p[act] = Number(el.dataset.v);
    if (act === 'opt') p.opt = Number(el.dataset.v);
    if (act === 'big') p.stopBig = Boolean(el.checked);
    this.prefs[game.id] = p;
    writePrefs(this.prefs);
    if (act === 'start') {
      this._start(game, p);
      return;
    }
    this._renderPanel(game);
  }

  // --- sessione ----------------------------------------------------------------
  _wealth(game) {
    return game.wealth ? game.wealth() : Number(this.gameState.money) || 0;
  }

  _start(game, p) {
    const opt = game.option ? (game.option.values.includes(p.opt) ? p.opt : game.option.def) : null;
    this.menuFor = null;
    this.summary = null;
    this._bigWin = false;
    const stake = game.stake(opt);
    this.run = {
      game,
      id: game.id,
      rounds: p.rounds,
      lossLimit: p.loss ? p.loss * stake : 0,
      stopBig: Boolean(p.stopBig),
      opt,
      done: 0,
      inRound: false,
      startWealth: this._wealth(game),
      nextAt: 0,
      lastStep: 0,
    };
    game.onStart?.(opt);
    this._renderPanel(game);
  }

  _stop(why) {
    const r = this.run;
    if (!r) return;
    this.run = null;
    r.game.onStop?.();
    this.summary = {
      label: r.game.label,
      kind: r.game.kind,
      done: r.done,
      delta: this._wealth(r.game) - r.startWealth,
      why,
    };
    this._renderPanel(null);
    clearTimeout(this._summaryTimer);
    this._summaryTimer = setTimeout(() => {
      if (this.run) return;
      this.summary = null;
      this._renderPanel(this.resolveGame());
    }, 9000);
  }

  _tick() {
    const game = this.resolveGame();
    if (game) this._ensureButton(game);
    const r = this.run;
    if (!r) {
      if (this.menuFor && (!game || game.id !== this.menuFor)) {
        this.menuFor = null;
        this._renderPanel(game);
      }
      return;
    }
    // Gioco chiuso o cambiato: si ferma.
    if (!game || game.id !== r.id) {
      this._stop('Hai chiuso il gioco');
      return;
    }
    r.game = game;
    const now = performance.now();
    if (game.busy()) {
      r.inRound = true;
      if (game.step && now - r.lastStep >= (game.stepMs ?? 300)) {
        r.lastStep = now;
        try {
          game.step(r.opt);
        } catch (err) {
          console.warn('[autoplay] step', err);
        }
      }
      this._renderPanel(game);
      return;
    }
    if (r.inRound) {
      r.inRound = false;
      r.done += 1;
      r.nextAt = now + (game.pauseMs ?? 700);
      this._renderPanel(game);
    }
    // Condizioni per fermarsi.
    const lost = r.startWealth - this._wealth(game);
    if (r.done >= r.rounds) return this._stop('Partite finite');
    if (r.lossLimit && lost >= r.lossLimit) return this._stop('Raggiunto il limite di perdita');
    if (this._bigWin && r.stopBig) return this._stop('Colpaccio! Mi fermo per fartelo vedere');
    this._bigWin = false;
    if (this.gameState.isSleepyTime?.()) return this._stop('È ora di dormire');
    if (now < r.nextAt) return;
    if (!game.ready(r.opt)) {
      // Pulsante per giocare spento troppo a lungo (saldo, sonno, gioco cambiato): si ferma.
      r.notReadySince = r.notReadySince || now;
      if (now - r.notReadySince > 5000) this._stop('Il gioco non si può più giocare adesso');
      return;
    }
    r.notReadySince = 0;
    const stakeNow = game.stake(r.opt);
    if (!(stakeNow > 0) || (this.gameState.money < stakeNow && !game.wealth)) return this._stop('Saldo finito');
    const reason = game.canStart?.();
    if (reason) return this._stop(reason);
    let ok = false;
    try {
      ok = game.play(r.opt) !== false;
    } catch (err) {
      console.warn('[autoplay] play', err);
    }
    if (!ok) return this._stop('Non si riesce a giocare');
    r.inRound = true;
    r.lastStep = now;
    this._renderPanel(game);
  }
}

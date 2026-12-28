import { fitGameSheet, registerGameSheet } from './GameSheetFit.js';
import { FAKE_WORK, fakeWorkWindow } from '../game/GameBalance.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === FINGI DI LAVORARE (v5.48.0, Capo della Serra · Autunno) ===
// L'Ispettore passa 10 volte davanti alla porta. Dopo un'attesa a caso guarda una cosa
// (telefono, monitor, piante): bisogna premere l'azione giusta prima che finisca il tempo.
// Muoversi prima del segnale, sbagliare o essere lenti = beccato. Si vince in base ai passaggi
// superati (FAKE_WORK.pays). Tasti 1 / 2 / 3 per le tre azioni.

const WALK_LINES = [
  '👣 Passi nel corridoio…',
  '🚪 La maniglia si muove…',
  '📋 Qualcuno sfoglia dei fogli…',
  '😷 Un colpo di tosse dietro la porta…',
];
const CAUGHT = {
  early: '🙈 Ti sei mosso prima che guardasse: sembrava proprio che stessi nascondendo qualcosa.',
  wrong: '🤦 Azione sbagliata: l’Ispettore guardava da un’altra parte e ti ha visto benissimo.',
  late: '🐢 Troppo lento: l’Ispettore ti ha trovato con gli occhi chiusi.',
};

export class CapoGamesModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.place = 'home';
    this.stake = 0;
    this._run = null;
    this._last = null;
    this._timer = 0;
    this._raf = 0;
    this._onKey = (e) => {
      if (!this.isOpen || !this._run) return;
      const i = ['1', '2', '3'].indexOf(e.key);
      if (i < 0) return;
      e.preventDefault();
      this._press(FAKE_WORK.actions[i].id);
    };
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
    this.root.addEventListener('pointerdown', (e) => {
      const act = e.target.closest('[data-fw]');
      if (act && this._run) {
        e.preventDefault();
        this._press(act.dataset.fw);
      }
    });
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action], [data-stake]');
      if (!btn) return;
      if (btn.dataset.stake) {
        if (this._run) return;
        this.stake = Number(btn.dataset.stake);
        this.render();
        return;
      }
      const a = btn.dataset.action;
      if (a === 'close') this.close();
      else if (a === 'fw-start') this._start();
    });
    window.addEventListener('keydown', this._onKey);
  }

  open(place = 'home') {
    this.place = place === 'office' ? 'office' : 'home';
    this.isOpen = true;
    this._last = null;
    const presets = this.gameState.getGameBetPresets();
    if (!presets.includes(this.stake)) this.stake = this.gameState.resolveDefaultStake(presets, this.stake);
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    // Chiudere a metà vale come fermarsi qui: si incassano i passaggi già superati.
    if (this._run) this._finish('late', true);
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _clearTimers() {
    clearTimeout(this._timer);
    cancelAnimationFrame(this._raf);
    this._timer = 0;
    this._raf = 0;
  }

  _start() {
    const gs = this.gameState;
    if (this._run) return;
    if (!(this.stake > 0) || !gs.canAfford(this.stake)) {
      gs.notify('Fondi insufficienti per questa puntata!', 'error');
      return;
    }
    if (gs.isSleepyTime()) {
      gs.notify(`Sono le ${gs.getBedtimeLabel()}: è ora di andare a letto.`, 'error');
      return;
    }
    this._last = null;
    this._run = { pass: 0, phase: 'walk', cue: null, cueAt: 0, line: WALK_LINES[0] };
    this.render();
    this._nextPass();
  }

  _nextPass() {
    const r = this._run;
    if (!r) return;
    r.phase = 'walk';
    r.cue = null;
    r.line = WALK_LINES[Math.floor(Math.random() * WALK_LINES.length)];
    this._paint();
    const wait = FAKE_WORK.cueDelayMin + Math.random() * (FAKE_WORK.cueDelayMax - FAKE_WORK.cueDelayMin);
    this._timer = setTimeout(() => this._showCue(), wait * 1000);
  }

  _showCue() {
    const r = this._run;
    if (!r) return;
    r.phase = 'cue';
    r.cue = FAKE_WORK.actions[Math.floor(Math.random() * FAKE_WORK.actions.length)];
    r.window = fakeWorkWindow(r.pass);
    this._paint();
    r.cueAt = performance.now();
    const tick = (now) => {
      if (!this._run || this._run.phase !== 'cue') return;
      const left = Math.max(0, 1 - (now - r.cueAt) / 1000 / r.window);
      const bar = this.root.querySelector('.fw-timer-fill');
      if (bar) bar.style.transform = `scaleX(${left})`;
      if (left <= 0) {
        this._finish('late');
        return;
      }
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _press(id) {
    const r = this._run;
    if (!r) return;
    if (r.phase === 'walk') {
      this._finish('early');
      return;
    }
    if (r.phase !== 'cue') return;
    if (id !== r.cue.id) {
      this._finish('wrong');
      return;
    }
    this._clearTimers();
    r.pass += 1;
    this.gameState._emit?.('sound', 'click');
    if (r.pass >= FAKE_WORK.passes) {
      this._finish('perfect');
      return;
    }
    r.phase = 'ok';
    r.line = `✅ ${r.cue.label}: perfetto, sembri il dipendente del mese.`;
    this._paint();
    this._timer = setTimeout(() => this._nextPass(), 550);
  }

  _finish(why, silent = false) {
    const r = this._run;
    this._clearTimers();
    this._run = null;
    if (!r) return;
    const res = this.gameState.recordFakeWorkRound(this.stake, r.pass);
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      if (!silent) this.render();
      return;
    }
    const crazy = this.gameState.takeCrazyBonus?.('fakeWork');
    const perfect = why === 'perfect';
    this._last = {
      res,
      crazy,
      win: res.payout > res.stake,
      text: perfect
        ? '🏆 Dieci passaggi su dieci: l’Ispettore scrive “dipendente modello” sul taccuino.'
        : `${CAUGHT[why] || CAUGHT.late} Hai retto ${r.pass} passaggi su ${FAKE_WORK.passes}.${res.office ? ' Il Sospetto del Consiglio sale un po’.' : ''}`,
    };
    if (!silent) this.render();
  }

  _stageHtml() {
    const r = this._run;
    if (!r) {
      const l = this._last;
      return `<div class="fw-door">${l ? (l.win ? '😎' : '😳') : '🚪'}</div><div class="fw-line">${l ? `${l.res.passes}/${FAKE_WORK.passes} passaggi` : 'Pronto a fingere'}</div>`;
    }
    if (r.phase === 'cue') {
      return `<div class="fw-door cue">🕵️${r.cue.icon}</div><div class="fw-line cue">L’Ispettore ${r.cue.cue}!</div><div class="fw-timer"><div class="fw-timer-fill"></div></div>`;
    }
    return `<div class="fw-door">🚪</div><div class="fw-line">${r.line}</div><div class="fw-timer idle"></div>`;
  }

  _paint() {
    const st = this.root.querySelector('.fw-stage');
    if (st) {
      st.className = `fw-stage ${this._run?.phase || ''}`;
      st.innerHTML = this._stageHtml();
    }
    const p = this.root.querySelector('.fw-pass');
    if (p && this._run) p.textContent = `Passaggio ${Math.min(FAKE_WORK.passes, this._run.pass + 1)} di ${FAKE_WORK.passes}`;
    this.root.querySelectorAll('.fw-ladder-step').forEach((el) => {
      el.classList.toggle('reached', Boolean(this._run) && Number(el.dataset.n) <= this._run.pass);
    });
  }

  render() {
    const gs = this.gameState;
    const presets = gs.getGameBetPresets();
    const r = this._run;
    const money = gs.money;
    const winMult = gs.getMercoldiMultiplier?.() || 1;
    const stakeBtns = presets
      .map((amt) => `<button type="button" class="stake-btn ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${r || money < amt ? 'disabled' : ''}>${formatNum(amt)} €</button>`)
      .join('');
    const last = this._last;
    const ladder = FAKE_WORK.pays
      .map((m, n) => (m > 0 ? `<div class="fw-ladder-step ${r && n <= r.pass ? 'reached' : ''}" data-n="${n}"><b>${n}</b><span>×${(m * winMult).toFixed(2)}</span></div>` : ''))
      .join('');
    const placeLine =
      this.place === 'office'
        ? '🏢 Ufficio del Capo al Maffucci: conta come presenza in serra. Se ti beccano, il Consiglio se lo segna.'
        : '📊 Scrivania dell’Alibi: ti alleni alla Reggia, con l’Ispettore immaginario.';
    const deltaTxt = last?.res?.ok ? (last.res.delta >= 0 ? `+${formatNum(last.res.delta)} € netti` : `${formatNum(last.res.delta)} €`) : '';
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet fw-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">🕵️ Fingi di Lavorare · Capo della Serra</div>
            <h2 class="modal-title">${r ? '<span class="fw-pass">Passaggio 1 di 10</span>' : 'Sembra impegnato, Capo'}</h2>
          </div>
          <div class="modal-header-actions">
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="game-action-bar">
            <div class="stake-section">
              <div class="stake-header"><span>Posta in gioco: <strong>${formatNum(this.stake)} €</strong></span></div>
              <div class="stake-row">${stakeBtns}</div>
            </div>
            ${
              r
                ? `<div class="fw-actions">${FAKE_WORK.actions
                    .map((a, i) => `<button type="button" class="fw-act" data-fw="${a.id}"><span class="fw-act-icon">${a.icon}</span><span>${a.label}</span><kbd>${i + 1}</kbd></button>`)
                    .join('')}</div>`
                : `<button type="button" class="btn-primary big-tap-btn" data-action="fw-start" ${money < this.stake || !(this.stake > 0) ? 'disabled' : ''}>🕵️ Comincia a fingere (${formatNum(this.stake)} €)</button>`
            }
          </div>
          <div class="fw-stage ${r?.phase || ''}">${this._stageHtml()}</div>
          <div class="fw-ladder">${ladder}</div>
          <div>
            ${
              last
                ? `<div class="result-banner ${last.win ? 'win' : 'loss'}">
                    <div class="result-title">${last.win ? '🎉' : last.res.payout > 0 ? '😅' : '💥'} ${deltaTxt}</div>
                    <div class="result-quote">${last.text}</div>
                    ${last.crazy ? `<div class="result-quote cw-win-line">${last.crazy.text}</div>` : ''}
                  </div>`
                : '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>'
            }
          </div>
          <div class="morning-subcard">${placeLine}<br><small>Aspetta che l’Ispettore guardi qualcosa, poi premi l’azione giusta (tasti 1, 2, 3). Muoverti prima è sospetto. Ogni passaggio è più veloce.</small></div>
        </div>
      </div>`;
    fitGameSheet(this.root);
  }
}

import { fitGameSheet, registerGameSheet } from './GameSheetFit.js';
import { napCatchPoint, napClimbSpeed, NAP_RULES } from '../game/GameBalance.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === PISOLINO FURTIVO (v5.47.0, Capo della Serra) ===
// Il Berò si addormenta e il moltiplicatore sale: bisogna svegliarsi (incassare) prima che entri
// qualcuno. Il momento in cui ti beccano è deciso al via (napCatchPoint) e i rumori sono solo
// spettacolo, estratti a parte: non dicono niente su quando entra qualcuno.

const NOISES = [
  '👣 Passi nel corridoio…',
  '🚪 Una porta che cigola…',
  '😷 Qualcuno tossisce…',
  '📱 Vibra un telefono…',
  '🐦 Un merlo sul davanzale…',
  '🧑‍🌾 Dudu canticchia in lontananza…',
  '🚜 Il muletto fa retromarcia…',
  '☕ La macchinetta del caffè…',
];
const CATCHERS = {
  home: ['👨 Il Babbo apre la porta: “Ma sei a casa?!”', '🧑‍🌾 Dudu Uno entra: “Capo, dormi?”', '🕵️ Un consigliere passa “per caso”…'],
  office: ['🕵️ Un consigliere apre la porta dell’ufficio…', '👩‍💼 La segretaria entra con i fogli da firmare…', '🧑‍🌾 Dudu Uno bussa: “Capo, il Consiglio!”'],
};

export class NapModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.place = 'home';
    this.stake = 0;
    this._run = null;
    this._raf = 0;
    this._last = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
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
      else if (a === 'nap-start') this._start();
      else if (a === 'nap-wake') this._wake();
    });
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
    // Chiudere a metà pisolino = ti hanno beccato (niente uscite gratis).
    if (this._run) this._caught(true);
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _start() {
    const gs = this.gameState;
    if (this._run) return;
    if (!(this.stake > 0) || !gs.canAfford(this.stake)) {
      gs.notify('Fondi insufficienti per questa puntata!', 'error');
      return;
    }
    if (gs.isSleepyTime()) {
      gs.notify(`Sono le ${gs.getBedtimeLabel()}: niente pisolino, vai a letto davvero.`, 'error');
      return;
    }
    this._last = null;
    this._run = { mult: 1, catchAt: napCatchPoint(), noise: '', noiseT: 0, t: performance.now() };
    this.render();
    const tick = (now) => {
      const r = this._run;
      if (!r || !this.isOpen) return;
      const dt = Math.min(0.1, (now - r.t) / 1000);
      r.t = now;
      r.mult = Math.min(NAP_RULES.maxMult, r.mult + napClimbSpeed(r.mult) * dt);
      r.noiseT += dt;
      if (r.noiseT >= NAP_RULES.noiseEverySec) {
        r.noiseT = 0;
        r.noise = Math.random() < NAP_RULES.noiseChance ? NOISES[Math.floor(Math.random() * NOISES.length)] : '';
      }
      if (r.mult >= r.catchAt) {
        this._caught();
        return;
      }
      this._paintRun();
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  _wake() {
    const r = this._run;
    if (!r) return;
    cancelAnimationFrame(this._raf);
    this._run = null;
    const mult = Math.floor(r.mult * 100) / 100;
    const res = this.gameState.recordNapRound(this.stake, this.stake * mult, { mult });
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      this.render();
      return;
    }
    const crazy = this.gameState.takeCrazyBonus?.('nap');
    this._last = { win: true, mult, res, crazy, text: `⏰ Ti svegli a ×${mult.toFixed(2)}, fresco come una rosa. Nessuno ha visto niente.` };
    this.render();
  }

  _caught(silent = false) {
    const r = this._run;
    cancelAnimationFrame(this._raf);
    this._run = null;
    const res = this.gameState.recordNapRound(this.stake, 0, { mult: r?.catchAt || 1 });
    const who = CATCHERS[this.place];
    this._last = {
      win: false,
      mult: r?.catchAt || 1,
      res,
      text: `${who[Math.floor(Math.random() * who.length)]} Ti hanno beccato a ×${(r?.catchAt || 1).toFixed(2)}!${this.place === 'office' ? ' Il Sospetto del Consiglio sale un po’.' : ''}`,
    };
    if (!silent) this.render();
  }

  _paintRun() {
    const r = this._run;
    const m = this.root.querySelector('.nap-mult');
    if (m) m.textContent = `×${r.mult.toFixed(2)}`;
    const n = this.root.querySelector('.nap-noise');
    if (n) n.textContent = r.noise || ' ';
    const z = this.root.querySelector('.nap-zzz');
    if (z) z.textContent = '💤'.repeat(1 + (Math.floor(r.mult * 2) % 3));
  }

  render() {
    const gs = this.gameState;
    const presets = gs.getGameBetPresets();
    const r = this._run;
    const money = gs.money;
    const stakeBtns = presets
      .map((amt) => `<button type="button" class="stake-btn ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${r || money < amt ? 'disabled' : ''}>${formatNum(amt)} €</button>`)
      .join('');
    const last = this._last;
    const placeLine =
      this.place === 'office'
        ? '🏢 Ufficio del Capo al Maffucci: il pisolino conta come presenza in serra. Se ti beccano, però, il Consiglio se ne ricorda.'
        : '👑 Chaise longue della Sala dei Banchetti: alla Reggia nessuno ti fa la morale (o quasi).';
    const deltaTxt = last?.res?.ok
      ? last.res.delta >= 0
        ? `+${formatNum(last.res.delta)} € netti`
        : `${formatNum(last.res.delta)} €`
      : '';
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet nap-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">😴 Pisolino Furtivo · Capo della Serra</div>
            <h2 class="modal-title">${r ? 'Shhh… il Berò dorme' : 'Chiudi gli occhi, ma non troppo'}</h2>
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
                ? '<button type="button" class="btn-primary big-tap-btn nap-wake" data-action="nap-wake">⏰ SVEGLIATI!</button>'
                : `<button type="button" class="btn-primary big-tap-btn" data-action="nap-start" ${money < this.stake || !(this.stake > 0) ? 'disabled' : ''}>😴 Chiudi gli occhi (${formatNum(this.stake)} €)</button>`
            }
          </div>
          <div class="nap-stage ${r ? 'sleeping' : ''}">
            <div class="nap-zzz">${r ? '💤' : last ? (last.win ? '😎' : '😳') : '🛋️'}</div>
            <div class="nap-mult">${r ? `×${r.mult.toFixed(2)}` : last ? `×${last.mult.toFixed(2)}` : '×1.00'}</div>
            <div class="nap-noise">${r ? r.noise || ' ' : ' '}</div>
          </div>
          <div>
            ${
              last
                ? `<div class="result-banner ${last.win ? 'win' : 'loss'}">
                    <div class="result-title">${last.win ? '🎉' : '💥'} ${deltaTxt}</div>
                    <div class="result-quote">${last.text}</div>
                    ${last.crazy ? `<div class="result-quote cw-win-line">${last.crazy.text}</div>` : ''}
                  </div>`
                : '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>'
            }
          </div>
          <div class="morning-subcard">${placeLine}<br><small>Più dormi, più sale il moltiplicatore. Svegliati prima che entri qualcuno: i rumori non sempre vogliono dire qualcosa.</small></div>
        </div>
      </div>`;
    fitGameSheet(this.root);
  }
}

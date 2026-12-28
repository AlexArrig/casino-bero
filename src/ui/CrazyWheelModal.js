import { CRAZY_WHEEL, RANKED_GAMES } from '../game/GameBalance.js';

// Ruota Pazza del Berò (v5.23.0): 1 giro al giorno in Cucina.
// 1) estrae un moltiplicatore basso (2–10x) e uno alto (10–100x)
// 2) il giro "Pazzo" sceglie quale dei due vale
// 3) la ruota dei giochi sceglie il minigioco: prime 5 vincite di oggi × moltiplicatore.
// Il risultato è deciso e salvato subito da GameState.spinCrazyWheel(): qui c'è solo lo spettacolo.

const CRAZY_PATTERN = ['low', 'low', 'low', 'high', 'low', 'low', 'low', 'high'];
const LOW_COLORS = ['#1d4ed8', '#0e7490'];
const HIGH_COLOR = '#d97706';
const GAME_COLORS = ['#be123c', '#7c3aed', '#0369a1', '#15803d', '#b45309', '#9d174d', '#4338ca', '#0f766e', '#a16207', '#6d28d9', '#b91c1c'];
// v5.42.2: via di mezzo tra la girata lenta (~12 s) e quella troppo rapida (~6 s): ~9 s, con Salta.
const SPIN_MS = 2700;

const gameMeta = (key) => RANKED_GAMES.find((g) => g.key === key) || { key, icon: '🎮', name: key };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function wheelHtml(segments, ref) {
  const n = segments.length;
  const step = 360 / n;
  const stops = segments.map((s, i) => `${s.color} ${i * step}deg ${(i + 1) * step}deg`).join(', ');
  const labels = segments
    .map(
      (s, i) =>
        `<span class="cw-label" style="transform: rotate(${(i + 0.5) * step}deg);"><b>${s.label}</b></span>`
    )
    .join('');
  return `
    <div class="cw-wheel-wrap">
      <div class="cw-pointer">▼</div>
      <div class="cw-wheel-clip"><div class="cw-wheel" data-ref="${ref}" style="background: conic-gradient(${stops});">${labels}<div class="cw-hub">🎡</div></div></div>
    </div>`;
}

export class CrazyWheelModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this._spinning = false;
    this._token = 0;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root && !this._spinning) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
    this.isOpen = true;
    this._spinning = false;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this._token += 1;
    this._spinning = false;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _header(kicker) {
    return `
      <div class="modal-header">
        <div>
          <div class="modal-kicker">${kicker}</div>
          <h2 class="modal-title">🎡 Ruota Pazza del Berò</h2>
        </div>
        <button type="button" class="modal-close" data-action="close">✕</button>
      </div>`;
  }

  _bind() {
    this.root.querySelectorAll('[data-action="close"]').forEach((b) => b.addEventListener('click', () => this.close()));
    this.root.querySelector('[data-action="cw-spin"]')?.addEventListener('click', () => this._spin());
    this.root.querySelector('[data-action="cw-discard"]')?.addEventListener('click', () => {
      if (this._spinning) return;
      this.gameState.discardCrazyWheel();
      this.render();
    });
  }

  _resultCard(cw) {
    if (cw.discarded) {
      const gd = cw.game ? gameMeta(cw.game) : null;
      return `
      <div class="cw-result">
        <div class="cw-result-mult">🗑️</div>
        <div class="cw-result-game">${gd ? `${gd.icon} ${gd.name} · ×${cw.mult}` : 'Giro saltato'}</div>
        <div class="cw-result-note">Ruota Pazza scartata per oggi. Domani la rigiri, anche sullo stesso gioco!</div>
      </div>`;
    }
    const g = gameMeta(cw.game);
    const left = Math.max(0, cw.winsLeft ?? 0);
    const done = left <= 0;
    return `
      <div class="cw-result ${cw.isHigh ? 'is-high' : ''}">
        <div class="cw-result-mult">×${cw.mult}</div>
        <div class="cw-result-game">${g.icon} ${g.name}</div>
        <div class="cw-result-note">${
          done
            ? 'Hai già usato tutte le vincite potenziate di oggi. Torna domani!'
            : `Le prossime <strong>${left} ${left === 1 ? 'vincita' : 'vincite'}</strong> a ${g.name} di oggi valgono <strong>×${cw.mult}</strong>.`
        }</div>
        <div class="cw-pips">${Array.from({ length: CRAZY_WHEEL.boostedWins }, (_, i) => `<span class="${i < CRAZY_WHEEL.boostedWins - left ? 'used' : ''}"></span>`).join('')}</div>
      </div>`;
  }

  render() {
    if (!this.isOpen || !this.root || this._spinning) return;
    const gs = this.gameState;
    const today = gs.getCrazyWheelToday();

    if (today) {
      this.root.innerHTML = `
        <div class="modal-sheet cw-sheet" data-balance>
          ${this._header('Cucina · 1 giro al giorno')}
          <div class="modal-body">
            ${this._resultCard(today)}
            ${!today.discarded && today.winsLeft > 0 ? '<button type="button" class="btn-secondary" data-action="cw-discard">🗑️ Scarta la Ruota di oggi (domani la rigiri)</button>' : ''}
            <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
          </div>
        </div>`;
      this._bind();
      return;
    }

    const can = gs.canSpinCrazyWheel();
    const prev = gs.crazyWheel && gs.crazyWheel.day === gs.dayNumber - 1 && !gs.crazyWheel.discarded ? gameMeta(gs.crazyWheel.game) : null;
    this.root.innerHTML = `
      <div class="modal-sheet cw-sheet" data-balance>
        ${this._header('Cucina · 1 giro gratis al giorno')}
        <div class="modal-body">
          <div class="cw-steps">
            <div><span>1</span><p>Escono un moltiplicatore <strong>basso</strong> (×2–×10) e uno <strong>alto</strong> (×10–×100)</p></div>
            <div><span>2</span><p>Il <strong>Giro Pazzo</strong> decide quale dei due vale</p></div>
            <div><span>3</span><p>La ruota dei giochi sceglie il minigioco: le <strong>prime ${CRAZY_WHEEL.boostedWins} vincite</strong> di oggi valgono il moltiplicatore</p></div>
          </div>
          ${prev ? `<div class="cw-note">🚫 Ieri è uscito ${prev.icon} ${prev.name}: oggi non può ripetersi.</div>` : ''}
          ${!can.ok ? `<div class="result-banner info"><div class="result-quote">${can.reason}</div></div>` : ''}
          <button type="button" class="btn-primary big-tap-btn" data-action="cw-spin" ${can.ok ? '' : 'disabled'}>🎡 Gira la Ruota Pazza!</button>
          <button type="button" class="btn-secondary" data-action="cw-discard">🗑️ Salta la Ruota di oggi</button>
        </div>
      </div>`;
    this._bind();
  }

  async _spin() {
    if (this._spinning) return;
    const gs = this.gameState;
    const prev = gs.crazyWheel && gs.crazyWheel.day === gs.dayNumber - 1 && !gs.crazyWheel.discarded ? gs.crazyWheel.game : '';
    const res = gs.spinCrazyWheel();
    if (!res.ok) return this.render();
    this._spinning = true;
    const token = ++this._token;
    const alive = () => this.isOpen && token === this._token;
    gs._emit?.('sound', 'click');

    // === 1) I due moltiplicatori ===
    this.root.innerHTML = `
      <div class="modal-sheet cw-sheet" data-balance>
        ${this._header('Estrazione dei moltiplicatori…')}
        <div class="modal-body">
          <div class="cw-mults">
            <div class="cw-mult-box"><small>Basso</small><b data-ref="low">×?</b></div>
            <div class="cw-mult-box high"><small>Alto</small><b data-ref="high">×?</b></div>
          </div>
          <div data-ref="stage"></div>
          <button type="button" class="btn-secondary cw-skip-btn" data-action="cw-skip">⏭️ Salta · vedi subito il risultato</button>
        </div>
      </div>`;
    this.root.querySelector('[data-action="close"]').addEventListener('click', () => this.close());
    this.root.querySelector('[data-action="cw-skip"]').addEventListener('click', () => {
      if (!alive()) return;
      this._token += 1;
      gs._emit?.('sound', res.isHigh ? 'jackpot' : 'win');
      this._showSpinResult(res);
    });
    const lowEl = this.root.querySelector('[data-ref="low"]');
    const highEl = this.root.querySelector('[data-ref="high"]');
    const t0 = performance.now();
    while (performance.now() - t0 < 1200) {
      if (!alive()) return;
      lowEl.textContent = `×${2 + Math.floor(Math.random() * 9)}`;
      highEl.textContent = `×${10 + 5 * Math.floor(Math.random() * 19)}`;
      await wait(90);
    }
    lowEl.textContent = `×${res.low}`;
    gs._emit?.('sound', 'win');
    await wait(350);
    if (!alive()) return;
    highEl.textContent = `×${res.high}`;
    gs._emit?.('sound', 'win');
    await wait(550);
    if (!alive()) return;

    // === 2) Giro Pazzo: basso o alto? ===
    const stage = this.root.querySelector('[data-ref="stage"]');
    const crazySegs = CRAZY_PATTERN.map((k, i) => ({
      kind: k,
      label: k === 'high' ? `×${res.high}` : `×${res.low}`,
      color: k === 'high' ? HIGH_COLOR : LOW_COLORS[i % 2],
    }));
    stage.innerHTML = `<div class="cw-stage-title">⚡ GIRO PAZZO</div>${wheelHtml(crazySegs, 'crazy')}`;
    const want = res.isHigh ? 'high' : 'low';
    const candidates = crazySegs.map((s, i) => (s.kind === want ? i : -1)).filter((i) => i >= 0);
    await this._spinTo(stage.querySelector('[data-ref="crazy"]'), candidates[Math.floor(Math.random() * candidates.length)], crazySegs.length);
    if (!alive()) return;
    this.root.querySelectorAll('.cw-mult-box').forEach((el) => el.classList.add('dim'));
    this.root.querySelector(res.isHigh ? '.cw-mult-box.high' : '.cw-mult-box:not(.high)')?.classList.replace('dim', 'win');
    gs._emit?.('sound', res.isHigh ? 'jackpot' : 'win');
    if (res.isHigh) gs._emit?.('confetti');
    await wait(850);
    if (!alive()) return;

    // === 3) Ruota dei giochi ===
    const pool = CRAZY_WHEEL.games.filter((g) => g !== prev);
    const gameSegs = pool.map((k, i) => ({ key: k, label: gameMeta(k).icon, color: GAME_COLORS[i % GAME_COLORS.length] }));
    stage.innerHTML = `<div class="cw-stage-title">🕹️ Su quale gioco? ×${res.mult}</div>${wheelHtml(gameSegs, 'games')}`;
    await this._spinTo(stage.querySelector('[data-ref="games"]'), Math.max(0, pool.indexOf(res.game)), gameSegs.length);
    if (!alive()) return;
    gs._emit?.('sound', 'jackpot');
    gs._emit?.('confetti');
    await wait(600);
    if (!alive()) return;
    this._showSpinResult(res);
  }

  /** Schermata finale della girata (anche dal pulsante Salta). */
  _showSpinResult(res) {
    const gs = this.gameState;
    this._spinning = false;
    this.root.innerHTML = `
      <div class="modal-sheet cw-sheet" data-balance>
        ${this._header('Il risultato di oggi')}
        <div class="modal-body">
          ${this._resultCard(gs.getCrazyWheelToday() || res)}
          <button type="button" class="btn-primary" data-action="close">Andiamo a giocare! 🎮</button>
        </div>
      </div>`;
    this._bind();
  }

  async _spinTo(wheel, index, n) {
    if (!wheel) return;
    const step = 360 / n;
    const jitter = (Math.random() - 0.5) * step * 0.6;
    const target = 360 * 5 - (index + 0.5) * step + jitter;
    wheel.style.transition = 'none';
    wheel.style.transform = 'rotate(0deg)';
    void wheel.offsetWidth;
    wheel.style.transition = `transform ${SPIN_MS}ms cubic-bezier(0.12, 0.7, 0.12, 1)`;
    wheel.style.transform = `rotate(${target}deg)`;
    await wait(SPIN_MS + 80);
  }

  dispose() {
    this._token += 1;
    this.root?.remove();
  }
}

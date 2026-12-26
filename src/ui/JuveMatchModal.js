import { MAX_JUVE_BET } from '../game/GameState.js';
import { getJuveExactScoreOdds, JUVE_1X2_ODDS, JUVE_COACH } from '../game/data/juveSquad2026.js';

const JUVE_STAKE_PRESETS = [50, 100, 250, 500, 1000];
const EXACT_PRESETS = [
  [1, 0],
  [2, 0],
  [2, 1],
  [3, 1],
  [1, 1],
  [0, 1],
];

export class JuveMatchModal {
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
    this._result = null;
    this._error = '';

    // Stato bolletta pre-partita
    this._mode = '1x2'; // '1x2' | 'exact' | 'none'
    this._pick1x2 = '1'; // '1' | 'X' | '2'
    this._exactJuve = 2;
    this._exactOpp = 1;
    this._stake = 100;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
    this._result = null;
    this._error = '';
    this._mode = this.gameState.money >= 50 ? '1x2' : 'none';
    this._pick1x2 = '1';
    this._exactJuve = 2;
    this._exactOpp = 1;
    this._stake = Math.min(100, Math.max(0, this.gameState.money));
    if (this._stake === 0 && this.gameState.money > 0) {
      this._stake = Math.min(this.gameState.money, MAX_JUVE_BET);
    }
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const gs = this.gameState;
    const match = gs.juveMatch;
    const opp = this._result?.opponent || match?.opponent || 'Avversario';
    const kickoff = match?.kickoffLabel || gs.clockText;
    const maxBet = Math.min(gs.money, MAX_JUVE_BET);

    let bodyHtml = '';

    if (this._result) {
      const r = this._result;
      const tone = r.outcome === 'win' ? 'win' : r.outcome === 'draw' ? 'info' : 'loss';
      const scorersHtml =
        r.scorers && r.scorers.length > 0
          ? `<div class="juve-scorers">⚽ Marcatori Juve: <strong>${r.scorers.join(' · ')}</strong></div>`
          : '';
      const championsHtml =
        r.outcome === 'win'
          ? `
            <div class="juve-champions-box">
              <div class="juve-champions-title">🎶 THE CHAMPIOOONS! (+15% Morale oggi)</div>
              <div class="juve-champions-sub">Inno di Tony Britten / Handel (Zadok the Priest) sparato a palla in salotto!</div>
              <button type="button" class="btn-secondary" data-action="replay-champions">🔊 Riascolta "The Champions!"</button>
            </div>
          `
          : '';
      const blameHtml =
        r.blame
          ? `
            <div class="juve-blame-card">
              <div class="juve-blame-kicker">🚨 COLPEVOLE DELLA SCONFITTA · -15% MORALE OGGI</div>
              <div class="juve-blame-player">#${r.blame.player.number} ${r.blame.player.name} <span>(${r.blame.player.role})</span></div>
              <div class="juve-blame-detail">${r.blame.detail}</div>
            </div>
          `
          : '';
      const betRecapHtml =
        r.betMode !== 'none'
          ? `
            <div class="morning-subcard">
              🎫 <strong>Bolletta (${r.betLabel} · ${r.betOdds}x):</strong>
              ${
                r.betWon
                  ? `<strong style="color:#2ed573">VINTA! +${r.payout.toLocaleString('it-IT')} €</strong> (puntati ${r.betStake.toLocaleString('it-IT')} €)`
                  : `<strong style="color:#f87171">PERSA</strong> (-${r.betStake.toLocaleString('it-IT')} €)`
              }
            </div>
          `
          : '';

      bodyHtml = `
        <div class="juve-scoreboard">
          <div class="juve-team">
            <span>⚫⚪ JUVENTUS</span>
            <strong>${r.juveGoals}</strong>
          </div>
          <div class="juve-vs">FINALE</div>
          <div class="juve-team">
            <span>⚽ ${opp.toUpperCase()}</span>
            <strong>${r.oppGoals}</strong>
          </div>
        </div>
        ${scorersHtml}

        <div class="result-banner ${tone}">
          <div class="result-title">
            ${r.outcome === 'win' ? '🏆 FINO ALLA FINE! VITTORIA!' : r.outcome === 'draw' ? '🤝 PAREGGIO AL 90°' : '😤 DISASTRO BIANCONERO!'}
          </div>
          <div class="result-quote">${r.summary}</div>
        </div>

        ${championsHtml}
        ${blameHtml}
        ${betRecapHtml}

        <div class="morning-subcard">
          ⏰ Ora sono le <strong>${gs.clockText}</strong> · Saldo: <strong>${gs.money.toLocaleString('it-IT')} €</strong>. Tutte le attività della casa sono di nuovo sbloccate!
        </div>

        <button type="button" class="btn-primary" data-action="close">Torna in Casa</button>
      `;
    } else if (gs.isJuventusMatchActive()) {
      const safeStake = this._mode === 'none' ? 0 : Math.min(Math.max(0, this._stake), maxBet);
      const currentOdds =
        this._mode === '1x2'
          ? JUVE_1X2_ODDS[this._pick1x2] || 2.1
          : this._mode === 'exact'
            ? getJuveExactScoreOdds(this._exactJuve, this._exactOpp)
            : 0;
      const estWin =
        safeStake > 0 && currentOdds > 0
          ? Math.round(safeStake * currentOdds * gs.getMercoldiMultiplier() * gs.getEffortMultiplier())
          : 0;

      const modeBodyHtml =
        this._mode === '1x2'
          ? `
            <div class="juve-pick-grid">
              <button type="button" class="juve-pick-btn ${this._pick1x2 === '1' ? 'active' : ''}" data-action="pick-1x2" data-val="1">
                <strong>1</strong>
                <span>Vince Juve</span>
                <em>${JUVE_1X2_ODDS['1']}x</em>
              </button>
              <button type="button" class="juve-pick-btn ${this._pick1x2 === 'X' ? 'active' : ''}" data-action="pick-1x2" data-val="X">
                <strong>X</strong>
                <span>Pareggio</span>
                <em>${JUVE_1X2_ODDS.X}x</em>
              </button>
              <button type="button" class="juve-pick-btn ${this._pick1x2 === '2' ? 'active' : ''}" data-action="pick-1x2" data-val="2">
                <strong>2</strong>
                <span>Vince ${opp}</span>
                <em>${JUVE_1X2_ODDS['2']}x</em>
              </button>
            </div>
          `
          : this._mode === 'exact'
            ? `
              <div class="juve-exact-picker">
                <div class="juve-exact-col">
                  <span>⚫⚪ JUVENTUS</span>
                  <div class="juve-stepper">
                    <button type="button" class="stake-btn" data-action="exact-j" data-delta="-1">−</button>
                    <strong>${this._exactJuve}</strong>
                    <button type="button" class="stake-btn" data-action="exact-j" data-delta="1">+</button>
                  </div>
                </div>
                <div class="juve-exact-mid">
                  <div class="juve-exact-odds">${currentOdds}x</div>
                  <small>MOLTIPLICATORE</small>
                </div>
                <div class="juve-exact-col">
                  <span>⚽ ${opp.toUpperCase()}</span>
                  <div class="juve-stepper">
                    <button type="button" class="stake-btn" data-action="exact-o" data-delta="-1">−</button>
                    <strong>${this._exactOpp}</strong>
                    <button type="button" class="stake-btn" data-action="exact-o" data-delta="1">+</button>
                  </div>
                </div>
              </div>
              <div class="juve-preset-row">
                ${EXACT_PRESETS.map(
                  ([j, o]) => `
                    <button type="button" class="stake-btn ${this._exactJuve === j && this._exactOpp === o ? 'active' : ''}" data-action="exact-preset" data-j="${j}" data-o="${o}">
                      ${j}-${o} (${getJuveExactScoreOdds(j, o)}x)
                    </button>
                  `
                ).join('')}
              </div>
            `
            : `<div class="morning-subcard">📺 Modalità Solo Tifo: non punti soldi, ma prendi comunque <strong>+15% morale</strong> se la Juve vince (con inno <em>THE CHAMPIOOONS!</em>) o <strong>-15% morale</strong> se perde!</div>`;

      const stakeHtml =
        this._mode !== 'none'
          ? `
            <div class="juve-stake-box">
              <div class="juve-stake-head">
                <span>Puntata (max ${MAX_JUVE_BET.toLocaleString('it-IT')} € · saldo ${gs.money.toLocaleString('it-IT')} €)</span>
                <strong>Vincita: +${estWin.toLocaleString('it-IT')} €</strong>
              </div>
              <div class="stake-row">
                ${JUVE_STAKE_PRESETS.map(
                  (amt) => `
                    <button type="button" class="stake-btn ${safeStake === amt ? 'active' : ''}" data-action="stake" data-val="${amt}" ${gs.money >= amt ? '' : 'disabled'}>
                      ${amt}€
                    </button>
                  `
                ).join('')}
                <button type="button" class="stake-btn ${safeStake === maxBet && maxBet > 0 ? 'active' : ''}" data-action="stake-max" ${maxBet > 0 ? '' : 'disabled'}>
                  MAX
                </button>
              </div>
            </div>
          `
          : '';

      const canSubmit = this._mode === 'none' || (safeStake > 0 && gs.money >= safeStake);
      bodyHtml = `
        <div class="juve-scoreboard">
          <div class="juve-team">
            <span>⚫⚪ JUVENTUS</span>
            <strong>LIVE</strong>
          </div>
          <div class="juve-vs">VS</div>
          <div class="juve-team">
            <span>⚽ ${opp.toUpperCase()}</span>
            <strong>${kickoff}</strong>
          </div>
        </div>

        <div class="morning-subcard">
          📺 <strong>TUTTO FERMO!</strong> Gioca la Juventus di <strong>${JUVE_COACH}</strong> contro <strong>${opp}</strong> (+1h45m)!
          <br/><small>🏆 Vittoria Juve: <strong>+15% morale</strong> + <em>THE CHAMPIOOONS!</em> · 😤 Sconfitta: <strong>-15% morale</strong> (e scopri chi è il titolare colpevole!)</small>
        </div>

        ${this._error ? `<div class="result-banner loss"><div class="result-quote">${this._error}</div></div>` : ''}

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this._mode === '1x2' ? 'active' : ''}" data-action="mode" data-mode="1x2"><span>⚽ 1X2 (Base)</span></button>
          <button type="button" class="meal-tab ${this._mode === 'exact' ? 'active' : ''}" data-action="mode" data-mode="exact"><span>🎯 Risultato Esatto</span></button>
          <button type="button" class="meal-tab ${this._mode === 'none' ? 'active' : ''}" data-action="mode" data-mode="none"><span>📺 Solo Tifo</span></button>
        </div>

        ${modeBodyHtml}
        ${stakeHtml}

        <button type="button" class="btn-primary" data-action="watch" ${canSubmit ? '' : 'disabled'}>
          ${
            this._mode === 'none'
              ? '📺 Guarda la Partita Gratis (+1h45m)'
              : `📺 Punta ${safeStake.toLocaleString('it-IT')} € (${currentOdds}x) & Guarda la Partita!`
          }
        </button>
      `;
    } else {
      bodyHtml = `
        <div class="morning-subcard">
          La partita della Juventus è già terminata o non è ancora iniziata!
        </div>
        <button type="button" class="btn-primary" data-action="close">Chiudi</button>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet juve-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">⚫⚪ Juventus 2026-27 (${JUVE_COACH}) · Diretta TV</div>
            <h2 class="modal-title">⚽ Juventus vs ${opp}</h2>
            <div class="modal-sub">Giorno ${gs.dayNumber} · ${gs.weekdayName} · ${gs.clockText}</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
      </div>
    `;

    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'mode') {
          this._mode = btn.dataset.mode;
          this._error = '';
          if (this._mode !== 'none' && this._stake <= 0 && maxBet > 0) {
            this._stake = Math.min(100, maxBet);
          }
          this.render();
          return;
        }
        if (action === 'pick-1x2') {
          this._pick1x2 = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'exact-j') {
          this._exactJuve = Math.max(0, Math.min(4, this._exactJuve + Number(btn.dataset.delta)));
          this.render();
          return;
        }
        if (action === 'exact-o') {
          this._exactOpp = Math.max(0, Math.min(4, this._exactOpp + Number(btn.dataset.delta)));
          this.render();
          return;
        }
        if (action === 'exact-preset') {
          this._exactJuve = Number(btn.dataset.j);
          this._exactOpp = Number(btn.dataset.o);
          this.render();
          return;
        }
        if (action === 'stake') {
          this._stake = Number(btn.dataset.val);
          this.render();
          return;
        }
        if (action === 'stake-max') {
          this._stake = maxBet;
          this.render();
          return;
        }
        if (action === 'replay-champions') {
          this.gameState.emitSound('champions');
          return;
        }
        if (action === 'watch') {
          const res = this.gameState.watchJuventusMatch({
            mode: this._mode,
            pick1x2: this._pick1x2,
            exactJuve: this._exactJuve,
            exactOpp: this._exactOpp,
            stake: this._mode === 'none' ? 0 : Math.min(this._stake, maxBet),
          });
          if (res.ok) {
            this._error = '';
            this._result = res;
          } else {
            this._error = res.message || 'Impossibile piazzare la scommessa.';
          }
          this.render();
        }
      });
    });
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

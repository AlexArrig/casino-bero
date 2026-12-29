import { formatNum } from '../game/utils/MoneyFormat.js';
export class DaySummaryModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onConfirmSleep: () => void, onCancel: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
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
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onCancel?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const s = this.gameState.getDaySummarySnapshot();
    const deltaSign = s.netDelta >= 0 ? '+' : '';
    const deltaColor = s.netDelta >= 0 ? '#2ed573' : '#ff6b81';

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">📊 Diario di Fine Giornata</div>
            <h2 class="modal-title">🌙 Fine Giorno ${s.dayNumber} · ${s.weekdayName}</h2>
            <div class="modal-sub">Ora di andare a letto (${s.clockText})</div>
          </div>
          <button type="button" class="modal-close" data-action="cancel">✕</button>
        </div>

        <div class="modal-body">
          <div class="summary-grid">
            <div class="summary-tile">
              <span>💶 Bilancio Oggi</span>
              <strong style="color:${deltaColor}">${deltaSign}${formatNum(s.netDelta)} €</strong>
            </div>
            <div class="summary-tile">
              <span>🏦 Saldo Finale</span>
              <strong>${formatNum(s.endMoney)} €</strong>
            </div>
            <div class="summary-tile">
              <span>🍝 Pasti Presi</span>
              <strong>${s.mealsWon}/${s.mealsPlayed}</strong>
            </div>
            <div class="summary-tile">
              <span>⚡ Azioni Fatte</span>
              <strong>${s.actionsCount}</strong>
            </div>
            <div class="summary-tile">
              <span>🚗 Rocket League</span>
              <strong>${s.rlRank}</strong>
            </div>
            <div class="summary-tile">
              <span>🐙 PolpoCoin</span>
              <strong>${formatNum(s.polpoPrice)} €</strong>
            </div>
          </div>

          ${
            s.willOversleepAt5Am
              ? `<div class="result-banner loss"><div class="result-title">🦉 Nottata fino alle 05:00!</div><div class="result-quote">Hai tirato tardi fino all’alba... chissà a che ora ti svegli domani!</div></div>`
              : ''
          }
          ${
            s.canPullAllNighter
              ? `<div class="result-banner info"><div class="result-title">🦉 Sono le 02:00! Vuoi fare Nottata?</div><div class="result-quote">Puoi tirare dritto fino alle <strong>05:00</strong>... ma domani potresti pentirtene!</div></div>`
              : ''
          }
          ${
            s.willTriggerLazy
              ? `<div class="result-banner loss"><div class="result-title">😴 Troppo Riposo!</div><div class="result-quote">Non hai combinato nulla oggi: a dormire troppo si perde il ritmo...</div></div>`
              : ''
          }
          ${
            s.billsDue > 0
              ? `<div class="morning-subcard">🧾 Ricorda: hai ancora <strong>${formatNum(s.billsDue)} €</strong> di bollette da pagare in Spese/VIP.</div>`
              : ''
          }
          ${
            s.jeepDebt > 0
              ? `<div class="morning-subcard">🚙 Residuo finanziamento Jeep Avenger: <strong>${formatNum(s.jeepDebt)} €</strong> (rata domani: ${formatNum(Math.min(this.gameState.jeep?.dailyRate || 0, s.jeepDebt))} €).</div>`
              : ''
          }

          <div class="result-actions">
            ${
              s.canPullAllNighter
                ? `<button type="button" class="btn-primary" data-action="allnighter">
                    🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)
                  </button>`
                : ''
            }
            <button type="button" class="${s.canPullAllNighter ? 'btn-secondary' : 'btn-primary'}" data-action="confirm">
              ☀️ Dormi e Inizia Giorno ${s.dayNumber + 1}
            </button>
            <button type="button" class="btn-secondary" data-action="cancel">
              Resta ancora sveglio
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('[data-action="allnighter"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onAllNighter?.();
    });
    this.root.querySelector('[data-action="confirm"]')?.addEventListener('click', () => {
      this.isOpen = false;
      this.root.classList.add('hidden');
      this.callbacks.onConfirmSleep?.();
    });
    this.root.querySelectorAll('[data-action="cancel"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

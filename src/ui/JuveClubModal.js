import { formatNum } from '../game/utils/MoneyFormat.js';
import { fitGameSheet } from './GameSheetFit.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// === JUVENTUS DEL BERÒ (v5.59.0) ===
// Da Capo della Serra le quote comprate nelle Ascensioni passate diventano un posto in società:
// compri altre quote (Presidente al 51%, Proprietario al 100%), scegli la tattica, fai mercato,
// rifai lo stadio e incassi i dividendi ogni lunedì.
export class JuveClubModal {
  constructor(container, gameState, callbacks = {}) {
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
      if (e.target === this.root) return this.close();
      const btn = e.target.closest('[data-jc]');
      if (!btn || btn.disabled) return;
      const gs = this.gameState;
      const act = btn.dataset.jc;
      let res = null;
      if (act === 'close') return this.close();
      if (act === 'shares') res = gs.buyJuveShares();
      else if (act === 'tactic') res = gs.setJuveTactic(btn.dataset.id);
      else if (act === 'sign') res = gs.signJuvePlayer(btn.dataset.id);
      else if (act === 'stadium') res = gs.upgradeJuveStadium();
      if (res && !res.ok && res.message) gs.notify(res.message, 'error');
      this.render();
    });
    this.container.appendChild(this.root);
    this.gameState.on?.('stateChange', () => this.isOpen && this.render());
  }

  open() {
    if (!this.gameState.isJuveClubUnlocked()) {
      this.gameState.notify('⚫⚪ La Juventus la dirige solo un capo del Maffucci.', 'info');
      return;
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
    if (!this.isOpen) return;
    const gs = this.gameState;
    const st = gs.getJuveClubStatus();
    if (!st) return;
    const money = gs.money;
    const strengthBar = Array.from({ length: st.maxStrength }, (_, i) => `<span class="jc-pip ${i < st.strength ? 'on' : ''}"></span>`).join('');
    const nextMatch = gs.juveMatch ? `Prossima partita: <strong>Juventus – ${esc(gs.juveMatch.opponent)}</strong> alle ${esc(gs.juveMatch.kickoffLabel || '')}` : 'La Juve gioca nel weekend.';
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet jc-sheet">
        <div class="modal-header">
          <h2>⚫⚪ Juventus del Berò</h2>
          <button type="button" class="modal-close" data-jc="close">✕</button>
        </div>
        <div class="jc-head">
          <div class="jc-role">${st.role.icon} <strong>${st.role.name}</strong></div>
          <div class="jc-stake"><div class="jc-stake-fill" style="width:${st.stake}%"></div><span>${st.stake}% delle quote</span></div>
          <div class="jc-sub">Le quote delle Ascensioni passate ti hanno dato un posto in società: ora la Juve la dirigi da remoto.</div>
        </div>

        <div class="jc-row">
          <div class="jc-box">
            <div class="jc-box-title">📈 Quote societarie</div>
            ${
              st.stake >= 100
                ? '<div class="jc-note">👑 La Juventus è tutta tua.</div>'
                : `<button type="button" class="btn-primary" data-jc="shares" ${money >= st.sharePrice ? '' : 'disabled'}>Compra +${st.sharePack}% · ${formatNum(st.sharePrice)} €</button>
                   <div class="jc-note">Mercato dal ${st.signAt}% · Presidente dal ${st.presidentAt}% · Proprietario al 100%</div>`
            }
          </div>
          <div class="jc-box">
            <div class="jc-box-title">💶 Dividendi del lunedì</div>
            <div class="jc-big">${formatNum(st.weekDividend)} €</div>
            <div class="jc-note">Crescono con le quote, lo stadio e le vittorie della settimana (${st.weekWins} finora).${st.lastDividend ? ` Ultimi: ${formatNum(st.lastDividend)} €.` : ''}</div>
          </div>
        </div>

        <div class="jc-box">
          <div class="jc-box-title">🧠 Tattica della prossima partita</div>
          <div class="jc-tactics">
            ${st.tactics
              .map((t) => `<button type="button" class="stake-btn ${st.tactic === t.id ? 'active' : ''}" data-jc="tactic" data-id="${t.id}">${t.icon} ${esc(t.name)}<small>${esc(t.desc)}</small></button>`)
              .join('')}
          </div>
          <div class="jc-note">💪 Forza della squadra: <span class="jc-pips">${strengthBar}</span> · ${nextMatch}</div>
          <div class="jc-note">Le quote delle scommesse seguono la tua squadra: più è forte, meno paga la vittoria.</div>
        </div>

        <div class="jc-box">
          <div class="jc-box-title">✍️ Mercato ${st.signedThisWeek ? '· riapre lunedì' : '· un acquisto a settimana'}</div>
          <div class="jc-market">
            ${st.signings
              .map(
                (s) => `<div class="jc-player ${s.owned ? 'owned' : ''}">
                  <span>${s.icon} <strong>${esc(s.name)}</strong> <small>${esc(s.role)} · forza +${s.str}</small></span>
                  ${s.owned ? '<em>In rosa</em>' : `<button type="button" class="stake-btn" data-jc="sign" data-id="${s.id}" ${st.canSign && money >= s.price ? '' : 'disabled'}>${formatNum(s.price)} €</button>`}
                </div>`
              )
              .join('')}
          </div>
          ${st.stake < st.signAt ? `<div class="jc-note">🔒 Il mercato si apre con il ${st.signAt}% delle quote.</div>` : ''}
        </div>

        <div class="jc-row">
          <div class="jc-box">
            <div class="jc-box-title">🏟️ Stadio${st.stadiumPct ? ` · dividendi +${st.stadiumPct}%` : ''}</div>
            ${
              st.nextStadium
                ? `<button type="button" class="stake-btn" data-jc="stadium" ${st.canStadium && money >= st.nextStadium.price ? '' : 'disabled'}>${esc(st.nextStadium.name)} · ${formatNum(st.nextStadium.price)} €</button>
                   ${st.stake < st.presidentAt ? `<div class="jc-note">🔒 Lo stadio lo rifà il Presidente (${st.presidentAt}%).</div>` : ''}`
                : '<div class="jc-note">Stadio al massimo: è il più bello d’Italia.</div>'
            }
          </div>
          <div class="jc-box">
            <div class="jc-box-title">🏆 Stagione ${st.season}</div>
            <div class="jc-note"><strong>${st.points} punti</strong> · ${st.wins}V ${st.draws}N ${st.losses}P · ${st.played}/${st.seasonMatches} partite</div>
            <div class="jc-note">Scudetto con ${st.scudettoPoints} punti · Scudetti vinti: ${st.scudetti}</div>
          </div>
        </div>
      </div>`;
    fitGameSheet(this.root);
  }
}

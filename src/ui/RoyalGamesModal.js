import { fitGameSheet, registerGameSheet, royalSwitchButton } from './GameSheetFit.js';
import {
  GAME_MINUTES,
  ROYAL_ROULETTE,
  ROYAL_SLOT,
  ROYAL_SLOT_LINES,
  SLOT_SYMBOLS,
  KING_BANK,
  royalRouletteSpin,
  royalSlotSpin,
} from '../game/GameBalance.js';
import { handTotal } from '../game/KingBankEngine.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === GIOCHI REALI (v5.48.0, Capo della Serra · Autunno) ===
// Sala dei Banchetti: Slot del Re (5×5, 9 linee), Roulette Imperiale (due ruote) e Banco del Re
// (il Berò fa il banco a Blackjack contro 3 bot). Aviator Reale e Tavolo del Re usano i loro
// modali con l'opzione royal. Puntate: le solite 3 più la puntata del Re (getRoyalBetPresets).

const SYM = Object.fromEntries(SLOT_SYMBOLS.map((s) => [s.id, s]));
const COLORS = {
  red: { icon: '🔴', name: 'Rosso' },
  black: { icon: '⚫', name: 'Nero' },
  green: { icon: '🟢', name: 'Verde' },
};
const RESULT_TXT = { bj: 'Blackjack!', win: 'vince', lose: 'perde', push: 'pari', bust: 'sballa' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export class RoyalGamesModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'slot';
    this.stake = 0;
    this.bet = 'red';
    this._busy = false;
    this._last = null;
    this._token = 0;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action], [data-stake], [data-bet]');
      if (!btn || this._busy) {
        if (btn?.dataset.action === 'close') this.close();
        return;
      }
      if (btn.dataset.stake) {
        this.stake = Number(btn.dataset.stake);
        this.render();
        return;
      }
      if (btn.dataset.bet) {
        this.bet = btn.dataset.bet;
        this.render();
        return;
      }
      const a = btn.dataset.action;
      if (a === 'close') this.close();
      else if (a === 'slot-spin') this._spinSlot();
      else if (a === 'rou-spin') this._spinRoulette();
      else if (a === 'bank-deal') this._dealBank();
    });
  }

  // --- ⚡ Raffica (v5.62.0) ---------------------------------------------------------------
  autoKind() {
    return 'raffica';
  }

  _autoBtn() {
    const act = { slot: 'slot-spin', roulette: 'rou-spin', bank: 'bank-deal' }[this.view];
    const btn = this.root?.querySelector(`[data-action="${act}"]`);
    return btn && !btn.disabled ? btn : null;
  }

  autoReady() {
    return !this._busy && Boolean(this._autoBtn());
  }

  autoPlay() {
    const btn = this._autoBtn();
    if (!btn) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    return Boolean(this._busy);
  }

  open(view = 'slot') {
    this.view = ['slot', 'roulette', 'bank'].includes(view) ? view : 'slot';
    this.isOpen = true;
    this._last = null;
    this._busy = false;
    const presets = this.gameState.getRoyalBetPresets();
    if (!presets.includes(this.stake)) this.stake = this.gameState.resolveDefaultStake(presets, this.stake);
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this._token += 1; // ferma le animazioni in corso (il risultato è già pagato)
    this._busy = false;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _canPlay() {
    const gs = this.gameState;
    if (!(this.stake > 0) || !gs.canAfford(this.stake)) {
      gs.notify('Fondi insufficienti per questa puntata!', 'error');
      return false;
    }
    return true;
  }

  // --- Slot del Re -------------------------------------------------------------
  async _spinSlot() {
    if (!this._canPlay()) return;
    const spin = royalSlotSpin();
    const res = this.gameState.recordRoyalRound('slots', this.stake, spin.mult, { minutes: GAME_MINUTES.royalSlot });
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      return;
    }
    const token = ++this._token;
    this._busy = true;
    this._last = null;
    this._spinning = true;
    this.render();
    const ids = SLOT_SYMBOLS.map((s) => s.id);
    const cells = [...this.root.querySelectorAll('.rs-cell')];
    for (let f = 0; f < 9; f += 1) {
      cells.forEach((c) => (c.textContent = SYM[ids[Math.floor(Math.random() * ids.length)]].label));
      await wait(70);
      if (token !== this._token) return;
    }
    this._spinning = false;
    this._busy = false;
    this._last = { kind: 'slot', spin, res, crazy: this.gameState.takeCrazyBonus?.('slots') };
    this.render();
  }

  _slotHtml() {
    const gs = this.gameState;
    const l = this._last?.kind === 'slot' ? this._last : null;
    const grid = l?.spin.grid;
    const hit = new Set();
    for (const w of l?.spin.wins || []) {
      const line = ROYAL_SLOT_LINES[w.line];
      for (let r = 0; r < w.run; r += 1) hit.add(`${r}-${line[r]}`);
    }
    let cellsHtml = '';
    for (let row = 0; row < ROYAL_SLOT.rows; row += 1)
      for (let reel = 0; reel < ROYAL_SLOT.reels; reel += 1) {
        const id = grid ? grid[reel][row] : SLOT_SYMBOLS[(row + reel) % SLOT_SYMBOLS.length].id;
        cellsHtml += `<div class="rs-cell ${hit.has(`${reel}-${row}`) ? 'hit' : ''}">${SYM[id].label}</div>`;
      }
    const wm = gs.getGameWinMultiplier('slots');
    const paysHtml = SLOT_SYMBOLS.map(
      (s) =>
        `<div class="rs-pay"><span>${s.label}</span>${[3, 4, 5]
          .map((k) => `<small>${k}× <b>×${formatNum(Math.round(((ROYAL_SLOT.pays[s.id][k] * wm) / ROYAL_SLOT_LINES.length) * 100) / 100)}</b></small>`)
          .join('')}</div>`
    ).join('');
    return {
      kicker: '🎰 Slot del Re · versione Reale del Capo',
      title: 'Cinque rulli, nove linee',
      action: `<button type="button" class="btn-primary big-tap-btn" data-action="slot-spin" ${this._busy ? 'disabled' : ''}>🎰 Gira i rulli (${formatNum(this.stake)} €)</button>`,
      body: `<div class="rs-grid ${this._spinning ? 'spinning' : ''}">${cellsHtml}</div>
        <div class="rs-pays">${paysHtml}</div>
        <small class="rs-note">Paga la fila di 3, 4 o 5 simboli uguali da sinistra su 9 linee (righe, diagonali e V). Cinque 🍳 su una linea = 👑 Jackpot della Reggia.</small>`,
      result: l ? this._resultHtml(l.res, l.spin.jackpot ? '👑 JACKPOT DELLA REGGIA!' : l.spin.wins.length ? `${l.spin.wins.length} ${l.spin.wins.length === 1 ? 'linea vincente' : 'linee vincenti'}` : 'Niente stavolta: i rulli del Re sono capricciosi.', l.crazy) : '',
      rank: 'slots',
    };
  }

  // --- Roulette Imperiale -------------------------------------------------------
  async _spinRoulette() {
    if (!this._canPlay()) return;
    const spin = royalRouletteSpin(Math.random, this.bet);
    const res = this.gameState.recordRoyalRound('roulette', this.stake, spin.mult);
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      return;
    }
    const token = ++this._token;
    this._busy = true;
    this._last = null;
    this._spinning = true;
    this.render();
    await wait(1500);
    if (token !== this._token) return;
    this._spinning = false;
    this._busy = false;
    this._last = { kind: 'roulette', spin, bet: this.bet, res, crazy: this.gameState.takeCrazyBonus?.('roulette') };
    this.render();
  }

  _rouletteHtml() {
    const gs = this.gameState;
    const l = this._last?.kind === 'roulette' ? this._last : null;
    const wm = gs.getGameWinMultiplier('roulette');
    const bets = Object.entries(ROYAL_ROULETTE.bets)
      .map(([id, b]) => {
        const c = COLORS[id];
        return `<button type="button" class="decision-card rr-bet rr-${id} ${this.bet === id ? 'active' : ''}" data-bet="${id}" ${this._busy ? 'disabled' : ''}>
          <div class="decision-head"><span>${c.icon} ${c.name}</span><span class="decision-tag">×${formatNum(Math.round(b.quote * wm * 100) / 100)} a ruota</span></div>
          <div class="decision-desc">👑 Doppietta Imperiale: ×${formatNum(Math.round(b.bonus * wm * 100) / 100)} della puntata in più</div>
        </button>`;
      })
      .join('');
    const wheel = (i) => {
      const col = l ? l.spin.wheels[i] : null;
      return `<div class="rr-wheel ${this._spinning ? 'spin' : ''} ${col ? `is-${col}` : ''} ${col && col === l.bet ? 'hit' : ''}"><span>${col ? COLORS[col].icon : '🎡'}</span></div>`;
    };
    const txt = l ? (l.spin.doppietta ? '👑 DOPPIETTA IMPERIALE: tutte e due le ruote sul tuo colore!' : l.spin.hits ? 'Una ruota su due fa il tuo colore.' : 'Nessuna ruota sul tuo colore.') : '';
    return {
      kicker: '🎡 Roulette Imperiale · versione Reale del Capo',
      title: 'Due ruote, un colore',
      action: `<button type="button" class="btn-primary big-tap-btn" data-action="rou-spin" ${this._busy ? 'disabled' : ''}>🎡 Gira le due ruote (${formatNum(this.stake)} €)</button>`,
      body: `<div class="rr-wheels">${wheel(0)}${wheel(1)}</div><div class="rr-bets">${bets}</div>
        <small class="rs-note">La puntata si divide a metà sulle due ruote. Se tutte e due fanno il tuo colore arriva la Doppietta Imperiale.</small>`,
      result: l ? this._resultHtml(l.res, txt, l.crazy) : '',
      rank: 'roulette',
    };
  }

  // --- Banco del Re ---------------------------------------------------------------
  async _dealBank() {
    if (!this._canPlay()) return;
    const res = this.gameState.playKingBankRound(this.stake);
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      return;
    }
    const token = ++this._token;
    this._busy = true;
    const round = res.round;
    // Mostra la mano un pezzo alla volta: carte dei bot, poi il banco che pesca.
    const show = { dealer: 1, players: round.players.map(() => 2), done: false };
    this._last = { kind: 'bank', round, res, show };
    this.render();
    const maxP = Math.max(...round.players.map((p) => p.cards.length));
    for (let k = 3; k <= maxP; k += 1) {
      await wait(420);
      if (token !== this._token) return;
      round.players.forEach((p, i) => (show.players[i] = Math.min(p.cards.length, k)));
      this.render();
    }
    for (let k = 2; k <= round.dealer.length; k += 1) {
      await wait(480);
      if (token !== this._token) return;
      show.dealer = k;
      this.render();
    }
    await wait(300);
    if (token !== this._token) return;
    show.done = true;
    this._busy = false;
    this._last.crazy = this.gameState.takeCrazyBonus?.('kingBank');
    this.render();
  }

  _cardHtml(c) {
    return `<span class="kb-card ${c.red ? 'red' : ''}">${c.rank}<small>${c.suit}</small></span>`;
  }

  _bankHtml() {
    const l = this._last?.kind === 'bank' ? this._last : null;
    const r = l?.round;
    const show = l?.show;
    const dealerCards = r ? r.dealer.slice(0, show.dealer) : [];
    const hidden = r && show.dealer < 2 ? '<span class="kb-card back">🂠</span>' : '';
    const seats = (r ? r.players : KING_BANK.names.map((b) => ({ ...b, cards: [] })))
      .map((p, i) => {
        const cards = r ? p.cards.slice(0, show.players[i]) : [];
        const tot = cards.length ? handTotal(cards).total : '';
        const res = show?.done ? `<div class="kb-res ${p.net > 0 ? 'loss' : p.net < 0 ? 'win' : ''}">${RESULT_TXT[p.result] || ''}${p.net ? ` · ${p.net > 0 ? '−' : '+'}${formatNum(Math.abs(Math.round(p.net)))} €` : ''}</div>` : '';
        return `<div class="kb-seat"><div class="kb-name">${p.icon} ${p.name}</div><div class="kb-cards">${cards.map((c) => this._cardHtml(c)).join('') || '<span class="kb-card empty"></span>'}</div><div class="kb-total">${tot}</div>${res}</div>`;
      })
      .join('');
    const dealerTot = dealerCards.length ? handTotal(dealerCards).total : '';
    const bankLine = show?.done
      ? r.bankNet >= 0
        ? `Il banco incassa ${formatNum(Math.round(r.bankNet))} €`
        : `Il banco paga ${formatNum(Math.round(-r.bankNet))} €`
      : '';
    return {
      kicker: '♠️ Banco del Re · versione Reale del Capo',
      title: 'Stavolta il banco sei tu',
      action: `<button type="button" class="btn-primary big-tap-btn" data-action="bank-deal" ${this._busy ? 'disabled' : ''}>♠️ Apri il banco e distribuisci (fondo ${formatNum(this.stake)} €)</button>`,
      body: `<div class="kb-table">
          <div class="kb-dealer"><div class="kb-name">👑 Il Berò (banco)</div><div class="kb-cards">${dealerCards.map((c) => this._cardHtml(c)).join('')}${hidden}</div><div class="kb-total">${dealerTot}</div></div>
          <div class="kb-seats">${seats}</div>
        </div>
        <small class="rs-note">Metti il fondo del banco: ognuno dei ${KING_BANK.bots} ospiti punta una parte del fondo. Il banco sta su ${KING_BANK.dealerStandAt}; al Banco del Re il Blackjack degli ospiti paga 6 a 5.</small>`,
      result: show?.done ? this._resultHtml(l.res, bankLine, l.crazy) : '',
      rank: null,
    };
  }

  _resultHtml(res, text, crazy) {
    const win = res.delta > 0;
    const delta = res.delta >= 0 ? `+${formatNum(res.delta)} € netti` : `${formatNum(res.delta)} €`;
    return `<div class="result-banner ${win ? 'win' : 'loss'}"><div class="result-title">${win ? '🎉' : res.payout > 0 ? '😅' : '💥'} ${delta}</div><div class="result-quote">${text}</div>${crazy ? `<div class="result-quote cw-win-line">${crazy.text}</div>` : ''}</div>`;
  }

  render() {
    const gs = this.gameState;
    const presets = gs.getRoyalBetPresets();
    const v = this.view === 'roulette' ? this._rouletteHtml() : this.view === 'bank' ? this._bankHtml() : this._slotHtml();
    const stakeBtns = presets
      .map((amt, i) => `<button type="button" class="stake-btn ${i === presets.length - 1 ? 'royal' : ''} ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${this._busy || gs.money < amt ? 'disabled' : ''}>${i === presets.length - 1 ? '👑 ' : ''}${formatNum(amt)} €</button>`)
      .join('');
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet royal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${v.kicker}</div>
            <h2 class="modal-title">${v.title}</h2>
          </div>
          <div class="modal-header-actions">
            ${this.view === 'bank' ? '' : royalSwitchButton(gs, this.view, true, this._busy)}
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body">
          ${v.rank ? `<div class="royal-rank">🏅 Rank ${gs.getGameRank(v.rank)} della ${v.rank === 'slots' ? 'Slot' : 'Roulette'} (lo stesso del gioco in Sala Giochi) · vincite ×${gs.getGameWinMultiplier(v.rank).toFixed(2)} già nelle quote</div>` : ''}
          <div class="game-action-bar">
            <div class="stake-section">
              <div class="stake-header"><span>Posta in gioco: <strong>${formatNum(this.stake)} €</strong></span><small>👑 = puntata del Re</small></div>
              <div class="stake-row">${stakeBtns}</div>
            </div>
            ${v.action}
          </div>
          <div>${v.result || '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>'}</div>
          ${v.body}
        </div>
      </div>`;
    fitGameSheet(this.root);
  }
}

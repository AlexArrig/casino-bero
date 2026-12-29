import { fitGameSheet, registerGameSheet } from './GameSheetFit.js';
import { CAPO_DICE, CAPO_KENO, CAPO_LIMBO, GAME_MINUTES, capoDiceChance, capoDicePays, capoKenoPays } from '../game/GameBalance.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === GIOCHI DEL CAPO STILE CASINÒ ONLINE (v5.51.0) ===
// Tre cabinati d'oro nella Sala dei Banchetti, solo per il Capo della Serra:
// - 🎲 Dice del Re: una soglia sulla barra 0–100, "sopra" o "sotto". Più è facile, meno paga.
// - 🚀 Limbo del Re: scegli il moltiplicatore obiettivo; se il risultato ci arriva vinci.
// - 🔢 Keno della Serra: 40 vasi, ne scegli fino a 10, ne escono 10; 3 livelli di rischio.
// Il risultato lo estrae GameState (playCapoDice / playCapoLimbo / playCapoKeno). "Raffica"
// fa 10 giocate di fila (si ferma da sola se finiscono i soldi o chiudi).
// Niente probabilità in UI: solo moltiplicatori (regola del progetto).

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const LIMBO_QUICK = [1.5, 2, 3, 5, 10, 100];
const BURST = 10;
const TITLES = {
  dice: { icon: '🎲', name: 'Dice del Re', sub: 'Scegli la soglia e la parte: se il numero esce dalla tua parte vinci.' },
  limbo: { icon: '🚀', name: 'Limbo del Re', sub: 'Scegli fin dove vuoi arrivare: se il risultato ci arriva vinci puntata × obiettivo.' },
  keno: { icon: '🔢', name: 'Keno della Serra', sub: 'Scegli fino a 10 vasi: ne escono 10, più ne prendi più vinci.' },
};
const fmtX = (x) => `×${Number(x).toLocaleString('it-IT', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export class CapoStakeModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'dice';
    this.stake = 0;
    this.dice = { target: 50, over: true };
    this.limbo = { target: 2 };
    this.keno = { picks: [], risk: 'medium' };
    this._busy = false;
    this._burst = 0;
    this._last = null;
    this._history = { dice: [], limbo: [], keno: [] };
    this._kenoShow = null; // { drawn: [], shown: n } durante l'estrazione
    this._token = 0;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action], [data-stake], [data-tile], [data-risk], [data-limbo]');
      if (!btn) return;
      const a = btn.dataset.action;
      if (a === 'close') return this.close();
      if (a === 'stop-burst') {
        this._burst = 0;
        return;
      }
      if (this._busy) return;
      if (btn.dataset.stake) {
        this.stake = Number(btn.dataset.stake);
        return this.render();
      }
      if (btn.dataset.tile) return this._toggleTile(Number(btn.dataset.tile));
      if (btn.dataset.risk) {
        this.keno.risk = btn.dataset.risk;
        return this.render();
      }
      if (btn.dataset.limbo) {
        this.limbo.target = Number(btn.dataset.limbo);
        return this.render();
      }
      if (a === 'play') this._play(1);
      else if (a === 'burst') this._play(BURST);
      else if (a === 'dice-over') {
        this.dice.over = !this.dice.over;
        this.dice.target = Math.round((100 - this.dice.target) * 2) / 2;
        this.render();
      } else if (a === 'keno-random') this._kenoRandom();
      else if (a === 'keno-clear') {
        this.keno.picks = [];
        this.render();
      }
    });
    this.root.addEventListener('input', (e) => {
      if (this._busy) return;
      if (e.target.matches('[data-dice-slider]')) {
        this.dice.target = this._clampDice(Number(e.target.value));
        this._updateDiceLabels();
      }
    });
    this.root.addEventListener('change', (e) => {
      if (this._busy) return;
      if (e.target.matches('[data-dice-slider]')) {
        this.dice.target = this._clampDice(Number(e.target.value));
        this.render();
      }
      if (e.target.matches('[data-limbo-input]')) {
        const v = Math.floor(Number(String(e.target.value).replace(',', '.')) * 100) / 100;
        this.limbo.target = Math.max(CAPO_LIMBO.minTarget, Math.min(CAPO_LIMBO.maxTarget, Number.isFinite(v) ? v : 2));
        this.render();
      }
    });
  }

  // --- ⚡ Raffica (v5.62.0): una giocata alla volta con le scelte del tavolo ------------------
  autoKind() {
    return 'raffica';
  }

  autoReady() {
    if (this._busy) return false;
    const btn = this.root?.querySelector('[data-action="play"]');
    return Boolean(btn && !btn.disabled);
  }

  autoPlay() {
    if (this.view === 'keno' && !this.keno.picks.length) return false;
    const btn = this.root?.querySelector('[data-action="play"]');
    if (!btn || btn.disabled) return false;
    btn.click();
    return true;
  }

  autoBusy() {
    return Boolean(this._busy);
  }

  canAutoStart() {
    return this.view === 'keno' && !this.keno.picks.length ? 'Scegli prima i vasi del Keno.' : null;
  }

  open(view = 'dice') {
    this.view = TITLES[view] ? view : 'dice';
    this.isOpen = true;
    this._last = null;
    this._busy = false;
    this._burst = 0;
    this._kenoShow = null;
    const presets = this.gameState.getRoyalBetPresets();
    if (!presets.includes(this.stake)) this.stake = this.gameState.resolveDefaultStake(presets, this.stake);
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this._token += 1; // ferma raffica e animazioni (ogni giocata è già pagata)
    this._burst = 0;
    this._busy = false;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  // --- Dice ---------------------------------------------------------------------
  _clampDice(t) {
    const c = capoDiceChance(t, this.dice.over);
    const min = CAPO_DICE.minChance;
    const max = CAPO_DICE.maxChance;
    const chance = Math.max(min, Math.min(max, c));
    const target = this.dice.over ? 100 - chance : chance;
    return Math.round(target * 2) / 2;
  }

  _diceMult() {
    return capoDicePays(capoDiceChance(this.dice.target, this.dice.over));
  }

  _updateDiceLabels() {
    const t = this.root.querySelector('.cs-dice-target');
    if (t) t.textContent = formatNum(this.dice.target);
    const m = this.root.querySelector('.cs-dice-mult');
    if (m) m.textContent = fmtX(this._diceMult());
    const bar = this.root.querySelector('.cs-dice-bar');
    if (bar) bar.style.setProperty('--t', `${this.dice.target}%`);
    const win = this.root.querySelector('.cs-play-quote');
    if (win) win.textContent = `vinci ${formatNum(Math.round(this.stake * this._diceMult()))} €`;
  }

  _diceHtml() {
    const d = this.dice;
    const mult = this._diceMult();
    const last = this._last?.kind === 'dice' ? this._last.res : null;
    const marker = last ? `<div class="cs-dice-roll ${last.win ? 'win' : 'loss'}" style="left:${last.roll}%"><span>${formatNum(last.roll)}</span></div>` : '';
    return {
      quote: mult,
      body: `<div class="cs-panel">
          <div class="cs-dice-wrap">
            <div class="cs-dice-bar ${d.over ? 'over' : 'under'}" style="--t:${d.target}%">${marker}</div>
            <input type="range" class="cs-dice-slider" data-dice-slider min="0" max="100" step="${CAPO_DICE.step}" value="${d.target}" aria-label="Soglia" />
            <div class="cs-dice-scale"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
          </div>
          <div class="cs-stats">
            <div><small>Soglia</small><strong class="cs-dice-target">${formatNum(d.target)}</strong></div>
            <button type="button" class="btn-secondary" data-action="dice-over">${d.over ? '⬆️ Sopra' : '⬇️ Sotto'} <small>(tocca per cambiare)</small></button>
            <div><small>Quota</small><strong class="cs-dice-mult">${fmtX(mult)}</strong></div>
          </div>
        </div>
        <small class="capo-legend">Esce un numero da 0 a 100. Con “Sopra” vinci se è più alto della soglia, con “Sotto” se è più basso. Sposta la soglia: più la parte verde è piccola, più alta è la quota.</small>`,
    };
  }

  // --- Limbo --------------------------------------------------------------------
  _limboHtml() {
    const x = this.limbo.target;
    const last = this._last?.kind === 'limbo' ? this._last.res : null;
    const big = last ? `<div class="cs-limbo-big ${last.win ? 'win' : 'loss'}">${fmtX(last.result)}</div>` : '<div class="cs-limbo-big idle">×?</div>';
    return {
      quote: x,
      body: `<div class="cs-panel">
          ${big}
          <div class="cs-stats">
            <div><small>Obiettivo</small><input class="cs-limbo-input" data-limbo-input type="text" inputmode="decimal" value="${x.toLocaleString('it-IT')}" aria-label="Moltiplicatore obiettivo" /></div>
            <div><small>Vincita</small><strong>${formatNum(Math.round(this.stake * x))} €</strong></div>
          </div>
          <div class="sort-row cs-quick">${LIMBO_QUICK.map((q) => `<button type="button" class="stake-btn ${q === x ? 'active' : ''}" data-limbo="${q}">×${q.toLocaleString('it-IT')}</button>`).join('')}</div>
        </div>
        <small class="capo-legend">Esce un moltiplicatore: se arriva almeno al tuo obiettivo vinci puntata × obiettivo. Obiettivi bassi escono spesso, quelli alti di rado (fino a ×1.000.000).</small>`,
    };
  }

  // --- Keno ---------------------------------------------------------------------
  _toggleTile(n) {
    const p = this.keno.picks;
    const i = p.indexOf(n);
    if (i >= 0) p.splice(i, 1);
    else if (p.length < CAPO_KENO.maxPicks) p.push(n);
    else return this.gameState.notify(`Al massimo ${CAPO_KENO.maxPicks} vasi.`, 'info');
    this._kenoShow = null;
    this.render();
  }

  _kenoRandom() {
    const want = this.keno.picks.length || CAPO_KENO.maxPicks;
    const pool = Array.from({ length: CAPO_KENO.tiles }, (_, i) => i + 1);
    for (let i = pool.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    this.keno.picks = pool.slice(0, want);
    this._kenoShow = null;
    this.render();
  }

  _kenoHtml() {
    const k = this.keno;
    const picks = k.picks.length;
    const pays = picks ? capoKenoPays(picks, k.risk) : [];
    const show = this._kenoShow;
    const drawn = show ? show.drawn.slice(0, show.shown) : [];
    const hits = drawn.filter((n) => k.picks.includes(n)).length;
    const tiles = Array.from({ length: CAPO_KENO.tiles }, (_, i) => i + 1)
      .map((n) => {
        const mine = k.picks.includes(n);
        const out = drawn.includes(n);
        const cls = mine && out ? 'hit' : out ? 'out' : mine ? 'mine' : '';
        return `<button type="button" class="cs-tile ${cls}" data-tile="${n}">${mine && out ? '🌸' : n}</button>`;
      })
      .join('');
    const table = picks
      ? `<div class="cs-keno-pays">${pays
          .map((m, h) => (m > 0 ? `<div class="${show && hits === h && show.shown >= show.drawn.length ? 'on' : ''}"><small>${h} 🌸</small><strong>${fmtX(m)}</strong></div>` : ''))
          .join('')}</div>`
      : '<div class="cs-keno-pays empty">Tocca i vasi per sceglierne da 1 a 10.</div>';
    return {
      quote: picks ? Math.max(...pays) : 0,
      body: `<div class="cs-panel">
          <div class="sort-row cs-risk">${Object.entries(CAPO_KENO.risks)
            .map(([id, r]) => `<button type="button" class="stake-btn ${k.risk === id ? 'active' : ''}" data-risk="${id}">Rischio ${r.label}</button>`)
            .join('')}</div>
          <div class="cs-keno-grid">${tiles}</div>
          <div class="sort-row" style="grid-template-columns:1fr 1fr">
            <button type="button" class="btn-secondary" data-action="keno-random">🎲 Scelta a caso</button>
            <button type="button" class="btn-secondary" data-action="keno-clear">🧹 Pulisci (${picks}/${CAPO_KENO.maxPicks})</button>
          </div>
          ${table}
        </div>
        <small class="capo-legend">Scegli da 1 a 10 vasi, poi ne escono 10 su 40. La tabella dice quanto paga ogni numero di vasi presi 🌸: col rischio Alto paga solo se ne prendi tanti, ma molto di più.</small>`,
    };
  }

  // --- Giocata ------------------------------------------------------------------
  async _play(times = 1) {
    const gs = this.gameState;
    if (this.view === 'keno' && !this.keno.picks.length) return gs.notify('Scegli almeno un vaso.', 'info');
    if (!(this.stake > 0) || !gs.canAfford(this.stake)) return gs.notify('Fondi insufficienti per questa puntata!', 'error');
    const token = ++this._token;
    this._busy = true;
    this._burst = times;
    let net = 0;
    let n = 0;
    while (this._burst > 0 && this.isOpen && token === this._token) {
      if (!gs.canAfford(this.stake)) break;
      const res =
        this.view === 'dice'
          ? gs.playCapoDice(this.stake, this.dice.target, this.dice.over)
          : this.view === 'limbo'
            ? gs.playCapoLimbo(this.stake, this.limbo.target)
            : gs.playCapoKeno(this.stake, this.keno.picks, this.keno.risk);
      if (!res.ok) {
        if (res.reason) gs.notify(res.reason, 'error');
        break;
      }
      n += 1;
      net += res.delta;
      this._burst -= 1;
      this._last = { kind: this.view, res, burst: times > 1 ? { n, net, of: times } : null };
      const hist = this._history[this.view];
      hist.unshift({ mult: this.view === 'limbo' ? res.result : res.mult, win: res.payout > res.stake, roll: res.roll });
      hist.length = Math.min(hist.length, 14);
      if (res.card) gs.notify(`🃏 Colpaccio! Nuova Scusa rara nel mazzo: “${res.card.name}”.`, 'win');
      if (this.view === 'keno') {
        this._kenoShow = { drawn: res.drawn, shown: 0 };
        for (let i = 1; i <= res.drawn.length; i += 1) {
          if (token !== this._token) return;
          this._kenoShow.shown = i;
          this.render();
          await wait(times > 1 ? 45 : 90);
        }
      } else {
        this.render();
        await wait(times > 1 ? 260 : 120);
      }
    }
    if (token !== this._token) return;
    this._busy = false;
    this._burst = 0;
    this.render();
  }

  _resultHtml() {
    const l = this._last;
    if (!l || l.kind !== this.view) return '';
    const r = l.res;
    const win = r.payout > r.stake;
    let text;
    if (this.view === 'dice') text = `Esce ${formatNum(r.roll)}: ${win ? `vinci a ${fmtX(r.mult)}` : 'dall’altra parte'}.`;
    else if (this.view === 'limbo') text = `Esce ${fmtX(r.result)}: ${win ? `arriva al tuo ${fmtX(r.mult)}` : `non arriva al tuo ${fmtX(r.mult)}`}.`;
    else text = `Prendi ${r.hits} ${r.hits === 1 ? 'vaso' : 'vasi'} su ${this.keno.picks.length}${r.mult > 0 ? `: ${fmtX(r.mult)}` : ''}.`;
    const delta = r.delta >= 0 ? `+${formatNum(r.delta)} € netti` : `${formatNum(r.delta)} €`;
    const burst = l.burst ? `<div class="result-quote">Raffica: ${l.burst.n}/${l.burst.of} giocate · ${l.burst.net >= 0 ? '+' : ''}${formatNum(l.burst.net)} € in tutto</div>` : '';
    return `<div class="result-banner ${win ? 'win' : 'loss'}"><div class="result-title">${win ? '🎉' : r.payout > 0 ? '😅' : '💥'} ${delta}</div><div class="result-quote">${text}</div>${burst}</div>`;
  }

  _historyHtml() {
    const h = this._history[this.view];
    if (!h.length) return '';
    return `<div class="cs-history">${h.map((x) => `<span class="${x.win ? 'win' : 'loss'}">${this.view === 'dice' ? formatNum(x.roll) : fmtX(x.mult)}</span>`).join('')}</div>`;
  }

  render() {
    if (!this.root) return;
    const gs = this.gameState;
    const presets = gs.getRoyalBetPresets();
    const t = TITLES[this.view];
    const v = this.view === 'limbo' ? this._limboHtml() : this.view === 'keno' ? this._kenoHtml() : this._diceHtml();
    const busy = this._busy;
    const stakeBtns = presets
      .map((amt, i) => `<button type="button" class="stake-btn ${i === presets.length - 1 ? 'royal' : ''} ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${busy || gs.money < amt ? 'disabled' : ''}>${i === presets.length - 1 ? '👑 ' : ''}${formatNum(amt)} €</button>`)
      .join('');
    const quote = v.quote > 0 ? (this.view === 'keno' ? `fino a ${formatNum(Math.round(this.stake * v.quote))} €` : `vinci ${formatNum(Math.round(this.stake * v.quote))} €`) : '';
    const action = busy && this._burst > 0
      ? `<button type="button" class="btn-secondary big-tap-btn" data-action="stop-burst">⏹️ Ferma la raffica</button>`
      : `<div class="sort-row cs-play-row">
          <button type="button" class="btn-primary big-tap-btn" data-action="play" ${busy ? 'disabled' : ''}>${t.icon} Gioca · <span class="cs-play-quote">${quote}</span></button>
          <button type="button" class="btn-secondary" data-action="burst" ${busy ? 'disabled' : ''}>⚡ Raffica ×${BURST}</button>
        </div>`;
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet capo-stake-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">👑 Gioco del Capo · Sala dei Banchetti · ⏱️ +${GAME_MINUTES[this.view === 'dice' ? 'capoDice' : this.view]}m a giocata</div>
            <h2 class="modal-title">${t.icon} ${t.name}</h2>
            <div class="modal-sub">${t.sub}</div>
          </div>
          <div class="modal-header-actions">
            <button type="button" class="modal-close" data-action="close">✕</button>
          </div>
        </div>
        <div class="modal-body">
          <div class="game-action-bar">
            <div class="stake-section">
              <div class="stake-header"><span>Posta in gioco: <strong>${formatNum(this.stake)} €</strong></span><small>👑 = puntata del Re</small></div>
              <div class="stake-row">${stakeBtns}</div>
            </div>
            ${action}
          </div>
          <div>${this._resultHtml() || '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>'}</div>
          ${this._historyHtml()}
          ${v.body}
        </div>
      </div>`;
    fitGameSheet(this.root);
  }
}

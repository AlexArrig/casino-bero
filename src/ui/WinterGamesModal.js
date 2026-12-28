import { fitGameSheet, registerGameSheet } from './GameSheetFit.js';
import { KING_BANK, LIAR_DICE, PALLET_TOWER, palletDrop, palletSpeed } from '../game/GameBalance.js';
import { LIAR_FACES, countForFace, isValidRaise, liarDecide, minimalRaises, resolveLiar, rollLiarHands } from '../game/LiarDiceEngine.js';
import { handTotal } from '../game/KingBankEngine.js';
import { COUNCIL_MEMBERS } from '../game/CapoCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// === GIOCHI DELL'INVERNO (v5.49.0, Capo della Serra) ===
// - 🚜 Torre di Bancali (Giardino d'Inverno): fermi il bancale che scorre, la parte che sporge
//   si stacca. Ogni piano alza il moltiplicatore (PALLET_TOWER.pays), si incassa quando si vuole.
// - 🎲 Il Bugiardo del Consiglio (Sala dei Banchetti): dadi bugiardi contro i 3 consiglieri.
// - ♠️ Banco del Re da ospite della Corte: una mano contro il banco di un Re online, con i propri
//   soldi e le proprie carte (le estrae questo client).

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const FACE_NAMES = ['', 'jolly', 'due', 'tre', 'quattro', 'cinque', 'sei'];
const faceName = (f) => FACE_NAMES[f] || String(f);
const bidText = (b) => `almeno ${b.count} ${faceName(b.face)}`;
const RESULT_TXT = { bj: 'Blackjack!', win: 'Vinci', lose: 'Perdi', push: 'Pari', bust: 'Sballi' };

export class WinterGamesModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'tower';
    this.stake = 0;
    this._last = null;
    this._tower = null;
    this._liar = null;
    this._guest = null;
    this._raf = 0;
    this._token = 0;
    this._onKey = (e) => {
      if (!this.isOpen) return;
      if (this.view === 'tower' && this._tower && !this._tower.over && (e.code === 'Space' || e.key === 'Enter')) {
        e.preventDefault();
        this._dropPallet();
      }
    };
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.container.appendChild(this.root);
    registerGameSheet(this.root);
    this.root.addEventListener('pointerdown', (e) => {
      if (this.view === 'tower' && this._tower && !this._tower.over && e.target.closest('.wt-canvas')) {
        e.preventDefault();
        this._dropPallet();
      }
    });
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action], [data-stake], [data-face]');
      if (!btn) return;
      if (btn.dataset.stake) {
        if (this._busy()) return;
        this.stake = Number(btn.dataset.stake);
        this.render();
        return;
      }
      if (btn.dataset.face) {
        this._setBid({ face: Number(btn.dataset.face) });
        return;
      }
      const a = btn.dataset.action;
      if (a === 'close') this.close();
      else if (a === 'tower-start') this._startTower();
      else if (a === 'tower-drop') this._dropPallet();
      else if (a === 'tower-cash') this._cashTower();
      else if (a === 'liar-start') this._startLiar();
      else if (a === 'liar-minus') this._setBid({ count: (this._liar?.draft.count || 1) - 1 });
      else if (a === 'liar-plus') this._setBid({ count: (this._liar?.draft.count || 1) + 1 });
      else if (a === 'liar-bid') this._playerBid();
      else if (a === 'liar-call') this._playerCall();
      else if (a === 'guest-deal') this._guestDeal();
      else if (a === 'guest-hit') this._guestHit();
      else if (a === 'guest-stand') this._guestStand();
    });
  }

  open(view = 'tower') {
    this.view = ['tower', 'liar', 'guestBank'].includes(view) ? view : 'tower';
    this.isOpen = true;
    this._last = null;
    this._tower = null;
    this._liar = null;
    this._guest = null;
    const presets = this.gameState.getGameBetPresets();
    if (!presets.includes(this.stake)) this.stake = this.gameState.resolveDefaultStake(presets, this.stake);
    window.addEventListener('keydown', this._onKey);
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    const gs = this.gameState;
    // Chiudere a metà: la torre si incassa dove è arrivata, al Bugiardo ci si alza da tavola (persa),
    // al Banco si sta con le carte che si hanno.
    if (this._tower && !this._tower.over && this._tower.floor > 0) this._settleTower(this._tower.floor, true);
    if (this._liar && !this._liar.over) {
      const r = gs.recordLiarRound(this._liar.stake, 'lose');
      if (r.ok) gs.notify('🎲 Ti sei alzato da tavola: la puntata resta al Consiglio.', 'info');
    }
    if (this._guest && !this._guest.end) {
      const r = gs.guestBankStand();
      if (r?.end) this._reportGuest(r);
    }
    this._token += 1;
    cancelAnimationFrame(this._raf);
    window.removeEventListener('keydown', this._onKey);
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _busy() {
    return Boolean((this._tower && !this._tower.over) || (this._liar && !this._liar.over) || (this._guest && !this._guest.end));
  }

  _canStake() {
    const gs = this.gameState;
    if (!(this.stake > 0) || !gs.canAfford(this.stake)) {
      gs.notify('Fondi insufficienti per questa puntata!', 'error');
      return false;
    }
    return true;
  }

  _resultHtml(res, text, extra = '') {
    const win = res.delta > 0;
    const delta = res.delta >= 0 ? `+${formatNum(res.delta)} € netti` : `${formatNum(res.delta)} €`;
    return `<div class="result-banner ${win ? 'win' : res.delta === 0 ? '' : 'loss'}"><div class="result-title">${win ? '🎉' : res.delta === 0 ? '🤝' : '💥'} ${delta}</div><div class="result-quote">${text}</div>${extra}</div>`;
  }

  // --- 🚜 Torre di Bancali -----------------------------------------------------
  _startTower() {
    if (!this._canStake()) return;
    const gs = this.gameState;
    if (!gs.isCapoActive()) return;
    this._last = null;
    this._tower = { stake: this.stake, floor: 0, stack: [{ center: 0, width: 1 }], pos: -PALLET_TOWER.sweep, dir: 1, over: false, falling: null, t: 0, msg: '' };
    this.render();
    this._loopTower();
  }

  _loopTower() {
    cancelAnimationFrame(this._raf);
    let last = performance.now();
    const step = (now) => {
      if (!this.isOpen || this.view !== 'tower') return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const tw = this._tower;
      if (tw) {
        tw.t += dt;
        if (!tw.over && !tw.falling) {
          tw.pos += tw.dir * palletSpeed(tw.floor) * dt;
          if (tw.pos > PALLET_TOWER.sweep) {
            tw.pos = PALLET_TOWER.sweep;
            tw.dir = -1;
          } else if (tw.pos < -PALLET_TOWER.sweep) {
            tw.pos = -PALLET_TOWER.sweep;
            tw.dir = 1;
          }
        }
        if (tw.falling) tw.falling.t += dt;
      }
      this._paintTower();
      this._raf = requestAnimationFrame(step);
    };
    this._raf = requestAnimationFrame(step);
  }

  _dropPallet() {
    const tw = this._tower;
    if (!tw || tw.over || tw.falling) return;
    const top = tw.stack[tw.stack.length - 1];
    const d = palletDrop(top, tw.pos, tw.floor);
    if (d.collapsed) {
      tw.falling = { t: 0, at: d.at, sway: d.sway };
      tw.over = true;
      tw.msg = d.sway ? '🌬️ La torre ha oscillato troppo ed è venuta giù!' : '💥 Il bancale è caduto di lato: torre crollata!';
      this.gameState._emit?.('sound', 'loss');
      setTimeout(() => this._settleTower(0), 900);
      this._renderTowerControls();
      return;
    }
    tw.stack.push({ center: d.center, width: d.width, cut: { at: d.at, width: tw.stack[tw.stack.length - 1].width } });
    tw.floor += 1;
    tw.pos = -PALLET_TOWER.sweep;
    tw.dir = 1;
    this.gameState._emit?.('sound', 'click');
    if (tw.floor >= PALLET_TOWER.floors) {
      tw.over = true;
      tw.msg = '🏆 Dodici bancali! Il Dudu sul muletto applaude.';
      this._settleTower(tw.floor);
      return;
    }
    this._renderTowerControls();
  }

  _cashTower() {
    const tw = this._tower;
    if (!tw || tw.over || tw.floor < 1) return;
    tw.over = true;
    tw.msg = `💰 Incassi al ${tw.floor}° piano.`;
    this._settleTower(tw.floor);
  }

  _settleTower(floors, closing = false) {
    const tw = this._tower;
    if (!tw || tw.settled) return;
    tw.settled = true;
    tw.over = true;
    const res = this.gameState.recordPalletTowerRound(tw.stake, floors);
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      return;
    }
    this._last = { kind: 'tower', res, msg: tw.msg || `💰 Incassi al ${floors}° piano.` };
    if (closing) return;
    this.render();
  }

  _paintTower() {
    const cv = this.root.querySelector('.wt-canvas');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const W = cv.width;
    const H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0f2a1f');
    sky.addColorStop(1, '#1d3b2a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);
    const tw = this._tower;
    const unit = W * 0.3; // larghezza del primo bancale in pixel
    const ph = 26;
    const stack = tw?.stack || [{ center: 0, width: 1 }];
    const visible = 8;
    const base = Math.max(0, stack.length - visible);
    const groundY = H - 18 + base * ph;
    // Oscillazione: solo spettacolo, dipende dal piano e non dall'esito.
    const swayAmp = tw ? Math.min(14, tw.floor * 1.1) : 0;
    const sway = tw ? Math.sin(tw.t * 2.2) * swayAmp : 0;
    ctx.fillStyle = '#5b3a1e';
    ctx.fillRect(0, groundY, W, 30);
    const drawPallet = (center, width, y, color = '#c08a4a', dx = 0, rot = 0) => {
      const w = width * unit;
      const x = W / 2 + center * unit + dx;
      ctx.save();
      ctx.translate(x, y - ph / 2);
      ctx.rotate(rot);
      ctx.fillStyle = color;
      ctx.fillRect(-w / 2, -ph / 2 + 2, w, ph - 8);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 1; i < 4; i += 1) ctx.fillRect(-w / 2, -ph / 2 + 2 + i * ((ph - 8) / 4), w, 1.5);
      ctx.fillStyle = '#7c4f24';
      const feet = Math.max(2, Math.round(width * 3));
      for (let i = 0; i < feet; i += 1) ctx.fillRect(-w / 2 + (i * (w - 8)) / Math.max(1, feet - 1), ph / 2 - 6, 8, 6);
      ctx.restore();
    };
    stack.forEach((p, i) => {
      if (i < base) return;
      const y = groundY - i * ph;
      const lean = (i / Math.max(1, stack.length)) * sway;
      drawPallet(p.center, p.width, y, i === 0 ? '#a16207' : '#c08a4a', lean);
    });
    if (tw && !tw.over && !tw.falling) {
      const top = stack[stack.length - 1];
      const y = groundY - stack.length * ph - 14;
      drawPallet(tw.pos, top.width, y, '#e0a96d');
      ctx.fillStyle = 'rgba(250,204,21,0.35)';
      ctx.fillRect(W / 2 + top.center * unit - 1, y + 4, 2, groundY - y);
    }
    if (tw?.falling) {
      const f = tw.falling;
      const top = stack[stack.length - 1];
      const y = groundY - stack.length * ph - 14 + f.t * f.t * 600;
      drawPallet(f.at, top.width, y, '#e0a96d', 0, f.t * 3 * (f.at >= top.center ? 1 : -1));
    }
    ctx.font = '28px serif';
    ctx.fillText('🧑‍🌾', 8, groundY - 6);
    ctx.fillText('🚜', 34, groundY - 4);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(tw ? `Piano ${tw.floor}/${PALLET_TOWER.floors}` : `${PALLET_TOWER.floors} piani`, W - 10, 22);
    ctx.textAlign = 'left';
  }

  _renderTowerControls() {
    const box = this.root.querySelector('.wt-controls');
    if (box) box.innerHTML = this._towerControlsHtml();
    const ladder = this.root.querySelector('.wt-ladder');
    if (ladder) ladder.innerHTML = this._towerLadderHtml();
  }

  _towerControlsHtml() {
    const tw = this._tower;
    if (!tw || tw.settled) return `<button type="button" class="btn-primary big-tap-btn" data-action="tower-start">🚜 Comincia la torre (${formatNum(this.stake)} €)</button>`;
    const mult = PALLET_TOWER.pays[tw.floor];
    return `<div class="sort-row" style="grid-template-columns:1.3fr 1fr">
        <button type="button" class="btn-primary big-tap-btn" data-action="tower-drop" ${tw.over ? 'disabled' : ''}>⬇️ Lascia il bancale</button>
        <button type="button" class="btn-secondary big-tap-btn" data-action="tower-cash" ${tw.over || tw.floor < 1 ? 'disabled' : ''}>💰 Incassa ×${formatNum(mult)}</button>
      </div>`;
  }

  _towerLadderHtml() {
    const floor = this._tower?.floor || 0;
    return PALLET_TOWER.pays
      .map((m, k) => (k ? `<span class="${k === floor ? 'on' : k < floor ? 'done' : ''}">${k}<small>×${formatNum(m)}</small></span>` : ''))
      .join('');
  }

  _towerHtml() {
    const l = this._last?.kind === 'tower' ? this._last : null;
    return {
      kicker: '🚜 Torre di Bancali · Giardino d’Inverno',
      title: this._tower && !this._tower.settled ? 'Fermalo dritto sopra la torre!' : 'Impila i bancali della serra',
      action: `<div class="wt-controls">${this._towerControlsHtml()}</div>`,
      result: l ? this._resultHtml(l.res, `${l.msg} ${l.res.floors ? `Torre da ${l.res.floors} ${l.res.floors === 1 ? 'piano' : 'piani'}.` : ''}`) : '',
      body: `<canvas class="wt-canvas" width="420" height="250"></canvas>
        <div class="wt-ladder">${this._towerLadderHtml()}</div>
        <small class="capo-legend">Premi Spazio, tocca la torre o il pulsante per lasciare il bancale: la parte che sporge si stacca. Più sali, più scorre veloce e più la torre oscilla. Incassa quando vuoi.</small>`,
    };
  }

  // --- 🎲 Il Bugiardo del Consiglio ---------------------------------------------
  _startLiar() {
    if (!this._canStake()) return;
    if (!this.gameState.isCapoActive()) return;
    this._last = null;
    const hands = rollLiarHands();
    const total = hands.reduce((n, h) => n + h.length, 0);
    this._liar = { stake: this.stake, hands, total, bid: null, bidder: -1, log: [], over: false, turn: 0, draft: { count: 3, face: 2 } };
    this._resetDraft();
    this.render();
  }

  _players() {
    return [{ icon: '🤴', name: 'Il Berò' }, ...COUNCIL_MEMBERS.slice(0, LIAR_DICE.bots)];
  }

  _resetDraft() {
    const L = this._liar;
    const opts = minimalRaises(L.bid, L.total);
    const own = L.hands[0];
    const best = opts.reduce((a, b) => (countForFace(own, b.face) > countForFace(own, a.face) ? b : a), opts[0]);
    L.draft = L.bid ? { ...best } : { count: Math.max(1, countForFace(own, best.face) + 1), face: best.face };
  }

  _setBid({ count, face }) {
    const L = this._liar;
    if (!L || L.over || L.turn !== 0) return;
    if (face) L.draft.face = face;
    if (count) L.draft.count = Math.max(1, Math.min(L.total, count));
    const box = this.root.querySelector('.ld-controls');
    if (box) box.innerHTML = this._liarControlsHtml();
  }

  _playerBid() {
    const L = this._liar;
    if (!L || L.over || L.turn !== 0) return;
    if (!isValidRaise(L.bid, L.draft)) {
      this.gameState.notify('Devi alzare: più dadi, oppure lo stesso numero di dadi con un valore più alto.', 'error');
      return;
    }
    L.bid = { ...L.draft };
    L.bidder = 0;
    L.log.push(`🤴 <strong>Il Berò</strong>: «${bidText(L.bid)}»`);
    this._botTurns();
  }

  _playerCall() {
    const L = this._liar;
    if (!L || L.over || L.turn !== 0 || !L.bid) return;
    L.log.push('🤴 <strong>Il Berò</strong>: «Bugiardo!»');
    this._resolve(0);
  }

  async _botTurns() {
    const L = this._liar;
    const token = ++this._token;
    const players = this._players();
    for (let who = 1; who < players.length; who += 1) {
      L.turn = who;
      this.render();
      await wait(850);
      if (token !== this._token || L.over) return;
      const move = liarDecide(L.bid, L.hands[who], L.total);
      if (move.call) {
        L.log.push(`${players[who].icon} <strong>${players[who].name}</strong>: «Bugiardo!»`);
        this._resolve(who);
        return;
      }
      L.bid = move.bid;
      L.bidder = who;
      L.log.push(`${players[who].icon} <strong>${players[who].name}</strong>: «${bidText(L.bid)}»`);
    }
    L.turn = 0;
    this._resetDraft();
    this.render();
  }

  _resolve(caller) {
    const L = this._liar;
    const players = this._players();
    const { actual, isTrue } = resolveLiar(L.bid, L.hands);
    const loser = isTrue ? caller : L.bidder;
    const outcome = loser === 0 ? 'lose' : caller === 0 || L.bidder === 0 ? 'win' : 'side';
    L.over = true;
    L.turn = -1;
    L.reveal = { actual, isTrue, loser, caller };
    const res = this.gameState.recordLiarRound(L.stake, outcome);
    if (!res.ok) {
      if (res.reason) this.gameState.notify(res.reason, 'error');
      this.render();
      return;
    }
    const who = (i) => (i === 0 ? 'il Berò' : players[i].name);
    const head = `Sul tavolo ci sono ${actual} ${faceName(L.bid.face)} (jolly compresi): la dichiarazione era ${isTrue ? 'vera' : 'falsa'}.`;
    const tail = outcome === 'win' ? `Perde ${who(loser)}: la sfida la vinci tu!` : outcome === 'lose' ? 'La sfida la perdi tu.' : `Perde ${who(loser)}: era una sfida tra consiglieri, la puntata torna indietro.`;
    const card = res.card ? `<div class="result-quote">🃏 Carta Scusa rara: “${res.card.name}”${res.card.medal ? ' (già al massimo: +1 🎖️)' : res.card.isNew ? '' : ` sale al Lv.${res.card.level}`}</div>` : '';
    this._last = { kind: 'liar', res, text: `${head} ${tail}`, card };
    this.render();
  }

  _diceHtml(dice, { hidden = false, face = 0 } = {}) {
    return dice
      .map((d) => {
        if (hidden) return '<span class="ld-die back">🎲</span>';
        const hit = face && (d === face || d === 1);
        return `<span class="ld-die ${d === 1 ? 'jolly' : ''} ${hit ? 'hit' : ''}">${d === 1 ? '★' : d}</span>`;
      })
      .join('');
  }

  _liarControlsHtml() {
    const L = this._liar;
    if (!L || L.over) return `<button type="button" class="btn-primary big-tap-btn" data-action="liar-start">🎲 Siediti al tavolo (${formatNum(this.stake)} €)</button>`;
    if (L.turn !== 0) return '<button type="button" class="btn-secondary big-tap-btn" disabled>⏳ Parlano i consiglieri…</button>';
    const ok = isValidRaise(L.bid, L.draft);
    return `<div class="ld-bidbar">
        <button type="button" class="stake-btn" data-action="liar-minus">−</button>
        <strong class="ld-count">${L.draft.count}</strong>
        <button type="button" class="stake-btn" data-action="liar-plus">+</button>
        <div class="ld-faces">${LIAR_FACES.map((f) => `<button type="button" class="stake-btn ${L.draft.face === f ? 'active' : ''}" data-face="${f}">${f}</button>`).join('')}</div>
      </div>
      <div class="sort-row" style="grid-template-columns:1fr 1fr">
        <button type="button" class="btn-primary big-tap-btn" data-action="liar-bid" ${ok ? '' : 'disabled'}>📣 «${bidText(L.draft)}»</button>
        <button type="button" class="btn-secondary big-tap-btn" data-action="liar-call" ${L.bid && L.bidder !== 0 ? '' : 'disabled'}>🤥 Bugiardo!</button>
      </div>`;
  }

  _liarHtml() {
    const L = this._liar;
    const l = this._last?.kind === 'liar' ? this._last : null;
    const players = this._players();
    const seats = L
      ? players
          .map((p, i) => {
            const show = i === 0 || L.over;
            const tag = L.reveal && L.reveal.loser === i ? '<span class="ld-tag lose">perde</span>' : L.turn === i ? '<span class="ld-tag">parla…</span>' : L.bidder === i && !L.over ? '<span class="ld-tag">ha dichiarato</span>' : '';
            return `<div class="ld-seat ${i === 0 ? 'me' : ''}"><div class="ld-name">${p.icon} ${p.name} ${tag}</div><div class="ld-dice">${this._diceHtml(L.hands[i], { hidden: !show, face: L.over ? L.bid.face : 0 })}</div></div>`;
          })
          .join('')
      : '';
    return {
      kicker: '🎲 Il Bugiardo del Consiglio · Sala dei Banchetti',
      title: L && !L.over ? (L.bid ? `Sul tavolo: «${bidText(L.bid)}»` : 'Apri tu: quanti dadi ci sono?') : 'Dadi bugiardi con il Consiglio',
      action: `<div class="ld-controls">${this._liarControlsHtml()}</div>`,
      result: l ? this._resultHtml(l.res, l.text, l.card) : '',
      body: `${L ? `<div class="ld-table">${seats}</div><div class="ld-log">${L.log.slice(-6).join('<br>') || 'Tocca a te aprire.'}</div>` : ''}
        <small class="capo-legend">Ognuno ha 5 dadi coperti, il ★ (l’1) è jolly e vale per ogni numero. A turno si dichiara quanti dadi di un valore ci sono in tutto sul tavolo, sempre alzando. Chi pensa che sia una bugia dice «Bugiardo!»: si scoprono i dadi. Se vinci la sfida ×${formatNum(LIAR_DICE.winPays)}; se la sfida è tra due consiglieri la puntata torna indietro. Una vittoria al giorno regala una carta Scusa rara.</small>`,
    };
  }

  // --- ♠️ Banco del Re da ospite ------------------------------------------------
  _guestDeal() {
    if (!this._canStake()) return;
    const r = this.gameState.startGuestBankHand(this.stake);
    if (!r.ok) {
      if (r.reason) this.gameState.notify(r.reason, 'error');
      return;
    }
    this._last = null;
    this._guest = { hand: r.hand, end: r.end || null };
    if (r.end) this._reportGuest(r);
    this.render();
  }

  _guestHit() {
    const r = this.gameState.guestBankHit();
    if (!r) return;
    this._guest = { hand: r.hand, end: r.end || null };
    if (r.end) this._reportGuest(r);
    this.render();
  }

  _guestStand() {
    const r = this.gameState.guestBankStand();
    if (!r) return;
    this._guest = { hand: r.hand, end: r.end };
    this._reportGuest(r);
    this.render();
  }

  _reportGuest(r) {
    const e = r.end;
    this._last = { kind: 'guest', res: e };
    this.callbacks.onGuestHand?.(`${handTotal(r.hand.cards).total} contro ${e.dealerTotal} · ${RESULT_TXT[e.result] || ''}`);
  }

  _cardHtml(c) {
    return `<span class="kb-card ${c.red ? 'red' : ''}">${c.rank}<small>${c.suit}</small></span>`;
  }

  _guestHtml() {
    const gs = this.gameState;
    const host = gs.getCourtHost?.();
    const g = this._guest;
    const l = this._last?.kind === 'guest' ? this._last : null;
    const playing = g && !g.end;
    const dealerCards = g ? (g.end ? g.hand.dealer : [g.hand.dealer[0]]) : [];
    const action = playing
      ? `<div class="sort-row" style="grid-template-columns:1fr 1fr"><button type="button" class="btn-primary big-tap-btn" data-action="guest-hit">➕ Carta</button><button type="button" class="btn-secondary big-tap-btn" data-action="guest-stand">✋ Stai</button></div>`
      : `<button type="button" class="btn-primary big-tap-btn" data-action="guest-deal" ${host ? '' : 'disabled'}>🃏 Siediti e gioca (${formatNum(this.stake)} €)</button>`;
    return {
      kicker: `♠️ Banco del Re · ospite${host ? ` di ${host.name}` : ''}`,
      title: playing ? `Hai ${handTotal(g.hand.cards).total}: carta o stai?` : 'Batti il banco del Re',
      action,
      result: l ? this._resultHtml(l.res, `${RESULT_TXT[l.res.result]}: ${l.res.playerTotal} contro ${l.res.dealerTotal} del banco.`) : '',
      body: `<div class="kb-table">
          <div class="kb-dealer"><div class="kb-name">👑 Banco di ${host?.name || 'il Re'}</div><div class="kb-cards">${dealerCards.map((c) => this._cardHtml(c)).join('')}${playing ? '<span class="kb-card back">🂠</span>' : ''}</div><div class="kb-total">${g?.end ? g.hand.dealerTotal : ''}</div></div>
          <div class="kb-seats" style="grid-template-columns:1fr"><div class="kb-seat"><div class="kb-name">🎩 Tu (ospite)</div><div class="kb-cards">${g ? g.hand.cards.map((c) => this._cardHtml(c)).join('') : '<span class="kb-card empty"></span>'}</div><div class="kb-total">${g ? handTotal(g.hand.cards).total : ''}</div></div></div>
        </div>
        <small class="capo-legend">Giochi con i tuoi soldi contro il banco del Re: il banco sta su 17. Vinci ×${formatNum(1 + KING_BANK.guestWinPays)}, Blackjack ×${formatNum(1 + KING_BANK.guestNaturalPays)}, pari = puntata indietro. Al Re va solo una commissione del Consiglio, mai i tuoi soldi.</small>`,
    };
  }

  render() {
    const gs = this.gameState;
    const presets = gs.getGameBetPresets();
    const v = this.view === 'liar' ? this._liarHtml() : this.view === 'guestBank' ? this._guestHtml() : this._towerHtml();
    const busy = this._busy();
    const stakeBtns = presets.map((amt) => `<button type="button" class="stake-btn ${this.stake === amt ? 'active' : ''}" data-stake="${amt}" ${busy || gs.money < amt ? 'disabled' : ''}>${formatNum(amt)} €</button>`).join('');
    this.root.innerHTML = `
      <div class="modal-sheet game-sheet winter-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${v.kicker}</div>
            <h2 class="modal-title">${v.title}</h2>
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
            ${v.action}
          </div>
          <div>${v.result || '<div class="result-banner result-hold"><div class="result-title">&nbsp;</div><div class="result-quote">&nbsp;</div></div>'}</div>
          ${v.body}
        </div>
      </div>`;
    fitGameSheet(this.root);
    if (this.view === 'tower') {
      this._paintTower();
      this._loopTower();
    }
  }
}


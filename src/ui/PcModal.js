import { PEC_NIGHT_TIERS } from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { LIFE_GAMES_OPEN } from '../game/LifeCatalog.js';

/**
 * 🖥️ Postazione del Berò (v5.66.0): lo schermo di un PC vero.
 * Desktop con le app (Rocket League, Ranked, WoW, Posta, Discord, RLCS…): un clic esegue l'azione
 * e apre la sua finestra con l'esito; l'icona mostra ✓ quando è fatta. Le console stanno nell'Angolo Console.
 */
export class PcModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onSleep?: () => void, onOpenShooter?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._app = null; // finestra aperta (id dell'app)
    this._result = null; // { text, tone } dell'ultima azione nella finestra
    this._mailId = null; // mail aperta nella Posta
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) {
        this.close();
        return;
      }
      const btn = e.target.closest('[data-action]');
      if (btn && !btn.disabled) this._onAction(btn);
    });
    this.container.appendChild(this.root);
  }

  open() {
    this._app = null;
    this._result = null;
    this._mailId = null;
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

  /** Le app del desktop con il loro stato: ready (si può fare), done (fatta), wait (non ora), sleep (troppo tardi). */
  _apps() {
    const gs = this.gameState;
    const sleepy = gs.isSleepyTime();
    const apps = [];

    const rlLeft = gs.getRocketLeaguePlaysLeft();
    const rlRank = gs.getRocketLeagueRank();
    apps.push({
      id: 'rl',
      action: 'rocket-league',
      name: 'Rocket League',
      glyph: '🚗',
      cls: 'app-rl',
      badge: !sleepy && rlLeft > 0 ? String(rlLeft) : '',
      state: sleepy ? 'sleep' : rlLeft > 0 ? 'ready' : 'done',
      info: `${rlRank.icon} ${rlRank.name} · Ranked 2v2 · ⏱️ +25m · Record ${gs.rocketLeague.wins}V-${gs.rocketLeague.losses}S${gs.hasCyclistStance ? ' · 🚴 Posizione da Ciclista +15%' : ''}${gs.hasOvershot ? ' · 🚀 Overshot' : ''}${gs.rocketLeague?.reachedSsl ? ' · 🌟 SSL +25%' : ''}`,
      doneText: 'Partite di oggi finite (4 su 4). Torna domani per salire di rank!',
    });

    apps.push({
      id: 'nerd',
      action: 'nerd',
      name: 'Ranked',
      glyph: '🎮',
      cls: 'app-nerd',
      state: sleepy ? 'sleep' : gs.todayFlags.nerdedPc ? 'done' : 'ready',
      info: 'Sessione ranked: sedia reclinata, RGB al massimo, Discord acceso. ⏱️ +1h',
      doneText: 'Sessione di oggi già fatta. Domani si torna in ranked.',
    });

    const raidDone = gs.hasDoneWowRaidThisWeek();
    apps.push({
      id: 'wow',
      action: 'wow-raid',
      name: 'World of Warcraft',
      glyph: '⚔️',
      cls: 'app-wow',
      state: raidDone ? 'done' : gs.canStartWowRaid() ? 'ready' : sleepy ? 'sleep' : 'wait',
      info: `Raid con la gilda GLI SPETTRI, una volta a settimana. Ti porta via tutta la sera fino alle ${gs.getBedtimeLabel()}.`,
      doneText: 'Raid della settimana fatto. Gli Spettri ti aspettano la settimana prossima.',
      waitText: 'Il raid si apre dopo cena, dalle 20:00.',
    });

    const unread = gs.getUnreadMailCount();
    apps.push({
      id: 'mail',
      action: 'toggle-pec',
      name: 'Posta',
      glyph: '✉️',
      cls: 'app-mail',
      badge: unread > 0 ? String(unread) : '',
      state: 'ready',
    });

    const discordAvailable = !gs.todayFlags.checkedDiscord && !gs.areAllMealsResolved();
    apps.push({
      id: 'discord',
      action: 'discord',
      name: 'Discord',
      glyph: '💬',
      cls: 'app-discord',
      badge: discordAvailable ? '1' : '',
      state: discordAvailable ? 'ready' : gs.todayFlags.checkedDiscord ? 'done' : 'wait',
      info: 'Il gruppo commenta il menù di oggi della Friggitora: un indizio gratis su un pasto.',
      doneText: 'Hai già letto i pronostici del gruppo oggi.',
      waitText: 'I pasti di oggi sono finiti: niente pronostici fino a domani.',
    });

    const rlcs = gs.getRlcsStatus?.();
    if (rlcs) {
      apps.push({
        id: 'rlcs',
        action: 'rlcs',
        name: 'RLCS · RL2',
        glyph: '🏆',
        cls: 'app-rlcs',
        badge: rlcs.ready ? '!' : '',
        state: rlcs.ready ? 'ready' : rlcs.doneThisWeek ? 'done' : sleepy ? 'sleep' : 'wait',
        info: `I primi RLCS su Rocket League 2, in beta (${rlcs.code}). Premi: ${rlcs.prizes.map((p) => `${p.name} ${formatNum(p.prize)} €`).join(' · ')}. ⏱️ +60m${rlcs.champion ? ` · 🏆 Campione ${rlcs.champion} ${rlcs.champion === 1 ? 'volta' : 'volte'}` : ''}`,
        doneText: 'RLCS di questa settimana già giocati. Torna la prossima!',
        waitText: 'Non è il momento dei RLCS.',
      });
    }

    if (LIFE_GAMES_OPEN) {
      apps.push({ id: 'shooter', action: 'shooter', name: 'Commando Versilia', glyph: '🎯', cls: 'app-shooter', state: sleepy ? 'sleep' : 'ready' });
    }
    return apps;
  }

  _openApp(id) {
    const app = this._apps().find((a) => a.id === id);
    if (!app) return;
    const gs = this.gameState;
    this._app = id;
    this._result = null;
    this._mailId = null;
    if (id === 'mail') {
      gs.emitSound?.('whatsapp');
      this.render();
      return;
    }
    if (id === 'shooter') {
      if (app.state === 'ready') this.callbacks.onOpenShooter?.();
      return;
    }
    if (app.state === 'ready') this._run(app);
    this.render();
  }

  /** Esegue l'azione dell'app e tiene l'esito per la finestra. */
  _run(app) {
    const gs = this.gameState;
    let res;
    if (app.id === 'rl') {
      res = gs.playRocketLeague();
      this._result = { text: res.message, tone: res.montyTriggered || res.outcome === 'derank' ? 'loss' : 'win' };
    } else if (app.id === 'nerd') {
      res = gs.doNerdAtPc();
      this._result = { text: res.message, tone: res.ok && !res.montyTriggered ? 'win' : 'loss' };
    } else if (app.id === 'wow') {
      res = gs.doWowRaid();
      this._result = { text: res.message, tone: res.ok && !res.montyTriggered ? 'win' : 'loss' };
    } else if (app.id === 'discord') {
      res = gs.doCheckDiscord();
      this._result = { text: res.message, tone: res.ok ? 'win' : 'info' };
    } else if (app.id === 'rlcs') {
      res = gs.playRlcs();
      if (!res.ok) this._result = { text: res.message, tone: 'loss' };
      else {
        const path = res.rounds.map((r) => `${r.won ? '✅' : '❌'} ${r.name} ${r.score}`).join(' · ');
        this._result = {
          tone: res.prize > 0 ? 'win' : 'loss',
          text: res.champion
            ? `🏆 CAMPIONE RLCS SU RL2! ${path} · +${formatNum(res.prize)} €`
            : res.prize > 0
              ? `🚗 RLCS: ${path} · +${formatNum(res.prize)} €`
              : `🚗 RLCS: ${path}. Fuori subito, la beta ha ancora qualche bug.`,
        };
      }
    }
  }

  _onAction(btn) {
    const gs = this.gameState;
    const action = btn.dataset.action;
    if (btn.dataset.app) {
      this._openApp(btn.dataset.app);
      return;
    }
    switch (action) {
      case 'close':
        this.close();
        return;
      case 'win-close':
        this._app = null;
        this._result = null;
        this._mailId = null;
        this.render();
        return;
      case 'app-again': {
        const app = this._apps().find((a) => a.id === this._app);
        if (app?.state === 'ready') this._run(app);
        this.render();
        return;
      }
      case 'mail-open':
        this._mailId = btn.dataset.id;
        gs.markMailRead(this._mailId);
        this.render();
        return;
      case 'mail-back':
        this._mailId = null;
        this.render();
        return;
      case 'book-donnine': {
        const res = gs.goOutDonnine(btn.dataset.id);
        this._result = { text: res.message, tone: res.ok ? 'win' : 'loss' };
        if (res.ok) this._mailId = null;
        this.render();
        return;
      }
      case 'toggle-ac':
        gs.toggleAcHeater();
        this.render();
        return;
      case 'allnighter':
        if (gs.startAllNighter().ok) this.render();
        return;
      case 'sleep':
        this.isOpen = false;
        this.root.classList.add('hidden');
        this.callbacks.onSleep?.();
        return;
      default:
    }
  }

  _iconHtml(a) {
    const mark =
      a.state === 'done' ? '<span class="pc-app-mark done">✓</span>' : a.state === 'wait' ? '<span class="pc-app-mark wait">🕗</span>' : a.state === 'sleep' ? '<span class="pc-app-mark wait">😴</span>' : '';
    return `
      <button type="button" class="pc-app ${a.state}" data-app="${a.id}" data-action="${a.action}" title="${a.name}">
        <span class="pc-app-tile ${a.cls}">
          <span class="pc-app-glyph">${a.glyph}</span>
          ${a.badge && a.state === 'ready' ? `<span class="pc-app-badge">${a.badge}</span>` : ''}
          ${mark}
        </span>
        <span class="pc-app-name">${a.name}</span>
      </button>
    `;
  }

  _mailWindowBody() {
    const gs = this.gameState;
    const mails = gs.getMails();
    const resultHtml = this._result ? `<div class="pc-run ${this._result.tone}"><div class="pc-run-stamp">${this._result.tone === 'loss' ? '⚠️' : '✅'} Fatto</div><div>${this._result.text}</div></div>` : '';
    const mail = this._mailId ? mails.find((m) => m.id === this._mailId) : null;
    if (mail) {
      let body;
      if (mail.pec) {
        body = `
          <div class="pc-mail-meta">Prot. #${gs.dayNumber * 17 + 402} · Posta Elettronica Certificata</div>
          <p>Gentile cliente, ecco il listino ufficiale della settimana. Si prenota una volta a settimana.</p>
          ${gs.todayFlags?.friendFx?.flankerVip || gs.life?.friends?.flankerNextPec ? '<div class="result-banner win" style="margin-bottom:8px"><div class="result-quote">🌹 <strong>Lista VIP di Flanker attiva:</strong> −50% già applicato su questa PEC!</div></div>' : ''}
          <div class="shop-list">
            ${PEC_NIGHT_TIERS.map(
              (t) => `
                <div class="shop-item">
                  <div class="shop-item-left">
                    <span class="shop-icon">${t.icon}</span>
                    <div>
                      <div class="shop-item-title">${t.name} <span class="shop-bonus">+${t.bonusPct}%</span></div>
                      <div class="shop-item-desc">${t.description}</div>
                    </div>
                  </div>
                  <button type="button" class="shop-buy-btn trophy" data-action="book-donnine" data-id="${t.id}" ${gs.money >= gs.getPecTierPrice(t.price) && !gs.isSleepyTime() ? '' : 'disabled'}>${formatNum(gs.getPecTierPrice(t.price))} €</button>
                </div>`
            ).join('')}
          </div>
        `;
      } else {
        body = mail.body.map((p) => `<p>${p}</p>`).join('');
      }
      return `
        <button type="button" class="pc-mail-back" data-action="mail-back">← Posta in arrivo</button>
        <div class="pc-mail-read">
          <div class="pc-mail-subject">${mail.subject}</div>
          <div class="pc-mail-from">Da: ${mail.from}</div>
          <div class="pc-mail-text">${body}</div>
        </div>
      `;
    }
    return `
      ${resultHtml}
      <div class="pc-mail-list">
        ${mails.length
          ? mails
              .map(
                (m) => `
                <button type="button" class="pc-mail-row ${m.read ? '' : 'unread'} ${m.pec ? 'pec' : ''}" data-action="mail-open" data-id="${m.id}">
                  <span class="pc-mail-dot"></span>
                  <span class="pc-mail-row-main">
                    <span class="pc-mail-row-from">${m.from}${m.pec ? ' <b>PEC</b>' : ''}</span>
                    <span class="pc-mail-row-subj">${m.subject}</span>
                  </span>
                </button>`
              )
              .join('')
          : '<div class="pc-mail-empty">Nessuna mail. Strano, di solito qualcuno scrive sempre.</div>'}
      </div>
    `;
  }

  _windowHtml() {
    if (!this._app) return '';
    const app = this._apps().find((a) => a.id === this._app);
    if (!app) return '';
    let body;
    if (app.id === 'mail') {
      body = this._mailWindowBody();
    } else {
      const r = this._result;
      const again = r && app.state === 'ready' && app.id === 'rl'
        ? `<button type="button" class="btn-primary" data-action="app-again">▶ Gioca un'altra partita (${app.badge} rimaste)</button>`
        : '';
      let main;
      if (r) main = `<div class="pc-run ${r.tone}"><div class="pc-run-stamp">${r.tone === 'loss' ? '⚠️ Eseguito' : '✅ Eseguito'}</div><div>${r.text}</div></div>`;
      else if (app.state === 'done') main = `<div class="pc-run info"><div class="pc-run-stamp">✓ Già fatto</div><div>${app.doneText}</div></div>`;
      else if (app.state === 'wait') main = `<div class="pc-run info"><div class="pc-run-stamp">🕗 Non ora</div><div>${app.waitText || ''}</div></div>`;
      else if (app.state === 'sleep') main = '<div class="pc-run info"><div class="pc-run-stamp">😴 Troppo tardi</div><div>È ora di dormire: il PC si riaccende domani.</div></div>';
      else main = '';
      body = `${app.info ? `<div class="pc-app-info">${app.info}</div>` : ''}${main}${again}`;
    }
    return `
      <div class="pc-window">
        <div class="pc-window-bar ${app.cls}">
          <span>${app.glyph} ${app.name}</span>
          <button type="button" class="pc-window-x" data-action="win-close" aria-label="Chiudi finestra">✕</button>
        </div>
        <div class="pc-window-body">${body}</div>
      </div>
    `;
  }

  render() {
    if (!this.isOpen || !this.root) return;
    const gs = this.gameState;
    const sleepy = gs.isSleepyTime();
    const apps = this._apps();

    const notes = [];
    if (gs.todayFlags?.montyTriggeredToday) {
      notes.push(`<div class="pc-toast loss">🎙️ <strong>Debuff Monty</strong> attivo oggi (-20% morale${gs.todayFlags.montyLoss ? `, -${formatNum(gs.todayFlags.montyLoss)} €` : ''})</div>`);
    }
    const rumor = gs.getActiveDiscordRumor?.()?.text || '';
    if (rumor) notes.push(`<div class="pc-toast">💬 <strong>Discord</strong> · ${rumor}</div>`);

    const ac = gs.hasAcHeater
      ? `<button type="button" class="pc-tray-btn ${gs.isAcHeaterActive() ? 'on' : ''}" data-action="toggle-ac" title="${gs.isAcHeaterActive() ? 'Condizionatore 32°C acceso: +10% su PC, RL, Raid, Console, Juve e Schedina' : 'Accendi il condizionatore a 32°C (+10%)'}">${gs.isAcHeaterActive() ? '🌡️ 32°C' : '❄️ Spento'}</button>`
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet pc-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">HIGH-END GAMING RGB RIG</div>
            <h2 class="modal-title">🖥️ Postazione del Berò</h2>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>
        <div class="modal-body">
          <div class="pc-monitor">
            <div class="pc-screen">
              <div class="pc-wallpaper-logo">CASINÒ BERÒ</div>
              ${notes.length ? `<div class="pc-toasts">${notes.join('')}</div>` : ''}
              <div class="pc-desktop">${apps.map((a) => this._iconHtml(a)).join('')}</div>
              ${this._windowHtml()}
            </div>
            <div class="pc-taskbar">
              <span class="pc-start">B</span>
              <span class="pc-taskbar-apps">${apps
                .filter((a) => a.id === this._app)
                .map((a) => `<span class="pc-task-active">${a.glyph}</span>`)
                .join('')}</span>
              <span class="pc-tray">${ac}<span class="pc-clock"><b>${gs.clockText}</b><small>G${gs.dayNumber} · ${gs.weekdayName}</small></span></span>
            </div>
          </div>
          <div class="result-actions">
            ${sleepy && gs.canPullAllNighter() ? '<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>' : ''}
            ${sleepy ? `<button type="button" class="${gs.canPullAllNighter() ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire (Giorno ${gs.dayNumber + 1})</button>` : ''}
            <button type="button" class="btn-secondary" data-action="close">💤 Vai AFK</button>
          </div>
        </div>
      </div>
    `;
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

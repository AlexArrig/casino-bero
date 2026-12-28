import { GAME_MINUTES } from '../game/GameBalance.js';
import { CONSOLES } from '../game/ShopCatalog.js';
import { PEC_NIGHT_TIERS } from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';
import { LIFE_GAMES_OPEN } from '../game/LifeCatalog.js';

export class PcModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onGoToKitchen: () => void, onOpenShop: () => void, onPlayConsole: (id: string) => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this._log = '';
    this._logTone = 'win';
    this._showPec = false;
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
    this._log = '';
    this._logTone = 'win';
    this._showPec = false;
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
    const sleepy = gs.isSleepyTime();
    const nerdAvailable = !sleepy && !gs.todayFlags.nerdedPc;
    const discordAvailable = !gs.todayFlags.checkedDiscord && !gs.areAllMealsResolved();
    const rumor = gs.getActiveDiscordRumor?.()?.text || '';
    const raidDoneWeek = gs.hasDoneWowRaidThisWeek();
    const raidReady = gs.canStartWowRaid();
    const raidWaitingEvening = !raidDoneWeek && !sleepy && !gs.isPostDinnerEvening();

    const housebound = gs.isHouseboundByCrash();
    const pecDoneWeek = gs.hasDoneDonnineThisWeek();
    const pecAvailable = !housebound && !pecDoneWeek && !sleepy;
    if (!pecAvailable) this._showPec = false;

    const rlRank = gs.getRocketLeagueRank();
    const rlLeft = gs.getRocketLeaguePlaysLeft();
    const rlReady = !sleepy && rlLeft > 0;
    const rlSsl = Boolean(gs.rocketLeague?.reachedSsl);

    const pecListHtml =
      pecAvailable && this._showPec
        ? `
          <div class="pec-box">
            <div class="pec-header">
              <strong>📨 POSTA ELETTRONICA CERTIFICATA (PEC)</strong>
              <span>Da: agenzia.notte.versilia@pec.it · Prot. #${gs.dayNumber * 17 + 402}</span>
              <span>Oggetto: Listino Ufficiale Serata a Donnine (Settimana ${gs.getWeekNumber()})</span>
            </div>
            <div class="shop-list">
              ${PEC_NIGHT_TIERS.map((t) => {
                const canBook = gs.money >= t.price;
                return `
                  <div class="shop-item">
                    <div class="shop-item-left">
                      <span class="shop-icon">${t.icon}</span>
                      <div>
                        <div class="shop-item-title">${t.name} <span class="shop-bonus">+${t.bonusPct}%</span></div>
                        <div class="shop-item-desc">${t.description}</div>
                      </div>
                    </div>
                    <button type="button" class="shop-buy-btn trophy" data-action="book-donnine" data-id="${t.id}" ${canBook ? '' : 'disabled'}>
                      ${formatNum(t.price)} €
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `
        : '';

    const activityCards = [];

    if (rlReady) {
      activityCards.push(`
        <button type="button" class="decision-card rl" data-action="rocket-league">
          <div class="decision-head">
            <span>🚗 Rocket League · ⏱️ +25m${gs.hasCyclistStance ? ' · 🚴 +15%' : ''}</span>
            <span class="decision-tag" style="color:${rlRank.color}">${rlRank.icon} ${rlRank.name} · ${rlLeft}/4</span>
          </div>
          <div class="decision-desc">
            Ranked 2v2 da Gold I fino a <strong>Supersonic Legend (SSL)</strong>! Record: ${gs.rocketLeague.wins}V-${gs.rocketLeague.losses}S${gs.hasCyclistStance ? ' · 🚴 <strong>Posizione da Ciclista (+15%!)</strong>' : ''}${rlSsl ? ' · 🌟 <strong>Supersonic Legend (+25%!)</strong>' : ''}
          </div>
        </button>
      `);
    }

    if (nerdAvailable) {
      activityCards.push(`
        <button type="button" class="decision-card work" data-action="nerd">
          <div class="decision-head">
            <span>🎮 Nerda al PC (Sessione Ranked)</span>
            <span class="decision-tag">⏱️ +1h</span>
          </div>
          <div class="decision-desc">
            Sedia ergonomica reclinata, RGB al massimo e Discord acceso: buttati in partita!
          </div>
        </button>
      `);
    }

    if (raidReady) {
      activityCards.push(`
        <button type="button" class="decision-card raid" data-action="wow-raid">
          <div class="decision-head">
            <span>⚔️ Raid WoW — Gilda GLI SPETTRI (1/sett.)</span>
            <span class="decision-tag">⏱️ TUTTA LA SERA</span>
          </div>
          <div class="decision-desc">
            Entra in vocale con GLI SPETTRI su World of Warcraft! Ti porta via tutta la sera fino alle ${gs.getBedtimeLabel()}.
          </div>
        </button>
      `);
    }

    if (pecAvailable) {
      activityCards.push(`
        <button type="button" class="decision-card pec" data-action="toggle-pec">
          <div class="decision-head">
            <span>📨 PEC Certificata — Serata a Donnine (1/sett.)</span>
            <span class="decision-tag">1 NUOVA PEC</span>
          </div>
          <div class="decision-desc">
            Ti è arrivata la PEC settimanale col listino prezzi ufficiale! Clicca per aprire la busta certificata.
          </div>
        </button>
        ${pecListHtml}
      `);
    }

    if (discordAvailable) {
      activityCards.push(`
        <button type="button" class="decision-card giaguaro" data-action="discord">
          <div class="decision-head">
            <span>💬 Apri Discord</span>
            <span class="decision-tag">INDIZIO GRATIS</span>
          </div>
          <div class="decision-desc">
            Leggi i pronostici del gruppo sul menù di oggi della Friggitora: ottieni 1 indizio gratis su un pasto!
          </div>
        </button>
      `);
    }

    // v5.59.0: RLCS su Rocket League 2 (invito da Capo della Serra) e Commando Versilia
    const rlcs = gs.getRlcsStatus?.();
    if (rlcs) {
      activityCards.push(`
        <button type="button" class="decision-card rl" data-action="rlcs" ${rlcs.ready ? '' : 'disabled'}>
          <div class="decision-head">
            <span>🏆 RLCS · Rocket League 2 · ⏱️ +60m</span>
            <span class="decision-tag">${rlcs.doneThisWeek ? 'GIOCATI' : 'BETA ' + rlcs.code}</span>
          </div>
          <div class="decision-desc">
            I primi RLCS della storia su RL2, in beta. Quarti, semifinale e finale: premi ${rlcs.prizes.map((p) => `${p.name} ${formatNum(p.prize)} €`).join(' · ')}. Più alto il tuo rank su RL, meglio giochi.${rlcs.champion ? ` · 🏆 Campione ${rlcs.champion} ${rlcs.champion === 1 ? 'volta' : 'volte'}` : ''}${rlcs.doneThisWeek ? ' · Torna la settimana prossima.' : ''}
          </div>
        </button>
      `);
    }
    if (!sleepy && LIFE_GAMES_OPEN) {
      const sh = gs.getShooterStatus();
      activityCards.push(`
        <button type="button" class="decision-card raid" data-action="shooter">
          <div class="decision-head">
            <span>🎯 Commando Versilia · ⏱️ +20m</span>
            <span class="decision-tag">SPARATUTTO</span>
          </div>
          <div class="decision-desc">
            Sparatutto in prima persona: ondate di soldati nel deposito delle serre, armi da comprare nell'Armeria. Record: <strong>${sh.bestWave}</strong> ondate.
          </div>
        </button>
      `);
    }

    const playableConsoles = CONSOLES.filter(
      // Lo Steam Deck apre Aviator, che non ha limite giornaliero.
      (c) => gs.hasConsole(c.id) && !sleepy && (c.id === 'steamdeck' || gs.getConsolePlaysLeft(c.id) > 0)
    );
    const unownedConsoles = CONSOLES.filter((c) => !gs.hasConsole(c.id));

    const playableConsolesHtml = playableConsoles
      .map((c) => {
        const playsLeft = gs.getConsolePlaysLeft(c.id);
        return `
          <div class="shop-item unlocked">
            <div class="shop-item-left">
              <span class="shop-icon">${c.icon}</span>
              <div>
                <div class="shop-item-title">${c.name}</div>
                <div class="shop-item-desc">${c.id === 'steamdeck' ? `Aviator del Berò · partite illimitate · ⏱️ +${GAME_MINUTES.aviator}m` : `${c.gameTitle} · Partite oggi: ${playsLeft}/3 · ⏱️ +15m`}</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn play" data-action="play-console" data-id="${c.id}">
              ▶ Gioca
            </button>
          </div>
        `;
      })
      .join('');

    const unownedConsolesHtml = unownedConsoles
      .map(
        (c) => `
          <div class="shop-item">
            <div class="shop-item-left">
              <span class="shop-icon">${c.icon}</span>
              <div>
                <div class="shop-item-title">${c.name} <span class="shop-owned">${formatNum(c.price)} €</span></div>
                <div class="shop-item-desc">Comprala al Negozio per giocare a "${c.gameTitle}"</div>
              </div>
            </div>
            <button type="button" class="shop-buy-btn" data-action="shop">Shop</button>
          </div>
        `
      )
      .join('');

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">PC High-End del Berò</div>
            <h2 class="modal-title">🖥️ Postazione & Console</h2>
            <div class="modal-sub">
              Giorno ${gs.dayNumber} (${gs.clockText}) · Saldo: <strong>${formatNum(gs.money)} €</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          ${
            gs.hasAcHeater
              ? `<div class="ac-banner ${gs.isAcHeaterActive() ? 'on' : 'off'}">
                  <div>
                    <strong>${gs.isAcHeaterActive() ? '🌡️ Condizionatore 24/7: 32°C FISSI' : '❄️ Condizionatore: SPENTO'}</strong>
                    <small>${
                      gs.isAcHeaterActive()
                        ? '+10% addizionale (oltre il cap 75%!) attivo su PC, Rocket League, Raid, Console, Juve & Schedina'
                        : 'Accendilo 24/7 per avere 32°C fissi e +10% addizionale su tutto in Camera!'
                    }</small>
                  </div>
                  <button type="button" class="shop-buy-btn ${gs.isAcHeaterActive() ? '' : 'trophy'}" data-action="toggle-ac">
                    ${gs.isAcHeaterActive() ? 'Spegni' : '🔥 32°C'}
                  </button>
                </div>`
              : ''
          }
          ${this._log ? `<div class="result-banner ${this._logTone}"><div class="result-quote">${this._log}</div></div>` : ''}
          ${
            gs.todayFlags?.montyTriggeredToday && !this._log?.includes('DEBUFF MONTY')
              ? `<div class="result-banner loss"><div class="result-quote">🎙️ <strong>Debuff Monty attivo oggi</strong> (-20% morale${gs.todayFlags.montyLoss ? `, -${formatNum(gs.todayFlags.montyLoss)} €` : ''}) — "Il Monty mi sta proprio sulle palle"</div></div>`
              : ''
          }
          ${
            rumor
              ? `<div class="whatsapp-hint"><div class="whatsapp-title">💬 Gossip Discord di Oggi:</div><div class="whatsapp-text">${rumor}</div></div>`
              : ''
          }

          ${
            activityCards.length > 0
              ? `<div class="decision-stack">${activityCards.join('')}</div>`
              : `<div class="morning-subcard">✅ ${sleepy ? 'Troppo tardi per giocare al PC: ora di dormire!' : 'Hai già completato tutte le attività PC disponibili per ora!'}</div>`
          }

          ${
            raidWaitingEvening
              ? `<div class="morning-subcard">⏳ <strong>Dopo cena (dalle 20:00)</strong> si sblocca il Raid WoW con GLI SPETTRI!</div>`
              : ''
          }

          ${
            playableConsolesHtml
              ? `
                <div class="shop-section-title">🕹️ Console pronte da giocare</div>
                <div class="shop-list">${playableConsolesHtml}</div>
              `
              : ''
          }

          ${
            unownedConsolesHtml
              ? `
                <div class="shop-section-title">🛒 Console acquistabili al Negozio</div>
                <div class="shop-list">${unownedConsolesHtml}</div>
              `
              : ''
          }

          <div class="result-actions">
            ${
              sleepy && gs.canPullAllNighter()
                ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>`
                : ''
            }
            ${
              sleepy
                ? `<button type="button" class="${gs.canPullAllNighter() ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire (Giorno ${gs.dayNumber + 1})</button>`
                : `<button type="button" class="btn-primary" data-action="kitchen">🍳 Vai in Cucina per Scommettere</button>`
            }
            <button type="button" class="btn-secondary" data-action="close">
              Torna in Camera del Berò
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'toggle-ac') {
          this.gameState.toggleAcHeater();
          this.render();
          return;
        }
        if (action === 'rlcs') {
          const res = this.gameState.playRlcs();
          if (!res.ok) {
            this._log = res.message;
            this._logTone = 'loss';
          } else {
            const path = res.rounds.map((r) => `${r.won ? '✅' : '❌'} ${r.name} ${r.score}`).join(' · ');
            this._log = res.champion
              ? `🏆 CAMPIONE RLCS SU RL2! ${path} · +${formatNum(res.prize)} €`
              : res.prize > 0
                ? `🚗 RLCS: ${path} · +${formatNum(res.prize)} €`
                : `🚗 RLCS: ${path}. Fuori subito, la beta ha ancora qualche bug.`;
            this._logTone = res.prize > 0 ? 'win' : 'loss';
          }
          this.render();
          return;
        }
        if (action === 'shooter') {
          this.callbacks.onOpenShooter?.();
          return;
        }
        if (action === 'rocket-league') {
          const res = this.gameState.playRocketLeague();
          this._log = res.message;
          this._logTone = res.montyTriggered || res.outcome === 'derank' ? 'loss' : 'win';
          this.render();
          return;
        }
        if (action === 'nerd') {
          const res = this.gameState.doNerdAtPc();
          this._log = res.message;
          this._logTone = res.ok && !res.montyTriggered ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'wow-raid') {
          const res = this.gameState.doWowRaid();
          this._log = res.message;
          this._logTone = res.ok && !res.montyTriggered ? 'win' : 'loss';
          this.render();
          return;
        }
        if (action === 'toggle-pec') {
          this._showPec = !this._showPec;
          this.gameState.emitSound('whatsapp');
          this.render();
          return;
        }
        if (action === 'book-donnine') {
          const res = this.gameState.goOutDonnine(btn.dataset.id);
          this._log = res.message;
          this._logTone = res.ok ? 'win' : 'loss';
          if (res.ok) this._showPec = false;
          this.render();
          return;
        }
        if (action === 'allnighter') {
          if (this.gameState.startAllNighter().ok) {
            this.render();
          }
          return;
        }
        if (action === 'sleep') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onSleep?.();
          return;
        }
        if (action === 'discord') {
          const res = this.gameState.doCheckDiscord();
          this._log = res.message;
          this._logTone = res.ok ? 'win' : 'info';
          this.render();
          return;
        }
        if (action === 'play-console') {
          const consoleId = btn.dataset.id;
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onPlayConsole?.(consoleId);
          return;
        }
        if (action === 'shop') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenShop?.();
          return;
        }
        if (action === 'kitchen') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onGoToKitchen?.();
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

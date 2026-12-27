import { ACHIEVEMENTS } from '../game/AchievementsCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { getIsoWeekId } from '../game/ExpansionCatalog.js';
import { formatRecordScore, RECORD_GAMES } from '../game/RecordsCatalog.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTimeAgo(ts) {
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'ora';
  if (diffMin < 60) return `${diffMin}m fa`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${h}h fa`;
  return `${Math.floor(h / 24)}g fa`;
}

export class SocialModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../core/CloudSync.js').CloudSync} cloudSync
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenAuth: () => void }} callbacks
   */
  constructor(container, cloudSync, gameState, callbacks) {
    this.container = container;
    this.cloudSync = cloudSync;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'leaderboard'; // 'leaderboard' | 'records' | 'wall' | 'challenges' | 'achievements'
    this.sort = 'money';
    this.entries = [];
    this.recordsByGame = {};
    this.selectedRecordGame = 'plinko';
    this.wallMessages = [];
    this.loading = false;
    this.wallError = '';
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(defaultTab = 'leaderboard') {
    this.tab = defaultTab;
    this.wallError = '';
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
    this._refreshData();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  async _refreshData() {
    if (!this.isOpen) return;
    if (this.tab === 'leaderboard') {
      this.loading = true;
      this.render();
      if (this.sort === 'weekly_seed') {
        const res = await this.cloudSync.fetchWeeklySeedLeaderboard(getIsoWeekId());
        this.entries = res.entries || [];
      } else {
        const res = await this.cloudSync.fetchLeaderboard(this.sort);
        this.entries = res.entries || [];
      }
      this.loading = false;
      this.render();
    } else if (this.tab === 'records') {
      this.loading = true;
      this.render();
      const res = await this.cloudSync.fetchAllGameRecords();
      this.recordsByGame = res.byGame || {};
      this.loading = false;
      this.render();
    } else if (this.tab === 'wall') {
      this.loading = true;
      this.render();
      const res = await this.cloudSync.fetchWall();
      this.wallMessages = res.messages || [];
      this.loading = false;
      this.render();
    }
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const myUser = this.cloudSync.getUsername();
    const gs = this.gameState;

    let bodyHtml = '';

    if (this.tab === 'leaderboard') {
      const rowsHtml = this.loading
        ? `<div class="morning-subcard">Caricamento classifica amici...</div>`
        : this.entries.length === 0
          ? `<div class="morning-subcard">Nessun giocatore ancora in classifica! Fai login e gioca per salire sul podio.</div>`
          : this.entries
              .map((entry, idx) => {
                const isMe = myUser && entry.username.toLowerCase() === myUser.toLowerCase();
                const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                const statValue =
                  this.sort === 'weekly_seed'
                    ? `+${(entry.profit || 0).toLocaleString('it-IT')} €`
                    : this.sort === 'ascension'
                      ? (entry.ascensionLevel || 0) > 0
                        ? `🔱 ${toRoman(entry.ascensionLevel)} · ⭐${entry.prestigeStars || 0}`
                        : `⭐ Prestigio ${entry.prestigeStars || 0}`
                      : this.sort === 'days_off'
                        ? `🩹 ${entry.daysOff}g a casa`
                        : this.sort === 'giaguaro'
                          ? `🐆 ${entry.giaguaroCount} giaguari`
                          : `${entry.money.toLocaleString('it-IT')} €`;
                const ascHtml =
                  (entry.ascensionLevel || 0) > 0
                    ? `<span class="lb-vip-pill" style="background:rgba(56,232,255,0.22);border-color:#38e8ff;color:#e0f7ff">🔱 ${toRoman(entry.ascensionLevel)}</span>`
                    : '';
                const starsHtml =
                  (entry.prestigeStars || 0) > 0
                    ? `<span class="lb-vip-pill">${entry.prestigeStars > 5 ? `⭐×${entry.prestigeStars}` : '⭐'.repeat(entry.prestigeStars)}</span>`
                    : '';
                return `
                  <div class="lb-row ${isMe ? 'lb-me' : ''}">
                    <div class="lb-rank">${medal}</div>
                    <div class="lb-info">
                      <div class="lb-name">
                        @${escapeHtml(entry.username)} ${entry.hasJeep ? '🚙' : ''}${entry.sameSeed ? ' 📅' : ''}
                        ${ascHtml}
                        ${starsHtml}
                        ${entry.vipTitle ? `<span class="lb-vip-pill">${escapeHtml(entry.vipTitle)}</span>` : ''}
                      </div>
                      <div class="lb-meta">Giorno ${entry.dayNumber}${this.sort === 'weekly_seed' ? (entry.sameSeed ? ' · Seme Comune ✓' : ' · Classica') : ` · 🏅 ${entry.achievementsCount} obiettivi`}</div>
                    </div>
                    <div class="lb-val">${statValue}</div>
                  </div>
                `;
              })
              .join('');

      const isoWeek = getIsoWeekId();
      const sameSeedCard =
        this.sort === 'weekly_seed'
          ? `
            <div class="morning-subcard">
              📅 <strong>Settimana Uguale (${isoWeek})</strong>: tutti gli amici giocano con lo stesso menù e gli stessi eventi! Tuo profitto settimanale: <strong>+${(gs.isoWeekProfit || 0).toLocaleString('it-IT')} €</strong>.
            </div>
            ${
              !gs.isSameSeedMode
                ? `<button type="button" class="btn-primary" data-action="activate-same-seed">📅 Attiva Seme Comune "${isoWeek}"</button>`
                : `<div class="result-banner win"><div class="result-quote">✅ Seme Comune ${isoWeek} attivo! Il tuo punteggio si aggiorna automaticamente su Cloud D1.</div></div>`
            }
          `
          : '';

      bodyHtml = `
        <div class="sort-row" style="grid-template-columns:repeat(2,1fr)">
          <button type="button" class="stake-btn ${this.sort === 'money' ? 'active' : ''}" data-action="sort" data-sort="money">💶 Patrimonio</button>
          <button type="button" class="stake-btn ${this.sort === 'ascension' ? 'active' : ''}" data-action="sort" data-sort="ascension">🔱 Ascensione</button>
          <button type="button" class="stake-btn ${this.sort === 'weekly_seed' ? 'active' : ''}" data-action="sort" data-sort="weekly_seed">📅 Settimana Uguale</button>
          <button type="button" class="stake-btn ${this.sort === 'days_off' ? 'active' : ''}" data-action="sort" data-sort="days_off">🩹 Giorni a Casa</button>
          <button type="button" class="stake-btn ${this.sort === 'giaguaro' ? 'active' : ''}" data-action="sort" data-sort="giaguaro" style="grid-column:1 / -1">🐆 Giaguari</button>
        </div>
        ${sameSeedCard}
        ${
          !myUser
            ? `<button type="button" class="btn-secondary" data-action="open-auth">☁️ Accedi per apparire in classifica!</button>`
            : ''
        }
        <div class="lb-list">${rowsHtml}</div>
      `;
    } else if (this.tab === 'wall') {
      const formHtml = myUser
        ? `
          <form class="wall-form" data-ref="wallForm">
            <input type="text" name="msg" class="auth-input" placeholder="Lascia uno sfottò o un pronostico su Berò..." maxlength="180" required />
            <button type="submit" class="shop-buy-btn">Invia</button>
          </form>
        `
        : `<button type="button" class="btn-secondary" data-action="open-auth">☁️ Accedi per scrivere sulla Bacheca Amici</button>`;

      const msgsHtml = this.loading
        ? `<div class="morning-subcard">Caricamento bacheca...</div>`
        : this.wallMessages.length === 0
          ? `<div class="morning-subcard">Nessun messaggio ancora! Scrivi il primo pronostico sulla Friggitora.</div>`
          : this.wallMessages
              .map((m) => {
                const isVip = typeof m.message === 'string' && m.message.startsWith('[VIP]');
                const cleanText = isVip ? m.message.replace(/^\[VIP\]\s*/, '') : m.message;
                return `
                  <div class="wall-msg ${isVip ? 'vip-gold' : ''}">
                    <div class="wall-msg-head">
                      <strong>${isVip ? '👑 ' : ''}@${escapeHtml(m.username)}</strong>
                      <span>${formatTimeAgo(m.createdAt)}</span>
                    </div>
                    <div class="wall-msg-body">${escapeHtml(cleanText)}</div>
                  </div>
                `;
              })
              .join('');

      bodyHtml = `
        ${this.wallError ? `<div class="result-banner loss"><div class="result-quote">${escapeHtml(this.wallError)}</div></div>` : ''}
        ${formHtml}
        <div class="wall-list">${msgsHtml}</div>
      `;
    } else if (this.tab === 'challenges') {
      const challenges = gs.getWeeklyChallenges();
      const chHtml = challenges
        .map((c) => {
          const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
          const ready = !c.claimed && c.progress >= c.target;
          return `
            <div class="shop-item ${c.claimed ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon">${c.icon}</span>
                <div style="flex:1">
                  <div class="shop-item-title">${c.title} <span class="shop-bonus">+${c.rewardEuro} €${c.rewardPack ? ' + PU' : ''}</span></div>
                  <div class="shop-item-desc">${c.desc} (${Math.min(c.progress, c.target)}/${c.target})</div>
                  <div class="jeep-progress" style="margin-top:5px"><div class="jeep-progress-bar" style="width:${pct}%"></div></div>
                </div>
              </div>
              ${
                c.claimed
                  ? `<span class="shop-badge-owned">PRESO ✓</span>`
                  : ready
                    ? `<button type="button" class="shop-buy-btn trophy" data-action="claim-weekly" data-id="${c.id}">Riscatta!</button>`
                    : `<span class="ach-locked">${Math.min(c.progress, c.target)}/${c.target}</span>`
              }
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="morning-subcard">
          🔥 <strong>Sfide della Settimana ${gs.getWeekNumber()}</strong> — Si resettano ogni Lunedì! Completa le 3 sfide per bonus cassa extra!
        </div>
        <div class="shop-list">${chHtml}</div>
      `;
    } else if (this.tab === 'records') {
      const selMeta = RECORD_GAMES.find((g) => g.id === this.selectedRecordGame) || RECORD_GAMES[0];
      const serverRows = [...(this.recordsByGame[selMeta.id] || [])];
      const myLocal = gs.personalRecords?.[selMeta.id];
      if (myLocal && myLocal.score > 0) {
        const myLabel = myUser || 'Tu (Locale)';
        const ex = serverRows.find((r) => r.username.toLowerCase() === myLabel.toLowerCase());
        if (!ex) {
          serverRows.push({ username: myLabel, score: myLocal.score, detail: myLocal.detail || '', localOnly: !myUser });
        } else if (myLocal.score > ex.score) {
          ex.score = myLocal.score;
          ex.detail = myLocal.detail || ex.detail;
        }
        serverRows.sort((a, b) => b.score - a.score);
      }

      const pillsHtml = RECORD_GAMES.map((g) => {
        const hasAny = (this.recordsByGame[g.id]?.length || 0) > 0 || Boolean(gs.personalRecords?.[g.id]);
        return `<button type="button" class="stake-btn ${selMeta.id === g.id ? 'active' : ''}" data-action="rec-game" data-game="${g.id}">${g.icon} ${g.name}${hasAny ? '' : ''}</button>`;
      }).join('');

      const rowsHtml = this.loading
        ? `<div class="morning-subcard">Caricamento Hall of Fame del gruppo...</div>`
        : serverRows.length === 0
          ? `<div class="morning-subcard">Nessun record registrato per <strong>${selMeta.icon} ${selMeta.name}</strong>! Gioca e piazza il primo punteggio sul podio 🏆</div>`
          : serverRows
              .map((r, i) => {
                const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
                const isMe = (myUser && r.username.toLowerCase() === myUser.toLowerCase()) || r.localOnly;
                return `
                  <div class="lb-row ${isMe ? 'lb-me' : ''}">
                    <div class="lb-rank">${medal}</div>
                    <div class="lb-info">
                      <div class="lb-name">${r.localOnly ? escapeHtml(r.username) : `@${escapeHtml(r.username)}`}</div>
                      ${r.detail ? `<div class="lb-meta">${escapeHtml(r.detail)}</div>` : ''}
                    </div>
                    <div class="lb-score">${formatRecordScore(selMeta.id, r.score)}</div>
                  </div>
                `;
              })
              .join('');

      bodyHtml = `
        <div class="morning-subcard">
          🏆 <strong>Hall of Fame del Gruppo</strong> — Seleziona un gioco per vedere il miglior punteggio/vincita di ogni giocatore!
        </div>
        <div class="records-game-pills">${pillsHtml}</div>
        <div class="records-card">
          <div class="records-card-head">
            <strong>${selMeta.icon} ${selMeta.name}</strong>
            <small>${selMeta.metric}</small>
          </div>
          <div class="lb-list">${rowsHtml}</div>
        </div>
      `;
    } else {
      const statsHtml = `
        <div class="morning-summary">
          <div>🚜 Lavoro: <strong>${gs.daysWorked}g</strong></div>
          <div>🩹 A casa: <strong>${gs.totalDaysOff}g</strong></div>
          <div>🐆 Giaguari: <strong>${gs.giaguaroCount}</strong></div>
        </div>
      `;

      const achHtml = ACHIEVEMENTS.map((a) => {
        const unlocked = gs.hasAchievement(a.id);
        return `
          <div class="shop-item ${unlocked ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${a.icon}</span>
              <div>
                <div class="shop-item-title">${a.name} <span class="shop-bonus">+${a.reward} €</span></div>
                <div class="shop-item-desc">${a.desc}</div>
              </div>
            </div>
            <span class="${unlocked ? 'shop-badge-owned' : 'ach-locked'}">${unlocked ? 'PRESO ✓' : '🔒'}</span>
          </div>
        `;
      }).join('');

      bodyHtml = `
        ${statsHtml}
        <div class="shop-section-title">🏅 Obiettivi (${gs.achievements.length}/${ACHIEVEMENTS.length})</div>
        <div class="shop-list">${achHtml}</div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Community Casinò Berò</div>
            <h2 class="modal-title">🏆 Amici, Bacheca & Obiettivi</h2>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'leaderboard' ? 'active' : ''}" data-action="tab" data-tab="leaderboard"><span>🏆 Classifica</span></button>
          <button type="button" class="meal-tab ${this.tab === 'records' ? 'active' : ''}" data-action="tab" data-tab="records"><span>🥇 Record</span></button>
          <button type="button" class="meal-tab ${this.tab === 'wall' ? 'active' : ''}" data-action="tab" data-tab="wall"><span>💬 Bacheca</span></button>
          <button type="button" class="meal-tab ${this.tab === 'challenges' ? 'active' : ''}" data-action="tab" data-tab="challenges"><span>🎯 Sfide${gs.hasClaimableWeeklyChallenge() ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'achievements' ? 'active' : ''}" data-action="tab" data-tab="achievements"><span>🏅 Obiettivi</span></button>
        </div>

        <div class="modal-body">
          ${bodyHtml}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'close') {
          this.close();
          return;
        }
        if (action === 'tab') {
          this.tab = btn.dataset.tab;
          this.wallError = '';
          this.render();
          this._refreshData();
          return;
        }
        if (action === 'sort') {
          this.sort = btn.dataset.sort;
          this._refreshData();
          return;
        }
        if (action === 'rec-game') {
          this.selectedRecordGame = btn.dataset.game;
          this.render();
          return;
        }
        if (action === 'open-auth') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenAuth?.();
          return;
        }
        if (action === 'claim-weekly') {
          this.gameState.claimWeeklyChallenge(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'activate-same-seed') {
          this.gameState.activateSameSeedWeek();
          if (this.cloudSync.isLoggedIn()) {
            this.cloudSync.pushSaveNow(this.gameState.exportSaveData()).then(() => this._refreshData());
          } else if (this.tab === 'records') {
      const selMeta = RECORD_GAMES.find((g) => g.id === this.selectedRecordGame) || RECORD_GAMES[0];
      const serverRows = [...(this.recordsByGame[selMeta.id] || [])];
      const myLocal = gs.personalRecords?.[selMeta.id];
      if (myLocal && myLocal.score > 0) {
        const myLabel = myUser || 'Tu (Locale)';
        const ex = serverRows.find((r) => r.username.toLowerCase() === myLabel.toLowerCase());
        if (!ex) {
          serverRows.push({ username: myLabel, score: myLocal.score, detail: myLocal.detail || '', localOnly: !myUser });
        } else if (myLocal.score > ex.score) {
          ex.score = myLocal.score;
          ex.detail = myLocal.detail || ex.detail;
        }
        serverRows.sort((a, b) => b.score - a.score);
      }

      const pillsHtml = RECORD_GAMES.map((g) => {
        const hasAny = (this.recordsByGame[g.id]?.length || 0) > 0 || Boolean(gs.personalRecords?.[g.id]);
        return `<button type="button" class="stake-btn ${selMeta.id === g.id ? 'active' : ''}" data-action="rec-game" data-game="${g.id}">${g.icon} ${g.name}${hasAny ? '' : ''}</button>`;
      }).join('');

      const rowsHtml = this.loading
        ? `<div class="morning-subcard">Caricamento Hall of Fame del gruppo...</div>`
        : serverRows.length === 0
          ? `<div class="morning-subcard">Nessun record registrato per <strong>${selMeta.icon} ${selMeta.name}</strong>! Gioca e piazza il primo punteggio sul podio 🏆</div>`
          : serverRows
              .map((r, i) => {
                const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
                const isMe = (myUser && r.username.toLowerCase() === myUser.toLowerCase()) || r.localOnly;
                return `
                  <div class="lb-row ${isMe ? 'lb-me' : ''}">
                    <div class="lb-rank">${medal}</div>
                    <div class="lb-info">
                      <div class="lb-name">${r.localOnly ? escapeHtml(r.username) : `@${escapeHtml(r.username)}`}</div>
                      ${r.detail ? `<div class="lb-meta">${escapeHtml(r.detail)}</div>` : ''}
                    </div>
                    <div class="lb-score">${formatRecordScore(selMeta.id, r.score)}</div>
                  </div>
                `;
              })
              .join('');

      bodyHtml = `
        <div class="morning-subcard">
          🏆 <strong>Hall of Fame del Gruppo</strong> — Seleziona un gioco per vedere il miglior punteggio/vincita di ogni giocatore!
        </div>
        <div class="records-game-pills">${pillsHtml}</div>
        <div class="records-card">
          <div class="records-card-head">
            <strong>${selMeta.icon} ${selMeta.name}</strong>
            <small>${selMeta.metric}</small>
          </div>
          <div class="lb-list">${rowsHtml}</div>
        </div>
      `;
    } else {
            this.render();
          }
        }
      });
    });

    const form = this.root.querySelector('[data-ref="wallForm"]');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const msg = String(fd.get('msg') || '').trim();
        if (!msg) return;
        const res = await this.cloudSync.postWallMessage(msg);
        if (!res.ok) {
          this.wallError = res.error;
          this.render();
          return;
        }
        this.wallError = '';
        this.gameState.emitSound('whatsapp');
        this._refreshData();
      });
    }
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

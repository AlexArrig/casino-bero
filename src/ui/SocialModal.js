import { ACHIEVEMENTS } from '../game/AchievementsCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { getIsoWeekId } from '../game/ExpansionCatalog.js';
import { formatRecordScore, RECORD_GAMES } from '../game/RecordsCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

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
                    ? `+${formatNum(entry.profit || 0)} €`
                    : this.sort === 'ascension'
                      ? (entry.ascensionLevel || 0) > 0
                        ? `🔱 ${toRoman(entry.ascensionLevel)} · ⭐${entry.prestigeStars || 0}`
                        : `⭐ Prestigio ${entry.prestigeStars || 0}`
                      : this.sort === 'days_off'
                        ? `🩹 ${entry.daysOff}g a casa`
                        : this.sort === 'giaguaro'
                          ? `🐆 ${entry.giaguaroCount} giaguari`
                          : this.sort === 'serra'
                            ? entry.capoMandate
                              ? `🌿 Mandato ${entry.capoMandate} · ${entry.capoSeason >= 6 ? '👑 d’Oro chiusa' : `Stagione ${entry.capoSeason}`}`
                              : '—'
                            : this.sort === 'maestro'
                              ? `🎖️ ${entry.gmTiers || 0}`
                              : this.sort === 'sogni'
                                ? entry.dreamCount
                                  ? `💭 ${formatNum(entry.dreamCount)} · 🏁 ${formatNum(entry.dreamBest)} giorni`
                                  : '—'
                                : `${formatNum(entry.money)} €`;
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
                        ${escapeHtml(entry.username)} ${entry.hasJeep ? '🚙' : ''}${entry.sameSeed ? ' 📅' : ''}
                        ${ascHtml}
                        ${starsHtml}
                        ${entry.vipTitle ? `<span class="lb-vip-pill">${escapeHtml(entry.vipTitle)}</span>` : ''}
                      </div>
                      <div class="lb-meta">Giorno ${entry.dayNumber}${this.sort === 'weekly_seed' ? `${entry.sameSeed ? ' · Seme Comune ✓' : ' · Classica'}${entry.challengeDone ? ' · 🏆 Sfida della settimana' : ''}` : ` · 🏅 ${entry.achievementsCount} obiettivi`}</div>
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
            <div class="lb-seed-card">
              <span>📅 Settimana ${isoWeek}</span>
              <span>Il tuo guadagno: <strong>+${formatNum(gs.isoWeekProfit || 0)} €</strong></span>
            </div>
            ${
              !gs.isSameSeedMode
                ? `<button type="button" class="btn-primary" data-action="activate-same-seed">📅 Attiva Seme Comune "${isoWeek}"</button>`
                : `<div class="lb-sort-desc">✅ Seme Comune attivo: il punteggio si aggiorna da solo.</div>`
            }
          `
          : '';

      // v5.43.1: ordinamenti in una riga di chip piccole + riga "la tua posizione" in cima.
      const SORTS = [
        ['money', '💶 Soldi', 'Chi ha più soldi in tasca adesso.'],
        ['ascension', '🔱 Ascensione', 'Grado di Ascensione, poi stelle di Prestigio.'],
        ['weekly_seed', '📅 Settimana', 'Guadagno di questa settimana, stesso menù per tutti.'],
        ['days_off', '🩹 A casa', 'Giorni di malattia e infortunio lontano dalla serra.'],
        ['giaguaro', '🐆 Giaguari', 'Quante volte è riuscita la Mossa del Giaguaro.'],
        ['serra', '🌿 Serra', 'Capi della Serra: Mandato, poi Stagione.'],
        ['maestro', '🎖️ Maestri', 'Premi Gran Maestro presi nei giochi (rank 15, 20, 25, 30).'],
        ['sogni', '💭 Sogni', 'Risvegli dalla Luna, poi il sogno più corto (meno giorni fino alla Luna).'],
      ];
      const sortInfo = SORTS.find(([id]) => id === this.sort) || SORTS[0];
      const myIdx = myUser ? this.entries.findIndex((e) => e.username.toLowerCase() === myUser.toLowerCase()) : -1;
      const myLine =
        this.loading || !this.entries.length
          ? ''
          : myIdx >= 0
            ? `<div class="lb-my-pos">Sei <strong>${myIdx === 0 ? '🥇 1°' : myIdx === 1 ? '🥈 2°' : myIdx === 2 ? '🥉 3°' : `${myIdx + 1}°`}</strong> su ${this.entries.length}${myIdx > 0 ? ` · davanti a te: <strong>${escapeHtml(this.entries[myIdx - 1].username)}</strong>` : ' · sei in testa!'}</div>`
            : myUser
              ? `<div class="lb-my-pos">Non sei ancora in questa classifica: gioca e salva per entrarci.</div>`
              : '';
      bodyHtml = `
        <div class="lb-sort-chips" role="tablist" aria-label="Ordina la classifica">
          ${SORTS.map(([id, label]) => `<button type="button" class="lb-chip ${this.sort === id ? 'active' : ''}" data-action="sort" data-sort="${id}">${label}</button>`).join('')}
        </div>
        <div class="lb-sort-desc">${sortInfo[2]}</div>
        ${myLine}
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
                      <strong>${isVip ? '👑 ' : ''}${escapeHtml(m.username)}</strong>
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
      // v5.64.0: le sfide del giorno, uguali per tutti gli amici (si cambiano e si spendono in 📅 Oggi).
      const dc = gs.getDailyChallenges();
      const chHtml = dc.list
        .map(
          (c) => `
            <div class="shop-item ${c.done ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon">${c.done ? '✅' : '🎯'}</span>
                <div>
                  <div class="shop-item-title">${c.text}</div>
                  <div class="shop-item-desc">${Math.min(c.p, c.n)}/${c.n} · +${c.tokens} 🎟️</div>
                  <div class="jeep-progress" style="margin-top:5px"><div class="jeep-progress-bar" style="width:${c.pct}%"></div></div>
                </div>
              </div>
            </div>`
        )
        .join('');
      bodyHtml = `
        <div class="morning-subcard">🎯 <strong>Sfide di oggi</strong>: sono le stesse per tutti gli amici. Le cambi e spendi i 🎟️ Gettoni (ne hai ${dc.tokens}) nell'app 📅 Oggi del telefono.</div>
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
                      <div class="lb-name">${escapeHtml(r.username)}</div>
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
                <div class="shop-item-title">${a.name} <span class="shop-bonus">+${formatNum(gs.getScaledPrice(a.reward || 0))} €</span></div>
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
            <h2 class="modal-title">🏆 Classifica & Amici</h2>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="social-tabs">
          ${[
            ['leaderboard', '🏆', 'Classifica'],
            ['records', '🥇', 'Record'],
            ['wall', '💬', 'Bacheca'],
            ['challenges', '🎯', 'Sfide'],
            ['achievements', '🏅', 'Obiettivi'],
          ]
            .map(
              ([id, icon, label]) =>
                `<button type="button" class="social-tab ${this.tab === id ? 'active' : ''}" data-action="tab" data-tab="${id}"><span class="social-tab-icon">${icon}</span><span>${label}</span>${id === 'challenges' && gs.hasClaimableWeeklyChallenge() ? '<i class="social-tab-dot"></i>' : ''}</button>`
            )
            .join('')}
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
                      <div class="lb-name">${escapeHtml(r.username)}</div>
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

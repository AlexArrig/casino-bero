import { DISH_CATALOG } from '../game/data/menuCatalog.js';
import {
  getNextCalendarHighlight,
  getPrestigeTierByStars,
  NPC_PROFILES,
  PRESTIGE_TIERS,
} from '../game/ExpansionCatalog.js';

export class ProgressionModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onPrestiged?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'chapters'; // 'chapters' | 'npcs' | 'recipes' | 'calendar'
    this._confirmPrestige = false;
    this._recipeFilterStatus = 'all'; // 'all' | 'missing' | 'found'
    this._recipeFilterSlot = 'all'; // 'all' | 'Pranzo' | 'Merenda' | 'Cena'
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(defaultTab = 'chapters') {
    this.tab = defaultTab;
    this._confirmPrestige = false;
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
    const flowCount = gs.todayFlags?.activityCategories?.length || 0;
    let bodyHtml = '';

    if (this.tab === 'chapters') {
      const chapters = gs.getChapterStatuses();
      const chHtml = chapters
        .map((ch) => {
          const reqsHtml = ch.reqs
            .map(
              (r) =>
                `<div class="ch-req ${r.done ? 'done' : ''}">${r.done ? '✅' : '⬜'} ${r.label}${!r.done && r.progress ? ` <strong>(${r.progress})</strong>` : ''}</div>`
            )
            .join('');
          return `
            <div class="shop-item ${ch.claimed ? 'unlocked' : ''}" style="flex-direction:column;align-items:stretch;gap:8px">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                <div class="shop-item-left">
                  <span class="shop-icon">${ch.icon}</span>
                  <div>
                    <div class="shop-item-title">Cap.${ch.num} — ${ch.name} ${ch.rewardEuro > 0 ? `<span class="shop-bonus">+${ch.rewardEuro.toLocaleString('it-IT')} €</span>` : ''}</div>
                    <div class="shop-item-desc">${ch.unlockText}</div>
                  </div>
                </div>
                ${
                  ch.claimed
                    ? `<span class="shop-badge-owned">SBLOCCATO ✓</span>`
                    : ch.claimable
                      ? `<button type="button" class="shop-buy-btn trophy" data-action="claim-chapter" data-id="${ch.id}">Sblocca!</button>`
                      : `<span class="ach-locked">${ch.locked ? '🔒' : 'In corso'}</span>`
                }
              </div>
              ${reqsHtml ? `<div class="ch-req-list">${reqsHtml}</div>` : ''}
            </div>
          `;
        })
        .join('');

      const nextPrestigeNum = (gs.prestigeStars || 0) + 1;
      const nextTier = getPrestigeTierByStars(nextPrestigeNum);
      const prestigeBlock = gs.canPrestige()
        ? `
          <div class="result-banner win">
            <div class="result-title">⭐ PRESTIGIO ${nextPrestigeNum} PRONTO! ${nextTier ? `${nextTier.icon} ${nextTier.title}` : `(Stelle attuali: ${gs.prestigeStars})`}</div>
            <div class="result-quote">
              Ricomincia dal Giorno 1 mantenendo <strong>Stelle Prestigio (+10% permanente & +10% al cap bonus totale ciascuna → cap ${75 + nextPrestigeNum * 10}%!)</strong>, <strong>Ricettario</strong> (con i premi da 15/40/75/110/150 piatti riscattabili di nuovo!), Carte e Obiettivi. I livelli degli <strong>NPC</strong> ripartono da Lv.1!
              ${
                nextTier
                  ? `<br/>🎁 <strong>PREMIO PRESTIGIO ${nextPrestigeNum}:</strong> ${nextTier.shortUnlock}`
                  : ''
              }
            </div>
          </div>
          ${
            this._confirmPrestige
              ? `<div class="jeep-actions">
                  <button type="button" class="btn-primary" data-action="confirm-prestige">⭐ CONFERMA PRESTIGIO ${nextPrestigeNum} (+${nextPrestigeNum * 10}%!)</button>
                  <button type="button" class="btn-secondary" data-action="cancel-prestige">Annulla</button>
                </div>`
              : `<button type="button" class="btn-primary" data-action="ask-prestige">⭐ Attiva Prestigio #${nextPrestigeNum}${nextTier ? ` — ${nextTier.icon} ${nextTier.title}` : ''}</button>`
          }
        `
        : '';

      const roadmapHtml = PRESTIGE_TIERS.map((tier) => {
        const unlocked = gs.hasPrestige(tier.stars);
        const isNext = !unlocked && (gs.prestigeStars || 0) + 1 === tier.stars;
        const statusBadge = unlocked
          ? '<span class="shop-badge-owned">SBLOCCATA ✓</span>'
          : isNext
            ? '<span class="shop-bonus">🎯 PROSSIMA</span>'
            : '<span class="ach-locked">🔒</span>';
        return `
          <div class="prestige-tier-card ${unlocked ? 'unlocked' : isNext ? 'next' : 'locked'}">
            <div class="prestige-tier-head">
              <div>
                <strong>${'⭐'.repeat(tier.stars)} P${tier.stars} — ${tier.icon} ${tier.title}</strong>
              </div>
              ${statusBadge}
            </div>
            <div class="ch-req-list">
              ${tier.perks
                .map((pk) => `<div class="ch-req ${unlocked ? 'done' : ''}">${unlocked ? '✅' : isNext ? '✨' : '🔒'} ${pk}</div>`)
                .join('')}
            </div>
          </div>
        `;
      }).join('');

      const maffucciCd = gs.getMaffucciCooldownLeft();
      const econMult = gs.getPrestigeEconomyMultiplier();
      const econMultStr = Number.isInteger(econMult) ? `×${econMult}` : `×${econMult.toFixed(1)}`;
      const mealStakesStr = gs
        .getMealBetPresets()
        .map((v) => `${v.toLocaleString('it-IT')}€`)
        .join(' / ');
      bodyHtml = `
        <div class="morning-subcard">
          🔥 <strong>Combo Varietà "Flow del Berò":</strong> ${flowCount}/3 attività diverse oggi ${gs.isFlowActive() ? '— <strong style="color:#2ed573">ATTIVO (+15% su tutto!)</strong>' : '(varia tra Pasti, Casinò, PC, TV, Versilia o Lavoro per +15%!)'}
          ${gs.prestigeStars > 0 ? `<br/>⭐ <strong>Prestigio:</strong> ${'⭐'.repeat(Math.min(5, gs.prestigeStars))}${gs.prestigeStars > 5 ? ` ×${gs.prestigeStars}` : ''} (+${gs.prestigeStars * 10}% permanente · Cap bonus: <strong>${gs.getMaxPassiveBonusPct()}%</strong> · Economia & Puntate piatti <strong>${econMultStr}</strong>: ${mealStakesStr})` : `<br/>📊 <strong>Cap bonus attuale:</strong> ${gs.getMaxPassiveBonusPct()}% · Puntate piatti: <strong>${mealStakesStr}</strong> (tutto moltiplicativo col Prestigio!)`}
          ${
            gs.hasMaffucciCard()
              ? `<br/>💳 <strong>Carta del Maffucci:</strong> ${maffucciCd === 0 ? '<strong style="color:#fde047">PRONTA ✓</strong> (usabile in Garage, Concessionaria o IP · occhio al Babbo!)' : 'in attesa prima del prossimo utilizzo'}`
              : ''
          }
        </div>
        ${prestigeBlock}
        <div class="shop-list">${chHtml}</div>
        <div class="shop-section-title" style="margin-top:6px">🌟 Percorso Prestigio — Le 5 Stelle del Berò</div>
        <div class="prestige-roadmap">${roadmapHtml}</div>
      `;
    } else if (this.tab === 'npcs') {
      const npcsHtml = NPC_PROFILES.map((npc) => {
        const prog = gs.getNpcProgress(npc.id);
        const perksHtml = npc.perks
          .map(
            (pk) =>
              `<div class="ch-req ${prog.level >= pk.lv ? 'done' : ''}">${prog.level >= pk.lv ? '🌟' : '🔒'} Lv.${pk.lv}: ${pk.text}</div>`
          )
          .join('');
        return `
          <div class="shop-item" style="flex-direction:column;align-items:stretch;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div class="shop-item-left">
                <span class="shop-icon">${npc.icon}</span>
                <div>
                  <div class="shop-item-title">${npc.name} <span class="shop-bonus">Lv.${prog.level}/5</span></div>
                  <div class="shop-item-desc">${npc.role}</div>
                </div>
              </div>
              <span class="ach-locked">${prog.level >= 5 ? 'MAX ✓' : `${prog.intoLevel}/${prog.needed} XP`}</span>
            </div>
            <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${prog.pct}%"></div></div>
            <div class="ch-req-list">${perksHtml}</div>
          </div>
        `;
      }).join('');

      const susp = gs.dadSuspicion || 0;
      const suspColor = susp >= 70 ? '#ef4444' : susp <= 25 ? '#2ed573' : '#f4c44e';
      bodyHtml = `
        <div class="shop-item" style="flex-direction:column;align-items:stretch;gap:6px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="shop-item-left">
              <span class="shop-icon">👨</span>
              <div>
                <div class="shop-item-title">Sospetto del Babbo</div>
                <div class="shop-item-desc">Sale quando fai il furbo o strisci la 💳 Carta del Maffucci, scende quando vai in Serra. Tienilo basso se vuoi fare bella figura col Babbo...</div>
              </div>
            </div>
            <strong style="color:${suspColor}">${susp}/100</strong>
          </div>
          <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${susp}%;background:${suspColor}"></div></div>
        </div>
        <div class="shop-list">${npcsHtml}</div>
      `;
    } else if (this.tab === 'recipes') {
      const allDishes = [
        ...DISH_CATALOG.pranzo.map((d) => ({ ...d, slot: 'Pranzo' })),
        ...DISH_CATALOG.merenda.map((d) => ({ ...d, slot: 'Merenda' })),
        ...DISH_CATALOG.cena.map((d) => ({ ...d, slot: 'Cena' })),
      ];
      const discoveredSet = new Set(gs.discoveredDishes || []);
      const milestones = gs.getRecipeMilestonesStatus();

      const milHtml = milestones
        .map(
          (m) => `
            <div class="shop-item ${m.claimed ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon">${m.icon}</span>
                <div>
                  <div class="shop-item-title">${m.title} <span class="shop-bonus">+${m.rewardEuro.toLocaleString('it-IT')} €</span></div>
                  <div class="shop-item-desc">Scopri ${m.count} piatti nel Ricettario (${Math.min(m.current, m.count)}/${m.count})</div>
                </div>
              </div>
              ${
                m.claimed
                  ? `<span class="shop-badge-owned">PRESO ✓</span>`
                  : m.claimable
                    ? `<button type="button" class="shop-buy-btn trophy" data-action="claim-recipe" data-count="${m.count}">Riscatta!</button>`
                    : `<span class="ach-locked">${m.current}/${m.count}</span>`
              }
            </div>
          `
        )
        .join('');

      const filteredDishes = allDishes.filter((d) => {
        if (this._recipeFilterSlot !== 'all' && d.slot !== this._recipeFilterSlot) return false;
        const found = discoveredSet.has(d.id);
        if (this._recipeFilterStatus === 'missing' && found) return false;
        if (this._recipeFilterStatus === 'found' && !found) return false;
        return true;
      });

      const gridHtml = filteredDishes
        .map((d) => {
          const found = discoveredSet.has(d.id);
          return `
            <div class="recipe-chip ${found ? 'found' : 'locked'}">
              <span>${found ? d.icon : '❓'}</span>
              <div>
                <strong>${found ? d.name : 'Piatto Misterioso'}</strong>
                <small>${d.slot} · ${d.tag}</small>
              </div>
            </div>
          `;
        })
        .join('');

      bodyHtml = `
        <div class="morning-subcard">
          📖 <strong>Ricettario della Friggitora:</strong> hai scoperto <strong>${discoveredSet.size} / ${allDishes.length}</strong> piatti! Ogni piatto servito a Pranzo, Merenda o Cena viene registrato qui.
        </div>
        <div class="shop-list">${milHtml}</div>
        <div class="shop-section-title">🍽️ Collezione Completa (${filteredDishes.length} / ${allDishes.length} Piatti)</div>
        <div class="recipe-filters">
          <div class="stake-row">
            ${[
              ['all', 'Tutti'],
              ['missing', `Mancanti (${allDishes.length - discoveredSet.size})`],
              ['found', `Scoperti (${discoveredSet.size})`],
            ]
              .map(
                ([val, lbl]) =>
                  `<button type="button" class="stake-btn ${this._recipeFilterStatus === val ? 'active' : ''}" data-action="recipe-status" data-val="${val}">${lbl}</button>`
              )
              .join('')}
          </div>
          <div class="stake-row">
            ${[
              ['all', 'Tutti i Pasti'],
              ['Pranzo', '🍝 Pranzo'],
              ['Merenda', '🥪 Merenda'],
              ['Cena', '🍗 Cena'],
            ]
              .map(
                ([val, lbl]) =>
                  `<button type="button" class="stake-btn ${this._recipeFilterSlot === val ? 'active' : ''}" data-action="recipe-slot" data-val="${val}">${lbl}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="recipe-grid">${gridHtml || '<div class="morning-subcard">Nessun piatto con questo filtro!</div>'}</div>
      `;
    } else {
      const dayInMonth = ((Math.max(1, gs.dayNumber) - 1) % 28) + 1;
      const activeCal = gs.calendarEvent;
      bodyHtml = `
        <div class="morning-subcard">
          📅 <strong>Calendario della Versilia</strong> — Giorno <strong>${dayInMonth} di 28</strong> (Mese ${Math.floor((gs.dayNumber - 1) / 28) + 1})
          <br/>Prossimo evento: <strong>${getNextCalendarHighlight(gs.dayNumber)}</strong>
        </div>
        ${
          activeCal
            ? `<div class="result-banner win"><div class="result-title">🔥 ATTIVO OGGI: ${activeCal.title}</div><div class="result-quote">${activeCal.desc}</div></div>`
            : ''
        }
        <div class="shop-list">
          <div class="shop-item">
            <div class="shop-item-left"><span class="shop-icon">🍤</span><div><div class="shop-item-title">Giorni 8–10 · Sagra della Versilia</div><div class="shop-item-desc">Tutti i piatti Fritti, Primi e Tradizione pagano 1.45x al menù!</div></div></div>
          </div>
          <div class="shop-item">
            <div class="shop-item-left"><span class="shop-icon">⚡</span><div><div class="shop-item-title">Giorni 14 & 28 · Black Friday Tech</div><div class="shop-item-desc">-30% di sconto su Console, Upgrade Camera, PC NASA e Tuning Jeep!</div></div></div>
          </div>
          <div class="shop-item">
            <div class="shop-item-left"><span class="shop-icon">🐙</span><div><div class="shop-item-title">Giorno 21 · Torneo Il Polpo Invitational</div><div class="shop-item-desc">Sit&Go speciale da 300 € con 1° premio da +2.200 € in Sala VIP / Versilia!</div></div></div>
          </div>
          <div class="shop-item">
            <div class="shop-item-left"><span class="shop-icon">📈</span><div><div class="shop-item-title">Giorni 25–27 · Febbre PolpoCoin</div><div class="shop-item-desc">Volatilità crypto 2x: guarda il TG alla TV per anticipare i rialzi/crolli!</div></div></div>
          </div>
        </div>
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Giorno ${gs.dayNumber} · ${gs.getCurrentChapter().icon} ${gs.getCurrentChapter().name}</div>
            <h2 class="modal-title">🌟 Sogno del Berò · Carriera</h2>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'chapters' ? 'active' : ''}" data-action="tab" data-tab="chapters"><span>🏆 Capitoli${gs.hasClaimableChapter() ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'npcs' ? 'active' : ''}" data-action="tab" data-tab="npcs"><span>🤝 NPC</span></button>
          <button type="button" class="meal-tab ${this.tab === 'recipes' ? 'active' : ''}" data-action="tab" data-tab="recipes"><span>📖 Ricette${gs.hasClaimableRecipeMilestone() ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'calendar' ? 'active' : ''}" data-action="tab" data-tab="calendar"><span>📅 Eventi</span></button>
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
        if (action === 'tab') {
          this.tab = btn.dataset.tab;
          this.render();
          return;
        }
        if (action === 'claim-chapter') {
          this.gameState.claimChapter(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'claim-recipe') {
          this.gameState.claimRecipeMilestone(Number.parseInt(btn.dataset.count, 10));
          this.render();
          return;
        }
        if (action === 'recipe-status') {
          this._recipeFilterStatus = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'recipe-slot') {
          this._recipeFilterSlot = btn.dataset.val;
          this.render();
          return;
        }
        if (action === 'ask-prestige') {
          this._confirmPrestige = true;
          this.render();
          return;
        }
        if (action === 'cancel-prestige') {
          this._confirmPrestige = false;
          this.render();
          return;
        }
        if (action === 'confirm-prestige') {
          const res = this.gameState.triggerPrestige();
          if (res.ok) {
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onPrestiged?.();
          }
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

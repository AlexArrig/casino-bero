import {
  ASCENSION_MIN_PRESTIGE,
  getAscensionEconomyMultiplier,
  getAscensionRank,
  HOUSE_THEMES,
  legacyAscension,
  PATRON_MEGA_ITEMS,
  PATRON_TALENT_BRANCHES,
  PATRON_TALENTS,
  POLPO_PACTS,
  toRoman,
} from '../game/AscensionCatalog.js';
import { DISH_CATALOG } from '../game/data/menuCatalog.js';
import { legendChoiceHtml, legendCollectionHtml } from './LegendPanel.js';
import { STORY_ACTS } from '../game/StoryCatalog.js';
import {
  getNextCalendarHighlight,
  getPrestigeTierByStars,
  NPC_PROFILES,
  PRESTIGE_TIERS,
} from '../game/ExpansionCatalog.js';
import { FRIENDS, FRIEND_PERKS, friendCardIds } from '../game/FriendsCatalog.js';
import { BERO_CARDS, CARD_RARITIES } from '../game/CardCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

const ROMAN_ACTS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const toRomanAct = (n) => ROMAN_ACTS[n - 1] || String(n);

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
    this.tab = 'chapters'; // 'chapters' | 'npcs' | 'recipes' | 'ascension' | 'calendar'
    this._confirmPrestige = false;
    this._confirmAscension = false;
    this._selectedPacts = [];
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

  open(defaultTab = 'chapters', npcDetail = null) {
    this.tab = defaultTab;
    this.npcDetail = npcDetail;
    this._confirmPrestige = false;
    this._confirmAscension = false;
    this._selectedPacts = [...(this.gameState.activePacts || [])];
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

  /** v5.71.0: NPC a caselle (3 per riga), dettaglio al tocco, sagoma nera per chi non hai ancora conosciuto. */
  _npcGridHtml(gs, xpCard, capoCard) {
    const tiles = [
      ...NPC_PROFILES.map((npc) => {
        const lv = gs.getNpcLevel(npc.id);
        return { id: npc.id, icon: npc.icon, name: npc.name, sub: lv >= 5 ? 'Lv.5 · MAX' : `Lv.${lv}/5`, unlocked: true, html: () => xpCard(npc) };
      }),
      (() => {
        const bs = gs.getBossSuspicionStatus?.();
        return { id: 'capo', icon: bs ? '📞' : '👑', name: 'Il Capo della Serra', sub: bs ? `Sospetto ${bs.value}/${bs.max}` : 'Sei tu!', unlocked: true, warn: bs?.warn || bs?.maxed, html: () => capoCard };
      })(),
      ...FRIENDS.map((fr) => {
        const p = gs.getFriendProgress(fr.id);
        const trade = gs.getFriendTrade?.();
        return {
          id: `friend_${fr.id}`,
          icon: fr.icon,
          name: fr.name,
          sub: p.level >= 5 ? 'Lv.5 · MAX' : `Lv.${p.level} · ${p.title}`,
          unlocked: p.level > 0,
          badge: trade?.id === fr.id ? '🔄' : '',
          html: () => this._friendCardHtml(fr, p),
        };
      }),
    ];
    const open = tiles.find((t) => t.id === this.npcDetail);
    if (open) {
      const inner = open.unlocked
        ? open.html()
        : `<div class="npc-detail-locked"><div class="npc-tile-icon locked"><span>👤</span><b>?</b></div><div class="npc-locked-text">Non l’hai ancora conosciuto. Prima o poi passa a trovarti a casa: quando suona il campanello, aprigli!</div></div>`;
      return `<button type="button" class="npc-back" data-action="npc-open" data-npc="">← Tutti gli NPC</button>${inner}`;
    }
    const grid = tiles
      .map((t) =>
        t.unlocked
          ? `<button type="button" class="npc-tile${t.warn ? ' warn' : ''}${t.badge ? ' has-trade' : ''}" data-action="npc-open" data-npc="${t.id}">${t.badge ? `<span class="npc-tile-badge">${t.badge}</span>` : ''}<div class="npc-tile-icon">${t.icon}</div><div class="npc-tile-name">${t.name}</div><div class="npc-tile-sub">${t.sub}</div></button>`
          : `<button type="button" class="npc-tile locked" data-action="npc-open" data-npc="${t.id}"><div class="npc-tile-icon locked"><span>👤</span><b>?</b></div><div class="npc-tile-name">???</div><div class="npc-tile-sub">Da conoscere</div></button>`
      )
      .join('');
    const met = tiles.filter((t) => t.unlocked).length;
    return `<div class="npc-grid-head">🤝 Conosciuti: <strong>${met}/${tiles.length}</strong> · tocca un personaggio per i dettagli</div><div class="npc-grid">${grid}</div>`;
  }

  _friendCardHtml(fr, p) {
    const gs = this.gameState;
    const segs = [1, 2, 3, 4]
      .map((lv) => {
        const w = p.level > lv ? 100 : p.level === lv ? p.pct : 0;
        return `<div class="npc-seg ${p.level > lv ? 'full' : p.level === lv ? 'now' : ''}"><div style="width:${w}%"></div><span>${p.level > lv ? '🌟' : '🎁'}Lv.${lv + 1}</span></div>`;
      })
      .join('');
    const perks = FRIEND_PERKS.map((pk) => `<div class="ch-req ${p.level >= pk.lv ? 'done' : ''}">${p.level >= pk.lv ? '🌟' : '🔒'} Lv.${pk.lv}: ${pk.text(fr)}</div>`).join('');
    const ids = friendCardIds(fr.id);
    const cardBox = (id, need) => {
      const card = BERO_CARDS.find((x) => x.id === id);
      if (!card) return '';
      const owned = (gs.cardCollection?.[id] || 0) > 0;
      const meta = CARD_RARITIES[card.rarity];
      return owned
        ? `<div class="bero-card rarity-${card.rarity}"><span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span><div class="card-big-icon">${card.icon}</div><div class="card-title">${card.name}</div><div class="card-quote">"${card.quote}"</div></div>`
        : `<div class="bero-card locked"><span class="card-rarity-pill" style="color:${meta.color}">${meta.label}</span><div class="card-big-icon">🔒</div><div class="card-title">Al Lv.${need}</div></div>`;
    };
    const drink = gs.getFriendDrink(fr.id);
    const trade = gs.getFriendTrade?.();
    const tradeHtml =
      trade && trade.id === fr.id
        ? `<div class="friend-trade">
            <div class="friend-trade-title">🔄 Scambio di oggi</div>
            <div class="friend-trade-quote">«${fr.trade}»</div>
            <div class="friend-trade-row"><span>Ti dà</span><strong>${trade.give.label}</strong></div>
            <div class="friend-trade-row"><span>Ti chiede</span><strong>${trade.want.label}</strong></div>
            <div class="friend-trade-actions">
              <button type="button" class="btn-primary" data-action="trade-accept" ${trade.canPay ? '' : 'disabled'}>🤝 Accetta</button>
              <button type="button" class="btn-secondary" data-action="trade-decline">No grazie</button>
            </div>
            ${trade.canPay ? '' : '<div class="friend-trade-note">Non hai quello che ti chiede.</div>'}
          </div>`
        : '';
    return `
      <div class="shop-item" style="flex-direction:column;align-items:stretch;gap:8px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div class="shop-item-left">
            <span class="shop-icon">${fr.icon}</span>
            <div>
              <div class="shop-item-title">${fr.name} <span class="shop-bonus">Lv.${p.level}/5</span></div>
              <div class="shop-item-desc">${fr.role} · ${p.title}</div>
            </div>
          </div>
          <span class="ach-locked">${p.level >= 5 ? 'MAX ✓' : `${p.intoLevel}/${p.needed} XP`}</span>
        </div>
        <div class="npc-xp-track">${segs}</div>
        ${tradeHtml}
        <button type="button" class="btn-secondary friend-drink" data-action="friend-drink" data-id="${fr.id}" ${drink.ok && gs.money >= drink.price ? '' : 'disabled'}>🍻 Offri da bere (${formatNum(drink.price)} €)${drink.ok ? '' : ` · ${drink.reason}`}</button>
        <div class="npc-next-perk">L’amicizia cresce quando passa a trovarti (soprattutto se fate qualcosa insieme), quando bevete insieme e con gli scambi.</div>
        <div class="ch-req-list">${perks}</div>
        <div class="friend-cards">${cardBox(ids.rare, 3)}${cardBox(ids.legend, 5)}</div>
      </div>
    `;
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
                    <div class="shop-item-title">Cap.${ch.num} — ${ch.name} ${ch.rewardEuro > 0 ? `<span class="shop-bonus">+${formatNum(ch.rewardEuro)} €</span>` : ''}</div>
                    ${ch.story ? `<div class="shop-item-desc story-line">${ch.story}</div>` : ''}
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

      const story = gs.getStoryInfo();
      const storyHeaderHtml = `
        <div class="story-act-header">
          <div class="story-act-kicker">📖 Atto ${toRomanAct(story.act.act)}${story.patron ? ` · 🔱 Versione Patron (obiettivi ×${story.scale.toFixed(2)})` : ''}</div>
          <div class="story-act-title">${story.act.icon} ${story.act.name}</div>
          <div class="story-act-intro">${story.act.intro}</div>
        </div>
      `;
      const curAct = story.act.act;
      const actsRoadmapHtml = STORY_ACTS.map((a) => {
        const state = a.act < curAct ? 'done' : a.act === curAct ? 'current' : 'locked';
        return `<div class="story-act-chip ${state}">${state === 'done' ? '✅' : state === 'current' ? '▶️' : '🔒'} ${toRomanAct(a.act)} · ${state === 'locked' ? '???' : `${a.icon} ${a.name}`}</div>`;
      }).join('');

      const nextPrestigeNum = (gs.prestigeStars || 0) + 1;
      const nextTier = getPrestigeTierByStars(nextPrestigeNum);
      const prestigeBlock = gs.canPrestige()
        ? `
          <div class="result-banner win">
            <div class="result-title">⭐ PRESTIGIO ${nextPrestigeNum} PRONTO! ${nextTier ? `${nextTier.icon} ${nextTier.title}` : `(Stelle attuali: ${gs.prestigeStars})`}</div>
            <div class="result-quote">
              Ricomincia dal Giorno 1 mantenendo <strong>Stelle Prestigio (+20% permanente & +20% al cap bonus totale ciascuna → cap ${75 + nextPrestigeNum * 20}%!)</strong>, <strong>Ricettario</strong> (con i premi da 15/40/75/110/150 piatti riscattabili di nuovo!), Carte e Obiettivi. I livelli degli <strong>NPC</strong> ripartono da Lv.1!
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
                  <button type="button" class="btn-primary" data-action="confirm-prestige">⭐ CONFERMA PRESTIGIO ${nextPrestigeNum} (+${nextPrestigeNum * 20}%!)</button>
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
        .map((v) => `${formatNum(v)}€`)
        .join(' / ');
      const ascReadyBanner = gs.canAscend()
        ? `
          <div class="result-banner win" style="border-color:#38e8ff;background:linear-gradient(135deg,rgba(14,116,144,0.35),rgba(126,34,206,0.3))">
            <div class="result-title">🔱 ASCENSIONE DEL PATRON SBLOCCATA! (Prestigio ${gs.prestigeStars})</div>
            <div class="result-quote">Hai raggiunto Prestigio ${ASCENSION_MIN_PRESTIGE}+! Apri la scheda <strong>🔱 Ascensione</strong> per ascendere a Grado ${toRoman((gs.ascensionLevel || 0) + 1)}, ottenere Punti Patron permanenti, Temi 3D, Patti del Polpo e moltiplicatore ×${getAscensionEconomyMultiplier((gs.ascensionLevel || 0) + 1)}!</div>
          </div>
          <button type="button" class="btn-primary" data-action="tab" data-tab="ascension">🔱 Vai al Portale dell’Ascensione →</button>
        `
        : '';

      bodyHtml = `
        <div class="morning-subcard">
          🔥 <strong>Combo Varietà "Flow del Berò":</strong> ${flowCount}/3 attività diverse oggi ${gs.isFlowActive() ? '— <strong style="color:#2ed573">ATTIVO (+15% su tutto!)</strong>' : '(varia tra Pasti, Casinò, PC, TV, Versilia o Lavoro per +15%!)'}
          ${gs.ascensionLevel > 0 ? `<br/>🔱 <strong>Ascensione:</strong> ${gs.getAscensionLabel()} (${getAscensionRank(gs.ascensionLevel)?.title}) · 🪙 <strong>${gs.patronPoints}</strong> Punti Patron${gs.activePacts?.length ? ` · 🔥 ${gs.activePacts.length} Patti attivi` : ''}` : ''}
          ${gs.prestigeStars > 0 ? `<br/>⭐ <strong>Prestigio:</strong> ${'⭐'.repeat(Math.min(5, gs.prestigeStars))}${gs.prestigeStars > 5 ? ` ×${gs.prestigeStars}` : ''} (+${gs.prestigeStars * 20}% permanente · Cap bonus: <strong>${gs.getMaxPassiveBonusPct()}%</strong> · Economia & Puntate piatti <strong>${econMultStr}</strong>: ${mealStakesStr})` : `<br/>📊 <strong>Cap bonus attuale:</strong> ${gs.getMaxPassiveBonusPct()}% · Puntate piatti: <strong>${mealStakesStr}</strong> (tutto moltiplicativo col Prestigio!)`}
          ${
            gs.hasMaffucciCard()
              ? `<br/>💳 <strong>Carta del Maffucci:</strong> ${maffucciCd === 0 ? '<strong style="color:#fde047">PRONTA ✓</strong> (usabile in Garage, Concessionaria o IP · occhio al Babbo!)' : 'in attesa prima del prossimo utilizzo'}`
              : ''
          }
        </div>
        ${legendChoiceHtml(gs)}
        ${ascReadyBanner}
        ${prestigeBlock}
        ${storyHeaderHtml}
        <div class="shop-list">${chHtml}</div>
        <div class="shop-section-title" style="margin-top:6px">📖 La Storia del Berò — ${STORY_ACTS.length} Atti</div>
        <div class="story-acts-roadmap">${actsRoadmapHtml}</div>
        <div class="shop-section-title" style="margin-top:6px">🌟 Percorso Prestigio — Le 5 Stelle del Berò</div>
        <div class="prestige-roadmap">${roadmapHtml}</div>
      `;
    } else if (this.tab === 'npcs') {
      const xpCard = (npc) => {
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
            ${(() => {
              // v5.61.0: barra a 4 tacche (Lv.1→5), la tacca in corso si riempie con l'esperienza
              const segs = [1, 2, 3, 4]
                .map((lv) => {
                  const w = prog.level > lv ? 100 : prog.level === lv ? prog.pct : 0;
                  const perk = npc.perks.find((pk) => pk.lv === lv + 1);
                  return `<div class="npc-seg ${prog.level > lv ? 'full' : prog.level === lv ? 'now' : ''}"><div style="width:${w}%"></div><span>${perk ? (prog.level > lv ? '🌟' : '🎁') : ''}Lv.${lv + 1}</span></div>`;
                })
                .join('');
              const next = npc.perks.find((pk) => pk.lv > prog.level);
              return `<div class="npc-xp-track">${segs}</div>${
                next ? `<div class="npc-next-perk">Prossimo vantaggio a Lv.${next.lv}: ${next.text}</div>` : ''
              }`;
            })()}
            <div class="ch-req-list">${perksHtml}</div>
          </div>
        `;
      };

      // v5.61.0: Sospetto del Capo della Serra (sparisce quando il Capo sei tu)
      const bs = gs.getBossSuspicionStatus?.();
      const suspColor = !bs ? '' : bs.maxed ? '#ef4444' : bs.warn ? '#f97316' : bs.value <= 30 ? '#2ed573' : '#f4c44e';
      const capoCard = `
        ${bs ? `<div class="shop-item" style="flex-direction:column;align-items:stretch;gap:6px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <div class="shop-item-left">
              <span class="shop-icon">📞</span>
              <div>
                <div class="shop-item-title">Sospetto del Capo della Serra</div>
                <div class="shop-item-desc">Sale con la Mossa del Giaguaro (di più se le fai di fila), con le vacanze nei giorni di lavoro senza ferie e con la 💳 Carta del Maffucci. Un giorno in serra lo abbassa di 50, uno di ferie di 10. Al massimo il Capo ti chiama: niente Giaguaro né vacanze finché non lavori un giorno.</div>
              </div>
            </div>
            <strong style="color:${suspColor}">${bs.value}/${bs.max}</strong>
          </div>
          <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${bs.pct}%;background:${suspColor}"></div></div>
        </div>` : '<div class="morning-subcard">👑 Il Capo della Serra adesso sei tu: il Sospetto del Capo non c’è più, conta quello del Consiglio (app 🌿 Serra).</div>'}`;
      bodyHtml = this._npcGridHtml(gs, xpCard, capoCard);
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
                  <div class="shop-item-title">${m.title} <span class="shop-bonus">+${formatNum(m.rewardEuro)} €</span></div>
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
    } else if (this.tab === 'calendar') {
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
    } else if (this.tab === 'ascension') {
      const curAsc = gs.ascensionLevel || 0;
      const nextAsc = curAsc + 1;
      const curRank = getAscensionRank(curAsc);
      const nextRank = getAscensionRank(nextAsc);
      const nextEcon = getAscensionEconomyMultiplier(nextAsc);
      const canAsc = gs.canAscend();
      const progPct = Math.min(100, Math.round(((gs.prestigeStars || 0) / ASCENSION_MIN_PRESTIGE) * 100));
      const completedPactBonus = (gs.activePacts || []).length * 2;
      const pointsPreview = 4 + completedPactBonus + Math.max(0, Math.round(gs.getLegendBonus('ascPts')));

      const pactsHtml = POLPO_PACTS.map((p) => {
        const picked = this._selectedPacts.includes(p.id);
        const currentlyActive = gs.hasActivePact(p.id);
        return `
          <button type="button" class="shop-item ${picked ? 'unlocked' : ''}" data-action="toggle-pact" data-id="${p.id}" style="text-align:left;cursor:pointer;width:100%">
            <div class="shop-item-left">
              <span class="shop-icon">${p.icon}</span>
              <div>
                <div class="shop-item-title">${p.name} ${currentlyActive ? '<span class="shop-bonus">ATTIVO ORA</span>' : ''}</div>
                <div class="shop-item-desc">${p.description}</div>
              </div>
            </div>
            <span class="${picked ? 'shop-badge-owned' : 'ach-locked'}">${picked ? 'SELEZIONATO ✓' : 'OFF'}</span>
          </button>
        `;
      }).join('');

      const talentsByBranchHtml = PATRON_TALENT_BRANCHES.map((br) => {
        const items = PATRON_TALENTS.filter((t) => t.branch === br.id)
          .map((t) => {
            const owned = gs.hasPatronTalent(t.id);
            const canBuy = !owned && (gs.patronPoints || 0) >= t.cost;
            return `
              <div class="shop-item ${owned ? 'unlocked' : ''}">
                <div class="shop-item-left">
                  <span class="shop-icon">${t.icon}</span>
                  <div>
                    <div class="shop-item-title">${t.name}</div>
                    <div class="shop-item-desc">${t.description}</div>
                  </div>
                </div>
                ${
                  owned
                    ? `<span class="shop-badge-owned">ATTIVO ✓</span>`
                    : `<button type="button" class="shop-buy-btn trophy" data-action="buy-talent" data-id="${t.id}" ${canBuy ? '' : 'disabled'}>${t.cost} 🪙</button>`
                }
              </div>
            `;
          })
          .join('');
        return `
          <div class="shop-section-title" style="color:${br.color}">${br.label}</div>
          <div class="shop-list">${items}</div>
        `;
      }).join('');

      const themesHtml = HOUSE_THEMES.map((th) => {
        const unlocked = curAsc >= th.minAscension;
        const active = (gs.houseTheme || 'classic') === th.id;
        return `
          <div class="shop-item ${active ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${th.icon}</span>
              <div>
                <div class="shop-item-title">${th.name}</div>
                <div class="shop-item-desc">${th.description}</div>
              </div>
            </div>
            ${
              active
                ? `<span class="shop-badge-owned">IN USO ✓</span>`
                : unlocked
                  ? `<button type="button" class="shop-buy-btn" data-action="set-theme" data-id="${th.id}">Applica 3D</button>`
                  : `<span class="ach-locked">🔒 🔱 ${toRoman(th.minAscension)}</span>`
            }
          </div>
        `;
      }).join('');

      const trialsHtml = gs.getPatronTrialStatuses().map((t) => {
        const canBuy = curAsc >= 1 && !t.done && t.allMet && gs.money >= t.price;
        const reqsHtml = t.reqs
          .map((r) => `<div class="ch-req ${r.done ? 'done' : ''}">${r.done ? '✅' : '⬜'} ${r.label}${!r.done && r.progress ? ` <strong>(${r.progress})</strong>` : ''}</div>`)
          .join('');
        return `
          <div class="shop-item trial-item ${t.done ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${t.icon}</span>
              <div>
                <div class="shop-item-title">${t.name} → ${t.item.icon} ${t.item.name}</div>
                <div class="shop-item-desc story-line">${t.story}</div>
                <div class="shop-item-desc">🎁 <strong>${t.perk}</strong> · +${t.item.bonusPct}% · +1 🪙</div>
                <div class="ch-req-list">${reqsHtml}<div class="ch-req ${t.done ? 'done' : ''}">${t.done ? '✅' : '⬜'} Compra ${t.item.name} (${formatNum(t.price)} €)</div></div>
              </div>
            </div>
            ${
              t.done
                ? `<span class="shop-badge-owned">COMPLETATA ✓</span>`
                : curAsc < 1
                  ? `<span class="ach-locked">🔒 🔱 I</span>`
                  : `<button type="button" class="shop-buy-btn trophy" data-action="buy-patron-mega" data-id="${t.itemId}" ${canBuy ? '' : 'disabled'}>${t.allMet ? `${formatNum(t.price)} €` : '🔒 Prova in corso'}</button>`
            }
          </div>
        `;
      }).join('');
      const trialsDoneCount = gs.getPatronTrialStatuses().filter((t) => t.done).length;

      const megaHtml = PATRON_MEGA_ITEMS.map((item) => {
        const owned = gs.hasPatronPurchase(item.id);
        const canBuy = curAsc >= 1 && !owned && gs.money >= item.price;
        return `
          <div class="shop-item ${owned ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${item.icon}</span>
              <div>
                <div class="shop-item-title">${item.name} <span class="shop-bonus">+${item.bonusPct}%</span></div>
                <div class="shop-item-desc">${item.description}</div>
              </div>
            </div>
            ${
              owned
                ? `<span class="shop-badge-owned">TUO ✓</span>`
                : curAsc < 1
                  ? `<span class="ach-locked">🔒 🔱 I</span>`
                  : `<button type="button" class="shop-buy-btn trophy" data-action="buy-patron-mega" data-id="${item.id}" ${canBuy ? '' : 'disabled'}>${formatNum(item.price)} €</button>`
            }
          </div>
        `;
      }).join('');

      bodyHtml = `
        <div class="morning-subcard">
          🔱 <strong>Grado Ascensione:</strong> ${curAsc > 0 ? `<strong>🔱 ${toRoman(curAsc)} — ${curRank?.title}</strong> (Economia ×${getAscensionEconomyMultiplier(curAsc)} · +${legacyAscension(curAsc) * 50}% bonus permanente & cap!)` : 'Non ancora asceso'}
          <br/>🪙 <strong>Punti Patron disponibili:</strong> <strong style="color:#fde047">${gs.patronPoints || 0} 🪙</strong> · Talenti sbloccati: <strong>${gs.patronTalents?.length || 0}/${PATRON_TALENTS.length}</strong>
        </div>

        ${
          canAsc
            ? `
              <div class="result-banner win" style="border-color:#38e8ff">
                <div class="result-title">🔱 ASCENDI A GRADO ${toRoman(nextAsc)} — ${nextRank?.icon || '🔱'} ${nextRank?.title || 'Patron'}!</div>
                <div class="result-quote">
                  Azzera le stelle Prestigio (da P${gs.prestigeStars} → P0) per rinascere con:
                  <strong>+${pointsPreview} 🪙 Punti Patron permanenti</strong>, <strong>Economia ×${nextEcon}</strong>, <strong>+${legacyAscension(nextAsc) * 50}% bonus & cap</strong>, <strong>Temi 3D Casa</strong>, <strong>Stele Olografica in Camera</strong>, <strong>Vernici Jeep 🔱</strong> e <strong>Mega-Acquisti da Milionari</strong>!
                  Ricettario, Carte, Obiettivi, Radio e Talenti restano per sempre!
                </div>
              </div>
              <div class="shop-section-title">🔥 Patti del Polpo per la prossima Run (opzionali)</div>
              <div class="shop-list">${pactsHtml}</div>
              ${
                this._confirmAscension
                  ? `<div class="jeep-actions">
                      <button type="button" class="btn-primary" data-action="confirm-ascension">🔱 CONFERMA ASCENSIONE ${toRoman(nextAsc)} (+${pointsPreview} 🪙!)</button>
                      <button type="button" class="btn-secondary" data-action="cancel-ascension">Annulla</button>
                    </div>`
                  : `<button type="button" class="btn-primary" data-action="ask-ascension">🔱 ATTIVA ASCENSIONE ${toRoman(nextAsc)} (+${pointsPreview} 🪙)</button>`
              }
            `
            : `
              <div class="morning-subcard">
                🎯 <strong>Progresso verso l’Ascensione:</strong> Prestigio <strong>${gs.prestigeStars || 0} / ${ASCENSION_MIN_PRESTIGE}</strong> (${progPct}%)${curAsc >= 1 ? ` · Prove del Patron <strong>${trialsDoneCount}/4</strong>` : ''}
                <div class="jeep-progress" style="margin-top:6px"><div class="jeep-progress-bar" style="width:${progPct}%"></div></div>
                <small>${curAsc >= 1 ? `Per il grado ${toRoman(nextAsc)} servono <strong>Prestigio ${ASCENSION_MIN_PRESTIGE}</strong> e <strong>tutte e 4 le Prove del Patron</strong>!` : `Chiunque raggiunga <strong>Prestigio ${ASCENSION_MIN_PRESTIGE}+</strong> può attivare l’Ascensione del Patron!`}</small>
              </div>
            `
        }

        <div class="shop-section-title" style="margin-top:10px">🌳 Il Codice del Berò — Albero Talenti Permanente</div>
        ${talentsByBranchHtml}

        ${legendCollectionHtml(gs)}

        <div class="shop-section-title" style="margin-top:10px">🏛️ Temi Estetici 3D della Casa</div>
        <div class="shop-list">${themesHtml}</div>

        ${
          curAsc >= 1
            ? `<div class="shop-section-title" style="margin-top:10px">⚔️ Prove del Patron — Grado ${toRoman(curAsc)} (${trialsDoneCount}/4)</div>
               <div class="morning-subcard"><small>Ogni Prova si completa comprando il suo Mega-Acquisto, che resta tuo per tutta l’Ascensione. Servono tutte e 4 per ascendere al grado successivo.</small></div>
               <div class="shop-list">${trialsHtml}</div>`
            : `<div class="shop-section-title" style="margin-top:10px">🛥️ Mega-Acquisti del Patron</div>
               <div class="shop-list">${megaHtml}</div>`
        }
      `;
    }

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Giorno ${gs.dayNumber} · ${gs.getCurrentChapter().icon} ${gs.getCurrentChapter().name}${gs.ascensionLevel > 0 ? ` · ${gs.getAscensionLabel()}` : ''}</div>
            <h2 class="modal-title">🌟 Sogno del Berò · Carriera</h2>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="meal-tabs">
          <button type="button" class="meal-tab ${this.tab === 'chapters' ? 'active' : ''}" data-action="tab" data-tab="chapters"><span>🏆 Capitoli${gs.hasClaimableChapter() ? '!' : ''}</span></button>
          <button type="button" class="meal-tab ${this.tab === 'ascension' ? 'active' : ''} ${gs.canSpendPatronPoints() ? 'patron-ready' : ''}" data-action="tab" data-tab="ascension"><span>🔱 Ascensione${gs.canSpendPatronPoints() ? ` · ${gs.patronPoints} 🪙` : gs.canAscend() ? '!' : ''}</span></button>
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
        if (action === 'friend-drink') {
          const res = this.gameState.drinkWithFriend(btn.dataset.id);
          if (!res.ok && res.message) this.gameState.notify(res.message, 'info');
          this.render();
          return;
        }
        if (action === 'trade-accept' || action === 'trade-decline') {
          const res = action === 'trade-accept' ? this.gameState.acceptFriendTrade() : this.gameState.declineFriendTrade();
          if (!res.ok && res.message) this.gameState.notify(res.message, 'info');
          this.render();
          return;
        }
        if (action === 'npc-open') {
          this.npcDetail = btn.dataset.npc || null;
          this.render();
          this.root.querySelector('.modal-body')?.scrollTo({ top: 0 });
          return;
        }
        if (action === 'tab') {
          this.npcDetail = null;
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
          return;
        }
        if (action === 'toggle-pact') {
          const pid = btn.dataset.id;
          if (this._selectedPacts.includes(pid)) {
            this._selectedPacts = this._selectedPacts.filter((x) => x !== pid);
          } else {
            this._selectedPacts = [...this._selectedPacts, pid];
          }
          this.render();
          return;
        }
        if (action === 'ask-ascension') {
          this._confirmAscension = true;
          this.render();
          return;
        }
        if (action === 'cancel-ascension') {
          this._confirmAscension = false;
          this.render();
          return;
        }
        if (action === 'confirm-ascension') {
          const res = this.gameState.triggerAscension(this._selectedPacts);
          if (res.ok) {
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onPrestiged?.();
          }
          return;
        }
        if (action === 'legend-relic') {
          this.gameState.pickLegendRelic(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'legend-edict') {
          this.gameState.pickLegendEdict(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'legend-auto') {
          this.gameState.autoPickLegendRelics();
          this.render();
          return;
        }
        if (action === 'legend-reroll') {
          this.gameState.rerollLegendRelics();
          this.render();
          return;
        }
        if (action === 'legend-upgrade') {
          this.gameState.upgradeLegendRelic(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'buy-talent') {
          this.gameState.buyPatronTalent(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'set-theme') {
          this.gameState.setHouseTheme(btn.dataset.id);
          this.render();
          return;
        }
        if (action === 'buy-patron-mega') {
          this.gameState.buyPatronMegaItem(btn.dataset.id);
          this.render();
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

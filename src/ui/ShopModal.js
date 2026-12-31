import { KING_BED, DRIVING_SIM, LIFE_GAMES_OPEN } from '../game/LifeCatalog.js';
import {
  AC_HEATER_POWERUP,
  CONSOLES,
  CYCLIST_STANCE_POWERUP,
  OVERSHOT_PERK,
  GAMBLING_PITY_PERK,
  JEEP_AVENGER,
  KONG_STRONG,
  LIBERTY_150S,
  POWERUPS,
  ROOM_UPGRADES,
  SPEED_SHOES_POWERUP,
  TROPHIES,
  WARDROBE_ITEM,
} from '../game/ShopCatalog.js';
import { ENDGAME_UPGRADES } from '../game/MoneySinkCatalog.js';
import { RADIO_ITEM } from '../game/RadioCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// Negozio del Berò a schede (v5.20.0): ogni oggetto è una riga compatta, i comprati stanno
// chiusi in fondo e in cima ci sono al massimo 3 consigli.
import { SHOWCASE_ITEMS, SHOWCASE_BONUS_PCT } from '../game/ShowcaseCatalog.js';

const SHOP_TABS = [
  { id: 'consumables', icon: '🧪', label: 'Consumabili' },
  { id: 'perks', icon: '⭐', label: 'Perk' },
  { id: 'vehicles', icon: '🚙', label: 'Veicoli' },
  { id: 'room', icon: '🏠', label: 'Camera' },
  { id: 'endgame', icon: '👑', label: 'Endgame' },
];

const euro = (v) => `${formatNum(Math.round(v))} €`;

export class ShopModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenMenu: () => void, onPlayConsole: (id: string) => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.tab = 'consumables';
    this._ownedOpen = new Set();
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(tab = 'consumables') {
    this.isOpen = true;
    this.tab = SHOP_TABS.some((t) => t.id === tab) ? tab : 'consumables';
    this._ownedOpen.clear();
    this.root.classList.remove('hidden');
    this.render(false);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  /**
   * Tutti gli oggetti del Negozio. Ogni voce:
   * { key, tab, icon, name, bonus, desc, price, owned, action, id, ratio, buttons?, note?, locked?, ownedAction? }
   */
  _items() {
    const gs = this.gameState;
    const tech = (p) => gs.getTechPrice(p);
    const scaled = (p) => gs.getScaledPrice(p);
    const discount = (base, price) => (price < scaled(base) ? ' · -30%!' : '');
    const items = [];

    // 🧭 Primo giorno guidato (v5.65.0): il primo potenziamento è offerto dalla casa.
    const guideFree = Boolean(gs.guide?.shopFree && gs.isGuideStep?.('shop'));
    const walterSale = Boolean(gs.todayFlags?.friendFx?.walterDiscount || gs.isFriendInHouse?.('walter'));
    for (const pu of POWERUPS) {
      const puPrice = guideFree ? 0 : gs.getPowerUpPrice(pu.price);
      items.push({
        key: `pu-${pu.id}`, tab: 'consumables', icon: pu.icon, name: pu.name,
        bonus: `In tasca: ${gs.inventory[pu.id] || 0}${walterSale && !guideFree ? ' · -20% Walter!' : ''}`, desc: pu.description,
        price: puPrice, owned: false, action: 'buy-pu', id: pu.id, consumable: true,
        freeLabel: guideFree ? '🎁 Gratis' : '',
      });
    }

    // 🥫 Kong Strong (v5.79.0): sbloccato al Lv.2 di Walter, bevibile anche dal Minifrigo in Camera!
    const kongUnlocked = Boolean(gs.hasKongStrongUnlocked?.());
    const kongQty = gs.inventory.kongStrong || 0;
    const kongPrice = gs.getKongStrongPrice?.() || scaled(KONG_STRONG.price);
    const kongActive = Boolean(gs.todayFlags?.kongStrongActive);
    items.push({
      key: 'pu-kongStrong', tab: 'consumables', icon: KONG_STRONG.icon, name: KONG_STRONG.name,
      bonus: kongActive ? '⚡ ATTIVA (+25% vel.)' : `In tasca: ${kongQty}${walterSale ? ' · -20% Walter!' : ''}`,
      desc: KONG_STRONG.description,
      price: kongPrice, owned: false, action: 'buy-kong', consumable: true,
      locked: !kongUnlocked,
      note: !kongUnlocked ? '🔒 Sblocca con Walter Lv.2' : '',
      buttons: kongUnlocked && kongQty > 0 && !kongActive
        ? `<div class="shop-row-btns">
            <button type="button" class="shop-buy-btn play" data-action="drink-kong">⚡ Bevi</button>
            <button type="button" class="shop-buy-btn" data-action="buy-kong" ${gs.money >= kongPrice ? '' : 'disabled'}>${formatNum(kongPrice)} €</button>
          </div>`
        : null,
    });

    const perks = [
      [GAMBLING_PITY_PERK, gs.hasPityPerk, 'buy-pity', scaled(GAMBLING_PITY_PERK.price), 'Gioco più clemente', 0],
      [CYCLIST_STANCE_POWERUP, gs.hasCyclistStance, 'buy-cyclist', tech(CYCLIST_STANCE_POWERUP.price), '+15% Rocket League', 15],
      [OVERSHOT_PERK, gs.hasOvershot, 'buy-overshot', tech(OVERSHOT_PERK.price), '+50% Rank up Rocket League', 0],
      [SPEED_SHOES_POWERUP, gs.hasSpeedShoes, 'buy-speed-shoes', tech(SPEED_SHOES_POWERUP.price), '+45% Velocità', 0],
      [RADIO_ITEM, gs.hasRadio, 'buy-radio', tech(RADIO_ITEM.price), `+${RADIO_ITEM.bonusPct}% · Musica`, RADIO_ITEM.bonusPct],
      [AC_HEATER_POWERUP, gs.hasAcHeater, 'buy-ac-heater', tech(AC_HEATER_POWERUP.price), `+${AC_HEATER_POWERUP.bonusPct}% in Camera · fuori tetto`, AC_HEATER_POWERUP.bonusPct],
      [WARDROBE_ITEM, gs.hasWardrobe, 'buy-wardrobe', tech(WARDROBE_ITEM.price), 'Avatar 3D', 0],
    ];
    for (const [it, owned, action, price, bonus, pct] of perks) {
      items.push({
        key: action, tab: 'perks', icon: it.icon, name: it.name, bonus, desc: it.description, price, owned: Boolean(owned), action,
        ratio: pct / Math.max(1, price),
        ownedAction: action === 'buy-wardrobe' ? { action: 'open-wardrobe', label: 'Apri 👔' } : null,
      });
    }

    // 🏆 Vetrina del Campione (v5.73.0): pezzi da collezione; dalla v5.108.0 +1% sul bonus totale e +1% al tetto
    for (const it of SHOWCASE_ITEMS) {
      const price = gs.getShowcasePrice(it.id);
      items.push({
        key: `showcase-${it.id}`, tab: 'perks', icon: it.icon, name: it.name, bonus: `+${SHOWCASE_BONUS_PCT}% bonus totale · tetto +${SHOWCASE_BONUS_PCT}%`,
        desc: `🏆 Vetrina del Campione · ${it.desc} Ogni pezzo dà +${SHOWCASE_BONUS_PCT}% al bonus totale e alza il tetto dei bonus di ${SHOWCASE_BONUS_PCT}%: vale su tutto, anche fuori dalla Camera.`,
        price, owned: gs.hasShowcaseItem(it.id), action: 'buy-showcase', id: it.id, ratio: SHOWCASE_BONUS_PCT / Math.max(1, price),
      });
    }

    // Veicoli
    items.push({
      key: 'scooter', tab: 'vehicles', icon: LIBERTY_150S.icon, name: LIBERTY_150S.name,
      bonus: `+${LIBERTY_150S.bonusPct}% · +${formatNum(gs.getScaledReward(LIBERTY_150S.workBonusEuro))}€ serra`, desc: LIBERTY_150S.description,
      price: scaled(LIBERTY_150S.price), owned: Boolean(gs.scooterOwned), action: 'buy-scooter',
      ratio: LIBERTY_150S.bonusPct / Math.max(1, scaled(LIBERTY_150S.price)),
    });
    const jeepCash = scaled(JEEP_AVENGER.cashPrice);
    const jeepDebt = gs.jeep.owned && gs.jeep.financed ? gs.getJeepRemainingDebt() : 0;
    items.push({
      key: 'jeep', tab: 'vehicles', icon: '🚙', name: JEEP_AVENGER.name,
      bonus: `+${JEEP_AVENGER.bonusPct}% · +${formatNum(gs.getScaledReward(JEEP_AVENGER.workBonusEuro))}€ serra`, desc: JEEP_AVENGER.description,
      price: jeepCash, owned: gs.jeep.owned && jeepDebt <= 0, action: 'jeep-cash',
      ratio: JEEP_AVENGER.bonusPct / Math.max(1, jeepCash),
      buttons: gs.jeep.owned
        ? null
        : [
            { action: 'jeep-cash', label: `💵 ${euro(jeepCash)}`, price: jeepCash },
            {
              action: 'jeep-finance',
              label: `📄 Rate ${euro(scaled(JEEP_AVENGER.dailyRate))}/g`,
              price: 0,
              cls: 'finance',
            },
          ],
      financing: jeepDebt > 0,
    });

    // Camera
    for (const c of CONSOLES) {
      const price = tech(c.price);
      items.push({
        key: `console-${c.id}`, tab: 'room', icon: c.icon, name: c.name, bonus: `+${c.bonusPct}%${discount(c.price, price)}`,
        desc: c.description, price, owned: gs.hasConsole(c.id), action: 'buy-console', id: c.id, ratio: c.bonusPct / Math.max(1, price),
      });
    }
    // v5.59.0: Letto King (+5% fisso oltre il tetto) e Simulatore di Guida
    {
      const price = gs.getKingBedPrice();
      items.push({
        key: 'king-bed', tab: 'room', icon: KING_BED.icon, name: KING_BED.name, bonus: `+${KING_BED.bonusPct}% fisso`,
        desc: KING_BED.description, price, owned: gs.hasKingBed(), action: 'buy-king-bed', ratio: KING_BED.bonusPct / Math.max(1, price),
      });
      const simPrice = gs.getDrivingSimPrice();
      if (LIFE_GAMES_OPEN) items.push({
        key: 'driving-sim', tab: 'room', icon: DRIVING_SIM.icon, name: DRIVING_SIM.name, bonus: 'Gare e classifica',
        desc: DRIVING_SIM.description, price: simPrice, owned: gs.hasDrivingSim(), action: 'buy-driving-sim', ratio: 0,
        ownedAction: { action: 'open-sim', label: 'Gioca 🏎️' },
      });
    }
    for (const u of ROOM_UPGRADES) {
      const price = tech(u.price);
      items.push({
        key: `upgrade-${u.id}`, tab: 'room', icon: u.icon, name: u.name, bonus: `+${u.bonusPct}%${discount(u.price, price)}`,
        desc: u.description, price, owned: gs.hasRoomUpgrade(u.id), action: 'buy-upgrade', id: u.id, ratio: u.bonusPct / Math.max(1, price),
      });
    }
    for (const t of TROPHIES) {
      const price = scaled(t.price);
      items.push({
        key: `trophy-${t.id}`, tab: 'room', icon: t.icon, name: t.name, bonus: `+${t.bonusPct}%`,
        desc: t.description, price, owned: gs.hasTrophy(t.id), action: 'buy-trophy', id: t.id, ratio: t.bonusPct / Math.max(1, price),
      });
    }

    // Endgame
    for (const e of ENDGAME_UPGRADES) {
      const price = e.room3d ? tech(e.price) : scaled(e.price);
      items.push({
        key: `endgame-${e.id}`, tab: 'endgame', icon: e.icon, name: e.name, bonus: `+${e.bonusPct}%${discount(e.price, price)}`,
        desc: e.description, price, owned: gs.hasEndgameUpgrade(e.id), action: 'buy-endgame', id: e.id, ratio: e.bonusPct / Math.max(1, price),
      });
    }
    if (gs.hasAscension?.(1)) {
      for (const t of gs.getPatronTrialStatuses()) {
        items.push({
          key: `patron-${t.item.id}`, tab: 'endgame', icon: t.item.icon, name: t.item.name, bonus: `+${t.item.bonusPct}%`,
          desc: t.item.description, price: t.price, owned: t.done, action: 'buy-patron-mega', id: t.item.id,
          locked: !t.allMet,
          note: t.allMet ? `${t.icon} ${t.name} pronta!` : `🔒 Completa prima ${t.icon} ${t.name} (Carriera › Capitoli › 🔱 Ascensione)`,
        });
      }
    }
    return items;
  }

  /** Al massimo 3 consigli: missione in corso, rata della Jeep, miglior bonus che puoi permetterti. */
  _recommended(items, questTargets) {
    const gs = this.gameState;
    const out = [];
    const add = (it) => {
      if (it && !out.includes(it) && out.length < 3) out.push(it);
    };
    for (const it of items) {
      if (it.owned || it.consumable || it.locked) continue;
      const acts = it.buttons ? it.buttons.map((b) => b.action) : [it.action];
      if (acts.some((a) => questTargets.has(`act:${a}`))) add(it);
    }
    const jeep = items.find((it) => it.key === 'jeep');
    if (jeep?.financing && (gs.jeep.missedPayments > 0 || questTargets.has('act:jeep-pay-all'))) add(jeep);
    const best = items
      .filter((it) => !it.owned && !it.consumable && !it.locked && !it.financing && it.ratio > 0 && gs.money >= it.price)
      .sort((a, b) => b.ratio - a.ratio)[0];
    add(best);
    return out;
  }

  _buyButtonHtml(b, money, extraCls = '') {
    const missing = Math.max(0, (b.price || 0) - money);
    const disabled = b.locked || missing > 0;
    return `
      <button type="button" class="shop-buy-btn ${b.cls || ''} ${extraCls}" data-action="${b.action}" ${b.id ? `data-id="${b.id}"` : ''} ${disabled ? 'disabled' : ''}>
        ${b.label}${!b.locked && missing > 0 ? `<small class="shop-missing">mancano ${euro(missing)}</small>` : ''}
      </button>`;
  }

  _rowHtml(it) {
    const money = this.gameState.money;
    const tooExpensive = !it.owned && !it.buttons && (it.locked || money < it.price);
    let right;
    if (it.owned) {
      right = it.ownedAction
        ? `<button type="button" class="shop-buy-btn play" data-action="${it.ownedAction.action}">${it.ownedAction.label}</button>`
        : '<span class="shop-badge-owned">TUO ✓</span>';
    } else if (it.buttons) {
      right = `<div class="shop-row-btns">${it.buttons.map((b) => this._buyButtonHtml(b, money)).join('')}</div>`;
    } else {
      right = this._buyButtonHtml({ action: it.action, id: it.id, price: it.price, label: it.freeLabel || euro(it.price), locked: it.locked }, money);
    }
    return `
      <div class="shop-item shop-row ${it.owned ? 'unlocked' : ''} ${tooExpensive ? 'too-expensive' : ''}" data-row="${it.key}">
        <div class="shop-item-left">
          <span class="shop-icon">${it.icon}</span>
          <div>
            <div class="shop-item-title">${it.name} <span class="shop-bonus">${it.bonus}</span></div>
            ${it.note ? `<div class="shop-item-desc">${it.note}</div>` : ''}
            <div class="shop-item-desc shop-row-desc">${it.desc}</div>
          </div>
        </div>
        ${right}
      </div>`;
  }

  /** Jeep a rate: scheda con avanzamento e pagamenti (scheda Veicoli). */
  _jeepFinanceHtml() {
    const gs = this.gameState;
    const money = gs.money;
    const remaining = gs.getJeepRemainingDebt();
    const pctPaid = Math.min(100, Math.round((gs.jeep.paidAmount / gs.jeep.totalCost) * 100));
    const rate = Math.min(gs.jeep.dailyRate, remaining);
    return `
      <div class="jeep-card owned">
        <div class="jeep-head">
          <span class="shop-icon">🚙</span>
          <div>
            <div class="shop-item-title">Jeep Avenger · rate in corso${gs.isJeepAtMechanic() ? ` <span class="shop-owned">🔧 Meccanico ${gs.jeep.mechanicDaysLeft}g</span>` : ''}</div>
            <div class="shop-item-desc">
              Pagati <strong>${euro(gs.jeep.paidAmount)}</strong> / ${euro(gs.jeep.totalCost)} (${pctPaid}%) · Residuo: <strong>${euro(remaining)}</strong>
              ${gs.jeep.missedPayments > 0 ? ` · ⚠️ Rate saltate: ${gs.jeep.missedPayments}` : ''}
            </div>
          </div>
        </div>
        <div class="jeep-progress"><div class="jeep-progress-bar" style="width:${pctPaid}%"></div></div>
        <div class="jeep-actions">
          ${this._buyButtonHtml({ action: 'jeep-pay-one', price: rate, label: `Paga 1 rata (${euro(rate)})` }, money)}
          ${this._buyButtonHtml({ action: 'jeep-pay-all', price: remaining, label: `Estingui (${euro(remaining)})`, cls: 'trophy' }, money)}
        </div>
        ${
          gs.hasMaffucciCard()
            ? `<button type="button" class="shop-buy-btn maffucci" style="width:100%;margin-top:8px" data-action="jeep-pay-maffucci" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>
                💳 ${gs.canUseMaffucciCard() ? 'Carta del Maffucci: paga le rate a 0 € (occhio al Babbo!)' : 'Carta del Maffucci: aspetta ancora qualche giorno'}
              </button>`
            : ''
        }
      </div>`;
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevBody = preserveScroll ? this.root.querySelector('.modal-body') : null;
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    const gs = this.gameState;
    const money = gs.money;
    const passivePct = gs.getPassiveBonusPct();
    const econMult = gs.getPrestigeEconomyMultiplier();
    const econMultLabel = Number.isInteger(econMult) ? `×${econMult}` : `×${econMult.toFixed(1)}`;
    const minMealStake = gs.getMealBetPresets()[0];
    const allowanceThreshold = Math.max(20, Math.round(minMealStake * 0.4));
    const questTargets = gs.getQuestTargets?.() || new Set();

    const items = this._items();
    const recommended = this._recommended(items, questTargets);
    const inTab = items.filter((it) => it.tab === this.tab);
    const toBuy = inTab.filter((it) => !it.owned && !it.financing);
    const owned = inTab.filter((it) => it.owned);
    const isQuest = (it) => {
      const acts = it.buttons ? it.buttons.map((b) => b.action) : [it.action];
      return !it.owned && acts.some((a) => questTargets.has(`act:${a}`));
    };

    const tabsHtml = SHOP_TABS.map((t) => {
      const list = items.filter((it) => it.tab === t.id);
      const quest = list.some(isQuest) || (t.id === 'vehicles' && ['act:jeep-pay-all', 'act:jeep-pay-one'].some((a) => questTargets.has(a)));
      const canBuy = list.some((it) => !it.owned && !it.consumable && !it.locked && !it.financing && money >= it.price);
      return `
        <button type="button" class="meal-tab ${this.tab === t.id ? 'active' : ''}" data-action="shop-tab" data-shop-tab="${t.id}" ${quest && this.tab !== t.id ? 'data-quest-on="1"' : ''}>
          <span class="shop-tab-icon">${t.icon}</span><span class="shop-tab-label">${t.label}</span>${canBuy ? '<span class="shop-tab-dot" aria-label="Qualcosa da comprare"></span>' : ''}
        </button>`;
    }).join('');

    const jeepItem = items.find((it) => it.key === 'jeep');
    const bodyList = toBuy.length
      ? `<div class="shop-list">${toBuy.map((it) => this._rowHtml(it)).join('')}</div>`
      : this.tab === 'vehicles' && jeepItem?.financing
        ? ''
        : `<div class="shop-empty">✨ Hai già tutto in questa scheda!</div>`;
    const ownedHtml = owned.length
      ? `
        <div class="shop-owned-box ${this._ownedOpen.has(this.tab) ? 'open' : ''}">
          <button type="button" class="shop-owned-toggle" data-action="toggle-owned">✓ Già tuoi (${owned.length}) ${this._ownedOpen.has(this.tab) ? '▾' : '▸'}</button>
          ${this._ownedOpen.has(this.tab) ? `<div class="shop-list">${owned.map((it) => this._rowHtml(it)).join('')}</div>` : ''}
        </div>`
      : '';

    this.root.innerHTML = `
      <div class="modal-sheet shop-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Il Sogno di Vita del Berò</div>
            <h2 class="modal-title">🛋️ Negozio del Berò</h2>
            <div class="modal-sub">
              Saldo: <strong>${euro(money)}</strong> · Bonus totale: <strong>+${passivePct}%</strong> <span style="opacity:0.78">(cap ${gs.getMaxPassiveBonusPct()}%)</span>${econMult > 1 ? ` · <span style="color:#fde047">⭐ Prezzi ${econMultLabel}</span>` : ''}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="meal-tabs shop-tabs">${tabsHtml}</div>

        <div class="modal-body">
          ${
            money < allowanceThreshold
              ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Chiedi la Paghetta della Mamma (+${euro(minMealStake)})</button>`
              : ''
          }
          ${
            recommended.length
              ? `<div class="shop-reco">
                  <div class="shop-section-title">💡 Consigliati per te</div>
                  <div class="shop-list">${recommended.map((it) => (it.financing ? this._jeepFinanceHtml() : this._rowHtml(it))).join('')}</div>
                </div>`
              : ''
          }
          ${this.tab === 'vehicles' && jeepItem?.financing && !recommended.includes(jeepItem) ? this._jeepFinanceHtml() : ''}
          ${bodyList}
          ${ownedHtml}
        </div>
      </div>
    `;

    this._bindEvents();

    if (preserveScroll) {
      const nextBody = this.root.querySelector('.modal-body');
      if (nextBody) nextBody.scrollTop = savedScrollTop;
    }
  }

  _bindEvents() {
    // Toccando la riga (non il pulsante) si apre la descrizione lunga.
    this.root.querySelectorAll('.shop-row').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('button')) return;
        row.classList.toggle('open');
      });
    });

    this.root.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        const gs = this.gameState;
        const buy = (fn) => {
          fn();
          this.render(true);
        };

        switch (action) {
          case 'close':
            this.close();
            return;
          case 'shop-tab':
            this.tab = btn.dataset.shopTab;
            this.render(false);
            return;
          case 'toggle-owned':
            if (this._ownedOpen.has(this.tab)) this._ownedOpen.delete(this.tab);
            else this._ownedOpen.add(this.tab);
            this.render(true);
            return;
          case 'jeep-cash': return buy(() => gs.buyJeepCash());
          case 'jeep-finance': return buy(() => gs.buyJeepFinanced());
          case 'jeep-pay-one': return buy(() => gs.payJeepInstallmentNow(false));
          case 'jeep-pay-all': return buy(() => gs.payJeepInstallmentNow(true));
          case 'jeep-pay-maffucci': return buy(() => gs.useMaffucciCardForJeepRate());
          case 'buy-scooter': return buy(() => gs.buyScooter());
          case 'buy-pity': return buy(() => gs.buyPityPerk());
          case 'buy-cyclist': return buy(() => gs.buyCyclistStance());
          case 'buy-overshot': return buy(() => gs.buyOvershot());
          case 'buy-speed-shoes': return buy(() => gs.buySpeedShoes());
          case 'buy-radio':
            return buy(() => {
              if (gs.buyRadio().ok) this.callbacks.onRadioBought?.();
            });
          case 'buy-ac-heater': return buy(() => gs.buyAcHeater());
          case 'buy-showcase': return buy(() => gs.buyShowcaseItem(btn.dataset.id));
          case 'buy-console': return buy(() => gs.buyConsole(btn.dataset.id));
          case 'buy-upgrade': return buy(() => gs.buyRoomUpgrade(btn.dataset.id));
          case 'buy-pu': return buy(() => gs.buyPowerUp(btn.dataset.id));
          case 'buy-kong': return buy(() => gs.buyKongStrong());
          case 'drink-kong': return buy(() => gs.drinkKongStrong({ fromFridge: false }));
          case 'buy-trophy': return buy(() => gs.buyTrophy(btn.dataset.id));
          case 'buy-endgame': return buy(() => gs.buyEndgameUpgrade(btn.dataset.id));
          case 'buy-patron-mega': return buy(() => gs.buyPatronMegaItem(btn.dataset.id));
          case 'allowance': return buy(() => gs.refillEmergencyChips());
          case 'buy-wardrobe': return buy(() => gs.buyWardrobe());
          case 'buy-king-bed': return buy(() => gs.buyKingBed());
          case 'buy-driving-sim': return buy(() => gs.buyDrivingSim());
          case 'open-sim':
            this.close?.();
            this.callbacks.onOpenSim?.();
            return;
          case 'open-wardrobe':
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onOpenWardrobe?.();
            return;
          default:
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

import { MEAL_SLOTS, TAKEAWAY_DISHES } from '../game/data/menuCatalog.js';
import { POWERUPS } from '../game/ShopCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

// Piatto sbagliato con la Friggitora in vacanza: ai fornelli c'è il Berò.
const MOM_AWAY_MISS = [
  '😅 Non avevo fatto la spesa!',
  '🧊 Nel frigo c’era solo un limone e mezzo!',
  '🔥 Ho bruciato tutto, si mangia quel che resta!',
];

export class BettingModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenShop: () => void, onSleep: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.activeMealId = 'pranzo';
    this.selectedDishId = null;
    this.selectedDishIds = [];
    this.stake = 50;
    this.lastResult = null;
    this.momAwayMode = 'junk'; // 'junk' | 'takeaway'
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) {
        this.close();
      }
    });
    this.container.appendChild(this.root);
  }

  open(mealId = 'pranzo') {
    let targetMeal = MEAL_SLOTS.some((s) => s.id === mealId) ? mealId : 'pranzo';
    // Se il pranzo è stato saltato dal lavoro e l'utente apre il menù generico, apri Merenda se non ancora risolta
    if (
      targetMeal === 'pranzo' &&
      this.gameState.mealProgress.pranzo?.skippedByWork &&
      !this.gameState.mealProgress.merenda?.resolved
    ) {
      targetMeal = 'merenda';
    }

    this.activeMealId = targetMeal;
    this.selectedDishId = null;
    this.selectedDishIds = [];
    this.lastResult = null;
    this.momAwayMode = 'junk';
    this.stake = this._resolveInitialStake();
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  _resolveInitialStake() {
    const presets = this.gameState.getMealBetPresets();
    return this.gameState.resolveDefaultStake(presets, this.gameState.lastMealStake);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _getValidStake() {
    if (this.gameState.money <= 0) return 0;
    const maxBet = this.gameState.getMaxMealBet();
    const presets = this.gameState.getMealBetPresets();
    const clamped = Math.max(1, Math.min(this.stake, this.gameState.money, maxBet));
    if (presets.includes(clamped)) return clamped;
    if (this.gameState.money < presets[0]) return this.gameState.money;
    const affordable = presets.filter((v) => v <= this.gameState.money);
    return affordable.length > 0 ? affordable[0] : clamped;
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const { menu, progress } = this.gameState.getMealData(this.activeMealId);
    const slotMeta = MEAL_SLOTS.find((s) => s.id === this.activeMealId) || MEAL_SLOTS[0];
    const dayMenu = this.gameState.dayMenu;
    // v5.85.0: con la cucina rotta (e la Friggitora in casa) si può solo ordinare da asporto
    const kitchenBroken = Boolean(this.gameState.isKitchenBroken?.()) && !this.gameState.isMomAway();
    const momAway = this.gameState.isMomAway() || kitchenBroken;
    if (kitchenBroken) this.momAwayMode = 'takeaway';
    const validStake = this._getValidStake();
    this.stake = validStake;

    const eatenTodayNames = this.gameState.getAlreadyEatenDishNamesToday(this.activeMealId);
    const isAlreadyEatenDish = (dish) =>
      !progress.resolved &&
      eatenTodayNames.has(String(dish.canonicalName || dish.name).trim().toLowerCase());

    const maxPicks = this.gameState.hasPatronTalent?.('double_palate') ? 2 : 1;
    this.selectedDishIds = (this.selectedDishIds || []).filter(
      (id) =>
        !progress.eliminatedIds.includes(id) &&
        !menu.candidates.some((c) => c.id === id && isAlreadyEatenDish(c))
    ).slice(0, maxPicks);
    this.selectedDishId = this.selectedDishIds[0] || null;

    const selectedDishes = this.selectedDishIds
      .map((id) => menu.candidates.find((c) => c.id === id))
      .filter(Boolean);
    const selectedDish = selectedDishes[0] || null;
    const bestOdds = selectedDishes.reduce((mx, d) => Math.max(mx, d.odds), 0);
    const passivePct = this.gameState.getPassiveBonusPct();
    const oilMult = progress.activeOil2x ? 1.5 : 1;
    const doublePalateDiv = selectedDishes.length >= 2 ? 2 : 1;
    const potentialWin = selectedDish
      ? Math.round((validStake * bestOdds * oilMult * this.gameState.getPassiveMultiplier()) / doublePalateDiv)
      : 0;

    const tabsHtml = MEAL_SLOTS.map((slot) => {
      const mp = this.gameState.mealProgress[slot.id];
      const statusIcon = mp.skippedByWork
        ? '🚜'
        : mp.resolved
          ? mp.won
            ? '✓'
            : mp.refunded
              ? '↺'
              : '✗'
          : '•';
      const statusClass = mp.resolved ? (mp.won ? 'tab-won' : 'tab-done') : '';
      const activeClass = slot.id === this.activeMealId ? 'active' : '';
      return `
        <button type="button" class="meal-tab ${activeClass} ${statusClass}" data-action="tab" data-meal="${slot.id}">
          <span>${slot.icon} ${slot.shortLabel}</span>
          <span class="tab-status">${statusIcon}</span>
        </button>
      `;
    }).join('');

    let bodyContentHtml = '';

    if (progress.skippedByWork) {
      const nextOpen = MEAL_SLOTS.find((s) => !this.gameState.mealProgress[s.id].resolved);
      bodyContentHtml = `
        <div class="result-banner info">
          <div class="result-title">🚜 Pranzo saltato (Dato dal Lavoro)</div>
          <div class="result-quote">
            Oggi hai guidato il muletto nella serra di fiori: il pranzo te l'ha passato il lavoro! Ora che sei tornato a casa puoi scommettere su Merenda e Cena.
          </div>
        </div>
        <div class="result-actions">
          ${
            nextOpen
              ? `<button type="button" class="btn-primary" data-action="tab" data-meal="${nextOpen.id}">Passa a ${nextOpen.icon} ${nextOpen.label} →</button>`
              : this.gameState.isSleepyTime()
                ? `<button type="button" class="btn-primary" data-action="sleep">🌙 Vai a dormire → Giorno ${this.gameState.dayNumber + 1}</button>`
                : `<button type="button" class="btn-primary" data-action="close">🚶 Continua la Giornata</button>`
          }
          <button type="button" class="btn-secondary" data-action="shop">🛋️ Vai al Negozio del Berò</button>
        </div>
      `;
    } else {
      const fault = kitchenBroken ? this.gameState.getKitchenFaultStatus() : null;
      const momAwayBannerHtml = kitchenBroken
        ? `
          <div class="result-banner loss kitchen-fault-banner">
            <div class="result-title">🔧 La cucina della Friggitora è rotta!</div>
            <div class="result-quote">${fault.reason} Finché non la ripara il Sandro <strong>non si indovina cosa si mangia</strong>: puoi solo ordinare da <strong>Asporto</strong>.</div>
            <div class="result-quote">${
              fault.here
                ? `🔧 <strong>Il Sandro è in Cucina!</strong> Paga la riparazione: ${formatNum(fault.price)} €.`
                : fault.arriving
                  ? '🚐 Il Sandro sta arrivando (giura).'
                  : `📞 Chiamate al Sandro: <strong>${fault.calls}/${fault.needed}</strong>${fault.calls > 0 ? ' · dice che viene in giornata…' : ''}`
            }</div>
          </div>
          <div class="jeep-actions">
            ${
              fault.here
                ? `<button type="button" class="stake-btn active" data-action="pay-sandro" ${this.gameState.money >= fault.price ? '' : 'disabled'}>💶 Paga il Sandro (${formatNum(fault.price)} €)</button>`
                : !fault.arriving
                  ? '<button type="button" class="stake-btn active" data-action="call-sandro">📞 Chiama il Sandro</button>'
                  : ''
            }
          </div>
        `
        : momAway
        ? `
          <div class="result-banner info">
            <div class="result-title">🧳 La Friggitora è via (${this.gameState.momAwayDaysLeft}g rimasti)!</div>
            <div class="result-quote">${this.gameState.momAwayReason} Scegli se prepararti da mangiare da solo (<strong>solo cibo spazzatura!</strong>) oppure ordinare da <strong>Asporto</strong>!</div>
          </div>
          ${
            !progress.resolved
              ? `<div class="jeep-actions">
                  <button type="button" class="stake-btn ${this.momAwayMode === 'junk' ? 'active' : ''}" data-action="away-mode" data-mode="junk">🍟 Cucina Tu (Spazzatura)</button>
                  <button type="button" class="stake-btn ${this.momAwayMode === 'takeaway' ? 'active' : ''}" data-action="away-mode" data-mode="takeaway">🛵 Ordina Asporto</button>
                </div>`
              : ''
          }
        `
        : '';

      const guideDishBannerHtml =
        !progress.resolved && !momAway && !menu.isSoniaVegan && this.gameState.isGuideStep?.('dish')
          ? `
            <div class="result-banner info guide-dish-banner">
              <div class="result-title">🧭 Indovina cosa cucinerà la Friggitora!</div>
              <div class="result-quote">
                Non stai ordinando: devi <strong>indovinare cosa ci sarà da mangiare</strong> oggi a ${slotMeta.shortLabel}! Scegli il piatto che secondo te ha preparato la Friggitora e piazza la puntata: se ci prendi moltiplichi i soldi! Oggi grazie all’indizio restano solo 2 scelte.
              </div>
            </div>
          `
          : '';

      const soniaBannerHtml = menu.isSoniaVegan
        ? `
          <div class="result-banner info sonia-vegan-banner">
            <div class="result-title">🥦 La Sonia dice di provare questi piatti</div>
            <div class="result-quote">La Sonia è in casa e ha sostituito temporaneamente il menù con 5 piatti vegani: qualunque scegli, oggi va bene lo stesso!</div>
          </div>
        `
        : '';

      const discordRumor = this.gameState.getActiveDiscordRumor?.();
      const discordHintHtml =
        !menu.isSoniaVegan && discordRumor && discordRumor.slotId === this.activeMealId
          ? `
            <div class="whatsapp-hint discord-hint-box">
              <div class="whatsapp-title">💬 Indizio Discord (${discordRumor.label}):</div>
              <div class="whatsapp-text">${discordRumor.text}</div>
            </div>
          `
          : '';

      const hintHtml = !menu.isSoniaVegan && progress.hintRevealed
        ? `
          <div class="whatsapp-hint">
            <div class="whatsapp-title">📱 Berò su WhatsApp:</div>
            <div class="whatsapp-text">"${menu.winner.hint}" <span class="hint-tag">${menu.winner.tag}</span></div>
          </div>
        `
        : '';

      // v5.80.0: Combo 1-Click della Friggitora (Lv.3) — Annusa + WhatsApp + Olio 1.5x (senza rimborso)
      const comboInfo = !progress.resolved && !menu.isSoniaVegan
        ? this.gameState.getFriggitoraComboInfo?.(this.activeMealId)
        : null;
      const comboIcons = { sniff: '👃', whatsapp: '📱', oil2x: '🔥' };
      const friggiComboHtml =
        comboInfo?.unlocked && !comboInfo.allActive
          ? comboInfo.usableIds.length > 0
            ? `<button type="button" class="friggi-combo-btn" data-action="friggi-combo">⚡ Usa insieme (${comboInfo.usableIds.map((id) => comboIcons[id]).join(' + ')}) <span>Bonus Friggitora Lv.3 · 1 click</span></button>`
            : `<button type="button" class="friggi-combo-btn empty" data-action="friggi-combo">⚡ Combo Friggitora Lv.3 (👃 + 📱 + 🔥) <span>Comprali al Negozio</span></button>`
          : '';

      // v5.71.0: Suggerimento della Friggitora (Lv.5)
      const friggiTipHtml = !menu.isSoniaVegan && this.gameState.canUseFriggitoraTip?.(this.activeMealId)
        ? `<button type="button" class="friggi-tip-btn" data-action="friggi-tip">👩‍🍳 Suggerimento della Friggitora <span>1 al giorno: 2 piatti, uno è giusto</span></button>`
        : '';
      const powerupsHtml = this.gameState.isGuideFirstDay?.() && !progress.resolved
        ? '<div class="morning-subcard">🧭 Oggi niente Power-Up: al primo giorno basta il tuo fiuto!</div>'
        : !progress.resolved && !menu.isSoniaVegan
        ? friggiComboHtml + friggiTipHtml + `
          <div class="powerup-strip">
            ${POWERUPS.map((pu) => {
              const count = this.gameState.inventory[pu.id] || 0;
              const isActive =
                (pu.id === 'sniff' && (progress.sniffUsed || progress.eliminatedIds.length > 0)) ||
                (pu.id === 'oil2x' && progress.activeOil2x) ||
                (pu.id === 'sofaShield' && progress.activeShield) ||
                (pu.id === 'whatsapp' && progress.hintRevealed);
              return `
                <button
                  type="button"
                  class="pu-chip ${isActive ? 'pu-active' : ''} ${count === 0 ? 'pu-empty' : ''}"
                  data-action="powerup"
                  data-id="${pu.id}"
                  title="${pu.description}"
                  ${isActive ? 'disabled' : ''}
                >
                  <span>${pu.icon}</span>
                  <span class="pu-name">${pu.shortDesc}</span>
                  <span class="pu-qty">${isActive ? 'USATO ✓' : `x${count}`}</span>
                </button>
              `;
            }).join('')}
          </div>
        `
        : '';

      const dishesHtml = menu.candidates
        .map((dish) => {
          const alreadyEaten = isAlreadyEatenDish(dish);
          const isEliminated = progress.eliminatedIds.includes(dish.id) || alreadyEaten;
          const isSelected = !progress.resolved && this.selectedDishIds.includes(dish.id);
          const isWinner =
            progress.resolved &&
            (progress.surprisePizza || progress.matuffi || progress.questLuck || progress.soniaVegan ? dish.id === progress.pickedId : dish.id === menu.winnerId);
          const isPicked =
            progress.resolved &&
            (Array.isArray(progress.pickedIds)
              ? progress.pickedIds.includes(dish.id)
              : dish.id === progress.pickedId);

          let cls = 'dish-card';
          if (isEliminated) cls += ' eliminated';
          if (isSelected) cls += ' selected';
          if (isWinner) cls += ' winner';
          if (isPicked && !isWinner) cls += ' wrong-pick';
          const isTipped = !progress.resolved && Array.isArray(progress.friggiTip) && progress.friggiTip.includes(dish.id);
          if (isTipped) cls += ' friggi-tip';

          const sigBadge = dish.isSignature ? `<span class="signature-pill">★ Classico</span>` : '';

          return `
            <button
              type="button"
              class="${cls}"
              data-action="pick"
              data-dish="${dish.id}"
              ${progress.resolved || isEliminated ? 'disabled' : ''}
            >
              <div class="dish-main">
                <span class="dish-icon">${dish.icon}</span>
                <div class="dish-info">
                  <div class="dish-name">${dish.name} ${sigBadge}</div>
                  <div class="dish-meta">
                    ${isTipped ? '👩‍🍳 Suggerito · ' : ''}${dish.tag}${alreadyEaten ? ' · 🍽️ Già mangiato oggi' : isEliminated ? ' · Scartato' : ''}${isWinner ? ' · PIATTO DEL GIORNO!' : ''}${isPicked && !isWinner ? ' · Tua scelta' : ''}
                  </div>
                </div>
              </div>
              <div class="dish-odds">${dish.odds.toFixed(1)}x</div>
            </button>
          `;
        })
        .join('');

      let footerHtml = '';
      const sleepy = this.gameState.isSleepyTime();
      if (!progress.resolved && sleepy) {
        const canNight = this.gameState.canPullAllNighter();
        footerHtml = `
          <div class="result-banner loss">
            <div class="result-title">😴 Sono le ${this.gameState.clockText}! Il Berò ha sonno</div>
            <div class="result-quote">${canNight ? 'Sono le 02:00: puoi andare a dormire oppure fare Nottata fino alle 05:00...' : `Cucina chiusa per oggi: vai a dormire per iniziare il Giorno ${this.gameState.dayNumber + 1}!`}</div>
          </div>
          ${canNight ? `<button type="button" class="btn-primary" data-action="allnighter">🦉 Fai Nottata (⏱️ +3h → fino alle 05:00!)</button>` : ''}
          <button type="button" class="${canNight ? 'btn-secondary' : 'btn-primary'}" data-action="sleep">🌙 Vai a Dormire → Giorno ${this.gameState.dayNumber + 1}</button>
        `;
      } else if (!progress.resolved) {
        const presets = this.gameState.getMealBetPresets();
        const maxMealBet = this.gameState.getMaxMealBet();
        const minPreset = presets[0];
        const allowanceThreshold = Math.max(20, Math.round(minPreset * 0.4));
        const presetsHtml = presets
          .map((amount) => {
            const active = validStake === amount ? 'active' : '';
            const disabled = this.gameState.money < amount ? 'disabled' : '';
            return `<button type="button" class="stake-btn ${active}" data-action="stake" data-amount="${amount}" ${disabled}>${formatNum(amount)} €</button>`;
          })
          .join('');

        const allInFallbackHtml =
          this.gameState.money > 0 && this.gameState.money < minPreset
            ? `<button type="button" class="stake-btn ${validStake === this.gameState.money ? 'active' : ''}" data-action="stake" data-amount="allin">ALL-IN (${formatNum(this.gameState.money)} €)</button>`
            : '';

        const canBet = Boolean(selectedDish) && validStake > 0;
        const prestigeMult = this.gameState.getPrestigeEconomyMultiplier();
        const prestigeTag =
          prestigeMult > 1 ? ` · ⭐×${Number.isInteger(prestigeMult) ? prestigeMult : prestigeMult.toFixed(1)}` : '';
        footerHtml = `
          <div class="stake-section">
            <div class="stake-header">
              <span>Puntata: <strong>${formatNum(validStake)} €</strong> (Max ${formatNum(maxMealBet)}€${prestigeTag})</span>
              <span class="potential-win">
                ${selectedDish ? `Vincita: <strong>+${formatNum(potentialWin)} €</strong>${selectedDishes.length >= 2 ? ' (2 scelte · ÷2)' : maxPicks > 1 ? ' (1/2 piatti)' : ''}` : maxPicks > 1 ? 'Scegli fino a 2 piatti 🍽️' : 'Scegli un piatto'}
              </span>
            </div>
            <div class="stake-row">
              ${presetsHtml}
              ${allInFallbackHtml}
            </div>
            ${
              this.gameState.money < allowanceThreshold
                ? `<button type="button" class="btn-secondary" data-action="allowance">💸 Paghetta della Mamma (+${formatNum(minPreset)} €)</button>`
                : ''
            }
            <button type="button" class="btn-primary" data-action="confirm" ${canBet ? '' : 'disabled'}>
              🔔 Scommetti (⏱️ +${this.activeMealId === 'merenda' ? 10 : 15}m) e Chiedi a Berò!
            </button>
          </div>
        `;
      } else {
        const nextUnresolved = MEAL_SLOTS.find((s) => !this.gameState.mealProgress[s.id].resolved);
        const resultTone = progress.won ? 'win' : progress.refunded ? 'info' : 'loss';
        const isPizzaSurprise = Boolean(progress.surprisePizza);
        const isMatuffi = Boolean(progress.matuffi);
        const isVeggieDebuff = Boolean(progress.veggieDebuff);

        const resultHeading = progress.soniaVegan
          ? `🥦 La Sonia approva! Hai vinto +${formatNum(progress.payout)} €`
          : isMatuffi
          ? `🙅 La Friggitora ha fatto i Matuffi… NAGATE! Vella robaccia li te la mangi te!`
          : isPizzaSurprise
          ? `🍕 SORPRESA! Stasera la Friggitora ha cambiato i piani e ha ordinato la Pizza!!`
          : progress.won
            ? `🎉 PRESO! Hai vinto +${formatNum(progress.payout)} €`
            : progress.refunded
              ? `🛋️ Polizza Divano: rimborsati ${formatNum(progress.payout)} €`
              : this.gameState.isMomAway()
                ? MOM_AWAY_MISS[(this.gameState.dayNumber + MEAL_SLOTS.findIndex((m) => m.id === this.activeMealId)) % MOM_AWAY_MISS.length]
                : `😅 La Friggitora ha cucinato altro!`;

        const quoteText = isPizzaSurprise
          ? `Pizza da asporto pagata dalla Friggitora! Boost <strong>+10%</strong> oggi e vinci <strong>+${formatNum(progress.payout)} €</strong> come se avessi indovinato!`
          : this.lastResult?.mealId === this.activeMealId
            ? this.lastResult.quote
            : isMatuffi
              ? (() => {
                  const d = menu.candidates.find((c) => c.id === progress.pickedId);
                  return `Niente Matuffi: ti sei fatto ${d ? `${d.icon} ${d.name}` : 'da mangiare'} e vinci <strong>+${formatNum(progress.payout)} €</strong> come se avessi indovinato!`;
                })()
              : progress.guideLuck
                ? (() => {
                    const d = menu.candidates.find((c) => c.id === progress.pickedId);
                    return `Piatto servito: ${d ? `${d.icon} ${d.name}` : 'il tuo piatto'}`;
                  })()
              : progress.questLuck
                ? (() => {
                    const d = menu.candidates.find((c) => c.id === progress.pickedId);
                    return `👩‍🍳 La Friggitora ha cambiato idea: ${d ? `${d.icon} ${d.name}` : 'il tuo piatto'}!`;
                  })()
                : `Piatto servito: ${menu.winner.icon} ${menu.winner.name}`;

        const pizzaPopupHtml = isPizzaSurprise
          ? `
            <div class="pizza-surprise-card">
              <div class="pizza-surprise-anim" aria-hidden="true">
                <span class="pizza-box-bounce">🍕</span>
                <span class="pizza-sparkle s1">✨</span>
                <span class="pizza-sparkle s2">🎉</span>
              </div>
              <div class="pizza-surprise-title">${resultHeading}</div>
              <div class="pizza-surprise-sub">${quoteText}</div>
              ${
                this.lastResult?.tripleteBonus
                  ? `<div class="result-triplete">🏆 TRIPLETE DELLA MAMMA! +${formatNum(this.lastResult.tripleteBonus)} € extra!</div>`
                  : ''
              }
            </div>
          `
          : `
            <div class="result-banner ${resultTone}">
              <div class="result-title">${resultHeading}</div>
              <div class="result-quote">${quoteText}</div>
              ${
                this.lastResult?.tripleteBonus
                  ? `<div class="result-triplete">🏆 TRIPLETE DELLA MAMMA! +${formatNum(this.lastResult.tripleteBonus)} € extra!</div>`
                  : ''
              }
            </div>
          `;

        const veggieQuote =
          this.lastResult?.mealId === this.activeMealId && this.lastResult.veggieQuote
            ? this.lastResult.veggieQuote
            : 'Berò spinge via la scodella con due dita: "Ma le verdure no... i finocchini un c’erano?!"';

        const veggieIckHtml = isVeggieDebuff
          ? `
            <div class="veggie-ick-card">
              <div class="veggie-ick-stage" aria-hidden="true">
                <span class="veggie-face">🤢</span>
                <span class="veggie-hand">🫱</span>
                <span class="veggie-bowl-wrap">
                  <span class="veggie-steam">♨️</span>
                  <span class="veggie-bowl">🥣</span>
                </span>
              </div>
              <div class="veggie-ick-body">
                <div class="veggie-ick-head">
                  <strong>😖 BERÒ NON È PER NIENTE INVOGLIATO!</strong>
                  <span class="veggie-debuff-pill">-5% Morale Oggi</span>
                </div>
                <div class="veggie-ick-quote">${veggieQuote}</div>
              </div>
            </div>
          `
          : '';

        footerHtml = `
          ${pizzaPopupHtml}
          ${veggieIckHtml}
          <div class="result-actions">
            ${
              nextUnresolved
                ? `<button type="button" class="btn-primary" data-action="tab" data-meal="${nextUnresolved.id}">Passa a ${nextUnresolved.icon} ${nextUnresolved.label} →</button>`
                : sleepy
                  ? `<button type="button" class="btn-primary" data-action="sleep">🌙 Vai a dormire → Giorno ${this.gameState.dayNumber + 1}</button>`
                  : `<button type="button" class="btn-primary" data-action="close">🚶 Continua la Serata</button>`
            }
            <button type="button" class="btn-secondary" data-action="shop">🛋️ Vai al Negozio del Berò</button>
          </div>
        `;
      }

      if (momAway && !progress.resolved && this.momAwayMode === 'takeaway') {
        const sleepy = this.gameState.isSleepyTime();
        const takeawayListHtml = sleepy
          ? `
            <div class="result-banner loss">
              <div class="result-title">😴 Sono le ${this.gameState.clockText}! I rider hanno chiuso</div>
              <div class="result-quote">Troppo tardi per ordinare: vai a dormire!</div>
            </div>
            <button type="button" class="btn-primary" data-action="sleep">🌙 Vai a Dormire → Giorno ${this.gameState.dayNumber + 1}</button>
          `
          : `
            <div class="shop-list">
              ${TAKEAWAY_DISHES.map((tk) => {
                const alreadyOrdered = eatenTodayNames.has(String(tk.name).trim().toLowerCase());
                const tkPrice = this.gameState.getTakeawayPrice(tk);
                const canOrder = !alreadyOrdered && this.gameState.money >= tkPrice;
                return `
                  <div class="shop-item ${alreadyOrdered ? 'eliminated' : ''}">
                    <div class="shop-item-left">
                      <span class="shop-icon">${tk.icon}</span>
                      <div>
                        <div class="shop-item-title">${tk.name} <span class="shop-bonus">+${tk.bonusPct}%</span></div>
                        <div class="shop-item-desc">${alreadyOrdered ? '🍽️ Già mangiato oggi!' : tk.desc}</div>
                      </div>
                    </div>
                    <button type="button" class="shop-buy-btn trophy" data-action="order-takeaway" data-id="${tk.id}" ${canOrder ? '' : 'disabled'}>
                      ${alreadyOrdered ? 'Già preso' : `${formatNum(tkPrice)} €`}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          `;

        bodyContentHtml = `
          ${momAwayBannerHtml}
          ${takeawayListHtml}
        `;
      } else if (progress.resolved && progress.takeawayDish) {
        const nextUnresolved = MEAL_SLOTS.find((s) => !this.gameState.mealProgress[s.id].resolved);
        const wrong = Boolean(progress.takeawayDish.wrongOrder);
        bodyContentHtml = `
          ${momAwayBannerHtml}
          <div class="result-banner ${wrong ? 'loss' : 'win'}">
            <div class="result-title">
              ${
                wrong
                  ? `😤 Ordine Sbagliato! (${progress.takeawayDish.icon} ${progress.takeawayDish.name})`
                  : `🛵 Asporto Consegnato: ${progress.takeawayDish.icon} ${progress.takeawayDish.name}`
              }
            </div>
            <div class="result-quote">
              ${
                wrong
                  ? `${progress.takeawayDish.wrongDetail || 'Hanno sbagliato tutto!'} Te lo sei mangiato uguale, ma hai preso <strong>-15% sul morale giornaliero</strong>!`
                  : 'Niente cibo spazzatura stavolta! Morale carico per il resto della giornata.'
              }
            </div>
          </div>
          <div class="result-actions">
            ${
              nextUnresolved
                ? `<button type="button" class="btn-primary" data-action="tab" data-meal="${nextUnresolved.id}">Passa a ${nextUnresolved.icon} ${nextUnresolved.label} →</button>`
                : sleepy
                  ? `<button type="button" class="btn-primary" data-action="sleep">🌙 Vai a dormire → Giorno ${this.gameState.dayNumber + 1}</button>`
                  : `<button type="button" class="btn-primary" data-action="close">🚶 Continua la Serata</button>`
            }
            <button type="button" class="btn-secondary" data-action="shop">🛋️ Vai al Negozio del Berò</button>
          </div>
        `;
      } else {
        bodyContentHtml = `
          ${guideDishBannerHtml}
          ${!progress.resolved && !momAway && this.gameState.dejaLine?.('friggitora') ? `<div class="morning-subcard">👩‍🍳💭 ${this.gameState.dejaLine('friggitora')}</div>` : ''}
          ${momAwayBannerHtml}
          ${soniaBannerHtml}
          ${discordHintHtml}
          ${hintHtml}
          ${powerupsHtml}
          <div class="dish-list">${dishesHtml}</div>
          ${footerHtml}
        `;
      }
    }

    this.root.innerHTML = `
      <div class="modal-sheet" data-balance>
        <div class="modal-header">
          <div>
            <div class="modal-kicker">
              ${dayMenu.title} · ⏰ ${this.gameState.clockText}
            </div>
            <h2 class="modal-title">${slotMeta.icon} ${slotMeta.label} in Cucina</h2>
            <div class="modal-sub">
              ${[
                !progress.resolved && !momAway && !menu.isSoniaVegan
                  ? 'Indovina cosa cucinerà oggi la Friggitora per questo pasto!'
                  : '',
                passivePct > 0 ? `Bonus +${passivePct}%` : '',
                this.gameState.hasGroupRoundToday?.() ? '<strong>🍻 Giro: vincite ×2</strong>' : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="meal-tabs">${tabsHtml}</div>

        <div class="modal-body">
          ${bodyContentHtml}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const buttons = this.root.querySelectorAll('[data-action]');
    for (const btn of buttons) {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;

        if (action === 'close') {
          this.close();
          return;
        }

        if (action === 'tab') {
          this.activeMealId = btn.dataset.meal;
          this.selectedDishId = null;
          this.selectedDishIds = [];
          this.render();
          return;
        }

        if (action === 'call-sandro') {
          const res = this.gameState.callNpc('sandro');
          if (res?.ok) this.gameState.notify(`📞 Sandro: ${res.reply}`, res.coming ? 'win' : 'info');
          else if (res?.message) this.gameState.notify(res.message, 'error');
          this.render();
          return;
        }

        if (action === 'pay-sandro') {
          const res = this.gameState.paySandroRepair();
          if (!res?.ok && res?.message) this.gameState.notify(`🔧 Sandro: ${res.message}`, 'error');
          this.render();
          return;
        }

        if (action === 'away-mode') {
          this.momAwayMode = btn.dataset.mode === 'takeaway' ? 'takeaway' : 'junk';
          this.selectedDishId = null;
          this.selectedDishIds = [];
          this.render();
          return;
        }

        if (action === 'order-takeaway') {
          const res = this.gameState.orderTakeawayMeal(this.activeMealId, btn.dataset.id);
          if (!res.ok && res.message) {
            this.gameState.notify(res.message, 'error');
          }
          this.render();
          return;
        }

        if (action === 'pick') {
          const pickedId = btn.dataset.dish;
          const maxPicks = this.gameState.hasPatronTalent?.('double_palate') ? 2 : 1;
          if (maxPicks > 1) {
            if (this.selectedDishIds.includes(pickedId)) {
              this.selectedDishIds = this.selectedDishIds.filter((id) => id !== pickedId);
            } else if (this.selectedDishIds.length < maxPicks) {
              this.selectedDishIds = [...this.selectedDishIds, pickedId];
            } else {
              this.selectedDishIds = [this.selectedDishIds[1], pickedId];
            }
            this.selectedDishId = this.selectedDishIds[0] || null;
          } else {
            this.selectedDishId = pickedId;
            this.selectedDishIds = [pickedId];
          }
          this.render();
          return;
        }

        if (action === 'stake') {
          const val = btn.dataset.amount;
          const nextStake =
            val === 'allin'
              ? Math.min(this.gameState.money, this.gameState.getMaxMealBet())
              : Number.parseInt(val, 10);
          if (Number.isFinite(nextStake) && nextStake > 0) {
            this.stake = nextStake;
            if (val !== 'allin') {
              this.gameState.setLastMealStake(nextStake);
            }
          }
          this.render();
          return;
        }

        if (action === 'friggi-combo') {
          const info = this.gameState.getFriggitoraComboInfo?.(this.activeMealId);
          if (info?.unlocked && !info.allActive && info.usableIds.length === 0) {
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onOpenShop?.();
            return;
          }
          const res = this.gameState.useFriggitoraCombo?.(this.activeMealId);
          if (!res?.ok && res?.message) this.gameState.notify(res.message, 'info');
          this.render();
          return;
        }

        if (action === 'friggi-tip') {
          const res = this.gameState.useFriggitoraTip(this.activeMealId);
          if (!res.ok && res.message) this.gameState.notify(res.message, 'info');
          this.render();
          return;
        }

        if (action === 'powerup') {
          const puId = btn.dataset.id;
          const owned = this.gameState.inventory[puId] || 0;
          if (owned <= 0) {
            this.isOpen = false;
            this.root.classList.add('hidden');
            this.callbacks.onOpenShop?.();
            return;
          }
          const res = this.gameState.usePowerUpOnMeal(this.activeMealId, puId);
          if (!res.ok && res.message) {
            this.gameState.notify(res.message, 'info');
          }
          this.render();
          return;
        }

        if (action === 'confirm') {
          if (!this.selectedDishIds.length) return;
          const res = this.gameState.placeMealBet(
            this.activeMealId,
            this.selectedDishIds.length > 1 ? this.selectedDishIds : this.selectedDishIds[0],
            this._getValidStake()
          );
          if (res.ok) {
            this.lastResult = { ...res, mealId: this.activeMealId };
          } else if (res.message) {
            this.gameState.notify(res.message, 'error');
          }
          this.render();
          return;
        }

        if (action === 'allowance') {
          this.gameState.refillEmergencyChips();
          this.stake = this._resolveInitialStake();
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

        if (action === 'shop') {
          this.isOpen = false;
          this.root.classList.add('hidden');
          this.callbacks.onOpenShop?.();
        }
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

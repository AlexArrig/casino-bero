import { JEEP_PAINTS, JEEP_STICKERS } from '../game/AchievementsCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { JEEP_AVENGER, LIBERTY_150S } from '../game/ShopCatalog.js';
import {
  JEEP_CARWASH_PRICE,
  JEEP_PREMIUM_PAINTS,
  JEEP_TUNING_PARTS,
  LIBERTY_PAINTS,
  LIBERTY_TUNING_PARTS,
  LIBERTY_SLICK,
} from '../game/MoneySinkCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export class GarageModal {
  /**
   * Garage del Berò in stile Armadio (v5.80.1):
   * anteprima animata live del veicolo a sinistra + schede contestuali a destra
   * (Veicoli → condiziona Vernici, Tuning, Adesivo, Officina).
   *
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onOpenShop?: () => void, onOpenVersilia?: (tab: string) => void, onOpenMaffucci?: () => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.selectedVehicle = 'jeep'; // 'jeep' | 'scooter'
    this.activeTab = 'vehicles'; // 'vehicles' | 'paints' | 'tuning' | 'sticker' | 'service'
    this._animRaf = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(prefer = null) {
    const gs = this.gameState;
    if (prefer === 'scooter' && gs.scooterOwned) {
      this.selectedVehicle = 'scooter';
      this.activeTab = 'vehicles';
    } else if (gs.jeep?.owned) {
      this.selectedVehicle = 'jeep';
      this.activeTab = gs.isJeepAtMechanic?.() ? 'service' : 'vehicles';
    } else if (gs.scooterOwned) {
      this.selectedVehicle = 'scooter';
      this.activeTab = 'vehicles';
    } else {
      this.selectedVehicle = 'jeep';
      this.activeTab = 'vehicles';
    }
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render(false);
    this._startPreviewLoop();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stopPreviewLoop();
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _startPreviewLoop() {
    this._stopPreviewLoop();
    const tick = (ts) => {
      if (!this.isOpen) return;
      this._drawPreview(ts * 0.001);
      this._animRaf = requestAnimationFrame(tick);
    };
    this._animRaf = requestAnimationFrame(tick);
  }

  _stopPreviewLoop() {
    if (this._animRaf) {
      cancelAnimationFrame(this._animRaf);
      this._animRaf = null;
    }
  }

  _getTabsForVehicle() {
    const gs = this.gameState;
    if (this.selectedVehicle === 'scooter') {
      // v5.87.0: il Liberty è tunabile
      if (!gs.scooterOwned) return [{ id: 'vehicles', icon: '🚗', label: 'Veicoli' }];
      return [
        { id: 'vehicles', icon: '🚗', label: 'Veicoli' },
        { id: 'paints', icon: '🎨', label: 'Vernici' },
        { id: 'tuning', icon: '🔧', label: 'Tuning' },
        { id: 'service', icon: '🗺️', label: 'Stato' },
      ];
    }
    const ownsJeep = Boolean(gs.jeep?.owned);
    const atMech = ownsJeep && Boolean(gs.isJeepAtMechanic?.());
    if (!ownsJeep) {
      return [{ id: 'vehicles', icon: '🚗', label: 'Veicoli' }];
    }
    if (atMech) {
      return [
        { id: 'vehicles', icon: '🚗', label: 'Veicoli' },
        { id: 'service', icon: '🔧', label: 'Officina' },
      ];
    }
    return [
      { id: 'vehicles', icon: '🚗', label: 'Veicoli' },
      { id: 'paints', icon: '🎨', label: 'Vernici' },
      { id: 'tuning', icon: '🔧', label: 'Tuning' },
      { id: 'sticker', icon: '🏷️', label: 'Adesivo' },
      { id: 'service', icon: '🧼', label: 'Officina' },
    ];
  }

  _drawPreview(t) {
    const canvas = this.root?.querySelector('[data-ref="garagePreview"]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = 240;
    const h = 186;
    const shown = canvas.getBoundingClientRect().width || w;
    const scale = Math.max(1, Math.min(5, Math.round(((shown * (window.devicePixelRatio || 1)) / w) * 4) / 4));
    if (canvas.width !== Math.round(w * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const gs = this.gameState;
    const cx = w / 2;

    // Sfondo garage studio
    const bg = ctx.createRadialGradient(cx, h * 0.45, 16, cx, h * 0.55, w * 0.65);
    bg.addColorStop(0, '#27223a');
    bg.addColorStop(1, '#0d0a16');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Pavimento garage + strisce gialle
    ctx.fillStyle = '#191c26';
    ctx.fillRect(0, 134, w, h - 134);
    ctx.strokeStyle = 'rgba(244, 196, 48, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(14, 146);
    ctx.lineTo(w - 14, 146);
    ctx.stroke();

    if (this.selectedVehicle === 'scooter') {
      this._drawScooterPreview(ctx, cx, t, Boolean(gs.scooterOwned), gs.scooterMods);
    } else {
      this._drawJeepPreview(ctx, cx, t, gs);
    }
  }

  _drawScooterPreview(ctx, cx, t, owned, mods = null) {
    const paint = (LIBERTY_PAINTS.find((p) => p.id === mods?.paint) || LIBERTY_PAINTS[0]).hex;
    const parts = mods?.parts || [];
    const slick = Boolean(mods?.slick);
    const bob = Math.sin(t * 2.2) * 1.5;
    ctx.save();
    ctx.translate(cx, 114 + bob);
    if (!owned) ctx.globalAlpha = 0.42;

    // Ombra
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 26, 56, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // v5.87.0: neon sotto la pedana
    if (parts.includes('sc_neon')) {
      ctx.fillStyle = `hsla(${(t * 90) % 360}, 100%, 60%, 0.55)`;
      ctx.beginPath();
      ctx.ellipse(0, 22, 48, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Ruote Liberty 150S (Slick: più spesse, con la riga gialla)
    for (const wx of [-40, 42]) {
      ctx.fillStyle = '#11131a';
      ctx.beginPath();
      ctx.arc(wx, 12, slick ? 17.5 : 16, 0, Math.PI * 2);
      ctx.fill();
      if (slick) {
        ctx.strokeStyle = '#ef4444'; // v5.107.0: riga rossa delle Slick soft
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(wx, 12, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(wx, 12, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.arc(wx, 12, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pedana + scocca grigia sportiva + fascia rossa
    ctx.fillStyle = '#1e2430';
    ctx.fillRect(-34, 4, 68, 7);
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.roundRect(-48, -14, 52, 20, 8);
    ctx.fill();
    if (parts.includes('sc_exhaust')) {
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.roundRect(-62, 4, 30, 7, 3);
      ctx.fill();
    }
    if (parts.includes('sc_topcase')) {
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.roundRect(-58, -40, 22, 18, 4);
      ctx.fill();
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-58, -42, 22, 4);
    }
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-44, -6, 44, 5);

    // Sella nera
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-44, -22, 42, 10, 5);
    ctx.fill();

    // Scudo anteriore + manubrio + faro LED acceso
    ctx.fillStyle = paint;
    ctx.beginPath();
    ctx.moveTo(22, 6);
    ctx.lineTo(36, -34);
    ctx.lineTo(46, -32);
    ctx.lineTo(38, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.fillRect(30, -40, 18, 7);
    if (parts.includes('sc_windshield')) {
      ctx.fillStyle = 'rgba(31, 41, 55, 0.6)';
      ctx.beginPath();
      ctx.moveTo(34, -40);
      ctx.lineTo(40, -64);
      ctx.lineTo(50, -62);
      ctx.lineTo(46, -40);
      ctx.closePath();
      ctx.fill();
    }
    const glow = 0.75 + Math.sin(t * 4) * 0.25;
    ctx.fillStyle = `rgba(255, 248, 210, ${glow})`;
    ctx.beginPath();
    ctx.arc(47, -36, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    if (!owned) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(cx - 58, 62, 116, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔒 DA COMPRARE', cx, 80);
    }
  }

  _drawJeepPreview(ctx, cx, t, gs) {
    const jeep = gs.jeep;
    const owned = Boolean(jeep?.owned);
    const atMech = owned && Boolean(gs.isJeepAtMechanic?.());
    const bodyCol = jeep?.colorHex || '#c5b6a3';
    const roofCol = jeep?.roofHex || '#16161d';
    const hasGoldWheels = owned && gs.hasJeepTuning('wheels_gold');
    const hasSpoiler = owned && gs.hasJeepTuning('spoiler');
    const hasNeon = owned && gs.hasJeepTuning('neon_under');
    const hasAudio = owned && gs.hasJeepTuning('audio_rally');
    const hasTanga = owned && gs.hasJeepTuning('mirror_tanga');

    ctx.save();
    ctx.translate(cx, 108);
    if (!owned || atMech) ctx.globalAlpha = 0.45;

    // Neon sottoscocca RGB animato!
    if (hasNeon && !atMech) {
      const hue = (t * 85) % 360;
      ctx.save();
      ctx.shadowColor = `hsl(${hue}, 95%, 58%)`;
      ctx.shadowBlur = 18;
      ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.75)`;
      ctx.beginPath();
      ctx.ellipse(0, 27, 74, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(0, 28, 72, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Impianto Audio da Raduno sul tetto
    if (hasAudio) {
      ctx.fillStyle = '#181a24';
      ctx.fillRect(-34, -49, 44, 14);
      ctx.fillStyle = '#ffd147';
      for (const sx of [-24, -12, 0]) {
        ctx.beginPath();
        ctx.arc(sx, -42, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Spoiler carbonio sport
    if (hasSpoiler) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-74, -42, 22, 5);
      ctx.fillRect(-62, -37, 4, 9);
    }

    // Cabina + vetri + tetto bicolore
    ctx.fillStyle = '#1c2f42';
    ctx.beginPath();
    ctx.moveTo(-58, -10);
    ctx.lineTo(-42, -34);
    ctx.lineTo(24, -34);
    ctx.lineTo(44, -10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = roofCol;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    ctx.fillStyle = roofCol;
    ctx.beginPath();
    ctx.roundRect(-45, -37, 72, 7, 3);
    ctx.fill();

    // Scocca Jeep Avenger
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.roundRect(-72, -12, 146, 28, 8);
    ctx.fill();

    // Fascia paracolpi SUV nera bassa
    ctx.fillStyle = '#1b1d24';
    ctx.fillRect(-70, 9, 142, 8);

    // Faro anteriore DRL + faro posteriore rosso a X
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(64, -7, 10, 6);
    ctx.fillStyle = '#ff2a3c';
    ctx.fillRect(-73, -8, 8, 9);

    // Specchietto + mutande rosa dondolanti se montate
    ctx.fillStyle = '#101218';
    ctx.fillRect(26, -15, 9, 6);
    if (hasTanga) {
      ctx.save();
      ctx.translate(31, -9);
      ctx.rotate(Math.sin(t * 3.2) * 0.25);
      ctx.fillStyle = '#ff2e7a';
      ctx.beginPath();
      ctx.moveTo(-4, 2);
      ctx.lineTo(4, 2);
      ctx.lineTo(0, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 2 ruote con cerchi 5 petali (argento o oro 20")
    for (const wx of [-44, 46]) {
      ctx.fillStyle = '#15171c';
      ctx.beginPath();
      ctx.arc(wx, 14, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = hasGoldWheels ? '#ffd54f' : '#e2e8f0';
      ctx.beginPath();
      ctx.arc(wx, 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, 14, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Anteprima Adesivo Paraurti in bella vista in basso nel canvas!
    if (owned && !atMech) {
      const label = String(jeep?.sticker || 'VITA DA SOGNO').toUpperCase();
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx - 86, 152, 172, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '900 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`🏷️ ${label}`, cx, 164);
    } else if (atMech) {
      ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
      ctx.beginPath();
      ctx.roundRect(cx - 74, 60, 148, 30, 14);
      ctx.fill();
      ctx.fillStyle = '#fecaca';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`🔧 MECCANICO (${jeep.mechanicDaysLeft}g)`, cx, 79);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
      ctx.beginPath();
      ctx.roundRect(cx - 58, 60, 116, 28, 14);
      ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = '800 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('🔒 DA COMPRARE', cx, 78);
    }
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevList = preserveScroll ? this.root.querySelector('.wardrobe-list') : null;
    const savedScrollTop = prevList ? prevList.scrollTop : 0;

    const gs = this.gameState;
    const jeep = gs.jeep;
    const ownsJeep = Boolean(jeep?.owned);
    const ownsScooter = Boolean(gs.scooterOwned);
    const atMech = ownsJeep && Boolean(gs.isJeepAtMechanic?.());
    const remaining = ownsJeep ? gs.getJeepRemainingDebt() : 0;
    const jeepBill = gs.bills?.jeepDue || 0;

    const tabs = this._getTabsForVehicle();
    if (!tabs.some((t) => t.id === this.activeTab)) {
      this.activeTab = tabs[0].id;
    }

    const tabsHtml = tabs
      .map(
        (tab) => `
          <button type="button" class="stake-btn ${this.activeTab === tab.id ? 'active' : ''}" data-action="tab" data-tab="${tab.id}">
            ${tab.icon} ${tab.label}
          </button>
        `
      )
      .join('');

    let panelHtml = '';

    if (this.activeTab === 'vehicles') {
      const scooterCard = `
        <div class="shop-item ${this.selectedVehicle === 'scooter' ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">🛵</span>
            <div>
              <div class="shop-item-title">${escapeHtml(LIBERTY_150S.name)} ${ownsScooter ? '<span class="shop-owned">TUO ✓</span>' : '<span class="shop-bonus">NEGOZIO</span>'}</div>
              <div class="shop-item-desc">${ownsScooter ? 'Pronto per andare in Versilia, all’IP da Marika e al Maffucci.' : `Compralo al Negozio (${formatNum(gs.getScaledPrice(LIBERTY_150S.price))} €) per muoverti in Versilia.`}</div>
            </div>
          </div>
          <button type="button" class="shop-buy-btn ${this.selectedVehicle === 'scooter' ? '' : 'play'}" data-action="select-vehicle" data-vehicle="scooter" ${this.selectedVehicle === 'scooter' ? 'disabled' : ''}>
            ${this.selectedVehicle === 'scooter' ? 'Selezionato' : 'Seleziona'}
          </button>
        </div>
      `;

      const jeepStatus = !ownsJeep
        ? `Comprala al Negozio (${formatNum(gs.getScaledPrice(JEEP_AVENGER.cashPrice))} € cash o ${formatNum(gs.getScaledPrice(JEEP_AVENGER.financeTotal))} € a rate).`
        : atMech
          ? `🔧 Dal meccanico (${jeep.mechanicDaysLeft} ${jeep.mechanicDaysLeft === 1 ? 'giorno' : 'giorni'} rimasti).`
          : remaining > 0
            ? `Residuo rate: ${formatNum(remaining)} € · Adesivo: ${jeep.sticker}`
            : `100% Pagata ✓ · Adesivo: ${jeep.sticker}`;

      const jeepCard = `
        <div class="shop-item ${this.selectedVehicle === 'jeep' ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">🚙</span>
            <div>
              <div class="shop-item-title">Jeep Avenger ${ownsJeep ? (atMech ? '<span class="shop-bonus">🔧 OFFICINA</span>' : '<span class="shop-owned">TUA ✓</span>') : '<span class="shop-bonus">NEGOZIO</span>'}</div>
              <div class="shop-item-desc">${escapeHtml(jeepStatus)}</div>
            </div>
          </div>
          <button type="button" class="shop-buy-btn ${this.selectedVehicle === 'jeep' ? '' : 'play'}" data-action="select-vehicle" data-vehicle="jeep" ${this.selectedVehicle === 'jeep' ? 'disabled' : ''}>
            ${this.selectedVehicle === 'jeep' ? 'Selezionata' : 'Seleziona'}
          </button>
        </div>
      `;

      const actionHint =
        this.selectedVehicle === 'jeep' && !ownsJeep
          ? `<button type="button" class="btn-primary" data-action="shop">🛋️ Vai al Negozio per la Jeep Avenger</button>`
          : this.selectedVehicle === 'scooter' && !ownsScooter
            ? `<button type="button" class="btn-primary" data-action="shop">🛋️ Vai al Negozio per il Liberty 150S</button>`
            : this.selectedVehicle === 'jeep' && !atMech
              ? `<div class="morning-subcard">Usa le schede in alto (<strong>🎨 Vernici</strong>, <strong>🔧 Tuning</strong>, <strong>🏷️ Adesivo</strong>, <strong>🧼 Officina</strong>) per personalizzare la Jeep Avenger in tempo reale 3D!</div>`
              : '';

      panelHtml = `${jeepCard}${scooterCard}${actionHint}`;
    } else if (this.activeTab === 'paints' && this.selectedVehicle === 'jeep' && ownsJeep && !atMech) {
      const colorsHtml = JEEP_PAINTS.map(
        (p) => `
          <button
            type="button"
            class="paint-chip ${jeep.colorHex === p.hex && !jeep.paintId ? 'active' : ''}"
            data-action="color"
            data-hex="${p.hex}"
          >
            <span class="paint-dot" style="background:${p.hex}"></span>
            <span>${escapeHtml(p.name)}</span>
          </button>
        `
      ).join('');

      const premiumPaintsHtml = JEEP_PREMIUM_PAINTS.map((p) => {
        const owned = gs.hasJeepPremiumPaint(p.id);
        const active = jeep.paintId === p.id;
        const prestigeLocked = Boolean(p.requiresPrestige && !gs.hasPrestige(p.requiresPrestige));
        const ascLocked = Boolean(p.requiresAscension && !gs.hasAscension?.(p.requiresAscension));
        const capoLocked = Boolean(p.requiresCapoSeason && !gs.hasCapoSeasonDone?.(p.requiresCapoSeason));
        const calLocked = Boolean(p.requiresCalendar && !gs.hasDailyReward?.(p.requiresCalendar));
        const price = gs.getJeepPaintPrice(p.price);
        const canBuy = !prestigeLocked && !ascLocked && !capoLocked && !calLocked && (owned || gs.money >= price);
        const tag = calLocked
          ? '🔒 📅 Calendario'
          : capoLocked
            ? '🔒 👑 Capo'
            : ascLocked
              ? `🔒 🔱 ${toRoman(p.requiresAscension)}`
              : prestigeLocked
                ? `🔒 P${p.requiresPrestige}`
                : owned
                  ? '✓'
                  : price === 0
                    ? 'GRATIS'
                    : `${formatNum(price)}€`;
        return `
          <button
            type="button"
            class="paint-chip ${active ? 'active' : ''}"
            data-action="premium-paint"
            data-id="${p.id}"
            ${canBuy ? '' : 'disabled'}
          >
            <span class="paint-dot" style="background:${p.hex}"></span>
            <span>${escapeHtml(p.name)} · ${tag}</span>
          </button>
        `;
      }).join('');

      panelHtml = `
        <div class="shop-section-title">🎨 Colori Base (Gratis)</div>
        <div class="paint-grid">${colorsHtml}</div>
        <div class="shop-section-title">✨ Vernici VIP Metallizzate (3D)</div>
        <div class="paint-grid">${premiumPaintsHtml}</div>
        <div class="shop-section-title">🖤 Stile Tetto</div>
        <div class="jeep-actions">
          <button type="button" class="stake-btn ${jeep.roofHex === '#16161d' ? 'active' : ''}" data-action="roof" data-hex="#16161d">Bicolore Nero</button>
          <button type="button" class="stake-btn ${jeep.roofHex === jeep.colorHex ? 'active' : ''}" data-action="roof" data-hex="${jeep.colorHex}">Tetto in Tinta</button>
        </div>
      `;
    } else if (this.activeTab === 'paints' && this.selectedVehicle === 'scooter' && ownsScooter) {
      const m = gs.scooterMods;
      panelHtml = `
        <div class="morning-subcard">🎨 Scegli il colore del <strong>Liberty 150S</strong>: cambia subito anche in 3D nel Garage. Una vernice comprata resta tua.</div>
        ${LIBERTY_PAINTS.map((p) => {
          const owned = m.paints.includes(p.id);
          const on = m.paint === p.id;
          const price = gs.getTechPrice(p.price);
          return `
            <div class="shop-item ${on ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon" style="display:inline-block;width:26px;height:26px;border-radius:50%;background:${p.hex};border:2px solid rgba(255,255,255,0.5)"></span>
                <div><div class="shop-item-title">${escapeHtml(p.name)}</div></div>
              </div>
              ${
                on
                  ? '<span class="shop-badge-owned">IN USO ✓</span>'
                  : `<button type="button" class="shop-buy-btn ${owned ? 'play' : 'trophy'}" data-action="sc-paint" data-id="${p.id}" ${owned || gs.money >= price ? '' : 'disabled'}>${owned ? 'Metti' : `${formatNum(price)} €`}</button>`
              }
            </div>`;
        }).join('')}
      `;
    } else if (this.activeTab === 'tuning' && this.selectedVehicle === 'scooter' && ownsScooter) {
      const m = gs.scooterMods;
      const slickPrice = gs.getTechPrice(LIBERTY_SLICK.price);
      panelHtml = `
        <div class="shop-item ${m.slick ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${LIBERTY_SLICK.icon}</span>
            <div>
              <div class="shop-item-title">${LIBERTY_SLICK.name} ${m.slick ? '<span class="shop-owned">MONTATE</span>' : ''}</div>
              <div class="shop-item-desc">${escapeHtml(LIBERTY_SLICK.description)} ⚠️ Con le Slick è più facile fare un incidente andando a lavoro col motorino.</div>
            </div>
          </div>
          ${
            m.slickOwned
              ? `<button type="button" class="shop-buy-btn play" data-action="sc-slick" data-on="${m.slick ? '0' : '1'}">${m.slick ? '🛞 Rimetti stradali' : '🏁 Monta'}</button>`
              : `<button type="button" class="shop-buy-btn trophy" data-action="sc-slick" data-on="1" ${gs.money >= slickPrice ? '' : 'disabled'}>${formatNum(slickPrice)} €</button>`
          }
        </div>
        ${LIBERTY_TUNING_PARTS.map((part) => {
          const owned = gs.hasLibertyPart(part.id);
          const price = gs.getTechPrice(part.price);
          return `
            <div class="shop-item ${owned ? 'unlocked' : ''}">
              <div class="shop-item-left">
                <span class="shop-icon">${part.icon}</span>
                <div>
                  <div class="shop-item-title">${escapeHtml(part.name)}</div>
                  <div class="shop-item-desc">${escapeHtml(part.description)}</div>
                </div>
              </div>
              ${
                owned
                  ? '<span class="shop-badge-owned">MONTATO ✓</span>'
                  : `<button type="button" class="shop-buy-btn trophy" data-action="sc-part" data-id="${part.id}" ${gs.money >= price ? '' : 'disabled'}>${formatNum(price)} €</button>`
              }
            </div>`;
        }).join('')}
      `;
    } else if (this.activeTab === 'tuning' && this.selectedVehicle === 'jeep' && ownsJeep && !atMech) {
      panelHtml = JEEP_TUNING_PARTS.map((part) => {
        const owned = gs.hasJeepTuning(part.id);
        const scaledBase = gs.getScaledPrice(part.price);
        const price = gs.getTechPrice(part.price);
        const canBuy = !owned && gs.money >= price;
        return `
          <div class="shop-item ${owned ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${part.icon}</span>
              <div>
                <div class="shop-item-title">${escapeHtml(part.name)}${price < scaledBase ? ' <span class="shop-bonus">-30%!</span>' : ''}</div>
                <div class="shop-item-desc">${escapeHtml(part.description)}</div>
              </div>
            </div>
            ${
              owned
                ? `<span class="shop-badge-owned">MONTATO ✓</span>`
                : `<button type="button" class="shop-buy-btn trophy" data-action="buy-tuning" data-id="${part.id}" ${canBuy ? '' : 'disabled'}>${formatNum(price)} €</button>`
            }
          </div>
        `;
      }).join('');
    } else if (this.activeTab === 'sticker' && this.selectedVehicle === 'jeep' && ownsJeep && !atMech) {
      const stickersHtml = JEEP_STICKERS.map(
        (st) => `
          <button
            type="button"
            class="stake-btn ${jeep.sticker === st ? 'active' : ''}"
            data-action="sticker"
            data-val="${escapeHtml(st)}"
          >🏷️ ${escapeHtml(st)}</button>
        `
      ).join('');
      panelHtml = `
        <div class="morning-subcard">Scegli la scritta dell’adesivo: appare subito in 3D sia sul <strong>parabrezza</strong> che sul <strong>paraurti posteriore</strong> della tua Jeep Avenger!</div>
        <div class="sticker-grid">${stickersHtml}</div>
      `;
    } else if (this.activeTab === 'service') {
      if (this.selectedVehicle === 'scooter') {
        panelHtml = `
          <div class="morning-subcard">
            <strong>🛵 ${escapeHtml(LIBERTY_150S.name)}</strong><br/>
            ${ownsScooter ? 'Stato: <strong>Pronto in Garage ✓</strong> · Perfetto per l’IP di Marika, la Sala VIP e il viaggio al Maffucci.' : 'Non ancora acquistato.'}
          </div>
          ${ownsScooter ? `<div class="morning-subcard">🛞 Gomme: <strong>${gs.hasLibertySlick() ? '🏁 Slick (più veloce, più rischioso)' : 'Stradali'}</strong> · Vernice e pezzi dalle schede 🎨 Vernici e 🔧 Tuning.</div>` : ''}
        `;
      } else if (atMech) {
        panelHtml = `
          <div class="result-banner loss">
            <div class="result-title">⚠️ ${escapeHtml(jeep.mechanicReason || 'Guasto improvviso alla Jeep Avenger!')}</div>
            <div class="result-quote">
              La tua Jeep Avenger è sul ponte dal meccanico per ancora <strong>${jeep.mechanicDaysLeft} ${jeep.mechanicDaysLeft === 1 ? 'giorno' : 'giorni'}</strong>. Finché non rientra, i bonus Jeep (+15% e +${formatNum(gs.getScaledReward(30))} € serra) e il tuning 3D sono sospesi!
            </div>
          </div>
          <button type="button" class="btn-primary" data-action="versilia" data-tab="mechanic">🛠️ Vai in Officina a Contrattare (Dimezza i giorni!)</button>
          ${
            jeepBill > 0
              ? `<div class="shop-item bill-due">
                  <div class="shop-item-left">
                    <span class="shop-icon">🧾</span>
                    <div>
                      <div class="shop-item-title">Fattura Officina & Spese Jeep</div>
                      <div class="shop-item-desc">Salda ora per riavere subito il bonus appena torna.</div>
                    </div>
                  </div>
                  <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-jeep-bill" ${gs.money >= jeepBill ? '' : 'disabled'}>${formatNum(jeepBill)} €</button>
                </div>`
              : ''
          }
          ${
            remaining > 0
              ? `<button type="button" class="btn-secondary" data-action="pay-one" ${gs.money >= Math.min(jeep.dailyRate, remaining) ? '' : 'disabled'}>💵 Paga 1 rata anticipata (${formatNum(Math.min(jeep.dailyRate, remaining))} €)</button>`
              : ''
          }
          ${
            remaining > 0 && gs.hasMaffucciCard()
              ? `<button type="button" class="btn-secondary" data-action="maffucci-rate" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>💳 ${gs.canUseMaffucciCard() ? 'Carta del Maffucci: Paga rate a 0 €' : 'Carta del Maffucci — attendi qualche giorno'}</button>`
              : ''
          }
        `;
      } else {
        panelHtml = `
          ${
            jeepBill > 0
              ? `<div class="shop-item bill-due">
                  <div class="shop-item-left">
                    <span class="shop-icon">⚠️</span>
                    <div>
                      <div class="shop-item-title">Bollo & Tagliando Scaduto!</div>
                      <div class="shop-item-desc">Bonus Jeep (+15%) in pausa finché non paghi.</div>
                    </div>
                  </div>
                  <button type="button" class="btn-danger strong" style="width:auto" data-action="pay-jeep-bill" ${gs.money >= jeepBill ? '' : 'disabled'}>${formatNum(jeepBill)} €</button>
                </div>`
              : ''
          }
          <div class="shop-item ${gs.todayFlags.jeepWashedToday ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">🧼</span>
              <div>
                <div class="shop-item-title">Autolavaggio & Pieno VIP <span class="shop-bonus">+5% oggi</span></div>
                <div class="shop-item-desc">Jeep tirata a lucido e serbatoio pieno!${gs.hasMaffucciCard() ? ' (Anche con la Carta del Maffucci a 0 €)' : ''}</div>
              </div>
            </div>
            ${
              gs.todayFlags.jeepWashedToday
                ? `<span class="shop-badge-owned">LUCIDA ✓</span>`
                : `<div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                    <button type="button" class="shop-buy-btn" data-action="wash-jeep" ${gs.money >= gs.getScaledPrice(JEEP_CARWASH_PRICE) ? '' : 'disabled'}>${formatNum(gs.getScaledPrice(JEEP_CARWASH_PRICE))} €</button>
                    ${
                      gs.hasMaffucciCard()
                        ? `<button type="button" class="shop-buy-btn maffucci" data-action="maffucci-fuel" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>${gs.canUseMaffucciCard() ? '💳 0€' : '💳 Attendi'}</button>`
                        : ''
                    }
                  </div>`
            }
          </div>
          ${
            remaining > 0
              ? `<div class="shop-item">
                  <div class="shop-item-left">
                    <span class="shop-icon">💵</span>
                    <div>
                      <div class="shop-item-title">Finanziamento Jeep</div>
                      <div class="shop-item-desc">Residuo: <strong>${formatNum(remaining)} €</strong> (${formatNum(jeep.dailyRate)} €/giorno)</div>
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end">
                    <button type="button" class="shop-buy-btn" data-action="pay-one" ${gs.money >= Math.min(jeep.dailyRate, remaining) ? '' : 'disabled'}>1 rata (${formatNum(Math.min(jeep.dailyRate, remaining))} €)</button>
                    ${
                      gs.hasMaffucciCard()
                        ? `<button type="button" class="shop-buy-btn maffucci" data-action="maffucci-rate" ${gs.canUseMaffucciCard() ? '' : 'disabled'}>${gs.canUseMaffucciCard() ? '💳 0€' : '💳 Attendi'}</button>`
                        : ''
                    }
                  </div>
                </div>`
              : `<div class="morning-subcard">✅ Jeep Avenger 100% pagata!</div>`
          }
        `;
      }
    }

    const previewTitle = this.selectedVehicle === 'scooter' ? '🛵 Liberty 150S' : '🚙 Jeep Avenger';
    const previewMeta =
      this.selectedVehicle === 'scooter'
        ? ownsScooter
          ? 'In Garage · Pronto per la Versilia'
          : 'Non ancora acquistato'
        : !ownsJeep
          ? 'Non ancora acquistata'
          : atMech
            ? `Dal meccanico · ${jeep.mechanicDaysLeft}g rimasti`
            : remaining > 0
              ? `Rate residue: ${formatNum(remaining)} €`
              : '100% Pagata ✓';

    const canGoVersilia =
      (this.selectedVehicle === 'scooter' && ownsScooter) ||
      (this.selectedVehicle === 'jeep' && ownsJeep && !atMech);

    const quickActionsHtml = `
      <div class="garage-quick-actions">
        ${
          gs.isMaffucciArcOpen?.()
            ? `<button type="button" class="btn-primary maffucci-go-btn" data-action="maffucci-trip">🌱 Vai al Maffucci</button>`
            : ''
        }
        ${
          canGoVersilia
            ? `<button type="button" class="btn-primary" data-action="versilia" data-tab="q8">🗺️ Esci in Versilia</button>`
            : atMech && this.selectedVehicle === 'jeep'
              ? `<button type="button" class="btn-primary" data-action="versilia" data-tab="mechanic">🛠️ Contratta in Officina</button>`
              : `<button type="button" class="btn-secondary" data-action="shop">🛋️ Vai in Concessionaria</button>`
        }
      </div>
    `;

    this.root.innerHTML = `
      <div class="modal-sheet wardrobe-sheet garage-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Parcheggio Esterno · Personalizzazione 3D Live</div>
            <h2 class="modal-title">🚙 Garage del Berò</h2>
            <div class="modal-sub">
              Saldo: <strong>${formatNum(gs.money)} €</strong> · Veicolo: <strong>${previewTitle}</strong>
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          <div class="wardrobe-preview-card loadout">
            <canvas width="240" height="186" class="wardrobe-canvas" data-ref="garagePreview"></canvas>
            <div class="wardrobe-preview-info">
              <div class="wardrobe-preview-name">${previewTitle}</div>
              <div class="wardrobe-preview-meta">${previewMeta}</div>
              ${quickActionsHtml}
            </div>
          </div>

          <div class="wardrobe-side">
            <div class="wardrobe-tabs-grid garage-tabs-grid">${tabsHtml}</div>
            <div class="wardrobe-list">${panelHtml}</div>
          </div>
        </div>
      </div>
    `;

    this._drawPreview(performance.now() * 0.001);

    if (preserveScroll) {
      const nextList = this.root.querySelector('.wardrobe-list');
      if (nextList) nextList.scrollTop = savedScrollTop;
    }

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
          this.activeTab = btn.dataset.tab || 'vehicles';
          this.render(false);
          return;
        }
        if (action === 'select-vehicle') {
          this.selectedVehicle = btn.dataset.vehicle === 'scooter' ? 'scooter' : 'jeep';
          this.render(false);
          return;
        }
        if (action === 'maffucci-trip') {
          this.isOpen = false;
          this._stopPreviewLoop();
          this.root.classList.add('hidden');
          this.callbacks.onOpenMaffucci?.();
          return;
        }
        if (action === 'shop') {
          this.isOpen = false;
          this._stopPreviewLoop();
          this.root.classList.add('hidden');
          this.callbacks.onOpenShop?.();
          return;
        }
        if (action === 'versilia') {
          this.isOpen = false;
          this._stopPreviewLoop();
          this.root.classList.add('hidden');
          this.callbacks.onOpenVersilia?.(btn.dataset.tab || 'q8');
          return;
        }
        if (action === 'color') {
          this.gameState.customizeJeep({ colorHex: btn.dataset.hex });
          this.render(true);
          return;
        }
        if (action === 'premium-paint') {
          this.gameState.buyJeepPremiumPaint(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'sc-paint') {
          this.gameState.paintLiberty(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'sc-part') {
          this.gameState.buyLibertyPart(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'sc-slick') {
          this.gameState.setLibertySlick(btn.dataset.on === '1');
          this.render(true);
          return;
        }
        if (action === 'buy-tuning') {
          this.gameState.buyJeepTuning(btn.dataset.id);
          this.render(true);
          return;
        }
        if (action === 'wash-jeep') {
          this.gameState.washJeepToday();
          this.render(true);
          return;
        }
        if (action === 'pay-jeep-bill') {
          this.gameState.payBill('jeep');
          this.render(true);
          return;
        }
        if (action === 'roof') {
          this.gameState.customizeJeep({ roofHex: btn.dataset.hex });
          this.render(true);
          return;
        }
        if (action === 'sticker') {
          this.gameState.customizeJeep({ sticker: btn.dataset.val });
          this.render(true);
          return;
        }
        if (action === 'pay-one') {
          this.gameState.payJeepInstallmentNow(false);
          this.render(true);
          return;
        }
        if (action === 'maffucci-fuel') {
          this.gameState.useMaffucciCardForFuel('garage');
          this.render(true);
          return;
        }
        if (action === 'maffucci-rate') {
          this.gameState.useMaffucciCardForJeepRate();
          this.render(true);
        }
      });
    });
  }

  dispose() {
    this._stopPreviewLoop();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}

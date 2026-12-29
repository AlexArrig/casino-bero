import { RANKED_GAMES } from '../game/GameBalance.js';
import { WIN_TIER_INFO, streakLevel } from '../game/WinTiers.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

/**
 * Vincite a livelli e serie 🔥 (v5.63.0).
 *
 * Ascolta l'evento `winTier` di GameState (un evento per colpo) e disegna la festa sopra la scheda
 * del gioco aperto, senza bloccarla:
 * - Bella: la cifra vola al Saldo (che la conta in su, BalanceChip.js);
 * - Grande: bordo dorato e scritta con la cifra che sale;
 * - Enorme: la scheda trema, pioggia di monete;
 * - Leggendaria: schermata intera, si salta con un clic.
 * Con l'autoplay acceso o con le animazioni "Leggere" resta solo la cifra che vola (e il suono).
 * La fiammella della serie sta accanto a ogni Saldo (HUD e schede dei giochi).
 */

const EXTRA_NAMES = {
  meals: { icon: '🍝', name: 'Menù della Friggitora' },
  capoDice: { icon: '🎲', name: 'Dice del Re' },
  limbo: { icon: '📈', name: 'Limbo del Re' },
  keno: { icon: '🌱', name: 'Keno della Serra' },
  kingBank: { icon: '♠️', name: 'Banco del Re' },
  palletTower: { icon: '🚜', name: 'Torre di Bancali' },
  console: { icon: '🎮', name: 'Console' },
};

function gameInfo(category) {
  return EXTRA_NAMES[category] || RANKED_GAMES.find((g) => g.key === category) || { icon: '🎰', name: 'Casinò' };
}

function multText(mult) {
  if (!(mult > 0)) return '';
  const v = mult >= 10 ? Math.round(mult) : Math.round(mult * 10) / 10;
  return `×${String(v).replace('.', ',')}`;
}

const easeOut = (t) => 1 - (1 - t) ** 3;

/** Fa salire un numero dentro el da 0 a value in ms millisecondi. */
function countUp(el, value, ms) {
  const start = performance.now();
  const step = (now) => {
    if (!el.isConnected) return;
    const t = Math.min(1, (now - start) / ms);
    el.textContent = `+${formatNum(Math.round(value * easeOut(t)))} €`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function visibleSheet() {
  const sheets = [...document.querySelectorAll('.modal-backdrop:not(.hidden) .modal-sheet')].filter(
    (s) => s.offsetParent !== null && s.getBoundingClientRect().width > 0
  );
  return sheets[sheets.length - 1] || null;
}

function targetChip(sheet) {
  const el = sheet?.querySelector('.game-balance-chip .gb-value') || document.querySelector('.chips-card [data-ref="chips"]');
  return el && el.getBoundingClientRect().width > 0 ? el : null;
}

function vibrate(pattern) {
  try {
    if (window.matchMedia?.('(pointer: coarse)').matches) navigator.vibrate?.(pattern);
  } catch {
    // niente vibrazione
  }
}

// --- 🪙 Pioggia di monete ------------------------------------------------------
// Stili della pioggia (premi del 📅 Calendario, v5.64.0): emoji al posto delle monete.
const RAIN_EMOJI = { potato: ['🍟', '🥔'], pizza: ['🍕'], flower: ['🌸', '🌼', '🌺', '🌷'] };
let styleOf = () => ({ rain: 'coins', flame: 'classic', frame: 'none' });

// v5.77.1: sprite offscreen 64×64 in cache (niente fillText/createRadialGradient nel loop a 60 FPS).
const SPRITE_SIZE = 64;
const spriteCache = new Map();

function getEmojiSprite(emoji) {
  let cv = spriteCache.get(emoji);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = SPRITE_SIZE;
  cv.height = SPRITE_SIZE;
  const g = cv.getContext('2d');
  g.font = '46px system-ui, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(emoji, SPRITE_SIZE / 2, SPRITE_SIZE / 2 + 2);
  spriteCache.set(emoji, cv);
  return cv;
}

function getCoinSprite(withEuro) {
  const key = withEuro ? '__coin_euro__' : '__coin_blank__';
  let cv = spriteCache.get(key);
  if (cv) return cv;
  cv = document.createElement('canvas');
  cv.width = SPRITE_SIZE;
  cv.height = SPRITE_SIZE;
  const g = cv.getContext('2d');
  const cx = SPRITE_SIZE / 2;
  const r = 26;
  const grad = g.createRadialGradient(cx - r * 0.3, cx - r * 0.3, 2, cx, cx, r);
  grad.addColorStop(0, '#fff7c2');
  grad.addColorStop(0.45, '#facc15');
  grad.addColorStop(1, '#a16207');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cx, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(120, 70, 0, 0.6)';
  g.lineWidth = 3;
  g.stroke();
  if (withEuro) {
    g.fillStyle = 'rgba(120, 70, 0, 0.78)';
    g.font = 'bold 30px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('€', cx, cx + 2);
  }
  spriteCache.set(key, cv);
  return cv;
}

let activeRain = null;

function coinRain(count, ms) {
  if (activeRain) {
    cancelAnimationFrame(activeRain.raf);
    activeRain.cv.remove();
    activeRain = null;
  }
  const emojis = RAIN_EMOJI[styleOf().rain] || null;
  const emojiSprites = emojis ? emojis.map(getEmojiSprite) : null;
  const coinFront = emojiSprites ? null : getCoinSprite(true);
  const coinBlank = emojiSprites ? null : getCoinSprite(false);

  const cv = document.createElement('canvas');
  cv.className = 'winfx-coins';
  const W = window.innerWidth;
  const H = window.innerHeight;
  cv.width = W;
  cv.height = H;
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  const coins = Array.from({ length: count }, () => {
    const r = 9 + Math.random() * 9;
    const size = Math.round(r * (emojiSprites ? 2.8 : 2.3));
    return {
      x: Math.random() * W,
      y: -40 - Math.random() * H * 0.6,
      vy: 260 + Math.random() * 320,
      vx: (Math.random() - 0.5) * 80,
      size,
      half: size * 0.5,
      spin: Math.random() * Math.PI * 2,
      vs: 5 + Math.random() * 7,
      sprite: emojiSprites ? emojiSprites[Math.floor(Math.random() * emojiSprites.length)] : null,
    };
  });

  const start = performance.now();
  let last = start;
  const state = { cv, raf: 0 };
  activeRain = state;

  const frame = (now) => {
    if (activeRain !== state) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const fade = Math.max(0, Math.min(1, (start + ms - now) / 500));
    ctx.globalAlpha = fade;
    let visibleOrAbove = false;
    for (let i = 0; i < coins.length; i += 1) {
      const c = coins[i];
      c.vy += 420 * dt;
      c.y += c.vy * dt;
      c.x += c.vx * dt;
      c.spin += c.vs * dt;
      if (c.y <= H + c.size) visibleOrAbove = true;
      if (c.y < -c.size || c.y > H + c.size || c.x < -c.size || c.x > W + c.size) continue;
      if (c.sprite) {
        const a = c.spin * 0.35;
        const cs = Math.cos(a);
        const sn = Math.sin(a);
        ctx.setTransform(cs, sn, -sn, cs, c.x, c.y);
        ctx.drawImage(c.sprite, -c.half, -c.half, c.size, c.size);
      } else {
        const sx = Math.max(0.15, Math.abs(Math.cos(c.spin)));
        ctx.setTransform(sx, 0, 0, 1, c.x, c.y);
        ctx.drawImage(sx > 0.45 ? coinFront : coinBlank, -c.half, -c.half, c.size, c.size);
      }
    }
    if (now - start < ms && visibleOrAbove) {
      state.raf = requestAnimationFrame(frame);
    } else {
      cv.remove();
      if (activeRain === state) activeRain = null;
    }
  };
  state.raf = requestAnimationFrame(frame);
}

// --- Effetti -------------------------------------------------------------------
function flyAmount(sheet, net) {
  const from = sheet ? sheet.getBoundingClientRect() : { left: window.innerWidth / 2 - 1, top: window.innerHeight / 2 - 1, width: 2, height: 2 };
  const chip = targetChip(sheet);
  const el = document.createElement('div');
  el.className = 'winfx-fly';
  el.textContent = `+${formatNum(net)} €`;
  document.body.appendChild(el);
  const x0 = from.left + from.width / 2;
  const y0 = from.top + from.height * 0.42;
  const to = chip ? chip.getBoundingClientRect() : { left: x0, top: y0 - 120, width: 0, height: 0 };
  const x1 = to.left + to.width / 2;
  const y1 = to.top + to.height / 2;
  el.style.left = `${x0}px`;
  el.style.top = `${y0}px`;
  const anim = el.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.6)', opacity: 0 },
      { transform: 'translate(-50%, -80%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: `translate(calc(-50% + ${x1 - x0}px), calc(-50% + ${y1 - y0}px)) scale(0.55)`, opacity: 0.2 },
    ],
    { duration: 950, easing: 'cubic-bezier(.3,.7,.4,1)' }
  );
  anim.onfinish = () => el.remove();
}

function banner(sheet, tier, ev) {
  const info = WIN_TIER_INFO[tier];
  const g = gameInfo(ev.category);
  const rect = sheet ? sheet.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
  const el = document.createElement('div');
  el.className = `winfx-banner winfx-${tier}`;
  // v5.74.1: in alto, sopra l'intestazione del gioco, lontano da puntate e pulsanti
  // (e comunque pointer-events: none, i clic passano sotto).
  el.style.left = `${rect.left + rect.width / 2}px`;
  el.style.top = `${Math.max(8, rect.top + 6)}px`;
  el.innerHTML = `<div class="winfx-b-title">${info.icon} ${info.label}</div>
    <div class="winfx-b-amount">+0 €</div>
    <div class="winfx-b-sub">${g.icon} ${g.name} · ${multText(ev.mult)}</div>`;
  document.body.appendChild(el);
  countUp(el.querySelector('.winfx-b-amount'), ev.net, tier === 'huge' ? 1500 : 900);
  const life = tier === 'huge' ? 3000 : 1700;
  setTimeout(() => el.classList.add('out'), life - 350);
  setTimeout(() => el.remove(), life);
}

function pulseSheet(sheet, cls, ms) {
  if (!sheet) return;
  sheet.classList.remove(cls);
  void sheet.offsetWidth;
  sheet.classList.add(cls);
  setTimeout(() => sheet.classList.remove(cls), ms);
}

let legendEl = null;
function legendScreen(ev, short) {
  legendEl?.remove();
  const g = gameInfo(ev.category);
  const el = document.createElement('div');
  el.className = 'winfx-legend';
  el.innerHTML = `
    <div class="winfx-rays"></div>
    <div class="winfx-l-box">
      <div class="winfx-l-crown">👑</div>
      <div class="winfx-l-title">LEGGENDARIA!</div>
      <div class="winfx-l-game">${g.icon} ${g.name} · ${multText(ev.mult)}</div>
      <div class="winfx-l-amount">+0 €</div>
      <div class="winfx-l-mom">👩‍🍳🎉</div>
      <div class="winfx-l-skip">Tocca per continuare</div>
    </div>`;
  document.body.appendChild(el);
  legendEl = el;
  countUp(el.querySelector('.winfx-l-amount'), ev.net, short ? 1200 : 2400);
  const close = () => {
    if (!el.isConnected) return;
    el.classList.add('out');
    setTimeout(() => el.remove(), 350);
    if (legendEl === el) legendEl = null;
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    close();
  });
  setTimeout(close, short ? 1800 : 3500);
}

// --- 🔥 Fiammella della serie ----------------------------------------------------
let currentStreak = 0;
function flameHosts() {
  return [...document.querySelectorAll('.game-balance-chip, .chips-card')];
}

function renderFlames({ bump = false, out = false } = {}) {
  const lvl = streakLevel(currentStreak);
  const st = styleOf();
  // Cornice del Saldo (premio del Calendario)
  document.querySelectorAll('.game-balance-chip').forEach((chip) => {
    chip.classList.toggle('gb-frame-gold', st.frame === 'gold');
    chip.classList.toggle('gb-frame-neon', st.frame === 'neon');
  });
  for (const host of flameHosts()) {
    let f = host.querySelector(':scope > .winfx-flame');
    if (out && f) {
      f.classList.add('out');
      const dead = f;
      setTimeout(() => dead.remove(), 700);
      continue;
    }
    if (!lvl) {
      if (f && !f.classList.contains('out')) f.remove();
      continue;
    }
    if (!f) {
      f = document.createElement('span');
      f.className = 'winfx-flame';
      f.title = 'Serie di vittorie di fila';
      host.appendChild(f);
    }
    f.className = `winfx-flame lvl-${lvl}${st.flame && st.flame !== 'classic' ? ` skin-${st.flame}` : ''}`;
    const text = `🔥${currentStreak}`;
    if (f.textContent !== text) f.textContent = text;
    if (bump) {
      f.classList.remove('bump');
      void f.offsetWidth;
      f.classList.add('bump');
    }
  }
}

export function installWinFx(gameState, settingsManager, isAutoRunning = () => false) {
  currentStreak = gameState.getWinStreak?.() || 0;
  styleOf = () => gameState.getDailyStyle?.() || { rain: 'coins', flame: 'classic', frame: 'none' };
  gameState.on?.('stateChange', () => renderFlames());
  let pending = false;
  const mo = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      // Nuove schede con il Saldo: ci rimette la fiammella.
      const st = styleOf();
      const needFrame = st.frame !== 'none' && [...document.querySelectorAll('.game-balance-chip')].some((c) => !c.classList.contains(`gb-frame-${st.frame}`));
      if (needFrame || (streakLevel(currentStreak) && flameHosts().some((h) => !h.querySelector(':scope > .winfx-flame')))) renderFlames();
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });
  renderFlames();

  gameState.on?.('winTier', (ev) => {
    // Serie
    const prevStreak = currentStreak;
    const prevLvl = streakLevel(currentStreak);
    if (ev.broken >= 3) {
      currentStreak = 0;
      renderFlames({ out: true });
    } else {
      currentStreak = ev.streak || 0;
      const lvl = streakLevel(currentStreak);
      renderFlames({ bump: lvl > 0 && (ev.streak || 0) > prevStreak });
      if (lvl > prevLvl) setTimeout(() => gameState.emitSound?.(`streak${lvl}`), 120);
    }

    if (!ev || ev.tier === 'none' || !(ev.net > 0)) return;
    const mode = settingsManager?.settings?.winFx || 'full';
    if (mode === 'off') return;
    const light = mode === 'light' || isAutoRunning();
    const sheet = visibleSheet();
    const tier = ev.tier;

    flyAmount(sheet, ev.net);
    if (tier !== 'nice') {
      const s = tier === 'big' ? 'tierBig' : tier === 'huge' ? 'tierHuge' : 'tierLegend';
      setTimeout(() => gameState.emitSound?.(s), 200);
      vibrate(tier === 'big' ? 60 : tier === 'huge' ? [80, 60, 160] : [120, 80, 120, 80, 300]);
    }
    if (light) {
      if (tier === 'legend') legendScreen(ev, true);
      return;
    }
    if (tier === 'big') {
      pulseSheet(sheet, 'winfx-glow', 1500);
      banner(sheet, 'big', ev);
    } else if (tier === 'huge') {
      pulseSheet(sheet, 'winfx-glow', 2800);
      pulseSheet(sheet, 'winfx-shake', 600);
      banner(sheet, 'huge', ev);
      coinRain(70, 2600);
    } else if (tier === 'legend') {
      pulseSheet(sheet, 'winfx-shake', 700);
      legendScreen(ev, false);
      coinRain(140, 4200);
    }
  });
}

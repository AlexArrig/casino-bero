// Adatta la scheda di un minigioco all'altezza dello schermo (v5.16.0).
// Se con la scala UI scelta il gioco non entra in pagina, la scheda rimpicciolisce
// solo quel che serve, così il pulsante per giocare e il risultato restano sempre a vista.

const MIN_SCALE_FACTOR = 0.55; // non scendere sotto il 55% della scala scelta
const observed = new WeakMap();
// Blocco per partita (v5.28.0): nello stesso gioco la scheda non torna più grande né più bassa,
// così il pulsante per giocare (e lo Skip al suo posto) resta sempre nello stesso punto.
const locks = new WeakMap();

function lockKey(sheet) {
  const title = sheet.querySelector('.modal-title')?.textContent || '';
  return `${title}|${window.innerWidth}x${window.innerHeight}`;
}

function baseScale() {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ui-scale'));
  return Number.isFinite(v) && v > 0 ? v : 1;
}

function viewportPad() {
  // padding del backdrop (12px + safe area per lato)
  return 28;
}

/** Altezza naturale (px CSS della scheda) che servirebbe per mostrare tutto senza scorrere. */
function neededHeight(sheet) {
  let h = 0;
  for (const child of sheet.children) {
    if (child.classList.contains('modal-body')) h += child.scrollHeight;
    else h += child.offsetHeight;
  }
  return h;
}

export function fitGameSheet(root) {
  const sheet = root?.querySelector('.modal-sheet');
  if (!sheet) return;
  sheet.classList.add('game-sheet');
  const base = baseScale();
  // Le schede Record possono scorrere: lì niente rimpicciolimento.
  if (sheet.classList.contains('records-view')) {
    sheet.style.removeProperty('--ui-scale');
    sheet.style.removeProperty('min-height');
    locks.delete(root);
    return;
  }
  const key = lockKey(sheet);
  let lock = locks.get(root);
  if (!lock || lock.key !== key) {
    lock = { key, scale: Infinity, minH: 0 };
    locks.set(root, lock);
  }
  sheet.style.removeProperty('min-height');
  const avail = window.innerHeight - viewportPad();
  let scale = base;
  for (let pass = 0; pass < 3; pass += 1) {
    sheet.style.setProperty('--ui-scale', String(scale));
    const need = neededHeight(sheet);
    if (!need) break;
    const fit = Math.min(base, avail / need);
    const next = Math.max(base * MIN_SCALE_FACTOR, Math.floor(fit * 1000) / 1000);
    if (Math.abs(next - scale) < 0.005) break;
    scale = next;
  }
  scale = Math.min(scale, lock.scale);
  lock.scale = scale;
  sheet.style.setProperty('--ui-scale', String(scale));
  if (scale >= base - 0.001) sheet.style.removeProperty('--ui-scale');
  const avail2 = window.innerHeight - viewportPad();
  lock.minH = Math.min(avail2, Math.max(lock.minH, sheet.offsetHeight));
  sheet.style.minHeight = `${lock.minH}px`;

  // Ricontrolla quando il contenuto cresce durante la partita (risultati, carte, palline).
  if (!observed.has(sheet) && typeof ResizeObserver !== 'undefined') {
    let raf = 0;
    let lastNeed = neededHeight(sheet);
    const ro = new ResizeObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if (!sheet.isConnected) {
          ro.disconnect();
          return;
        }
        const need = neededHeight(sheet);
        if (Math.abs(need - lastNeed) < 4) return;
        lastNeed = need;
        fitGameSheet(root);
      });
    });
    const body = sheet.querySelector('.modal-body');
    if (body) {
      ro.observe(body);
      for (const c of body.children) ro.observe(c);
      // Pezzi di scheda sostituiti durante la partita (griglie, mani, risultati).
      const mo = new MutationObserver(() => {
        if (!sheet.isConnected) return mo.disconnect();
        for (const c of body.children) ro.observe(c);
      });
      mo.observe(body, { childList: true });
    }
    observed.set(sheet, ro);
  }
}

let resizeBound = false;
const fitTargets = new Set();

/** Registra un modale perché venga riadattato anche quando cambia la finestra. */
export function registerGameSheet(root) {
  fitTargets.add(root);
  if (resizeBound) return;
  resizeBound = true;
  const refitAll = () => {
    for (const r of fitTargets) if (!r.classList.contains('hidden')) fitGameSheet(r);
  };
  let delayId = null;
  const refitDelayed = () => {
    refitAll();
    if (delayId) clearTimeout(delayId);
    delayId = setTimeout(() => {
      delayId = null;
      refitAll();
    }, 140);
  };
  window.addEventListener('resize', refitAll);
  window.addEventListener('orientationchange', refitDelayed);
  document.addEventListener('fullscreenchange', refitDelayed);
  document.addEventListener('webkitfullscreenchange', refitDelayed);
  window.visualViewport?.addEventListener('resize', refitAll);
}

/** Pulsante 🏆 Record per l'intestazione dei giochi. */
export function recordsHeaderButton(action, active, disabled = false) {
  return `<button type="button" class="modal-records-btn ${active ? 'active' : ''}" data-action="${action}" title="Record del Gruppo" aria-label="Record del Gruppo" ${disabled ? 'disabled' : ''}>${active ? '🎮' : '🏆'}</button>`;
}

// === Versioni Reali al posto di sempre (v5.51.0) ===
// Da Capo della Serra Slot, Roulette, Aviator e Poker si aprono nella versione Reale; il pulsante
// 👑 nell'intestazione passa dall'una all'altra e la scelta resta (localStorage, per gioco).
const ROYAL_PREF_KEY = 'bero_royal_pref_v1';
export function getRoyalPref(game) {
  try {
    return JSON.parse(localStorage.getItem(ROYAL_PREF_KEY) || '{}')[game] !== 'normal';
  } catch {
    return true;
  }
}
export function setRoyalPref(game, royal) {
  try {
    const all = JSON.parse(localStorage.getItem(ROYAL_PREF_KEY) || '{}');
    all[game] = royal ? 'royal' : 'normal';
    localStorage.setItem(ROYAL_PREF_KEY, JSON.stringify(all));
  } catch {
    // niente
  }
}
/** Pulsante per passare tra versione normale e Reale (solo per il Capo della Serra). */
export function royalSwitchButton(gs, game, isRoyal, disabled = false) {
  if (!gs?.isCapoActive?.()) return '';
  const label = isRoyal ? 'Versione normale' : 'Versione Reale';
  return `<button type="button" class="modal-records-btn modal-royal-btn ${isRoyal ? 'active' : ''}" data-royal-switch="${game}" data-to="${isRoyal ? 'normal' : 'royal'}" title="${label}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${isRoyal ? '↩️' : '👑'}</button>`;
}

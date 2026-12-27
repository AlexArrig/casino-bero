// Adatta la scheda di un minigioco all'altezza dello schermo (v5.16.0).
// Se con la scala UI scelta il gioco non entra in pagina, la scheda rimpicciolisce
// solo quel che serve, così il pulsante per giocare e il risultato restano sempre a vista.

const MIN_SCALE_FACTOR = 0.55; // non scendere sotto il 55% della scala scelta
const observed = new WeakMap();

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
    return;
  }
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
  sheet.style.setProperty('--ui-scale', String(scale));
  if (scale >= base - 0.001) sheet.style.removeProperty('--ui-scale');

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
  window.addEventListener('resize', () => {
    for (const r of fitTargets) if (!r.classList.contains('hidden')) fitGameSheet(r);
  });
}

/** Pulsante 🏆 Record per l'intestazione dei giochi. */
export function recordsHeaderButton(action, active, disabled = false) {
  return `<button type="button" class="modal-records-btn ${active ? 'active' : ''}" data-action="${action}" title="Record del Gruppo" aria-label="Record del Gruppo" ${disabled ? 'disabled' : ''}>${active ? '🎮' : '🏆'}</button>`;
}

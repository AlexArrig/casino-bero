/**
 * 📜 ScrollKeeper (v5.108.3): le schermate non risalgono più dopo un clic.
 *
 * Quasi tutte le schermate si ridisegnano con innerHTML a ogni acquisto o cambio di stato: le parti che
 * scorrono vengono ricreate e ripartono dall'alto. Qui si ricorda lo scorrimento di ogni elemento che
 * scorre dentro #modal-layer (chiave = schermata + percorso di classi) e lo si rimette appena il
 * contenuto viene rifatto, prima che il browser disegni.
 *
 * Non lo rimette (la vista nuova parte dall'alto):
 * - dopo un clic su una scheda/navigazione (data-tab, data-view, data-app, data-folder, ...);
 * - quando la schermata è stata chiusa (classe hidden) e poi riaperta.
 */

const NAV_SELECTOR = [
  '[data-tab]',
  '[data-subtab]',
  '[data-sub]',
  '[data-view]',
  '[data-app]',
  '[data-folder]',
  '[data-back]',
  '[data-nav]',
  '[data-go]',
  '[data-chip-set]',
  '[data-action="album"]',
  '[data-action="tab"]',
  '[data-filter]',
  '[data-sort]',
  '.phone-back',
  '.modal-back',
].join(',');

// Classi che cambiano con lo stato: non fanno parte della chiave.
const STATE_CLASSES = new Set([
  'active', 'open', 'hidden', 'selected', 'done', 'glow', 'quest-hint', 'unlocked', 'owned', 'locked',
  'disabled', 'current', 'on', 'off', 'ready', 'busy', 'patron-ready', 'is-active', 'expanded', 'collapsed',
]);

function signature(el) {
  const cls = [...el.classList].filter((c) => !STATE_CLASSES.has(c)).sort().join('.');
  return `${el.tagName}${cls ? `.${cls}` : ''}`;
}

/** Figlio diretto del contenitore che contiene el (la "schermata"). */
function screenOf(container, el) {
  let n = el;
  while (n && n.parentElement !== container) n = n.parentElement;
  return n && n.parentElement === container ? n : null;
}

function pathOf(screen, el) {
  const parts = [];
  let n = el;
  while (n && n !== screen) {
    const sig = signature(n);
    let idx = 0;
    const parent = n.parentElement;
    if (parent) {
      for (const sib of parent.children) {
        if (sib === n) break;
        if (signature(sib) === sig) idx += 1;
      }
    }
    parts.push(`${sig}:${idx}`);
    n = parent;
  }
  return parts.reverse();
}

function findByPath(screen, path) {
  let n = screen;
  for (const part of path) {
    const cut = part.lastIndexOf(':');
    const sig = part.slice(0, cut);
    const idx = Number(part.slice(cut + 1));
    let k = 0;
    let next = null;
    for (const child of n.children) {
      if (signature(child) !== sig) continue;
      if (k === idx) {
        next = child;
        break;
      }
      k += 1;
    }
    if (!next) return null;
    n = next;
  }
  return n;
}

/** Firme dei figli: serve a capire se dopo il ridisegno è la stessa vista o un'altra (es. dettaglio). */
function kidsOf(el) {
  return new Set([...el.children].map(signature));
}

function sameView(a, b) {
  if (!a.size && !b.size) return true;
  let common = 0;
  for (const s of a) if (b.has(s)) common += 1;
  return common / Math.max(a.size, b.size) >= 0.5;
}

export function installScrollKeeper(container) {
  if (!container || container.__scrollKeeper) return;
  // screen -> Map(chiave -> { path, top, el })
  const memory = new Map();

  const remember = (el) => {
    const screen = screenOf(container, el);
    if (!screen || el === screen) return;
    const path = pathOf(screen, el);
    const key = path.join('>');
    let m = memory.get(screen);
    if (!m) {
      m = new Map();
      memory.set(screen, m);
    }
    m.set(key, { path, top: el.scrollTop, el, kids: kidsOf(el) });
  };

  container.addEventListener(
    'scroll',
    (e) => {
      const el = e.target;
      if (el instanceof Element && container.contains(el)) remember(el);
    },
    { capture: true, passive: true }
  );

  container.addEventListener(
    'click',
    (e) => {
      const t = e.target instanceof Element ? e.target : null;
      if (!t) return;
      if (!t.closest(NAV_SELECTOR) || t.closest('[data-action^="buy"]')) {
        // Un clic che non cambia vista: fotografa subito lo scorrimento (l'evento scroll può arrivare dopo il ridisegno)
        const screen = screenOf(container, t);
        if (screen) for (const el of screen.querySelectorAll('*')) if (el.scrollTop > 0) remember(el);
        return;
      }
      const screen = screenOf(container, t);
      if (screen) memory.delete(screen); // vista nuova: si parte dall'alto
    },
    true
  );

  const restore = () => {
    for (const [screen, m] of memory) {
      if (!screen.isConnected || screen.classList.contains('hidden')) {
        memory.delete(screen);
        continue;
      }
      for (const [key, entry] of m) {
        if (entry.el?.isConnected) continue; // elemento ancora lì: lo scorrimento non si è perso
        const el = findByPath(screen, entry.path);
        if (!el) continue;
        const kids = kidsOf(el);
        if (!sameView(entry.kids, kids)) {
          m.delete(key); // un'altra vista nello stesso posto: parte dall'alto
          continue;
        }
        entry.el = el;
        entry.kids = kids;
        if (entry.top > 0 && Math.abs(el.scrollTop - entry.top) > 1) el.scrollTop = entry.top;
      }
    }
  };

  const observer = new MutationObserver((mutations) => {
    let rebuilt = false;
    for (const mu of mutations) {
      if (mu.type === 'attributes') {
        // Schermata chiusa: alla riapertura riparte dall'alto
        const el = mu.target;
        if (el.parentElement === container && el.classList.contains('hidden')) memory.delete(el);
        continue;
      }
      if (mu.removedNodes.length) rebuilt = true;
    }
    if (rebuilt && memory.size) restore();
  });
  observer.observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  container.__scrollKeeper = { observer, memory };
}

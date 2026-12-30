// ⚡ Schermate caricate a richiesta (v5.91.0).
// lazyModal(load, create) restituisce un "segnaposto" che si comporta come la schermata:
// finché non è caricata isOpen è false e close/render/dispose non fanno niente; open(...) scarica
// il suo modulo (un file JS a parte), la costruisce con create(Classe) e poi la apre.
// Dopo il primo caricamento ogni proprietà e metodo passa alla schermata vera.

const NOOP_METHODS = new Set(['close', 'render', 'dispose']);
const noop = () => {};
const loaders = [];

export function lazyModal(load, create) {
  let inst = null;
  let pending = null;
  const ensure = () => {
    if (inst) return Promise.resolve(inst);
    if (!pending) {
      pending = load()
        .then((Cls) => {
          inst = create(Cls);
          return inst;
        })
        .catch((err) => {
          pending = null; // riprova al prossimo tocco (es. rete caduta)
          throw err;
        });
    }
    return pending;
  };
  loaders.push(() => load().catch(() => {}));
  return new Proxy(
    {},
    {
      get(_, prop) {
        if (prop === '__lazyLoad') return ensure;
        if (prop === '__lazyLoaded') return Boolean(inst);
        if (inst) {
          const v = inst[prop];
          return typeof v === 'function' ? v.bind(inst) : v;
        }
        if (prop === 'isOpen') return false;
        if (prop === 'open') {
          return (...args) =>
            ensure()
              .then((m) => m.open(...args))
              .catch((err) => console.warn('Schermata non caricata', err));
        }
        if (NOOP_METHODS.has(prop)) return noop;
        return undefined;
      },
      set(_, prop, value) {
        if (inst) inst[prop] = value;
        return true;
      },
      has(_, prop) {
        return inst ? prop in inst : prop === 'isOpen' || prop === 'open';
      },
    }
  );
}

/** Scarica in sottofondo i moduli di tutte le schermate a richiesta (dopo l'avvio), così il primo tocco è immediato. */
export function prefetchLazyModals({ delayMs = 4000, gapMs = 150 } = {}) {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1));
  setTimeout(() => {
    let i = 0;
    const next = () => {
      if (i >= loaders.length) return;
      const run = loaders[i++];
      idle(() => {
        run().finally(() => setTimeout(next, gapMs));
      });
    };
    next();
  }, delayMs);
}

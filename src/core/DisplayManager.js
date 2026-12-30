// Gestione Schermo Intero (Desktop & Mobile) e Orientamento (Verticale / Orizzontale) — v5.82.0

export class DisplayManager {
  constructor() {
    this._listeners = new Set();
    this._orientationMode = 'auto'; // 'auto' | 'portrait' | 'landscape'
    this._resizeTimers = [];
    this._onChangeBound = this._handleEnvChange.bind(this);
    this._initialized = false;
  }

  init(initialOrientationMode = 'auto') {
    if (this._initialized) return;
    this._initialized = true;
    this._orientationMode = ['auto', 'portrait', 'landscape'].includes(initialOrientationMode)
      ? initialOrientationMode
      : 'auto';

    if (typeof document !== 'undefined') {
      document.addEventListener('fullscreenchange', this._onChangeBound);
      document.addEventListener('webkitfullscreenchange', this._onChangeBound);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', this._onChangeBound);
      window.addEventListener('orientationchange', this._onChangeBound);
      window.visualViewport?.addEventListener('resize', this._onChangeBound);
    }
    try {
      window?.screen?.orientation?.addEventListener?.('change', this._onChangeBound);
    } catch {
      // Alcuni browser non supportano addEventListener su screen.orientation
    }

    this._syncBodyClasses();
  }

  isIosDevice() {
    if (typeof navigator === 'undefined') return false;
    const ua = navigator.userAgent || '';
    const isIosUa = /iPad|iPhone|iPod/.test(ua);
    const isIpadOs = navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
    return isIosUa || isIpadOs;
  }

  isStandalonePwa() {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.matchMedia?.('(display-mode: fullscreen)')?.matches ||
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        window.navigator?.standalone === true
    );
  }

  isFullscreen() {
    if (typeof document === 'undefined') return false;
    return Boolean(
      document.fullscreenElement ||
        document.webkitFullscreenElement ||
        document.msFullscreenElement
    );
  }

  isFullscreenSupported() {
    if (typeof document === 'undefined') return false;
    const el = document.documentElement;
    return Boolean(
      el &&
        (typeof el.requestFullscreen === 'function' ||
          typeof el.webkitRequestFullscreen === 'function' ||
          typeof el.msRequestFullscreen === 'function')
    );
  }

  isOrientationLockSupported() {
    try {
      return Boolean(window?.screen?.orientation && typeof window.screen.orientation.lock === 'function');
    } catch {
      return false;
    }
  }

  getOrientation() {
    if (typeof window === 'undefined') return 'landscape';
    const w = window.innerWidth || 0;
    const h = window.innerHeight || 0;
    if (w && h) return w >= h ? 'landscape' : 'portrait';
    const type = window.screen?.orientation?.type || '';
    return type.startsWith('portrait') ? 'portrait' : 'landscape';
  }

  getState() {
    return {
      isFullscreen: this.isFullscreen(),
      isStandalone: this.isStandalonePwa(),
      fullscreenSupported: this.isFullscreenSupported(),
      orientationLockSupported: this.isOrientationLockSupported(),
      isIos: this.isIosDevice(),
      orientation: this.getOrientation(),
      orientationMode: this._orientationMode,
    };
  }

  onChange(handler) {
    this._listeners.add(handler);
    return () => this._listeners.delete(handler);
  }

  _syncBodyClasses() {
    if (typeof document === 'undefined' || !document.body) return;
    const orientation = this.getOrientation();
    const isFs = this.isFullscreen() || this.isStandalonePwa();
    document.body.classList.toggle('is-fullscreen', isFs);
    document.body.classList.toggle('is-landscape', orientation === 'landscape');
    document.body.classList.toggle('is-portrait', orientation === 'portrait');
  }

  _emit() {
    this._syncBodyClasses();
    const state = this.getState();
    for (const h of this._listeners) {
      try {
        h(state);
      } catch {
        // Ignora errori singoli listener
      }
    }
  }

  _handleEnvChange() {
    this._emit();
    // Su mobile la barra del browser finisce di animare 80-160ms dopo il cambio
    if (typeof setTimeout === 'function') {
      const id = setTimeout(() => {
        this._resizeTimers = this._resizeTimers.filter((t) => t !== id);
        this._emit();
      }, 150);
      this._resizeTimers.push(id);
    }
  }

  async enterFullscreen() {
    if (this.isFullscreen()) return { ok: true, already: true };
    if (!this.isFullscreenSupported()) {
      if (this.isIosDevice() && !this.isStandalonePwa()) {
        return {
          ok: false,
          reason: 'ios',
          message:
            '📱 Su iPhone/iPad usa Condividi → «Aggiungi alla schermata Home» per aprire Casinò Berò a schermo intero senza barre!',
        };
      }
      return {
        ok: false,
        reason: 'unsupported',
        message: 'Schermo intero non supportato da questo browser.',
      };
    }

    const el = document.documentElement;
    try {
      if (typeof el.requestFullscreen === 'function') {
        try {
          await el.requestFullscreen({ navigationUI: 'hide' });
        } catch {
          await el.requestFullscreen();
        }
      } else if (typeof el.webkitRequestFullscreen === 'function') {
        await el.webkitRequestFullscreen();
      } else if (typeof el.msRequestFullscreen === 'function') {
        await el.msRequestFullscreen();
      }

      // Se l'utente ha già salvato un orientamento preferito, proviamo a bloccarlo subito
      if (this._orientationMode === 'landscape' || this._orientationMode === 'portrait') {
        await this._tryLockOrientation(this._orientationMode);
      }
      this._emit();
      return { ok: true };
    } catch {
      return {
        ok: false,
        reason: 'error',
        message: 'Il browser ha bloccato lo schermo intero: riprova con un tap diretto.',
      };
    }
  }

  async exitFullscreen() {
    try {
      window?.screen?.orientation?.unlock?.();
    } catch {
      // Ignora
    }
    if (!this.isFullscreen()) {
      this._emit();
      return { ok: true, already: true };
    }
    try {
      if (typeof document.exitFullscreen === 'function') {
        await document.exitFullscreen();
      } else if (typeof document.webkitExitFullscreen === 'function') {
        await document.webkitExitFullscreen();
      } else if (typeof document.msExitFullscreen === 'function') {
        await document.msExitFullscreen();
      }
      this._emit();
      return { ok: true };
    } catch {
      return { ok: false, reason: 'error', message: 'Impossibile uscire dallo schermo intero.' };
    }
  }

  async toggleFullscreen() {
    return this.isFullscreen() ? this.exitFullscreen() : this.enterFullscreen();
  }

  async _tryLockOrientation(target) {
    if (!this.isOrientationLockSupported()) return false;
    const primary = target === 'landscape' ? 'landscape-primary' : 'portrait-primary';
    try {
      await window.screen.orientation.lock(target);
      return true;
    } catch {
      try {
        await window.screen.orientation.lock(primary);
        return true;
      } catch {
        return false;
      }
    }
  }

  /**
   * Imposta la modalità orientamento ('auto' | 'portrait' | 'landscape').
   * Su Android Chrome `screen.orientation.lock` richiede il Full Screen: lo attiviamo
   * automaticamente nello stesso tap, eliminando sia la barra superiore che quella inferiore.
   */
  async setOrientationMode(mode, { ensureFullscreen = true } = {}) {
    const clean = ['auto', 'portrait', 'landscape'].includes(mode) ? mode : 'auto';
    this._orientationMode = clean;

    if (clean === 'auto') {
      try {
        window?.screen?.orientation?.unlock?.();
      } catch {
        // Ignora
      }
      this._emit();
      return { ok: true, mode: 'auto', message: '🔄 Orientamento automatico: gira pure il telefono liberamente!' };
    }

    let enteredFs = this.isFullscreen();
    if (ensureFullscreen && !enteredFs && this.isFullscreenSupported()) {
      const fsRes = await this.enterFullscreen();
      enteredFs = fsRes.ok || this.isFullscreen();
    }

    const locked = await this._tryLockOrientation(clean);
    this._emit();

    const label = clean === 'landscape' ? 'Orizzontale' : 'Verticale';
    if (locked) {
      return {
        ok: true,
        mode: clean,
        locked: true,
        fullscreen: this.isFullscreen(),
        message: this.isFullscreen()
          ? `📺 Modalità ${label} a schermo intero attiva!`
          : `📱 Orientamento bloccato in ${label}!`,
      };
    }

    if (this.isIosDevice()) {
      return {
        ok: false,
        mode: clean,
        locked: false,
        message: this.isStandalonePwa()
          ? `📱 Ruota fisicamente il telefono per la vista ${label} (iOS non consente il blocco da codice).`
          : `📱 Ruota fisicamente il telefono per la vista ${label}. Per togliere le barre su iOS, aggiungi il gioco alla Home!`,
      };
    }

    return {
      ok: false,
      mode: clean,
      locked: false,
      fullscreen: enteredFs,
      message: enteredFs
        ? `⛶ Schermo intero attivo! Gira fisicamente il telefono per la vista ${label}.`
        : `📱 Gira fisicamente il telefono per la vista ${label} (questo browser non supporta il blocco orientamento).`,
    };
  }

  async toggleOrientation() {
    const next = this.getOrientation() === 'landscape' ? 'portrait' : 'landscape';
    return this.setOrientationMode(next, { ensureFullscreen: true });
  }

  dispose() {
    for (const id of this._resizeTimers) clearTimeout(id);
    this._resizeTimers = [];
    if (typeof document !== 'undefined') {
      document.removeEventListener('fullscreenchange', this._onChangeBound);
      document.removeEventListener('webkitfullscreenchange', this._onChangeBound);
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('resize', this._onChangeBound);
      window.removeEventListener('orientationchange', this._onChangeBound);
      window.visualViewport?.removeEventListener('resize', this._onChangeBound);
    }
    try {
      window?.screen?.orientation?.removeEventListener?.('change', this._onChangeBound);
    } catch {
      // Ignora
    }
    this._listeners.clear();
    this._initialized = false;
  }
}

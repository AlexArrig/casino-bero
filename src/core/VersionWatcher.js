import { version as APP_VERSION } from '../../package.json'; // v5.91.0: non tira dentro tutto il Changelog

const INITIAL_CHECK_MS = 10_000;
const POLL_INTERVAL_MS = 45_000;

/**
 * Controlla periodicamente /api/version per rilevare nuovi deploy live
 * mentre il giocatore è già online e avvisarlo di aggiornare.
 */
export class VersionWatcher {
  /**
   * @param {(serverVersion: string) => void} onUpdateAvailable
   */
  constructor(onUpdateAvailable) {
    this.onUpdateAvailable = onUpdateAvailable;
    this.currentVersion = APP_VERSION;
    this._triggered = false;
    this._inFlight = false;
    this._initialTimer = null;
    this._pollTimer = null;
    this._onVisibility = () => {
      if (!document.hidden) {
        this.checkNow();
      }
    };
  }

  init() {
    this._initialTimer = setTimeout(() => {
      this.checkNow();
    }, INITIAL_CHECK_MS);
    this._pollTimer = setInterval(() => {
      if (!document.hidden) {
        this.checkNow();
      }
    }, POLL_INTERVAL_MS);
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  async checkNow() {
    if (this._triggered || this._inFlight) return;
    this._inFlight = true;
    try {
      const res = await fetch(`/api/version?t=${Date.now()}`, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const data = await res.json();
      const serverVersion = typeof data?.version === 'string' ? data.version.trim() : '';
      if (serverVersion && serverVersion !== this.currentVersion) {
        this._triggered = true;
        this.dispose();
        this.onUpdateAvailable?.(serverVersion);
      }
    } catch {
      // Offline o dev senza backend: ignora silenziosamente
    } finally {
      this._inFlight = false;
    }
  }

  dispose() {
    if (this._initialTimer) {
      clearTimeout(this._initialTimer);
      this._initialTimer = null;
    }
    if (this._pollTimer) {
      clearInterval(this._pollTimer);
      this._pollTimer = null;
    }
    document.removeEventListener('visibilitychange', this._onVisibility);
  }
}

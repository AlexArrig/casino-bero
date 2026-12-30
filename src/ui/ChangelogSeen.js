// Versione delle Novità già vista (v5.91.0: a parte, così l'HUD non carica tutto il Changelog).
import { version as APP_VERSION } from '../../package.json';

export const SEEN_VERSION_KEY = 'casino_bero_seen_version_v1';

export function hasUnseenVersion() {
  try {
    return window.localStorage.getItem(SEEN_VERSION_KEY) !== APP_VERSION;
  } catch {
    return false;
  }
}
